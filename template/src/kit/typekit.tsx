/** 通用文字排版。使用前在工程入口显式调用 fonts.ts 的 loadFonts()。 */
import React from "react";
import { GRAIN, WORN } from "./titlefx";
import { FONT_FAMILIES } from "./fonts";

export const COL = {
  paper: "#E4E2DE",
  ink: "#191819",
  warm: "#8F8A83",
  brown: "#341E07",
  red1: "#5A0002",
  red2: "#950016",
  red3: "#DC0009",
  cream: "#F1E9D8",
  khaki: "#B9B484",
  gold: "linear-gradient(180deg,#EBD7AC 0%,#E2CA9E 40%,#B8935A 100%)",
  orange: "#EB7E25",
  enRed: "#924624",
  enInk: "#6B5A49",
  bar: "#212121",
};
export const FONT = {
  song: `"${FONT_FAMILIES.serif}", serif`,
  latin: `"${FONT_FAMILIES.display}", "${FONT_FAMILIES.serif}", serif`,
  didone: `"${FONT_FAMILIES.display}", "${FONT_FAMILIES.serif}", serif`,
  en: `"${FONT_FAMILIES.display}", serif`,
  num: `"${FONT_FAMILIES.display}", serif`,
  sans: `"${FONT_FAMILIES.sans}", sans-serif`,
  mono: `"${FONT_FAMILIES.mono}", "${FONT_FAMILIES.sans}", monospace`,
} as const;

export type Shadow = "paper" | "dark" | "soft" | "none" | { dx: number; dy: number; b: number; a: number };

export const shadowOf = (sh: Shadow, s: number): string | undefined => {
  if (sh === "none") return undefined;
  const v = sh === "paper" ? { dx: -0.03, dy: 0.05, b: 0.05, a: 0.34 } : sh === "dark" ? { dx: -0.04, dy: 0.07, b: 0.09, a: 0.72 } : sh === "soft" ? { dx: -0.015, dy: 0.03, b: 0.03, a: 0.3 } : sh;
  const k = typeof sh === "object" ? 1 : s;
  return `drop-shadow(${(v.dx * k).toFixed(1)}px ${(v.dy * k).toFixed(1)}px ${(v.b * k).toFixed(1)}px rgba(0,0,0,${v.a}))`;
};
const isGrad = (c: string) => c.startsWith("linear-gradient") || c.startsWith("radial-gradient");
export const SOLID_CHECK = false;
const fill = (c: string): React.CSSProperties => (isGrad(c) ? (SOLID_CHECK ? { color: "#E2CA9E" } : { backgroundImage: c, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }) : { color: c });

export type TP = {
  text: string;
  x: number;
  y: number;
  size: number;
  font?: string;
  weight?: number;
  italic?: boolean;
  skew?: number;
  sx?: number;
  stretch?: number;
  ls?: number;
  color?: string;
  shadow?: Shadow;
  persp?: [number, number, number];
  rot?: number;
  blur?: number;
  o?: number;
  align?: "l" | "c" | "r";
  lh?: number;
  print?: number;
  grain?: number;
};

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

export const EnBack: React.FC<{ text: string; x: number; y: number; size: number; color?: string; spacing?: number; o?: number; rot?: number; weight?: number; align?: "l" | "c" | "r" }> = ({ text, x, y, size, color = COL.enRed, spacing = 0.02, o = 0.92, rot = 0, weight = 600, align = "l" }) => (
  <T text={text} x={x} y={y} size={size} font={FONT.en} italic weight={weight} ls={spacing} color={color} shadow="none" o={o} rot={rot} align={align} />
);
