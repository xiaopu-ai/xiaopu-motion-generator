#!/usr/bin/env python3
"""逐段人声：Fish TTS → 原始返回缓存 → 压长停顿/倍速 → TIMECODES；可选 Scribe 回听。

用法：
  python3 scripts/tts.py --proj ./my-video --voice YOUR_VOICE_ID
  python3 scripts/tts.py --proj ./my-video voice/segments.json --voice YOUR_VOICE_ID \
      --model drama-3 --native-speed --speed 1.15 --pause 0.8 --temperature 0.8 --top-p 0.8 --check
  python3 scripts/tts.py --proj ./my-video --voice YOUR_VOICE_ID --only s01,s03 --force
  python3 scripts/tts.py --proj ./my-video --voice YOUR_VOICE_ID --post-speed --speed 1.25 --pause 0.4

默认输入 <proj>/voice/segments.json，输出 <proj>/public/voice；相对路径按 --proj 解析。
输入是 [{"id":"s01","text":"[平实地讲解] 示例口播","display":"示例口播"}, ...]，
也接受 {"segments":[...]}；可选 voice、speed 字段覆盖单段音色/倍速。
音色必须通过 --voice 或 FISH_VOICE_ID 提供。密钥仅从 FISH_API_KEY / ELEVENLABS_API_KEY
读取，不读取 .env、不打印或保存密钥。FFMPEG 优先，否则用 PATH 中的 ffmpeg。
批量合成/转码经 $SK/scripts/queue.sh 排队，勿并发；调用方用队列包裹整个脚本。

推荐参数即默认值：--model drama-3 --native-speed --speed 1.15 --pause 0.8
--temperature 0.8 --top-p 0.8。模型名须写对；服务端可能对错误模型名静默回退。
原生倍速让模型自己说快，改速度需重新合成；--post-speed 改用保持音高的 atempo 后处理。

产物：raw/<id>.mp3 为原始返回，raw/<id>.txt 记录文本和生成参数（用于复用，避免重复扣费）；
<id>.mp3 为成品，TIMECODES.md 记录段时长/帧数/语速；--check 将最终成品送 Scribe，
保存 check/<id>.scribe.json 并逐字比对。--force 会重新调用付费 TTS 接口。

经验：先把年份/长数字写成读法，英文难词可改读音；display 保留字幕正确拼写。
Drama 3 的中文语气可写在方括号中，<emphasis>、<soft> 等标记可控制一小段话；
标记送模型时保留，计字和比对时去掉。phoneme 标记也原样发送、统计时去掉。
停顿只封顶，短停顿保留；0.2s 会把逗号句号节奏压平，0.8s 只压长停顿。
画面需要的留白在时间线上插入。Scribe 能查字词差异，声调和语气仍需人耳确认。
Python 3.9+，仅用标准库；付费 API 接入未经本地离线验证覆盖。
"""
import argparse
import difflib
import hashlib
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

from transcribe import transcribe, validate_result

FF = os.environ.get("FFMPEG") or "ffmpeg"
API = "https://api.fish.audio/v1/tts"
STRIP = re.compile(r"[\s，,。？！?!；;：:、“”\"'‘’《》()（）—…·\-]")
DIGITS = str.maketrans("0123456789", "零一二三四五六七八九")
NUMERAL = set("零一二三四五六七八九十百千万亿两点%％")
TAG = re.compile(r"\[[^\]]*\]|<\|phoneme_start\|>.*?<\|phoneme_end\|>|</?(?:whisper|emphasis|soft|fast|slow|stress|forceful)>", re.DOTALL)
SAFE_ID = re.compile(r"[\w.-]+", re.UNICODE)


def plain(text):
    """去掉语气/音标标记；display 字段留给字幕流程使用。"""
    return re.sub(r" {2,}", " ", TAG.sub("", text)).strip()


def normalize(text):
    """半角标点转全角，中英文间补空格；保留数字内的逗号/冒号。

    实际合成中，半角逗号紧粘英文专名可能让读音漂移；补空格通常更稳定。
    """
    text = re.sub(r"(?<!\d),|,(?!\d)", "，", text)
    text = text.replace(";", "；").replace("?", "？").replace("!", "！")
    text = re.sub(r"(?<!\d):|:(?!\d)", "：", text)
    text = re.sub(r"([\u4e00-\u9fff])([A-Za-z])", r"\1 \2", text)
    text = re.sub(r"([A-Za-z])([\u4e00-\u9fff])", r"\1 \2", text)
    return re.sub(r" {2,}", " ", text).strip()


def count_units(text):
    """语速口径：汉字按字数，英文和数字按词数。"""
    text = plain(text)
    return len(re.findall(r"[\u4e00-\u9fff]", text)) + len(re.findall(r"[A-Za-z0-9]+", text))


def project_path(proj, value):
    path = Path(value).expanduser()
    return path if path.is_absolute() else proj / path


def atomic_write(dest, data):
    dest = Path(dest)
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=dest.parent, prefix=".tts-", suffix=".tmp", delete=False) as stream:
        temporary = Path(stream.name)
        stream.write(data)
    try:
        temporary.replace(dest)
    finally:
        temporary.unlink(missing_ok=True)


def synth(text, dest, key, model=None, temperature=None, top_p=None, voice=None, prosody_speed=None):
    """合成一段，仅成功返回才原子覆盖 raw 缓存；凭证只放在内存请求头中。"""
    if not key:
        raise SystemExit("缺 FISH_API_KEY：请先在运行环境中设置该变量，再执行合成。")
    if not voice:
        raise SystemExit("缺音色：请通过 --voice 或 FISH_VOICE_ID 提供音色 ID。")
    payload = {"text": text, "reference_id": voice, "format": "mp3", "mp3_bitrate": 192}
    if prosody_speed is not None:
        payload["prosody"] = {"speed": prosody_speed}
    if temperature is not None:
        payload["temperature"] = temperature
    if top_p is not None:
        payload["top_p"] = top_p
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    headers = {"Authorization": "Bearer " + key, "Content-Type": "application/json"}
    if model:
        headers["model"] = model
    # 网络偶发中断时重试；不输出服务响应正文，避免意外回显凭证。
    for attempt in range(4):
        request = urllib.request.Request(API, data=body, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(request, timeout=180) as response:
                data = response.read()
            if not data or data.lstrip().startswith((b"{", b"[")):
                raise SystemExit("Fish TTS 未返回有效音频；未覆盖已有缓存。")
            break
        except urllib.error.HTTPError as exc:
            status = exc.code
            exc.close()
            if attempt < 3 and (status == 429 or 500 <= status < 600):
                time.sleep(3)
                continue
            raise SystemExit(f"Fish TTS 失败：HTTP {status}；请检查权限、额度和参数。") from None
        except (urllib.error.URLError, TimeoutError, OSError, http.client.HTTPException):
            if attempt < 3:
                time.sleep(3)
                continue
            raise SystemExit("Fish TTS 失败：网络连接中断或超时，请稍后重试。") from None
    # 写盘错误不能当成网络故障重试，否则会不必要地再次请求付费合成。
    atomic_write(dest, data)


def atempo_filters(speed):
    """串联 0.5–2 范围内的 atempo，兼容老版 ffmpeg 和大倍率。"""
    if not math.isfinite(speed) or speed <= 0:
        raise ValueError("倍速必须是大于零的有限数")
    factors = []
    while speed < 0.5:
        factors.append(0.5)
        speed /= 0.5
    while speed > 2:
        factors.append(2.0)
        speed /= 2
    if not math.isclose(speed, 1.0, rel_tol=1e-12):
        factors.append(speed)
    return [f"atempo={factor:.12g}" for factor in factors]


def post(raw, dest, speed, pause):
    """去头静音、只压超过上限的句内/尾部静音，再保持音高倍速。"""
    filters = [f"silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.03:stop_periods=-1:stop_duration={pause:.12g}:stop_threshold=-42dB:stop_silence={pause:.12g}"]
    filters.extend(atempo_filters(speed))
    dest = Path(dest)
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=dest.parent, prefix=".voice-", suffix=".mp3", delete=False) as output:
        temporary = Path(output.name)
    try:
        subprocess.run([FF, "-y", "-loglevel", "error", "-i", str(raw), "-af", ",".join(filters), "-ar", "44100", "-b:a", "192k", str(temporary)], check=True, capture_output=True)
        temporary.replace(dest)
    except FileNotFoundError:
        raise SystemExit("找不到 ffmpeg：请安装到 PATH，或设置 FFMPEG 为可执行文件路径。") from None
    except subprocess.CalledProcessError:
        raise SystemExit(f"ffmpeg 处理失败：{Path(raw).name}；请确认原始缓存是有效音频。") from None
    finally:
        temporary.unlink(missing_ok=True)


def duration(path):
    """使用指定的 ffmpeg 探测时长，避免另需配置 ffprobe。"""
    try:
        result = subprocess.run([FF, "-nostdin", "-hide_banner", "-i", str(path)], capture_output=True, text=True, errors="replace", timeout=30)
    except FileNotFoundError:
        raise SystemExit("找不到 ffmpeg：请安装到 PATH，或设置 FFMPEG 为可执行文件路径。") from None
    except subprocess.TimeoutExpired:
        raise SystemExit(f"ffmpeg 读取时长超时：{Path(path).name}") from None
    match = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", result.stderr)
    if not match:
        raise SystemExit(f"无法读取音频时长：{Path(path).name}")
    seconds = int(match[1]) * 3600 + int(match[2]) * 60 + float(match[3])
    if seconds <= 0:
        raise SystemExit(f"音频时长为空：{Path(path).name}")
    return seconds


def compare_text(want_text, heard_text):
    """识别器常把汉字数字写成阿拉伯数字，这类纯数字差异忽略。"""
    heard = STRIP.sub("", heard_text).lower().translate(DIGITS)
    want = STRIP.sub("", plain(want_text)).lower().translate(DIGITS)
    diffs = []
    for operation, first, last, start, end in difflib.SequenceMatcher(None, want, heard).get_opcodes():
        if operation != "equal" and not set(want[first:last] + heard[start:end]) <= NUMERAL:
            diffs.append(f"「{want[max(0, first - 4):last + 4]}」原文 {want[first:last] or '∅'} → 听成 {heard[start:end] or '∅'}")
    return diffs or None


def check(seg, final, out_dir):
    js = Path(out_dir) / "check" / (seg["id"] + ".scribe.json")
    final = Path(final)
    # 必须识别成品，停顿压缩/倍速前的 raw 时间码不能用于字幕。
    if not js.exists() or js.stat().st_mtime_ns < final.stat().st_mtime_ns:
        transcribe(final, js, [], "zh")
    try:
        result = validate_result(json.loads(js.read_text(encoding="utf-8")))
        heard = "".join(word["text"] for word in result["words"] if word.get("type") == "word")
    except (OSError, ValueError, KeyError, TypeError):
        raise SystemExit(f"无效 Scribe 缓存：{js.name}；请移除后重新 --check。") from None
    return compare_text(seg["text"], heard)


def load_segments(path):
    result = json.loads(Path(path).read_text(encoding="utf-8"))
    if isinstance(result, dict):
        result = result.get("segments")
    if not isinstance(result, list) or not result:
        raise ValueError("segments.json 必须是非空数组，或包含 segments 数组的对象")
    seen = set()
    for segment in result:
        if not isinstance(segment, dict) or not isinstance(segment.get("id"), str) or not SAFE_ID.fullmatch(segment["id"]) or segment["id"] in (".", ".."):
            raise ValueError("每段 id 只能含字母、数字、下划线、点、短横线，且不能是 . 或 ..")
        if re.fullmatch(r"P\d*", segment["id"]):
            raise ValueError(f"段 id {segment['id']} 是 timeline.py 的停顿标记，请换名")
        if segment["id"] in seen:
            raise ValueError(f"段 id 重复：{segment['id']}")
        seen.add(segment["id"])
        if not isinstance(segment.get("text"), str) or not plain(segment["text"]):
            raise ValueError(f"{segment['id']} 缺少非空 text")
        if "voice" in segment and (not isinstance(segment["voice"], str) or not segment["voice"].strip()):
            raise ValueError(f"{segment['id']} 的 voice 必须是非空字符串")
        if "speed" in segment:
            value = segment["speed"]
            if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or value <= 0:
                raise ValueError(f"{segment['id']} 的 speed 必须是大于零的有限数")
    return result


def cache_text(text, model, temperature, top_p, voice, native_speed):
    # voice 的散列足以使换音色失效，不把用户音色 ID 写入缓存。
    config = {"model": model, "temperature": temperature, "top_p": top_p, "voice_sha256": hashlib.sha256(voice.encode("utf-8")).hexdigest()}
    if native_speed is not None:
        config["prosody_speed"] = native_speed
    return text + "\n<!-- " + json.dumps(config, ensure_ascii=False, sort_keys=True) + " -->\n"


def markdown_text(text):
    return plain(text).replace("|", "\\|").replace("\n", " ")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("segments", nargs="?", default="voice/segments.json", help="分段 JSON，默认 voice/segments.json")
    parser.add_argument("--proj", type=Path, default=Path.cwd(), help="项目根目录，默认当前目录")
    parser.add_argument("--out", help="输出目录，默认 <proj>/public/voice")
    parser.add_argument("--voice", help="音色 ID，必须给出或设置 FISH_VOICE_ID；没有内置私人音色")
    parser.add_argument("--model", default="drama-3", help="Fish 模型；推荐且默认 drama-3，注意准确拼写")
    parser.add_argument("--speed", type=float, default=1.15, help="全片倍速，推荐且默认 1.15；单段 speed 可覆盖")
    parser.add_argument("--pause", type=float, default=0.8, help="静音上限秒数，推荐且默认 0.8，只压长停顿")
    parser.add_argument("--temperature", type=float, default=0.8, help="表现力 0–1，推荐且默认 0.8")
    parser.add_argument("--top-p", type=float, default=0.8, help="核采样 0–1，推荐且默认 0.8")
    speed_mode = parser.add_mutually_exclusive_group()
    speed_mode.add_argument("--native-speed", dest="native_speed", action="store_true", help="模型用 prosody.speed 自己说快（默认，推荐 Drama 3）")
    speed_mode.add_argument("--post-speed", dest="native_speed", action="store_false", help="原速合成，再用 atempo 保持音高倍速")
    parser.set_defaults(native_speed=True)
    parser.add_argument("--fps", type=float, default=30, help="TIMECODES 帧率，默认 30")
    parser.add_argument("--only", default="", help="只处理这些段，逗号分隔；TIMECODES 汇总已有成品")
    parser.add_argument("--force", action="store_true", help="忽略 TTS 缓存，重新调用付费合成接口")
    parser.add_argument("--check", action="store_true", help="成品用 Scribe 回听比对；缺缓存时需 ELEVENLABS_API_KEY")
    args = parser.parse_args()
    for name in ("speed", "fps"):
        value = getattr(args, name)
        if not math.isfinite(value) or value <= 0:
            parser.error(f"--{name} 必须是大于零的有限数")
    if not math.isfinite(args.pause) or args.pause < 0:
        parser.error("--pause 必须是非负有限数")
    for name in ("temperature", "top_p"):
        value = getattr(args, name)
        if not math.isfinite(value) or not 0 <= value <= 1:
            parser.error(f"--{name.replace('_', '-')} 必须在 0–1 之间")
    voice = (args.voice or os.environ.get("FISH_VOICE_ID") or "").strip()
    if not voice:
        parser.error("缺音色：请通过 --voice 或 FISH_VOICE_ID 提供音色 ID")
    proj = args.proj.expanduser().resolve()
    out = project_path(proj, args.out) if args.out else proj / "public/voice"
    try:
        segments = load_segments(project_path(proj, args.segments))
    except (OSError, ValueError) as exc:
        parser.error(f"无法读取分段：{exc}")
    only = {part.strip() for part in args.only.split(",") if part.strip()}
    unknown = only - {segment["id"] for segment in segments}
    if unknown:
        parser.error("--only 中没有这些段：" + ", ".join(sorted(unknown)))
    raw_dir = out / "raw"
    key = os.environ.get("FISH_API_KEY", "").strip()
    for segment in segments:
        if only and segment["id"] not in only:
            continue
        raw = raw_dir / (segment["id"] + ".mp3")
        txt = raw_dir / (segment["id"] + ".txt")
        text = normalize(segment["text"])
        selected_voice = segment.get("voice", voice).strip()
        speed = segment.get("speed", args.speed)
        stamp_text = cache_text(text, args.model, args.temperature, args.top_p, selected_voice, speed if args.native_speed else None)
        same = raw.exists() and txt.exists() and txt.read_text(encoding="utf-8") == stamp_text
        generated = args.force or not same
        if generated:
            if not key:
                raise SystemExit("缺 FISH_API_KEY：请先在运行环境中设置该变量，再执行合成。")
            print(f"合成 {segment['id']} …")
            synth(text, raw, key, args.model, args.temperature, args.top_p, selected_voice, speed if args.native_speed else None)
            atomic_write(txt, stamp_text.encode("utf-8"))
        final = out / (segment["id"] + ".mp3")
        stamp = raw_dir / (segment["id"] + ".post")
        params = json.dumps({"native_speed": args.native_speed, "speed": speed, "pause": args.pause}, sort_keys=True)
        fresh = not generated and final.exists() and final.stat().st_mtime_ns >= raw.stat().st_mtime_ns and stamp.exists() and stamp.read_text(encoding="utf-8") == params
        if not fresh:
            post(raw, final, 1 if args.native_speed else speed, args.pause)
            atomic_write(stamp, params.encode("utf-8"))
    rows, total_seconds, total_units = [], 0.0, 0
    for segment in segments:
        final = out / (segment["id"] + ".mp3")
        if not final.exists():
            continue
        seconds = duration(final)
        units = count_units(segment["text"])
        total_seconds += seconds
        total_units += units
        rows.append(f"| {segment['id']} | {seconds!r} | {round(seconds * args.fps)} | {units} | {units / seconds * 60:.0f} | {markdown_text(segment['text'])} |")
    rate = total_units / total_seconds * 60 if total_seconds else 0
    mode = "模型原生倍速" if args.native_speed else "atempo 后期倍速"
    summary = f"合计 **{total_seconds:.2f}s = {round(total_seconds * args.fps)} 帧**，{total_units} 字/词，**{rate:.0f} 字/词每分钟**。"
    lines = [f"# TIMECODES · Fish TTS · {mode} × {args.speed:g}", "", f"模型 {args.model}；停顿封顶 {args.pause:g}s；帧率 {args.fps:g}fps。单段可覆盖音色/倍速。", "", summary, "", "| 段 | 秒 | 帧 | 字数 | 字/分钟 | 文本 |", "|---|---|---|---|---|---|"] + rows
    atomic_write(out / "TIMECODES.md", ("\n".join(lines) + "\n").encode("utf-8"))
    print(summary)
    if args.check:
        bad = 0
        for segment in segments:
            final = out / (segment["id"] + ".mp3")
            if (only and segment["id"] not in only) or not final.exists():
                continue
            diffs = check(segment, final, out)
            if diffs:
                bad += 1
                print(f"有出入 {segment['id']}")
                for difference in diffs:
                    print("  " + difference)
        print("回听校验：全部一致。" if not bad else f"回听校验：{bad} 段有出入；同音字和识别误差需逐条判断。")


if __name__ == "__main__":
    main()
