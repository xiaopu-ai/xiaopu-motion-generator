#!/usr/bin/env python3
"""把 page.json 填进模板，生成本地审核台的 index.html（配合 serve_local.py 用）。

用法：python3 scripts/review/local_page.py <page.json> <审核台目录>
  page.json 里 "kind": "media" 时用 player.html（媒体审核页），否则用 template.html（分镜 / 风格帧）。
  --prev <上一轮目录> [--changed S01,S02]：带上上一轮 feedback.json / page.json 的结论。
  上轮通过且未改的镜头置灰、翻页跳过；上轮要改的状态和意见钉在顶部，可跨多轮保留。
  不给 --changed 就比较分镜图；输出目录名以 -rN 结尾时自动找同级 -r(N-1)，--prev none 从头审。

分镜 / 风格帧 page.json：
  {"slug": "demo-hype-board", "title": "燃剪示例 · 分镜", "brand": "分镜 v1 · 46.3 秒 · 32 镜", "version": "board-v1",
   "end": 46.3, "sub": "分镜 v1 · 2026-11-11", "notes": ["<b>…</b>…", …],
   "shots": [{"id", "title", "t": [起秒, 止秒], "line": 口播 / 画面字, "concept": 画面说明, "sound": 声音, "prev": 上一版意见(可选),
              "boards": [[图名, "@镜内帧", 说明, 整片帧, "beat"|"end"|"trans"], …], "rep": 代表图名(可选)}],
   "music": [[起秒, 止秒, "段名"], …], "hits": [[秒, "冲击点"], …],
   "coverage": {"used", "total", "unused_n", "summary", "top_reused": [[名, 次]], "unused": {目录: [名]}}（可选，顶栏显示素材用量）}
  审核台目录里要有 frames/<图名>.jpg（1600×900）和 thumbs/<图名>.jpg（384×216）。转场图的图名以 T- 开头。
  版式和交互沿用 Remotion 工作区审核台（一屏一镜大画面、右侧窄栏、胶片条、←/→ ↑/↓ 1/2/3 键盘审片）；意见存在 serve_local.py 的 feedback.json。

媒体审核页 page.json（build_review.py --kind media 生成）：
  {"kind": "media", "slug", "title", "brand", "version", "sub", "notes": [...],
   "items": [{"id", "name", "file", "kind": "audio"|"video", "src": "media/<文件>", "dur": 秒, "size": 字节, "desc": 说明,
              "chapters": [[起秒, 止秒, "段名"], …], "marks": [[秒, "说明"], …], "peaks": [0–100 的波形峰值…]}]}
  审核台目录里要有 media/<文件>（可以是软链 / 硬链）。
"""
import argparse
import filecmp
import html
import json
import os
from pathlib import Path
import re
import sys
from html.parser import HTMLParser

HERE = os.path.dirname(os.path.abspath(__file__))
MARK = "const PAGE = /*PAGE*/"


def resolve_previous(out_dir, prev=None):
    """显式上一轮优先；none 关闭继承；否则只查找相邻编号的同级目录。"""
    out = Path(out_dir).resolve()
    if prev is not None:
        if str(prev).strip().lower() == "none":
            return None
        path = Path(prev).expanduser().resolve()
        if path.name == "feedback.json" and path.is_file():
            path = path.parent
        if not path.is_dir():
            raise ValueError(f"上一轮审核台目录不存在：{prev}")
    else:
        match = re.fullmatch(r"(.+)-r(\d+)", out.name)
        if not match or int(match[2]) == 0:
            return None
        number = str(int(match[2]) - 1)
        if match[2].startswith("0"):
            number = number.zfill(len(match[2]))
        path = out.with_name(f"{match[1]}-r{number}")
        if not path.is_dir():
            return None
        path = path.resolve()
    if path == out:
        raise ValueError("--prev 必须是另一轮目录，不能与 --out 相同")
    return path


def read_previous(prev_dir):
    """同时读取上一轮本轮反馈和页面里的 carry，未重审的镜头仍能接上更早结论。"""
    prev = Path(prev_dir)

    def read_object(path):
        if not path.is_file():
            return {}
        with path.open(encoding="utf-8") as handle:
            value = json.load(handle)
        if not isinstance(value, dict):
            raise ValueError(f"{path.name} 需要 JSON 对象")
        return value

    page = read_object(prev / "page.json")
    feedback = read_object(prev / "feedback.json")
    rows = page.get("shots", [])
    if not isinstance(rows, list):
        raise ValueError("上一轮 page.json 的 shots 需要数组")
    return {str(s["id"]): s for s in rows if isinstance(s, dict) and "id" in s}, feedback


def apply_previous(cfg, out_dir, prev_dir, changed=None, previous=None):
    """把上一轮结论写入 cfg.shots[].carry；changed=None 时保守比较图像和帧号。"""
    prev_shots, feedback = previous if previous is not None else read_previous(prev_dir)
    out, prev = Path(out_dir), Path(prev_dir)

    def is_changed(shot):
        if changed is not None:
            return shot["id"] in changed or shot["id"] not in prev_shots
        old = prev_shots.get(shot["id"])
        if not old or shot.get("boards") != old.get("boards"):
            return True
        for key in ("title", "t", "line", "concept", "sound", "note", "rep"):
            if shot.get(key, "") != old.get(key, ""):
                return True
        for board in shot.get("boards", []):
            for folder in ("frames", "thumbs"):
                a, b = out / folder / (board[0] + ".jpg"), prev / folder / (board[0] + ".jpg")
                if not a.is_file() or not b.is_file() or not filecmp.cmp(a, b, shallow=False):
                    return True
        return False

    for shot in cfg["shots"]:
        shot.pop("carry", None)
        record = feedback.get(shot["id"])
        record = record if isinstance(record, dict) else {}
        status = record.get("status") if isinstance(record.get("status"), str) else ""
        note = record.get("note") if isinstance(record.get("note"), str) else ""
        inherited_changed = False
        if not status and not note.strip():
            carry = (prev_shots.get(shot["id"]) or {}).get("carry") or {}
            if not isinstance(carry, dict):
                carry = {}
            status = carry.get("status") if isinstance(carry.get("status"), str) else ""
            note = carry.get("note") if isinstance(carry.get("note"), str) else ""
            # 通过后曾改过、却还没重新审核，不能在再下一轮变成「未改已通过」。
            inherited_changed = status == "ok" and carry.get("changed") is not False
        if status or note.strip():
            shot["carry"] = {"status": status, "note": note,
                             "changed": bool(inherited_changed or is_changed(shot))}
    return cfg


class _Notes(HTMLParser):
    """保留说明里已有的少量强调标签，其他内容按普通文字显示。"""

    allowed = {"b", "strong", "em", "code", "br"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag in self.allowed:
            self.parts.append(f"<{tag}>")

    def handle_endtag(self, tag):
        if tag in self.allowed and tag != "br":
            self.parts.append(f"</{tag}>")

    def handle_data(self, data):
        self.parts.append(html.escape(data))


def safe_note(value):
    parser = _Notes()
    parser.feed(str(value))
    parser.close()
    return "".join(parser.parts)


def _fill(tpl_name: str, page: dict, cfg: dict, n: int) -> str:
    t = open(os.path.join(HERE, tpl_name), encoding="utf-8").read()
    data = json.dumps(page, ensure_ascii=False).replace("</", "<\\/")
    assert t.count(MARK) == 1, f"{tpl_name} 里找不到唯一的 PAGE 数据行，模板被改过了？"
    t = t.replace("__TITLE__", html.escape(cfg.get("title", "审核台")))
    t = t.replace("__BRAND__", html.escape(cfg.get("brand", "")))
    t = t.replace("__N__", str(n))
    skipped = sum(s.get("carry", {}).get("status") == "ok" and s["carry"].get("changed") is False
                  for s in cfg.get("shots", []))
    t = t.replace("__REVIEW_N__", str(n - skipped))
    t = t.replace("__SKIP_N__", str(skipped))
    t = t.replace("__SUB__", html.escape(cfg.get("sub", "")))
    t = t.replace("__NOTES__", "\n".join(f"      <li>{safe_note(x)}</li>" for x in cfg.get("notes", [])) or "      <li>（没有改动说明）</li>")
    a = t.index(MARK) + len(MARK)
    b = t.index("/*END*/;", a)
    return t[:a] + data + t[b:]


def build(cfg: dict) -> str:
    if cfg.get("kind") == "media":
        return build_player(cfg)
    shots = cfg["shots"]
    if not shots or any(not s.get("boards") for s in shots):
        raise ValueError("分镜页需要至少一镜，且每镜至少一张图")
    page = {
        "slug": cfg.get("slug", "ftv"),
        "version": str(cfg.get("version", "v1")),
        "end": cfg.get("end", 0),
        "fps": cfg.get("fps", 30),
        "shots": [
            {k: s[k] for k in ("id", "title", "t", "line", "concept", "sound", "prev", "note", "carry") if k in s}
            | {"beats": [[b[1], b[2]] for b in s["boards"] if b[4] != "trans"]}
            for s in shots
        ],
        "music": cfg.get("music", []),
        "hits": cfg.get("hits", []),
        "boards": {s["id"]: s["boards"] for s in shots},
    }
    if cfg.get("coverage"):
        page["coverage"] = cfg["coverage"]
    page["boards"]["__rep"] = {s["id"]: s.get("rep") or next((b[0] for b in reversed(s["boards"]) if b[4] != "trans"), s["boards"][0][0]) for s in shots if s["boards"]}
    return _fill("template.html", page, cfg, len(shots))


def build_player(cfg: dict) -> str:
    items = cfg.get("items") or []
    if not items:
        raise ValueError("媒体页需要至少一条音视频")
    page = {"slug": cfg.get("slug", "ftv-media"), "version": str(cfg.get("version", "v1")), "items": items}
    return _fill("player.html", page, cfg, len(items))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("page", help="页面配置 page.json")
    ap.add_argument("out", help="审核台目录")
    ap.add_argument("--prev", help="上一轮目录（或 feedback.json）；默认按输出目录 -rN 找上一轮，none 从头审")
    ap.add_argument("--changed", help="这一轮改过的镜头 id，逗号分隔；默认比较分镜图")
    args = ap.parse_args()
    cfg = json.load(open(args.page, encoding="utf-8"))
    out_dir = args.out
    os.makedirs(out_dir, exist_ok=True)
    if cfg.get("kind") == "media":
        missing = [it["src"] for it in cfg.get("items", []) if not os.path.exists(os.path.join(out_dir, it["src"]))]
        if missing:
            print(f"⚠ 审核台目录里缺 {len(missing)} 个媒体文件：{missing[:6]}")
        open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8").write(build_player(cfg))
        print(f"✓ {os.path.join(out_dir, 'index.html')}：{len(cfg.get('items', []))} 条音视频")
        return
    try:
        previous = resolve_previous(out_dir, args.prev)
        if args.prev is not None and args.prev.strip().lower() == "none":
            for shot in cfg["shots"]:
                shot.pop("carry", None)
        if previous:
            changed = {x.strip() for x in args.changed.split(",") if x.strip()} if args.changed is not None else None
            unknown = (changed or set()) - {s["id"] for s in cfg["shots"]}
            if unknown:
                raise ValueError("--changed 有未知镜头：" + ",".join(sorted(unknown)))
            apply_previous(cfg, out_dir, previous, changed)
    except (ValueError, OSError) as exc:
        ap.exit(1, f"错误：{exc}\n")
    missing = [b[0] for s in cfg["shots"] for b in s["boards"] if not os.path.exists(os.path.join(out_dir, "frames", b[0] + ".jpg"))]
    if missing:
        print(f"⚠ frames/ 里缺 {len(missing)} 张图：{missing[:6]}…")
    open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8").write(build(cfg))
    # 记录在新一轮，保留旧轮原件；后续改版从这里继续接上结论。
    with open(os.path.join(out_dir, "page.json"), "w", encoding="utf-8") as handle:
        json.dump(cfg, handle, ensure_ascii=False, indent=2)
        handle.write("\n")
    print(f"✓ {os.path.join(out_dir, 'index.html')}：{len(cfg['shots'])} 镜，{sum(len(s['boards']) for s in cfg['shots'])} 张图")


if __name__ == "__main__":
    main()
