import { interpolate } from "remotion";
import { clamp } from "./theme";

// =====================================================================
// blueprint-kit · 小工具:伪随机、插值、淡入淡出、贝塞尔 / 折线取点(原 DE-common)
// 坐标一律 1920×1080 屏幕坐标(或区域内坐标);时间一律全片帧。
// =====================================================================

export type Pt = [number, number];
export type Rect = { x: number; y: number; w: number; h: number };

/** 确定性伪随机 0–1(同一个 i 永远同一个值,渲染并发安全) */
export const rnd = (i: number) => {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** f 在 [a, b] 之间 0→1(clamp,可带缓动) */
export const ramp = (f: number, a: number, b: number, ease: (t: number) => number = (t) => t) => interpolate(f, [a, b], [0, 1], { ...clamp, easing: ease });
export const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });
/** 淡入 inDur 帧,outAt 起淡出 outDur 帧 */
export const life = (f: number, inAt: number, inDur: number, outAt?: number, outDur = 8) =>
  Math.min(inDur <= 0 ? (f >= inAt ? 1 : 0) : ramp(f, inAt, inAt + inDur), outAt == null ? 1 : 1 - ramp(f, outAt, outAt + outDur));
/** 讲过的旧部件压到 to(默认 40%,DESIGN「ink-dim」) */
export const dimTo = (f: number, at: number, to = 0.4, dur = 10) => 1 - (1 - to) * ramp(f, at, at + dur, (t) => 1 - Math.pow(1 - t, 3));
/** 一段时间里数字从 a 滚到 b(线性),数据镜头用 */
export const rollNum = (f: number, t0: number, t1: number, a: number, b: number) => lerp(a, b, interpolate(f, [t0, t1], [0, 1], clamp));
export const groupDigits = (n: number) => Math.round(n).toLocaleString("en-US");

export const bez = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt => {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
};
export const bezD = (p0: Pt, p1: Pt, p2: Pt, p3: Pt) => `M ${p0[0]} ${p0[1]} C ${p1[0]} ${p1[1]}, ${p2[0]} ${p2[1]}, ${p3[0]} ${p3[1]}`;
/** 折线按长度取点(钢笔沿折线走) */
export const polyAt = (pts: Pt[], t: number): Pt => {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  let d = Math.max(0, Math.min(1, t)) * total;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) {
      const k = seg[i] ? d / seg[i] : 0;
      return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)];
    }
    d -= seg[i];
  }
  return pts[pts.length - 1];
};
export const polyD = (pts: Pt[], close = false) => `M ${pts.map((p) => `${p[0]} ${p[1]}`).join(" L ")}${close ? " Z" : ""}`;
