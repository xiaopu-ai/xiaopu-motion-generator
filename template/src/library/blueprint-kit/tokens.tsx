import React from "react";
import { useCurrentFrame } from "remotion";
import { BP_FONT, INK, alpha, bpText, outCubic, outQuad, useBP } from "./theme";
import { type Rect, lerp, ramp, rnd } from "./math";
import { printIn } from "./ink";

// =====================================================================
// blueprint-kit · 词元 / 候选 / 吐字 / 草稿纸(原 world.tsx + A-common + B-common + F-common)
// 「大模型怎么说话」那一套图:一句话切成词元方块 → 进油墨块 → 候选字 + 概率条 → 胜出的字落进答案行。
// =====================================================================

// ─── 词元方块 ────────────────────────────────────────────────────────────
export const TOKEN_H = 70;
/** 方块宽(scale 1 = 70 高、36 号字;0.75 ≈ 原 F 章 MiniToken) */
export const tokenW = (t: string, scale = 1) => (34 + [...t].length * 40) * scale;
/** 一块词元:墨黑和强调色交替(i 奇数 = 强调色);id = 下面的 mono 小编号(词表序号) */
export const TokenTile: React.FC<{ x: number; y: number; text: string; i: number; id?: string; scale?: number; accent?: boolean; style?: React.CSSProperties }> = ({ x, y, text, i, id, scale = 1, accent, style }) => {
  const c = useBP();
  const blue = accent ?? i % 2 === 1;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: tokenW(text, scale), mixBlendMode: "multiply", ...style }}>
      <div style={{ position: "relative", height: TOKEN_H * scale }}>
        <div style={{ position: "absolute", inset: 0, background: blue ? c.accent : c.ink, borderRadius: 4, filter: INK.solid }} />
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontFamily: BP_FONT.ui, fontWeight: 500, fontSize: 36 * scale, color: c.paper }}>{text}</div>
      </div>
      {id ? <div style={{ marginTop: 8 * scale, textAlign: "center", fontFamily: BP_FONT.mono, fontWeight: 500, fontSize: 17 * scale, color: alpha(c.ink, 0.5) }}>{id}</div> : null}
    </div>
  );
};

/** 一排词元:从 x 开始依次排开(gap 14),返回元素和这排的右端 */
export const tokenRow = (x: number, y: number, tokens: { t: string; id?: string }[], o: { gap?: number; scale?: number } = {}) => {
  const gap = o.gap ?? 14;
  let cx = x;
  const els = tokens.map((tk, i) => {
    const el = <TokenTile key={i} x={cx} y={y} text={tk.t} id={tk.id} i={i} scale={o.scale} />;
    cx += tokenW(tk.t, o.scale) + gap;
    return el;
  });
  return { els, end: cx - gap };
};

/**
 * 一块:纸条碎片 / 印出来的字 ⇄ 词元方块(m 0 = 原样,1 = 方块)——「切词元」的变形。
 * t = 位置进度(只用来把字从原位挪到方块正中);blue = 强调色块(否则墨黑块)
 */
export const CrackPiece: React.FC<{
  r: Rect;
  text: string;
  m: number;
  t?: number;
  blue: boolean;
  src?: "slip" | "ink";
  /** t = 0 时字离块左边的距离(不传 = 居中) */
  textX0?: number;
  /** 字宽(居中用) */
  textW: number;
  size?: number;
  size1?: number;
  font?: string;
  weight?: number;
  style?: React.CSSProperties;
}> = ({ r, text, m, t = 1, blue, src = "slip", textX0, textW, size = 36, size1, font = BP_FONT.ui, weight = 500, style }) => {
  const c = useBP();
  const fs = lerp(size, size1 ?? size, t);
  const tw = textW * (fs / size);
  const centered = (r.w - tw) / 2;
  const tx = textX0 == null ? centered : lerp(textX0, centered, t);
  const txt = (color: string, op: number) =>
    op > 0.001 ? <div style={{ position: "absolute", left: tx, top: 0, height: r.h, display: "flex", alignItems: "center", fontFamily: font, fontWeight: weight, fontSize: fs, color, whiteSpace: "nowrap", opacity: op }}>{text}</div> : null;
  return (
    <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, ...style }}>
      {src === "slip" && m < 0.999 ? <div style={{ position: "absolute", inset: 0, background: c.slip, boxShadow: `-6px 11px 10px rgba(0,0,0,${(0.22 * (1 - m)).toFixed(3)})`, opacity: 1 - m * 0.6 }} /> : null}
      {m > 0.001 ? <div style={{ position: "absolute", inset: 0, background: blue ? c.accent : c.ink, borderRadius: 4, filter: INK.solid, opacity: m, mixBlendMode: "multiply" }} /> : null}
      {txt(c.ink, 1 - m)}
      {txt(c.paper, m)}
    </div>
  );
};

// ─── 候选字 + 概率条 ──────────────────────────────────────────────────────
export const CAND_ROW_H = 58;
/** 候选条长出来的帧数(最后一行) */
export const candidatesDuration = (n: number) => (n - 1) * 2 + 8;
/**
 * 油墨块出口上方 3–4 个候选字,下面一根根墨条(长短 = 概率),胜出的那条用强调色。
 * at = 墨条开始长(每行错 2 帧,8 帧长满);winner null = 没有明显最高的(全灰,幻觉);
 * hideWinnerCharAt = 胜出的字飞走(FlyChar)以后这一行的字隐藏;fadeAt = 整组 4 帧淡出(一般和字飞走同一帧)
 */
export const Candidates: React.FC<{
  x: number;
  y: number;
  items: { ch: string; p: number }[];
  at?: number;
  barLen?: number;
  winner?: number | null;
  hideWinnerCharAt?: number;
  fadeAt?: number;
  opacity?: number;
}> = ({ x, y, items, at = -999, barLen = 300, winner = 0, hideWinnerCharAt, fadeAt, opacity = 1 }) => {
  const f = useCurrentFrame();
  const c = useBP();
  if (f < at || opacity <= 0.001) return null;
  const fade = fadeAt == null ? 1 : 1 - ramp(f, fadeAt, fadeAt + 4);
  return (
    <div style={{ position: "absolute", left: x, top: y, mixBlendMode: "multiply", opacity }}>
      {items.map((it, i) => {
        const g = ramp(f, at + i * 2, at + i * 2 + 8, outCubic);
        const win = winner === i;
        const col = win ? c.ink : alpha(c.ink, 0.42);
        const charOp = win && hideWinnerCharAt != null && f >= hideWinnerCharAt ? 0 : 1;
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 18, height: CAND_ROW_H, opacity: fade }}>
            <span style={{ width: 46, fontFamily: BP_FONT.ui, fontWeight: 500, fontSize: 40, color: col, textAlign: "center", opacity: charOp }}>{it.ch}</span>
            <span style={{ width: barLen * it.p * g, height: 14, background: win ? c.accent : col, filter: INK.edge }} />
            <span style={{ fontFamily: BP_FONT.mono, fontWeight: 600, fontSize: 20, color: col, opacity: g }}>{Math.round(it.p * 100)}%</span>
          </div>
        );
      })}
    </div>
  );
};

/** 宽一点的候选词条(「《大模型」「我不知道」这种词):grayAt = 被否定置灰(3 帧变灰下沉);pulse 0–1 = 非胜出行被点亮一下 */
export type CandRow = { text: string; p: number; grayAt?: number; pulse?: number };
export const CandRows: React.FC<{ x: number; y: number; rows: CandRow[]; barLen?: number; textW?: number; size?: number; rowH?: number; grow?: number[]; hideRow?: number[]; opacity?: number }> = ({ x, y, rows, barLen = 560, textW = 200, size = 40, rowH = 64, grow, hideRow, opacity = 1 }) => {
  const f = useCurrentFrame();
  const c = useBP();
  const best = rows.reduce((b, r, i) => (r.p > rows[b].p ? i : b), 0);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity }}>
      {rows.map((r, i) => {
        const g = grow ? grow[i] : 1;
        const hide = hideRow ? hideRow[i] : 0;
        if (g <= 0 || hide >= 1) return <div key={i} style={{ height: rowH }} />;
        const win = i === best;
        const gray = r.grayAt != null ? ramp(f, r.grayAt, r.grayAt + 3, outQuad) : 0;
        const a = win ? 1 : 0.46 + 0.44 * (r.pulse ?? 0);
        const col = gray > 0 ? `rgba(140,135,128,${lerp(a, 0.75, gray).toFixed(3)})` : alpha(c.ink, a);
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 18, height: rowH, opacity: (1 - hide) * (1 - 0.4 * gray), transform: gray > 0 ? `translateY(${(5 * gray).toFixed(2)}px)` : undefined, mixBlendMode: "multiply" }}>
            <span style={{ width: textW, flex: "none", ...bpText(size, 500, col) }}>{r.text}</span>
            <span style={{ width: Math.max(0, barLen * r.p * g), height: 15, flex: "none", background: win && gray === 0 ? c.accent : col, filter: INK.edge }} />
            <span style={{ fontFamily: BP_FONT.mono, fontWeight: 600, fontSize: 21, color: col, opacity: Math.min(1, g * 1.5) }}>{Math.round(r.p * 100)}%</span>
          </div>
        );
      })}
    </div>
  );
};

// ─── 答案行 ──────────────────────────────────────────────────────────────
/** 静态答案行:已经吐出的字 + 下一个空位(强调色虚线框) */
export const AnswerLine: React.FC<{ x: number; y: number; text: string; slot?: boolean; size?: number; color?: string }> = ({ x, y, text, slot = true, size = 46, color }) => {
  const c = useBP();
  return (
    <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", gap: 6, mixBlendMode: "multiply" }}>
      <span style={{ fontFamily: BP_FONT.ui, fontWeight: 500, fontSize: size, color: color ?? c.ink, whiteSpace: "nowrap", letterSpacing: 2 }}>{text}</span>
      {slot ? <span style={{ width: size * 1.05, height: size * 1.2, border: `2.5px dashed ${c.accent}`, borderRadius: 4, opacity: 0.9 }} /> : null}
    </div>
  );
};

/** 逐字答案行的字距(每个字一个等宽格,落定位置可算) */
export const ANSWER_ADV = 46;
/** 第 n 个空位的左边 */
export const slotLeft = (x: number, n: number, adv = ANSWER_ADV) => x + n * adv + 6;
/** 逐字答案行:ats[i] = 第 i 个字出现的帧(pop = 油墨印,否则直接出现、由 FlyChar 接上);slot = 下一个空位显示的区间 */
export const AnswerChars: React.FC<{ x: number; mid: number; chars: string[]; ats: { at: number; pop: boolean }[]; slot?: { from: number; to: number }; size?: number; adv?: number; color?: string }> = ({ x, mid, chars, ats, slot, size = 44, adv = ANSWER_ADV, color }) => {
  const f = useCurrentFrame();
  const c = useBP();
  const n = ats.filter((a) => f >= a.at).length;
  const slotOn = slot && f >= slot.from && f < slot.to;
  return (
    <>
      {chars.map((ch, i) => {
        const a = ats[i];
        if (!a || f < a.at) return null;
        const p = a.pop ? printIn(f, a.at, 5).style : {};
        return (
          <div key={i} style={{ position: "absolute", left: x + i * adv, top: mid - 30, width: adv, height: 60, display: "grid", placeItems: "center", fontFamily: BP_FONT.ui, fontWeight: 500, fontSize: size, color: color ?? c.ink, mixBlendMode: "multiply", ...p }}>
            {ch}
          </div>
        );
      })}
      {slotOn ? <div style={{ position: "absolute", left: slotLeft(x, n, adv), top: mid - 26, width: adv, height: 53, boxSizing: "border-box", border: `2.5px dashed ${c.accent}`, borderRadius: 4, opacity: 0.9 }} /> : null}
    </>
  );
};

/** 胜出的字从候选行落进空位(默认 6 帧,略带弧线) */
export const FlyChar: React.FC<{ ch: string; from: [number, number]; to: [number, number]; at: number; dur?: number; size?: [number, number] }> = ({ ch, from, to, at, dur = 6, size = [40, 44] }) => {
  const f = useCurrentFrame();
  const c = useBP();
  if (f < at || f >= at + dur) return null;
  const p = ramp(f, at, at + dur, outCubic);
  const x = lerp(from[0], to[0], p);
  const y = lerp(from[1], to[1], p) - Math.sin(p * Math.PI) * 10;
  return <div style={{ position: "absolute", left: x - 30, top: y - 30, width: 60, height: 60, display: "grid", placeItems: "center", fontFamily: BP_FONT.ui, fontWeight: 500, fontSize: lerp(size[0], size[1], p), color: c.ink, mixBlendMode: "multiply" }}>{ch}</div>;
};

/** 计数器:「词元」+ 飞快跳的位数(不写具体用量,只表示「很多、一直在涨」) */
export const TokenCounter: React.FC<{ x: number; y: number; at: number; label?: string; opacity?: number }> = ({ x, y, at, label = "词元", opacity = 1 }) => {
  const f = useCurrentFrame();
  const c = useBP();
  if (f < at || opacity <= 0.001) return null;
  const p = printIn(f, at);
  const k = f - at;
  const n = Math.floor(1284 * Math.pow(10, (Math.min(k, 80) / 80) * 3.7) + k * 731 + rnd(k) * 97);
  return (
    <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "baseline", gap: 18, mixBlendMode: "multiply", transformOrigin: "0 50%", ...p.style, opacity: (p.style.opacity as number) * opacity }}>
      <span style={{ display: "inline-block", fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: 38, color: c.ink, transform: "scaleX(.86)", transformOrigin: "0 50%", whiteSpace: "nowrap", filter: INK.edge }}>{label}</span>
      <span style={{ fontFamily: BP_FONT.mono, fontWeight: 700, fontSize: 44, color: c.ink, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", letterSpacing: -1 }}>{n.toLocaleString("en-US")}</span>
    </div>
  );
};

// ─── 横线草稿纸(思维链 CoT):高度可以往下拉长;lines 按 at 逐行写出 ───────────────────
export const DRAFT_LINE_H = 65;
export type DraftLine = { text: string; mono?: boolean; at: number };
/** 一行写完的帧数(按字数) */
export const draftLineDuration = (text: string) => Math.max(6, [...text].length * 0.9);
export const RuledPaper: React.FC<{ x: number; y: number; w: number; h: number; rotate?: number; lines: DraftLine[]; style?: React.CSSProperties }> = ({ x, y, w, h, rotate = 0, lines, style }) => {
  const f = useCurrentFrame();
  const c = useBP();
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `rotate(${rotate}deg)`, filter: "drop-shadow(-8px 14px 12px rgba(0,0,0,.22))", ...style }}>
      <div style={{ position: "absolute", inset: 0, background: `repeating-linear-gradient(180deg, transparent 0 ${DRAFT_LINE_H - 2}px, ${alpha(c.accent, 0.18)} ${DRAFT_LINE_H - 2}px ${DRAFT_LINE_H}px), ${c.slip}` }} />
      <div style={{ position: "absolute", left: 64, top: 0, bottom: 0, width: 2, background: alpha(c.ink, 0.12) }} />
      <div style={{ position: "absolute", left: 92, top: 12, right: 20, bottom: 0, overflow: "hidden" }}>
        {lines.map((l, i) => {
          const p = ramp(f, l.at, l.at + draftLineDuration(l.text), outCubic);
          if (p <= 0) return <div key={i} style={{ height: DRAFT_LINE_H }} />;
          return (
            <div key={i} style={{ height: DRAFT_LINE_H, lineHeight: `${DRAFT_LINE_H}px`, ...bpText(32, l.mono ? 600 : 500, c.draft), fontFamily: l.mono ? BP_FONT.mono : BP_FONT.ui, clipPath: `inset(-10px ${((1 - p) * 100).toFixed(2)}% -10px -4px)` }}>
              {l.text}
            </div>
          );
        })}
      </div>
    </div>
  );
};
