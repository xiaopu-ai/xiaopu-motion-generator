#!/usr/bin/env python3
"""将口播分段按分句切成字幕条，并用 Scribe 逐字时间码对齐（Python 3.9+）。

用法：python3 scripts/cues.py --proj <项目> [--max-chars 16] [--fps 30]
输入默认 voice/segments.json 与 public/voice/check/<段id>.scribe.json；
输出默认 src/cues.json（[{seg,start,end,text}]，单位秒，相对本段音频）及同名 .md。
可用位置参数覆盖分段 JSON，--voice / --out 覆盖项目内路径，绝对路径也可用。

额外依赖：jieba（python3 -m pip install jieba），用于保留中文词边界；
仅在实际生成时导入，所以没有 jieba 也可以运行 --help。无需密钥或网络。
每段需要 id、text，可选 display；text 与 display 的分句标点必须对应。
字幕规则参照参考片：按分句切开，过长时先按顿号，再按词边界拆；短句合理合并。
可在 voice/keep_words.txt 中逐行添加不能拆开的词。
只在 display 中使用手动记号：｜强制断开；逗号后 ‿ 合并并留空格，⁀ 合并不留空格。
时间码识别不同的字采用邻字插值；英文词内部按字母均分时间，结果仍需回听核对。
"""
import argparse
import difflib
import json
import os
from pathlib import Path
import sys
import re

# jieba 是字幕中文分词的额外依赖；延迟加载，缺少时 --help 仍可使用。
jieba = None
pseg = None
KEEP_WORDS = ["大语言模型", "上下文窗口", "知识图谱", "机器学习", "人工智能"]


def load_jieba():
    global jieba, pseg
    if jieba is not None:
        return
    try:
        import jieba as tokenizer
        import jieba.posseg as posseg
    except ImportError as exc:
        raise ValueError("生成中文字幕需要 jieba，请先运行 python3 -m pip install jieba；--help 不需要安装。") from exc
    jieba, pseg = tokenizer, posseg
    jieba.setLogLevel(60)
    for word in KEEP_WORDS:
        jieba.add_word(word, freq=10 ** 7)


CLAUSE = r"[，,。？?！!；;：:]"
_GUARD = {"：": "\ue001", ":": "\ue002", "，": "\ue003", ",": "\ue004", "；": "\ue005", "？": "\ue006", "！": "\ue007", "。": "\ue008"}
def guard(s):
    out, depth = [], 0
    for ch in s:
        if ch in "《「“":
            depth += 1
        elif ch in "》」”":
            depth = max(0, depth - 1)
        out.append(_GUARD.get(ch, ch) if depth else ch)
    return "".join(out)
def unguard(s):
    for k, v in _GUARD.items():
        s = s.replace(v, k)
    return s
DIGITS = str.maketrans("0123456789", "零一二三四五六七八九")
KEEP = re.compile(r"[一-鿿A-Za-z0-9%]")


def width(t):
    return sum(1 if "一" <= c <= "鿿" or c in "“”《》" else 0.55 for c in t)


def norm_chars(t):
    return [c for c in t.lower().translate(DIGITS) if KEEP.match(c)]


def heard_stream(words):
    """Scribe 返回的 word 单元展开成逐字 (字, 起, 止);英文词按字母均分时间。"""
    out = []
    for w in words:
        if w.get("type", "word") != "word":
            continue
        cs = norm_chars(w["text"])
        if not cs:
            continue
        start, end = float(w["start"]), float(w["end"])
        if not (0 <= start <= end):
            raise ValueError("Scribe 时间码必须满足 0 <= start <= end")
        step = (end - start) / len(cs)
        for i, c in enumerate(cs):
            out.append((c, start + i * step, start + (i + 1) * step))
    return out


def char_times(tts_text, heard):
    """TTS 文本的每个有效字 → (起, 止);识别不一致的字按前后已对上的字插值。"""
    want = norm_chars(tts_text)
    hs = [h[0] for h in heard]
    times = [None] * len(want)
    for a, b, n in difflib.SequenceMatcher(None, want, hs, autojunk=False).get_matching_blocks():
        for k in range(n):
            times[a + k] = (heard[b + k][1], heard[b + k][2])
    known = [i for i, t in enumerate(times) if t]
    if not known:
        raise SystemExit("这一段和 Scribe 结果完全对不上，请先核对或重新生成逐字时间码")
    for i in range(len(times)):
        if times[i]:
            continue
        prev = max((k for k in known if k < i), default=None)
        nxt = min((k for k in known if k > i), default=None)
        if prev is None:
            times[i] = (times[nxt][0], times[nxt][0])
        elif nxt is None:
            times[i] = (times[prev][1], times[prev][1])
        else:
            f = (i - prev) / (nxt - prev)
            t = times[prev][1] + f * (times[nxt][0] - times[prev][1])
            times[i] = (t, t)
    return want, times


PARTICLE_HEAD = set("的地得了着过们吗呢吧啊嘛")
NO_TAIL = {"把", "被", "给", "在", "和", "跟", "与", "同", "对", "向", "从", "拿", "用", "比", "让", "叫", "将", "往", "为", "于", "及", "或", "这", "那", "每", "各", "该", "其"}
NOUNISH = {"n", "nr", "ns", "nt", "nz", "nl", "ng", "eng", "r", "f", "s", "t", "vn", "an", "j", "l", "i"}
PRED_HEAD = {"d", "v", "vd", "vi", "vg", "c", "p", "ad", "a", "zg"}


def word_cut(p, max_chars, bad):
    """按 jieba 词边界挑断点(见文件头规则),返回断点下标;挑不出来返回 None。bad(k) = 不能断的位置(英文词 / 引号里)。"""
    toks, i = [], 0
    for w, fl in pseg.lcut(p):
        toks.append((w, fl, i, i + len(w)))
        i += len(w)
    real = [t for t in toks if t[0].strip()]
    best = None
    for tol in (0, 1.5):
        for j in range(len(real) - 1):
            lt, rt = real[j], real[j + 1]
            k = lt[3]
            if bad(k):
                continue
            left, right = p[:k].strip(), p[k:].strip()
            wl, wr = width(left), width(right)
            if wl > max_chars + tol or wr > max_chars + tol:
                continue
            lw, lf, rw, rf = lt[0], lt[1], rt[0], rt[1]
            if rw[0] in PARTICLE_HEAD or lw in NO_TAIL or lf in ("p", "c", "m", "mq", "q", "uz", "ug", "ud", "uv", "ul") or (lf == "r" and re.match(r"^[这那每各该哪]", lw)):
                continue
            sc = 0.5 * abs(wl - wr)
            if wl < 4 or wr < 4:
                sc += 6
            if lf == "uj" or lw.endswith("的"):
                sc += 4  # 修饰语和中心词不宜拆开
            if re.match(r"^[这那每各该][一两几二三四五六七八九十百千个篇份条本种类张位家道句把次些行]", rw) and (lf in NOUNISH or lf.startswith("n")):
                sc += 4  # 同位语不宜拆开
            if j > 0 and real[j - 1][0] in ("让", "叫", "使", "请", "要", "帮", "替") and lf == "r":
                sc += 4  # 「只让它 | 改」:兼语句别从兼语后面断
            elif (lf in NOUNISH or lf.startswith("n")) and rf in PRED_HEAD:
                sc -= 3  # 主语 | 谓语
            elif lf.startswith("v") and (rf in NOUNISH or rf.startswith("n") or rf == "m"):
                sc += 2  # 动词 | 宾语
            if best is None or sc < best[0]:
                best = (sc, k)
        if best:
            return best[1]
    return None


def split_long(text, max_chars):
    if "｜" in text:  # 手动断点
        return [q for part in text.split("｜") if part.strip() for q in split_long(part.strip(), max_chars)]
    if width(text) <= max_chars + 0.5:
        return [text]
    parts = [p for p in re.split(r"(?<=、)", text) if p]
    out, cur = [], ""
    for p in parts:
        if cur and width(cur + p) > max_chars + 0.5:  # 列举装得下的尽量装一条(宽出 0.5 也行)
            out.append(cur)
            cur = p
        else:
            cur += p
    out.append(cur)
    final = []
    for p in out:
        while width(p) > max_chars + (0.5 if "、" in p else 0):  # 没有顿号可拆:先按词边界挑断点,挑不出来再按宽度对半
            cut, acc = 0, 0
            for i, c in enumerate(p):
                acc += width(c)
                if acc >= width(p) / 2:
                    cut = i + 1
                    break
            latin = lambda i: 0 <= i < len(p) and re.match(r"[A-Za-z0-9]", p[i])
            def inside_word(k):
                if not 0 < k < len(p):
                    return False
                return bool((latin(k - 1) and latin(k)) or (p[k - 1] == " " and latin(k - 2) and latin(k)) or (p[k] == " " and latin(k - 1) and latin(k + 1)))
            quoted = lambda k: sum(p[:k].count(a) - p[:k].count(b) for a, b in ("「」", "《》", "“”")) > 0
            bad = lambda k: inside_word(k) or quoted(k)
            if bad(cut):
                cands = [k for k in range(1, len(p)) if not bad(k)]
                cut = min(cands, key=lambda k: (abs(k - cut), k)) if cands else cut
            # 两半都放得下时优先断在空格(中英文交界)或引号外侧,别断进中文词中间
            # 引号边上放不下时,允许宽出 1.5 个字,换引号不被拆开
            edges = [k for k in range(1, len(p)) if (p[k - 1] in " 」》”" or p[k] in "「《“" or (p[k - 1] == "…" and p[k] != "…")) and not bad(k)]
            wc = word_cut(p, max_chars, bad)
            if wc is not None:
                cut = wc
            else:
                for tol in (0, 1.5):
                    fit = [k for k in edges if width(p[:k].strip()) <= max_chars + tol and width(p[k:].strip()) <= max_chars + tol]
                    if fit:
                        cut = min(fit, key=lambda k: (abs(k - cut), k))
                        break
            final.append(p[:cut].strip())
            p = p[cut:]
        final.append(p)
    return [p.rstrip("、…") for p in final if p.strip("、… ")]


def main():
    ap = argparse.ArgumentParser(description="将口播分段与 Scribe 逐字时间码对齐，生成按分句切分的字幕条。")
    ap.add_argument("segments", nargs="?", help="分段 JSON；相对 --proj，默认 voice/segments.json")
    ap.add_argument("--proj", default=".", help="视频项目目录，默认当前目录")
    ap.add_argument("--voice", help="人声目录；相对 --proj，默认 public/voice")
    ap.add_argument("--max-chars", type=float, default=16, help="每条字幕的目标汉字宽度，默认 16")
    ap.add_argument("--fps", type=float, default=30, help="Markdown 预览表的帧率，默认 30")
    ap.add_argument("--out", help="输出 JSON；相对 --proj，默认 src/cues.json，同时生成同名 Markdown")
    a = ap.parse_args()
    if a.max_chars < 4 or a.fps <= 0:
        ap.error("--max-chars 必须至少为 4，--fps 必须大于 0")
    proj = Path(a.proj).expanduser().resolve()
    def project_path(value, default):
        path = Path(value or default).expanduser()
        return path if path.is_absolute() else proj / path
    a.segments = project_path(a.segments, "voice/segments.json")
    a.voice = project_path(a.voice, "public/voice")
    a.out = project_path(a.out, "src/cues.json")
    load_jieba()
    with a.segments.open(encoding="utf-8") as handle:
        segs = json.load(handle)
    if isinstance(segs, dict):
        segs = segs.get("segments")
    if not isinstance(segs, list) or not segs:
        raise ValueError("分段 JSON 必须是非空数组，或包含非空 segments 数组的对象")
    kw = a.segments.parent / "keep_words.txt"
    if kw.exists():
        for word in kw.read_text(encoding="utf-8").split():
            jieba.add_word(word, freq=10 ** 7)
    cues = []
    seen = set()
    for seg in segs:
        if not isinstance(seg, dict) or not isinstance(seg.get("id"), str) or not isinstance(seg.get("text"), str):
            raise ValueError("每个分段必须包含字符串 id、text，可选 display")
        sid = seg["id"]
        if not sid or sid in (".", "..") or "/" in sid or "\\" in sid or sid in seen:
            raise ValueError("分段 id 必须唯一，且不能包含路径分隔符")
        seen.add(sid)
        if "display" in seg and not isinstance(seg["display"], str):
            raise ValueError(f"{sid}: display 必须是字符串")
        tts = re.sub(r" {2,}", " ", re.sub(r"\[[^\]]*\]|</?(?:whisper|emphasis|soft|fast|slow|stress|forceful)>", "",
                                          re.sub(r"<\|phoneme_start\|>.*?<\|phoneme_end\|>", "※", seg["text"]))).strip()
        disp = guard(seg.get("display", tts))
        tts = guard(tts)
        dc = [c for c in re.split(CLAUSE, disp) if c.strip()]
        tc = [c for c in re.split(CLAUSE, tts) if c.strip()]
        # 句末的短分句不向下一句合并，避免跨句破坏语气。
        parts = re.split(f"({CLAUSE})", disp)
        eos = []
        for i, c in enumerate(parts[0::2]):
            if c.strip():
                punct = parts[2 * i + 1] if 2 * i + 1 < len(parts) else "。"
                eos.append(punct in "。？?！!")
        if len(dc) != len(tc):
            raise SystemExit(f"{seg['id']}:display 和 text 的分句数不一致({len(dc)} vs {len(tc)}),检查标点")
        with (a.voice / "check" / f"{sid}.scribe.json").open(encoding="utf-8") as handle:
            transcript = json.load(handle)
        if not isinstance(transcript, dict) or not isinstance(transcript.get("words"), list):
            raise ValueError(f"{sid}: Scribe JSON 缺少 words 数组")
        heard = heard_stream(transcript["words"])
        want, times = char_times(tts, heard)
        pos = 0
        items = []
        carry = ""  # 没有可对齐字的分句(整句只是一个音标词,如「Skill,」):文字并进下一条,不丢
        for k_clause, (d, t) in enumerate(zip(dc, tc)):
            glue = "‿" if d.lstrip().startswith("‿") else "⁀" if d.lstrip().startswith("⁀") else ""  # 手动记号:这个逗号只是 TTS 停顿,字幕并进上一条
            d = d.replace("‿", "").replace("⁀", "")
            n = len(norm_chars(t))
            if n == 0:
                carry = (carry + " " + d.strip()).strip()
                continue
            if carry:
                d, carry = carry + " " + d.strip(), ""
            span = times[pos:pos + n]
            pos += n
            pieces = split_long(d.strip(), a.max_chars)
            # 长分句拆成几条时,按各条字数比例分时间
            total = sum(len(norm_chars(p)) or 1 for p in pieces)
            acc = 0
            for piece_index, p in enumerate(pieces):
                k = len(norm_chars(p)) or 1
                i0 = min(int(round(acc / total * n)), n - 1)
                i1 = min(int(round((acc + k) / total * n)) - 1, n - 1)
                acc += k
                txt = re.sub(r"\s+", " ", p.replace("、", " ")).strip()  # 顿号换空格,其余标点已按分句切掉
                it = {"seg": seg["id"], "start": round(span[i0][0], 3), "end": round(span[max(i0, i1)][1], 3), "text": unguard(txt), "eos": eos[k_clause] and piece_index == len(pieces) - 1}
                if glue and piece_index == 0 and items:
                    items[-1] = {**items[-1], "end": it["end"], "text": items[-1]["text"] + (" " if glue == "‿" else "") + it["text"], "eos": it["eos"]}
                else:
                    items.append(it)
        # 太短的并进下一条
        merged = []
        for it in items:
            joined = (merged[-1]["text"] + " " + it["text"]) if merged else ""
            if merged and width(merged[-1]["text"]) < 4 and not merged[-1].get("eos") and width(joined) <= a.max_chars + 1.5:
                merged[-1] = {**merged[-1], "end": it["end"], "text": joined, "eos": it.get("eos")}  # 原来的标点处留一个空格
            elif merged and width(it["text"]) < 4 and it.get("eos") and not merged[-1].get("eos") and width(joined) <= a.max_chars + 1.5:
                merged[-1] = {**merged[-1], "end": it["end"], "text": joined, "eos": True}  # 句末太短的(「也是」「拿出来」)并回上一条
            else:
                merged.append(it)
        for x, y in zip(merged, merged[1:]):
            if y["start"] - x["end"] < 0.35:
                x["end"] = y["start"]
        cues += [{k: v for k, v in c.items() if k != "eos"} for c in merged]

    if not cues:
        raise ValueError("没有生成字幕，请检查 text、display 和逐字时间码是否包含可对齐的文字")
    out = a.out
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    json.dump(cues, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    md = ["| 段 | 起 s | 止 s | 起帧 | 宽 | 字幕 |", "|---|---|---|---|---|---|"]
    md += [f"| {c['seg']} | {c['start']:.2f} | {c['end']:.2f} | {round(c['start'] * a.fps)} | {width(c['text']):.1f} | {c['text']} |" for c in cues]
    open(os.path.splitext(out)[0] + ".md", "w", encoding="utf-8").write("\n".join(md) + "\n")
    widest = max(cues, key=lambda c: width(c["text"]))
    print(f"✓ {out}:{len(cues)} 条,最宽 {width(widest['text']):.1f}「{widest['text']}」")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError, TypeError) as exc:
        print(f"错误：{exc}", file=sys.stderr)
        raise SystemExit(1)
