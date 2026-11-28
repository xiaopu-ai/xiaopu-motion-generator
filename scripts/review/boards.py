#!/usr/bin/env python3
"""从镜头 id + 整片帧号生成分镜审核台；真实渲图统一交给 ../stills.mjs 自动排队。

用法：python3 scripts/review/boards.py <项目目录> <镜头.json> [--composition Main] [--out <目录>]
      python3 scripts/review/boards.py <项目目录> <镜头.json> --no-render --source-dir <已有PNG目录>
改版：python3 scripts/review/boards.py <项目目录> <镜头.json> --out work/boards-r2 --prev work/boards-r1 --only S03,S04
镜头.json 可为数组或 {"fps":30,"composition":"Main","shots":[...]}：
  [{"id":"S01","title":"开场","from":0,"to":90,"frames":[0,{"frame":45,"label":"文字落定"},89]},
   {"id":"S02","frame":120,"line":"示例口播","concept":"示例画面","sound":"轻音效"}]
兼容 beats:[[整片帧,"说明"]]。只给 frame 时自动补一帧的镜头范围；推荐提供 from/to（to 不含）。
--plan 只打印选帧计划；--only S01,S02 只重渲指定镜头，页面仍列出全部镜头。
共用同一整片帧的镜头需一并加入 --only，避免覆盖未改镜头的审核图。
--prev <上一轮目录>：沿用上一轮的反馈；配合 --only 原样复制其他镜头的 frames/、thumbs/。
--out 以 -rN 结尾时自动找同级 -r(N-1)；显式 --prev none 从头审。
上一轮通过且未改的镜头置灰、翻页跳过，仍可手动点开；需改镜头顶部保留上一轮状态和意见。
产物：默认 <项目>/work/review/boards/{index.html,page.json,boards.json,frames/,thumbs/,_png/}。
意见：用 serve_local.py 开服务后，逐镜通过 / 要改 / 待定和文字意见写入同目录 feedback.json。
"""
import argparse
import datetime
import json
import math
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

import local_page


def frame_number(value, context):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or int(value) != value or value < 0:
        raise ValueError(f"{context} 必须是非负整数帧号")
    return int(value)


def load_plan(source, fps_override=None):
    with open(source, encoding="utf-8") as handle:
        doc = json.load(handle)
    cfg = doc if isinstance(doc, dict) else {}
    shots = cfg.get("shots") if isinstance(doc, dict) else doc
    fps = fps_override if fps_override is not None else cfg.get("fps", 30)
    if isinstance(fps, bool) or not isinstance(fps, (int, float)) or not math.isfinite(fps) or fps <= 0:
        raise ValueError("fps 必须大于 0")
    if not isinstance(shots, list) or not shots:
        raise ValueError("镜头表需要非空 shots 数组")
    seen, result = set(), []
    for index, shot in enumerate(shots):
        if not isinstance(shot, dict):
            raise ValueError(f"第 {index + 1} 镜必须是对象")
        sid = str(shot.get("id", ""))
        if not re.fullmatch(r"[\w.-]{1,160}", sid) or sid in seen or sid.startswith("__") or sid == "_all":
            raise ValueError(f"镜头 id 无效或重复：{sid!r}")
        seen.add(sid)
        raw_frames = shot.get("frames", shot.get("beats"))
        if raw_frames is None and "frame" in shot:
            raw_frames = [shot["frame"]]
        if not isinstance(raw_frames, list) or not raw_frames:
            raise ValueError(f"{sid} 需要 frame、frames 或 beats")
        frames = []
        for item in raw_frames:
            if isinstance(item, dict):
                value, label = item.get("frame"), str(item.get("label", item.get("note", "画面")))
            elif isinstance(item, list) and len(item) >= 2:
                value, label = item[0], str(item[1])
            else:
                value, label = item, "画面"
            frames.append((frame_number(value, sid), label))
        # 同一帧保留第一次说明，避免一张图片重复出现。
        unique = {}
        for frame, label in frames:
            unique.setdefault(frame, label)
        frames = sorted(unique.items())
        start = frame_number(shot.get("from", frames[0][0]), sid + ".from")
        end = frame_number(shot.get("to", frames[-1][0] + 1), sid + ".to")
        if end <= start or any(not start <= frame < end for frame, _ in frames):
            raise ValueError(f"{sid} 帧号必须在 from <= frame < to 范围内")
        boards = [[f"F{frame:04d}", f"@{frame - start}", label, frame, "beat"] for frame, label in frames]
        row = {"id": sid, "title": str(shot.get("title", sid)), "from": start, "to": end,
               "t": [start / fps, end / fps], "boards": boards, "rep": boards[-1][0]}
        for key in ("line", "concept", "sound", "prev", "note"):
            row[key] = str(shot.get(key, ""))
        result.append(row)
    return cfg, fps, result


def raw_image(folder, frame):
    for name in (f"f{frame:04d}.png", f"F{frame:04d}.png", f"{frame}.png"):
        path = folder / name
        if path.is_file():
            return path
    return folder / f"f{frame:04d}.png"


def copy_unchanged(entries, only, prev, out):
    """先把未重渲镜头的审核图原样复制过来，不复制旧 feedback.json。"""
    copies = []
    for row in entries:
        if row["id"] in only:
            continue
        for board in row["boards"]:
            for folder in ("frames", "thumbs"):
                source = prev / folder / (board[0] + ".jpg")
                if not source.is_file():
                    raise ValueError(f"上一轮缺 {row['id']} 的 {folder}/{board[0]}.jpg；新镜头或选帧改动请加入 --only")
                copies.append((source, out / folder / source.name))
    for source, target in copies:
        shutil.copy2(source, target)


def check_shared_frames(entries, only):
    """图片按整片帧命名；局部重渲不能静默覆盖其他镜头共用的图。"""
    if not only:
        return
    selected = {b[0] for row in entries if row["id"] in only for b in row["boards"]}
    affected = [(row["id"], sorted(selected & {b[0] for b in row["boards"]}))
                for row in entries if row["id"] not in only]
    affected = [(sid, frames) for sid, frames in affected if frames]
    if affected:
        details = "、".join(f"{sid}（{','.join(frames)}）" for sid, frames in affected)
        raise ValueError(f"--only 会覆盖其他镜头共用的审核图：{details}；请把这些镜头一并加入 --only")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("project", help="Remotion 项目目录")
    ap.add_argument("shots", help="镜头 JSON；帧号均为整片帧")
    ap.add_argument("--composition", help="整片 Composition id，默认 JSON 中的 composition 或 Main")
    ap.add_argument("--out", help="审核台目录，默认项目 work/review/boards")
    ap.add_argument("--source-dir", help="--no-render 时读取已有 f0000.png 的目录")
    ap.add_argument("--no-render", action="store_true", help="使用已有图片，不调用渲染器")
    ap.add_argument("--stills", help="覆盖静帧脚本路径；默认 SK/scripts/stills.mjs 或相邻 ../stills.mjs")
    ap.add_argument("--only", help="只重渲这些镜头（逗号分隔）；其他图片从 --prev 原样复制，或沿用输出目录已有图")
    ap.add_argument("--prev", help="上一轮审核台目录（或 feedback.json）；默认按 --out 的 -rN 找上一轮，none 从头审")
    ap.add_argument("--fps", type=float, help="覆盖 JSON 的 fps，默认 30")
    ap.add_argument("--title", help="页面标题")
    ap.add_argument("--version", default="v1", help="审核版本")
    ap.add_argument("--plan", action="store_true", help="只输出选帧计划 JSON")
    ap.add_argument("--serve", action="store_true", help="生成后前台启动服务")
    ap.add_argument("--port", type=int, default=8765, help="本地服务端口")
    args = ap.parse_args()
    try:
        cfg, fps, entries = load_plan(args.shots, args.fps)
        only = {x.strip() for x in (args.only or "").split(",") if x.strip()}
        if args.only is not None and not only:
            raise ValueError("--only 至少需要一个镜头 id")
        unknown = only - {row["id"] for row in entries}
        if unknown:
            raise ValueError("--only 有未知镜头：" + ",".join(sorted(unknown)))
        selected = [row for row in entries if not only or row["id"] in only]
        frames = sorted({board[3] for row in selected for board in row["boards"]})
        composition = args.composition or cfg.get("composition") or "Main"
        if args.plan:
            print(json.dumps({"composition": composition, "fps": fps, "frames": frames, "shots": entries}, ensure_ascii=False, indent=2))
            return
        if args.source_dir and not args.no_render:
            raise ValueError("--source-dir 仅与 --no-render 一起使用")
        check_shared_frames(entries, only)
        project = Path(args.project).resolve()
        if not project.is_dir():
            raise ValueError("项目目录不存在")
        out = Path(args.out).resolve() if args.out else project / "work/review/boards"
        prev = local_page.resolve_previous(out, args.prev)
        previous = local_page.read_previous(prev) if prev else None
        for folder in (out, out / "frames", out / "thumbs", out / "_png"):
            folder.mkdir(parents=True, exist_ok=True)
        if prev and only:
            copy_unchanged(entries, only, prev, out)
        png = Path(args.source_dir).resolve() if args.source_dir else out / "_png"
        if not args.no_render:
            sk = Path(os.environ["SK"]).resolve() if os.environ.get("SK") else Path(__file__).resolve().parents[2]
            stills = Path(args.stills).resolve() if args.stills else sk / "scripts/stills.mjs"
            node = os.environ.get("NODE") or shutil.which("node") or "node"
            subprocess.run([node, str(stills), "--project", str(project), "--composition", str(composition),
                            "--out-dir", str(png), "--frames", ",".join(map(str, frames))], cwd=project, check=True)
        missing = [frame for frame in frames if not raw_image(png, frame).is_file()]
        if missing:
            raise ValueError(f"缺静帧 {missing[:12]}；重渲或指定 --no-render --source-dir")
        try:
            from PIL import Image, ImageOps
        except ImportError:
            raise ValueError("需要 Pillow：python3 -m pip install Pillow")
        for frame in frames:
            with Image.open(raw_image(png, frame)) as image:
                image = ImageOps.exif_transpose(image).convert("RGB")
                for directory, size in (("frames", (1600, 900)), ("thumbs", (384, 216))):
                    ImageOps.contain(image, size, getattr(Image, "Resampling", Image).LANCZOS).save(out / directory / f"F{frame:04d}.jpg", quality=85)
        missing_boards = [board[0] for row in entries for board in row["boards"]
                          if not (out / "frames" / (board[0] + ".jpg")).is_file() or not (out / "thumbs" / (board[0] + ".jpg")).is_file()]
        if missing_boards:
            raise ValueError(f"其他镜头缺审核图片 {missing_boards[:12]}；先完整生成一轮，再使用 --only")
        end = max(row["to"] for row in entries) / fps
        page = {"slug": "motion-boards", "title": args.title or cfg.get("title", "分镜审核"),
                "brand": f"分镜 {args.version} · {len(entries)} 镜 · {end:.1f} 秒", "version": args.version,
                "sub": "分镜 · " + datetime.date.today().isoformat(), "end": end, "fps": fps,
                "shots": entries, "music": cfg.get("music", []), "hits": cfg.get("hits", []),
                "notes": cfg.get("notes", ["←/→ 换镜，↑/↓ 换图；1/2/3 = 通过 / 要改 / 待定。", "意见可写镜内帧（如 @12）；静帧审核通过后再看动态小样。"])}
        if prev:
            local_page.apply_previous(page, out, prev, changed=only if only else None, previous=previous)
        for name, data in (("page.json", page), ("boards.json", entries)):
            (out / name).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        (out / "index.html").write_text(local_page.build(page), encoding="utf-8")
        print(f"✓ {out / 'index.html'}：{len(entries)} 镜，{sum(len(row['boards']) for row in entries)} 张图")
        skipped = sum(row.get("carry", {}).get("status") == "ok" and row["carry"].get("changed") is False for row in entries)
        print(f"本轮要看 {len(entries) - skipped} 镜，跳过 {skipped} 镜" + (f"；上一轮：{prev.name}" if prev else ""))
        print(f"意见：{out / 'feedback.json'}")
        command = [sys.executable, str(Path(__file__).with_name("serve_local.py")), str(out), "--port", str(args.port)]
        print("服务：" + " ".join(command))
        if args.serve:
            os.execv(sys.executable, command)
    except (ValueError, OSError, subprocess.CalledProcessError) as exc:
        ap.exit(1, f"错误：{exc}\n")


if __name__ == "__main__":
    main()
