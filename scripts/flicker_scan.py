#!/usr/bin/env python3
"""局部闪动扫描：按 480×270 灰度图的 12×12 像素块找 A-B-A / A-B-B-A。

用法：python3 scripts/flicker_scan.py out/film.mp4 [--shots work/shots.json] [--thr 5] > work/hits.json
shots.json 是 [{"id": "s01", "from": 0, "to": 90}]，帧区间左闭右开。
输出 JSON 含帧号（从 0 开始）、幅度、块数及原片像素坐标框；处理统计写到 stderr。
快速运动的字和细线也可能命中，请用联系表人工复核。
FFMPEG 指定可执行文件，FFPROBE 可选；SK 指定 Skill 根目录，自动经 queue.sh 排队。
"""
import argparse
import json
import math
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

import numpy as np

FF = os.environ.get("FFMPEG") or "ffmpeg"
W, H, B = 480, 270, 12
NX, NY = W // B, H // B


def queue_scan():
    if os.environ.get("XMG_QUEUE_HELD") == "1" or os.environ.get("XMG_QUEUE_ACTIVE") == "1":
        return
    queue = Path(os.environ.get("SK") or Path(__file__).resolve().parent.parent) / "scripts" / "queue.sh"
    if not queue.is_file():
        raise SystemExit(f"找不到重任务队列：{queue}；请设置 SK")
    raise SystemExit(subprocess.call(["bash", str(queue), sys.executable, str(Path(__file__).resolve()), *sys.argv[1:]]))


def video_size(path):
    probe = os.environ.get("FFPROBE") or shutil.which("ffprobe")
    if probe:
        result = subprocess.run([probe, "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "json", str(path)], capture_output=True, text=True, check=True)
        stream = json.loads(result.stdout)["streams"][0]
        return int(stream["width"]), int(stream["height"])
    result = subprocess.run([FF, "-hide_banner", "-i", str(path)], capture_output=True, text=True)
    match = re.search(r"Video:.*?\b(\d{2,6})x(\d{2,6})\b", result.stderr)
    if not match:
        raise RuntimeError("无法读取视频尺寸；可通过 FFPROBE 指定 ffprobe 可执行文件")
    return int(match[1]), int(match[2])


def bm(frame):
    return frame[:NY * B, :NX * B].reshape(NY, B, NX, B).mean(axis=(1, 3))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video", type=Path)
    ap.add_argument("--shots", type=Path)
    ap.add_argument("--thr", type=float, default=5.0, help="块亮度差阈值，默认 5")
    args = ap.parse_args()
    if not args.video.is_file():
        ap.error(f"视频不存在：{args.video}")
    if not math.isfinite(args.thr) or args.thr <= 0:
        ap.error("thr 必须为有限正数")
    shots = json.loads(args.shots.read_text(encoding="utf-8")) if args.shots else []
    if not isinstance(shots, list) or any(not isinstance(s, dict) or not {"id", "from", "to"} <= s.keys() or not isinstance(s["from"], (int, float)) or not isinstance(s["to"], (int, float)) or not 0 <= s["from"] < s["to"] for s in shots):
        ap.error("shots 必须是 [{id, from, to}]，且 0 ≤ from < to")
    queue_scan()
    source_w, source_h = video_size(args.video)
    def shot_of(i):
        return next((s["id"] for s in shots if s["from"] <= i < s["to"]), "?")
    hits = []
    def report(kind, i, mask, amplitude):
        ys, xs = np.nonzero(mask)
        box = [math.floor(xs.min() * B * source_w / W), math.floor(ys.min() * B * source_h / H), math.ceil((xs.max() + 1) * B * source_w / W), math.ceil((ys.max() + 1) * B * source_h / H)]
        hits.append({"kind": kind, "f": i, "shot": shot_of(i), "blocks": int(mask.sum()), "amp": round(float(amplitude[mask].max()), 1), "box": box})
    def single(f0, f1, f2, i):
        a, b, c = bm(np.abs(f1 - f0)), bm(np.abs(f2 - f1)), bm(np.abs(f2 - f0))
        amplitude = np.minimum(a, b)
        mask = (amplitude > args.thr) & (c < 0.35 * amplitude)
        if mask.any():
            report("单帧", i, mask, amplitude)
        return a, b
    p = subprocess.Popen([FF, "-v", "error", "-filter_threads", "4", "-filter_complex_threads", "4", "-threads", "4", "-i", str(args.video), "-map", "0:v:0", "-vf", f"scale={W}:{H}:flags=area,format=gray", "-vsync", "0", "-threads", "4", "-f", "rawvideo", "-"], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    buf, n = [], 0
    while True:
        raw = p.stdout.read(W * H)
        if len(raw) < W * H:
            break
        buf.append(np.frombuffer(raw, np.uint8).reshape(H, W).astype(np.float32))
        n += 1
        if len(buf) > 4:
            buf.pop(0)
        if len(buf) == 4:
            f0, f1, f2, f3 = buf
            i = n - 3
            a, b = single(f0, f1, f2, i)
            e, c = bm(np.abs(f3 - f2)), bm(np.abs(f3 - f0))
            amplitude = np.minimum(a, e)
            mask = (amplitude > args.thr) & (c < 0.35 * amplitude) & (b < 0.5 * amplitude)
            if mask.any():
                report("两帧", i, mask, amplitude)
    error = p.stderr.read().decode(errors="replace")
    p.wait()
    if p.returncode:
        raise RuntimeError(f"视频解码失败：{error.strip()}")
    if not n:
        raise RuntimeError("视频没有可解码的帧")
    if len(buf) >= 3:  # 最后一个可判定的单帧闪不需要第 4 帧。
        single(*buf[-3:], n - 2)
    print(f"{n} 帧，命中 {len(hits)} 处", file=sys.stderr)
    json.dump(hits, sys.stdout, ensure_ascii=False)
    print()


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, RuntimeError, subprocess.CalledProcessError, KeyError, IndexError) as exc:
        raise SystemExit(f"闪动扫描失败：{exc}")
