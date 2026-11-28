#!/usr/bin/env python3
"""拆解参考视频的机械部分:读元数据 → 切镜抽关键帧 → 全片联系表 → (可选)逐句文稿 → 写好骨架的 .breakdown.md。

用法:
  python3 scripts/breakdown.py refs/2026-01_讲解_某主题.mp4
  python3 scripts/breakdown.py refs/xx.mp4 --scene 0.3 --sheet-fps 2 --transcribe
  python3 scripts/breakdown.py refs/xx.mp4 --detail 12.5 18     # 某一段 10fps 细看动作

产物(默认放在 refs/<视频名>/):
  meta.json            时长、分辨率、帧率、有无音轨
  cuts.csv             切点(秒、帧)和每镜时长
  shots/s###_<秒>.jpg  每镜第一帧
  sheet.jpg            全片 2fps 联系表(一镜到底的片子切镜抓不到,就看它)
  detail_<a>-<b>.jpg   --detail 指定段 10fps 联系表
  transcript/          --transcribe 时的逐字 / 逐句文稿(要 ELEVENLABS_API_KEY,见 transcribe.py)
  <视频名>.breakdown.md 骨架:总体数字已填好;画面 / 文本 / 声音 / 动效 / 复现方案留给你逐镜看图后填

脚本只做量得出来的部分。看图下结论(这一镜几层、字怎么叠、动作踩在哪个字上)是 agent 的活:
逐张读 shots/ 和 sheet.jpg,按 references/breakdown.md 的四样拆,动效用 references/motion-vocab.md 的词条名。
看抽帧推断的缓动、音效细节标「推断」,不假装精确。抽帧和联系表经 scripts/queue.sh 排队。
"""
import argparse
import csv
import json
import os
from pathlib import Path
import re
from statistics import median
import subprocess
import sys

FF = os.environ.get("FFMPEG") or "ffmpeg"
HERE = Path(__file__).resolve().parent


def queue_self():
    if os.environ.get("XMG_QUEUE_HELD") == "1" or os.environ.get("XMG_QUEUE_ACTIVE") == "1":
        return
    q = HERE / "queue.sh"
    raise SystemExit(subprocess.call(["bash", str(q), sys.executable, str(Path(__file__).resolve()), *sys.argv[1:]]))


def meta(path):
    err = subprocess.run([FF, "-hide_banner", "-i", str(path)], capture_output=True, text=True).stderr
    v = re.search(r"Stream .*Video: .*?, (\d{2,5})x(\d{2,5})", err)
    d = re.search(r"Duration: (\d+):(\d+):([\d.]+)", err)
    fps = re.search(r"([\d.]+) (?:fps|tbr)", err)
    return {
        "file": str(path),
        "duration": int(d.group(1)) * 3600 + int(d.group(2)) * 60 + float(d.group(3)) if d else None,
        "width": int(v.group(1)) if v else None,
        "height": int(v.group(2)) if v else None,
        "fps": float(fps.group(1)) if fps else None,
        "has_audio": bool(re.search(r"Stream .*Audio:", err)),
    }


def scene_cuts(path, thr, shots_dir):
    shots_dir.mkdir(parents=True, exist_ok=True)
    for old in shots_dir.glob("s*.jpg"):
        old.unlink()
    tmp = shots_dir / "_s%04d.jpg"
    r = subprocess.run([FF, "-hide_banner", "-threads", "4", "-i", str(path), "-vf",
                        f"select='eq(n,0)+gt(scene,{thr})',showinfo,scale=640:-1", "-vsync", "vfr",
                        "-q:v", "3", "-threads", "4", str(tmp)], capture_output=True, text=True)
    times = [float(t) for t in re.findall(r"pts_time:([\d.]+)", r.stderr)]
    files = sorted(shots_dir.glob("_s*.jpg"))
    out = []
    for i, (t, f) in enumerate(zip(times, files), 1):
        dst = shots_dir / f"s{i:03d}_{t:07.2f}.jpg"
        f.rename(dst)
        out.append((t, dst))
    return out


def sheet(path, fps, out, a=None, b=None, cols=6, width=360):
    cmd = [sys.executable, str(HERE / "sheet.py"), "--video", str(path), "--fps", str(fps),
           "--cols", str(cols), "--width", str(width), "--out", str(out)]
    if a is not None:
        cmd += ["--from", str(a), "--to", str(b)]
    subprocess.run(cmd, check=True)


SKELETON = """# 拆解 · {name}

> 来源见 SOURCES.md。抽帧和联系表在本目录;看图推断的数(缓动、帧数、音效位置)都标「推断」。
> 只学质感、节奏和打法;选题、文案、动作编排是对方的原创,不照搬。

## 一、总体

| 项 | 值 |
|---|---|
| 时长 | {dur} |
| 画幅 / 帧率 | {w}×{h} / {fps} |
| 切镜数(场景检测,阈值 {thr}) | {n} 镜;中位镜长 {med} 秒;最长 {mx} 秒 |
| 音轨 | {audio} |
| 叙事结构 | (开场钩子在几秒落下?几段?每段讲什么?) |
| 节奏 | (多久一个画面变化?换配乐 / 换章在几秒?) |

## 二、逐镜表

> 切镜抓不到的一镜到底段,对着 sheet.jpg 按动作分拍。动效写 references/motion-vocab.md 里的词条名(参数)。

| # | 时间 | 镜长 | 画面(这一拍要观众看见什么;几层) | 动效 | 缓动 / 帧数 | 作用 |
|---|---|---|---|---|---|---|
{rows}

## 三、画面

- 一镜是几层拼的(后景 / 主体 / 前景 / 镜头层),各是什么:
- 画面类型图谱(露脸、整屏截图、窗口 + 大字、纵深分层、数据镜头、章节卡…),每类说到什么内容时用、代表帧:
- 颜色(取样 hex)、强调色给了谁:
- 主体占画面多大、留白在哪、手机上看不看得清:

## 四、文本

- 字体(候选 + 免费替代):
- 七层里用了哪几层(字体、叠色、投影、内发光、外发光、材质、装饰):
- 字号阶梯、中英文搭配、关键词怎么强调:
- 画面字和字幕怎么分工(画面字是浓缩还是补充):

## 五、声音

- 配乐:几首、多久换一次、换在什么内容上、怎么接:
- 音效:配在哪些动作上、哪些不配、有没有连着用同一种声音:
- 人声和配乐的差(说话时配乐低多少)、停顿怎么托:

## 六、动效

- 入场 / 出场(几帧、什么曲线、行程多少 px、落定后停多久):
- 运镜(推拉、钻进窗口、纵深):
- 转场(用了哪几种接法,各自怎么做):
- 节奏(动作踩在口播的哪个字上):

## 七、复现方案

| 效果 | 质感可对标 / 编排属原创 | 用 template/src/kit 的哪个,或新写思路 |
|---|---|---|

## 一句话总结

最值得学的三个手法:
"""


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video")
    ap.add_argument("--out", help="输出目录,默认 <视频所在目录>/<视频名>/")
    ap.add_argument("--scene", type=float, default=0.25, help="场景检测阈值,默认 0.25(切点漏了调低)")
    ap.add_argument("--sheet-fps", type=float, default=2)
    ap.add_argument("--detail", nargs=2, type=float, metavar=("FROM", "TO"), help="某段 10fps 联系表")
    ap.add_argument("--transcribe", action="store_true", help="调 scripts/transcribe.py 出逐句文稿")
    ap.add_argument("--force", action="store_true", help="覆盖已有的 .breakdown.md")
    a = ap.parse_args()

    video = Path(a.video).resolve()
    if not video.is_file():
        ap.error(f"找不到视频:{video}")
    queue_self()
    out = Path(a.out).resolve() if a.out else video.parent / video.stem
    out.mkdir(parents=True, exist_ok=True)

    m = meta(video)
    (out / "meta.json").write_text(json.dumps(m, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[breakdown] {m['width']}x{m['height']} {m['fps']}fps {m['duration']:.1f}s 音轨={m['has_audio']}")

    if a.detail:
        f0, f1 = a.detail
        sheet(video, 10, out / f"detail_{f0:g}-{f1:g}.jpg", f0, f1, cols=10, width=240)
        print(f"[breakdown] ✅ {out}/detail_{f0:g}-{f1:g}.jpg")
        return

    cuts = scene_cuts(video, a.scene, out / "shots")
    dur = m["duration"] or (cuts[-1][0] if cuts else 0)
    fps = m["fps"] or 30
    lens = [((cuts[i + 1][0] if i + 1 < len(cuts) else dur) - t) for i, (t, _) in enumerate(cuts)]
    with (out / "cuts.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["shot", "start_s", "start_frame", "len_s", "frame_file"])
        for i, ((t, p), ln) in enumerate(zip(cuts, lens), 1):
            w.writerow([i, f"{t:.2f}", round(t * fps), f"{ln:.2f}", f"shots/{p.name}"])
    print(f"[breakdown] 切镜 {len(cuts)} 处 → {out}/cuts.csv、shots/")
    if dur and len(cuts) < max(3, dur / 20):
        print("[breakdown] 切点很少:可能是一镜到底,按 sheet.jpg 分拍;或把 --scene 调低(如 0.15)再跑")

    sheet(video, a.sheet_fps, out / "sheet.jpg")
    print(f"[breakdown] 联系表 → {out}/sheet.jpg")

    if a.transcribe:
        if not m["has_audio"]:
            print("[breakdown] 没有音轨,跳过转写")
        elif not os.environ.get("ELEVENLABS_API_KEY"):
            print("[breakdown] 没有 ELEVENLABS_API_KEY,跳过转写(也可以用 whisper 自己转)")
        else:
            subprocess.run([sys.executable, str(HERE / "transcribe.py"), "--proj", str(out), str(video),
                            "--out", str(out / "transcript")], check=False)

    md = out / f"{video.stem}.breakdown.md"
    if md.exists() and not a.force:
        print(f"[breakdown] {md.name} 已存在,没覆盖(--force 覆盖)")
        return
    srt = sorted(lens)
    rows = "\n".join(
        f"| {i} | {int(t // 60)}:{t % 60:05.2f} | {ln:.1f}s | ![](shots/{p.name}) | | | |"
        for i, ((t, p), ln) in enumerate(zip(cuts, lens), 1)
    ) or "| 1 | | | | | | |"
    md.write_text(SKELETON.format(
        name=video.stem,
        dur=f"{dur:.1f} 秒" if dur else "?",
        w=m["width"], h=m["height"], fps=m["fps"], thr=a.scene, n=len(cuts),
        med=f"{median(srt):.1f}" if srt else "?", mx=f"{srt[-1]:.1f}" if srt else "?",
        audio="有" if m["has_audio"] else "无(拆不了声音,换来源或录屏)",
        rows=rows,
    ), encoding="utf-8")
    print(f"[breakdown] ✅ 骨架 → {md}\n下一步:逐张读 shots/ 和 sheet.jpg,把三到七节填完。")


if __name__ == "__main__":
    main()
