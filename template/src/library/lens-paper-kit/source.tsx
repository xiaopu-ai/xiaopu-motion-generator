// lens-paper-kit · 原文镜头的两件配套
// Zh 中译黑条:外文原文页上压一条深色纸条,写这一句的中文意思;从左往右「写」出来
//   CodeWall 代码墙:真实代码逐行原样上屏(行号 + 关键字提亮 + 注释压暗),可滚动;一道金色扫描线往下走,
//            扫过的定义行右边亮一个金勾;可以单独标红一行(✕)、或者只留一行亮、其余压暗
// 字体:Zh 用 Noto Serif SC(paper-desk-kit 装);CodeWall 用 JetBrains Mono(public/library/fonts/JetBrainsMono,editorial-typekit 的 typekitFontsReady 会装)
import React from "react";
import { AbsoluteFill } from "remotion";

const SERIF = '"Noto Serif SC", serif';
type ZhPart = string | { t: string; gold?: boolean; red?: boolean };
/** 中译黑条:lines = 每行若干段(字符串 = 米白;{ t, gold } 金色、{ t, red } 深红);p 0–1 = 从左往右露出多少;rot 跟原文页一样微斜 */
export const Zh: React.FC<{ x: number; y: number; lines: ZhPart[][]; fs?: number; p?: number; rot?: number }> = ({ x, y, lines, fs = 78, p = 1, rot = -1.2 }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `rotate(${rot}deg)`, transformOrigin: "0 0", clipPath: `inset(-40px ${(1 - p) * 100}% -40px -40px)` }}>
    <div style={{ padding: `${fs * 0.18}px ${fs * 0.42}px ${fs * 0.26}px`, background: "linear-gradient(180deg, #262524 0%, #141413 100%)", boxShadow: "12px 22px 36px rgba(16,12,8,.45), inset 0 1.5px 0 rgba(255,255,255,.08)", whiteSpace: "nowrap" }}>
      {lines.map((ln, i) => (
        <div key={i} style={{ fontFamily: SERIF, fontWeight: 900, fontSize: fs, lineHeight: 1.28, color: "#F3EEE2" }}>
          {ln.map((part, k) => (typeof part === "string" ? <span key={k}>{part}</span> : <span key={k} style={{ color: part.gold ? "#E8B93A" : part.red ? "#C8303A" : "#F3EEE2" }}>{part.t}</span>))}
        </div>
      ))}
    </div>
  </div>
);

/** Lean 的关键字(换别的语言就传自己的 keywords) */
export const LEAN_KEYWORDS = /\b(def|theorem|lemma|by|have|exact|fun|import|intro|simp|rw|show|let|where|structure|instance|noncomputable|open|namespace|end|calc|obtain|refine|apply)\b/g;
/** 哪些行算「一条定义 / 定理」(扫描线扫过时右边亮金勾) */
export const LEAN_DECL = /^\s*(theorem|lemma|def)\b/;
const CodeLine: React.FC<{ s: string; fs: number; kw: RegExp }> = ({ s, fs, kw }) => {
  if (/^\s*(--|\/-|-\/|\/\/|#)/.test(s)) return <span style={{ color: "#7C756A", fontStyle: "italic", fontSize: fs }}>{s}</span>;
  const re = new RegExp(kw.source, kw.flags.includes("g") ? kw.flags : kw.flags + "g");
  const out: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    out.push(
      <span key={m.index} style={{ color: "#EADFC4", fontWeight: 700 }}>
        {m[0]}
      </span>,
    );
    last = m.index + m[0].length;
    if (m[0].length === 0) re.lastIndex++;
  }
  out.push(s.slice(last));
  return <span style={{ fontSize: fs }}>{out}</span>;
};
/** 代码墙:lines = 原文逐行(别改写);top = 滚到第几行(可带小数,滚动用);scan = 扫描线的 y(px,null = 没有);
 *  red = 标红的那一行(下标);focus = 只留这一行亮、其余压暗;gutter = 行号栏宽;checkX = 勾 / 叉的 x */
export const CodeWall: React.FC<{
  lines: string[];
  top: number;
  fs?: number;
  gutter?: number;
  scan?: number | null;
  checks?: boolean;
  red?: number | null;
  focus?: number | null;
  blur?: number;
  o?: number;
  rows?: number;
  width?: number;
  checkX?: number;
  keywords?: RegExp;
  decl?: RegExp;
}> = ({ lines, top, fs = 25, gutter = 140, scan = null, checks = true, red = null, focus = null, blur = 0, o = 1, rows = 30, width = 1920, checkX, keywords = LEAN_KEYWORDS, decl = LEAN_DECL }) => {
  const lh = fs * 1.48;
  const first = Math.floor(top);
  const frac = top - first;
  const cx = checkX ?? width - 200;
  const items = Array.from({ length: rows + 2 }, (_, i) => first + i).filter((i) => i >= 0 && i < lines.length);
  return (
    <AbsoluteFill style={{ filter: blur ? `blur(${blur}px)` : undefined, opacity: o }}>
      <div style={{ position: "absolute", left: 0, top: -frac * lh + 40, width }}>
        {items.map((i, k) => {
          const y = k * lh;
          const passed = scan !== null && y + 40 - frac * lh < scan;
          const isDecl = decl.test(lines[i]);
          const isFocus = focus === i;
          const isRed = red === i;
          return (
            <div key={i} style={{ position: "absolute", left: 0, top: y, height: lh, width, display: "flex", alignItems: "center", fontFamily: '"JetBrains Mono", monospace', whiteSpace: "pre", color: isFocus || isRed ? "#F7F2E6" : "#B9B2A4", opacity: focus !== null && !isFocus ? 0.35 : 1, background: isRed ? "linear-gradient(90deg, rgba(149,0,22,.55), rgba(149,0,22,.18) 70%, rgba(149,0,22,0))" : isFocus ? "rgba(242,194,48,.10)" : undefined }}>
              <span style={{ display: "inline-block", width: gutter - 30, textAlign: "right", paddingRight: 30, color: "#5E584F", fontSize: fs * 0.8 }}>{i + 1}</span>
              <CodeLine s={lines[i]} fs={fs} kw={keywords} />
              {checks && passed && isDecl && !isRed ? <span style={{ position: "absolute", left: cx, fontFamily: '"Noto Sans SC", sans-serif', fontSize: fs * 1.5, fontWeight: 900, color: "#F2C230", textShadow: "0 0 14px rgba(242,194,48,.65)" }}>✓</span> : null}
              {isRed ? <span style={{ position: "absolute", left: cx - 4, fontFamily: '"Noto Sans SC", sans-serif', fontSize: fs * 1.6, fontWeight: 900, color: "#C8303A" }}>✕</span> : null}
            </div>
          );
        })}
      </div>
      {scan !== null ? <div style={{ position: "absolute", left: 0, top: scan - 2, width, height: 4, background: "linear-gradient(90deg, rgba(242,194,48,0) 0%, rgba(242,194,48,.85) 20%, rgba(242,194,48,.85) 80%, rgba(242,194,48,0) 100%)", boxShadow: "0 0 18px rgba(242,194,48,.55)" }} /> : null}
    </AbsoluteFill>
  );
};
