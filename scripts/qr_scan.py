#!/usr/bin/env python3
"""扫描视频和图片中能解码的二维码，并可输出逐帧遮挡跟踪框。

用法：python3 scripts/qr_scan.py out/film.mp4 out/cover.png [--fps 5]
  python3 scripts/qr_scan.py out/film.mp4 --track 100:180 --pad 16 --step 3
视频先以最多 2fps 粗扫，命中段前后再按 --fps 细扫；可能漏掉短暂或较小的二维码。
--track 是从 0 开始的原片帧号，A:B 两端均包含，输出相对 A 的 TrackKey[]。
候选框通过 OpenCV 定位，再裁切、放大解码；跟踪框仅表示疑似二维码，不代表已解码。
退出码：0 未检出，1 检出可解码内容，2 参数/运行错误。依赖可选 opencv-python-headless。
FFMPEG 指定可执行文件，FFPROBE 可选；SK 指定 Skill 根目录，视频自动经 queue.sh 排队。
"""
import argparse
import os
import math
from pathlib import Path
import re
import shutil
import subprocess
import sys

try:
    import cv2
except ImportError:
    cv2 = None
import numpy as np

FF = os.environ.get("FFMPEG") or "ffmpeg"
if cv2 is not None:
    cv2.setNumThreads(1)
DET = cv2.QRCodeDetector() if cv2 is not None else None
ARUCO = cv2.QRCodeDetectorAruco() if hasattr(cv2, "QRCodeDetectorAruco") else None


def candidates(img):
    """疑似二维码的四边形:只留大致方形、边长 ≥ 36px 的(文字 / 界面误报多是扁的或很小)"""
    cands = []
    for det in filter(None, (DET, ARUCO)):
        try:
            ok, pts = det.detectMulti(img)
        except cv2.error:
            ok, pts = False, None
        if ok and pts is not None:
            cands += [p.reshape(-1, 2) for p in pts]
        try:  # 退化候选框可能抛错；跳过当前检测器继续扫描。
            ok1, p1 = det.detect(img)
        except cv2.error:
            ok1, p1 = False, None
        if ok1 and p1 is not None:
            cands.append(p1.reshape(-1, 2))
    out = []
    for q in cands:
        sx, sy = float(np.ptp(q[:, 0])), float(np.ptp(q[:, 1]))
        if min(sx, sy) >= 36 and 0.6 < sx / max(sy, 1) < 1.7:
            out.append(q)
    return out


def decode_frame(img):
    """返回这一帧里能解出的内容集合"""
    found = set()
    h, w = img.shape[:2]
    for q in candidates(img):
        sx, sy = float(np.ptp(q[:, 0])), float(np.ptp(q[:, 1]))
        cx, cy = q.mean(0)
        span = (sx + sy) / 2
        done = False
        # 对候选框尝试多种裁切边距、中心偏移与 3–5 倍放大。
        for factor in (0.8, 1.1):
            half = max(120, factor * span)
            for dx, dy in ((0, 0), (-10, 6), (10, -6)):
                x0, y0 = int(max(0, cx + dx - half)), int(max(0, cy + dy - half))
                x1, y1 = int(min(w, cx + dx + half)), int(min(h, cy + dy + half))
                crop = img[y0:y1, x0:x1]
                for k in (4, 3, 5):
                    try:
                        data, _, _ = DET.detectAndDecode(cv2.resize(crop, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC))
                    except cv2.error:
                        data = ""
                    if data:
                        found.add(data)
                        done = True
                        break
                if done:
                    break
            if done:
                break
    return found


def _work(args):
    t, buf, W, H = args
    return t, decode_frame(np.frombuffer(buf, np.uint8).reshape(H, W, 3))


def queue_scan():
    if os.environ.get("XMG_QUEUE_HELD") == "1" or os.environ.get("XMG_QUEUE_ACTIVE") == "1":
        return
    queue = Path(os.environ.get("SK") or Path(__file__).resolve().parent.parent) / "scripts" / "queue.sh"
    if not queue.is_file():
        raise RuntimeError(f"找不到重任务队列：{queue}；请设置 SK")
    raise SystemExit(subprocess.call(["bash", str(queue), sys.executable, str(Path(__file__).resolve()), *sys.argv[1:]]))


def video_info(path):
    import json
    from fractions import Fraction
    probe = os.environ.get("FFPROBE") or shutil.which("ffprobe")
    if probe:
        result = subprocess.run([probe, "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,avg_frame_rate", "-of", "json", path], capture_output=True, text=True, check=True)
        stream = json.loads(result.stdout)["streams"][0]
        fps = float(Fraction(stream["avg_frame_rate"]))
        return int(stream["width"]), int(stream["height"]), fps
    info = subprocess.run([FF, "-hide_banner", "-i", path], capture_output=True, text=True).stderr
    match = re.search(r"Video:.*?\b(\d{2,6})x(\d{2,6})\b", info)
    rate = re.search(r"Video:.*?([\d.]+) fps", info)
    if not match or not rate:
        raise RuntimeError("无法读取视频尺寸/帧率；可通过 FFPROBE 指定 ffprobe")
    return int(match[1]), int(match[2]), float(rate[1])


def video_size(path):
    return video_info(path)[:2]


def track_video(path, a, b, pad, step):
    """整片帧 a–b 逐帧找二维码位置(只找不解),打出 TrackedBlur 的 track(帧号相对 a)"""
    W, H = video_size(path)
    cmd = [FF, "-v", "error", "-filter_threads", "4", "-filter_complex_threads", "4", "-threads", "4", "-i", path, "-vf", f"trim=start_frame={a}:end_frame={b + 1},setpts=PTS-STARTPTS", "-frames:v", str(b - a + 1), "-vsync", "0", "-threads", "4", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    rows, miss = [], []
    for i in range(b - a + 1):
        buf = p.stdout.read(W * H * 3)
        if len(buf) < W * H * 3:
            break
        qs = candidates(np.frombuffer(buf, np.uint8).reshape(H, W, 3))
        # 贴着画面边缘的大框是误检(整块界面被当成码)
        qs = [q for q in qs if q[:, 0].min() > 2 and q[:, 1].min() > 2 and q[:, 0].max() < W - 3 and q[:, 1].max() < H - 3]
        if not qs:
            miss.append(i)
            continue
        q = max(qs, key=lambda q: float(np.ptp(q[:, 0]) * np.ptp(q[:, 1])))
        rows.append([i, int(q[:, 0].min()) - pad, int(q[:, 1].min()) - pad, int(q[:, 0].max()) + pad, int(q[:, 1].max()) + pad])
    if p.wait():
        raise RuntimeError(f"视频解码失败：{path}")
    # 去掉尺寸离谱的误检(码变形 / 消失时,检测器会把整块界面当成码):宽或高偏离中位数 1.6 倍以上的不要
    if rows:
        mw = float(np.median([r[3] - r[1] for r in rows]))
        mh = float(np.median([r[4] - r[2] for r in rows]))
        odd = [r for r in rows if not (mw / 1.6 < r[3] - r[1] < mw * 1.6 and mh / 1.6 < r[4] - r[2] < mh * 1.6)]
        miss = sorted(miss + [r[0] for r in odd])
        rows = [r for r in rows if r not in odd]
    if not rows:
        print(f"帧 {a}–{b} 里没找到二维码")
        return
    keep = [r for j, r in enumerate(rows) if j % step == 0 or j == len(rows) - 1]
    print(f"// qr_scan --track {a}:{b}(帧号相对 {a};{len(rows)} 帧找到,{len(miss)} 帧没找到{':' + ','.join(map(str, miss[:12])) + ('…' if len(miss) > 12 else '') if miss else ''})")
    print("const TRACK: TrackKey[] = [")
    for r in keep:
        print(f"  [{', '.join(map(str, r))}],")
    print("];")


def scan_video(path, fps, t0=None, t1=None, workers=4):
    from multiprocessing import Pool

    W, H = video_size(path)
    cmd = [FF, "-v", "error", "-filter_threads", "4", "-filter_complex_threads", "4", "-threads", "4"]
    if t0 is not None:
        cmd += ["-ss", str(t0)]
    cmd += ["-i", path]
    if t1 is not None:
        cmd += ["-t", str(t1 - (t0 or 0))]
    cmd += ["-vf", f"fps={fps}", "-threads", "4", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)

    def frames():
        i = 0
        while True:
            buf = p.stdout.read(W * H * 3)
            if len(buf) < W * H * 3:
                return
            yield ((t0 or 0) + i / fps, buf, W, H)
            i += 1

    hits, n = [], 0
    with Pool(min(workers, 4)) as pool:
        for t, found in pool.imap(_work, frames(), chunksize=4):
            n += 1
            hits += [(t, d) for d in found]
    if p.wait():
        raise RuntimeError(f"视频解码失败：{path}")
    return hits, n


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("paths", nargs="+")
    ap.add_argument("--fps", type=float, default=5)
    ap.add_argument("--track", metavar="A:B", help="整片帧 A–B（两端包含）逐帧找二维码，输出相对 A 的 track")
    ap.add_argument("--pad", type=int, default=16, help="--track:框四周外扩像素")
    ap.add_argument("--step", type=int, default=3, help="--track:每几帧留一个关键帧")
    ap.add_argument("--workers", type=int, default=min(4, os.cpu_count() or 1), help="视频解码工作进程数（1–4，默认最多 4）")
    a = ap.parse_args()
    if not math.isfinite(a.fps) or a.fps <= 0 or a.step < 1 or a.pad < 0 or not 1 <= a.workers <= 4:
        ap.error("fps 必须为有限正数，step ≥1，pad ≥0，workers 为 1–4")
    for path in a.paths:
        if not Path(path).is_file():
            ap.error(f"文件不存在：{path}")
    if cv2 is None:
        ap.error("二维码扫描需要可选依赖：python3 -m pip install opencv-python-headless")
    cv2.setNumThreads(1)
    image_extensions = (".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff")
    if a.track or any(not path.lower().endswith(image_extensions) for path in a.paths):
        queue_scan()
    if a.track:
        try:
            f0, f1 = (int(x) for x in a.track.split(":"))
        except ValueError:
            ap.error("--track 格式须为 A:B（整数帧号）")
        if not 0 <= f0 <= f1:
            ap.error("--track 必须满足 0 ≤ A ≤ B")
        for path in a.paths:
            track_video(path, f0, f1, a.pad, a.step)
        return
    bad = False
    for path in a.paths:
        if path.lower().endswith(image_extensions):
            image = cv2.imread(path)
            if image is None:
                raise RuntimeError(f"图片解码失败：{path}")
            found = decode_frame(image)
            print(f"{path}: {'⚠️ 能扫出 ' + ', '.join(sorted(found)) if found else '没有能扫的二维码'}")
            bad |= bool(found)
            continue
        # 先 2fps 粗扫全片;有命中的时间段前后各 1s 再按 --fps 细扫(二维码很少只露半秒以内)
        source_fps = video_info(path)[2]
        hits, n = scan_video(path, min(2, a.fps), workers=a.workers)
        if hits and a.fps > 2:
            fine = []
            for t in sorted({round(t) for t, _ in hits}):
                fine += scan_video(path, a.fps, max(0, t - 1), t + 1.5, workers=a.workers)[0]
            hits = sorted(set(hits + fine))
        fine_note = f"，命中段 {a.fps:g}fps 细扫" if hits and a.fps > 2 else ""
        print(f"{path}: 粗扫 {n} 帧({min(2, a.fps):g}fps{fine_note})")
        if not hits:
            print("  没有能扫的二维码")
            continue
        bad = True
        # 同一内容、间隔 ≤ 1s 的命中合并成一段(解码对裁切敏感,同一个码中间会漏掉几帧)
        segs = []
        for t, d in sorted(hits):
            if segs and segs[-1][2] == d and t - segs[-1][1] <= 1.0:
                segs[-1][1] = t
            else:
                segs.append([t, t, d])
        for t0, t1, d in segs:
            print(f"  ⚠️ {t0:7.2f}–{t1:7.2f}s(帧 {round(t0 * source_fps)}–{round(t1 * source_fps)} @{source_fps:g}fps)能扫出:{d}")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    try:
        main()
    except (OSError, RuntimeError, ValueError, subprocess.CalledProcessError, KeyError, IndexError) as exc:
        print(f"二维码扫描失败：{exc}", file=sys.stderr)
        raise SystemExit(2)
