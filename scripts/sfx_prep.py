#!/usr/bin/env python3
"""整理用户生成的音效：裁掉头部静音、峰归一至 −3 dBFS，按 catalog 文件名输出。

用法：
  python3 scripts/sfx_prep.py <项目目录> --input <原始音效目录>
  python3 scripts/sfx_prep.py <项目目录> --input <原始音效目录> --variant 2
  python3 scripts/sfx_prep.py <项目目录> --input <原始音效目录> --only ink-press --force

默认 catalog 为本 Skill 的 scripts/data/sfx_catalog.json（SK 可覆盖 Skill 根目录），
--catalog 可显式指定。读取 sounds 数组中的 id/file/source/prompt_id；input 或
source_file 可指定挑选好的源文件。否则先查同名文件，再查 <prompt_id>_vN.mp3。
源目录支持 mp3/wav/flac/m4a/ogg；输出 <项目>/public/sfx/<file> 为 48 kHz、
24 bit、立体声 WAV。只检查 synthesized 项是否存在，不替代其合成步骤。
缺源文件会给出警告；--strict 让缺失导致非零退出。已有文件默认跳过，--force 重做。
本脚本仅本地处理，不调用生成接口。ffmpeg 从 FFMPEG 环境变量或 PATH 查找。
批量转码请从 scripts/queue.sh 排队调用本脚本。
"""

import argparse
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import sys
from typing import Any, Dict, List, Optional, Tuple

import numpy as np


EXTENSIONS = (".mp3", ".wav", ".flac", ".m4a", ".ogg")
SYNTH_SOURCES = {"synthesized", "synth", "numpy"}


def find_ffmpeg() -> str:
    executable = shutil.which(os.path.expanduser(os.environ.get("FFMPEG", "ffmpeg")))
    if not executable:
        raise ValueError("找不到 ffmpeg；请安装到 PATH，或设置 FFMPEG 为可执行文件路径。")
    return executable


def load_catalog(path: Path) -> List[Dict[str, Any]]:
    data = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(data, dict) and "sounds" in data:
        data = data["sounds"]
    if isinstance(data, dict):
        rows = []
        for key, value in data.items():
            if not isinstance(value, dict):
                raise ValueError("catalog 需要 sounds 数组，或 id → 音效对象的字典。")
            row = dict(value)
            row.setdefault("id", key)
            rows.append(row)
        data = rows
    if not isinstance(data, list) or any(not isinstance(row, dict) for row in data):
        raise ValueError("catalog 的 sounds 必须为音效对象数组。")
    seen = set()
    for row in data:
        filename = row.get("file", row.get("filename"))
        if not isinstance(filename, str) or not filename:
            raise ValueError("catalog 音效缺少 file：{}".format(row.get("id", "未命名")))
        file_path = Path(filename)
        if file_path.is_absolute() or ".." in file_path.parts or file_path.suffix.lower() != ".wav":
            raise ValueError("catalog 的 file 必须为 public/sfx 内的相对 WAV 路径：" + filename)
        if filename in seen:
            raise ValueError("catalog 出现重复输出文件：" + filename)
        seen.add(filename)
        row["file"] = filename
        row.setdefault("id", file_path.stem)
    return data


def find_source(row: Dict[str, Any], source_directory: Path, variant: int) -> Optional[Path]:
    explicit = row.get("input", row.get("source_file"))
    if explicit:
        if not isinstance(explicit, str):
            raise ValueError("input/source_file 必须为源文件路径：" + str(row["id"]))
        candidate = Path(explicit).expanduser()
        if not candidate.is_absolute():
            candidate = source_directory / candidate
        return candidate if candidate.is_file() else None
    names = [Path(row["file"]).stem, row.get("prompt_id"), row["id"]]
    aliases = row.get("aliases", [])
    if isinstance(aliases, str):
        aliases = [aliases]
    if not isinstance(aliases, list):
        raise ValueError("aliases 必须为字符串或字符串数组。")
    names += aliases
    candidates = []
    for name in names:
        if not isinstance(name, str) or not name:
            continue
        base = Path(name)
        if base.is_absolute() or ".." in base.parts:
            raise ValueError("音效别名不能跳出源目录：" + name)
        if base.suffix.lower() in EXTENSIONS:
            candidates.append(source_directory / base)
        else:
            candidates.extend(source_directory / (name + extension) for extension in EXTENSIONS)
            candidates.extend(source_directory / (name + "_v{}".format(variant) + extension) for extension in EXTENSIONS)
    return next((candidate for candidate in candidates if candidate.is_file()), None)


def decode(ffmpeg: str, path: Path, sample_rate: int) -> np.ndarray:
    result = subprocess.run(
        [ffmpeg, "-v", "error", "-nostdin", "-i", str(path), "-vn", "-f", "f32le",
         "-ac", "2", "-ar", str(sample_rate), "pipe:1"],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    )
    if result.returncode:
        raise ValueError("无法读取 {}：{}".format(path.name, result.stderr.decode("utf-8", "replace").strip()))
    if not result.stdout or len(result.stdout) % 8:
        raise ValueError("音频为空或数据不完整：" + path.name)
    audio = np.frombuffer(result.stdout, dtype="<f4").reshape(-1, 2).astype(np.float64)
    if not np.isfinite(audio).all():
        raise ValueError("音频包含非有限样本：" + path.name)
    return audio


def trim_and_normalize(audio: np.ndarray, sample_rate: int, threshold_dbfs: float,
                       preroll_ms: float, target_dbfs: float) -> Tuple[np.ndarray, int]:
    # 5 ms RMS 窗避免单个编码尖峰误触发；首个有效窗之前保留少量起音。
    window_size = max(1, round(sample_rate * 0.005))
    energy = np.max(audio ** 2, axis=1)
    padded = np.pad(energy, (0, (-len(energy)) % window_size))
    rms = np.sqrt(np.mean(padded.reshape(-1, window_size), axis=1))
    active = np.flatnonzero(rms > 10 ** (threshold_dbfs / 20))
    if not len(active):
        raise ValueError("整条音效低于静音阈值；请先试听或降低 --silence-dbfs。")
    trim_samples = max(0, int(active[0]) * window_size - round(sample_rate * preroll_ms / 1000))
    audio = audio[trim_samples:].copy()
    peak = float(np.max(np.abs(audio)))
    if peak <= 0:
        raise ValueError("裁剪后没有有效音频。")
    audio *= 10 ** (target_dbfs / 20) / peak
    return audio, trim_samples


def write_wav(ffmpeg: str, path: Path, audio: np.ndarray, sample_rate: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".tmp.wav")
    try:
        result = subprocess.run(
            [ffmpeg, "-v", "error", "-nostdin", "-y", "-f", "f32le", "-ac", "2", "-ar", str(sample_rate),
             "-i", "pipe:0", "-c:a", "pcm_s24le", str(temporary)],
            input=audio.astype("<f4").tobytes(), stdout=subprocess.PIPE, stderr=subprocess.PIPE,
        )
        if result.returncode:
            raise ValueError("ffmpeg 写入失败：" + result.stderr.decode("utf-8", "replace").strip())
        temporary.replace(path)
    finally:
        if temporary.exists():
            temporary.unlink()


def main() -> int:
    skill_root = Path(os.environ.get("SK", Path(__file__).resolve().parent.parent)).expanduser()
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("project", type=Path, help="Remotion 项目根目录")
    parser.add_argument("--input", required=True, type=Path, help="生成或挑选好的原始音效目录")
    parser.add_argument("--catalog", type=Path, default=skill_root / "scripts/data/sfx_catalog.json", help="声音池 catalog JSON")
    parser.add_argument("--variant", type=int, default=1, help="查找 name_vN.mp3 的版本号（默认 1）")
    parser.add_argument("--only", nargs="+", help="只处理指定 id、文件名或文件 stem")
    parser.add_argument("--silence-dbfs", type=float, default=-45.0, help="头部静音的 5 ms RMS 阈值（默认 −45 dBFS）")
    parser.add_argument("--preroll-ms", type=float, default=5.0, help="保留的起音前余量（默认 5 ms）")
    parser.add_argument("--peak-dbfs", type=float, default=-3.0, help="归一化峰值（默认 −3 dBFS，必须 <0）")
    parser.add_argument("--sample-rate", type=int, default=48000, help="输出采样率（默认 48000）")
    parser.add_argument("--force", action="store_true", help="重新处理已有目标文件")
    parser.add_argument("--strict", action="store_true", help="缺失音效也以非零状态退出")
    args = parser.parse_args()
    if args.variant < 1 or args.sample_rate < 8000:
        parser.error("--variant 必须 ≥1，--sample-rate 必须 ≥8000")
    if not math.isfinite(args.silence_dbfs) or args.silence_dbfs >= 0:
        parser.error("--silence-dbfs 必须是小于 0 的有限数")
    if not math.isfinite(args.preroll_ms) or args.preroll_ms < 0:
        parser.error("--preroll-ms 必须是非负有限数")
    if not math.isfinite(args.peak_dbfs) or args.peak_dbfs >= 0:
        parser.error("--peak-dbfs 必须是小于 0 的有限数")
    try:
        rows = load_catalog(args.catalog.expanduser())
        if args.only:
            selected = set(args.only)
            rows = [row for row in rows if selected.intersection((str(row["id"]), row["file"], Path(row["file"]).stem))]
            matched = {value for row in rows for value in (str(row["id"]), row["file"], Path(row["file"]).stem)}
            unknown = selected - matched
            if unknown:
                raise ValueError("catalog 未找到：" + ", ".join(sorted(unknown)))
        ffmpeg = find_ffmpeg()
        source_directory = args.input.expanduser().resolve()
        if not source_directory.is_dir():
            raise ValueError("原始音效目录不存在：" + str(source_directory))
        output = args.project.expanduser().resolve() / "public/sfx"
        written = existing = missing = errors = 0
        for row in rows:
            target = output / row["file"]
            if str(row.get("source", "generated")).lower() in SYNTH_SOURCES:
                if target.is_file():
                    existing += 1
                else:
                    print("警告：缺合成音效 {}；请运行 synth_sfx.py <项目目录>。".format(row["file"]), file=sys.stderr)
                    missing += 1
                continue
            if target.is_file() and not args.force:
                print("跳过已有：" + row["file"])
                existing += 1
                continue
            source = find_source(row, source_directory, args.variant)
            if source is None:
                print("警告：缺少 {} 的源文件（查找同名音频及 {}_v{}.mp3）。".format(
                    row["file"], row.get("prompt_id", row["id"]), args.variant), file=sys.stderr)
                missing += 1
                continue
            try:
                audio = decode(ffmpeg, source, args.sample_rate)
                audio, removed = trim_and_normalize(audio, args.sample_rate, args.silence_dbfs, args.preroll_ms, args.peak_dbfs)
                write_wav(ffmpeg, target, audio, args.sample_rate)
                print("写入 {} ← {}；去头 {:.3f}s，长 {:.3f}s，峰值 {:.1f} dBFS".format(
                    row["file"], source.name, removed / args.sample_rate, len(audio) / args.sample_rate, args.peak_dbfs))
                written += 1
            except (OSError, ValueError) as error:
                print("错误：{}：{}".format(row["file"], error), file=sys.stderr)
                errors += 1
        print("完成：写入 {}，已有 {}，缺失 {}，失败 {}。".format(written, existing, missing, errors))
        return 1 if errors or (args.strict and missing) else 0
    except (OSError, ValueError) as error:
        print("错误：{}".format(error), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
