// editorial-typekit · 字和标签组件
// 字效组件 v3。
// → 照参考片字效图谱( + )重做:
//   A 亮纸底墨字(瘦高粗宋 / 宽扁粗宋,近黑 / 暖灰 / 深棕,长软投影)  B 三档红,不发光  C 暗底暖色平字(米白 / 哑光卡其金 / 金 / 橙色斜体数字)
//   + 中文下面压一行红褐斜体英文  F 字和东西的关系:标签、荧光笔、黑条反白、直角引号、选区框、纸签 + 胶带、来源条、星号批注、数字 + 单位
// 发光(TitleFX)全片只留两处:露脸头侧的 和 S12b 的 2.1×。每镜挑一种关系,不重样。
import React from "react";
import { GRAIN, WORN } from "./titlefx";
import { typekitFontsReady } from "./fonts";

// 只写 import "./fonts" 会被打包当成无副作用删掉:显式调用一次
typekitFontsReady();

// ── 颜色(参考片原片取色)
export const COL = {
  paper: "#E4E2DE",
  ink: "#191819", // 近黑
  warm: "#8F8A83", // 暖灰:纸底上的背景巨字(比纸深两档)
  brown: "#341E07", // 深棕:数字、批注
  red1: "#5A0002", // 暗红:选区框里
  red2: "#950016", // 深红:强调、反转
  red3: "#DC0009", // 亮红:纸条上的头两个字
  cream: "#F1E9D8", // 暗底暖米白
  khaki: "#B9B484", // 哑光卡其金(不发光)
  gold: "linear-gradient(180deg,#EBD7AC 0%,#E2CA9E 40%,#B8935A 100%)", // 暗底金(什么都免费)
  orange: "#EB7E25", // 橙色斜体数字
  enRed: "#924624", // 中文下面的红褐斜体英文
  enInk: "#6B5A49", // 纸底上的斜体英文
  bar: "#212121",
};
// ── 字体
export const FONT = {
  song: '"Noto Serif SC", serif', // 思源宋体 900:瘦高巨字(sx .32–.5)、宽扁标题(sx 1.1–1.25)
  latin: '"Noto Serif", "Noto Serif SC", serif', // 正体拉丁衬线,配 stretch 压窄
  didone: '"Playfair Display", "Noto Serif SC", serif', // 斜体高反差(只有斜体)
  en: '"EB Garamond", "Noto Serif", serif', // 斜体英文衬底
  num: '"Bebas Neue", sans-serif',
  sans: '"Noto Sans SC", sans-serif',
  mono: '"JetBrains Mono", monospace',
};

type Shadow = "paper" | "dark" | "soft" | "none" | { dx: number; dy: number; b: number; a: number };
/** 投影:光从右上来( 关键级实测 (−10, +16) σ15 α.48);按字号缩放 */
const shadowOf = (sh: Shadow, s: number): string | undefined => {
  if (sh === "none") return undefined;
  const v = sh === "paper" ? { dx: -0.03, dy: 0.05, b: 0.05, a: 0.34 } : sh === "dark" ? { dx: -0.04, dy: 0.07, b: 0.09, a: 0.72 } : sh === "soft" ? { dx: -0.015, dy: 0.03, b: 0.03, a: 0.3 } : sh;
  const k = typeof sh === "object" ? 1 : s;
  return `drop-shadow(${(v.dx * k).toFixed(1)}px ${(v.dy * k).toFixed(1)}px ${(v.b * k).toFixed(1)}px rgba(0,0,0,${v.a}))`;
};
const isGrad = (c: string) => c.startsWith("linear-gradient") || c.startsWith("radial-gradient");
// 自查开关:true = 渐变字一律画成实色。和正常渲染逐像素比,渐变字哪里被盒子切掉了一比就出来
export const SOLID_CHECK = false;
const fill = (c: string): React.CSSProperties => (isGrad(c) ? (SOLID_CHECK ? { color: "#E2CA9E" } : { backgroundImage: c, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }) : { color: c });
/** 竖直渐变的停点改成按「行盒」量的 px:四周垫多大的内边距,颜色落在字上的位置都和不垫时一样(只认 180deg + #色 百分比的写法,别的原样返回) */
const gradIn = (c: string, top: number, h: number) => {
  const m = c.match(/^linear-gradient\(180deg,(.*)\)$/);
  if (!m) return c;
  const stops = m[1].split(",").map((s) => s.trim().match(/^(#[0-9A-Fa-f]{3,8})\s+([\d.]+)%$/));
  if (stops.some((s) => !s)) return c;
  return `linear-gradient(180deg,${stops.map((s) => `${s![1]} ${(top + (parseFloat(s![2]) / 100) * h).toFixed(1)}px`).join(",")})`;
};

export type TP = {
  text: string;
  x: number;
  y: number;
  size: number;
  font?: string;
  weight?: number;
  italic?: boolean;
  skew?: number; // 中文没有斜体字形:用 skewX 做「白色斜体压窄粗宋」
  sx?: number; // 横向压缩
  stretch?: number; // 拉丁字宽轴(62.5–100)
  ls?: number; // 字距(em)
  color?: string; // 实色或渐变
  shadow?: Shadow;
  persp?: [number, number, number]; // rx ry rz(度)
  rot?: number;
  blur?: number;
  o?: number;
  align?: "l" | "c" | "r";
  lh?: number;
  print?: number; // 印刷磨损 0–1(纸底墨字用)
  grain?: number; // 字面颗粒 0–1
};
/** 设计过的一个词 / 一行 */
export const T: React.FC<TP> = ({ text, x, y, size, font = FONT.song, weight = 900, italic, skew = 0, sx = 1, stretch, ls = 0, color = COL.ink, shadow = "paper", persp, rot = 0, blur = 0, o = 1, align = "l", lh = 1.08, print = 0, grain = 0 }) => {
  const pad = { padding: `${size * 0.16}px ${size * 0.3}px`, margin: `${-size * 0.16}px ${-size * 0.3}px` };
  const base: React.CSSProperties = { fontFamily: font, fontWeight: weight, fontStyle: italic ? "italic" : "normal", fontStretch: stretch ? `${stretch}%` : undefined, fontSize: size, lineHeight: lh, letterSpacing: `${ls}em`, whiteSpace: "pre", ...pad };
  const anchor = align === "c" ? " translateX(-50%)" : align === "r" ? " translateX(-100%)" : "";
  const sh = shadowOf(shadow, size);
  const filters = [sh, blur ? `blur(${blur}px)` : undefined].filter(Boolean).join(" ");
  return (
    <div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `${persp ? `perspective(2000px) rotateX(${persp[0]}deg) rotateY(${persp[1]}deg) rotateZ(${persp[2]}deg) ` : ""}rotate(${rot}deg) scaleX(${sx})${skew ? ` skewX(${skew}deg)` : ""}${anchor}`, opacity: o, filter: filters || undefined }}>
      <div style={{ position: "relative", display: "inline-block" }}>
        <div style={{ ...base, ...fill(color) }}>{text}</div>
        {print > 0 ? <div style={{ ...base, position: "absolute", left: 0, top: 0, backgroundImage: WORN, backgroundSize: "400px 400px", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", mixBlendMode: "screen", opacity: print }}>{text}</div> : null}
        {grain > 0 ? <div style={{ ...base, position: "absolute", left: 0, top: 0, backgroundImage: GRAIN, backgroundSize: "300px 300px", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", mixBlendMode: "overlay", opacity: grain }}>{text}</div> : null}
      </div>
    </div>
  );
};

/** 中文下面压的一行斜体英文(参考片「美国传记作家 / American biographer」):比中文低半行、先渲染(被中文压住);可拉开字距 */
export const EnBack: React.FC<{ text: string; x: number; y: number; size: number; color?: string; spacing?: number; o?: number; rot?: number; weight?: number; align?: "l" | "c" | "r" }> = ({ text, x, y, size, color = COL.enRed, spacing = 0.02, o = 0.92, rot = 0, weight = 600, align = "l" }) => (
  <T text={text} x={x} y={y} size={size} font={FONT.en} italic weight={weight} ls={spacing} color={color} shadow="none" o={o} rot={rot} align={align} />
);

/** 标签:深灰圆角条 + 左上一颗黄色小菱形 + 白 / 金两色字 + 条内底部一行极小英文(参考片「写完周报」「自动做饭」) */
// rim = 外沿一圈细亮边(压在深色实拍上时用,比如人物的深色衣服上;不传 = 原样)
export const Pill: React.FC<{ x: number; y: number; a: string; b?: string; en?: string; size?: number; rot?: number; blur?: number; o?: number; sx?: number; persp?: [number, number, number]; rim?: string }> = ({ x, y, a, b, en, size = 80, rot = 0, blur = 0, o = 1, sx = 0.74, persp, rim }) => (
  <div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `${persp ? `perspective(2000px) rotateX(${persp[0]}deg) rotateY(${persp[1]}deg) rotateZ(${persp[2]}deg) ` : ""}rotate(${rot}deg)`, opacity: o, filter: blur ? `blur(${blur}px)` : undefined }}>
    <div style={{ position: "relative", display: "inline-block", transform: `scaleX(${sx})`, transformOrigin: "0 0" }}>
      <div style={{ display: "inline-block", padding: `${size * 0.16}px ${size * 0.44}px ${en ? size * 0.42 : size * 0.2}px`, background: "linear-gradient(180deg,#2E2D2C 0%,#1C1B1A 100%)", borderRadius: size * 0.2, boxShadow: `${-size * 0.06}px ${size * 0.16}px ${size * 0.26}px rgba(0,0,0,.42), inset 0 1.5px 0 rgba(255,255,255,.10), inset 0 0 0 1.5px rgba(255,255,255,.05)${rim ? `, 0 0 0 2px ${rim}` : ""}`, whiteSpace: "nowrap", fontFamily: FONT.song, fontWeight: 900, fontSize: size, lineHeight: 1.05 }}>
        <span style={{ color: "#F4EFE2" }}>{a}</span>
        {b ? <span style={{ color: "#EFC24A" }}>{b}</span> : null}
      </div>
      {en ? <div style={{ position: "absolute", left: 0, right: 0, bottom: size * 0.13, textAlign: "center", fontFamily: FONT.en, fontStyle: "italic", fontWeight: 600, fontSize: size * 0.22, letterSpacing: "0.06em", color: "#A39B88", whiteSpace: "nowrap" }}>{en}</div> : null}
    </div>
    <div style={{ position: "absolute", left: -size * 0.1, top: -size * 0.1, width: size * 0.24, height: size * 0.24, background: "linear-gradient(135deg,#FFD860,#E2A21C)", transform: "rotate(45deg)", boxShadow: "0 0 8px rgba(255,200,60,.55)" }} />
  </div>
);

/** 荧光笔 / 色块垫底:标题后半句垫棕黄 #C39E62,正文一句垫荧光黄;p = 从左扫过的进度 */
export const Marker: React.FC<{ x: number; y: number; w: number; h: number; p?: number; color?: string; rot?: number; o?: number }> = ({ x, y, w, h, p = 1, color = "#C39E62", rot = -0.6, o = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w * Math.max(0, Math.min(1, p)), height: h, background: color, opacity: o, transform: `rotate(${rot}deg) skewX(-6deg)`, transformOrigin: "0 50%", borderRadius: h * 0.08, mixBlendMode: "multiply" }} />
);

/** 黑条反白:一句墨字;黑条从左扫过,条内的字反白,条有投影。p = 0–1 */
export const BarFlip: React.FC<{ x: number; y: number; text: string; size: number; p: number; font?: string; weight?: number; sx?: number; stretch?: number; ink?: string; white?: string; rot?: number; padX?: number }> = ({ x, y, text, size, p, font = FONT.song, weight = 900, sx = 1, stretch, ink = COL.ink, white = "#F7F4EC", rot = -0.8, padX = 0.28 }) => {
  const q = Math.max(0, Math.min(1, p));
  const t: React.CSSProperties = { fontFamily: font, fontWeight: weight, fontStretch: stretch ? `${stretch}%` : undefined, fontSize: size, lineHeight: 1.12, whiteSpace: "pre", padding: `${size * 0.06}px ${size * padX}px ${size * 0.1}px` };
  return (
    <div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `rotate(${rot}deg) scaleX(${sx})` }}>
      <div style={{ position: "relative", display: "inline-block" }}>
        <div style={{ ...t, color: ink, filter: shadowOf("soft", size) }}>{text}</div>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${q * 100}%`, background: `linear-gradient(180deg,#2A2A2A 0%,${COL.bar} 100%)`, boxShadow: `${-size * 0.05}px ${size * 0.12}px ${size * 0.22}px rgba(0,0,0,.4)` }} />
        <div style={{ ...t, position: "absolute", left: 0, top: 0, color: white, clipPath: `inset(-10% ${(1 - q) * 100}% -10% 0)` }}>{text}</div>
      </div>
    </div>
  );
};

/** 直角引号:「」两个细线角,比字高出一截(参考片「超级AI「能聊天」」) */
export const Brackets: React.FC<{ x: number; y: number; w: number; h: number; color?: string; sw?: number; arm?: number; over?: number }> = ({ x, y, w, h, color = "#F6F1E4", sw = 4, arm, over = 0.14 }) => {
  const a = arm ?? h * 0.36;
  const e = h * over;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", filter: "drop-shadow(-2px 4px 6px rgba(0,0,0,.55))" }}>
      <path d={`M ${x + a} ${y - e} L ${x} ${y - e} L ${x} ${y - e + a}`} fill="none" stroke={color} strokeWidth={sw} />
      <path d={`M ${x + w - a} ${y + h + e} L ${x + w} ${y + h + e} L ${x + w} ${y + h + e - a}`} fill="none" stroke={color} strokeWidth={sw} />
    </svg>
  );
};

/** 选区框:虚线框 + 四角小方块手柄(+ 光标);erase = 框内擦白的程度(参考片「即将失业」) */
export const SelBox: React.FC<{ x: number; y: number; w: number; h: number; erase?: number; color?: string; cursor?: [number, number] | null; paper?: string }> = ({ x, y, w, h, erase = 0, color = "#F4F1EA", cursor, paper = "#F2EFE8" }) => {
  const hs = 16;
  return (
    <>
      {erase > 0 ? <div style={{ position: "absolute", left: x, top: y, width: w, height: h, background: paper, opacity: erase, boxShadow: "inset 0 0 40px rgba(120,110,95,.25)" }} /> : null}
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", filter: "drop-shadow(-1px 3px 4px rgba(0,0,0,.5))" }}>
        <rect x={x} y={y} width={w} height={h} fill="none" stroke={color} strokeWidth={3} strokeDasharray="16 10" />
        {[
          [x, y],
          [x + w, y],
          [x, y + h],
          [x + w, y + h],
          [x + w / 2, y],
          [x + w / 2, y + h],
        ].map(([cx, cy], i) => (
          <rect key={i} x={cx - hs / 2} y={cy - hs / 2} width={hs} height={hs} fill="#FFFFFF" stroke="#2A2A2A" strokeWidth={2} />
        ))}
        {cursor ? <path d={`M ${cursor[0]} ${cursor[1]} l 0 46 l 12 -11 l 9 21 l 9 -4 l -9 -20 l 16 -1 Z`} fill="#FFFFFF" stroke="#111" strokeWidth={2.5} strokeLinejoin="round" /> : null}
      </svg>
    </>
  );
};

/** 纸签 + 胶带:暖白纸(有纸纹、四角微卷的阴影),内容自己摆;胶带贴在 tape 指定的位置 */
export const Tag: React.FC<{ x: number; y: number; w: number; h: number; rot?: number; tape?: ("tl" | "tr" | "top" | "bl")[]; tone?: string; children?: React.ReactNode; o?: number }> = ({ x, y, w, h, rot = -2, tape = ["top"], tone = "#F1EDE4", children, o = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `rotate(${rot}deg)`, transformOrigin: "50% 0", opacity: o, filter: "drop-shadow(-8px 18px 18px rgba(0,0,0,.42))" }}>
    <div style={{ position: "absolute", inset: 0, background: `linear-gradient(172deg, ${tone} 0%, #E6E0D3 100%)`, borderRadius: 3, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, backgroundImage: WORN, backgroundSize: "400px 400px", mixBlendMode: "multiply", opacity: 0.32 }} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(115deg, rgba(255,255,255,.35) 0%, rgba(255,255,255,0) 40%, rgba(0,0,0,.06) 100%)" }} />
      {children}
    </div>
    {tape.map((t) => {
      const tw = Math.min(220, w * 0.42);
      const pos: React.CSSProperties = t === "top" ? { left: w / 2 - tw / 2, top: -26, transform: "rotate(-3deg)" } : t === "tl" ? { left: -tw * 0.32, top: -10, transform: "rotate(-38deg)" } : t === "tr" ? { left: w - tw * 0.68, top: -10, transform: "rotate(36deg)" } : { left: -tw * 0.3, top: h - 44, transform: "rotate(34deg)" };
      return <div key={t} style={{ position: "absolute", width: tw, height: 56, ...pos, background: "linear-gradient(180deg, rgba(232,226,208,.78), rgba(214,206,186,.72))", boxShadow: "0 2px 6px rgba(0,0,0,.18)", clipPath: "polygon(2% 8%, 6% 0, 12% 6%, 20% 0, 30% 5%, 42% 0, 55% 6%, 68% 0, 80% 5%, 92% 0, 100% 7%, 98% 92%, 92% 100%, 82% 94%, 70% 100%, 58% 95%, 45% 100%, 32% 94%, 20% 100%, 9% 95%, 0 100%)" }} />;
    })}
  </div>
);

/** 来源条:左上半透明深底 + 左端红竖线 + 米白衬线;下一行一句小英文 */
export const SourceBar: React.FC<{ x: number; y: number; a: string; b?: string; en?: string; size?: number }> = ({ x, y, a, b, en, size = 44 }) => (
  <div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: "scaleX(.88)" }}>
    <div style={{ display: "inline-block", padding: `${size * 0.26}px ${size * 0.62}px ${size * 0.3}px ${size * 0.5}px`, background: "rgba(14,13,12,.74)", borderLeft: `${Math.round(size * 0.16)}px solid #D8201F`, boxShadow: "-4px 12px 26px rgba(0,0,0,.42)", whiteSpace: "nowrap" }}>
      <div style={{ fontFamily: FONT.song, fontWeight: 900, fontSize: size, lineHeight: 1 }}>
        <span style={{ color: "#EDDEB7" }}>{a}</span>
        {b ? <span style={{ color: "#FFF8E4" }}> {b}</span> : null}
      </div>
      {en ? <div style={{ marginTop: size * 0.24, fontFamily: FONT.en, fontStyle: "italic", fontWeight: 500, fontSize: size * 0.48, lineHeight: 1, color: "#C7BCA4" }}>{en}</div> : null}
    </div>
  </div>
);

/** 星号批注:小号粗宋深褐 + 星号,贴在物件旁 */
export const StarNote: React.FC<{ x: number; y: number; text: string; size?: number; color?: string; en?: string; sx?: number; back?: string }> = ({ x, y, text, size = 54, color = "#3A2412", en, sx = 0.8, back }) => (
  <div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `scaleX(${sx})`, whiteSpace: "nowrap", filter: shadowOf("soft", size) }}>
    {/* back = 底下垫一块虚边的纸色(批注写在纸边空白处,不和底下的字打架) */}
    {back ? <div style={{ position: "absolute", left: -size * 0.5, top: -size * 0.35, right: -size * 0.6, bottom: -size * 0.35, background: back, filter: `blur(${size * 0.28}px)`, borderRadius: size * 0.4 }} /> : null}
    <span style={{ position: "relative", fontFamily: FONT.latin, fontWeight: 700, fontSize: size * 0.9, color: COL.red2, verticalAlign: "top", marginRight: size * 0.08 }}>*</span>
    <span style={{ position: "relative", fontFamily: FONT.song, fontWeight: 900, fontSize: size, color }}>{text}</span>
    {en ? <div style={{ position: "relative", fontFamily: FONT.en, fontStyle: "italic", fontWeight: 500, fontSize: size * 0.46, color: COL.enInk, marginLeft: size * 0.56, marginTop: size * 0.06 }}>{en}</div> : null}
  </div>
);

/** 数字 + 单位:压窄数字,单位只有 1/5 贴右下(参考片「11000亿美元」「???t 度电」) */
export const NumU: React.FC<{ x: number; y: number; n: string; u?: string; size: number; color?: string; uColor?: string; font?: string; italic?: boolean; sx?: number; rot?: number; shadow?: Shadow; uScale?: number; weight?: number }> = ({ x, y, n, u, size, color = COL.ink, uColor, font = FONT.num, italic, sx = 1, rot = 0, shadow = "paper", uScale = 0.22, weight = 400 }) => (
  <div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `rotate(${rot}deg) scaleX(${sx})`, whiteSpace: "nowrap", filter: shadowOf(shadow, size), display: "flex", alignItems: "flex-end" }}>
    {/* 渐变色是 background-clip:text,只画在这个 span 的盒子里。行高 0.86 时盒子底边只比基线低一点点,
        斜体旧式数字(Playfair 的 3 4 5 7 9)往下伸 0.14–0.19 em、往左伸 0.09 em,伸出去的会被切平
        → 四周垫 0.3–0.4 em 再用负外边距抵掉,排版不变;渐变停点按行盒重算(gradIn),颜色和不垫时一样 */}
    <span style={{ fontFamily: font, fontStyle: italic ? "italic" : "normal", fontWeight: weight, fontSize: size, lineHeight: 0.86, padding: `${size * 0.3}px ${size * 0.3}px ${size * 0.4}px`, margin: `${-size * 0.3}px ${-size * 0.3}px ${-size * 0.4}px`, ...fill(isGrad(color) ? gradIn(color, size * 0.3, size * 0.86) : color) }}>{n}</span>
    {u ? <span style={{ fontFamily: FONT.song, fontWeight: 900, fontSize: size * uScale, lineHeight: 1, color: uColor ?? (isGrad(color) ? "#CDBB8E" : color), marginLeft: size * 0.03, marginBottom: size * 0.04 }}>{u}</span> : null}
  </div>
);

/** 一道细弧线(数字连到问号 / 连两组字) */
export const ThinArc: React.FC<{ a: [number, number]; b: [number, number]; sag?: number; color?: string; w?: number; dot?: boolean }> = ({ a, b, sag = 120, color = COL.ink, w = 3, dot = true }) => (
  <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
    <path d={`M ${a[0]} ${a[1]} Q ${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + sag} ${b[0]} ${b[1]}`} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" />
    {dot ? <circle cx={a[0]} cy={a[1]} r={w * 2.2} fill={color} /> : null}
  </svg>
);

/** 指引线 + 端点圆点(给 3D / 实拍上的部件) */
export const Leader: React.FC<{ pts: [number, number][]; color?: string; w?: number; dash?: boolean }> = ({ pts, color = COL.ink, w = 2.5, dash }) => (
  <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
    <path d={pts.map((p, i) => `${i ? "L" : "M"} ${p[0]} ${p[1]}`).join(" ")} fill="none" stroke={color} strokeWidth={w} strokeDasharray={dash ? "10 8" : undefined} />
    <circle cx={pts[0][0]} cy={pts[0][1]} r={w * 2.6} fill={color} />
  </svg>
);

/** 一行里几种字(不同字体 / 大小 / 颜色),按基线排;show = false 的先占位不显示(公式一个词一个词出,位置不跳)。
 *  sx 只给纯中文用(中文一字一 em,压窄后宽度好算);拉丁字用 stretch 压窄;mark = 这个词后面垫一块色 */
export type LineItem = { t: string; size: number; font?: string; color?: string; sx?: number; stretch?: number; italic?: boolean; skew?: number; weight?: number; show?: boolean; mark?: string; gap?: number; ls?: number; dy?: number; o?: number };
const LineRow: React.FC<{ items: LineItem[]; justify?: string }> = ({ items, justify = "flex-start" }) => (
  <div style={{ display: "flex", justifyContent: justify, alignItems: "baseline", whiteSpace: "pre" }}>
    {items.map((it, i) => {
      // sx 压窄时要给这段字一个宽度:中文一字 1em,拉丁字母 / 数字约 .55em,空格 .3em(混排时按字估,不再一律按 1em)
      const em = [...it.t].reduce((n, c) => n + (c === " " ? 0.3 : c.charCodeAt(0) < 0x2e80 ? 0.55 : 1), 0);
      const w = it.sx ? em * it.size * it.sx * (1 + (it.ls ?? 0)) : undefined;
      const tf = `${it.sx ? `scaleX(${it.sx})` : ""}${it.skew ? ` skewX(${it.skew}deg)` : ""}`;
      return (
        <span key={i} style={{ position: "relative", display: "inline-block", visibility: it.show === false ? "hidden" : "visible", marginRight: it.gap ?? 0, transform: it.dy ? `translateY(${it.dy}px)` : undefined, opacity: it.o ?? 1 }}>
          {it.mark ? <span style={{ position: "absolute", left: -it.size * 0.1, right: -it.size * 0.1, top: it.size * 0.2, bottom: it.size * 0.04, background: it.mark, transform: "rotate(-0.8deg) skewX(-6deg)", mixBlendMode: "multiply" }} /> : null}
          <span style={{ position: "relative", display: "inline-block", width: w, fontFamily: it.font ?? FONT.song, fontWeight: it.weight ?? 900, fontStyle: it.italic ? "italic" : "normal", fontStretch: it.stretch ? `${it.stretch}%` : undefined, fontSize: it.size, lineHeight: 1.1, letterSpacing: `${it.ls ?? 0}em`, color: it.color ?? COL.ink }}>
            {tf ? <span style={{ display: "inline-block", transform: tf, transformOrigin: "0 100%" }}>{it.t}</span> : it.t}
          </span>
        </span>
      );
    })}
  </div>
);
export const Line: React.FC<{ x: number; y: number; w?: number; align?: "l" | "c" | "r"; items: LineItem[]; shadow?: Shadow; rot?: number; o?: number; persp?: [number, number, number]; blur?: number }> = ({ x, y, w = 1920, align = "l", items, shadow = "paper", rot = 0, o = 1, persp, blur = 0 }) => {
  const big = Math.max(...items.map((i) => i.size));
  const left = align === "c" ? x - w / 2 : align === "r" ? x - w : x;
  const filters = [shadowOf(shadow, big * 0.8), blur ? `blur(${blur}px)` : undefined].filter(Boolean).join(" ");
  return (
    <div style={{ position: "absolute", left, top: y, width: w, transformOrigin: align === "c" ? "50% 50%" : align === "r" ? "100% 50%" : "0 50%", transform: `${persp ? `perspective(2000px) rotateX(${persp[0]}deg) rotateY(${persp[1]}deg) rotateZ(${persp[2]}deg) ` : ""}rotate(${rot}deg)`, opacity: o, filter: filters || undefined }}>
      <LineRow items={items} justify={align === "c" ? "center" : align === "r" ? "flex-end" : "flex-start"} />
    </div>
  );
};

/** 撕下来的纸条(参考片「政府效率部」):暖白纸 + 纸纹,左右两头毛边,压在画面上有投影;条上一行字 */
export const PaperStrip: React.FC<{ x: number; y: number; items: LineItem[]; rot?: number; padX?: number; padY?: number; tone?: string; align?: "l" | "c" }> = ({ x, y, items, rot = -1.2, padX = 0.34, padY = 0.1, tone = "#F2EEE5" }) => {
  const big = Math.max(...items.map((i) => i.size));
  const jag = "polygon(1.2% 0, 100% 0, 98.8% 9%, 100% 18%, 99% 30%, 100% 44%, 98.9% 57%, 100% 70%, 99.1% 84%, 100% 100%, 0 100%, 1% 88%, 0 74%, 1.3% 60%, 0 46%, 0.9% 33%, 0 20%, 1.1% 8%)";
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `rotate(${rot}deg)`, transformOrigin: "0 50%", filter: `drop-shadow(${-big * 0.05}px ${big * 0.14}px ${big * 0.16}px rgba(0,0,0,.42))` }}>
      <div style={{ position: "relative", display: "inline-block", padding: `${big * padY}px ${big * padX}px ${big * (padY + 0.04)}px`, background: `linear-gradient(176deg, ${tone} 0%, #E4DDCF 100%)`, clipPath: jag }}>
        <div style={{ position: "absolute", inset: 0, backgroundImage: WORN, backgroundSize: "400px 400px", mixBlendMode: "multiply", opacity: 0.3 }} />
        <div style={{ position: "relative" }}>
          <LineRow items={items} />
        </div>
      </div>
    </div>
  );
};
