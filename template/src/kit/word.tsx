/** 印刷文字：落地影、光晕、错版网点、方向填色、内沿与纸面颗粒。 */
import React, {useId} from "react";
import { GRAIN, WORN } from "./titlefx";
import { COL, FONT, type TP } from "./typekit";

const ACC = COL.red2;
const idOf = (k: string) => {
  let h = 2166136261;
  for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619);
  return `aw${(h >>> 0).toString(36)}`;
};

type Look = { fill: string; plate: string | null; light: string; shade: string; halo: string; haloA: number };
const lookOf = (color: string, dark: boolean): Look => {
  const c = color.toUpperCase();
  if (c === ACC) {
    return dark
      ? { fill: "linear-gradient(176deg,#EE786A 0%,#B62D2D 46%,#780916 100%)", plate: COL.ink, light: "rgba(255,226,216,.85)", shade: "rgba(60,0,8,.55)", halo: "rgba(255,135,100,.5)", haloA: 0.9 }
      : { fill: "linear-gradient(176deg,#BA493D 0%,#950016 46%,#59000B 100%)", plate: COL.ink, light: "rgba(255,222,206,.8)", shade: "rgba(70,0,10,.5)", halo: "rgba(255,248,236,.75)", haloA: 1 };
  }
  if (c === COL.cream.toUpperCase() || c === "#F4EEDF") {
    return { fill: "linear-gradient(176deg,#FFFCF2 0%,#F2E7CE 48%,#CDB48C 100%)", plate: ACC, light: "rgba(255,255,255,.9)", shade: "rgba(80,56,24,.55)", halo: "rgba(255,214,150,.42)", haloA: 1 };
  }
  if (c === COL.warm.toUpperCase() || c === "#8F8A83" || c === "#B9AE9C") {
    return { fill: "linear-gradient(176deg,#A8A29A 0%,#8F8A83 50%,#6F6A63 100%)", plate: null, light: "rgba(255,250,240,.5)", shade: "rgba(0,0,0,.3)", halo: dark ? "rgba(0,0,0,0)" : "rgba(255,252,246,.6)", haloA: 0.6 };
  }
  if (c !== COL.ink.toUpperCase()) {
    return {fill: color.includes("gradient(") ? color : `linear-gradient(176deg,${color},${color})`, plate: null, light: "rgba(255,255,255,.4)", shade: "rgba(0,0,0,.35)", halo: dark ? "rgba(255,230,190,.25)" : "rgba(255,252,246,.6)", haloA: 0.65};
  }
  return { fill: "linear-gradient(176deg,#46423E 0%,#232124 40%,#121114 100%)", plate: ACC, light: "rgba(255,246,232,.55)", shade: "rgba(0,0,0,.6)", halo: dark ? "rgba(255,240,220,.2)" : "rgba(255,252,246,.85)", haloA: 1 };
};

export type WordProps = TP & {deco?: "star" | "none"; plate?: boolean; glow?: boolean};

export const Word: React.FC<WordProps> = ({
  text, x, y, size, font = FONT.song, weight = 900, italic, skew = 0, sx = 1, stretch, ls = 0, color = COL.ink, shadow = "paper",
  rot = 0, blur = 0, o = 1, align = "l", lh = 1.08, deco = "none", plate, glow = true, persp, print = 0.11, grain = 0.45,
}) => {
  const instance = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = `${idOf(`${text}|${x}|${y}|${size}|${color}|${shadow}|${font}`)}-${instance}`;
  const dark = shadow === "dark" || color === COL.cream || color === "#F4EEDF";
  const tier = shadow === "soft" ? "title" : shadow === "none" ? "flat" : "hero";
  const L = lookOf(color, dark);
  const s = size;
  const usePlate = (plate ?? tier === "hero") && L.plate;
  const pad = { padding: `${s * 0.16}px ${s * 0.3}px`, margin: `${-s * 0.16}px ${-s * 0.3}px` };
  const base: React.CSSProperties = { fontFamily: font, fontWeight: weight, fontStyle: italic ? "italic" : "normal", fontStretch: stretch ? `${stretch}%` : undefined, fontSize: s, lineHeight: lh, letterSpacing: `${ls}em`, whiteSpace: "pre", ...pad };
  const abs: React.CSSProperties = { ...base, position: "absolute", left: 0, top: 0 };
  const clip = (bg: string, extra?: React.CSSProperties): React.CSSProperties => ({ ...abs, backgroundImage: bg, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", ...extra });
  const anchor = align === "c" ? " translateX(-50%)" : align === "r" ? " translateX(-100%)" : "";
  const d = Math.max(1.5, s * 0.012);
  const b = Math.max(1, s * 0.008);
  const shadowA = tier === "flat" ? 0 : dark ? 0.7 : tier === "title" ? 0.3 : 0.46;
  const dot = Math.max(4, Math.round(s * 0.022));
  return (
    <div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `${persp ? `perspective(2000px) rotateX(${persp[0]}deg) rotateY(${persp[1]}deg) rotateZ(${persp[2]}deg) ` : ""}rotate(${rot}deg) scaleX(${sx})${skew ? ` skewX(${skew}deg)` : ""}${anchor}`, opacity: o, filter: blur ? `blur(${blur}px)` : undefined }}>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs>

          <filter id={`${id}l`} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
            <feOffset in="SourceAlpha" dx={d} dy={d * 1.3} result="o" />
            <feComposite in="SourceAlpha" in2="o" operator="out" result="e" />
            <feGaussianBlur in="e" stdDeviation={b} result="eb" />
            <feFlood floodColor={L.light} result="c" />
            <feComposite in="c" in2="eb" operator="in" result="lit" />
            <feComposite in="lit" in2="SourceAlpha" operator="in" />
          </filter>
          <filter id={`${id}s`} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
            <feOffset in="SourceAlpha" dx={-d} dy={-d * 1.3} result="o" />
            <feComposite in="SourceAlpha" in2="o" operator="out" result="e" />
            <feGaussianBlur in="e" stdDeviation={b * 1.4} result="eb" />
            <feFlood floodColor={L.shade} result="c" />
            <feComposite in="c" in2="eb" operator="in" result="sh" />
            <feComposite in="sh" in2="SourceAlpha" operator="in" />
          </filter>
        </defs>
      </svg>
      <div style={{ position: "relative", display: "inline-block" }}>

        {shadowA > 0 ? (
          <>
            <div style={{ ...abs, color: `rgba(0,0,0,${shadowA})`, transform: `translate(${-s * 0.016}px, ${s * 0.026}px)`, filter: `blur(${s * 0.024}px)` }}>{text}</div>
            <div style={{ ...abs, color: `rgba(0,0,0,${shadowA * 0.7})`, transform: `translate(${-s * 0.004}px, ${s * 0.007}px)`, filter: `blur(${s * 0.005}px)` }}>{text}</div>
          </>
        ) : null}

        {glow && tier !== "flat" && L.haloA > 0 ? <div style={{ ...abs, color: L.halo, filter: `blur(${s * (dark ? 0.09 : 0.04)}px)`, opacity: tier === "title" ? 0.45 : 0.8 }}>{text}</div> : null}

        {usePlate ? (
          <div style={clip(`radial-gradient(circle, ${L.plate} 0 ${dot * 0.36}px, transparent ${dot * 0.36 + 0.7}px)`, { backgroundSize: `${dot}px ${dot}px`, transform: `translate(${s * 0.022}px, ${s * 0.016}px)`, opacity: dark ? 0.75 : 0.85 })}>{text}</div>
        ) : null}

        <div style={{ ...base, position: "relative", backgroundImage: L.fill, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{text}</div>

        <div style={{ ...abs, color: "#000", filter: `url(#${id}l)` }}>{text}</div>
        <div style={{ ...abs, color: "#000", filter: `url(#${id}s)` }}>{text}</div>

        <div style={clip(WORN, { backgroundSize: `${Math.round(s * 1.6)}px ${Math.round(s * 1.6)}px`, mixBlendMode: "screen", opacity: dark ? print * 0.73 : color === ACC ? print * 1.45 : print })}>{text}</div>
        <div style={clip(GRAIN, { backgroundSize: "240px 240px", mixBlendMode: "overlay", opacity: grain })}>{text}</div>

        {deco === "star" ? <div style={{ position: "absolute", right: -s * 0.34, top: -s * 0.06, fontFamily: FONT.didone, fontStyle: "normal", fontWeight: 900, fontSize: s * 0.42, lineHeight: 1, color: ACC, transform: `scaleX(${1 / sx})`, transformOrigin: "0 0" }}>*</div> : null}
      </div>
    </div>
  );
};
