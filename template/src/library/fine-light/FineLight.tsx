import React from "react";
import { AbsoluteFill, Easing, random, useCurrentFrame } from "remotion";

// =====================================================================
// fine-light · 细光语言
// 小而亮的光点 / 十字星芒 / 横向细光线 / 少量光尘 / 沿圆角矩形跑的描光
// 原则:光有明确形状和出处,白色芯 + 窄彩色余光;不用大团模糊光斑、不用带重力的火花
// 全部帧驱动:组件只吃 g(当前帧)和 at(触发帧),同帧必同图
// =====================================================================

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = Easing.bezier(0.22, 1, 0.36, 1);

/** 极光色(可换成品牌色) */
export const AURORA_STOPS = ["#68d4ff", "#906cff", "#ff5fb5", "#ffb153", "#59e3b7"];

/** 各光效默认寿命(帧),排期用 */
export const FINE_LIGHT_LIFE = { glint: 14, streak: 16, motes: 26 } as const;
export const fineLightDuration = (kind: keyof typeof FINE_LIGHT_LIFE) => FINE_LIGHT_LIFE[kind];

/** 光点:白色芯 + 紧致彩色辉光;stretch 沿运动方向拉长(速度感),rot 为运动方向(弧度) */
export const Point: React.FC<{ x: number; y: number; color: string; r?: number; a?: number; stretch?: number; rot?: number }> = ({ x, y, color, r = 6, a = 1, stretch = 1, rot = 0 }) => {
  if (a <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, opacity: a, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: -r * 4.5, top: -r * 4.5, width: r * 9, height: r * 9, borderRadius: 999, background: `radial-gradient(circle, ${color}66 0%, ${color}22 30%, ${color}08 55%, transparent 70%)` }} />
      <div style={{ position: "absolute", left: -r, top: -r, width: r * 2, height: r * 2, borderRadius: 999, background: "#fff", transform: `rotate(${rot}rad) scale(${stretch}, ${1 / Math.sqrt(stretch)})`, boxShadow: `0 0 ${r * 0.7}px ${r * 0.25}px #fff, 0 0 ${r * 1.8}px ${r * 0.5}px ${color}` }} />
    </div>
  );
};

/** 十字星芒:横长竖短,出现即最亮,随后收窄变暗(撞击 / 落点 / 点亮) */
export const Glint: React.FC<{ x: number; y: number; g: number; at: number; color: string; size?: number; life?: number }> = ({ x, y, g, at, color, size = 1, life = FINE_LIGHT_LIFE.glint }) => {
  const d = g - at;
  if (d < 0 || d > life) return null;
  const p = easeOut(d / life);
  const a = (1 - d / life) ** 1.5;
  const L = 150 * size * (0.6 + 0.4 * p);
  const V = L * 0.3;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, opacity: a, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: -L, top: -0.75, width: L * 2, height: 1.5, background: `linear-gradient(90deg, transparent, ${color}aa 30%, #fff 50%, ${color}aa 70%, transparent)` }} />
      <div style={{ position: "absolute", left: -L * 0.7, top: -4, width: L * 1.4, height: 8, background: `linear-gradient(90deg, transparent, ${color}30 35%, ${color}55 50%, ${color}30 65%, transparent)`, filter: "blur(2px)" }} />
      <div style={{ position: "absolute", left: -0.75, top: -V, width: 1.5, height: V * 2, background: "linear-gradient(180deg, transparent, #fff 50%, transparent)" }} />
      <div style={{ position: "absolute", left: -3.5 * size, top: -3.5 * size, width: 7 * size, height: 7 * size, borderRadius: 9, background: "#fff", boxShadow: `0 0 ${8 * size}px ${2 * size}px ${color}` }} />
    </div>
  );
};

/** 横向细光线(变形镜头式):极细亮线 + 很窄的彩色余光,向两侧展开后消失(落版 / 面板落下 / 提醒弹出) */
export const Streak: React.FC<{ x: number; y: number; g: number; at: number; color?: string; w?: number; grow?: number; life?: number; band?: string; a?: number }> = ({ x, y, g, at, color = "#d8e6ff", w = 420, grow = 60, life = FINE_LIGHT_LIFE.streak, band, a = 1 }) => {
  const d = g - at;
  if (d < 0 || d > life) return null;
  const k = (1 - d / life) ** 1.4 * a;
  const half = w + d * grow;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, opacity: k, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: -half, top: -1, width: half * 2, height: 2, background: `linear-gradient(90deg, transparent, ${color} 22%, #ffffff 50%, ${color} 78%, transparent)` }} />
      <div style={{ position: "absolute", left: -half * 0.85, top: -7, width: half * 1.7, height: 14, background: band ?? `linear-gradient(90deg, transparent, ${color}33 30%, ${color}55 50%, ${color}33 70%, transparent)`, filter: "blur(3px)" }} />
    </div>
  );
};

/** 光尘:少量极小光点,向外飘散、减速、熄灭(替代带重力的火花) */
export const Motes: React.FC<{ x: number; y: number; g: number; at: number; color: string; seed: string; n?: number; spread?: number; life?: number; flat?: number }> = ({ x, y, g, at, color, seed, n = 9, spread = 1, life = FINE_LIGHT_LIFE.motes, flat = 0.7 }) => {
  const d = g - at;
  if (d < 0 || d > life) return null;
  const p = 1 - Math.pow(1 - d / life, 2.4);
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const ang = random(`${seed}a${i}`) * Math.PI * 2;
        const dist = (26 + random(`${seed}d${i}`) * 38) * spread;
        const s = 1.2 + random(`${seed}s${i}`) * 1.3;
        const tw = 0.65 + 0.35 * Math.sin(d * 0.9 + i * 2.1);
        return <div key={i} style={{ position: "absolute", left: x + Math.cos(ang) * dist * p - s, top: y + Math.sin(ang) * dist * p * flat - s, width: s * 2, height: s * 2, borderRadius: 9, background: "#fff", boxShadow: `0 0 4px 1px ${color}`, opacity: (1 - d / life) * tw, pointerEvents: "none" }} />;
      })}
    </>
  );
};

/**
 * 描光:两个光点从圆角矩形底边正中向两侧跑,绕过下圆角、沿侧边上行,身后留下细亮边。
 * 放在目标元素同一坐标系(左上角对齐,w/h/r 与元素一致);p 0→1 为跑动进度,lit 为已点亮边的亮度。
 */
export const EdgeRun: React.FC<{ w: number; h: number; r: number; p: number; color: string; a?: number; lit?: number; width?: number }> = ({ w, h, r, p, color, a = 1, lit = 0.5, width = 1.5 }) => {
  if (a <= 0 || p <= 0) return null;
  const bottom = w / 2 - r;
  const arc = (Math.PI / 2) * r;
  const side = h - r;
  const total = bottom + arc + side;
  const s = total * clamp(p);
  const at = (q: number) => {
    if (q <= bottom) return { x: w / 2 + q, y: h };
    if (q <= bottom + arc) {
      const t = (q - bottom) / r;
      return { x: w - r + r * Math.sin(t), y: h - r + r * Math.cos(t) };
    }
    return { x: w, y: h - r - (q - bottom - arc) };
  };
  const pts: { x: number; y: number }[] = [];
  const steps = 40;
  for (let i = 0; i <= steps; i++) pts.push(at((s * i) / steps));
  const dR = pts.map((q, i) => `${i ? "L" : "M"}${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");
  const dL = pts.map((q, i) => `${i ? "L" : "M"}${(w - q.x).toFixed(1)},${q.y.toFixed(1)}`).join(" ");
  const head = pts[pts.length - 1];
  const headA = 1 - clamp((p - 0.85) / 0.15);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, opacity: a, pointerEvents: "none" }}>
      <svg width={w} height={h + 2} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <path d={dR} stroke={color} strokeWidth={width * 3} strokeOpacity={0.14 * lit} fill="none" strokeLinecap="round" />
        <path d={dL} stroke={color} strokeWidth={width * 3} strokeOpacity={0.14 * lit} fill="none" strokeLinecap="round" />
        <path d={dR} stroke="#fff" strokeWidth={width} strokeOpacity={0.85 * lit} fill="none" strokeLinecap="round" />
        <path d={dL} stroke="#fff" strokeWidth={width} strokeOpacity={0.85 * lit} fill="none" strokeLinecap="round" />
      </svg>
      <Point x={head.x} y={head.y} color={color} r={3.2} a={headA} />
      <Point x={w - head.x} y={head.y} color={color} r={3.2} a={headA} />
    </div>
  );
};

/** 细拖尾:按轨迹函数采样前几帧的位置画一串收尖的线段(配合 Point 做"会跑的光") */
export const Trail: React.FC<{ g: number; path: (g: number) => { x: number; y: number } | null; color: string; n?: number; step?: number; width?: number }> = ({ g, path, color, n = 8, step = 0.6, width = 3.6 }) => (
  <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
    {Array.from({ length: n }).map((_, k) => {
      const a0 = path(g - k * step);
      const a1 = path(g - (k + 1) * step);
      if (!a0 || !a1) return null;
      return <line key={k} x1={a0.x} y1={a0.y} x2={a1.x} y2={a1.y} stroke={color} strokeWidth={Math.max(0.4, width - k * (width / n))} strokeOpacity={0.75 * (1 - k / n) ** 2} strokeLinecap="round" />;
    })}
  </svg>
);

// ---------------------------------------------------------------------
// demo:圆角卡片被描亮 → 光点弹跳落地出星芒和光尘 → 横向细光收尾
// ---------------------------------------------------------------------
export const FineLightDemo: React.FC = () => {
  const g = useCurrentFrame();
  const card = { x: 660, y: 120, w: 600, h: 150, r: 34 };
  const hits = [60, 75, 90];
  const pts = [
    { x: 700, y: 760 },
    { x: 960, y: 820 },
    { x: 1220, y: 760 },
  ];
  const top = { x: 960, y: card.y + card.h };
  const path = (t: number) => {
    if (t < 45 || t > 100) return null;
    let prev = top;
    let t0 = 45;
    for (let i = 0; i < hits.length; i++) {
      if (t <= hits[i]) {
        const u = (t - t0) / (hits[i] - t0);
        const q = 0.3 * u + 0.7 * u * u;
        return { x: prev.x + (pts[i].x - prev.x) * u, y: prev.y + (pts[i].y - prev.y) * q };
      }
      prev = pts[i];
      t0 = hits[i];
    }
    return null;
  };
  const orb = path(g);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(80% 60% at 50% 0%, #0b0d16, #020205)" }}>
      <div style={{ position: "absolute", left: card.x, top: card.y, width: card.w, height: card.h, borderRadius: `0 0 ${card.r}px ${card.r}px`, background: "#000" }}>
        <EdgeRun w={card.w} h={card.h} r={card.r} p={clamp((g - 12) / 24)} color="#bcd4ff" lit={0.4 + 0.6 * Math.exp(-Math.max(0, g - 36) / 12)} />
      </div>
      <Glint x={960} y={card.y + card.h} g={g} at={12} color="#cfe0ff" size={1.2} />
      <Streak x={960} y={card.y + card.h} g={g} at={12} color="#cfe0ff" w={260} grow={30} life={22} />
      {orb ? (
        <>
          <Trail g={g} path={path} color={AURORA_STOPS[2]} />
          <Point x={orb.x} y={orb.y} color={AURORA_STOPS[2]} />
        </>
      ) : null}
      {hits.map((h, i) => (
        <React.Fragment key={h}>
          <Glint x={pts[i].x} y={pts[i].y} g={g} at={h} color={AURORA_STOPS[i]} size={0.8} />
          <Motes x={pts[i].x} y={pts[i].y} g={g} at={h} color={AURORA_STOPS[i]} seed={`fl${i}`} />
        </React.Fragment>
      ))}
      <Streak x={960} y={540} g={g} at={104} w={520} grow={90} life={20} band={`linear-gradient(90deg, transparent, ${AURORA_STOPS.map((c) => c + "40").join(", ")}, transparent)`} />
    </AbsoluteFill>
  );
};
export const FINE_LIGHT_DEMO_DURATION = 130;
