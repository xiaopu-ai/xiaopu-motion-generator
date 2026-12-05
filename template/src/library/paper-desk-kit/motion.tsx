import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";

// =====================================================================
// paper-desk-kit · 素材动效(照 24 镜约 100 段入场逐帧实测)
// 八条硬规律:不回弹;时长看「角色 + 行程」不看尺寸;由后往前出场;错开出发、一起落定;首帧比触发词早约 2f;
// 几乎不退场;整屏慢推 / 慢拉;横向从右往左、纵向上浮落位。
// 用法:const m = useMotion; <div style={m(P.prop(at, {...}))}>…</div>
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 实测缓动( 第二节缓动对照表) */
export const EASE = {
  /** 滑入 / 横移:1−(1−t)^2.5(员工实测 52–58 / 81–84 / 95–97) */
  slide: (t: number) => 1 - Math.pow(1 - t, 2.5),
  /** 画外带速度进、标准信息单元(第一帧最快) */
  outCubic: Easing.out(Easing.cubic),
  /** 小标签上移、巨字缩小落位 */
  outQuad: Easing.out(Easing.quad),
  /** 画内静止起步的道具 / 窗口(CSS ease) */
  cssEase: Easing.bezier(0.25, 0.1, 0.25, 1),
  /** 长行程窗口、口播旁概念卡放大 */
  material: Easing.bezier(0.4, 0, 0.2, 1),
  /** 整屏推拉、换位 */
  camera: Easing.inOut(Easing.sin),
  /** 退场一律加速 */
  exit: Easing.in(Easing.cubic),
  expoIn: Easing.in(Easing.exp),
  /** 荧光笔(实测) */
  marker: Easing.bezier(0.37, 0.22, 0, 0.91),
};

type Ease = (t: number) => number;

/** 一段入场:从 from 的偏移状态走到终态(不回弹) */
export type Enter = {
  /** 开始帧(镜内) */
  at: number;
  /** 位移 / 缩放 / 旋转走完的帧数 */
  dur: number;
  ease?: Ease;
  /** 起始偏移:x / y 像素、s 缩放倍数、r 角度、blur 模糊 σ(px) */
  from?: { x?: number; y?: number; s?: number; r?: number; blur?: number };
  /** 终态:默认 x0 y0 s1 r0 */
  to?: { x?: number; y?: number; s?: number; r?: number };
  /** 透明度淡入帧数(线性);0 = 第一帧就不透明 */
  fade?: number;
  fadeEase?: Ease;
  /** 模糊归零的帧数(默认 = dur × 0.6,位移过半就清:先看清、后停稳) */
  blurDur?: number;
  /** 元素自己的基础变换(透视 / 固定倾角),写在最前面 */
  base?: string;
  origin?: string;
};

/** 一段退场:从终态加速离开(退场一律加速) */
export type Exit = {
  at: number;
  dur: number;
  ease?: Ease;
  to?: { x?: number; y?: number; s?: number; r?: number; blur?: number };
  /** 透明度在退场的后半段淡掉(帧数,0 = 不淡) */
  fade?: number;
};

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** 纯函数:给定当前帧,算入场(+ 可选退场)的 style */
export const motionStyle = (f: number, e: Enter, x?: Exit): React.CSSProperties => {
  const t = f - e.at;
  if (t < 0) return { opacity: 0, visibility: "hidden" };
  const p = interpolate(t, [0, Math.max(1, e.dur)], [0, 1], { ...clamp, easing: e.ease ?? EASE.outCubic });
  const fr = e.from ?? {};
  const to = e.to ?? {};
  let tx = lerp(fr.x ?? 0, to.x ?? 0, p);
  let ty = lerp(fr.y ?? 0, to.y ?? 0, p);
  let s = lerp(fr.s ?? to.s ?? 1, to.s ?? 1, p);
  let r = lerp(fr.r ?? to.r ?? 0, to.r ?? 0, p);
  const fade = e.fade ?? 12;
  let op = fade <= 0 ? 1 : interpolate(t, [0, fade], [0, 1], { ...clamp, easing: e.fadeEase ?? Easing.linear });
  const bd = e.blurDur ?? Math.max(1, Math.round(e.dur * 0.6));
  let blur = fr.blur ? interpolate(t, [0, bd], [fr.blur, 0], { ...clamp, easing: EASE.outQuad }) : 0;
  if (x && f >= x.at) {
    const q = interpolate(f - x.at, [0, Math.max(1, x.dur)], [0, 1], { ...clamp, easing: x.ease ?? EASE.exit });
    const xt = x.to ?? {};
    tx += (xt.x ?? 0) * q;
    ty += (xt.y ?? 0) * q;
    s *= lerp(1, xt.s ?? 1, q);
    r += (xt.r ?? 0) * q;
    blur += (xt.blur ?? 0) * q;
    if (x.fade) op *= interpolate(f - x.at, [x.dur - x.fade, x.dur], [1, 0], clamp);
  }
  const tf = `${e.base ?? ""} translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`.trim();
  return { opacity: op, transform: tf, transformOrigin: e.origin, filter: blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : undefined };
};

/** hook 版:const m = useMotion; style={m(P.label(20))} */
export const useMotion = () => {
  const f = useCurrentFrame();
  return (e: Enter, x?: Exit) => motionStyle(f, e, x);
};

/**
 * 按角色的入场预设(参数取  第二节实测中位):
 * 时长只看角色和行程,不看元素大小;都不回弹
 */
export const P = {
  /** 已经在画面里(切点就位):返回一个立即完成的入场 */
  present: (base?: string): Enter => ({ at: -999, dur: 1, fade: 0, base }),
  /** 锚点主体:切点附近短距离滑入,≤20f,slide 缓动,不模糊 */
  anchor: (at: number, o: { x?: number; y?: number; dur?: number; base?: string } = {}): Enter => ({
    at,
    dur: o.dur ?? 20,
    ease: EASE.slide,
    from: { x: o.x ?? 0, y: o.y ?? 60 },
    fade: 8,
    base: o.base,
  }),
  /** 标准信息单元(纸条 / 贴纸 / 段落 / 引用条):淡入 + 短位移 + 高斯模糊入,outCubic 30f,σ 位移过半就清 */
  unit: (at: number, o: { x?: number; y?: number; blur?: number; dur?: number; fade?: number; base?: string } = {}): Enter => ({
    at,
    dur: o.dur ?? 30,
    ease: EASE.outCubic,
    from: { x: o.x ?? 0, y: o.y ?? (o.x ? 0 : 90), blur: o.blur ?? 14 },
    blurDur: 16,
    fade: o.fade ?? 18,
    fadeEase: Easing.out(Easing.circle),
    base: o.base,
  }),
  /** 口播旁 / 画面上的概念卡:淡入 15f + 0.88→1 放大 + 横漂,material 18f,不模糊 */
  card: (at: number, o: { x?: number; dur?: number; base?: string; origin?: string } = {}): Enter => ({
    at,
    dur: o.dur ?? 18,
    ease: EASE.material,
    from: { s: 0.88, x: o.x ?? 36 },
    fade: 15,
    base: o.base,
    origin: o.origin,
  }),
  /** 纸桌上的道具 / 字组:画内起步 + 转正 + 1.15→1 缩小落位,css-ease 30f,淡入 10f,不模糊 */
  prop: (at: number, o: { x?: number; y?: number; r0?: number; r1?: number; s0?: number; dur?: number; base?: string; origin?: string } = {}): Enter => ({
    at,
    dur: o.dur ?? 30,
    ease: EASE.cssEase,
    from: { x: o.x ?? 120, y: o.y ?? 40, s: o.s0 ?? 1.15, r: o.r0 ?? 18 },
    to: { r: o.r1 ?? 0 },
    fade: 10,
    base: o.base,
    origin: o.origin,
  }),
  /** 大窗口 / 截图从下方升入:material 36f,开头 σ6 在 10f 内清 */
  window: (at: number, o: { y?: number; dur?: number; base?: string } = {}): Enter => ({
    at,
    dur: o.dur ?? 36,
    ease: EASE.material,
    from: { y: o.y ?? 320, blur: 6 },
    blurDur: 10,
    fade: 12,
    base: o.base,
  }),
  /** 画外飞入:带速度进画(第一帧最快),outCubic 26f,不带运动模糊 */
  flyIn: (at: number, o: { x?: number; y?: number; dur?: number; base?: string } = {}): Enter => ({
    at,
    dur: o.dur ?? 26,
    ease: EASE.outCubic,
    from: { x: o.x ?? 900, y: o.y ?? 0 },
    fade: 6,
    base: o.base,
  }),
  /** 小标签 / 胶囊 / 出处标签:原地上移 ≈4%H(outQuad 10f)+ 线性淡入 12f + 模糊入 18→0 */
  label: (at: number, o: { y?: number; blur?: number; base?: string; origin?: string } = {}): Enter => ({
    at,
    dur: 10,
    ease: EASE.outQuad,
    from: { y: o.y ?? 40, blur: o.blur ?? 18 },
    blurDur: 16,
    fade: 12,
    base: o.base,
    origin: o.origin,
  }),
  /** 巨型关键词「砸」:1.55→1 缩小落位(锚点画面中心附近)+ σ19 模糊,outQuad 20f,淡入 14f */
  slam: (at: number, o: { s0?: number; blur?: number; dur?: number; base?: string; origin?: string } = {}): Enter => ({
    at,
    dur: o.dur ?? 20,
    ease: EASE.outQuad,
    from: { s: o.s0 ?? 1.55, blur: o.blur ?? 19 },
    blurDur: 18,
    fade: 14,
    base: o.base,
    origin: o.origin,
  }),
  /** 分句标题式大字:切点就立住,只做 1.08→1 的轻缩小落位,不模糊 */
  title: (at: number, o: { base?: string; origin?: string } = {}): Enter => ({
    at,
    dur: 24,
    ease: EASE.cssEase,
    from: { s: 1.08 },
    fade: 10,
    base: o.base,
    origin: o.origin,
  }),
};

/** 退场预设(图形镜头之间才用;回口播一律硬切) */
export const X = {
  /** 整组加速上滑离场(inCubic),和下一镜重叠约 10f */
  up: (at: number, o: { dur?: number; dist?: number } = {}): Exit => ({ at, dur: o.dur ?? 18, to: { y: -(o.dist ?? 1150), blur: 6 }, fade: 6 }),
  /** 叠层绕画面中心放大约 2.2 倍穿出(expo-in 14f,不模糊) */
  through: (at: number, o: { dur?: number; s?: number } = {}): Exit => ({ at, dur: o.dur ?? 14, ease: EASE.expoIn, to: { s: o.s ?? 2.2 } }),
  /** 并列两卡往两侧分开(加速 + 淡出) */
  split: (at: number, dir: -1 | 1, o: { dur?: number } = {}): Exit => ({ at, dur: o.dur ?? 22, to: { x: dir * 900 }, fade: 10 }),
};

/** 定格段整屏慢推(camera 缓动:+5–9% / 70–100f) */
export const holdPush = (f: number, o: { from?: number; to?: number; dur?: number; at?: number } = {}) =>
  interpolate(f - (o.at ?? 0), [0, o.dur ?? 100], [o.from ?? 1, o.to ?? 1.06], { ...clamp, easing: EASE.camera });

/** 多元素场景的慢拉远揭示(如 1.25→1 / 90f,缩放中心画面中心) */
export const pullBack = (f: number, o: { from?: number; dur?: number; at?: number } = {}) =>
  interpolate(f - (o.at ?? 0), [0, o.dur ?? 90], [o.from ?? 1.25, 1], { ...clamp, easing: EASE.camera });

/** 切前强调:最后 len 帧加速推近 + 全屏模糊 0→5px(只升不降,直接硬切) */
export const preCut = (f: number, cut: number, o: { len?: number; amount?: number; blur?: number } = {}) => {
  const len = o.len ?? 10;
  const p = interpolate(f, [cut - len, cut], [0, 1], { ...clamp, easing: EASE.exit });
  return { scale: 1 + (o.amount ?? 0.06) * p, blur: (o.blur ?? 5) * p };
};

/** 压暗到空底:切前 dur 帧 ease-in 压暗,最后几帧掉得最快(22f) */
export const darken = (f: number, cut: number, o: { dur?: number } = {}) => interpolate(f, [cut - (o.dur ?? 22), cut], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });

/** 便捷组件:<Anim e={P.prop(12)}>…</Anim> */
export const Anim: React.FC<{ e: Enter; x?: Exit; style?: React.CSSProperties; children?: React.ReactNode }> = ({ e, x, style, children }) => {
  const f = useCurrentFrame();
  return <div style={{ ...style, ...motionStyle(f, e, x) }}>{children}</div>;
};
