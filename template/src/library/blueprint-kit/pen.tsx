import React from "react";
import { Img, staticFile } from "remotion";
import { type Pt, lerp, polyAt, ramp } from "./math";
import { inOutCubic, outCubic } from "./theme";

// =====================================================================
// blueprint-kit · 钢笔(图纸世界的记忆点):实物钢笔的笔尖沿路径走,墨线跟在笔尖后面长出来;
// 画完抬笔(投影拉开、变淡)离开画面。一个章节只画关键的两三条线,其余部件用油墨「印」上去。
// 原 world.tsx Pen + DE-common penPose + B-common penMulti。
// =====================================================================

/** 道具库钢笔原图的尺寸和笔尖像素(换图要重新量 tip) */
export const PEN_PROP = { src: "library/props/fountain-pen.webp", iw: 1141, ih: 745, tip: [1128, 728] as const };

/** 钢笔:笔尖对准 (x, y)。lift 0 = 笔尖压在纸上,1 = 抬起(投影拉开变淡);flip 默认转 180°(笔杆朝右下,右手);
 *  rotate = 再绕笔尖转几度(封面上斜放:flip false + rotate 150);投影方向不跟着转 */
export const Pen: React.FC<{ x: number; y: number; width?: number; lift?: number; opacity?: number; flip?: boolean; rotate?: number; prop?: { src: string; iw: number; tip: readonly [number, number] } }> = ({ x, y, width = 420, lift = 0, opacity = 1, flip = true, rotate = 0, prop = PEN_PROP }) => {
  const k = width / prop.iw;
  const sh = 0.3 - lift * 0.1;
  const ox = -10 - lift * 18;
  const oy = 16 + lift * 28;
  const tx = prop.tip[0] * k;
  const ty = prop.tip[1] * k;
  return (
    <div style={{ position: "absolute", left: x, top: y - lift * 18, width: 0, height: 0, opacity, filter: `drop-shadow(${ox}px ${oy}px ${8 + lift * 12}px rgba(0,0,0,${sh.toFixed(2)}))` }}>
      <Img src={staticFile(prop.src)} style={{ position: "absolute", left: -tx, top: -ty, width, maxWidth: "none", transformOrigin: `${tx}px ${ty}px`, transform: flip || rotate ? `rotate(${(flip ? 180 : 0) + rotate}deg)` : undefined, filter: "saturate(.6)" }} />
    </div>
  );
};

export type PenState = { x: number; y: number; lift: number; opacity: number; progress: number };

/** 抬笔离开的帧数(leave 之后) */
export const PEN_LEAVE = 14;
/** 排期用:一次「入画 → 画 → 离开」从 enter 到彻底消失的帧数 */
export const penDuration = (o: { enter: number; leave: number }) => o.leave + PEN_LEAVE - o.enter;

/**
 * 钢笔一笔:入画(从右下)→ 落笔 → 沿路径画 → 抬笔离开。返回 null = 不在画面里。
 * at(t) 给出路径上 t∈[0,1] 的点(bez / polyAt);progress 喂给 InkLine。
 */
export const penPose = (f: number, o: { enter: number; draw: [number, number]; leave: number; at: (t: number) => Pt; ease?: (t: number) => number }): PenState | null => {
  const [d0, d1] = o.draw;
  const start = o.at(0);
  const end = o.at(1);
  if (f < o.enter || f > o.leave + PEN_LEAVE) return null;
  if (f < d0) {
    const p = ramp(f, o.enter, d0, outCubic);
    return { x: lerp(start[0] + 520, start[0], p), y: lerp(start[1] + 420, start[1], p), lift: 1 - p, opacity: Math.min(1, (f - o.enter) / 4), progress: 0 };
  }
  if (f <= d1) {
    const t = ramp(f, d0, d1, o.ease ?? outCubic);
    const [x, y] = o.at(t);
    return { x, y, lift: 0, opacity: 1, progress: t };
  }
  const p = ramp(f, Math.max(d1, o.leave), o.leave + PEN_LEAVE, (t) => t * t * t);
  return { x: lerp(end[0], end[0] + 560, p), y: lerp(end[1], end[1] + 460, p), lift: Math.min(1, ramp(f, d1, d1 + 8)), opacity: 1 - ramp(f, o.leave + 8, o.leave + PEN_LEAVE), progress: 1 };
};

/** 多笔画的一笔:t0–t1 帧沿折线 pts 匀速画 */
export type Stroke = { t0: number; t1: number; pts: Pt[] };
/** 钢笔多笔画(落笔 → 画 → 抬笔挪到下一笔 → … → 抬笔离开);每一笔的墨线进度用 strokeProgress */
export const penMulti = (f: number, enter: number, strokes: Stroke[], leave: number): Omit<PenState, "progress"> | null => {
  if (f < enter || f > leave + 16) return null;
  const first = strokes[0].pts[0];
  if (f < strokes[0].t0) {
    const p = ramp(f, enter, strokes[0].t0, outCubic);
    return { x: lerp(first[0] + 520, first[0], p), y: lerp(first[1] + 420, first[1], p), lift: 1 - p, opacity: Math.min(1, (f - enter) / 4) };
  }
  for (let i = 0; i < strokes.length; i++) {
    const s = strokes[i];
    if (f <= s.t1) {
      const [x, y] = polyAt(s.pts, ramp(f, s.t0, s.t1));
      return { x, y, lift: 0, opacity: 1 };
    }
    const n = strokes[i + 1];
    if (n && f < n.t0) {
      const u = ramp(f, s.t1, n.t0, inOutCubic);
      const a = s.pts[s.pts.length - 1];
      const b = n.pts[0];
      return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), lift: 0.45 * Math.sin(Math.PI * u), opacity: 1 };
    }
  }
  const last = strokes[strokes.length - 1];
  const end = last.pts[last.pts.length - 1];
  const p = ramp(f, Math.max(last.t1, leave), leave + PEN_LEAVE, (t) => t * t * t);
  return { x: lerp(end[0], end[0] + 560, p), y: lerp(end[1], end[1] + 460, p), lift: Math.min(1, ramp(f, last.t1, last.t1 + 8)), opacity: 1 - ramp(f, leave + 8, leave + PEN_LEAVE) };
};
/** 某一笔此刻画到哪(0–1) */
export const strokeProgress = (f: number, s: Stroke) => ramp(f, s.t0, s.t1);

/** 一笔画的手绘圈:比一圈多一点,半径微微抖 */
export const loopPts = (cx: number, cy: number, rx: number, ry: number, start = -165, sweep = 385, n = 90): Pt[] =>
  Array.from({ length: n + 1 }).map((_, i) => {
    const t = i / n;
    const a = ((start + sweep * t) * Math.PI) / 180;
    const wob = 1 + 0.035 * Math.sin(t * 9.3) + 0.05 * t;
    return [cx + rx * wob * Math.cos(a), cy + ry * wob * Math.sin(a)];
  });
/** 问号的弯钩 + 竖(点另外一笔 dotPts) */
export const qPts = (x: number, y: number, s = 1): Pt[] => {
  const pts: Pt[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = ((205 - (250 * i) / 24) * Math.PI) / 180;
    pts.push([x + 17 * s * Math.cos(a), y - 14 * s - 17 * s * Math.sin(a)]);
  }
  const e = pts[pts.length - 1];
  pts.push([lerp(e[0], x, 0.6), y + 6 * s], [x, y + 18 * s]);
  return pts;
};
export const dotPts = (x: number, y: number): Pt[] => [
  [x - 1, y - 2],
  [x + 1.5, y + 2.5],
];
