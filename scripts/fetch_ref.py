#!/usr/bin/env python3
"""下载参考视频(拆解学习用):B 站 / YouTube / TikTok / X 等 yt-dlp 支持的站点。

用法:
  python3 scripts/fetch_ref.py "<链接,或整段分享文案>" --out refs --name 2026-01_讲解_某主题
  python3 scripts/fetch_ref.py "<链接>" --out refs --max-height 720

- 分享文案里混着别的字也行,脚本自己抠出第一个链接。
- 产物:refs/<name>.mp4(1080p 以内,优先 H.264 + AAC,方便逐帧看),并在 refs/SOURCES.md 记一行
  (日期、链接、文件、用途「拆解学习,不再分发」)。下完检查有没有视频流和音频流,打印分辨率、时长、大小。
- 需要 yt-dlp(越新越好,站点常改版,旧版下不了先升级):
    pip install -U "yt-dlp[default]"      或下载官方独立二进制 https://github.com/yt-dlp/yt-dlp/releases
  YT_DLP 环境变量可指定可执行文件;FFMPEG 指定 ffmpeg。
- YouTube 新版要 JS 运行时:PATH 里有 node 时自动加 --js-runtimes node。
- 下不了(抖音常见、要登录、被判成机器人):别去绕风控、别读浏览器 cookie;
  直接用 OBS / 系统录屏把原片完整录下来,放进同一个目录,再交给 scripts/breakdown.py。
- 参考片只拿来拆质感和节奏:不进仓库(refs/ 默认在 .gitignore 里)、不剪进自己的成片、不再分发。
"""
import argparse
import datetime as dt
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

FF = os.environ.get("FFMPEG") or "ffmpeg"


def find_ytdlp():
    exe = os.environ.get("YT_DLP") or shutil.which("yt-dlp")
    if not exe:
        raise SystemExit("找不到 yt-dlp。先装:pip install -U \"yt-dlp[default]\"(或设 YT_DLP 指向独立二进制)")
    return exe


def extract_url(text):
    m = re.search(r"https?://[^\s,,。;;\"'<>()()]+", text)
    if not m:
        raise SystemExit("没在输入里找到 http(s) 链接")
    return m.group(0).rstrip(".!?!?")


def probe(path):
    """用 ffmpeg -i 读流信息(不依赖 ffprobe)。"""
    r = subprocess.run([FF, "-hide_banner", "-i", str(path)], capture_output=True, text=True)
    err = r.stderr
    v = re.search(r"Stream .*Video: ([^,]+).*?, (\d{2,5})x(\d{2,5})", err)
    a = re.search(r"Stream .*Audio: ([^,]+)", err)
    d = re.search(r"Duration: (\d+):(\d+):([\d.]+)", err)
    fps = re.search(r"([\d.]+) fps", err)
    dur = int(d.group(1)) * 3600 + int(d.group(2)) * 60 + float(d.group(3)) if d else None
    return {
        "video": f"{v.group(1).split()[0]} {v.group(2)}x{v.group(3)}" if v else None,
        "audio": a.group(1).split()[0] if a else None,
        "duration": dur,
        "fps": float(fps.group(1)) if fps else None,
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("src", help="视频链接,或含链接的整段分享文案")
    ap.add_argument("--out", default="refs", help="下载目录,默认 refs/")
    ap.add_argument("--name", help="文件名(不含扩展名);默认用站点标题")
    ap.add_argument("--max-height", type=int, default=1080, help="最高分辨率,默认 1080")
    ap.add_argument("--note", default="拆解学习,不再分发", help="写进 SOURCES.md 的用途")
    a = ap.parse_args()

    url = extract_url(a.src)
    exe = find_ytdlp()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    stem = a.name or "%(title).60B"
    h = a.max_height
    fmt = (f"bv*[height<={h}][vcodec^=avc1]+ba[ext=m4a]/"
           f"bv*[height<={h}]+ba/b[height<={h}]/b")
    cmd = [exe, "-f", fmt, "--merge-output-format", "mp4", "--no-playlist",
           "--restrict-filenames" if not a.name else "--no-restrict-filenames",
           "-o", str(out / f"{stem}.%(ext)s"), "--print", "after_move:filepath"]
    if os.environ.get("FFMPEG"):
        cmd += ["--ffmpeg-location", os.environ["FFMPEG"]]
    if shutil.which("node"):
        ver = subprocess.run([exe, "--version"], capture_output=True, text=True).stdout.strip()
        if ver[:7] >= "2025.11":
            cmd += ["--js-runtimes", "node"]
    cmd.append(url)
    print("[fetch_ref] 下载:", url)
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.stderr.write(r.stderr[-2000:])
        raise SystemExit(
            "\n[fetch_ref] 下载失败。先升级 yt-dlp 再试一次;还不行就用录屏(见脚本说明),不要去绕登录或风控。")
    path = Path([ln for ln in r.stdout.splitlines() if ln.strip()][-1])
    info = probe(path)
    if not info["video"] or not info["audio"]:
        print(f"[fetch_ref] ⚠️ 流不全:视频={info['video']} 音频={info['audio']},拆声音需要音轨,换来源或录屏")
    size = path.stat().st_size / 1e6
    dur = f"{info['duration']:.1f}s" if info["duration"] else "?"
    print(f"[fetch_ref] ✅ {path}  {info['video']} {info['fps'] or '?'}fps  音频 {info['audio']}  {dur}  {size:.1f} MB")

    src = out / "SOURCES.md"
    if not src.exists():
        src.write_text("# 参考视频来源\n\n| 日期 | 文件 | 链接 | 用途 |\n|---|---|---|---|\n", encoding="utf-8")
    with src.open("a", encoding="utf-8") as f:
        f.write(f"| {dt.date.today()} | {path.name} | {url} | {a.note} |\n")
    print(f"[fetch_ref] 已登记 {src};下一步:python3 scripts/breakdown.py {path}")


if __name__ == "__main__":
    main()
