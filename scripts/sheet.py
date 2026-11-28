#!/usr/bin/env python3
"""联系表：把 f*.png 静帧，或按频率从视频抽出的帧，拼成带标签的大图。

用法：
  python3 scripts/sheet.py work/stills --out out/sheet.jpg
  python3 scripts/sheet.py --video out/film.mp4 --fps 2 --out out/sheet.jpg
  python3 scripts/sheet.py --video out/film.mp4 --fps 5 --from 1.6 --to 8 --cols 6 --width 420
整片检查可用 2fps，动作检查用 5–10fps。FFMPEG 可指定可执行文件，
SK 可指定 Skill 根目录；视频抽帧自动经 scripts/queue.sh 排队。
"""
import argparse
import glob
import math
import os
from pathlib import Path
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFont

FF = os.environ.get("FFMPEG") or "ffmpeg"


def queue_video():
    if os.environ.get("XMG_QUEUE_HELD") == "1" or os.environ.get("XMG_QUEUE_ACTIVE") == "1":
        return
    skill = Path(os.environ.get("SK") or Path(__file__).resolve().parent.parent)
    queue = skill / "scripts" / "queue.sh"
    if not queue.is_file():
        raise SystemExit(f"找不到重任务队列：{queue}；请设置 SK 为 Skill 根目录")
    raise SystemExit(subprocess.call(["bash", str(queue), sys.executable, str(Path(__file__).resolve()), *sys.argv[1:]]))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("dir", nargs="?", help="含 f*.png 的目录；与 --video 二选一")
    ap.add_argument("--video", help="待抽帧的视频")
    ap.add_argument("--fps", type=float, default=2, help="每秒抽帧数，默认 2")
    ap.add_argument("--from", dest="a", type=float, default=0, help="抽帧起点（秒）")
    ap.add_argument("--to", dest="b", type=float, help="抽帧终点（秒，不含）")
    ap.add_argument("--cols", type=int, default=4)
    ap.add_argument("--width", type=int, default=640, help="每格宽度（像素）")
    ap.add_argument("--font", help="可选字体文件；默认使用 Pillow 内置字体")
    ap.add_argument("--out", help="输出图片；默认输入旁的 sheet.jpg")
    a = ap.parse_args()
    if bool(a.video) == bool(a.dir):
        ap.error("必须指定静帧目录或 --video，且不能同时指定")
    if not math.isfinite(a.fps) or a.fps <= 0 or a.cols < 1 or a.width < 1 or not math.isfinite(a.a) or a.a < 0 or (a.b is not None and (not math.isfinite(a.b) or a.b <= a.a)):
        ap.error("fps、cols、width 必须为正，时间范围须为 0 ≤ from < to")
    if a.video:
        if not Path(a.video).is_file():
            ap.error(f"视频不存在：{a.video}")
        queue_video()
        with tempfile.TemporaryDirectory(prefix="xmg-sheet-") as tmp:
            cmd = [FF, "-v", "error", "-filter_threads", "4", "-filter_complex_threads", "4", "-threads", "4", "-ss", str(a.a), "-i", a.video]
            if a.b is not None:
                cmd += ["-t", str(a.b - a.a)]
            cmd += ["-vf", f"fps={a.fps},scale={a.width}:-1", "-threads", "4", str(Path(tmp) / "f%04d.png")]
            subprocess.run(cmd, check=True)
            files = sorted(glob.glob(str(Path(tmp) / "f*.png")))
            ims = []
            for f in files:
                with Image.open(f) as im:
                    ims.append(im.convert("RGB"))
        labels = [f"{a.a + i / a.fps:.1f}s" for i in range(len(ims))]
        out = Path(a.out) if a.out else Path(a.video).resolve().parent / "sheet.jpg"
    else:
        files = sorted(glob.glob(str(Path(a.dir) / "f*.png")))
        ims = []
        for f in files:
            with Image.open(f) as im:
                ims.append(im.convert("RGB"))
        labels = [Path(f).stem[1:] for f in files]
        out = Path(a.out) if a.out else Path(a.dir) / "sheet.jpg"
    if not ims:
        raise SystemExit("没有找到帧；请检查路径和时间范围")
    tw, th = a.width, max(1, round(a.width * ims[0].height / ims[0].width))
    rows = (len(ims) + a.cols - 1) // a.cols
    sheet = Image.new("RGB", (a.cols * tw + (a.cols - 1) * 6, rows * th + (rows - 1) * 6), (40, 40, 40))
    draw = ImageDraw.Draw(sheet)
    if a.font:
        font = ImageFont.truetype(a.font, 22)
    else:
        try:
            font = ImageFont.load_default(size=22)
        except TypeError:  # Pillow < 10.1
            font = ImageFont.load_default()
    for i, (im, label) in enumerate(zip(ims, labels)):
        x, y = (i % a.cols) * (tw + 6), (i // a.cols) * (th + 6)
        sheet.paste(im.resize((tw, th), Image.Resampling.LANCZOS if hasattr(Image, "Resampling") else Image.LANCZOS), (x, y))
        draw.text((x + 8, y + 6), label, fill=(255, 255, 0), font=font)
    out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out, quality=88)
    print(f"✓ {out}  {sheet.width}×{sheet.height}，{len(ims)} 帧")


if __name__ == "__main__":
    try:
        main()
    except (OSError, subprocess.CalledProcessError) as exc:
        raise SystemExit(f"联系表失败：{exc}")
