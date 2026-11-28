#!/usr/bin/env python3
"""两遍 loudnorm 归一成片响度，视频流直接复制，结束后复测。

用法：
  python3 scripts/loudnorm.py out/raw.mp4 out/final.mp4 [--I -14] [--TP -1.5] --project <项目目录>
  bash scripts/queue.sh python3 scripts/loudnorm.py out/raw.mp4 out/final.mp4

默认目标 -14 LUFS、真峰值 -1.5 dBTP；输出音频 AAC 256 kb/s、48 kHz。
相对路径以 --project 为基准，默认当前目录。FFMPEG 环境变量可指定
可执行文件，否则使用 PATH 中的 ffmpeg。长片处理请经 queue.sh 排队。
"""
import argparse
import json
import math
import os
from pathlib import Path
import re
import subprocess


FF = os.path.expanduser(os.environ.get("FFMPEG") or "ffmpeg")


def measure(path, I, TP):
    result = subprocess.run([FF, "-hide_banner", "-i", str(path), "-af", f"loudnorm=I={I}:TP={TP}:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True, check=True)
    match = re.search(r'\{[^{}]*"input_i"[^{}]*\}', result.stderr, re.S)
    if not match:
        raise ValueError("ffmpeg 未返回 loudnorm 测量数据，请检查输入是否含音轨")
    measured = json.loads(match.group(0))
    if not all(math.isfinite(float(measured[key])) for key in ("input_i", "input_tp", "input_lra", "input_thresh", "target_offset")):
        raise ValueError("输入为静音或响度不可测，无法进行两遍归一")
    return measured


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("src", help="含音轨的输入媒体")
    ap.add_argument("dst", help="输出媒体，例如 final.mp4 或 final.m4a")
    ap.add_argument("--I", type=float, default=-14, help="目标响度 LUFS，默认 -14（范围 -70 至 -5）")
    ap.add_argument("--TP", type=float, default=-1.5, help="目标真峰值 dBTP，默认 -1.5（范围 -9 至 0）")
    ap.add_argument("--project", "--proj", type=Path, default=Path.cwd(), help="相对路径的项目目录，默认当前目录")
    a = ap.parse_args()
    if not math.isfinite(a.I) or not -70 <= a.I <= -5:
        ap.error("--I 必须在 -70 至 -5 LUFS 之间")
    if not math.isfinite(a.TP) or not -9 <= a.TP <= 0:
        ap.error("--TP 必须在 -9 至 0 dBTP 之间")
    root = a.project.expanduser().resolve()
    src = (root / Path(a.src).expanduser()).resolve()
    dst = (root / Path(a.dst).expanduser()).resolve()
    if src == dst:
        ap.error("输入与输出不能是同一文件")
    try:
        measured = measure(src, a.I, a.TP)
        print(f"原始:{measured['input_i']} LUFS,真峰值 {measured['input_tp']} dBTP", flush=True)
        af = f"loudnorm=I={a.I}:TP={a.TP}:LRA=11:measured_I={measured['input_i']}:measured_TP={measured['input_tp']}:measured_LRA={measured['input_lra']}:measured_thresh={measured['input_thresh']}:offset={measured['target_offset']}:linear=true"
        dst.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run([FF, "-v", "error", "-y", "-i", str(src), "-c:v", "copy", "-af", af, "-ar", "48000", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(dst)], check=True)
        measured2 = measure(dst, a.I, a.TP)
        print(f"✓ {dst}:{measured2['input_i']} LUFS,真峰值 {measured2['input_tp']} dBTP")
    except (OSError, subprocess.CalledProcessError, ValueError, KeyError) as exc:
        ap.error(f"响度归一失败：{exc if isinstance(exc, ValueError) else type(exc).__name__}；请检查输入音轨、输出格式及 FFMPEG/PATH")


if __name__ == "__main__":
    main()
