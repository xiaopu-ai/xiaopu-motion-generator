#!/usr/bin/env python3
"""口播转写：音视频 → ElevenLabs Scribe → 逐字 JSON、逐句文稿、SRT 和停顿清单。

用法：
  python3 scripts/transcribe.py --proj ./my-video public/voice/s01.mp3
  python3 scripts/transcribe.py --proj ./my-video --lang zh --keyterms "示例术语"
  python3 scripts/transcribe.py --proj ./my-video --out public/voice/check --force

未给输入时处理 <proj>/public/voice/*.mp3；相对路径均按 --proj 解析。
默认输出 <proj>/public/voice/check/<名>.scribe.json、.sentences.md 和 .srt。
已有 JSON 直接复用；若输入较新则提示缓存可能已过期，--force 才重新转写。
密钥只从 ELEVENLABS_API_KEY 读取，程序不读取 .env、不打印或保存密钥。
FFMPEG 环境变量优先，否则使用 PATH 中的 ffmpeg。Python 3.9+，仅用标准库。
批量合成/转码经 $SK/scripts/queue.sh 排队，勿并发；调用方用队列包裹整个脚本。

经验：中文通常按单字给时间码，拼句须保留 spacing 单元，避免英文词粘连；
专有名词可用 --keyterms 提示。先对最终剪辑音频转写，时间码才与成品一致。
"""
import argparse
import http.client
import json
import math
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time
import urllib.error
import urllib.request
import uuid
from typing import List

FF = os.environ.get("FFMPEG") or "ffmpeg"
API = "https://api.elevenlabs.io/v1/speech-to-text"
END = re.compile(r"[。？！?!.]$")
CLAUSE = re.compile(r"[，,。？！?!；;：:、.]$")
PUNCT = "，,。？！?!；;：:、. \t\r\n"


def ts(seconds):
    return f"{int(seconds // 60):02d}:{seconds % 60:05.2f}"


def srt_ts(seconds):
    millis = int(round(seconds * 1000))
    return f"{millis // 3600000:02d}:{millis // 60000 % 60:02d}:{millis // 1000 % 60:02d},{millis % 1000:03d}"


def project_path(proj, value):
    path = Path(value).expanduser()
    return path if path.is_absolute() else proj / path


def _multipart(mp3, keyterms, lang):
    """构造 multipart；密钥不进入表单、临时文件或磁盘。"""
    boundary = "----scribe-" + uuid.uuid4().hex
    chunks: List[bytes] = []
    fields = [
        ("model_id", "scribe_v2"),
        ("language_code", lang),
        ("timestamps_granularity", "word"),
        ("tag_audio_events", "true"),
    ] + [("keyterms", term) for term in keyterms]
    for name, value in fields:
        chunks.append((f"--{boundary}\r\nContent-Disposition: form-data; name=\"{name}\"\r\n\r\n{value}\r\n").encode("utf-8"))
    chunks.append((f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"audio.mp3\"\r\nContent-Type: audio/mpeg\r\n\r\n").encode("ascii"))
    chunks.append(Path(mp3).read_bytes())
    chunks.append(f"\r\n--{boundary}--\r\n".encode("ascii"))
    return b"".join(chunks), boundary


def _request(body, boundary, key, retries=3):
    """只重试暂时性故障；错误仅报告状态，避免服务响应回显凭证。"""
    for attempt in range(retries + 1):
        request = urllib.request.Request(
            API, data=body, method="POST",
            headers={"xi-api-key": key, "Content-Type": f"multipart/form-data; boundary={boundary}"},
        )
        try:
            with urllib.request.urlopen(request, timeout=180) as response:
                return response.read()
        except urllib.error.HTTPError as exc:
            status = exc.code
            exc.close()
            if attempt < retries and (status == 429 or 500 <= status < 600):
                time.sleep(3)
                continue
            raise SystemExit(f"Scribe 转写失败：HTTP {status}；请检查权限、额度和参数。") from None
        except (urllib.error.URLError, TimeoutError, OSError, http.client.HTTPException):
            if attempt < retries:
                time.sleep(3)
                continue
            raise SystemExit("Scribe 转写失败：网络连接中断或超时，请稍后重试。") from None


def validate_result(result):
    """缓存与服务返回共用校验，避免坏 JSON 被当成成功缓存。"""
    if not isinstance(result, dict) or not isinstance(result.get("words"), list):
        raise ValueError("Scribe JSON 必须包含 words 数组")
    for item in result["words"]:
        if not isinstance(item, dict) or not isinstance(item.get("text"), str):
            raise ValueError("words 中每项都必须有 text 字符串")
        kind = item.get("type", "word")
        item["type"] = kind
        if kind in ("word", "audio_event"):
            for field in ("start", "end"):
                value = item.get(field)
                if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or value < 0:
                    raise ValueError(f"words 中的 {field} 必须是非负秒数")
            if item["end"] < item["start"]:
                raise ValueError("words 中 end 不能早于 start")
    return result


def transcribe(src, out_json, keyterms, lang="zh"):
    """转写单个文件并保存原始 JSON；兼容供其他脚本调用的四参数接口。

    此函数每次调用都会请求接口；缓存复用由调用方决定。
    """
    key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not key:
        raise SystemExit("缺 ELEVENLABS_API_KEY：请先在运行环境中设置该变量，再执行转写。")
    src, out_json = Path(src), Path(out_json)
    if not src.is_file():
        raise SystemExit(f"找不到输入音视频：{src}")
    with tempfile.TemporaryDirectory(prefix="scribe-audio-") as tmp:
        mp3 = Path(tmp) / "audio.mp3"
        try:
            subprocess.run(
                [FF, "-y", "-loglevel", "error", "-i", str(src), "-vn", "-ac", "1", "-ar", "16000", "-b:a", "64k", str(mp3)],
                check=True, capture_output=True,
            )
        except FileNotFoundError:
            raise SystemExit("找不到 ffmpeg：请安装到 PATH，或设置 FFMPEG 为可执行文件路径。") from None
        except subprocess.CalledProcessError:
            raise SystemExit(f"ffmpeg 无法读取输入音视频：{src}") from None
        body, boundary = _multipart(mp3, keyterms, lang)
        raw = _request(body, boundary, key)
    try:
        validate_result(json.loads(raw))
    except (ValueError, UnicodeDecodeError):
        raise SystemExit("Scribe 返回了无效的逐字 JSON；未覆盖已有缓存。") from None
    out_json.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=out_json.parent, prefix=".scribe-", suffix=".tmp", delete=False) as output:
        temporary = Path(output.name)
        output.write(raw)
    try:
        temporary.replace(out_json)
    finally:
        temporary.unlink(missing_ok=True)


def width(text):
    """显示宽度：汉字/全角为 1，英文等半角约 0.55。"""
    return sum(1 if ord(char) > 0x2E80 else 0.55 for char in text)


def build(words, fps, max_chars, pause):
    """返回 (逐句列表, 字幕列表, 停顿列表)，时间单位始终为秒。

    fps 参数保留供原调用方兼容；输出文稿时才把秒换成帧。
    """
    if max_chars <= 0 or fps <= 0 or pause < 0:
        raise ValueError("fps、max_chars 必须大于零，pause 不得小于零")
    sentences, cues, current = [], [], []

    def flush_sentence():
        speech = [item for item in current if item["type"] == "word"]
        if speech:
            sentences.append((speech[0]["start"], speech[-1]["end"], "".join(item["text"] for item in current).strip()))
        current.clear()

    for item in words:
        if item["type"] == "audio_event":
            flush_sentence()
            sentences.append((item["start"], item["end"], item["text"]))
            continue
        current.append(item)
        if item["type"] == "word" and END.search(item["text"]):
            flush_sentence()
    flush_sentence()
    clause = []

    def emit(units):
        text = "".join(item["text"] for item in units).strip().strip(PUNCT)
        speech = [item for item in units if item["type"] == "word"]
        if text and speech:
            cues.append((speech[0]["start"], speech[-1]["end"], text))

    def flush_clause():
        # 保留识别器的词时间边界，避免为了断行伪造词内时间码。
        buf, size = [], 0.0
        for item in clause:
            amount = width(item["text"])
            if item["type"] == "word" and size + amount > max_chars and any(unit["type"] == "word" for unit in buf):
                emit(buf)
                buf, size = [], 0.0
            buf.append(item)
            size += amount
        emit(buf)
        clause.clear()

    for item in words:
        if item["type"] == "audio_event":
            flush_clause()
            continue
        clause.append(item)
        if item["type"] == "word" and CLAUSE.search(item["text"]):
            flush_clause()
    flush_clause()
    speech = [item for item in words if item["type"] == "word"]
    gaps = [(first["end"], second["start"] - first["end"]) for first, second in zip(speech, speech[1:]) if second["start"] - first["end"] >= pause]
    return sentences, cues, gaps


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("inputs", nargs="*", help="输入文件；省略时扫描 public/voice/*.mp3")
    parser.add_argument("--proj", type=Path, default=Path.cwd(), help="项目根目录，默认当前目录")
    parser.add_argument("--out", help="输出目录，默认 <proj>/public/voice/check")
    parser.add_argument("--keyterms", default="", help="逗号分隔的专有名词提示")
    parser.add_argument("--lang", default="zh", help="Scribe 语言代码，默认 zh，英文用 en")
    parser.add_argument("--fps", type=float, default=30, help="文稿帧号帧率，默认 30")
    parser.add_argument("--max-chars", type=int, default=16, help="字幕目标显示宽度，默认 16；单个长词保持完整")
    parser.add_argument("--pause", type=float, default=0.5, help="列出不少于此秒数的停顿，默认 0.5")
    parser.add_argument("--force", action="store_true", help="忽略已有 JSON，重新调用付费转写接口")
    args = parser.parse_args()
    if not math.isfinite(args.fps) or args.fps <= 0 or args.max_chars <= 0 or not math.isfinite(args.pause) or args.pause < 0:
        parser.error("fps、max-chars 必须大于零，pause 必须是非负有限数")
    proj = args.proj.expanduser().resolve()
    sources = [project_path(proj, src) for src in args.inputs] if args.inputs else sorted((proj / "public/voice").glob("*.mp3"))
    if not sources:
        parser.error("没有输入文件；请传入音视频路径，或先在 public/voice 中放入 MP3")
    out = project_path(proj, args.out) if args.out else proj / "public/voice/check"
    keyterms = [term.strip() for term in args.keyterms.split(",") if term.strip()]
    stems = [src.stem for src in sources]
    if len(stems) != len(set(stems)):
        parser.error("输入文件的文件名主干重复；请分批转写，避免覆盖同名输出")
    for src in sources:
        base = out / src.stem
        js = out / (src.stem + ".scribe.json")
        outdated = js.exists() and src.exists() and js.stat().st_mtime_ns < src.stat().st_mtime_ns
        if args.force or not js.exists():
            # key 的检查放在函数内，缓存复用不需要 API 凭证。
            print(f"转写 {src.name} …")
            transcribe(src, js, keyterms, args.lang)
        else:
            print(f"复用已有 {js.name}")
            if outdated:
                print("输入比缓存新，时间码可能已过期；需要刷新时加 --force（会调用付费接口）。")
        try:
            result = validate_result(json.loads(js.read_text(encoding="utf-8")))
            sentences, cues, gaps = build(result["words"], args.fps, args.max_chars, args.pause)
        except (OSError, ValueError) as exc:
            parser.error(f"无法读取转写缓存 {js.name}：{exc}")
        frame = lambda seconds: int(round(seconds * args.fps))
        duration = result.get("audio_duration_secs", 0)
        duration = duration if isinstance(duration, (int, float)) else 0
        lines = [f"# {src.stem} · 逐句文稿", "", f"> Scribe v2 转写，时长 {duration:.1f}s，帧号按 {args.fps:g}fps。声音事件单独成行。", ""]
        lines.extend(f"{index:03d} [{ts(start)}–{ts(end)} | {frame(start)}–{frame(end)}] {text}" for index, (start, end, text) in enumerate(sentences, 1))
        lines.extend(["", f"## 停顿 ≥ {args.pause:g}s（共 {len(gaps)} 处）", ""])
        lines.extend(f"- {ts(start)}（帧 {frame(start)}）停 {gap:.2f}s" for start, gap in gaps)
        Path(str(base) + ".sentences.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
        subtitle = "".join(f"{index}\n{srt_ts(start)} --> {srt_ts(end)}\n{text}\n\n" for index, (start, end, text) in enumerate(cues, 1))
        Path(str(base) + ".srt").write_text(subtitle, encoding="utf-8")
        low = [item for item in result["words"] if item["type"] == "word" and isinstance(item.get("logprob"), (int, float)) and item["logprob"] < -1.0]
        print(f"完成 {src.stem}：{len(sentences)} 句，{len(cues)} 条字幕，{len(gaps)} 处停顿，{len(low)} 处低置信词。")


if __name__ == "__main__":
    main()
