// editorial-typekit · 入场 / 缓出 / 换章推近
// 动效层:
// 参数照约 100 段入场逐帧实测:
//   · 不回弹;快入缓出(out-quart);标准信息单元 20–24 帧走到位,头几帧带一点虚;
//   · 字、标签从离它最近的画边方向进来,同时由大缩回(1.25–1.7 → 1);巨字 / 大数字「砸」:1.55 → 1,12–24 帧;
//   · 页面 / 卡片从下面落进来(短行程、几乎不缩放);细线、圈、荧光笔不进这一层(它们自己有描画 / 擦出);
//   · 停稳以后不死:水平慢漂每秒 6 px(v1 的缩放慢长会让字来回闪,见 In 里的注释);
//   · 同一拍出来的几样:错开出发(5 帧)、一起停稳。
// 用法:<In at={帧} kind="text" ax={x} ay={y}>…</In>;at 之前不渲染(和原来的「f >= N ? … : null」等价)。
// v3:快入缓出 → 缓入缓出(起步慢、落定慢),
//   行程收到原来的 1/3–2/5、起始缩放 1.03–1.12、首帧虚化减半;中途要撤的元素用 out 缓出(10 帧),不再一下消失。
import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outQuart = Easing.out(Easing.poly(4));

/** 停稳后慢长的总开关(排查来回闪动用:0 = 关) */
export const LIVE = 1;
/** 落定后怎么「不死」:zoom = CSS zoom 慢长;slide = 水平慢漂;none = 钉住(排查来回闪动用) */
export const DRIFT = "slide" as "zoom" | "slide" | "none";

export type Kind = "text" | "big" | "num" | "label" | "page" | "line" | "anchor" | "over";
type Preset = { dur: number; dist: number; s0: number; blur: number; ease: (t: number) => number; from?: "d" | "c"; fade?: number };
// 每一类的出场参数(时长 = 到位帧数;dist = 行程 px;s0 = 起始缩放;blur = 首帧模糊 px;fade = 不透明度几帧到 1,0 = 第一帧就实)
// v2:out-quart 头 25% 时间就走完 68% 行程,读起来像「弹」进来;
// 改 out-cubic(头 25% 走 58%),时长普遍多 2–4 帧,起始缩放收一点(实拍上的字 1.8 → 1.6、巨字 1.45 → 1.38)
/** 缓入缓出:起步慢、中段走、落定慢(Material 标准曲线) */
export const EASE_IO = Easing.bezier(0.4, 0, 0.2, 1);
export const PRESET: Record<Kind, Preset> = {
  text: { dur: 22, dist: 34, s0: 1.06, blur: 4, ease: EASE_IO, fade: 8 }, // 标准字 / 一行 / 批注 / 来源条:从近边轻轻滑进来 + 略大缩回
  big: { dur: 22, dist: 18, s0: 1.12, blur: 6, ease: EASE_IO, fade: 8 }, // 巨字:原地略大缩回,行程很短
  num: { dur: 20, dist: 0, s0: 1.14, blur: 6, ease: EASE_IO, from: "c", fade: 7 }, // 大数字:原地 1.14 → 1
  label: { dur: 20, dist: 28, s0: 1.06, blur: 4, ease: EASE_IO, fade: 8 }, // 标签 / 纸签
  page: { dur: 24, dist: 56, s0: 1.02, blur: 2, ease: EASE_IO, from: "d", fade: 4 }, // 原文页 / 卡片 / 截图:从下面落定
  line: { dur: 10, dist: 0, s0: 1, blur: 0, ease: EASE_IO, from: "c" }, // 细线 / 弧线 / 括号:只淡入
  anchor: { dur: 18, dist: 16, s0: 1.03, blur: 0, ease: EASE_IO, fade: 0 }, // 切点就该在的主体字:切进来第一帧已经在、已经在动
  over: { dur: 24, dist: 60, s0: 1.12, blur: 6, ease: EASE_IO, fade: 8 }, // 压在实拍 / 视频上的字
};
/** 缓出的帧数 */
export const OUT_D = 10;

/** out = 从这一帧开始缓出(OUT_D 帧淡掉,顺着漂的方向再走一小段);不传 = 一直留到切镜 */
export const In: React.FC<{ at: number; kind?: Kind; dur?: number; ax?: number; ay?: number; from?: "l" | "r" | "u" | "d" | "c"; live?: number; out?: number; children: React.ReactNode }> = ({ at, kind = "text", dur, ax = 960, ay = 540, from, live = 0.005, out, children }) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  if (out !== undefined && f >= out + OUT_D) return null;
  const q = out === undefined ? 0 : interpolate(f, [out, out + OUT_D], [0, 1], { ...clamp, easing: EASE_IO });
  const P = PRESET[kind];
  const D = dur ?? P.dur;
  const p = interpolate(f, [at, at + D], [0, 1], { ...clamp, easing: P.ease });
  const dir = from ?? P.from ?? (ax < 960 ? "l" : "r");
  const dx = dir === "l" ? -P.dist : dir === "r" ? P.dist : 0;
  const dy = dir === "u" ? -P.dist : dir === "d" ? P.dist : 0;
  const settle = Math.min(6, Math.max(0, f - at - D) / 30); // 慢长最多 6 秒(+3%),跨好几镜的元素不越长越大
  const s = P.s0 + (1 - P.s0) * p;
  const fd = P.fade ?? Math.min(7, D);
  const o = fd <= 0 ? 1 : interpolate(f, [at, at + fd], [0, 1], clamp);
  const b = P.blur * (1 - interpolate(f, [at, at + Math.max(4, Math.round(D * 0.35))], [0, 1], clamp));
  const entering = p < 1 || o < 1;
  // 落定后「不死」用水平慢漂(DRIFT = "slide",每帧 0.2 px、封顶 6 秒),不缩放。实测:
  //   · transform 每帧放大 0.017%:Chrome 每隔约 9 帧换一次栅格,字单独跳一帧又跳回来(Y04 每 9 帧一次,幅度 2.1);加 will-change 只压到 0.6;
  //   · CSS zoom 慢长:每帧按小数字号重排,字形偶尔在两个像素位置之间来回取整(整片还剩约一半,S11 模型列表、B01 两行字最明显);
  //   · 水平慢漂:S11 / Y04 / B01 三段 0 处来回跳,逐帧差均匀(模型列表中位 0.585、90 分位 0.601);竖直方向不漂(基线按整像素取整,一跳一跳)。
  const z = entering || DRIFT !== "zoom" ? 1 : 1 + settle * live * LIVE;
  // 横漂:顺着入场方向继续往前飘(左边来的往右、右边来的往左,其余往右),每帧 0.2 px、只走水平(竖直方向字的基线按整像素取整,会一跳一跳)
  const hx = entering || DRIFT !== "slide" ? 0 : (dir === "r" ? -1 : 1) * 6 * settle * (live / 0.005) * LIVE;
  // 缓出:淡掉 + 顺着漂的方向再走 14 px + 略缩
  const qx = q > 0 ? (dir === "r" ? -1 : 1) * 14 * q : 0;
  const tf = entering ? `translate(${(dx * (1 - p)).toFixed(2)}px, ${(dy * (1 - p)).toFixed(2)}px) scale(${s.toFixed(5)})` : q > 0 ? `translateX(${(hx + qx).toFixed(3)}px) scale(${(1 - 0.02 * q).toFixed(5)})` : hx ? `translateX(${hx.toFixed(3)}px)` : undefined;
  return (
    <div style={{ position: "absolute", left: ax * (1 - z), top: ay * (1 - z), width: 1920, height: 1080, transform: tf, transformOrigin: `${ax}px ${ay}px`, opacity: o * (1 - q), filter: b > 0.25 ? `blur(${b.toFixed(2)}px)` : undefined }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, zoom: z }}>{children}</div>
    </div>
  );
};

/** 章节最后一镜:切前加速推近 + 全屏模糊 0 → 5px(参考片「切前强调」,10 帧,只升不降),带着速度冲进下一章 */
export const PunchOut: React.FC<{ to: number; len?: number; children: React.ReactNode }> = ({ to, len = 10, children }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [to - len, to], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: p > 0 ? `scale(${(1 + 0.16 * p).toFixed(4)})` : undefined, transformOrigin: "50% 50%", filter: p > 0.02 ? `blur(${(5 * p).toFixed(2)}px)` : undefined }}>
      {children}
    </div>
  );
};

/** 章节卡 / 小节卡第一镜:接住上一镜的 PunchOut——切进来时还大一点、虚一点,12 帧落定(章节卡「本身有入场动势」) */
export const PunchIn: React.FC<{ from: number; len?: number; children: React.ReactNode }> = ({ from, len = 12, children }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [from, from + len], [0, 1], { ...clamp, easing: outQuart });
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: p < 1 ? `scale(${(1.12 - 0.12 * p).toFixed(4)})` : undefined, transformOrigin: "50% 50%", filter: p < 0.96 ? `blur(${(5 * (1 - p)).toFixed(2)}px)` : undefined }}>
      {children}
    </div>
  );
};
