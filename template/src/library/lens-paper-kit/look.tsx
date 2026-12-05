// lens-paper-kit · 画面质感和字:镜头层、纸底、道具、大字、标签
// 依据 第二节的实测:色散方向固定(红往右上、蓝往左下),中心 0、越靠边越大;
// 四角压暗;贴边变虚;没有几何畸变(直线保持直)。所有字和物件带往右下的柔和投影。
import React, { useState } from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { StaticNoise, weaveUrl } from "../paper-desk-kit";

export const SANS = '"Noto Sans SC", sans-serif';
export const SERIF = '"Noto Serif SC", serif';
export const NUM = '"Bebas Neue", sans-serif';
export const LATIN = '"Noto Serif", "Noto Serif SC", serif';
export const PROP = (n: string) => staticFile(`library/props/${n}.webp`);

// ───── 镜头层
/** 位移图:R = 横向、G = 纵向 = 固定方向 (0.857, −0.514) × 径向权重(中心 0,角上 1) */
const caMap = () => {
  const w = 384;
  const h = 216;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const im = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = ((x + 0.5) / w) * 2 - 1;
      const v = ((y + 0.5) / h) * 2 - 1;
      const wt = Math.min(1, (u * u + v * v) / 1.25);
      const k = (y * w + x) * 4;
      im.data[k] = Math.round(127.5 + 127.5 * 0.857 * wt);
      im.data[k + 1] = Math.round(127.5 - 127.5 * 0.514 * wt);
      im.data[k + 2] = 128;
      im.data[k + 3] = 255;
    }
  ctx.putImageData(im, 0, 0);
  return c.toDataURL("image/png");
};
/** children 铺满整屏且不透明。ca = 贴边处红蓝各偏多少 px;vig = 四角压暗(0–1);edgeBlur = 贴边虚化 px */
/** spread(默认 0 = 原样,老项目不变):色散改成光谱拖尾 —— 红、蓝各按 (1∓spread … 1±spread) 倍位移取 4 次求平均,
 *  硬边上不再是一根脆的红 / 蓝细线(看着像描边),而是一道渐变的色晕;画面中心位移为 0,不会变软 */
export const LensFx: React.FC<{ children: React.ReactNode; ca?: number; vig?: number; grain?: number; edgeBlur?: number; id?: string; spread?: number }> = ({ children, ca = 5.5, vig = 0.5, grain = 0.028, edgeBlur = 2.0, id = "ai106-lens3", spread = 0 }) => {
  const [map] = useState(caMap);
  const K = spread > 0 ? [1 - spread, 1 - spread / 3, 1 + spread / 3, 1 + spread] : [1];
  const shift = (ch: "r" | "b", sign: number) => [
    ...K.map((k, i) => <feDisplacementMap key={`${ch}d${i}`} in={ch} in2="map" scale={sign * 2 * ca * k} xChannelSelector="R" yChannelSelector="G" result={K.length === 1 ? `${ch}2` : `${ch}d${i}`} />),
    // 逐个并进来求平均:第 i 个占 1/(i+1)
    ...K.slice(1).map((_, j) => {
      const i = j + 1;
      return <feComposite key={`${ch}m${i}`} in={i === 1 ? `${ch}d0` : `${ch}m${i - 1}`} in2={`${ch}d${i}`} operator="arithmetic" k1="0" k2={i / (i + 1)} k3={1 / (i + 1)} k4="0" result={i === K.length - 1 ? `${ch}2` : `${ch}m${i}`} />;
    }),
  ];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs>
          <filter id={id} filterUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080" colorInterpolationFilters="sRGB">
            <feImage href={map} x="0" y="0" width="1920" height="1080" preserveAspectRatio="none" result="map" />
            <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
            {shift("r", -1)}
            {shift("b", 1)}
            <feComposite in="r2" in2="g" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rg" />
            <feComposite in="rg" in2="b2" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" />
          </filter>
        </defs>
      </svg>
      {/* 放大 1.2%:红蓝两路平移后贴边会露出单色边,推到画外 */}
      <AbsoluteFill style={{ transform: "scale(1.012)" }}>
        <AbsoluteFill style={{ filter: `url(#${id})` }}>{children}</AbsoluteFill>
      </AbsoluteFill>
      <AbsoluteFill style={{ backdropFilter: `blur(${edgeBlur}px)`, WebkitBackdropFilter: `blur(${edgeBlur}px)`, WebkitMaskImage: "radial-gradient(ellipse 72% 70% at 50% 50%, transparent 58%, #000 100%)" }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 76% 74% at 50% 48%, rgba(14,12,10,0) 44%, rgba(14,12,10,${vig * 0.42}) 78%, rgba(14,12,10,${vig}) 100%)` }} />
      <StaticNoise amount={grain} seed={5} />
    </AbsoluteFill>
  );
};

// ───── 纸底:布纹 + 横向纸筋 + 一侧来的光
export const Paper: React.FC<{ tone?: string }> = ({ tone = "#E9E8E5" }) => {
  const [url] = useState(() => weaveUrl(1920, 1080));
  return (
    <AbsoluteFill style={{ background: tone }}>
      <AbsoluteFill style={{ background: "linear-gradient(100deg, rgba(255,255,255,.78) 0%, rgba(255,255,255,0) 46%, rgba(0,0,0,.09) 100%)" }} />
      <Img src={url} style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, maxWidth: "none", mixBlendMode: "multiply", opacity: 0.9 }} />
      <AbsoluteFill style={{ background: "repeating-linear-gradient(180deg, rgba(0,0,0,0) 0 5px, rgba(0,0,0,.028) 5px 6px, rgba(255,255,255,.05) 6px 9px)" }} />
    </AbsoluteFill>
  );
};
/** 暗场底:近黑 + 很淡的扫描线 */
export const Dark: React.FC<{ tone?: string }> = ({ tone = "#121211" }) => (
  <AbsoluteFill style={{ background: tone }}>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 60% 55% at 50% 46%, rgba(255,255,255,.07), rgba(255,255,255,0) 70%)" }} />
    <AbsoluteFill style={{ background: "repeating-linear-gradient(180deg, rgba(255,255,255,0) 0 7px, rgba(255,255,255,.018) 7px 8px)" }} />
  </AbsoluteFill>
);

// ───── 道具(抠图 + 右下投影);blur > 0 = 前景虚化物
export const Prop: React.FC<{ n: string; x: number; y: number; w: number; rot?: number; blur?: number; dim?: number; shadow?: number; flip?: boolean }> = ({ n, x, y, w, rot = 0, blur = 0, dim = 0, shadow = 0.42, flip }) => (
  <Img
    src={PROP(n)}
    style={{ position: "absolute", left: x, top: y, width: w, maxWidth: "none", transform: `rotate(${rot}deg)${flip ? " scaleX(-1)" : ""}`, filter: `drop-shadow(${w * 0.035}px ${w * 0.05}px ${w * 0.045}px rgba(0,0,0,${shadow}))${blur ? ` blur(${blur}px)` : ""}${dim ? ` brightness(${1 - dim})` : ""}` }}
  />
);

// ───── 字
export const INK = "linear-gradient(180deg, #1B1B1B 0%, #242424 45%, #4A4850 100%)";
export const RED = "linear-gradient(180deg, #B41416 0%, #C61112 50%, #8E0D10 100%)";
export const CREAM = "linear-gradient(180deg, #FFFDF6 0%, #F1ECDD 55%, #D9D1BC 100%)";
export const GOLD = "linear-gradient(180deg, #E6DDB4 0%, #C9BF8C 55%, #A69C6C 100%)";
const FAT8: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
const clip = (g: string): React.CSSProperties => ({ backgroundImage: g, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" });

/** 大字:粗宋。sx = 横向压缩(0.5 上下 = 瘦高巨字,1.15 = 宽扁标题);底下一层虚的重影,像悬在纸面上方。
 *  tone: ink 近黑 / red 红 / cream 米白(暗底用,带柔光)/ gold 哑光金 / ghost 只当底纹的暗字;
 *  fat = 再描粗几 px(笔画少的字、拉丁字母和笔画多的字并排时用,把字重补齐) */
export const Word: React.FC<{ text: string; x: number; y: number; size: number; sx?: number; tone?: "ink" | "red" | "cream" | "gold" | "ghost"; ls?: number; rot?: number; blur?: number; glow?: boolean; font?: string; weight?: number; italic?: boolean; persp?: number; fat?: number }> = ({ text, x, y, size, sx = 0.56, tone = "ink", ls = 0, rot = 0, blur = 0, glow, font = SERIF, weight = 900, italic, persp, fat = 0 }) => {
  // 字是用「背景裁到字形」画的渐变:斜体和粗宋的笔画会伸出文字盒,盒外的部分会被裁掉(像撞了空气墙)。四周各垫一圈再用负边距抵回去,位置不变
  const padX = size * 0.3;
  const padY = size * 0.14;
  const base: React.CSSProperties = { position: "absolute", left: 0, top: 0, fontFamily: font, fontWeight: weight, fontStyle: italic ? "italic" : undefined, fontSize: size, lineHeight: 1.06, letterSpacing: size * ls, whiteSpace: "nowrap", padding: `${padY}px ${padX}px`, margin: `${-padY}px ${-padX}px` };
  const dark = tone === "cream" || tone === "gold";
  const g = tone === "red" ? RED : tone === "cream" ? CREAM : tone === "gold" ? GOLD : INK;
  return (
    <div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `${persp ? `perspective(1600px) rotateY(${persp}deg) ` : ""}rotate(${rot}deg) scaleX(${sx})`, filter: blur ? `blur(${blur}px)` : undefined }}>
      {tone === "ghost" ? (
        <div style={{ ...base, position: "relative", color: "rgba(255,255,255,.13)" }}>{text}</div>
      ) : (
        <>
          <div style={{ ...base, left: size * 0.035, top: size * 0.085, color: dark ? "rgba(0,0,0,.62)" : "rgba(20,14,8,.34)", filter: `blur(${size * 0.045}px)` }}>{text}</div>
          {glow ? <div style={{ ...base, color: tone === "red" ? "rgba(255,30,40,.85)" : "rgba(255,244,214,.75)", filter: `blur(${size * 0.07}px)` }}>{text}</div> : null}
          {/* 描粗:同一层字往八个方向各挪 fat/2 再叠一遍(用描边会在笔画交叠处露出接缝) */}
          {fat ? FAT8.map(([a, b], i) => <div key={i} style={{ ...base, ...clip(g), transform: `translate(${(a * fat) / 2}px, ${(b * fat) / 2}px)` }}>{text}</div>) : null}
          <div style={{ ...base, position: "relative", ...clip(g) }}>{text}</div>
        </>
      )}
    </div>
  );
};
/** 中文旁边的斜体小英文(一层细节,不是给人读的);拼写要查对 */
export const En: React.FC<{ text: string; x: number; y: number; size?: number; color?: string; rot?: number }> = ({ text, x, y, size = 46, color = "#8E1418", rot = 0 }) => (
  <div style={{ position: "absolute", left: x, top: y, fontFamily: LATIN, fontStyle: "italic", fontWeight: 700, fontSize: size, lineHeight: 1, letterSpacing: size * 0.04, color, whiteSpace: "nowrap", transform: `rotate(${rot}deg)`, transformOrigin: "0 0" }}>{text}</div>
);
/** 标签:深灰圆角条 + 白 / 金黄两色字 + 左上一粒黄色菱形 */
export const Chip: React.FC<{ x: number; y: number; a: string; b?: string; size?: number; rot?: number }> = ({ x, y, a, b, size = 84, rot = 0 }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `rotate(${rot}deg)`, transformOrigin: "0 0" }}>
    <div style={{ display: "inline-block", padding: `${size * 0.16}px ${size * 0.42}px ${size * 0.2}px`, background: "linear-gradient(180deg,#262626,#171717)", borderRadius: size * 0.16, boxShadow: `${size * 0.14}px ${size * 0.2}px ${size * 0.26}px rgba(0,0,0,.36), inset 0 0 0 2px rgba(255,255,255,.08)`, whiteSpace: "nowrap", fontFamily: SERIF, fontWeight: 900, fontSize: size, lineHeight: 1, transform: "scaleX(.72)", transformOrigin: "0 0" }}>
      <span style={{ color: "#F4EFE2" }}>{a}</span>
      {b ? <span style={{ color: "#F2C230" }}>{b}</span> : null}
    </div>
    <div style={{ position: "absolute", left: -size * 0.11, top: -size * 0.11, width: size * 0.25, height: size * 0.25, background: "#E9B42A", transform: "rotate(45deg)", boxShadow: "0 0 10px rgba(255,200,60,.8)" }} />
  </div>
);
/** 托盘:给小物件一个底座(灰圆盘) */
export const Tray: React.FC<{ x: number; y: number; d: number; tone?: string }> = ({ x, y, d, tone = "#B9B6B0" }) => (
  <div style={{ position: "absolute", left: x, top: y, width: d, height: d, borderRadius: "50%", background: `radial-gradient(circle at 36% 30%, #D9D6D0, ${tone} 62%, #9C9993 100%)`, boxShadow: `${d * 0.05}px ${d * 0.08}px ${d * 0.1}px rgba(0,0,0,.34)` }} />
);
/** 一道细弧线(从 a 到 b,向下垂 sag) */
export const Arc: React.FC<{ a: [number, number]; b: [number, number]; sag?: number; color?: string; w?: number }> = ({ a, b, sag = 120, color = "#1B1B1B", w = 3 }) => (
  <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
    <path d={`M ${a[0]} ${a[1]} Q ${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + sag} ${b[0]} ${b[1]}`} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" />
  </svg>
);
