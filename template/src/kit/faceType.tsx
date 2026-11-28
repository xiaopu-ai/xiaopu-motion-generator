/** 全画面文字组的进退场。时间单位均为帧，样式完全由传入帧号决定。 */
import type React from 'react';

const c01 = (n: number) => Math.max(0, Math.min(1, n));
const progress = (f: number, start: number, duration: number) => duration <= 0 ? Number(f >= start) : c01((f - start) / duration);
const layer: React.CSSProperties = {position: 'absolute', inset: 0};
const ORIGIN = '50% 41%';

/** 砸入：1.55 倍缩至原位、模糊消散，无回弹；origin 可传百分比或像素。 */
export const slamIn = (f: number, t0: number, d = 16, origin = ORIGIN): React.CSSProperties => {
  const k = progress(f, t0, d);
  const e = 1 - (1 - k) ** 2;
  return {...layer, transformOrigin: origin, transform: `scale(${1.55 - 0.55 * e})`, opacity: progress(f, t0, Math.min(12, d)), filter: k < 1 ? `blur(${(1 - e) * 19}px)` : undefined};
};

/** 墨迹式左至右显影，前缘保留柔软蒙版，完成后移除蒙版。 */
export const wipeIn = (f: number, t0: number, d = 16): React.CSSProperties => {
  const k = progress(f, t0, d);
  if (k >= 1) return {...layer};
  const p = -14 + (1 - (1 - k) ** 3) * 128;
  const mask = `linear-gradient(90deg, #000 0%, #000 ${p - 14}%, rgba(0,0,0,.35) ${p - 4}%, transparent ${p}%)`;
  return {...layer, opacity: k === 0 ? 0 : 1, WebkitMaskImage: mask, maskImage: mask};
};

/** 加速放大并淡出；入场与退场可分别放在内外层，避免 transform 相互覆盖。 */
export const exitOut = (f: number, t1: number, d = 8, origin = ORIGIN): React.CSSProperties => {
  const e = progress(f, t1, d) ** 3;
  return {...layer, transformOrigin: origin, transform: `scale(${1 + 0.14 * e})`, opacity: 1 - e};
};
