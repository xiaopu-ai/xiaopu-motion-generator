import React from "react";
import { continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { clamp, useBP } from "./theme";
import { gridBackground } from "./ink";

// =====================================================================
// 3D 纸面世界
// 整段画面是一张很大的网格纸,每镜占纸上一个区(1920×1080);镜头 = 对整张纸的 3D 变换。
//   正面 = 俯仰 0 / 旋转 0 / 远近 0:区内 1 px = 屏幕 1 px,区里的东西照屏幕坐标写;
//   斜切 = 俯仰 50–58°,区里的短字用 <Stand> 从纸面立起来。
// 换镜只动镜头(四个参数同一条缓动一起插值),素材不动;屏幕背景不动。
// 🔴 整片渲染 --concurrency=1(并发时各标签页栅格缓存不同,字会抖,见 skill 的 references/pitfalls.md)。
// 🔴 小字(< 60 px)按 2 倍排版再 scale(.5) 缩回,否则慢漂时左右跳 1 px。
// =====================================================================

export const SHEET_3D = { w: 18000, h: 14000 };
export type Region = { u: number; v: number }; // 区中心在纸面上的坐标
export type Cam3D = { u: number; v: number; tilt: number; spin: number; dist: number };

/** 正面机位:对准区中心(dx / dy 微调) */
export const front = (r: Region, dx = 0, dy = 0): Cam3D => ({ u: r.u + dx, v: r.v + dy, tilt: 0, spin: 0, dist: 0 });
/** 斜切机位:默认俯仰 55°、旋转 −7°、远近 −140,镜头中心比区中心高 220 */
export const oblique = (r: Region, o: Partial<Omit<Cam3D, "u" | "v">> & { dx?: number; dy?: number } = {}): Cam3D => ({
  u: r.u + (o.dx ?? 0),
  v: r.v + (o.dy ?? -220),
  tilt: o.tilt ?? 55,
  spin: o.spin ?? -7,
  dist: o.dist ?? -140,
});

const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/**
 * 机位关键帧(f = 全片帧,按口播挂)。相邻两个机位视角相同且离得近 = 慢漂(smoothstep),否则 = 过渡(inOutCubic)。
 * lin = 匀速(环绕段用:慢到停下的那几帧会露出栅格抖动)。
 */
export const camAt = (keys: { f: number; cam: Cam3D; lin?: boolean }[], f: number): Cam3D => {
  if (f <= keys[0].f) return keys[0].cam;
  let i = 0;
  while (i < keys.length - 2 && f > keys[i + 1].f) i++;
  const a = keys[i], b = keys[i + 1];
  const raw = interpolate(f, [a.f, b.f], [0, 1], clamp);
  const drift = Math.abs(a.cam.tilt - b.cam.tilt) < 8 && Math.hypot(a.cam.u - b.cam.u, a.cam.v - b.cam.v) < 1400;
  const t = b.lin ? raw : drift ? raw * raw * (3 - 2 * raw) : inOut(raw);
  const m = (k: keyof Cam3D) => a.cam[k] + (b.cam[k] - a.cam[k]) * t;
  return { u: m("u"), v: m("v"), tilt: m("tilt"), spin: m("spin"), dist: m("dist") };
};

/** 整张纸 + 镜头。children = 各区(用 <Area> 放到纸上)。纸要大到任何机位都看不到边(全片只有一张纸)。 */
export const PaperWorld: React.FC<{ cam: Cam3D; children: React.ReactNode; sheet?: { w: number; h: number }; cell?: number }> = ({ cam, children, sheet = SHEET_3D, cell = 64 }) => {
  const c = useBP();
  return (
    <div style={{ position: "absolute", inset: 0, perspective: 1600, perspectiveOrigin: "50% 50%" }}>
      <div style={{ position: "absolute", left: 960, top: 540, width: 0, height: 0, transformStyle: "preserve-3d", transform: `translateZ(${cam.dist}px) rotateX(${cam.tilt}deg) rotateZ(${cam.spin}deg)` }}>
        {/* 纸面偏移用 transform 不用 left/top:left/top 会吸到整像素,慢速运镜一跳一跳 */}
        <div style={{ position: "absolute", left: 0, top: 0, width: sheet.w, height: sheet.h, transformStyle: "preserve-3d", transform: `translate3d(${-cam.u}px, ${-cam.v}px, 0)`, background: `${gridBackground(cell)}, ${c.paper}` }}>{children}</div>
      </div>
    </div>
  );
};

/** 纸上的一个区:里面按 1920×1080 屏幕坐标排版(正面镜头对准它时就是屏幕) */
export const Area: React.FC<{ r: Region; children: React.ReactNode; show?: boolean }> = ({ r, children, show = true }) => {
  if (!show) return null;
  return <div style={{ position: "absolute", left: r.u - 960, top: r.v - 540, width: 1920, height: 1080, transformStyle: "preserve-3d" }}>{children}</div>;
};

const out3 = (f: number, a: number, d: number) => 1 - Math.pow(1 - interpolate(f, [a, a + d], [0, 1], clamp), 3);
/** 从纸面立起来(斜切讲解段):(x, y) = 区内底边中点;绕底边从平放转到竖直,16 帧,不回弹。只给短字,不给卡片 / 模块(会挡字) */
export const Stand: React.FC<{ x: number; y: number; at: number; children: React.ReactNode; dim?: number; frames?: number }> = ({ x, y, at, children, dim = 1, frames = 16 }) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  const p = out3(f, at, frames);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, transformStyle: "preserve-3d" }}>
      <div style={{ position: "absolute", left: 0, bottom: 0, transform: `translateX(-50%) rotateX(${-90 * p}deg)`, transformOrigin: "50% 100%", opacity: Math.min(1, p * 2) * dim }}>{children}</div>
    </div>
  );
};

// ─── 出退场( 全片在用)─────────────────────────────────────────
/** 原位对焦入场:blur 8 → 0、opacity 0 → 1、scale 1.04 → 1(默认 12 帧),不位移。f < at 返回 null = 不渲染 */
export const focusIn = (f: number, at: number, frames = 12): React.CSSProperties | null => {
  if (f < at) return null;
  const p = interpolate(f, [at, at + frames], [0, 1], clamp);
  const e = 1 - Math.pow(1 - p, 3);
  return { opacity: e, filter: p < 1 ? `blur(${(1 - e) * 8}px)` : undefined, transform: `scale(${1.04 - 0.04 * e})` };
};
/** 留场后退:15 帧内 opacity → .45、blur → 6px(推近段传 blur=false,放大元素不能带滤镜),可选缩小 */
export const recede = (f: number, at: number | undefined, o: { frames?: number; to?: number; blur?: boolean; scale?: number } = {}): React.CSSProperties => {
  if (at == null || f < at) return {};
  const { frames = 15, to = 0.45, blur = true, scale = 1 } = o;
  const p = interpolate(f, [at, at + frames], [0, 1], clamp);
  const e = 1 - Math.pow(1 - p, 3);
  return { opacity: 1 - (1 - to) * e, filter: blur ? `blur(${6 * e}px)` : undefined, transform: scale !== 1 ? `scale(${1 - (1 - scale) * e})` : undefined };
};
export const FocusIn: React.FC<{ at: number; frames?: number; x: number; y: number; origin?: string; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, frames, x, y, origin = "50% 50%", children, style }) => {
  const f = useCurrentFrame();
  const s = focusIn(f, at, frames);
  if (!s) return null;
  return <div style={{ position: "absolute", left: x, top: y, transformOrigin: origin, ...s, ...style }}>{children}</div>;
};

// ─── 英文斜体衬字(Playfair Display Italic,OFL; 中文词条下面的英文)────────────
let pfLoaded: Promise<void> | null = null;
const loadPlayfair = () => {
  if (typeof document === "undefined" || pfLoaded) return;
  const h = delayRender("blueprint-kit Playfair");
  pfLoaded = new FontFace("Playfair", `url(${staticFile("library/fonts/PlayfairDisplay/PlayfairDisplay-Italic.ttf")})`, { style: "italic", weight: "400 900" })
    .load()
    .then((ff) => {
      document.fonts.add(ff);
      continueRender(h);
    })
    .catch((e) => {
      console.error(e);
      continueRender(h);
    });
};
loadPlayfair();
export const FONT_PLAYFAIR = '"Playfair", serif';
export const EnItalic: React.FC<{ text: string; size: number; color?: string; style?: React.CSSProperties }> = ({ text, size, color, style }) => (
  <span style={{ fontFamily: FONT_PLAYFAIR, fontStyle: "italic", fontWeight: 900, fontSize: size, lineHeight: 1, color, whiteSpace: "nowrap", ...style }}>{text}</span>
);
