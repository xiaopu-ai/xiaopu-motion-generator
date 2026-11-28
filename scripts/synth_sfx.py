#!/usr/bin/env python3
"""用 numpy 合成柔和音效；无需联网、密钥或现成录音。

用法：
  python3 scripts/synth_sfx.py <项目目录>
  python3 scripts/synth_sfx.py <项目目录> --only wood felt tock-1
  python3 scripts/synth_sfx.py --list

输出 <项目>/public/sfx/*.wav：48 kHz、24 bit、立体声，峰值 −3 dBFS。
w-* 用于真实运镜，rise-* 是短气流，tock-* 是轻敲，fill 是刷擦，
sweep* 是扫光，wood / felt 是短促材质落点。它们并非每个动作都要响。
同一 seed 可复现全部波形。ffmpeg 从 FFMPEG 环境变量或 PATH 查找。
批量制作请从 scripts/queue.sh 排队调用本脚本。
"""

import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys
from typing import Iterator, Tuple

import numpy as np


SAMPLE_RATE = 48000
SOUND_NAMES = (
    "w-short", "w-short-2", "w-mid", "w-mid-2", "w-long", "w-down", "w-push",
    "rise-1", "rise-2", "rise-3", "tock-1", "tock-2", "tock-3", "fill",
    "sweep", "sweep-2", "wood", "felt",
)


def find_ffmpeg() -> str:
    command = os.environ.get("FFMPEG", "ffmpeg")
    executable = shutil.which(os.path.expanduser(command))
    if not executable:
        raise ValueError("找不到 ffmpeg；请安装到 PATH，或设置 FFMPEG 为可执行文件路径。")
    return executable


class Synthesizer:
    """固定采样率的短音效合成器，仅使用 numpy FFT。"""

    def __init__(self, seed: int):
        self.rng = np.random.default_rng(seed)

    def pink(self, length: int) -> np.ndarray:
        spectrum = np.fft.rfft(self.rng.standard_normal(length))
        bins = np.arange(len(spectrum), dtype=float)
        bins[0] = 1.0
        return np.fft.irfft(spectrum / np.sqrt(bins), length)

    def bandsweep(self, signal: np.ndarray, center: np.ndarray, q: float = 1.4) -> np.ndarray:
        hop, window_size = 256, 1024
        window = np.hanning(window_size)
        output = np.zeros(len(signal) + window_size)
        padded = np.pad(signal, (0, window_size))
        frequencies = np.fft.rfftfreq(window_size, 1 / SAMPLE_RATE)
        for start in range(0, len(signal), hop):
            segment = padded[start:start + window_size] * window
            frequency = center[min(start + window_size // 2, len(center) - 1)]
            bandwidth = frequency / q
            gain = np.exp(-0.5 * ((frequencies - frequency) / (bandwidth / 2)) ** 2)
            output[start:start + window_size] += np.fft.irfft(np.fft.rfft(segment) * gain, window_size) * window
        return output[:len(signal)] / 1.5

    @staticmethod
    def envelope(length: int, peak: float) -> np.ndarray:
        time = np.arange(length) / length
        return np.where(time < peak, (time / peak) ** 2.2, ((1 - time) / (1 - peak)) ** 1.6)

    @staticmethod
    def stereo(signal: np.ndarray, width: float = 0.18) -> np.ndarray:
        delay = int(0.0006 * SAMPLE_RATE)
        right = np.pad(signal, (delay, 0))[:len(signal)] * (1 - width) + signal * width
        return np.stack([signal, right], axis=1)

    def whoosh(self, seconds: float, peak: float, first: float, high: float, last: float,
               q: float = 1.3, low: float = 0.25) -> np.ndarray:
        length = round(seconds * SAMPLE_RATE)
        time = np.arange(length) / length
        frequency = np.where(
            time < peak,
            first + (high - first) * (time / peak) ** 1.5,
            high + (last - high) * ((time - peak) / (1 - peak)),
        )
        signal = self.bandsweep(self.pink(length), frequency, q)
        body = self.bandsweep(self.pink(length), np.full(length, 260.0), 0.9) * low
        return self.stereo((signal + body) * self.envelope(length, peak))

    def tock(self, frequency: float, decay: float) -> np.ndarray:
        length = round(0.09 * SAMPLE_RATE)
        signal = self.bandsweep(self.rng.standard_normal(length), np.full(length, frequency), 2.2)
        time = np.arange(length) / SAMPLE_RATE
        envelope = np.exp(-time / decay) * np.minimum(1, time / 0.0015)
        body = np.sin(2 * np.pi * 190 * time) * np.exp(-time / 0.012) * 0.35
        return self.stereo(signal * envelope + body)

    def material_hit(self, soft: bool) -> np.ndarray:
        seconds = 0.24 if soft else 0.14
        length = round(seconds * SAMPLE_RATE)
        time = np.arange(length) / SAMPLE_RATE
        frequency = 420.0 if soft else 1050.0
        noise = self.bandsweep(self.rng.standard_normal(length), np.full(length, frequency), 0.9 if soft else 1.8)
        attack = 0.006 if soft else 0.0018
        decay = 0.035 if soft else 0.018
        envelope = np.minimum(1, time / attack) * np.exp(-time / decay)
        # 极短低频体积感，与滤波噪声一起衰减，不保留持续音高。
        body = np.sin(2 * np.pi * (135 if soft else 215) * time) * np.exp(-time / 0.014)
        signal = (noise + body * (0.5 if soft else 0.3)) * envelope
        signal *= np.minimum(1, (seconds - time) / 0.01)
        return self.stereo(signal)

    def sounds(self) -> Iterator[Tuple[str, np.ndarray]]:
        parameters = [
            ("w-short", 0.38, 0.55, 420, 1300, 650, 1.3, 0.25),
            ("w-short-2", 0.34, 0.5, 380, 1150, 600, 1.1, 0.25),
            ("w-mid", 0.62, 0.55, 360, 1250, 520, 1.3, 0.25),
            ("w-mid-2", 0.58, 0.5, 450, 1400, 700, 1.6, 0.25),
            ("w-long", 0.95, 0.55, 300, 1100, 450, 1.2, 0.35),
            ("w-down", 0.5, 0.35, 1300, 900, 300, 1.3, 0.25),
            ("w-push", 0.7, 0.78, 300, 1500, 900, 1.5, 0.35),
            ("rise-1", 0.3, 0.6, 600, 1300, 900, 1.0, 0.1),
            ("rise-2", 0.28, 0.55, 700, 1450, 1000, 1.0, 0.1),
            ("rise-3", 0.32, 0.6, 550, 1200, 850, 0.9, 0.1),
        ]
        for name, *values in parameters:
            yield name, self.whoosh(*values)
        for name, frequency, decay in [("tock-1", 950, 0.012), ("tock-2", 1150, 0.010), ("tock-3", 800, 0.014)]:
            yield name, self.tock(frequency, decay)
        length = round(1.6 * SAMPLE_RATE)
        signal = self.bandsweep(self.pink(length), np.full(length, 900.0), 0.8)
        signal += self.bandsweep(self.pink(length), np.full(length, 400.0), 1.0) * 0.6
        time = np.arange(length) / length
        envelope = np.minimum(1, time / 0.075) * np.minimum(1, (1 - time) / 0.075)
        envelope *= 0.85 + 0.15 * np.sin(2 * np.pi * 9 * time)
        yield "fill", self.stereo(signal * envelope)
        yield "sweep", self.whoosh(0.9, 0.45, 700, 1900, 1200, 1.8, 0.15)
        yield "sweep-2", self.whoosh(0.8, 0.5, 650, 1700, 1100, 1.6, 0.15)
        yield "wood", self.material_hit(soft=False)
        yield "felt", self.material_hit(soft=True)


def write_wav(ffmpeg: str, path: Path, signal: np.ndarray) -> None:
    peak = float(np.abs(signal).max())
    if peak <= 0 or not np.isfinite(signal).all():
        raise ValueError("合成波形无有效信号：" + path.name)
    normalized = signal / peak * 10 ** (-3 / 20)
    temporary = path.with_suffix(".tmp.wav")
    try:
        result = subprocess.run(
            [ffmpeg, "-v", "error", "-nostdin", "-y", "-f", "f32le", "-ac", "2", "-ar", str(SAMPLE_RATE),
             "-i", "pipe:0", "-c:a", "pcm_s24le", str(temporary)],
            input=normalized.astype("<f4").tobytes(), stdout=subprocess.PIPE, stderr=subprocess.PIPE,
        )
        if result.returncode:
            raise ValueError("ffmpeg 写入失败：" + result.stderr.decode("utf-8", "replace").strip())
        temporary.replace(path)
    finally:
        if temporary.exists():
            temporary.unlink()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("project", nargs="?", type=Path, help="Remotion 项目根目录")
    parser.add_argument("--seed", type=int, default=20261128, help="随机种子（默认 20261128）")
    parser.add_argument("--only", nargs="+", choices=SOUND_NAMES, help="只输出指定声音，仍与完整生成保持相同波形")
    parser.add_argument("--list", action="store_true", help="列出声音名后退出")
    args = parser.parse_args()
    if args.list:
        print("\n".join(SOUND_NAMES))
        return 0
    if args.project is None:
        parser.error("需要项目目录，或使用 --list")
    try:
        ffmpeg = find_ffmpeg()
        output = args.project.expanduser().resolve() / "public" / "sfx"
        output.mkdir(parents=True, exist_ok=True)
        selected = set(args.only or SOUND_NAMES)
        count = 0
        for name, signal in Synthesizer(args.seed).sounds():
            if name in selected:
                path = output / (name + ".wav")
                write_wav(ffmpeg, path, signal)
                print("写入 {} ({:.3f}s, 峰值 −3 dBFS)".format(path, len(signal) / SAMPLE_RATE))
                count += 1
        print("完成：{} 条 numpy 合成音效。".format(count))
        return 0
    except (OSError, ValueError) as error:
        print("错误：{}".format(error), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
