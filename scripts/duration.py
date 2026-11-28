#!/usr/bin/env python3
"""测量自录人声或其他音频，生成 timeline.py 可直接读取的 TIMECODES.md。

用法（Python 3.9+，无第三方 Python 依赖）：
  python3 scripts/duration.py --proj <proj>
  python3 scripts/duration.py --proj <proj> public/voice/s01.wav public/voice/s02.mp3
  python3 scripts/duration.py --proj <proj> 'recordings/*.wav' --ids s01,s02 --fps 30

未指定文件时，按文件名排序读取 <proj>/public/voice 下的音频文件。
显式文件、通配符、--voice-dir 和 --out 的相对路径均相对 --proj（默认当前目录）。
默认写 <proj>/public/voice/TIMECODES.md；段 id 默认为文件名去掉扩展名，
也可用 --ids 按输入顺序命名。此表只记录音频长度，段间停顿由 timeline.py 设置。
PCM WAV 用标准库读取精确采样时长；其他格式读取 FFmpeg 的 Duration 元数据
（通常精确到 0.01 秒），不转码。FFmpeg 优先采用环境变量 FFMPEG，否则使用 PATH。
"""

import argparse
import glob
import math
import os
from pathlib import Path
import re
import subprocess
import sys
import wave


AUDIO_SUFFIXES = {".aac", ".aif", ".aiff", ".flac", ".m4a", ".mp3", ".ogg", ".opus", ".wav", ".wma"}
ID_PATTERN = re.compile(r"[\w.-]+", re.UNICODE)


def project_path(value, project):
    """相对路径统一从项目根目录解析。"""
    path = Path(value).expanduser()
    return path.resolve() if path.is_absolute() else (project / path).resolve()


def display_path(path, project):
    """生成清单仅写项目内相对路径；项目外素材仅记文件名。"""
    try:
        return path.relative_to(project).as_posix()
    except ValueError:
        return path.name


def duration(path, ffmpeg=None):
    """返回正数秒数；WAV 优先按采样数计算，其余格式读取 FFmpeg 元数据。"""
    path = Path(path)
    if not path.is_file():
        raise ValueError("音频文件不存在：{}".format(path))
    seconds = None
    if path.suffix.lower() == ".wav":
        try:
            with wave.open(str(path), "rb") as source:
                rate = source.getframerate()
                if rate > 0:
                    seconds = source.getnframes() / rate
        except (wave.Error, EOFError):
            pass  # 浮点 WAV 等标准库不支持的容器交给 FFmpeg。
    if seconds is None:
        executable = ffmpeg or os.environ.get("FFMPEG") or "ffmpeg"
        try:
            result = subprocess.run(
                [executable, "-nostdin", "-hide_banner", "-i", str(path)],
                capture_output=True,
                text=True,
                errors="replace",
                timeout=30,
            )
        except FileNotFoundError:
            raise ValueError("找不到 FFmpeg；请加入 PATH，或将 FFMPEG 设置为可执行文件路径")
        except subprocess.TimeoutExpired:
            raise ValueError("FFmpeg 读取时长超时：{}".format(path.name))
        # 只查看 -i 时 FFmpeg 通常以 1 退出；不能据此判定读取失败。
        match = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", result.stderr)
        if not match:
            raise ValueError("FFmpeg 读不到有效时长，请检查文件是否损坏或缺少音轨：{}".format(path.name))
        hours, minutes, remainder = match.groups()
        seconds = int(hours) * 3600 + int(minutes) * 60 + float(remainder)
    if not math.isfinite(seconds) or seconds <= 0:
        raise ValueError("音频时长必须大于零：{}".format(path.name))
    return seconds


def collect_files(inputs, project, voice_dir):
    if not inputs:
        if not voice_dir.is_dir():
            raise ValueError("找不到人声目录；请创建 public/voice 或显式指定音频文件")
        files = sorted(
            (path.resolve() for path in voice_dir.iterdir() if path.is_file() and path.suffix.lower() in AUDIO_SUFFIXES),
            key=lambda path: path.name,
        )
    else:
        files = []
        for value in inputs:
            candidate = project_path(value, project)
            matches = [candidate] if candidate.is_file() else sorted(Path(item).resolve() for item in glob.glob(str(candidate)))
            if not matches:
                raise ValueError("没有匹配的音频文件：{}".format(value))
            if any(not item.is_file() for item in matches):
                raise ValueError("输入包含目录；请指定音频文件或文件通配符：{}".format(value))
            files.extend(matches)
    if not files:
        raise ValueError("没有找到音频文件；请放入 public/voice 或显式指定文件")
    if len(set(files)) != len(files):
        raise ValueError("输入包含重复文件；请检查重叠的通配符或文件参数")
    return files


def markdown(rows, fps):
    lines = [
        "# 人声时长",
        "",
        "由 duration.py 生成；FPS = {:g}。seconds 是音频时长，frames = round(seconds × FPS)。".format(fps),
        "段间停顿和片尾留白由 timeline.py 设置；本表合计不包含停顿。",
        "",
        "| id | seconds | frames | file |",
        "| --- | ---: | ---: | --- |",
    ]
    for row in rows:
        filename = row["file"].replace("|", "&#124;").replace("\n", " ").replace("\r", " ")
        # 保留 float 往返精度，避免恰好半帧的 WAV 被小数截断后在 timeline.py 少一帧。
        lines.append("| {} | {} | {} | {} |".format(row["id"], repr(row["seconds"]), row["frames"], filename))
    lines.extend([
        "",
        "共 {} 段，音频合计 {:.6f} 秒；各段帧数合计 {} 帧。".format(
            len(rows), sum(row["seconds"] for row in rows), sum(row["frames"] for row in rows)
        ),
        "",
    ])
    return "\n".join(lines)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("files", nargs="*", help="音频文件或带引号的通配符；相对 --proj")
    parser.add_argument("--proj", default=".", help="项目根目录，默认当前目录")
    parser.add_argument("--voice-dir", default="public/voice", help="未给 files 时扫描的目录，默认 public/voice")
    parser.add_argument("--out", default="public/voice/TIMECODES.md", help="输出 Markdown 路径，默认 public/voice/TIMECODES.md")
    parser.add_argument("--ids", help="逗号分隔的段 id，与解析后的音频文件逐个对应；默认取文件名去扩展名")
    parser.add_argument("--fps", type=float, default=30, help="用于换算帧数的正数帧率，默认 30")
    args = parser.parse_args(argv)
    try:
        if not math.isfinite(args.fps) or args.fps <= 0:
            raise ValueError("--fps 必须为有限正数")
        project = Path(args.proj).expanduser().resolve()
        if not project.is_dir():
            raise ValueError("--proj 必须是已存在的项目目录")
        files = collect_files(args.files, project, project_path(args.voice_dir, project))
        ids = [value.strip() for value in args.ids.split(",")] if args.ids is not None else [path.stem for path in files]
        if len(ids) != len(files):
            raise ValueError("--ids 数量必须与解析后的音频文件数量一致（{} 个）".format(len(files)))
        for segment_id in ids:
            if not ID_PATTERN.fullmatch(segment_id) or segment_id in (".", ".."):
                raise ValueError("段 id 仅支持字母、数字、下划线、点和短横线；请重命名文件或传 --ids：{}".format(segment_id))
            if re.fullmatch(r"P\d*", segment_id):
                raise ValueError("段 id {} 是 timeline.py 的停顿标记；请重命名或传 --ids".format(segment_id))
        if len(set(ids)) != len(ids):
            raise ValueError("段 id 重复；同名的不同格式音频请用 --ids 分别命名")
        output = project_path(args.out, project)
        if output in files:
            raise ValueError("--out 不可覆盖输入音频文件")
        rows = []
        for segment_id, path in zip(ids, files):
            seconds = duration(path)
            frames = round(seconds * args.fps)
            if frames < 1:
                raise ValueError("音频短于半帧；请检查 --fps 或录音：{}".format(path.name))
            rows.append({"id": segment_id, "seconds": seconds, "frames": frames, "file": display_path(path, project)})
        # 全部输入验证成功后才写表，避免坏文件留下半份清单。
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(markdown(rows, args.fps), encoding="utf-8")
        for row in rows:
            print("{}\t{:.6f}s\t{} 帧".format(row["id"], row["seconds"], row["frames"]))
        print("合计\t{:.6f}s\t{} 帧（不含停顿）".format(sum(row["seconds"] for row in rows), sum(row["frames"] for row in rows)))
        print("已写入 {}".format(display_path(output, project)))
        return 0
    except (OSError, ValueError) as error:
        print("错误：{}".format(error), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
