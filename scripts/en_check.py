#!/usr/bin/env python3
"""脱离上下文核对人声里的英文词（Python 3.9+）。

用法：python3 scripts/en_check.py --proj <项目> [段id ...]
默认读 public/voice/check/<段id>.scribe.json，定位连续英文词，并与
public/voice/check/en/<段id>-<组号>.scribe.json 的隔离识别缓存比较。
--expect 'model=model,A P I=API' 可修正整句识别本身就猜错的原词。
只比较既有缓存时完全离线；缺缓存显示待核对。--prepare 仅切片，便于回听。

--transcribe 会把缺缓存的片段送到 ElevenLabs Scribe 英文识别（付费，未实测）；
仅此选项需要 ELEVENLABS_API_KEY 环境变量，绝不将密钥打印或写入文件。
切片默认从 public/voice/<段id>.mp3 读取；两侧各留 0.06 秒，末尾加 0.3 秒静音。
支持 --voice 改人声目录、--audio-ext 改音频后缀；路径相对 --proj（默认当前目录）。
ffmpeg 由 FFMPEG 环境变量指定，否则从 PATH 查找；--help 无需 ffmpeg、密钥或网络。
隔离识别仍可能出错；输出是需要回听的线索，不能代替发音评判。
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile


def norm(text):
    return re.sub(r"[^a-z0-9]", "", text.lower())


def read_words(path):
    with path.open(encoding="utf-8") as handle:
        result = json.load(handle)
    if not isinstance(result, dict) or not isinstance(result.get("words"), list):
        raise ValueError(f"{path.name}: Scribe JSON 必须包含 words 数组")
    return [word for word in result["words"] if word.get("type", "word") == "word"]


def english_groups(words):
    """把相邻英文词与词组内的数字合并，中文或标点结束一组。"""
    groups, current = [], []
    for word in words:
        text = str(word.get("text", ""))
        is_english = bool(re.search(r"[A-Za-z]", text))
        is_number = bool(current and re.fullmatch(r"[0-9.]+", text.strip()))
        if is_english or is_number:
            start, end = float(word["start"]), float(word["end"])
            if not 0 <= start <= end:
                raise ValueError("Scribe 时间码必须满足 0 <= start <= end")
            if current and start - float(current[-1]["end"]) > 0.5:
                groups.append(current)
                current = []
            current.append(word)
        elif current:
            groups.append(current)
            current = []
    if current:
        groups.append(current)
    return groups


def cache_signature(group, start, end, source):
    # 不记录源文件的本机绝对路径；时间与原文变化时应重新识别。
    source_state = None
    if source.is_file():
        stat = source.stat()
        source_state = {"size": stat.st_size, "mtime_ns": stat.st_mtime_ns}
    content = json.dumps({"words": group, "start": start, "end": end, "audio": source_state}, ensure_ascii=False, sort_keys=True)
    return hashlib.sha256(content.encode("utf-8")).hexdigest()


def extract_clip(source, destination, start, end):
    executable = os.environ.get("FFMPEG") or "ffmpeg"
    ffmpeg = shutil.which(executable)
    if not ffmpeg:
        raise ValueError("找不到 ffmpeg，请安装到 PATH，或用 FFMPEG 环境变量指定可执行文件")
    destination.parent.mkdir(parents=True, exist_ok=True)
    result = subprocess.run([
        ffmpeg, "-y", "-v", "error", "-ss", f"{start:.6f}", "-i", str(source),
        "-vn", "-af", f"atrim=duration={end - start:.6f},asetpts=PTS-STARTPTS,apad=pad_dur=0.3", str(destination),
    ], capture_output=True)
    if result.returncode:
        detail = result.stderr.decode("utf-8", errors="replace").strip()
        raise ValueError("ffmpeg 切片失败：" + detail)


def main():
    parser = argparse.ArgumentParser(description="对比整句与隔离英文识别；默认只读缓存，--transcribe 才会调用付费识别。")
    parser.add_argument("ids", nargs="*", help="要核对的段 id；默认处理 check 目录全部 *.scribe.json")
    parser.add_argument("--proj", default=".", help="视频项目目录，默认当前目录")
    parser.add_argument("--voice", help="人声目录；相对 --proj，默认 public/voice")
    parser.add_argument("--audio-ext", default="mp3", help="源音频后缀，不含点，默认 mp3")
    parser.add_argument("--expect", action="append", default=[], help="期望原词映射，可重复；格式 '识别词=原词,识别词=原词'")
    parser.add_argument("--prepare", action="store_true", help="为缺缓存的英文组切片，不调用识别")
    parser.add_argument("--transcribe", action="store_true", help="使用 ELEVENLABS_API_KEY 付费识别缺失的隔离缓存")
    parser.add_argument("--fail-on-mismatch", action="store_true", help="存在识别不符或待核对项目时返回退出码 1")
    args = parser.parse_args()
    if not re.fullmatch(r"[A-Za-z0-9]+", args.audio_ext):
        parser.error("--audio-ext 必须是不含点和路径分隔符的后缀")
    expected = {}
    for spec in args.expect:
        for item in spec.split(","):
            if "=" not in item:
                parser.error("--expect 格式为 '识别词=原词,识别词=原词'")
            heard, intended = [part.strip() for part in item.split("=", 1)]
            if not norm(heard) or not norm(intended):
                parser.error("--expect 的两侧都必须含英文字母或数字")
            expected[norm(heard)] = intended
    proj = Path(args.proj).expanduser().resolve()
    voice = Path(args.voice).expanduser() if args.voice else Path("public/voice")
    if not voice.is_absolute():
        voice = proj / voice
    check = voice / "check"
    if not check.is_dir():
        raise ValueError("找不到人声 check 目录；请先生成该项目的 Scribe 逐字时间码")
    ids = args.ids or sorted(path.name[:-len(".scribe.json")] for path in check.glob("*.scribe.json"))
    if not ids:
        raise ValueError("check 目录中没有 *.scribe.json")
    if any(not sid or sid in (".", "..") or "/" in sid or "\\" in sid for sid in ids):
        parser.error("段 id 不能包含路径分隔符")
    output = check / "en"
    bad, pending, total = 0, 0, 0
    transcribe = None
    for sid in ids:
        groups = english_groups(read_words(check / f"{sid}.scribe.json"))
        for index, group in enumerate(groups):
            total += 1
            start = max(0, float(group[0]["start"]) - 0.06)
            end = float(group[-1]["end"]) + 0.06
            context = " ".join(str(word["text"]) for word in group)
            intended = expected.get(norm(context), context)
            clip = output / f"{sid}-{index}.mp3"
            cache = output / f"{sid}-{index}.scribe.json"
            legacy = output / f"{sid}-{index}.json"
            if not cache.exists() and legacy.exists():
                cache = legacy
            metadata = output / f"{sid}-{index}.meta.json"
            source = voice / f"{sid}.{args.audio_ext}"
            signature = cache_signature(group, start, end, source)
            fresh = cache.exists()
            if fresh and metadata.exists():
                with metadata.open(encoding="utf-8") as handle:
                    fresh = json.load(handle).get("signature") == signature
            if not fresh:
                if args.transcribe and not os.environ.get("ELEVENLABS_API_KEY"):
                    raise ValueError("缺少 ELEVENLABS_API_KEY 环境变量；付费识别需要此密钥，离线核对请不加 --transcribe")
                if args.prepare or args.transcribe:
                    extract_clip(source, clip, start, end)
                if args.transcribe:
                    if transcribe is None:
                        # 与同目录 transcribe.py 共用接口；仅实际请求时导入。
                        from transcribe import transcribe
                    # 新路径避开转录器的旧缓存；请求失败时保留原缓存。
                    with tempfile.TemporaryDirectory(prefix="en-check-", dir=str(output)) as temporary:
                        fresh_cache = Path(temporary) / "isolate.scribe.json"
                        transcribe(clip, fresh_cache, [], "en")
                        fresh_cache.replace(cache)
                    metadata.write_text(json.dumps({"signature": signature}, indent=2) + "\n", encoding="utf-8")
                else:
                    pending += 1
                    state = "已切片，待回听或 --transcribe" if args.prepare else "缺少或已过期的隔离识别缓存，可用 --prepare 回听或 --transcribe 识别"
                    print(f"? {sid} {start:.2f}s「{intended}」：{state}")
                    continue
            isolated = read_words(cache)
            got = " ".join(str(word.get("text", "")) for word in isolated)
            probabilities = [float(word["logprob"]) for word in isolated if word.get("logprob") is not None]
            confidence = min(probabilities) if probabilities else None
            # 精确比较忽略大小写、空白与标点，避免 API 与 A P I 的拼写形式造成误报。
            ok = bool(norm(intended) and norm(intended) == norm(got))
            bad += int(not ok)
            expectation = f"，期望「{intended}」" if intended != context else ""
            confidence_text = f"{confidence:.2f}" if confidence is not None else "无"
            print(f"{'✓' if ok else '✗'} {sid} {start:.2f}s 整句「{context}」{expectation} → 隔离「{got}」 logprob {confidence_text}")
    print(f"共 {total} 组：识别不符 {bad} 组，待核对 {pending} 组；请回听确认。")
    return 1 if args.fail_on_mismatch and (bad or pending) else 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (ValueError, OSError, KeyError, TypeError) as exc:
        print(f"错误：{exc}", file=sys.stderr)
        raise SystemExit(1)
