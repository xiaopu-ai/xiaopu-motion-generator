/** 帧驱动运动：五种入场、加速退场、慢漂、数值变形及明暗切换。 */
import React from 'react';
import {exitOut, slamIn, wipeIn} from './faceType';

export {exitOut, slamIn, wipeIn} from './faceType';
const c01 = (t: number) => Math.min(1, Math.max(0, t));
const progress = (f: number, t: number, d: number) => d <= 0 ? Number(f >= t) : c01((f - t) / d);
const layer: React.CSSProperties = {position: 'absolute', inset: 0};
export const ease3o = (k: number) => 1 - (1 - c01(k)) ** 3;
export const easeIO = (k: number) => {
  const t = c01(k);
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
};

/** t0 起 d 帧，由 a 平滑改变到 b；d=0 时在 t0 直接切换。 */
export const morph = (f: number, t0: number, d: number, a: number, b: number) => a + (b - a) * easeIO(progress(f, t0, d));

export const infoIn = (f: number, t0: number, d = 18): React.CSSProperties => {
  const e = ease3o(progress(f, t0, d));
  const blur = progress(f, t0, Math.min(10, d));
  return {...layer, transform: `translateY(${(1 - e) * 56}px)`, opacity: progress(f, t0, Math.min(8, d)), filter: blur < 1 ? `blur(${(1 - blur) * 12}px)` : undefined};
};

export const popIn = (f: number, t0: number, origin = '50% 50%', d = 8): React.CSSProperties => {
  const k = progress(f, t0, d);
  const s = k < 0.6 ? 0.55 + 0.53 * ease3o(k / 0.6) : 1.08 - 0.08 * ease3o((k - 0.6) / 0.4);
  return {...layer, transformOrigin: origin, transform: `scale(${s})`, opacity: progress(f, t0, Math.min(2, d))};
};

/** times 应按时间升序；每次切换 d 帧，在密集切换时从当时亮度继续过渡。 */
export const lit = (f: number, times: readonly number[], startOn: boolean, d = 12) => {
  let from = startOn ? 1 : 0;
  let target = from;
  let previous = Number.NEGATIVE_INFINITY;
  for (const t of times) {
    if (f < t) break;
    if (Number.isFinite(previous)) from += (target - from) * easeIO(progress(t, previous, d));
    target = 1 - target;
    previous = t;
  }
  return Number.isFinite(previous) ? from + (target - from) * easeIO(progress(f, previous, d)) : from;
};

/** 落定后缓慢右漂，默认最多 18px；out 时冻结，避免退场中心继续移动。 */
export const slowDrift = (f: number, settled: number, speed = 0.2, maxFrames = 90, out?: number) =>
  Math.min(Math.max(0, maxFrames), Math.max(0, (out === undefined ? f : Math.min(f, out)) - settled)) * speed;

export type Enter = 'slam' | 'wipe' | 'info' | 'pop' | 'hard';
export type GroupProps = {
  f: number;
  t: number;
  out?: number;
  enter?: Enter;
  d?: number;
  origin?: string;
  drift?: number | false;
  driftFrames?: number;
  children: React.ReactNode;
};

/** 一组物件共同进退场。slam 比 t 提前 4 帧开始；其余方式从 t 开始。 */
export const G: React.FC<GroupProps> = ({f, t, out, enter = 'info', d, origin, drift = 0.2, driftFrames = 90, children}) => {
  const t0 = enter === 'slam' ? t - 4 : t;
  if (f < t0 || (out !== undefined && f >= out + 7)) return null;
  const duration = d ?? (enter === 'hard' ? 0 : enter === 'pop' ? 8 : enter === 'info' ? 18 : 16);
  const style = out !== undefined && f >= out
    ? exitOut(f, out, 7, origin)
    : enter === 'slam' ? slamIn(f, t0, duration, origin)
    : enter === 'wipe' ? wipeIn(f, t0, duration)
    : enter === 'info' ? infoIn(f, t0, duration)
    : enter === 'pop' ? popIn(f, t0, origin, duration)
    : layer;
  const dx = drift === false ? 0 : slowDrift(f, t0 + duration, drift, driftFrames, out);
  return <div style={style}><div style={{...layer, transform: dx ? `translateX(${dx}px)` : undefined}}>{children}</div></div>;
};
