#!/usr/bin/env python3
"""音效建档与人声电平校准（仅 numpy，不依赖 scipy）。

用法：
  python3 scripts/sfx_probe.py public/sfx/*.wav --voice public/voice/*.mp3
  python3 scripts/sfx_probe.py public/sfx/tap.wav --project <项目目录>

输出时长、头部静音、50 ms K 加权 RMS 峰值时刻、K 峰值 dBFS、低于峰值
10 dB 以内的持续范围、频谱重心与低/中/高频能量比例。--voice 还输出有声帧
人声中位电平，及「音效峰值 = 人声中位」所需的线性倍数与 dB 增益。
点状音效通常可比人声中位低 0–5 dB；whoosh 可低 4–13 dB，最终须试听。
FFMPEG 环境变量可指定可执行文件，否则使用 PATH 中的 ffmpeg。
相对路径以 --project 为基准，默认当前目录。
"""
import argparse
import os
from pathlib import Path
import subprocess

import numpy as np


FF = os.path.expanduser(os.environ.get("FFMPEG") or "ffmpeg")
SR = 48000


def load(path):
    raw = subprocess.run([FF, "-v", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32).copy()
    if not len(x):
        raise ValueError("音频为空，无法分析")
    return x


def kweight(x):
    """ITU-R BS.1770 K 加权近似（源脚本频域实现：高架 +4 dB 与 38 Hz 高通）。"""
    n = 1
    while n < len(x):
        n *= 2
    spectrum = np.fft.rfft(x, n)
    s = 2j * np.pi * np.fft.rfftfreq(n, 1 / SR)
    w0, g, q = 2 * np.pi * 1681.97, 10 ** (3.999 / 20), 0.7071752
    h1 = (g * s**2 + np.sqrt(g) * w0 / q * s + w0**2) / (s**2 + w0 / q * s + w0**2)
    w1, q2 = 2 * np.pi * 38.13547, 0.5003270
    h2 = s**2 / (s**2 + w1 / q2 * s + w1**2)
    return np.fft.irfft(spectrum * np.abs(h1 * h2), n)[:len(x)]


def rms_curve(x, win=0.05, hop=0.005):
    w, h = int(SR * win), int(SR * hop)
    if len(x) < w:
        x = np.pad(x, (0, w - len(x)))
    cumulative = np.cumsum(np.concatenate([[0.0], x.astype(np.float64) ** 2]))
    starts = np.arange(0, len(x) - w + 1, h)
    return np.sqrt(np.maximum(0, cumulative[starts + w] - cumulative[starts]) / w), h / SR


def db(value):
    return 20 * np.log10(np.maximum(value, 1e-9))


def probe(path):
    x = load(path)
    duration = len(x) / SR
    k, hop = rms_curve(kweight(x))
    kd = db(k)
    index = int(np.argmax(kd))
    peak = kd[index]
    above = np.where(kd >= peak - 10)[0]
    envelope = np.abs(x)
    # 全静音没有起音；头部静音按完整时长报告。
    head = np.argmax(envelope >= envelope.max() * 0.01) / SR if envelope.max() > 0 else duration
    spectrum = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2
    freq = np.fft.rfftfreq(len(x), 1 / SR)
    total = spectrum.sum() + 1e-12
    centroid = float((spectrum * freq).sum() / total)
    bands = [spectrum[freq < 300].sum() / total, spectrum[(freq >= 300) & (freq < 3000)].sum() / total, spectrum[freq >= 3000].sum() / total]
    return {
        "dur": duration,
        "head": head,
        "peak_t": index * hop + 0.025,
        "kpeak": peak,
        "len10": (above[-1] - above[0]) * hop + 0.05 if len(above) else 0,
        "centroid": centroid,
        "bands": bands,
    }


def voice_median(paths):
    values = []
    for path in paths:
        k, _ = rms_curve(kweight(load(path)))
        kd = db(k)
        values.append(kd[kd > -45])
    if not values or not any(len(value) for value in values):
        raise ValueError("人声没有高于 -45 dBFS 的有声帧，无法校准增益")
    values = np.concatenate(values)
    return float(np.median(values)), float(np.percentile(values, 90))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("files", nargs="+", help="要分析的音效文件")
    ap.add_argument("--voice", nargs="*", default=[], help="作为电平参考的人声文件")
    ap.add_argument("--project", "--proj", type=Path, default=Path.cwd(), help="相对路径的项目目录，默认当前目录")
    a = ap.parse_args()
    root = a.project.expanduser().resolve()
    vm = None
    try:
        if a.voice:
            vm, v90 = voice_median([root / Path(path).expanduser() for path in a.voice])
            print(f"人声中位 {vm:.1f} dBFS(K,50 ms,有声帧)· p90 {v90:.1f}\n")
        print(f"{'文件':34s} {'时长':>6s} {'头静':>5s} {'峰@':>6s} {'K峰':>6s} {'-10dB长':>7s} {'重心Hz':>7s}  低/中/高%   {'0dB增益':>8s}")
        for path in a.files:
            result = probe(root / Path(path).expanduser())
            gain = ""
            if vm is not None:
                gain_db = vm - result["kpeak"]
                gain = f"{10 ** (gain_db / 20):6.3f}({gain_db:+.1f})" if result["kpeak"] > -180 else "静音"
            bands = "/".join(f"{value * 100:.0f}" for value in result["bands"])
            print(f"{os.path.basename(path):34s} {result['dur']:6.2f} {result['head']:5.3f} {result['peak_t']:6.3f} {result['kpeak']:6.1f} {result['len10']:7.3f} {result['centroid']:7.0f}  {bands:10s} {gain}")
    except (OSError, subprocess.CalledProcessError, ValueError) as exc:
        ap.error(f"无法分析音频：{exc if isinstance(exc, ValueError) else type(exc).__name__}；请检查文件及 FFMPEG/PATH")


if __name__ == "__main__":
    main()
