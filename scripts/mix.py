#!/usr/bin/env python3
"""按项目情绪计划合成配乐、材质音效和人声，输出 −14 LUFS 成片及分轨。

用法：python3 scripts/mix.py --proj <proj> [--ver v1]
默认读取 work/music_plan.json、music_pick.json（可选）、structure.json（可选）、
work/sfx_events.json（可选），以及 src/data.ts。事件尚未求值时也读取 src/shots.ts。
曲子在 public/music/<情绪>_v<版本>.mp3（也支持 WAV/FLAC），人声在 public/voice/。
输出 out/audio/mix.wav、voice-only.wav、stems/{voice,music,sfx}.wav、CUES.md、cues.json；
传 --ver 则给输出加版本后缀。输入 JSON 的相对路径从项目根解析。
声音池默认取 SK/scripts/data/sfx_catalog.json；SK 未设置时从脚本位置推导。
计划和结构的中性示例见 scripts/data/*.example.json。无需付费 API。

保留定版的停顿吸附、换章淡入淡出、新段抬升、揭晓压低、滤波、房间混响、补洞、
人声下 −22 dB 配乐、停顿托起、材质轮换/列表去密度、音效侧链和两遍 loudnorm。
转折与窗口表达式会执行本地 TypeScript，因此只使用信任的项目文件。
重任务请通过 scripts/queue.sh 排队运行。依赖 numpy、FFmpeg、Node 和 esbuild。
"""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

import numpy as np
from eval_events import evaluate_expressions, evaluate_events, EvaluationError

FF = os.environ.get("FFMPEG") or "ffmpeg"
SR, FPS, SPF = 48000, 30, 1600

TRANS_DEFAULT = {
    "start": {"out": None, "inn": [0, 45]},
    "xfade": {"out": [-22, 2], "inn": [-3, 12]},
    "pause": {"out": [-22, 2], "inn": [-3, 12]},
    "strip": {"out": [-12, 1], "inn": [-2, 8]},
    "chapter": {"out": [-14, 4], "inn": [-10, 36]},
    "chapter_slow": {"out": [-30, 40], "inn": [-18, 150]},
    "reveal": {"out": [-2, 10], "inn": [-2, 16]},
    "pick": {"out": [-6, 8], "inn": [-2, 10]},
}


def read_json(path, fallback=None):
    if not path.is_file():
        if fallback is not None:
            return fallback
        raise ValueError("缺少项目数据：{}".format(path))
    return json.loads(path.read_text(encoding="utf-8"))


def run(cmd, **kw):
    return subprocess.run(cmd, check=True, capture_output=True, **kw)


def decode(path, af=None, ch=2):
    cmd = [FF, "-v", "error", "-i", str(path)]
    if af:
        cmd += ["-af", af]
    cmd += ["-f", "f32le", "-ac", str(ch), "-ar", str(SR), "-"]
    return np.frombuffer(run(cmd).stdout, np.float32).reshape(-1, ch).copy()


def write_wav(path, x):
    p = subprocess.run([FF, "-v", "error", "-y", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-c:a", "pcm_s24le", str(path)], input=np.ascontiguousarray(x, np.float32).tobytes(), capture_output=True)
    if p.returncode:
        sys.exit(p.stderr.decode())


def lufs(x):
    p = subprocess.run([FF, "-hide_banner", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-af", "ebur128=framelog=quiet", "-f", "null", "-"], input=np.ascontiguousarray(x, np.float32).tobytes(), capture_output=True)
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", p.stderr.decode())
    return float(m[-1])


def frame_db(x, n_frames):
    m = x[: n_frames * SPF].mean(1)
    m = np.pad(m, (0, max(0, n_frames * SPF - len(m))))
    r = np.sqrt((m.reshape(n_frames, SPF) ** 2).mean(1))
    return 20 * np.log10(r + 1e-9)


def kpeak_db(x):
    """K 加权(近似:60 Hz 高通 + 1.68 kHz 高架 +4 dB)后 50 ms RMS 的最大值,dBFS"""
    if not len(x):
        return -120.0
    m = x.mean(1) if x.ndim == 2 else x
    F = np.fft.rfft(m)
    fr = np.fft.rfftfreq(len(m), 1 / SR)
    g = (1 / np.sqrt(1 + (60 / np.maximum(fr, 1)) ** 4)) * (1 + (10 ** (4 / 20) - 1) / (1 + (1680 / np.maximum(fr, 1)) ** 2))
    y = np.fft.irfft(F * g, len(m))
    w = int(0.05 * SR)
    if len(y) < w:
        return 20 * np.log10(np.sqrt((y ** 2).mean()) + 1e-9)
    c = np.convolve(y ** 2, np.ones(w) / w, mode="valid")
    return 10 * np.log10(c.max() + 1e-12)



def main(argv=None):
    global SR, FPS, SPF
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--proj", "--project", type=Path, default=Path.cwd())
    parser.add_argument("--sk", type=Path, default=Path(os.environ.get("SK", Path(__file__).resolve().parents[1])))
    parser.add_argument("--plan", default="work/music_plan.json")
    parser.add_argument("--pick", default="work/music_pick.json")
    parser.add_argument("--structure", default="work/structure.json")
    parser.add_argument("--events", default="work/sfx_events.json")
    parser.add_argument("--catalog", type=Path, help="声音池 JSON；默认 SK/scripts/data/sfx_catalog.json")
    parser.add_argument("--out", default="out/audio")
    parser.add_argument("--ver", default="", help="输出版本后缀（默认无后缀）")
    args = parser.parse_args(argv)
    PROJ = args.proj.expanduser().resolve()
    def project_path(value):
        p = Path(value).expanduser()
        return p if p.is_absolute() else PROJ / p
    OUT = project_path(args.out)
    (OUT / "stems").mkdir(parents=True, exist_ok=True)
    VER = args.ver
    if VER and not re.fullmatch(r"[\w.-]+", VER):
        parser.error("--ver 只支持字母、数字、下划线、点和连字符")
    def output(name, ext=".wav", stem=False):
        return OUT / ("stems" if stem else "") / (name + ("-" + VER if VER else "") + ext)
    plan = read_json(project_path(args.plan))
    PLAN_ROWS = plan.get("segments", plan.get("music", [])) if isinstance(plan, dict) else plan
    if not PLAN_ROWS:
        raise ValueError("music_plan.json 需要非空 segments 数组")
    if not isinstance(plan, dict):
        plan = {"segments": PLAN_ROWS}
    pick = read_json(project_path(args.pick), {})
    structure = read_json(project_path(args.structure), {})
    catalog = read_json((args.catalog if args.catalog.is_absolute() else PROJ / args.catalog) if args.catalog else args.sk / "scripts/data/sfx_catalog.json")
    event_source = read_json(project_path(args.events), {"events": []})
    if isinstance(event_source, list):
        event_source = {"events": event_source}
    if any(not isinstance(e.get("peak_f"), int) or (e.get("repeat") and not isinstance(e.get("peaks_f"), list)) for e in event_source["events"]):
        event_source = evaluate_events(PROJ, event_source)
    for i, event in enumerate(event_source["events"]):
        for key in ("peak_f", "start_f", "dur_f", "repeat_every_f", "repeat_count_f"):
            if key in event and (not isinstance(event[key], int) or isinstance(event[key], bool)):
                raise ValueError("音效事件 {} 的 {} 求值失败：{}".format(i, key, event[key]))
        if "peaks_f" in event and (not isinstance(event["peaks_f"], list) or not event["peaks_f"] or any(not isinstance(p, int) or isinstance(p, bool) for p in event["peaks_f"])):
            raise ValueError("音效事件 {} 的 peaks_f 必须是非空整数数组".format(i))
    exprs = [m["at"] for m in PLAN_ROWS]
    for key in ("chapters", "reveals", "suspense", "literal_events"):
        exprs.extend(e["at"] for e in structure.get(key, []))
    for key in ("drops", "muffles", "face_windows", "ambience", "suppress_events"):
        for e in structure.get(key, []):
            exprs.extend([e["from"], e["to"]])
    exprs = list(dict.fromkeys(str(e) for e in exprs))
    D = evaluate_expressions(PROJ, exprs)
    values = dict(zip(exprs, D["r"]))
    def frame(expr):
        result = values[str(expr)]
        if isinstance(result, bool) or not isinstance(result, int):
            raise ValueError("帧号表达式求值失败：{} → {}".format(expr, result))
        return result
    TOTAL, SEGS = D["total"], D["segs"]
    if any(frame(e["from"]) > frame(e["to"]) for key in ("drops", "muffles", "face_windows", "ambience", "suppress_events") for e in structure.get(key, [])):
        raise ValueError("结构窗口的 from 不能晚于 to")
    FPS = D["fps"]
    if FPS <= 0 or FPS != int(FPS) or SR % FPS:
        raise ValueError("FPS 必须可整除 48000（支持 24、25、30、50、60 等整数帧率）")
    FPS, SPF = int(FPS), int(SR / FPS)
    if TOTAL <= 0:
        raise ValueError("TOTAL_FRAMES 必须大于零")
    TRANS = {k: dict(v) for k, v in TRANS_DEFAULT.items()}
    TRANS.update(plan.get("transitions", {}))
    MUSIC_PLAN = [(m.get("id", "m{:02d}".format(i + 1)), m["at"], m["cue"], m.get("src", 0), m.get("trans", "start" if i == 0 else "pause"), m.get("note", "")) for i, m in enumerate(PLAN_ROWS)]
    B = [frame(m[1]) for m in MUSIC_PLAN]
    if B[0] != 0 or any(not 0 <= fr < TOTAL for fr in B) or any(y <= x for x, y in zip(B, B[1:])):
        raise ValueError("配乐首段需从 0 开始，所有转折必须递增且在整片范围内")
    for m in MUSIC_PLAN:
        if m[4] not in TRANS:
            raise ValueError("未知接法：{}".format(m[4]))
    DROPS = [(e["from"], e["to"], float(e.get("db", -9)), e.get("note", "")) for e in structure.get("drops", [])]
    DROP_F = [(frame(e[0]), frame(e[1])) for e in DROPS]
    CH_F = [frame(e["at"]) for e in structure.get("chapters", [])]
    nm, N = len(MUSIC_PLAN), TOTAL * SPF
    SFX = PROJ / "public/sfx"
    MUS = project_path(plan.get("music_dir", "public/music"))
    missing = set()
    def available(path):
        if path and Path(path).is_file():
            return True
        key = str(path)
        if key not in missing:
            print("警告：缺少音效 {}，跳过".format(Path(path).name if path else "<未指定>"), file=sys.stderr)
            missing.add(key)
        return False
    def voice_path(segment_id):
        for suffix in (".mp3", ".wav", ".flac", ".m4a", ".ogg"):
            p = PROJ / "public/voice" / (str(segment_id) + suffix)
            if p.is_file():
                return str(p)
        raise ValueError("找不到人声 public/voice/{} 的音频".format(segment_id))
    def music_path(name, version):
        choice = pick.get(name, {})
        if isinstance(choice, dict) and choice.get("file"):
            return str(project_path(choice["file"]))
        for stem in ("{}_v{}".format(name, version), name):
            for suffix in (".mp3", ".wav", ".flac", ".m4a", ".ogg"):
                p = MUS / (stem + suffix)
                if p.is_file():
                    return str(p)
        raise ValueError("找不到配乐 {} 版本 {}；请放入 public/music 或 music_pick 指定 file".format(name, version))
    print("整片 {} 帧，{} 段人声，{} 段配乐".format(TOTAL, len(SEGS), nm))
    with tempfile.TemporaryDirectory(prefix="motion-mix-") as TMP:
        voice = np.zeros((N, 2), np.float32)
        for s in SEGS:
            x = decode(voice_path(s["id"]))[: (s["frames"] + 15) * SPF]
            o = s["from"] * SPF
            n = min(len(x), N - o)
            voice[o:o + n] += x[:n]
        V_LUFS = lufs(voice)
        vdb = frame_db(voice, TOTAL)
        live_voice = vdb[vdb > -60]
        if not len(live_voice):
            raise ValueError("人声轨为空或低于 −60 dBFS")
        speak_thr = np.median(live_voice) - 16
        speaking = vdb > speak_thr
        i = 0
        while i < TOTAL:
            if not speaking[i]:
                j = i
                while j < TOTAL and not speaking[j]:
                    j += 1
                if j - i < 10 and i > 0 and j < TOTAL:
                    speaking[i:j] = True
                i = j
            else:
                i += 1
        if not speaking.any():
            raise ValueError("人声轨没有可检测的说话内容")
        last_word = int(np.where(speaking)[0].max())
        vm = voice.mean(1)
        w50 = int(0.05 * SR)
        kv = []
        for fr in np.where(speaking)[0][::3]:
            seg = voice[fr * SPF: fr * SPF + w50]
            if len(seg) == w50:
                kv.append(kpeak_db(seg))
        V_KMED = float(np.median(kv))
        print(f"人声 {V_LUFS:.1f} LUFS,K 加权中位 {V_KMED:.1f} dBFS;最后一个字结束在第 {last_word} 帧")

        EQ = "highpass=f=110,lowshelf=f=220:g=-4,lowpass=f=7000"
        MUSIC_REF = -24.0
        _cue_cache = {}


        def cue_audio(name, ver=None):
            choice = pick.get(name, {})
            ver = ver or (choice.get("v", 1) if isinstance(choice, dict) else choice)
            if (name, ver) in _cue_cache:
                return _cue_cache[(name, ver)]
            path = music_path(name, ver)
            x = decode(path, EQ)
            x = x[int((0.022 if Path(path).suffix.lower() == ".mp3" else 0) * SR):]
            _cue_cache[(name, ver)] = (x, path)
            return _cue_cache[(name, ver)]


        def onset_env(x):
            hop = SR // 100
            m = x.mean(1)
            n = len(m) // hop
            e = np.sqrt((m[: n * hop].reshape(n, hop) ** 2).mean(1))
            return np.maximum(0, np.diff(20 * np.log10(e + 1e-6), prepend=-120)), hop


        def find_chord(x, tail=14.0):
            fl, hop = onset_env(x)
            lo = max(0, int((len(x) / SR - tail) * SR / hop))
            k = lo + int(np.argmax(fl[lo:]))
            return k * hop / SR


        raw_on0 = vdb > speak_thr
        gaps0, i = [], 0
        while i < TOTAL:
            if not raw_on0[i]:
                j = i
                while j < TOTAL and not raw_on0[j]:
                    j += 1
                if j - i >= 3:
                    gaps0.append((i, j))
                i = j
            else:
                i += 1
        B_eff = list(B)
        for k, m_ in enumerate(MUSIC_PLAN):
            if m_[4] in ("xfade", "pause", "strip"):
                cand = [g for g in gaps0 if g[0] <= B[k] + 8 and g[1] >= B[k] - 24]
                if cand:
                    B_eff[k] = min(cand, key=lambda g: abs(g[0] - B[k]))[0]
        if any(y <= x for x, y in zip(B_eff, B_eff[1:])):
            raise ValueError("吸附停顿后配乐转折不再递增；请调整计划或接法")
        segs = []
        for k, (mid, _, cue, src, trans, note) in enumerate(MUSIC_PLAN):
            b0 = B_eff[k]
            b1 = B_eff[k + 1] if k + 1 < nm else TOTAL
            x, path = cue_audio(cue, pick.get(f"{mid}.v", PLAN_ROWS[k].get("version")))
            over = pick.get(f"{mid}.src")
            if over is not None:
                src = over
            if PLAN_ROWS[k].get("align_end_chord", False):
                chord = find_chord(x)
                target = last_word + 12
                src = chord - (target - b0) / FPS
                print(f"{mid}: 收尾和弦在曲子第 {chord:.2f} s → 对到第 {target} 帧;这一段从曲子第 {src:.2f} s 起")
            elif src is None:
                raise ValueError("曲内 src 为 null 时需要 align_end_chord=true")
            elif trans != "start":
                fl, hop = onset_env(x)
                a, bb = int(max(0, src - 1.5) * SR / hop), int(min(len(x) / SR - 1, src + 1.5) * SR / hop)
                if bb > a:
                    src = (a + int(np.argmax(fl[a:bb]))) * hop / SR - 2 / FPS
            T = TRANS[trans]
            pre = -T["inn"][0]
            src = max(src, pre / FPS + 0.05)
            nxt_out = TRANS[MUSIC_PLAN[k + 1][4]]["out"] if k + 1 < nm else None
            post = nxt_out[1] if nxt_out else 0
            a_s = int((src - pre / FPS) * SR)
            need = (b1 - b0 + pre + post) * SPF
            if a_s < 0:
                print(f"⚠️ {mid} 起点早于曲子开头 {a_s / SR:.2f} s,前面补静音")
            sl = np.zeros((need, 2), np.float32)
            src_used = src
            s0 = max(0, a_s)
            got = x[s0: s0 + need - (s0 - a_s)]
            sl[s0 - a_s: s0 - a_s + len(got)] = got
            if len(got) < need - (s0 - a_s):
                print(f"⚠️ {mid} {cue} 曲子不够长:缺 {(need - (s0 - a_s) - len(got)) / SR:.1f} s")
            hop = SR // 2
            nh = len(sl) // hop
            if nh > 2:
                hdb = np.array([20 * np.log10(np.sqrt((sl[q * hop:(q + 1) * hop] ** 2).mean()) + 1e-9) for q in range(nh)])
                live = hdb > -75
                med = np.median(hdb[live]) if live.any() else 0
                gh = np.where(live, np.clip(-0.2 * (hdb - med), -6, 6), 0.0)
                gl = np.interp(np.arange(len(sl)), (np.arange(nh) + 0.5) * hop, gh)
                sl *= (10 ** (gl / 20))[:, None].astype(np.float32)
            body = sl[pre * SPF: max(pre * SPF + SR, len(sl) - post * SPF)]
            try:
                g = MUSIC_REF + float(PLAN_ROWS[k].get("level_db", 0)) - lufs(body)
            except Exception:
                g = 0
            sl *= 10 ** (g / 20)
            segs.append(dict(id=mid, cue=cue, path=os.path.basename(path), src=src, trans=trans, b0=b0, b1=b1, pre=pre, post=post, x=sl, note=note, gain=g))

        music = np.zeros((N, 2), np.float32)
        for k, s in enumerate(segs):
            T = TRANS[s["trans"]]
            start_f = s["b0"] - s["pre"]
            n = len(s["x"])
            w = np.ones(n, np.float32)
            ia, ib = T["inn"]
            fa, fb = (ia + s["pre"]) * SPF, (ib + s["pre"]) * SPF
            if s["trans"] != "start" or ib > 0:
                w[:fa] = 0
                ramp = np.sin(np.linspace(0, np.pi / 2, max(1, fb - fa))) ** 2
                w[fa:fb] = ramp[: max(0, min(fb, n) - fa)]
            if k + 1 < len(segs):
                oa, ob = TRANS[segs[k + 1]["trans"]]["out"]
                ga = (s["b1"] - start_f + oa) * SPF
                gb = (s["b1"] - start_f + ob) * SPF
                ga, gb = max(0, ga), min(n, gb)
                w[ga:gb] *= np.cos(np.linspace(0, np.pi / 2, max(1, gb - ga))) ** 2
                w[gb:] = 0
            o = start_f * SPF
            if o < 0:
                s["x"], w, o = s["x"][-o:], w[-o:], 0
            m = min(len(w), N - o)
            music[o:o + m] += s["x"][:m] * w[:m, None]

        def reverb(x, rt60=2.0, wet_db=-14.0):
            ln = int(2.4 * SR)
            t = np.arange(ln) / SR
            rng = np.random.default_rng(7)
            ir = np.zeros((ln, 2))
            pre = int(0.015 * SR)
            for c in range(2):
                nz = rng.standard_normal(ln)
                F = np.fft.rfft(nz)
                fr = np.fft.rfftfreq(ln, 1 / SR)
                F *= (fr > 250) * 1.0 / np.sqrt(1 + (fr / 5000) ** 4)
                ir[:, c] = np.fft.irfft(F, ln) * np.exp(-6.91 * t / rt60)
            ir[:pre] = 0
            ir /= np.sqrt((ir ** 2).sum(0, keepdims=True))
            blk = 1 << 20
            nfft = 1 << int(np.ceil(np.log2(blk + ln)))
            IR = np.fft.rfft(ir, nfft, axis=0)
            y = np.zeros((len(x) + ln, 2))
            for a in range(0, len(x), blk):
                seg = x[a:a + blk]
                Y = np.fft.irfft(np.fft.rfft(seg, nfft, axis=0) * IR, nfft, axis=0)[: len(seg) + ln]
                y[a:a + len(Y)] += Y
            y = y[: len(x)]
            dry_l, wet_l = lufs(x.astype(np.float32)), lufs(y.astype(np.float32))
            return (x + y * 10 ** ((wet_db - (wet_l - dry_l)) / 20)).astype(np.float32)


        if np.any(music):
            music = reverb(music)



        def muffle(x, a, b, fc=650.0, db=-3.0, ramp=12):
            a, b = max(0, a), min(TOTAL, b)
            if b <= a:
                return x
            seg = x[max(0, (a - ramp) * SPF): min(len(x), (b + ramp) * SPF)].copy()
            F = np.fft.rfft(seg, axis=0)
            fr = np.fft.rfftfreq(len(seg), 1 / SR)
            y = np.fft.irfft(F * (1 / np.sqrt(1 + (fr / fc) ** 4))[:, None], len(seg), axis=0) * 10 ** (db / 20)
            n = len(seg)
            k = np.ones(n)
            r = min(ramp * SPF, n // 2)
            if r == 0:
                return x
            k[:r] = np.linspace(0, 1, r)
            k[-r:] = np.linspace(1, 0, r)
            out = seg * (1 - k[:, None]) + y * k[:, None]
            x[max(0, (a - ramp) * SPF): max(0, (a - ramp) * SPF) + n] = out.astype(np.float32)
            return x


        for window in structure.get("muffles", []):
            music = muffle(music, frame(window["from"]) + int(window.get("offset_frames", 0)), frame(window["to"]),
                           float(window.get("lowpass", 650)), float(window.get("db", -3)), int(window.get("ramp_frames", 12)))

        off = np.zeros(TOTAL)


        def ramp_fill(a, b, val, up=10, dn=6):
            Lg = b - a
            ru = max(1, min(up, Lg // 2))
            rd = max(1, min(dn, Lg // 2))
            for fr in range(a, b):
                k = min(1.0, (fr - a + 1) / ru, (b - fr) / rd)
                off[fr] = max(off[fr], val * k)


        i = 0
        while i < TOTAL:
            if not speaking[i]:
                j = i
                while j < TOTAL and not speaking[j]:
                    j += 1
                if j < TOTAL and i > 0:
                    if any(abs(j - A) <= 16 for A in CH_F) or j - i >= 45:
                        ramp_fill(i, j, 12)
                    elif j - i >= 20:
                        ramp_fill(i, j, 10)
                    elif j - i >= 10:
                        ramp_fill(i, j, 7)
                i = j
            else:
                i += 1
        for s in segs[1:]:
            ib = TRANS[s["trans"]]["inn"][1]
            a = s["b0"] + ib
            for fr in range(max(0, a - 10), min(TOTAL, a + 40)):
                k = (fr - (a - 10)) / 10 if fr < a else 1 - (fr - a) / 30
                off[fr] = max(off[fr], 3 * max(0, min(1, k)))
        raw_on = vdb > speak_thr
        i = 0
        while i < TOTAL:
            if not raw_on[i]:
                j = i
                while j < TOTAL and not raw_on[j]:
                    j += 1
                if 6 <= j - i < 10 and i > 0 and j < TOTAL:
                    ramp_fill(i, j, 6, up=3, dn=3)
                i = j
            else:
                i += 1
        face = np.zeros(TOTAL, bool)
        for window in structure.get("face_windows", []):
            face[max(0, frame(window["from"])):min(TOTAL, frame(window["to"]))] = True
        off[face & speaking & (off < 1)] = -2
        for (a, b), (_, _, db, _) in zip(DROP_F, DROPS):
            for fr in range(max(0, a), min(TOTAL, b)):
                k = min(1, (fr - a + 1) / 8, (b - fr) / 3)
                off[fr] = min(off[fr], db * k) if off[fr] <= 0 else db * k
        off[last_word:] = np.maximum(off[last_word:], 12 * np.clip((np.arange(TOTAL - last_word) + 1) / 10, 0, 1))

        EVENTS = event_source["events"]
        POOL = {kind: [tuple([str(SFX / c[0]) if c[0] else None] + c[1:]) for c in pool] for kind, pool in catalog["pools"].items()}
        TARGET = catalog["targets"]
        WADJ = {int(k): v for k, v in catalog["weight_adjust"].items()}
        DUCK = {int(k): v for k, v in catalog["duck"].items()}
        PRIO = catalog["priority"]
        _snd = {}


        def snd(path, lp):
            key = (path, lp)
            if key not in _snd:
                x = decode(path, f"lowpass=f={lp}" if lp else None)
                nz = np.where(np.abs(x).max(1) > 1e-4)[0]
                x = x[nz[0]:] if len(nz) else x
                _snd[key] = (x, int(np.argmax(np.abs(x).max(1))), kpeak_db(x))
            return _snd[key]


        def pitch(x, ratio):
            if abs(ratio - 1) < 1e-3:
                return x
            n = int(len(x) / ratio)
            t = np.linspace(0, len(x) - 1, n)
            return np.stack([np.interp(t, np.arange(len(x)), x[:, c]) for c in range(2)], 1).astype(np.float32)


        fx = np.zeros((N, 2), np.float32)
        duck = np.zeros(TOTAL)
        placed = []
        rot = {}

        hits = []
        for e in EVENTS:
            if e.get("skip", False):
                continue
            peaks = [p for p in (e.get("peaks_f") or [e["peak_f"]]) if isinstance(p, int)]
            if not peaks:
                raise ValueError("音效事件 peaks_f 没有有效帧号")
            st = e.get("start_f") if isinstance(e.get("start_f"), int) else peaks[0]
            du = e.get("dur_f") if isinstance(e.get("dur_f"), int) and e.get("dur_f") > 0 else 10
            kind, w, desc = e.get("kind", "other"), int(e.get("weight", 2)), e.get("desc", "")
            if e.get("action") == "slider" or "滑杆" in desc:
                kind, w = "slider", 2
            if kind == "ring" and (e.get("dur_f") or 0) >= 40:
                kind = "ring_draw"
            if kind == "hero_slam" and peaks[0] - st == 4:
                peaks = [p + 8 for p in peaks]
            if kind == "cam_dive":
                peaks = [p + 4 for p in peaks]
            if kind in ("stack_merge", "layer_slide", "win_open", "pop", "layer_rise", "footage_in") and peaks[0] - st < du:
                peaks = [min(p + 3, st + du + (p - peaks[0])) for p in peaks]
            if any(k in desc for k in ("呼吸", "每 30 帧一个亮峰")) or (w == 1 and kind in ("dim", "exit", "shot_in")):
                continue
            if kind in ("exit", "win_close") and w < 3:
                continue
            peaks = [p + int(e.get("offset_frames", 0)) for p in peaks]
            if not peaks or peaks[0] < 10 or peaks[0] >= TOTAL:
                continue
            if kind == "shot_in" and ((e.get("dur_f") or 0) <= 2 or any(isinstance(o.get("start_f"), int) and o is not e and o.get("shot") == e.get("shot")
                                                                        and 0 < o["start_f"] - st <= 12 and o.get("kind") != "shot_in" for o in EVENTS)):
                continue
            rep = e.get("repeat") or {}
            sp_ = e.get("repeat_every_f", rep.get("every", 0))
            if not isinstance(sp_, (int, float)):
                raise ValueError("重复事件需要已求值的 repeat_every_f")
            if len(peaks) > 12 and w == 1:
                continue
            if len(peaks) >= 3 and 0 < sp_ <= 4:
                ck = "cascade_light" if kind in ("step", "sweep", "count", "dim", "other") else "cascade_cards"
                hits.append(dict(e, kind=ck, _pk=peaks[0], _st=peaks[0], _du=peaks[-1] - peaks[0] + 6, _k=0, _n=1, _orig=kind))
                continue
            if len(peaks) > 3 and sp_ >= 5:
                idx = np.linspace(0, len(peaks) - 1, 3).round().astype(int)
                peaks = [peaks[i] for i in idx]
            for kk, pk in enumerate(peaks):
                hits.append(dict(e, _pk=pk, _st=st + (pk - peaks[0]), _du=du, _k=kk, _n=len(peaks), _eid=id(e)))
        STRUCT_F = [frame(e["at"]) for key in ("chapters", "reveals") for e in structure.get(key, [])]
        hits = [z for z in hits if not (int(z.get("weight", 2)) <= 2 and any(abs(z["_pk"] - s) <= 5 for s in STRUCT_F))]
        STATE = {"step", "sweep", "dim", "flip", "layer_rise", "count", "cascade_light", "exit", "win_close", "other", "cam_move"}
        LISTABLE = {"layer_rise", "layer_slide", "step", "text_rise", "pop", "flip", "win_open", "click", "other", "count"}
        grp = {}
        for z in sorted(hits, key=lambda z: z["_pk"]):
            k2 = "hero_instant" if (z["kind"] == "hero_slam" and z["_pk"] == z["_st"]) else z["kind"]
            if (k2 in LISTABLE or k2 == "hero_instant") and z["_n"] == 1:
                grp.setdefault((z.get("shot"), k2), []).append(z)
        drop_ids = set()
        n_lists = 0
        for key, lst in grp.items():
            rn = [lst[0]]
            for z in lst[1:] + [None]:
                if z is not None and z["_pk"] - rn[-1]["_pk"] <= 75:
                    rn.append(z)
                    continue
                if len(rn) >= 3:
                    n_lists += 1
                    keepi = {0, len(rn) - 1} | ({len(rn) // 2} if len(rn) >= 6 else set())
                    for i_, r_ in enumerate(rn):
                        if i_ not in keepi:
                            drop_ids.add(id(r_))
                    rn[-1]["_list_end"] = True
                rn = [z] if z is not None else []
        hits = [z for z in hits if id(z) not in drop_ids]
        print(f"音效:{n_lists} 个列表只配头尾,去掉 {len(drop_ids)} 下")
        order = sorted(hits, key=lambda z: (-int(z.get("weight", 2)), PRIO.index(z["kind"]) if z["kind"] in PRIO else 99, z["_pk"]))
        acc = []
        for z in order:
            pk = z["_pk"]
            near = [a["_pk"] for a in acc]
            if any(abs(pk - q) < 8 for q in near):
                continue
            if sum(1 for q in near if abs(pk - q) <= 15) >= 2:
                continue
            if z["kind"] in STATE and int(z.get("weight", 2)) == 2 and any(abs(pk - q) <= 20 for q in near):
                continue
            if int(z.get("weight", 2)) == 1 and any(abs(pk - q) <= 20 for q in near):
                continue
            if z["kind"] in ("exit", "win_close") and any(abs(pk - q) <= 15 for q in near):
                continue
            acc.append(z)
        for window in structure.get("suppress_events", []):
            acc = [e for e in acc if not frame(window["from"]) <= e["_pk"] <= frame(window["to"])]
        for e in structure.get("literal_events", []):
            fr = frame(e["at"])
            acc.append(dict(shot=e.get("shot", ""), kind="literal", weight=int(e.get("weight", 2)), desc=e.get("note", e["file"]),
                            _pk=fr, _st=fr, _du=int(e.get("dur_frames", 8)), _k=0, _n=1, _file=str(SFX / e["file"])))
        keep = sorted(acc, key=lambda z: z["_pk"])
        print(f"音效:代码事件 {len(EVENTS)} 个(展开 {sum(len(e.get('peaks_f') or [1]) for e in EVENTS)} 下)→ 挑完 {len(keep)} 个")
        SUPER = catalog["super_families"]
        SUPER_GAP = {k: round(v * FPS) for k, v in catalog["super_gap_seconds"].items()}
        CAT = catalog["categories"]
        repeat = catalog.get("repeat_seconds", {})
        FILE_GAP = round(repeat.get("file", 5) * FPS)
        FAMILY_GAP = round(repeat.get("family", 1) * FPS)
        CATEGORY_GAP = round(repeat.get("category", 3) * FPS)
        PITCH_GAP = round(repeat.get("pitch", 10) * FPS)
        prev_cat = [None, -10 ** 9]
        last_file, last_fam, series_pick, last_super = {}, {}, {}, {}
        skipped_rep = 0
        for z in keep:
            kind = z.get("kind", "other")
            if kind not in POOL:
                kind = "other"
            pool = POOL["list_end"] if z.get("_list_end") else POOL[kind]
            pool = [c for c in pool if available(z.get("_file", c[0]))]
            if not pool:
                continue
            ri = rot.get(kind, 0)
            w = int(z.get("weight", 2))
            pk_ = z["_pk"]
            cand = None
            if z["_n"] > 1 and z["_k"] > 0 and kind != "count":
                continue
            if z.get("_eid") in series_pick and z["_n"] > 1:
                cand = series_pick[z["_eid"]]
            else:
                def ok(c):
                    fp, fm = z.get("_file", c[0]), c[4]
                    if fp in last_file and pk_ - last_file[fp] < FILE_GAP:
                        return False
                    if fm in last_fam and pk_ - last_fam[fm] < FAMILY_GAP:
                        return False
                    sup = SUPER.get(fm)
                    if sup and sup in last_super and pk_ - last_super[sup] < SUPER_GAP[sup]:
                        return False
                    if CAT.get(fm) and CAT.get(fm) == prev_cat[0] and pk_ - prev_cat[1] < CATEGORY_GAP:
                        return False
                    return True
                for j in range(len(pool)):
                    c = pool[(ri + j) % len(pool)]
                    if ok(c):
                        cand = c
                        rot[kind] = ri + j + 1
                        break
                if cand is None and w == 3:
                    opts = [c for c in pool if not (SUPER.get(c[4]) in last_super and pk_ - last_super[SUPER[c[4]]] < SUPER_GAP[SUPER[c[4]]]) and not (c[4] in last_fam and pk_ - last_fam[c[4]] < FAMILY_GAP) and not (SUPER.get(c[4]) == "swish" and "swish" in last_super and pk_ - last_super["swish"] < SUPER_GAP["swish"])
                            and not (CAT.get(c[4]) and CAT.get(c[4]) == prev_cat[0] and pk_ - prev_cat[1] < CATEGORY_GAP)
                            and not (z.get("_file", c[0]) in last_file and pk_ - last_file[z.get("_file", c[0])] < FILE_GAP)]
                    if opts:
                        cand = min(opts, key=lambda c: last_file.get(z.get("_file", c[0]), -10 ** 9))
                if cand is None:
                    skipped_rep += 1
                    continue
                if z["_n"] > 1:
                    series_pick[z.get("_eid")] = cand
            path, how, rel, lp, fam = cand
            path = z.get("_file", path)
            prev = last_file.get(path)
            last_file[path] = pk_
            last_fam[fam] = pk_
            if SUPER.get(fam):
                last_super[SUPER[fam]] = pk_
            prev_cat[0], prev_cat[1] = CAT.get(fam), pk_
            x, pk_i, kp = snd(path, lp)
            if z["_n"] > 1 and z["_k"] > 0:
                x = pitch(x, 1 + 0.04 * z["_k"])
            elif prev is not None and pk_ - prev < PITCH_GAP:
                x = pitch(x, 0.93 if (pk_ // max(1, PITCH_GAP)) % 2 else 1.07)
            sp = bool(speaking[max(0, z["_pk"] - 2): z["_pk"] + 3].any())
            tgt = TARGET.get(kind, (-13, -9))[0 if sp else 1] + WADJ.get(w, 0) + rel
            if z["_n"] > 1:
                tgt -= min(4, 4 * z["_k"] / max(1, z["_n"] - 1))
            g = 10 ** ((V_KMED + tgt - kp) / 20)
            if how == "span":
                ln = min(len(x), max(8, z["_du"]) * SPF)
                x = x[:ln].copy()
                fo = min(ln, 6 * SPF)
                x[ln - fo:] *= np.linspace(1, 0, fo)[:, None]
                anchor = (z["_st"] + (5 if kind == "cascade_cards" else 0)) * SPF
            else:
                target_f = z["_pk"] if how == "peak" else (z["_st"] + 0.45 * z["_du"] if how == "fast" else z["_st"])
                if how == "peak" and kind in ("win_open", "footage_in", "layer_rise") and z["_du"] >= 20:
                    target_f = z["_st"] + 0.4 * z["_du"]
                anchor = int(round(target_f * SPF)) - pk_i
            o = int(anchor)
            s0 = max(0, -o)
            o = max(0, o)
            n = min(len(x) - s0, N - o)
            if n <= 0:
                continue
            fx[o:o + n] += x[s0:s0 + n] * g
            # 材质叠层随主声同峰进入，文件与相对电平均来自 catalog。
            for layer in catalog.get("layers", {}).get(kind, {}).get(fam, []):
                layer_path = SFX / layer["file"]
                if not available(layer_path):
                    continue
                bx, bpk, bkp = snd(str(layer_path), layer.get("lowpass"))
                gb_ = 10 ** ((V_KMED + tgt + float(layer.get("relative_db", -3)) - bkp) / 20)
                bo = int(round(z["_pk"] * SPF)) - bpk
                bs0, bo = max(0, -bo), max(0, bo)
                bn = min(len(bx) - bs0, N - bo)
                if bn > 0:
                    fx[bo:bo + bn] += bx[bs0:bs0 + bn] * gb_
            a = max(0, z["_pk"] - 3)
            b = min(TOTAL, z["_pk"] + max(6, min(15, int(len(x) / SPF * 0.6))))
            for fr in range(a, b):
                kk = min(1, (fr - a + 1) / 3, (b - fr) / 9)
                duck[fr] = min(duck[fr], DUCK.get(w, -3) * kk)
            placed.append(dict(frame=z["_pk"], kind=kind, sound=os.path.basename(path), fam=fam, tgt=round(tgt, 1), speaking=sp, shot=z.get("shot"), desc=z.get("desc", ""), weight=w))
        print(f"音效:因同文件 / 同材质家族 / 短敲 / 呼啸间隔而跳过 {skipped_rep} 个（呼啸间隔 {SUPER_GAP.get('swish', 0) / FPS:g} s）")

        STRUCT = []
        for key, defaults in (("chapters", (-4, -3, -6)), ("reveals", (-6, -2, -6)), ("suspense", (-14, -11, 0))):
            for e in structure.get(key, []):
                ts, tp = e.get("target", defaults[:2])
                STRUCT.append((frame(e["at"]), e["sound"], ts, tp, e.get("note", key), e.get("duck_db", defaults[2])))
        for fr, name, t_sp, t_pa, note, dk in STRUCT:
            path = SFX / name
            if not available(path):
                continue
            x, pk_i, kp = snd(str(path), None)
            sp = bool(speaking[max(0, fr - 2):min(TOTAL, fr + 3)].any())
            target = t_sp if sp else t_pa
            g = 10 ** ((V_KMED + target - kp) / 20)
            o = fr * SPF - pk_i
            s0, o = max(0, -o), max(0, o)
            n = min(len(x) - s0, N - o)
            if n <= 0:
                continue
            fx[o:o + n] += x[s0:s0 + n] * g
            a, b = max(0, fr - 4), min(TOTAL, fr + 24)
            for q in range(a, b):
                kk = min(1, (q - a + 1) / 4, (b - q) / 12)
                duck[q] = min(duck[q], dk * kk)
            placed.append(dict(frame=fr, kind="struct", sound=name, tgt=target, speaking=sp, shot="", desc=note, weight=3))
        for e in structure.get("ambience", []):
            a, b = max(0, frame(e["from"])), min(TOTAL, frame(e["to"]))
            path = SFX / e["file"]
            if b <= a or not available(path):
                continue
            x, _, kp = snd(str(path), e.get("lowpass"))
            ln = (b - a) * SPF
            if len(x) < ln:
                x = np.tile(x, (ln // len(x) + 1, 1))
            x = x[:ln].copy()
            fi, fo = min(ln, 4 * SPF), min(ln, 8 * SPF)
            x[:fi] *= np.linspace(0, 1, fi)[:, None]
            x[-fo:] *= np.linspace(1, 0, fo)[:, None]
            target = float(e.get("target_db", -16))
            fx[a * SPF:b * SPF] += x * 10 ** ((V_KMED + target - kp) / 20)
            placed.append(dict(frame=a, kind="amb", sound=path.name, tgt=target, speaking=True, shot="", desc=e.get("note", ""), weight=1))
        placed.sort(key=lambda z: z["frame"])

        g_db = (V_LUFS - 22) - MUSIC_REF + off + duck
        g_db = np.convolve(np.pad(g_db, (1, 1), mode="edge"), np.ones(3) / 3, mode="valid")
        centers = (np.arange(TOTAL) + 0.5) * SPF
        music *= (10 ** (np.interp(np.arange(N), centers, g_db) / 20)).astype(np.float32)[:, None]
        mdb0 = frame_db(music, TOTAL)
        lift = np.zeros(TOTAL)
        for fr in range(45, last_word):
            if mdb0[fr] < -58:
                lift[fr] = min(10.0, -56.0 - mdb0[fr])
        lift = np.maximum.reduce([np.pad(lift, (4, 4))[4 + k:4 + k + TOTAL] for k in range(-4, 5)])
        lift = np.convolve(lift, np.ones(5) / 5, mode="same")
        music *= (10 ** (np.interp(np.arange(N), centers, lift) / 20)).astype(np.float32)[:, None]
        tail_n = min(len(music), 8 * SPF)
        music[-tail_n:] *= np.linspace(1, 0, tail_n)[:, None]

        mix = voice + music + fx
        write_wav(str(output("voice", stem=True)), voice)
        write_wav(str(output("music", stem=True)), music)
        write_wav(str(output("sfx", stem=True)), fx)
        raw = f"{TMP}/mix-raw-{VER}.wav"
        write_wav(raw, mix)
        m = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", subprocess.run([FF, "-hide_banner", "-i", raw, "-af", "alimiter=limit=0.7:level=false,loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr, re.S).group(0))
        af = (f"alimiter=limit=0.7:level=false,loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
              f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample={SR}")
        run([FF, "-v", "error", "-y", "-i", raw, "-af", af, "-c:a", "pcm_s24le", str(output("mix"))])
        run([FF, "-v", "error", "-y", "-i", str(output("voice", stem=True)), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), "-c:a", "pcm_s24le", str(output("voice-only"))])

        mix_lufs = lufs(decode(output("mix")))
        mdb = frame_db(music, TOTAL)
        gap_mask = speaking & ~face
        gap = float(np.median((vdb - mdb)[gap_mask if gap_mask.any() else speaking]))
        quiet = mdb[:last_word] < -60
        runs, i = [], 0
        while i < len(quiet):
            if quiet[i]:
                j = i
                while j < len(quiet) and quiet[j]:
                    j += 1
                if j - i > 6:
                    runs.append((i, j))
                i = j
            else:
                i += 1
        per_min = np.bincount([p["frame"] // (FPS * 60) for p in placed], minlength=TOTAL // (FPS * 60) + 1)
        print(f"说话时配乐比人声低 {gap:.1f} dB(中位);配乐 < −60 dBFS 连续 >6 帧:{len(runs)} 处 {runs[:6]}")
        print(f"音效 {len(placed)} 个;每分钟 {list(per_min)}")


        def mmss(fr):
            t = fr / FPS
            return f"{int(t // 60)}:{t % 60:04.1f}"


        json.dump(dict(music=[{k: v for k, v in s.items() if k != "x"} for s in segs], sfx=placed, gap=float(gap), v_lufs=V_LUFS, v_kmed=V_KMED, mix_lufs=mix_lufs), open(output("cues", ".json"), "w"), ensure_ascii=False, indent=1, default=float)
        with open(output("CUES", ".md"), "w") as fh:
            fh.write(f"# 声音卡点表 {VER}\n\n人声 {V_LUFS:.1f} LUFS;说话时配乐比人声低 {gap:.1f} dB(中位);成片 {mix_lufs:.1f} LUFS。音效 {len(placed)} 个,每分钟 {', '.join(str(x) for x in per_min)}。\n\n")
            fh.write(f"## 配乐(按情绪表换,{len(segs)} 段)\n\n| 段 | 时间 | 情绪 / 曲子 | 曲子里从 | 接法 | 内容 |\n|---|---|---|---|---|---|\n")
            for s in segs:
                fh.write(f"| {s['id']} | {mmss(s['b0'])} – {mmss(s['b1'])} | {s['cue']} · {s['path']} | {s['src']:.1f} s | {s['trans']} | {s['note']} |\n")
            fh.write("\n揭晓前压配乐:" + ";".join(f"{mmss(a)}–{mmss(b)} {db} dB({t})" for (a, b), (_, _, db, t) in zip(DROP_F, DROPS)) + "\n\n")
            fh.write("## 音效\n\n| 帧 | 时间 | 镜 | 动作 | 声音 | 电平(相对人声中位) | 说话中 | 画面 |\n|---|---|---|---|---|---|---|---|\n")
            for p in placed:
                fh.write(f"| {p['frame']} | {mmss(p['frame'])} | {p['shot']} | {p['kind']} | {p['sound']} | {p['tgt']} dB | {'是' if p['speaking'] else ''} | {p['desc']} |\n")
        print(f"✓ {output('mix')}")

if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, EvaluationError, subprocess.CalledProcessError) as exc:
        message = exc.stderr.decode(errors="replace") if isinstance(getattr(exc, "stderr", None), bytes) else str(getattr(exc, "stderr", None) or exc)
        sys.exit("混音失败：" + message[-4000:])
