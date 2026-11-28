#!/usr/bin/env python3
"""把人声秒数和字幕对齐到整片帧号，同时导出可选的 Scribe 逐字帧号。

用法（仅依赖 Python 3.9+ 标准库）：
  python3 "$SK/scripts/timeline.py" <proj> --order "s01,P60,s02,P,s03" \
      --gap 10 --pause 45 --tail 36 --fps 30
  python3 "$SK/scripts/timeline.py" --proj <proj> --order "s01,s02,s03"

读：<proj>/public/voice/TIMECODES.md（Markdown 表前两列为段 id、秒数）；
    <proj>/src/cues.json（[{seg, start, end, text}]，秒数相对本段成品音频）；
    <proj>/public/voice/check/<id>.scribe.json（可选，words[]）。
写：<proj>/src/data.ts；有 Scribe 时再写 <proj>/src/words.ts。
--timecodes / --cues / --check-dir / --out / --words-out 可覆盖路径，相对路径按项目解析。

相邻段默认留 --gap 帧；P 使用 --pause 帧，P60 使用 60 帧，均替代 gap。
P0 明确表示无间隔。停顿标记必须放在两段之间，段 id 不可重复。
--tail 是最后一段音频后的收尾帧。至少约 1.1 秒的停顿可作为配乐呼吸点，
重要画面亮相放在停顿前；长停顿由时间线安排，不必烘焙进 TTS。
改了人声、字幕、停顿或帧率后重跑；逐字帧号与时间线在同一次生成中更新，
避免旧脚本固定使用 30 fps 造成错位。
"""

import argparse
import json
import math
import re
from pathlib import Path


def project_path(proj, value, default):
    path = Path(value or default).expanduser()
    return path if path.is_absolute() else proj / path


def number(value, label):
    if isinstance(value, bool):
        raise ValueError(f"{label} 必须是有限数字")
    try:
        result = float(value)
    except (TypeError, ValueError):
        raise ValueError(f"{label} 必须是有限数字") from None
    if not math.isfinite(result):
        raise ValueError(f"{label} 必须是有限数字")
    return result


def read_timecodes(path):
    durations = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line.strip().startswith("|"):
            continue
        cells = [x.strip() for x in line.strip().strip("|").split("|")]
        if len(cells) < 2:
            continue
        try:
            seconds = float(cells[1])
        except ValueError:
            continue  # 表头和 Markdown 分隔线。
        ident = cells[0]
        if not re.fullmatch(r"[\w.-]+", ident) or ident in (".", "..") or re.fullmatch(r"P\d*", ident):
            raise ValueError(f"TIMECODES.md 段 id 无效：{ident!r}")
        if ident in durations:
            raise ValueError(f"TIMECODES.md 段 id 重复：{ident}")
        if not math.isfinite(seconds) or seconds <= 0:
            raise ValueError(f"TIMECODES.md 的 {ident} 秒数必须大于 0")
        durations[ident] = seconds
    if not durations:
        raise ValueError(f"{path.name} 没有时长记录；表前两列应为 id、秒数")
    return durations


def build_segments(order, durations, fps, gap, pause, tail):
    segments, cursor, pending = [], 0, None
    seen = set()
    for i, token in enumerate(order):
        if re.fullmatch(r"P\d*", token):
            if not segments or pending is not None or i == len(order) - 1:
                raise ValueError("P / P帧数 必须单独放在两段之间")
            pending = int(token[1:]) if token[1:] else pause
            continue
        if token not in durations:
            raise ValueError(f"TIMECODES.md 里没有 {token}")
        if token in seen:
            raise ValueError(f"--order 段 id 重复：{token}（查帧 API 要求 id 唯一）")
        if segments:
            cursor += gap if pending is None else pending
        pending = None
        frames = int(round(durations[token] * fps))
        if frames < 1:
            raise ValueError(f"{token} 时长不足一帧，请检查秒数或 --fps")
        segments.append({"id": token, "from": cursor, "frames": frames})
        seen.add(token)
        cursor += frames
    return segments, cursor + tail


def build_cues(cues, segments, durations, fps, minimum, total):
    if not isinstance(cues, list):
        raise ValueError("cues.json 必须是 [{seg, start, end, text}] 数组")
    starts = {s["id"]: s["from"] for s in segments}
    result = []
    for i, item in enumerate(cues, 1):
        if not isinstance(item, dict):
            raise ValueError(f"第 {i} 条字幕必须是对象")
        seg = item.get("seg")
        if not isinstance(seg, str) or seg not in starts:
            raise ValueError(f"第 {i} 条字幕的段 {seg!r} 没有排入 --order")
        text = item.get("text")
        if not isinstance(text, str) or not text.strip():
            raise ValueError(f"第 {i} 条字幕缺少非空 text")
        start = number(item.get("start"), f"第 {i} 条字幕 start")
        end = number(item.get("end"), f"第 {i} 条字幕 end")
        if start < 0 or end <= start or end > durations[seg] + max(0.05, 1 / fps):
            raise ValueError(f"第 {i} 条字幕时间无效或超过 {seg} 的音频时长")
        first = starts[seg] + int(round(start * fps))
        last = starts[seg] + int(round(min(end, durations[seg]) * fps))
        if last <= first:
            raise ValueError(f"第 {i} 条字幕不足一帧，请检查时间或 --fps")
        result.append({"seg": seg, "from": first, "to": last, "text": text})
    result.sort(key=lambda item: item["from"])
    # 很短的字幕会闪过：向后延长至最低显示时长，不侵入下一条。
    # 原本的重叠也一并收住；音频停顿内可继续显示前一条字幕。
    for i, item in enumerate(result):
        nxt = result[i + 1]["from"] if i + 1 < len(result) else total
        if nxt <= item["from"]:
            raise ValueError("有两条字幕在同一帧开始，请合并或调整时间")
        item["to"] = min(nxt, max(item["to"], item["from"] + minimum))
    return result


def build_words(check_dir, segments, durations, fps):
    result = {}
    for seg in segments:
        path = check_dir / (seg["id"] + ".scribe.json")
        if not path.is_file():
            continue
        source = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(source, dict) or not isinstance(source.get("words"), list):
            raise ValueError(f"{path.name} 缺少 words 数组")
        words = []
        for word in source["words"]:
            if not isinstance(word, dict):
                raise ValueError(f"{path.name} 含有非对象的 word")
            if word.get("type") != "word":
                continue
            text = word.get("text")
            start = number(word.get("start"), f"{path.name} word.start")
            if not isinstance(text, str) or not text or not 0 <= start < durations[seg["id"]]:
                raise ValueError(f"{path.name} 的 word 文本或时间无效，请用成品音频重新转写")
            words.append([text, seg["from"] + int(round(start * fps))])
        words.sort(key=lambda word: word[1])
        result[seg["id"]] = words
    return result


def data_source(segments, cues, total, args, order):
    # 所有节奏参数都留在生成文件中：只记 order，下次重跑会误用默认 gap/pause/tail。
    settings = json.dumps({"order": ",".join(order), "gap": args.gap, "pause": args.pause,
                           "tail": args.tail, "fps": args.fps, "min-cue": args.min_cue}, ensure_ascii=False)
    return "\n".join([
        "// 由 timeline.py 生成；改人声、字幕、停顿后重跑，不要手改。",
        "// 重跑参数（路径见脚本 --help）：" + settings,
        f"export const FPS = {args.fps};",
        f"export const TOTAL_FRAMES = {total};",
        "export type Seg = { id: string; from: number; frames: number };",
        "export const SEGMENTS: Seg[] = " + json.dumps(segments, ensure_ascii=False) + ";",
        "export type Cue = { seg: string; from: number; to: number; text: string };",
        "export const CUES: Cue[] = " + json.dumps(cues, ensure_ascii=False) + ";",
        "export const segFrom = (id: string): number => {",
        "  const s = SEGMENTS.find((item) => item.id === id);",
        "  if (!s) throw new Error(`找不到段 ${id}`);",
        "  return s.from;",
        "};",
        "/** 整条文字相等优先，再找本段第一条包含 text 的字幕，避免短字幕误命中前一条。 */",
        "export const cue = (seg: string, text: string): Cue => {",
        "  if (!text) throw new Error(`字幕查询不能为空 ${seg}`);",
        "  const c = CUES.find((x) => x.seg === seg && x.text === text)",
        "    ?? CUES.find((x) => x.seg === seg && x.text.includes(text));",
        "  if (!c) throw new Error(`找不到字幕 ${seg}:${text}`);",
        "  return c;",
        "};",
        "/** 词起帧的估计值：在字幕里按汉字 1、数字 0.8、字母 0.4 插值。精确跟字用 words.ts。 */",
        "export const at = (seg: string, text: string): number => {",
        "  const c = cue(seg, text);",
        "  const w = (s: string) => [...s].reduce((a, ch) => a +",
        "    (/[\\u4e00-\\u9fff]/.test(ch) ? 1 : /[0-9]/.test(ch) ? 0.8 : /[A-Za-z]/.test(ch) ? 0.4 : 0), 0);",
        "  const before = c.text.slice(0, c.text.indexOf(text));",
        "  const weight = w(c.text);",
        "  const fraction = weight > 0 ? w(before) / weight : [...before].length / [...c.text].length;",
        "  return Math.round(c.from + fraction * (c.to - c.from));",
        "};",
        "",
    ])


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("proj", nargs="?", help="项目目录（默认当前目录）")
    ap.add_argument("--proj", dest="project", help="项目目录，与位置参数二选一")
    ap.add_argument("--order", required=True, help='播放顺序，如 "s01,P60,s02,P,s03"')
    ap.add_argument("--gap", type=int, default=10, help="普通段间隔帧数（默认 10）")
    ap.add_argument("--pause", type=int, default=45, help="P 标记的帧数（默认 45）")
    ap.add_argument("--tail", type=int, default=36, help="片尾收束帧数（默认 36）")
    ap.add_argument("--fps", type=int, default=30, help="整片帧率（默认 30）")
    ap.add_argument("--min-cue", type=int, default=18, help="字幕最低显示帧数（默认 18，不越过下一条）")
    ap.add_argument("--timecodes", help="时长表（默认 public/voice/TIMECODES.md）")
    ap.add_argument("--cues", help="字幕秒数（默认 src/cues.json）")
    ap.add_argument("--check-dir", help="Scribe 目录（默认 public/voice/check）")
    ap.add_argument("--out", help="时间线输出（默认 src/data.ts）")
    ap.add_argument("--words-out", help="逐字输出（默认 src/words.ts）")
    args = ap.parse_args()
    if args.proj and args.project:
        ap.error("项目目录请用位置参数或 --proj，不能同时给")
    if args.fps <= 0 or min(args.gap, args.pause, args.tail, args.min_cue) < 0:
        ap.error("--fps 必须大于 0，间隔、收尾和最低字幕帧数不可为负")
    order = [x.strip() for x in args.order.split(",") if x.strip()]
    if not order:
        ap.error("--order 不可为空")
    proj = Path(args.project or args.proj or ".").expanduser().resolve()
    try:
        durations = read_timecodes(project_path(proj, args.timecodes, "public/voice/TIMECODES.md"))
        segments, total = build_segments(order, durations, args.fps, args.gap, args.pause, args.tail)
        raw_cues = json.loads(project_path(proj, args.cues, "src/cues.json").read_text(encoding="utf-8"))
        cues = build_cues(raw_cues, segments, durations, args.fps, args.min_cue, total)
        words = build_words(project_path(proj, args.check_dir, "public/voice/check"), segments, durations, args.fps)
        out = project_path(proj, args.out, "src/data.ts")
        words_out = project_path(proj, args.words_out, "src/words.ts")
        if out == words_out:
            raise ValueError("--out 与 --words-out 不能是同一个文件")
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(data_source(segments, cues, total, args, order), encoding="utf-8")
        # 原来有逐字文件、现在已无 Scribe 时也清空它，避免悄悄沿用旧的帧号。
        if words or words_out.exists():
            words_out.parent.mkdir(parents=True, exist_ok=True)
            words_out.write_text("// 由 timeline.py 生成；每段 [字或词, 整片起帧]。\n"
                                 "export const WORDS: Record<string, [string, number][]> = "
                                 + json.dumps(words, ensure_ascii=False) + ";\n", encoding="utf-8")
        print(f"✓ {out.name}：{len(segments)} 段，{len(cues)} 条字幕，共 {total} 帧 = {total / args.fps:.3f}s")
        print(f"✓ {words_out.name}：{len(words)} 段 Scribe" if words else "未发现 Scribe，跳过逐字帧号（已有逐字文件会清空）")
    except (OSError, ValueError, TypeError) as exc:
        ap.exit(1, f"错误：{exc}\n")


if __name__ == "__main__":
    main()
