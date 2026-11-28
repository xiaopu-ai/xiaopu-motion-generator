#!/usr/bin/env python3
"""扫描成片里的静止、混音掉声、重复帧和「口播在说、画面不动」。

用法：python3 scripts/static_talk_scan.py out/film.mp4 [voice.wav] [--fps 30]
逐帧解为 320×180 灰度，变化像素不足 0.2% 视为静止。规则：
① 静止 ≥8 帧且混音 <−38 dBFS；② 混音 <−50 dBFS 连续 ≥7 帧（首尾 1 秒除外）；
③ 前后运动中的单个重复帧；④ 静止 ≥2 秒且 ≥40% 时间有人声（须传纯人声）。
--fps 默认 30，应与成片实际恒定帧率一致；它用于音频按帧对齐，不改变视频帧率。
FFMPEG 可指定可执行文件，SK 可指定 Skill 根目录；自动经 scripts/queue.sh 排队。
这些是待人工复核的线索，静止定版和低音量段可能命中；退出码 0 表示扫描成功。
"""
import argparse
import math
import os
from pathlib import Path
import subprocess
import sys

import numpy as np

FF = os.environ.get("FFMPEG") or "ffmpeg"
W, H, SR = 320, 180, 16000


def queue_scan():
    if os.environ.get("XMG_QUEUE_HELD") == "1" or os.environ.get("XMG_QUEUE_ACTIVE") == "1":
        return
    queue = Path(os.environ.get("SK") or Path(__file__).resolve().parent.parent) / "scripts" / "queue.sh"
    if not queue.is_file():
        raise SystemExit(f"找不到重任务队列：{queue}；请设置 SK")
    raise SystemExit(subprocess.call(["bash", str(queue), sys.executable, str(Path(__file__).resolve()), *sys.argv[1:]]))


def motion(path):
    p = subprocess.Popen([FF, "-v", "error", "-filter_threads", "4", "-filter_complex_threads", "4", "-threads", "4", "-i", str(path), "-map", "0:v:0", "-vf", f"scale={W}:{H},format=gray", "-vsync", "0", "-threads", "4", "-f", "rawvideo", "-"], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    prev, values = None, []
    while True:
        raw = p.stdout.read(W * H)
        if len(raw) < W * H:
            break
        frame = np.frombuffer(raw, np.uint8).astype(np.int16)
        values.append(0.0 if prev is None else float(np.mean(np.abs(frame - prev) > 6)))
        prev = frame
    error = p.stderr.read().decode(errors="replace")
    p.wait()
    if p.returncode:
        raise RuntimeError(f"视频解码失败：{error.strip()}")
    if not values:
        raise RuntimeError("视频没有可解码的帧")
    return np.asarray(values)


def envelope(path, fps, count, optional=False):
    """按真实帧边界算 RMS(dBFS)，避免 16000//30 的逐帧累计漂移。"""
    result = subprocess.run([FF, "-v", "error", "-filter_threads", "4", "-filter_complex_threads", "4", "-threads", "4", "-i", str(path), "-map", "0:a:0?" if optional else "0:a:0", "-vn", "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True)
    if result.returncode:
        message = result.stderr.decode(errors="replace").strip()
        # 没有音轨的成片当作静音；损坏文件等其他错误仍然失败。
        if optional and "Output file does not contain any stream" in message:
            print("提示：成片无音轨，混音检查按静音处理", file=sys.stderr)
            return np.full(count, -180.0)
        raise RuntimeError(f"音频解码失败：{message}")
    samples = np.frombuffer(result.stdout, dtype="<i2").astype(np.float64)
    if not len(samples):
        if not optional:
            raise RuntimeError(f"纯人声没有音频采样：{path}")
        return np.full(count, -180.0)
    levels = np.full(count, -180.0)
    for i in range(count):
        start, end = round(i * SR / fps), round((i + 1) * SR / fps)
        chunk = samples[start:min(end, len(samples))]
        if chunk.size:
            levels[i] = 20 * np.log10(np.sqrt(np.mean(chunk ** 2)) / 32768 + 1e-9)
    return levels


def runs(mask, minimum):
    out, i = [], 0
    while i < len(mask):
        if mask[i]:
            end = i + 1
            while end < len(mask) and mask[end]:
                end += 1
            if end - i >= minimum:
                out.append((i, end))
            i = end
        else:
            i += 1
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video", type=Path)
    ap.add_argument("voice", nargs="?", type=Path, help="与视频从 0 秒对齐的纯人声文件")
    ap.add_argument("--fps", type=float, default=30, help="成片帧率，默认 30；不重新采样")
    args = ap.parse_args()
    if not math.isfinite(args.fps) or not 0 < args.fps <= SR:
        ap.error("fps 必须为有限正数且不超过 16000")
    for path in (args.video, args.voice):
        if path is not None and not path.is_file():
            ap.error(f"文件不存在：{path}")
    queue_scan()
    fps = args.fps
    def ts(frame):
        seconds = frame / fps
        return f"{int(seconds // 60)}:{seconds % 60:04.1f}"
    difference = motion(args.video)
    n = len(difference)
    still = difference < 0.002
    mix = envelope(args.video, fps, n, optional=True)
    report = []
    for start, end in runs(still & (mix < -38), 8):
        report.append((start, f"真空 / 定格 {(end - start) / fps:.2f}s（画面不动 + 混音 <−38 dBFS）"))
    quiet = mix < -50
    edge = math.ceil(fps)
    quiet[:edge] = False
    quiet[max(0, n - edge):] = False
    for start, end in runs(quiet, 7):
        report.append((start, f"混音掉到 −50 dBFS 以下 {(end - start) / fps:.2f}s"))
    moving = difference > 0.02
    hits = [k for k in range(2, n - 1) if still[k] and moving[k - 1] and moving[k + 1]]
    k = 0
    while k < len(hits):
        end = k
        while end + 1 < len(hits) and hits[end + 1] - hits[end] <= 15:
            end += 1
        report.append((hits[k], f"卡帧 {end - k + 1} 处（到 {ts(hits[end])}）"))
        k = end + 1
    if args.voice:
        voiced = envelope(args.voice, fps, n) > -45
        for start, end in runs(still, math.ceil(2 * fps)):
            if voiced[start:end].mean() > 0.4:
                report.append((start, f"口播在说、画面不动 {(end - start) / fps:.1f}s"))
    for frame, message in sorted(report):
        print(f"{ts(frame)}  {message}")
    print(f"共 {len(report)} 处（{n} 帧，按 {fps:g}fps）")


if __name__ == "__main__":
    try:
        main()
    except (OSError, RuntimeError) as exc:
        raise SystemExit(f"静止扫描失败：{exc}")
