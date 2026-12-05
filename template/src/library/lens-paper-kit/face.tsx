// lens-paper-kit · 露脸镜头:照着 TTS 跟读录的实拍,嘴型按锚点贴到 TTS 上;人后大字(抠像只用来让人挡住字)。
// 背景用真实场景不蒙不调、不进镜头层;
// 分镜里定过的大字换成真人后保持原样;实景一边暗一边亮时大字左右分浅深色。
// 锚点、嘴型延迟 lead、抠像逐帧图需要自己准备(对口型脚本不随模板提供)。
import React from "react";
import { AbsoluteFill, Freeze, Img, OffthreadVideo, useCurrentFrame } from "remotion";

export type FaceBlock = { clip: string; dur: number; anchors: [number, number][] };
export type FaceConfig = {
  /** face_map.py 生成的表:每段露脸的 [整片帧号, 素材秒数] 锚点 */
  map: Record<string, FaceBlock>;
  /** 每段最晚用到素材第几秒(再往后是下一句开口 / 抬手关录制);🔴 逐帧看过原片再填 */
  cap?: Record<string, number>;
  /** 每段整体往前提几帧(face_sync_check.py 量出来的;嘴略早半帧左右) */
  lead?: Record<string, number>;
  /** 素材地址:video(clip) = 整段视频;seq(clip, kind, n) = 逐帧图(kind: "bg" 原画面 jpg / "fg" 抠出来的人 png;n = 四位帧号) */
  video: (clip: string) => string;
  seq?: (clip: string, kind: "bg" | "fg", n: string) => string;
};

/** 按配置生成露脸组件。faceTime(段, 整片帧, 这一段最后一帧) = 该取素材第几秒 */
export const makeFace = (cfg: FaceConfig) => {
  const cache: Record<string, { from: number; t: number[] }> = {};
  // 锚点之间分段线性,再按 ±4 帧平滑;第一个锚点之前按原速往回推;最后一个锚点之后匀速走到 cap,不超过原速
  const table = (key: string, last: number) => {
    const id = `${key}:${last}`;
    if (cache[id]) return cache[id];
    const { anchors, dur } = cfg.map[key];
    const a0 = anchors[0];
    const aN = anchors[anchors.length - 1];
    const from = a0[0] - 40;
    const cap = Math.min(cfg.cap?.[key] ?? dur - 0.1, dur - 0.1);
    const tailRate = Math.min(1, Math.max(0.3, ((cap - aN[1]) * 30) / Math.max(1, last - aN[0])));
    const raw: number[] = [];
    for (let f = from; f <= last + 8; f++) {
      let t: number;
      if (f <= a0[0]) t = a0[1] + (f - a0[0]) / 30;
      else if (f >= aN[0]) t = aN[1] + ((f - aN[0]) * tailRate) / 30;
      else {
        const i = anchors.findIndex((a) => a[0] > f);
        const [f0, t0] = anchors[i - 1];
        const [f1, t1] = anchors[i];
        t = t0 + ((t1 - t0) * (f - f0)) / (f1 - f0);
      }
      raw.push(t);
    }
    const K = [1, 2, 3, 4, 5, 4, 3, 2, 1];
    const t = raw.map((_, i) => {
      let s = 0;
      let w = 0;
      K.forEach((k, j) => {
        const v = raw[i + j - 4];
        if (v !== undefined) { s += v * k; w += k; }
      });
      return Math.max(0, Math.min(cap, s / w + (cfg.lead?.[key] ?? 0) / 30));
    });
    for (let i = 1; i < t.length; i++) if (t[i] < t[i - 1]) t[i] = t[i - 1];
    return (cache[id] = { from, t });
  };
  const faceTime = (key: string, f: number, last: number) => {
    const tb = table(key, last);
    return tb.t[Math.max(0, Math.min(tb.t.length - 1, f - tb.from))];
  };
  // 素材时间落在两帧之间时两帧按比例叠化,不取整(和 parts.tsx 的 Vid 同一个办法):取整会让放慢的地方隔几帧重复一帧、一顿一顿
 // (实测:15 秒里 7 处卡帧,都是对口型重映射以后取整出来的)。离整数帧很近时只取一帧
  const split = (t: number) => {
    const x = Math.max(0, t * 30);
    const a = Math.floor(x + 1e-6);
    const frac = x - a;
    return frac < 0.03 ? { a, frac: 0 } : frac > 0.97 ? { a: a + 1, frac: 0 } : { a, frac };
  };

  /** 满屏露脸。🔴 默认不缩放不平移(人的大小和位置不许动);s / tx / ty 只给「画面收进一个框里」这类特殊用法 */
 /** frame:整片帧号,不传就用当前帧。镜头被 <Freeze> 喂了别的帧号时( 时间线中间加长、各镜吃原帧号)要传成片帧号,锚点是按成片帧号算的 */
  const Face: React.FC<{ k: string; last: number; frame?: number; s?: number; ox?: number; oy?: number; tx?: number; ty?: number; blur?: number; bg?: string }> = ({ k, last, frame, s = 1, ox = 960, oy = 420, tx = 0, ty = 0, blur = 0, bg = "#000" }) => {
    const cur = useCurrentFrame();
    const f = frame ?? cur;
    const { a, frac } = split(faceTime(k, f, last));
    const one = (n: number, o?: number) => (
      <Freeze frame={0}>
        <OffthreadVideo src={cfg.video(cfg.map[k].clip)} muted trimBefore={n} style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, maxWidth: "none", display: "block", objectFit: "cover", opacity: o }} />
      </Freeze>
    );
    return (
      <AbsoluteFill style={{ background: bg === "none" ? undefined : bg, overflow: "hidden" }}>
        <AbsoluteFill style={{ transform: `translate(${tx}px, ${ty}px) scale(${s})`, transformOrigin: `${ox}px ${oy}px`, filter: blur > 0.05 ? `blur(${blur}px)` : undefined }}>
          {one(a)}
          {frac > 0 ? one(a + 1, frac) : null}
        </AbsoluteFill>
      </AbsoluteFill>
    );
  };

  /** 人站在大字前面:底 = 实拍原帧,中间放 children(大字),最上面是抠出来的人,front 再压在人前面。
   *  底和人用同一帧图片(cfg.seq),不会错位;seq = 这套图片覆盖的素材帧号范围 */
  const FaceCut: React.FC<{ k: string; last: number; seq: [number, number]; frame?: number; blur?: number; front?: React.ReactNode; children?: React.ReactNode }> = ({ k, last, seq, frame, blur = 0, front, children }) => {
    const cur = useCurrentFrame();
    const f = frame ?? cur;
    if (!cfg.seq) throw new Error("FaceCut 需要 cfg.seq(逐帧图的地址)");
    const { a, frac: fr } = split(faceTime(k, f, last));
    const N = (n: number) => String(Math.max(seq[0], Math.min(seq[1], n))).padStart(4, "0");
    const frac = N(a + 1) === N(a) ? 0 : fr;
    const clip = cfg.map[k].clip;
    const full: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: 1920, height: 1080, maxWidth: "none" };
    return (
      <AbsoluteFill style={{ background: "#000", overflow: "hidden", filter: blur > 0.05 ? `blur(${blur}px)` : undefined }}>
        <Img src={cfg.seq(clip, "bg", N(a))} style={full} />
        {frac > 0 ? <Img src={cfg.seq(clip, "bg", N(a + 1))} style={{ ...full, opacity: frac }} /> : null}
        {children}
        <Img src={cfg.seq(clip, "fg", N(a))} style={full} />
        {frac > 0 ? <Img src={cfg.seq(clip, "fg", N(a + 1))} style={{ ...full, opacity: frac }} /> : null}
        {front}
      </AbsoluteFill>
    );
  };
  return { Face, FaceCut, faceTime };
};

/** 实景上的大字:往墙上投一层影(字自己带的那层贴身的影不够,压在真实场景上会像贴纸);s / blur 给出镜时「字往前冲、虚掉」用 */
/** sh = 墙上那层影(drop-shadow 的参数):默认往右下落( 的光);光从右边来的场景传往左下的,比如 "-22px 30px 26px rgba(0,0,0,.38)" */
export const Cast: React.FC<{ s?: number; blur?: number; sh?: string; children: React.ReactNode }> = ({ s = 1, blur = 0, sh = "20px 32px 24px rgba(0,0,0,.4)", children }) => (
  <AbsoluteFill style={{ transform: s !== 1 ? `scale(${s})` : undefined, transformOrigin: "960px 500px", filter: `drop-shadow(${sh})${blur > 0.05 ? ` blur(${blur}px)` : ""}` }}>{children}</AbsoluteFill>
);
