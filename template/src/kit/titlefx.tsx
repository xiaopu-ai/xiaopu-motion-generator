/** 多层标题：投影、宽/窄辉光、渐变、内沿受光、确定性材质与扫光。 */
import React, {useId} from "react";
import {FONT_FAMILIES} from "./fonts";

export type FxPreset = "gold" | "lemon" | "chrome" | "white" | "fire" | "frost" | "cream" | "ink" | "red";
export type Look = {
  fill: string;
  tex: "scratch" | "grain" | "glitter" | "worn" | "streak" | "none";
  texBlend: React.CSSProperties["mixBlendMode"];
  texOpacity: number;
  glow: string;
  glowA: number;
  shadow: number;
  soft: number;
};
const LOOK: Record<FxPreset, Look> = {
  gold: { fill: "linear-gradient(180deg,#F3DC92 0%,#D9B45A 34%,#B8903A 62%,#9C7A2E 82%,#C9A44C 100%)", tex: "scratch", texBlend: "overlay", texOpacity: 0.85, glow: "rgba(255,196,70,.55)", glowA: 0.55, shadow: 0.5, soft: 0.5 },
  lemon: { fill: "linear-gradient(180deg,#FFFCB8 0%,#FAEE45 45%,#E8D420 100%)", tex: "grain", texBlend: "overlay", texOpacity: 0.5, glow: "rgba(250,232,40,.85)", glowA: 1.25, shadow: 0.2, soft: 1.1 },
  chrome: { fill: "linear-gradient(180deg,#FFFFFF 0%,#F1F3F6 30%,#B9C0C9 48%,#8E97A3 54%,#D8DDE3 70%,#F6F7F9 100%)", tex: "grain", texBlend: "soft-light", texOpacity: 0.6, glow: "rgba(225,235,255,.5)", glowA: 0.6, shadow: 0.45, soft: 0.4 },
  white: { fill: "linear-gradient(180deg,#FFFFFF 0%,#F4F1EA 60%,#E2DCCF 100%)", tex: "scratch", texBlend: "multiply", texOpacity: 0.35, glow: "rgba(255,250,235,.7)", glowA: 0.85, shadow: 0.3, soft: 0.7 },
  fire: { fill: "linear-gradient(180deg,#FFF06A 0%,#FFC531 30%,#FF8A1C 62%,#F2600F 100%)", tex: "grain", texBlend: "overlay", texOpacity: 0.9, glow: "rgba(255,140,30,.6)", glowA: 0.75, shadow: 0.35, soft: 0.4 },
  frost: { fill: "linear-gradient(180deg,#F4F7FB 0%,#D3DCE6 50%,#9FAEBE 100%)", tex: "glitter", texBlend: "screen", texOpacity: 1, glow: "rgba(200,220,255,.45)", glowA: 0.6, shadow: 0.45, soft: 0.4 },
  cream: { fill: "linear-gradient(180deg,#FBF6EC 0%,#EADFCB 55%,#D7C2B2 100%)", tex: "worn", texBlend: "multiply", texOpacity: 0.45, glow: "rgba(255,236,205,.35)", glowA: 0.4, shadow: 0.55, soft: 0.5 },
  ink: { fill: "linear-gradient(180deg,#2A2A2C 0%,#3A3A3E 45%,#6A6A70 100%)", tex: "streak", texBlend: "screen", texOpacity: 0.35, glow: "rgba(0,0,0,0)", glowA: 0, shadow: 0.12, soft: 0.4 },
  red: { fill: "linear-gradient(180deg,#FF8A7A 0%,#E8352A 40%,#B8150F 100%)", tex: "grain", texBlend: "overlay", texOpacity: 0.7, glow: "rgba(255,60,40,.5)", glowA: 0.6, shadow: 0.4, soft: 0.4 },
};
const svgUrl = (svg: string) => `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
const rnd = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};
export const SCRATCH = (() => {
  const r = rnd(7);
  let lines = "";
  for (let i = 0; i < 70; i++) {
    const x = r() * 600;
    const y = r() * 600;
    const len = 30 + r() * 160;
    const a = -0.6 + r() * 0.5;
    const w = 0.6 + r() * 1.6;
    const c = r() > 0.5 ? "#FFFFFF" : "#000000";
    lines += `<line x1='${x.toFixed(1)}' y1='${y.toFixed(1)}' x2='${(x + Math.cos(a) * len).toFixed(1)}' y2='${(y + Math.sin(a) * len).toFixed(1)}' stroke='${c}' stroke-opacity='${(0.25 + r() * 0.5).toFixed(2)}' stroke-width='${w.toFixed(1)}'/>`;
  }
  return svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' seed='3'/><feColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .5 0'/></filter><rect width='600' height='600' filter='url(#n)'/>${lines}</svg>`);
})();
export const GRAIN = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' seed='9'/><feColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .9 0'/></filter><rect width='300' height='300' filter='url(#n)'/></svg>`);
export const GLITTER = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='1.6' numOctaves='1' seed='4'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 7 -5.2'/></filter><rect width='300' height='300' filter='url(#g)'/></svg>`);
export const WORN = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><filter id='w'><feTurbulence type='fractalNoise' baseFrequency='.045' numOctaves='3' seed='12'/><feColorMatrix values='0 0 0 0 .35 0 0 0 0 .3 0 0 0 0 .28 0 0 0 1.6 -.55'/></filter><rect width='400' height='400' filter='url(#w)'/></svg>`);
export const STREAK = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='200'>${Array.from({ length: 26 })
    .map((_, i) => `<rect x='0' y='${(i * 7.7) % 200}' width='400' height='${1 + (i % 3)}' fill='#FFFFFF' fill-opacity='${0.15 + ((i * 37) % 50) / 100}'/>`)
    .join("")}</svg>`,
);
const TEX: Record<Look["tex"], string | null> = { scratch: SCRATCH, grain: GRAIN, glitter: GLITTER, worn: WORN, streak: STREAK, none: null };
const idOf = (k: string) => {
  let h = 2166136261;
  for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619);
  return `tf${(h >>> 0).toString(36)}`;
};
const FAT8: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];

export const TitleFX: React.FC<{
  text: string;
  x: number;
  y: number;
  size: number;
  preset?: FxPreset;
  font?: string;
  weight?: number;
  sx?: number;
  rot?: number;
  depth?: number;
  glow?: number;
  shine?: number;
  ls?: number;
  opacity?: number;
  blur?: number;
  light?: number;
  ghost?: { text: string; color?: string; size?: number; dx?: number; dy?: number; opacity?: number; spacing?: number };
  fat?: number;
  tex?: Look["tex"];
  texBlend?: Look["texBlend"];
  texOpacity?: number;
  texSize?: number;
  fill?: string;
  edge?: number;
}> = ({ text, x, y, size, preset = "cream", font = `"${FONT_FAMILIES.serif}", serif`, weight = 900, sx = 0.66, rot = 0, depth = 10, glow = 1, shine, ls = 0, opacity = 1, blur = 0, light = -35, ghost, fat = 0, tex: texOverride, texBlend, texOpacity, texSize, fill, edge = 0 }) => {
  const L0 = LOOK[preset];
  const L: Look = { ...L0, tex: texOverride ?? L0.tex, texBlend: texBlend ?? L0.texBlend, texOpacity: texOpacity ?? L0.texOpacity, fill: fill ?? L0.fill };
  const thick = (c: string): React.CSSProperties => (fat ? { WebkitTextStroke: `${fat}px ${c}` } : {});
  const k = size / 200;
  const base: React.CSSProperties = { position: "absolute", left: 0, top: 0, fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: 1.1, letterSpacing: `${ls}em`, whiteSpace: "nowrap", padding: `${size * 0.14}px ${size * 0.3}px`, margin: `${-size * 0.14}px ${-size * 0.3}px` };
  const clip = (bg: string, extra?: React.CSSProperties): React.CSSProperties => ({ ...base, backgroundImage: bg, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", ...extra });
  const la = (light * Math.PI) / 180;
  const dist = (size * 0.022 * (depth / 10) + 4) * (preset === "ink" ? 0.4 : 1);
  const sdx = -Math.cos(la) * dist * 0.6;
  const sdy = Math.abs(Math.sin(la)) * dist + dist * 0.7;
  const tex = TEX[L.tex];
  const g = L.glowA * glow;
  const ed = Math.max(1.5, size * 0.012);
  const eb = Math.max(1, size * 0.008);
  const instance = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const eid = `${idOf(`${text}|${x}|${y}|${size}|${preset}`)}-${instance}`;
  return (
    <div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `rotate(${rot}deg) scaleX(${sx})`, opacity, filter: blur ? `blur(${blur}px)` : undefined }}>

      {ghost ? (
        <div style={{ ...base, left: (ghost.dx ?? 0.05) * size, top: (ghost.dy ?? 0.42) * size, fontFamily: `"${FONT_FAMILIES.display}", serif`, fontStyle: "italic", fontWeight: 600, fontSize: (ghost.size ?? 0.42) * size, letterSpacing: `${ghost.spacing ?? 0.9}em`, color: ghost.color ?? "rgba(230,222,205,.32)", transform: `scaleX(${1 / sx})`, transformOrigin: "0 0" }}>{ghost.text}</div>
      ) : null}

      <div style={{ ...base, color: `rgba(0,0,0,${L.shadow})`, ...thick(`rgba(0,0,0,${L.shadow})`), transform: `translate(${sdx}px, ${sdy}px)`, filter: `blur(${size * 0.035}px)` }}>{text}</div>

      {g > 0 ? <div style={{ ...base, color: L.glow, ...thick(L.glow), filter: `blur(${size * 0.16}px)`, opacity: Math.min(1, g * 0.9) }}>{text}</div> : null}

      {g > 0 ? <div style={{ ...base, color: L.glow, ...thick(L.glow), filter: `blur(${size * 0.035}px)`, opacity: Math.min(1, g * 0.8) }}>{text}</div> : null}

      {fat ? FAT8.map(([a, b], i) => <div key={i} style={clip(L.fill, { transform: `translate(${(a * fat) / 2}px, ${(b * fat) / 2}px)`, filter: L.soft ? `blur(${L.soft * k * 0.8}px)` : undefined })}>{text}</div>) : null}
      <div style={clip(L.fill, { filter: L.soft ? `blur(${L.soft * k * 0.8}px)` : undefined })}>{text}</div>

      {edge > 0 ? (
        <>
          <svg width="0" height="0" style={{ position: "absolute" }}>
            <defs>
              <filter id={`${eid}l`} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
                <feOffset in="SourceAlpha" dx={ed} dy={ed * 1.3} result="o" />
                <feComposite in="SourceAlpha" in2="o" operator="out" result="e" />
                <feGaussianBlur in="e" stdDeviation={eb} result="eb" />
                <feFlood floodColor={`rgba(255,255,255,${(0.85 * edge).toFixed(3)})`} result="c" />
                <feComposite in="c" in2="eb" operator="in" result="lit" />
                <feComposite in="lit" in2="SourceAlpha" operator="in" />
              </filter>
              <filter id={`${eid}s`} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
                <feOffset in="SourceAlpha" dx={-ed} dy={-ed * 1.3} result="o" />
                <feComposite in="SourceAlpha" in2="o" operator="out" result="e" />
                <feGaussianBlur in="e" stdDeviation={eb * 1.4} result="eb" />
                <feFlood floodColor={`rgba(40,26,8,${(0.6 * edge).toFixed(3)})`} result="c" />
                <feComposite in="c" in2="eb" operator="in" result="sh" />
                <feComposite in="sh" in2="SourceAlpha" operator="in" />
              </filter>
            </defs>
          </svg>
          <div style={{ ...base, color: "#000", filter: `url(#${eid}l)` }}>{text}</div>
          <div style={{ ...base, color: "#000", filter: `url(#${eid}s)` }}>{text}</div>
        </>
      ) : null}

      {tex ? <div style={clip(tex, { backgroundSize: texSize ? `${texSize}px ${L.tex === "streak" ? texSize / 2 : texSize}px` : L.tex === "worn" ? "400px 400px" : L.tex === "streak" ? "400px 200px" : "300px 300px", mixBlendMode: L.texBlend, opacity: L.texOpacity })}>{text}</div> : null}

      <div style={clip(`linear-gradient(${light + 90 + 180}deg, rgba(255,255,255,.28) 0%, rgba(255,255,255,0) 45%, rgba(0,0,0,0) 60%, rgba(0,0,0,.22) 100%)`, { mixBlendMode: "soft-light" })}>{text}</div>

      {shine !== undefined ? (
        <div style={clip(`linear-gradient(108deg, rgba(255,255,255,0) ${shine * 150 - 35}%, rgba(255,255,255,.85) ${shine * 150 - 22}%, rgba(255,255,255,0) ${shine * 150 - 9}%)`, { mixBlendMode: "screen" })}>{text}</div>
      ) : null}
    </div>
  );
};
