#!/usr/bin/env python3
"""用 Scribe 时间码与简易 YIN 基频筛查中文声调（Python 3.9+）。

用法：python3 scripts/tone_check.py --proj <项目> --id intro 曼=4 冲=4
或：python3 scripts/tone_check.py --audio voice.wav --scribe voice.scribe.json 字=2
默认读取 <项目>/public/voice/<段id>.mp3 与 public/voice/check/<段id>.scribe.json。
路径参数相对 --proj（默认当前目录）；--offset 用于时间码相对音频的秒偏移。
依赖 numpy 与 ffmpeg；ffmpeg 由 FFMPEG 环境变量指定，未设置时从 PATH 查找。
本脚本完全离线，无需密钥。--help 不加载 numpy，也不运行 ffmpeg。

一声平、二声升、四声降；三声和轻声只报告曲线，需结合上下文回听。
这只是筛查：变调、语调、识别误差与相邻字都会影响音高。多字词的字时间
按字数均分；短音节至少分析 0.14 秒，可能包含邻字，不能据此断言读错。
"""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys


SR = 16000
np = None


def load_numpy():
    global np
    if np is None:
        try:
            import numpy
        except ImportError as exc:
            raise ValueError("声调分析需要 numpy，请先运行 python3 -m pip install numpy") from exc
        np = numpy


def project_path(proj, value):
    path = Path(value).expanduser()
    return path if path.is_absolute() else proj / path


def load(path):
    executable = os.environ.get("FFMPEG") or "ffmpeg"
    ffmpeg = shutil.which(executable)
    if not ffmpeg:
        raise ValueError("找不到 ffmpeg，请安装到 PATH，或用 FFMPEG 环境变量指定可执行文件")
    result = subprocess.run(
        [ffmpeg, "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        capture_output=True,
    )
    if result.returncode:
        detail = result.stderr.decode("utf-8", errors="replace").strip()
        raise ValueError("ffmpeg 读取音频失败：" + detail)
    samples = np.frombuffer(result.stdout, dtype=np.float32)
    if not samples.size:
        raise ValueError("音频没有可分析的样本")
    return samples


def yin_f0(samples, fmin=70, fmax=420, win=0.025, hop=0.005, threshold=0.3):
    """差分与累计均值归一化，仅用 numpy，返回各窗的基频与步长。"""
    window, step = int(win * SR), max(1, int(hop * SR))
    tmin, tmax = max(2, int(SR / fmax)), int(SR / fmin)
    out = []
    for index in range(0, max(0, len(samples) - window - tmax + 1), step):
        frame = samples[index:index + window + tmax]
        if np.sqrt(np.mean(frame[:window] ** 2)) < 0.003:
            out.append(np.nan)
            continue
        difference = np.array([
            np.sum((frame[:window] - frame[lag:lag + window]) ** 2)
            for lag in range(tmax + 1)
        ])
        cmnd = np.ones(tmax + 1)
        cmnd[1:] = difference[1:] * np.arange(1, tmax + 1) / np.maximum(np.cumsum(difference[1:]), 1e-9)
        candidates = np.flatnonzero(cmnd[tmin:] < threshold)
        lag = tmin + (int(candidates[0]) if candidates.size else int(np.argmin(cmnd[tmin:])))
        if not candidates.size and cmnd[lag] > 0.5:
            out.append(np.nan)
            continue
        while lag < tmax and cmnd[lag + 1] < cmnd[lag]:
            lag += 1
        out.append(SR / lag)
    return np.asarray(out), hop


def slope(samples, start, end, fmin=70, fmax=420):
    end = max(end, start + 0.14)
    clip = samples[int(max(0, start - 0.01) * SR):int(max(0, end + 0.02) * SR)]
    f0, hop = yin_f0(clip, fmin=fmin, fmax=fmax)
    voiced = np.isfinite(f0)
    if voiced.sum() < 4:
        return None, None
    semitones = 12 * np.log2(f0[voiced] / 100.0)
    times = np.arange(len(f0))[voiced] * hop
    return float(np.polyfit(times, semitones, 1)[0]), float(np.mean(semitones))


def timed_characters(words):
    """Scribe 可能把几个汉字合为一词；此时平均分配该词时间。"""
    out = []
    for word in words:
        if word.get("type", "word") != "word":
            continue
        text = str(word.get("text", ""))
        chars = [ch for ch in text if re.match(r"[\u3400-\u9fffA-Za-z0-9]", ch)]
        if not chars:
            continue
        start, end = float(word["start"]), float(word["end"])
        if not (0 <= start <= end):
            raise ValueError("Scribe 时间码必须满足 0 <= start <= end")
        step = (end - start) / len(chars)
        out.extend({"text": ch, "start": start + index * step, "end": start + (index + 1) * step}
                   for index, ch in enumerate(chars))
    return out


def main():
    parser = argparse.ArgumentParser(description="用逐字时间码与音高走向筛查中文声调；结果需回听确认。")
    parser.add_argument("targets", nargs="+", metavar="字=声调", help="检查目标，可传多个；声调为 1、2、3、4、5")
    parser.add_argument("--proj", default=".", help="视频项目目录，默认当前目录")
    parser.add_argument("--id", help="分段 id；默认使用该段的 public/voice 音频和 check 时间码")
    parser.add_argument("--audio", help="音频路径，相对 --proj；覆盖默认段音频")
    parser.add_argument("--scribe", help="Scribe JSON 路径，相对 --proj；覆盖默认时间码")
    parser.add_argument("--offset", type=float, default=0, help="加到时间码上的音频偏移秒数，默认 0")
    parser.add_argument("--fmin", type=float, default=70, help="最低基频 Hz，默认 70")
    parser.add_argument("--fmax", type=float, default=420, help="最高基频 Hz，默认 420")
    parser.add_argument("--fail-on-mismatch", action="store_true", help="若一、二、四声走向不符，返回退出码 1")
    args = parser.parse_args()
    if not 20 <= args.fmin < args.fmax <= SR / 2:
        parser.error("基频范围必须满足 20 <= --fmin < --fmax <= 8000")
    if args.id and (args.id in (".", "..") or "/" in args.id or "\\" in args.id):
        parser.error("--id 不能包含路径分隔符")
    if not args.id and not (args.audio and args.scribe):
        parser.error("请指定 --id，或同时指定 --audio 和 --scribe")
    targets = {}
    for target in args.targets:
        match = re.fullmatch(r"([\u3400-\u9fff])=([1-5])", target)
        if not match:
            parser.error("目标格式为单个汉字=声调，例如 字=4；声调只能为 1 至 5")
        targets[match[1]] = match[2]
    proj = Path(args.proj).expanduser().resolve()
    audio = project_path(proj, args.audio or f"public/voice/{args.id}.mp3")
    scribe = project_path(proj, args.scribe or f"public/voice/check/{args.id}.scribe.json")
    with scribe.open(encoding="utf-8") as handle:
        transcript = json.load(handle)
    if not isinstance(transcript, dict) or not isinstance(transcript.get("words"), list):
        raise ValueError("Scribe JSON 必须包含 words 数组")
    words = timed_characters(transcript["words"])
    found = [(index, word) for index, word in enumerate(words) if word["text"] in targets]
    if not found:
        raise ValueError("时间码里未找到任何目标汉字")
    load_numpy()
    samples = load(audio)
    count_bad = 0
    count_unknown = 0
    for index, word in found:
        start, end = word["start"] + args.offset, word["end"] + args.offset
        context = "".join(item["text"] for item in words[max(0, index - 3):index + 4])
        if start < 0 or end > len(samples) / SR:
            pitch_slope = None
        else:
            pitch_slope, _ = slope(samples, start, end, fmin=args.fmin, fmax=args.fmax)
        if pitch_slope is None:
            count_unknown += 1
            print(f"? {start:7.2f}s {context}（无可靠基频或超出音频范围）")
            continue
        kind = "降" if pitch_slope < -8 else "升" if pitch_slope > 8 else "平"
        tone = targets[word["text"]]
        expected = {"4": "降", "2": "升", "1": "平"}.get(tone)
        mismatch = bool(expected and kind != expected)
        count_bad += int(mismatch)
        marker = "✗" if mismatch else "✓" if expected else "?"
        note = f"期望 {tone} 声" if expected else f"{tone} 声需回听"
        print(f"{marker} {start:7.2f}s 斜率 {pitch_slope:+6.1f} 半音/秒 {kind} {context}（{note}）")
    missing = sorted(set(targets) - {word["text"] for _, word in found})
    if missing:
        print("未出现的目标：" + "、".join(missing))
    print(f"共 {len(found)} 处，走向不符 {count_bad} 处，无法测量 {count_unknown} 处；请回听确认。")
    return 1 if args.fail_on_mismatch and count_bad else 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (ValueError, OSError, KeyError, TypeError) as exc:
        print(f"错误：{exc}", file=sys.stderr)
        raise SystemExit(1)
