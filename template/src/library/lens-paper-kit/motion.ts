// lens-paper-kit · 动效工具:参数来自两条参考片 30fps 实测 + 人工修正(元素从画边由大缩回、停稳后继续慢动)
// 依据: 第九节(硬出 + 上浮、串行、不回弹、镜头分段推拉、切前全静)
import { Easing, interpolate } from "remotion";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** 硬出后的上浮、横滑(25 / 50 / 75% 用时约 11 / 24 / 43%) */
export const rise = (t: number) => 1 - (1 - t) ** 2.5;
/** 物件长大摆正、拖选框、人物升入 */
export const cssEase = Easing.bezier(0.25, 0.1, 0.25, 1);
/** 镜头推拉、整张纸推走、照片横移:两头慢 */
export const camEase = Easing.inOut(Easing.cubic);
export const outQuad = Easing.out(Easing.quad);
export const outQuart = Easing.out(Easing.poly(4));
export const inQuad = Easing.in(Easing.quad);
export const lin = (t: number) => t;
/** 0–1 进度 */
/** 进度 0–1。改了时间线以后 a、b 可能挤到一起甚至倒过来(两个都跟着字走的锚点),这时当成一步到位,不让 interpolate 报错 */
export const prog = (f: number, a: number, b: number, e: (t: number) => number = lin) => (b <= a ? (f >= b ? 1 : 0) : interpolate(f, [a, b], [0, 1], { ...clamp, easing: e }));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** 标准入场:1 帧硬出 + 上浮(巨字 72 / 20;标签 60 / 18;小字、数字 32 / 12)。不淡入、不模糊、不回弹 */
export const popRise = (f: number, start: number, dist = 60, dur = 18) => ({ opacity: f >= start ? 1 : 0, y: interpolate(f, [start, start + dur], [dist, 0], { ...clamp, easing: rise }) });
/** 「图」的入场(照片、物件、纸条):淡入 + 由虚到清 + 短位移。字不用这个 */
export const fadeFocus = (f: number, start: number, o: { dur?: number; dx?: number; dy?: number; blur?: number; fade?: number } = {}) => {
  const { dur = 18, dx = 0, dy = 50, blur = 8, fade = 14 } = o;
  const t = prog(f, start, start + dur, outQuad);
  return { opacity: prog(f, start, start + fade), x: dx * (1 - t), y: dy * (1 - t), blur: blur * (1 - prog(f, start, start + Math.round(dur * 0.7))) };
};
/** 有姿态的物件:硬出在 0.71 倍、歪着,33 帧长大摆正 */
export const propSettle = (f: number, start: number, o: { dur?: number; s0?: number; r0?: number; dx?: number; dy?: number } = {}) => {
  const { dur = 33, s0 = 0.71, r0 = 24, dx = 80, dy = 0 } = o;
  const t = prog(f, start, start + dur, cssEase);
  return { opacity: f >= start ? 1 : 0, s: mix(s0, 1, t), r: r0 * (1 - t), x: dx * (1 - t), y: dy * (1 - t) };
};
/** 匀速擦出(荧光笔、色块跟着那半句走):返回 0–1 */
export const sweep = (f: number, start: number, end: number) => prog(f, start, end);
/** 镜头:一段一段带缓动的推拉,段和段之间停住。segs = [起帧, 止帧, 这一段结束时的缩放] */
export const camera = (f: number, s0: number, segs: [number, number, number][]) => {
  let s = s0;
  for (const [a, b, to] of segs) {
    if (f <= a) break;
    s = mix(s, to, prog(f, a, b, camEase));
  }
  return s;
};
/** 失焦换版:虚 14 帧(先快后慢)→ at 那一帧换内容 → 清 10 帧。返回模糊 px */
export const defocus = (f: number, at: number, max = 22) => (f < at ? max * prog(f, at - 14, at, outQuad) : max * (1 - prog(f, at, at + 10, cssEase)));

// ───── 看过开场样片后的修正:元素要「活」
/** 砸进来:从画边方向、由大缩回到位,快入缓出(out quart);头几帧带一点虚。dx / dy = 起点相对终点的偏移(朝画外) */
export const slamIn = (f: number, start: number, o: { dur?: number; s0?: number; dx?: number; dy?: number; blur?: number } = {}) => {
  const { dur = 22, s0 = 1.35, dx = 0, dy = 0, blur = 8 } = o;
  const t = prog(f, start, start + dur, outQuart);
  return { opacity: prog(f, start - 1, start + 2), s: mix(s0, 1, t), x: dx * (1 - t), y: dy * (1 - t), blur: blur * (1 - prog(f, start, start + 7)) };
};
/** 停稳以后不死:极慢的放大(每秒 rate),从 from 那一帧起算 */
export const drift = (f: number, from: number, rate = 0.005) => 1 + (Math.max(0, f - from) / 30) * rate;

/** 某句口播第一个字 / 最后一个字落在整片第几帧(切点用「这句开口前 3 帧」时取 S0,别写死第一个字是什么——改稿加了开头的连接词就会指错) */

/** 按字取帧:传进每句的 [字, 整片帧号] 表(scripts/timeline.py 导出的逐字帧号),得到
 *  W(句, 字, 第几次) = 这个字出现的那一帧(找不到直接报错);S0(句) = 句首字;SE(句) = 句末字 */
export const wordFrames = (WORDS: Record<string, [string, number][]>) => {
  const W = (seg: string, ch: string, nth = 0) => {
    const hit = (WORDS[seg] ?? []).filter(([c]) => c.includes(ch));
    if (!hit[nth]) throw new Error(`W("${seg}", "${ch}", ${nth}):这句里没有第 ${nth + 1} 个「${ch}」`);
    return hit[nth][1];
  };
  const S0 = (seg: string) => WORDS[seg][0][1];
  const SE = (seg: string) => WORDS[seg][WORDS[seg].length - 1][1];
  return { W, S0, SE };
};
