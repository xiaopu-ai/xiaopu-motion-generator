#!/usr/bin/env python3
"""音乐结构体检：每个时间步的分频段能量 (dB) 与起音密度。

用法：
  python3 scripts/bands.py public/music/main.mp3 [步长秒，默认 1.0] --project <项目目录>
查看贝斯、鼓何时进出、高频是否抬升，以及淡出位置；生成配乐剪辑前先检查。
依赖 numpy；FFMPEG 环境变量可指定可执行文件，否则使用 PATH 中的 ffmpeg。
相对路径以 --project 为基准，默认当前目录。
"""
import argparse
import math
import os
from pathlib import Path
import subprocess

import numpy as np


FF = os.path.expanduser(os.environ.get("FFMPEG") or "ffmpeg")
SR = 22050


def analyze(path, step=1.0):
    raw = subprocess.run([FF, "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32)
    if not len(x):
        raise ValueError("音频为空，无法分析")
    n, hop = 1024, 256
    # 原算法使用 1024 点 STFT；极短音频补零后仍可输出一行。
    if len(x) < n:
        x = np.pad(x, (0, n - len(x)))
    nf = 1 + (len(x) - n) // hop
    spectrum = np.abs(np.fft.rfft(np.stack([x[i * hop:i * hop + n] * np.hanning(n) for i in range(nf)]), axis=1))
    freq = np.fft.rfftfreq(n, 1 / SR)
    bands = {"sub<90": (20, 90), "low90-250": (90, 250), "mid250-2k": (250, 2000), "hi2k-6k": (2000, 6000), "air>6k": (6000, 11000)}
    energy = {key: 10 * np.log10((spectrum[:, (freq >= low) & (freq < high)] ** 2).sum(1) + 1e-12) for key, (low, high) in bands.items()}
    hi = spectrum[:, freq >= 2000]
    flux = np.maximum(0, np.diff(np.log(hi.sum(1) + 1e-9), prepend=0))
    times = np.arange(nf) * hop / SR
    print("  t   " + "  ".join(f"{key:>9}" for key in bands) + "   onsets/s")
    # 常规输入保持源脚本区间；一帧输入也至少报告一次。
    for start in np.arange(0, max(times[-1], 1 / SR), step):
        mask = (times >= start) & (times < start + step)
        if not mask.any():
            continue
        fl = flux[mask]
        threshold = np.median(flux) * 4
        onsets = int(((fl[1:-1] > fl[:-2]) & (fl[1:-1] >= fl[2:]) & (fl[1:-1] > threshold)).sum()) if len(fl) > 2 else 0
        print(f"{start:5.1f} " + "  ".join(f"{energy[key][mask].mean():9.1f}" for key in bands) + f"   {onsets / step:5.1f}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("audio", help="音乐文件")
    ap.add_argument("step", type=float, nargs="?", default=1.0, help="时间步长秒，默认 1.0")
    ap.add_argument("--project", "--proj", type=Path, default=Path.cwd(), help="相对路径的项目目录，默认当前目录")
    a = ap.parse_args()
    if not math.isfinite(a.step) or a.step <= 0:
        ap.error("步长必须是大于 0 的有限数")
    try:
        analyze(a.project.expanduser().resolve() / Path(a.audio).expanduser(), a.step)
    except (OSError, subprocess.CalledProcessError, ValueError) as exc:
        ap.error(f"无法分析音频：{exc if isinstance(exc, ValueError) else type(exc).__name__}；请检查文件及 FFMPEG/PATH")


if __name__ == "__main__":
    main()
