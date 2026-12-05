import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, Easing } from "remotion";
import { StaticNoise, WindowLight, noiseUrl } from "../paper-desk-kit";
import { sweepProgress } from "../block-sweep/BlockSweep";
import { InkPrintTitle } from "../ink-print-title/InkPrintTitle";
import { BP_FONT, INK, alpha, clamp, outCubic, useBP } from "./theme";
import { ramp } from "./math";

// =====================================================================
// blueprint-kit · 纸和油墨(原 world.tsx + DE-common / B-common 的印刷件)
// 印 / 画在纸上的东西:正片叠底、没有投影。浮在纸上方的东西(窗口、纸条、钢笔)在 float.tsx / pen.tsx。
// =====================================================================

// ─── 油墨滤镜 ────────────────────────────────────────────────────────────
/** 每个场景放一次(BlueprintStage 已经放了)。四个滤镜见 theme.ts 的 INK */
export const InkDefs: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <defs>
      <filter id="bp-ink-rough" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="7" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G" result="d" />
        <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="3" result="m" />
        <feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 5.3" result="mm" />
        <feComposite in="d" in2="mm" operator="in" />
      </filter>
      <filter id="bp-ink-solid" x="-3%" y="-3%" width="106%" height="106%">
        <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="5" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" xChannelSelector="R" yChannelSelector="G" result="d" />
        <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="9" result="m" />
        <feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -9 7.35" result="mm" />
        <feComposite in="d" in2="mm" operator="in" />
      </filter>
      {/* 墨线专用:作用区按画面坐标给死(纯水平 / 竖直的线外框高度为 0,按外框算会被整条裁掉) */}
      <filter id="bp-ink-line" filterUnits="userSpaceOnUse" x="-4000" y="-4000" width="12000" height="12000">
        <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="11" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id="bp-ink-edge" x="-5%" y="-10%" width="110%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="11" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
);

// ─── 纸 ──────────────────────────────────────────────────────────────────
/** 网格纸的 background(两层 2px 线);ox / oy = 网格相位(镜头移动时跟着走) */
export const gridBackground = (cell = 64, ox = 0, oy = 0) =>
  `linear-gradient(rgba(0,0,0,.11) 2px, transparent 2px) ${ox}px ${oy}px/${cell}px ${cell}px, linear-gradient(90deg, rgba(0,0,0,.11) 2px, transparent 2px) ${ox}px ${oy}px/${cell}px ${cell}px`;
/** 纸纤维噪点(1920×1080 平铺) */
export const fiberUrl = () => noiseUrl(1920, 1080, 7, 0.05, 1.1, 0.065);

/** 一张网格纸(静止镜头 / 风格帧用;镜头会动的整片用 BlueprintStage,它自己画跟着走的纸) */
export const Sheet: React.FC<{ w?: number; h?: number; cell?: number; ox?: number; oy?: number }> = ({ w = 1920, h = 1080, cell = 64, ox = 0, oy = 0 }) => {
  const c = useBP();
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, background: c.paper }}>
      <div style={{ position: "absolute", inset: 0, background: gridBackground(cell, ox, oy) }} />
      <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${fiberUrl()})`, backgroundSize: "1920px 1080px", backgroundPosition: `${ox}px ${oy}px`, mixBlendMode: "multiply", opacity: 0.9 }} />
    </div>
  );
};

/** 窗光:只压纸(放在 paper 层和 float 层之间),光从右上来 */
export const PaperLight: React.FC<{ strength?: number; corners?: number }> = ({ strength = 0.45, corners = 0.2 }) => <WindowLight strength={strength} corners={corners} />;
/** 屏幕最上面:暗角 .20 + 静态颗粒 */
export const ScreenFinish: React.FC<{ vignette?: number; grain?: number }> = ({ vignette = 0.2, grain = 0.02 }) => (
  <>
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 70% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,${vignette}) 100%)`, pointerEvents: "none" }} />
    <StaticNoise amount={grain} seed={77} sigma={0.8} />
  </>
);

// ─── 印上去 ──────────────────────────────────────────────────────────────
/** 油墨印的帧数 */
export const PRINT_FRAMES = 6;
/** 油墨印:从 1.15 倍微虚落到 1(6 帧);at 之前 visible = false */
export const printIn = (f: number, at: number, frames = PRINT_FRAMES) => {
  const p = interpolate(f, [at, at + frames], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  return { visible: f >= at, style: { opacity: Math.min(1, p * 2), transform: `scale(${1 + (1 - p) * 0.15})`, filter: p < 1 ? `blur(${(1 - p) * 6}px)` : undefined } as React.CSSProperties };
};
/** 印上去的一块(任意内容);origin = 落定的缩放中心 */
export const Printed: React.FC<{ at?: number; x: number; y: number; origin?: string; children: React.ReactNode; style?: React.CSSProperties }> = ({ at = -999, x, y, origin = "50% 50%", children, style }) => {
  const f = useCurrentFrame();
  const p = printIn(f, at);
  if (!p.visible) return null;
  return <div style={{ position: "absolute", left: x, top: y, transformOrigin: origin, ...p.style, ...style }}>{children}</div>;
};

// ─── 实心油墨块(「大模型」那种中心部件)────────────────────────────────────
export const InkBlock: React.FC<{ x: number; y: number; w?: number; h?: number; label?: string; labelSize?: number; dim?: number; color?: string }> = ({ x, y, w = 480, h = 300, label = "LLM", labelSize, dim = 1, color }) => {
  const c = useBP();
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: dim, mixBlendMode: "multiply" }}>
      <div style={{ position: "absolute", inset: 0, background: color ?? c.ink, borderRadius: 6, filter: INK.solid }} />
      <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: labelSize ?? h * 0.36, letterSpacing: -2, color: c.paper, filter: INK.edge }}>{label}</div>
    </div>
  );
};

// ─── 一个词:印上 + 强调色块从字后扫过(Term / SplitTerm 的中文都是它)──────────────────
/** sweepAt 不给 = 不扫(给一个很早的帧 = 已经扫完、停在色块上) */
export const SweepWord: React.FC<{ text: string; size: number; sweepAt?: number; color?: string; origin?: string }> = ({ text, size, sweepAt, color, origin = "50% 50%" }) => {
  const f = useCurrentFrame();
  const c = useBP();
  const p = sweepAt == null ? 0 : sweepProgress(f, sweepAt, 11);
  const pad = size * 0.16;
  return (
    <span style={{ position: "relative", display: "inline-block", padding: `0 ${pad}px`, margin: `0 ${-pad}px` }}>
      {p > 0 ? <span style={{ position: "absolute", left: 0, top: size * 0.08, bottom: size * 0.02, width: `${p * 100}%`, background: c.accent, filter: INK.edge }} /> : null}
      <span style={{ position: "relative", display: "inline-block", transform: "scaleX(.86)", transformOrigin: origin, color: p > 0.55 ? c.paper : (color ?? c.ink), fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: size, lineHeight: 1.1, whiteSpace: "nowrap", filter: INK.edge }}>{text}</span>
    </span>
  );
};

/** 编号 + 一小段墨线(零件号) */
const NumMark: React.FC<{ num: string; size: number; grey?: boolean; justify?: React.CSSProperties["justifyContent"]; style?: React.CSSProperties }> = ({ num, size, grey, justify = "flex-start", style }) => {
  const c = useBP();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, justifyContent: justify, marginBottom: size * 0.12, ...style }}>
      <span style={{ fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: size * 0.36, color: grey ? alpha(c.ink, 0.34) : c.accent, letterSpacing: 1 }}>{num}</span>
      <span style={{ width: size * 0.9, height: 2.5, background: grey ? alpha(c.ink, 0.25) : c.ink, opacity: 0.8 }} />
    </div>
  );
};

// ─── 部件名:编号 + 中文 + 英文缩写(新词强调色块扫过一次)────────────────────────
export type TermState = "new" | "lit" | "dim" | "grey";
export const Term: React.FC<{
  x: number;
  y: number;
  /** 零件号「01」–「12」(强调色) */
  num?: string;
  zh: string;
  en?: string;
  size?: number;
  /** new = 第一次出现、色块扫过;lit = 常态;dim = 讲过的旧部件(40%);grey = 还没讲到 */
  state?: TermState;
  /** 色块从字后扫过的帧(state=new 时) */
  sweepAt?: number;
  align?: "left" | "right" | "center";
  enBelow?: boolean;
}> = ({ x, y, num, zh, en, size = 64, state = "lit", sweepAt = -999, align = "left", enBelow = false }) => {
  const c = useBP();
  const grey = state === "grey";
  const ink = grey ? alpha(c.ink, 0.34) : c.ink;
  const tx = align === "right" ? "-100%" : align === "center" ? "-50%" : "0";
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translateX(${tx})`, opacity: state === "dim" ? 0.4 : 1, mixBlendMode: "multiply", textAlign: align }}>
      {num ? <NumMark num={num} size={size} grey={grey} justify={align === "right" ? "flex-end" : align === "center" ? "center" : "flex-start"} /> : null}
      <div style={{ display: "flex", flexDirection: enBelow ? "column" : "row", alignItems: enBelow ? (align === "right" ? "flex-end" : "flex-start") : "baseline", gap: enBelow ? 2 : size * 0.3 }}>
        <SweepWord text={zh} size={size} sweepAt={state === "new" ? sweepAt : undefined} color={ink} origin={align === "right" ? "100% 50%" : "0 50%"} />
        {en ? <span style={{ fontFamily: BP_FONT.mono, fontWeight: 700, fontSize: size * 0.48, color: ink, whiteSpace: "nowrap", filter: INK.edge }}>{en}</span> : null}
      </div>
    </div>
  );
};

/** 分成两半的词条(「开源 / 闭源」「满血 / 蒸馏」;哪半先念哪半先印):编号在上居中,两半各自印上、各自扫色块 */
export const SplitTerm: React.FC<{ cx: number; y: number; num: string; left: string; right: string; leftAt: number; rightAt: number; leftSweep?: number; rightSweep?: number; size?: number; opacity?: number }> = ({ cx, y, num, left, right, leftAt, rightAt, leftSweep, rightSweep, size = 64, opacity = 1 }) => {
  const f = useCurrentFrame();
  const c = useBP();
  const a = printIn(f, leftAt);
  const b = printIn(f, rightAt);
  if (!a.visible && !b.visible) return null;
  const slash = printIn(f, Math.min(leftAt, rightAt) + 3);
  const first = leftAt <= rightAt ? a : b;
  return (
    <div style={{ position: "absolute", left: cx, top: y, transform: "translateX(-50%)", opacity, mixBlendMode: "multiply", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <NumMark num={num} size={size} style={{ opacity: first.visible ? (first.style.opacity as number) : 0 }} />
      <div style={{ display: "flex", alignItems: "baseline", gap: size * 0.28 }}>
        <span style={{ display: "inline-block", visibility: a.visible ? "visible" : "hidden", ...a.style }}>
          <SweepWord text={left} size={size} sweepAt={leftSweep} />
        </span>
        <span style={{ fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: size * 0.8, color: alpha(c.ink, 0.55), visibility: slash.visible ? "visible" : "hidden", ...slash.style }}>/</span>
        <span style={{ display: "inline-block", visibility: b.visible ? "visible" : "hidden", ...b.style }}>
          <SweepWord text={right} size={size} sweepAt={rightSweep} />
        </span>
      </div>
    </div>
  );
};

/** 灰词条:还没讲到 / 下期预告的词(38% 墨 + 虚线下划线);at = 印上的帧,sink = 往下沉几 px(「看不懂」那一沉) */
export const GreyChip: React.FC<{ x: number; y: number; text: string; mono?: boolean; size?: number; at?: number; sink?: number; style?: React.CSSProperties }> = ({ x, y, text, mono, size, at = -999, sink = 0, style }) => {
  const f = useCurrentFrame();
  const c = useBP();
  const p = printIn(f, at);
  if (!p.visible) return null;
  const fs = size ?? (mono ? 72 : 80);
  return (
    <div style={{ position: "absolute", left: x, top: y + sink, transformOrigin: "0 50%", mixBlendMode: "multiply", ...p.style, ...style }}>
      <div style={{ display: "inline-block" }}>
        <div style={{ fontFamily: mono ? BP_FONT.mono : BP_FONT.serif, fontWeight: mono ? 800 : 900, fontSize: fs, color: alpha(c.ink, 0.38), transform: mono ? undefined : "scaleX(.86)", transformOrigin: "0 50%", whiteSpace: "nowrap", filter: INK.edge, lineHeight: 1.1 }}>{text}</div>
        <div style={{ marginTop: 8, borderTop: `3px dashed ${alpha(c.ink, 0.3)}`, width: mono ? "100%" : "86%" }} />
      </div>
    </div>
  );
};

// ─── 墨线(钢笔画的)──────────────────────────────────────────────────────
/** 一条墨线(坐标 = 所在层的坐标);progress 0→1 画出;arrow = 终点的开口箭头;dash 给了就是虚线(虚线不能按 progress 画,用 RevealX 包) */
export const InkLine: React.FC<{ d: string; progress?: number; width?: number; color?: string; arrow?: { x: number; y: number; angle: number }; dash?: string; opacity?: number }> = ({ d, progress = 1, width = 3, color, arrow, dash, opacity = 1 }) => {
  const c = useBP();
  const col = color ?? c.ink;
  const s = 15;
  const wing = (k: number) => {
    const a = ((arrow!.angle + k) * Math.PI) / 180;
    return `${arrow!.x - s * Math.cos(a)} ${arrow!.y - s * Math.sin(a)}`;
  };
  return (
    <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity, mixBlendMode: "multiply" }} width={1} height={1}>
      <g filter={INK.line}>
        <path d={d} fill="none" stroke={col} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={dash ?? "1 1"} strokeDashoffset={dash ? undefined : 1 - progress} />
        {arrow && progress >= 0.97 ? <path d={`M ${wing(-30)} L ${arrow.x} ${arrow.y} L ${wing(30)}`} fill="none" stroke={col} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" /> : null}
      </g>
    </svg>
  );
};

/** 按 x 从左往右露出里面的东西(虚墨线的「画出」:dash 线用 dashoffset 画不出进度) */
export const RevealX: React.FC<{ x: number; width?: number; opacity?: number; children: React.ReactNode }> = ({ x, width = 1920, opacity = 1, children }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width, height: "100%", opacity, clipPath: `inset(-2000px ${Math.max(0, width - x)}px -2000px -2000px)` }}>{children}</div>
);

/** 一条带 n 个刻度的长墨线(全片进度尺):progress 跟钢笔走,笔尖经过的刻度才出现;刻度号从左往右 01…n */
export const TickLine: React.FC<{ x0: number; x1: number; y: number; progress: number; ticks?: number; width?: number; label?: (i: number) => string }> = ({ x0, x1, y, progress, ticks = 12, width = 3.2, label = (i) => String(i + 1).padStart(2, "0") }) => {
  const c = useBP();
  if (progress <= 0) return null;
  const len = Math.abs(x1 - x0);
  return (
    <>
      <InkLine d={`M ${x0} ${y} L ${x1} ${y}`} progress={progress} width={width} />
      {Array.from({ length: ticks }).map((_, i) => {
        const s = (i + 0.5) / ticks;
        if (progress < s) return null;
        const x = x0 + (x1 - x0) * s;
        const fromLeft = x1 >= x0 ? i : ticks - 1 - i;
        return (
          <div key={i} style={{ position: "absolute", left: x - 1.5, top: y - 14, mixBlendMode: "multiply", opacity: Math.min(1, ((progress - s) * len) / 30) }}>
            <div style={{ width: 3, height: 28, background: c.ink, filter: INK.edge }} />
            <div style={{ position: "absolute", left: -20, top: 40, width: 40, textAlign: "center", fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: 20, color: c.accent }}>{label(fromLeft)}</div>
          </div>
        );
      })}
    </>
  );
};

/** 竖向切口:纸条沿竖线裂开之前,先压出一道虚墨线(4 帧画下,fadeAt 起 6 帧淡掉) */
export const CutMark: React.FC<{ x: number; y0: number; y1: number; at: number; fadeAt: number }> = ({ x, y0, y1, at, fadeAt }) => {
  const f = useCurrentFrame();
  const c = useBP();
  if (f < at || f > fadeAt + 6) return null;
  const p = ramp(f, at, at + 4, outCubic);
  return (
    <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", mixBlendMode: "multiply", opacity: 0.75 * (1 - ramp(f, fadeAt, fadeAt + 6)) }}>
      <path d={`M ${x} ${y0} L ${x} ${y0 + (y1 - y0) * p}`} stroke={c.ink} strokeWidth={2.4} strokeDasharray="5 6" strokeLinecap="round" filter={INK.line} />
    </svg>
  );
};

// ─── 推进以后的「盒子」:一圈墨线 + 左上标签 ─────────────────────────────────────
/** 油墨块推进到 ~2.5 倍以后换成它(在屏幕坐标里按当前尺寸重画,别放大带滤镜的块) */
export const InkFrame: React.FC<{ r: { x: number; y: number; w: number; h: number }; border?: number; opacity?: number; tab?: string; tabOpacity?: number; tabStyle?: React.CSSProperties }> = ({ r, border = 7, opacity = 1, tab, tabOpacity = 1, tabStyle }) => {
  const c = useBP();
  return (
    <>
      <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, border: `${border}px solid ${c.ink}`, borderRadius: 10, boxSizing: "border-box", mixBlendMode: "multiply", filter: INK.edge, opacity }} />
      {tab && tabOpacity > 0.001 ? (
        <div style={{ position: "absolute", left: r.x - 3, top: r.y - 54, ...tabStyle }}>
          <div style={{ height: 58, padding: "0 22px", background: c.ink, borderRadius: "8px 8px 0 0", display: "flex", alignItems: "center", fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: 32, color: c.paper, mixBlendMode: "multiply", filter: INK.edge, opacity: tabOpacity * opacity }}>{tab}</div>
        </div>
      ) : null}
    </>
  );
};

/** 贴在纸条 / 块上的黑色小签 */
export const InkTag: React.FC<{ text: string; size?: number; style?: React.CSSProperties }> = ({ text, size = 24, style }) => {
  const c = useBP();
  return <div style={{ display: "inline-flex", alignItems: "center", height: size * 1.7, padding: `0 ${size * 0.6}px`, background: c.ink, borderRadius: 4, fontFamily: BP_FONT.ui, fontWeight: 700, fontSize: size, color: c.paper, whiteSpace: "nowrap", filter: INK.edge, ...style }}>{text}</div>;
};

/** 强调色对号(手画,一笔,9 帧) */
export const BlueCheck: React.FC<{ x: number; y: number; size?: number; at: number; opacity?: number }> = ({ x, y, size = 56, at, opacity = 1 }) => {
  const f = useCurrentFrame();
  const c = useBP();
  const p = ramp(f, at, at + 9, outCubic);
  if (p <= 0) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: "absolute", left: x, top: y, overflow: "visible", mixBlendMode: "multiply", opacity }}>
      <path d="M 6 54 L 38 86 L 96 10" fill="none" stroke={c.accent} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} filter={INK.edge} />
    </svg>
  );
};

/** 描框:框线 6 帧从左往右画出(截图里圈词;界面里用 ui 色时传 color)。
 *  框线是元素外面一圈 box-shadow,裁切四边都要留出 width + 4 的余量:早先右边的裁切画完停在元素边上(0%),
 * 正好把右侧那圈描边裁掉,所有描框的右边线都是断的 */
export const BlueBox: React.FC<{ at: number; x: number; y: number; w: number; h: number; width?: number; radius?: number; until?: number; color?: string }> = ({ at, x, y, w, h, width = 3, radius = 6, until = 1e9, color }) => {
  const f = useCurrentFrame();
  const c = useBP();
  if (f < at || f >= until) return null;
  const p = ramp(f, at, at + 6, outCubic);
  const m = width + 4;
  // 右边的裁切量(px):p = 0 时把整框(连左边余量)裁掉,p = 1 时退到右边线外 m px
  const right = (1 - p) * (w + 2 * m) - m;
  return <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: radius, boxShadow: `0 0 0 ${width}px ${color ?? c.accent}`, clipPath: `inset(-${m}px ${right.toFixed(2)}px -${m}px -${m}px)` }} />;
};

/** 印在纸上的墨线开关(on 0–1:开 = 强调色底,关 = 灰圈) */
export const InkToggle: React.FC<{ on: number; w?: number; h?: number }> = ({ on, w = 112, h = 58 }) => {
  const c = useBP();
  const k = h - 14;
  const kx = 7 + (w - 14 - k) * on;
  return (
    <div style={{ position: "relative", width: w, height: h, mixBlendMode: "multiply" }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: h / 2, border: `4px solid ${alpha(c.ink, 0.42 * (1 - on))}`, background: alpha(c.accent, on), boxSizing: "border-box", filter: INK.edge }} />
      <div style={{ position: "absolute", left: kx, top: 7, width: k, height: k, borderRadius: k / 2, background: on > 0.5 ? c.paper : alpha(c.ink, 0.42), filter: INK.edge }} />
    </div>
  );
};

/** D-DIN 数字等宽排(D-DIN 本身是比例数字,滚动会抖) */
export const DinText: React.FC<{ text: string; size: number; color?: string; digitW?: number; style?: React.CSSProperties }> = ({ text, size, color, digitW = 0.54, style }) => {
  const c = useBP();
  return (
    <span style={{ display: "inline-flex", alignItems: "baseline", fontFamily: BP_FONT.num, fontWeight: 700, fontSize: size, color: color ?? c.ink, lineHeight: 1, whiteSpace: "nowrap", ...style }}>
      {[...text].map((ch, i) => (
        <span key={i} style={{ display: "inline-block", width: /[0-9]/.test(ch) ? `${digitW}em` : ch === " " ? "0.26em" : undefined, textAlign: "center" }}>
          {ch === " " ? " " : ch}
        </span>
      ))}
    </span>
  );
};

// ─── 章节标头:印在区域左上角(章节卡是图纸的一部分,不是另一张卡)────────────────────
/** 「01」开始砸的帧之后 8 帧印章节名 */
export const CHAPTER_HEAD_TITLE = 8;
/** 排期用:从开始砸到章节名印完的帧数(章节名还要再停够 1.5 s) */
export const chapterHeadDuration = () => CHAPTER_HEAD_TITLE + PRINT_FRAMES;
/** at = 「01」开始砸的帧;dimAt 之后整组压到 35%,给本章内容让位 */
export const ChapterHead: React.FC<{ num: string; title: string; at: number; dimAt?: number; x?: number; y?: number }> = ({ num, title, at, dimAt, x = 110, y = 54 }) => {
  const f = useCurrentFrame();
  const c = useBP();
  if (f < at - 1) return null;
  const dim = dimAt == null ? 1 : interpolate(f, [dimAt, dimAt + 12], [1, 0.35], clamp);
  const t = printIn(f, at + CHAPTER_HEAD_TITLE);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: dim }}>
      <div style={{ position: "relative", width: 300, height: 200 }}>
        <InkPrintTitle text={num} at={at} ink={c.ink} plate={c.accent} fontFamily='"Bebas Neue"' fontSize={236} lineHeight={0.86} letterSpacing={-4} offset={[9, 7]} offsetFrom={[34, 22]} transformOrigin="20% 70%" />
      </div>
      {t.visible ? (
        <div style={{ position: "absolute", left: 206, top: 104, transformOrigin: "0 50%", ...t.style }}>
          <span style={{ display: "inline-block", fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: 78, color: c.ink, transform: "scaleX(.86)", transformOrigin: "0 50%", whiteSpace: "nowrap", mixBlendMode: "multiply", filter: INK.edge }}>{title}</span>
        </div>
      ) : null}
    </div>
  );
};
