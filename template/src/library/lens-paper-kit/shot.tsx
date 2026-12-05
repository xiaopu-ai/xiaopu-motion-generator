// lens-paper-kit · 动画镜头的共用零件。规则见 末两节:
//   · 字、字条、标签:Slam —— 从最近的画边方向进来、由大缩回到位,快入缓出;停稳以后继续极慢地放大
//   · 图(物件、便签、照片):FadeIn —— 淡入 + 由虚到清 + 短位移
//   · 原文页、录屏:Land —— 硬切进来时带着速度落定(不淡入);同一段素材换位置用 lerpCam 做连续运动
//   · 标记:SweepYel 匀速划(划完那一帧对关键词)/ GrowBar 黑条长出 / DevBar 黑条原位显影 / DrawCirc 红笔圈
//   · 一个接一个出;踩词用 W(句, 字);不回弹;每镜停稳以后镜头继续慢推(drift)
import React from "react";
import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";
import type { Cam } from "./parts";
import { drift, fadeFocus, mix, prog, slamIn } from "./motion";

export const outCubic = Easing.out(Easing.cubic);
export const inCubic = Easing.in(Easing.cubic);
export const ioQuad = Easing.inOut(Easing.quad);
/** 机位在场景里移动:加速短、减速长 */
export const glide = Easing.bezier(0.6, 0, 0.2, 1);

/** 一层可以整体移动的画面 */
export const Mv: React.FC<{ x?: number; y?: number; s?: number; r?: number; o?: number; blur?: number; origin?: string; children: React.ReactNode }> = ({ x = 0, y = 0, s = 1, r = 0, o = 1, blur = 0, origin = "50% 50%", children }) =>
  o <= 0 ? null : <AbsoluteFill style={{ opacity: o, transform: `translate(${x}px, ${y}px) scale(${s}) rotate(${r}deg)`, transformOrigin: origin, filter: blur > 0.05 ? `blur(${blur}px)` : undefined }}>{children}</AbsoluteFill>;

/** 砸进来:从画边方向(dx / dy = 起点相对终点的偏移)、由大(s0)缩回到位,快入缓出;停稳后每秒再放大 live。
 *  c = 这个元素自己的中心(缩放原点)。out = 这一帧起 8 帧内虚掉拿走(只在必须让位时用) */
export const Slam: React.FC<{ at: number; c: [number, number]; dx?: number; dy?: number; s0?: number; dur?: number; live?: number; out?: number; children: React.ReactNode }> = ({ at, c, dx = 0, dy = 0, s0 = 1.4, dur = 22, live = 0.005, out, children }) => {
  const f = useCurrentFrame();
  const p = slamIn(f, at, { dx, dy, s0, dur });
  const gone = out === undefined ? 0 : prog(f, out, out + 8);
  return <Mv x={p.x} y={p.y} s={p.s * drift(f, at + dur, live) * (1 + 0.12 * gone)} o={p.opacity * (1 - gone)} blur={p.blur + gone * 10} origin={`${c[0]}px ${c[1]}px`}>{children}</Mv>;
};
/** 图的入场:淡入 + 由虚到清 + 短位移 */
export const FadeIn: React.FC<{ at: number; dx?: number; dy?: number; dur?: number; children: React.ReactNode }> = ({ at, dx = 0, dy = 50, dur = 18, children }) => {
  const f = useCurrentFrame();
  const p = fadeFocus(f, at, { dx, dy, dur });
  return <Mv x={p.x} y={p.y} o={p.opacity} blur={p.blur}>{children}</Mv>;
};
/** 原文页 / 录屏硬切进来:带着速度落定。at = 切点;(dx, dy) = 切点那一帧偏离终点多少 px */
export const Land: React.FC<{ at: number; dx?: number; dy?: number; dur?: number; blur?: number; children: React.ReactNode }> = ({ at, dx = 0, dy = 240, dur = 28, blur = 5, children }) => {
  const f = useCurrentFrame();
  const t = prog(f, at, at + dur, outCubic);
  return <Mv x={dx * (1 - t)} y={dy * (1 - t)} blur={blur * (1 - prog(f, at, at + 7))}>{children}</Mv>;
};

export const lerpCam = (a: Cam, b: Cam, t: number): Cam => ({
  s: Math.exp(mix(Math.log(a.s), Math.log(b.s), t)),
  fx: mix(a.fx, b.fx, t),
  fy: mix(a.fy, b.fy, t),
  cx: mix(a.cx ?? 960, b.cx ?? 960, t),
  cy: mix(a.cy ?? 520, b.cy ?? 520, t),
  rx: mix(a.rx ?? 0, b.rx ?? 0, t),
  ry: mix(a.ry ?? 0, b.ry ?? 0, t),
  rz: mix(a.rz ?? 0, b.rz ?? 0, t),
});

// ───── 标记(坐标都在原文页 / 录屏自己的平面里,放在 PageShot / RecShot 的 children 里)
type Rect = [number, number, number, number];
const PEN = "#D8201F";
/** 荧光笔:p 从 0 到 1 匀速划过去。dark = 深色屏上用半透明黄 */
export const SweepYel: React.FC<{ r: Rect; p: number; pad?: number; dark?: boolean }> = ({ r, p, pad = 3, dark }) =>
  p <= 0 ? null : <div style={{ position: "absolute", left: r[0] - pad - 2, top: r[1] - pad, width: (r[2] + 2 * pad + 4) * p, height: r[3] + 2 * pad, background: dark ? "rgba(250,236,40,.34)" : "rgba(250,236,40,.95)", mixBlendMode: dark ? "normal" : "multiply" }} />;
/** 黑条从左长出(反白压住原文) */
export const GrowBar: React.FC<{ r: Rect; p: number; pad?: number }> = ({ r, p, pad = 4 }) =>
  p <= 0 ? null : <div style={{ position: "absolute", left: r[0] - pad - 2, top: r[1] - pad, width: (r[2] + 2 * pad + 4) * p, height: r[3] + 2 * pad, background: "#FFFFFF", mixBlendMode: "difference" }} />;
/** 黑条原位显影(先灰后黑) */
export const DevBar: React.FC<{ r: Rect; p: number; pad?: number }> = ({ r, p, pad = 2 }) =>
  p <= 0 ? null : <div style={{ position: "absolute", left: r[0] - pad - 2, top: r[1] - pad, width: r[2] + 2 * pad + 4, height: r[3] + 2 * pad, background: `rgba(255,255,255,${p})`, mixBlendMode: "difference", filter: p < 1 ? `blur(${(1 - p) * 3}px)` : undefined }} />;
/** 红笔圈:p 从 0 到 1 画完(5–6 帧)。按 rx / ry 直接算路径(不靠 SVG 拉伸,大圈也能画满) */
const RING: [number, number][] = [[30, 5], [14, 0], [3, 9], [4, 21], [5, 33], [20, 38], [31, 33], [42, 28], [42, 12], [31, 6], [27, 4], [22, 4], [19, 6]];
export const DrawCirc: React.FC<{ c: [number, number]; p: number; rx?: number; ry?: number; sw?: number }> = ({ c, p, rx = 18, ry = 16.5, sw = 3 }) => {
  if (p <= 0) return null;
  const q = RING.map(([x, y]) => `${((x * rx) / 22).toFixed(1)} ${((y * ry) / 20).toFixed(1)}`);
  const d = `M ${q[0]} C ${q.slice(1, 4).join(", ")} C ${q.slice(4, 7).join(", ")} C ${q.slice(7, 10).join(", ")} C ${q.slice(10, 13).join(", ")}`;
  return (
    <svg width={rx * 2} height={ry * 2} style={{ position: "absolute", left: c[0] - rx, top: c[1] - ry, overflow: "visible" }}>
      <path d={d} fill="none" stroke={PEN} strokeWidth={sw} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
    </svg>
  );
};

// ───── 音效挂点:frame = 画面动作那一帧;peak = 让声音最响的那一帧落在 frame 上(whoosh 一类)
import { byPeak } from "../sound-kit";
import type { PlacedSfx } from "../sound-kit";
import { EXPLAINER } from "../sound-kit/explainer";
export const sfxAt = (frame: number, s: keyof typeof EXPLAINER, shot: string, note: string, o: { db?: number; tone?: number; peak?: boolean } = {}): PlacedSfx => ({ frame: o.peak ? byPeak(frame, EXPLAINER[s]) : frame, at: 0, s, shot, note, db: o.db, tone: o.tone });
/** 一章交给整片的东西:起止帧、画面(放进镜头层里;bare 的帧除外)、右上角用量表用深色还是浅色、音效、字幕要藏的区间 */
export type Chapter = { id: string; from: number; to: number; Scene: React.FC; meter: (f: number) => "corner" | "dark" | "none"; sfx: PlacedSfx[]; hide: [number, number][]; voices: string[]; /** 这一帧不进镜头层(露脸实拍) */ bare?: (f: number) => boolean; /** 露脸实拍的帧区间 */ faces?: [number, number][] };
