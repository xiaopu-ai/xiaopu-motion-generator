#!/usr/bin/env python3
"""把局部重渲补丁按帧替换回成片，重新编码视频并保留原片音轨。

用法：
  python3 scripts/splice.py out/original.mp4 out/patch.mp4 --start 30 --end 60 --out out/fixed.mp4
帧号从 0 开始，替换区间为 [start, end)，上例的补丁必须恰好 30 帧。
补丁须与原片同尺寸、同恒定帧率；其自身音轨忽略。原片有音轨则原样复制，
无音轨则输出无音轨视频。用 trim=start_frame/end_frame + concat + setpts 重编码，
避免关键帧拼接丢帧；输出解码核对总帧数后才落盘。默认 CRF 16、libx264、4 线程。
FFMPEG 指定 ffmpeg，FFPROBE 可选（没有时用 ffmpeg 读取元信息并解码数帧）。
SK 指定 Skill 根目录；所有探测、解码和转码自动经 scripts/queue.sh 排队。
"""
import argparse
from fractions import Fraction
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

FF = os.environ.get("FFMPEG") or "ffmpeg"


def queue_splice():
    if os.environ.get("XMG_QUEUE_HELD") == "1" or os.environ.get("XMG_QUEUE_ACTIVE") == "1":
        return
    queue = Path(os.environ.get("SK") or Path(__file__).resolve().parent.parent) / "scripts" / "queue.sh"
    if not queue.is_file():
        raise RuntimeError(f"找不到重任务队列：{queue}；请设置 SK")
    raise SystemExit(subprocess.call(["bash", str(queue), sys.executable, str(Path(__file__).resolve()), *sys.argv[1:]]))


def decoded_count(path):
    result = subprocess.run([FF, "-v", "error", "-threads", "4", "-i", str(path), "-map", "0:v:0", "-an", "-sn", "-dn", "-vsync", "0", "-threads", "4", "-progress", "pipe:1", "-nostats", "-f", "null", "-"], capture_output=True, text=True, check=True)
    counts = re.findall(r"^frame=(\d+)\s*$", result.stdout, re.M)
    if not counts:
        raise RuntimeError(f"无法解码数帧：{path}")
    return int(counts[-1])


def ffmpeg_info(path):
    result = subprocess.run([FF, "-hide_banner", "-i", str(path)], capture_output=True, text=True)
    line = next((line for line in result.stderr.splitlines() if "Video:" in line), "")
    size = re.search(r"\b(\d{2,6})x(\d{2,6})\b", line)
    rate = re.search(r"([\d.]+) fps", line)
    sar = re.search(r"SAR (\d+):(\d+)", line)
    if not size or not rate:
        raise RuntimeError(f"无法读取视频尺寸/帧率：{path}；可通过 FFPROBE 指定 ffprobe")
    fps = Fraction(rate[1])
    # ffmpeg 摘要把 NTSC 帧率四舍五入；还原常见的精确有理数。
    for common in (Fraction(24000, 1001), Fraction(30000, 1001), Fraction(60000, 1001), Fraction(120000, 1001)):
        if abs(float(fps - common)) < 0.006:
            fps = common
            break
    return {"width": int(size[1]), "height": int(size[2]), "fps": fps, "sar": f"{sar[1]}/{sar[2]}" if sar else "1/1", "frames": decoded_count(path)}


def video_info(path):
    probe = os.environ.get("FFPROBE") or shutil.which("ffprobe")
    if not probe:
        return ffmpeg_info(path)
    result = subprocess.run([probe, "-v", "error", "-select_streams", "v:0", "-count_frames", "-show_entries", "stream=width,height,avg_frame_rate,r_frame_rate,sample_aspect_ratio,nb_read_frames", "-of", "json", str(path)], capture_output=True, text=True, check=True)
    streams = json.loads(result.stdout).get("streams", [])
    if not streams:
        raise RuntimeError(f"没有视频轨：{path}")
    stream = streams[0]
    try:
        fps = Fraction(stream["avg_frame_rate"])
        nominal = Fraction(stream.get("r_frame_rate", str(fps)))
    except (ValueError, ZeroDivisionError):
        raise RuntimeError(f"视频帧率不可读：{path}")
    if fps <= 0 or nominal != fps:
        raise RuntimeError(f"要求恒定帧率视频：{path}（avg={fps}，r={nominal}）；请先转为 CFR")
    count = stream.get("nb_read_frames", "N/A")
    sar = stream.get("sample_aspect_ratio", "1:1")
    return {"width": int(stream["width"]), "height": int(stream["height"]), "fps": fps, "sar": sar.replace(":", "/") if sar not in ("N/A", "0:1") else "1/1", "frames": int(count) if count != "N/A" else decoded_count(path)}


def build_filter(start, end, total, fps, sar):
    pieces, filters = [], []
    have_head, have_tail = start > 0, end < total
    if have_head and have_tail:
        filters.append("[0:v:0]split=2[head_source][tail_source]")
    if have_head:
        source = "head_source" if have_tail else "0:v:0"
        filters.append(f"[{source}]trim=start_frame=0:end_frame={start},setpts=PTS-STARTPTS,format=yuv420p,setsar={sar}[head]")
        pieces.append("[head]")
    filters.append(f"[1:v:0]trim=start_frame=0:end_frame={end - start},setpts=PTS-STARTPTS,format=yuv420p,setsar={sar}[patch]")
    pieces.append("[patch]")
    if have_tail:
        source = "tail_source" if have_head else "0:v:0"
        filters.append(f"[{source}]trim=start_frame={end}:end_frame={total},setpts=PTS-STARTPTS,format=yuv420p,setsar={sar}[tail]")
        pieces.append("[tail]")
    filters.append("".join(pieces) + f"concat=n={len(pieces)}:v=1:a=0,setpts=N/({fps}*TB)[video]")
    return ";".join(filters)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("original", type=Path, help="原片；保留其全部音轨")
    ap.add_argument("patch", type=Path, help="只包含待替换帧的补丁视频")
    ap.add_argument("--start", "--start-frame", dest="start", type=int, required=True, help="起始帧（包含）")
    ap.add_argument("--end", "--end-frame", dest="end", type=int, required=True, help="结束帧（不包含）")
    ap.add_argument("--out", type=Path, required=True, help="输出视频，如 fixed.mp4；PCM 音轨可用 .mkv 容器")
    ap.add_argument("--crf", type=int, default=16, help="libx264 CRF，0–51，默认 16")
    ap.add_argument("--preset", default="medium", choices=("ultrafast", "superfast", "veryfast", "faster", "fast", "medium", "slow", "slower", "veryslow"))
    ap.add_argument("--overwrite", action="store_true", help="允许替换已有输出文件")
    args = ap.parse_args()
    original, patch, output = (p.expanduser().resolve() for p in (args.original, args.patch, args.out))
    for path in (original, patch):
        if not path.is_file():
            ap.error(f"输入不存在：{path}")
    if output in (original, patch):
        ap.error("输出不能覆盖原片或补丁")
    if output.exists() and not args.overwrite:
        ap.error("输出已存在；如需替换请加 --overwrite")
    if not 0 <= args.start < args.end:
        ap.error("帧范围须满足 0 ≤ start < end（end 不包含）")
    if not 0 <= args.crf <= 51:
        ap.error("crf 必须为 0–51")
    if not output.suffix:
        ap.error("输出须有容器扩展名，如 .mp4、.mov 或 .mkv")
    queue_splice()
    source, repair = video_info(original), video_info(patch)
    total, needed = source["frames"], args.end - args.start
    if args.end > total:
        ap.error(f"end={args.end} 超过原片总帧数 {total}")
    if repair["frames"] != needed:
        ap.error(f"补丁应为 {needed} 帧，实际 {repair['frames']} 帧")
    if (source["width"], source["height"]) != (repair["width"], repair["height"]):
        ap.error("原片与补丁尺寸必须一致")
    if source["fps"] != repair["fps"]:
        ap.error(f"原片帧率 {source['fps']} 与补丁 {repair['fps']} 不一致")
    if source["width"] % 2 or source["height"] % 2:
        ap.error("yuv420p / libx264 输出要求宽高均为偶数")
    graph = build_filter(args.start, args.end, total, source["fps"], source["sar"])
    output.parent.mkdir(parents=True, exist_ok=True)
    fd, name = tempfile.mkstemp(prefix=".xmg-splice-", suffix=output.suffix, dir=str(output.parent))
    os.close(fd)
    temporary = Path(name)
    try:
        command = [FF, "-v", "error", "-y", "-filter_threads", "4", "-filter_complex_threads", "4", "-threads", "4", "-i", str(original), "-threads", "4", "-i", str(patch), "-filter_complex", graph, "-map", "[video]", "-map", "0:a?", "-map_metadata", "0", "-map_chapters", "0", "-c:v", "libx264", "-crf", str(args.crf), "-preset", args.preset, "-pix_fmt", "yuv420p", "-threads", "4", "-r", str(source["fps"]), "-c:a", "copy"]
        if output.suffix.lower() in (".mp4", ".mov", ".m4v"):
            command += ["-movflags", "+faststart"]
        subprocess.run([*command, str(temporary)], check=True)
        actual = decoded_count(temporary)
        if actual != total:
            raise RuntimeError(f"拼接后帧数不符：原片 {total}，输出 {actual}；未保存输出")
        os.replace(str(temporary), str(output))
    finally:
        temporary.unlink(missing_ok=True)
    print(f"✓ {output}；替换 [{args.start}, {args.end}) 共 {needed} 帧；核验输出 {total} 帧，帧率 {source['fps']}；保留原片音轨")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, RuntimeError, subprocess.CalledProcessError, KeyError, IndexError) as exc:
        raise SystemExit(f"帧级拼接失败：{exc}")
