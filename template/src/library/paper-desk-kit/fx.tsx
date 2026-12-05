import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

// =====================================================================
// paper-desk-kit · 投影 / 发光 token + 卡片 / 景深 / 荧光笔 / 转场
// 参数全部来自 第 6、7、10、11、12 节实测(Chrome 回测过)
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ss = (x: number) => {
  const t = Math.min(Math.max(x, 0), 1);
  return t * t * (3 - 2 * t);
};

/** 投影:全部单层、光从右上(投影偏左下)、不透明度 0.40–0.56 ——"实物摆在桌上"的关键 */
export const SHADOW = {
  /** 概念卡 / 窗口卡 / 纸条(纸底和口播上通用) */
  card: "-28px 48px 30px 0 rgba(0,0,0,.40)",
  /** 卡片标题栏压在卡身上 */
  titlebar: "0 15px 20px 0 rgba(0,0,0,.43)",
  /** 圆形 / 图标块 */
  disc: "-16px 31px 37px 6px rgba(0,0,0,.46)",
  /** 扁胶囊 / 标签条 */
  capsule: "-9px 28px 70px 0 rgba(0,0,0,.56)",
 /** 屏幕底上的窗口 / 卡片 / 气泡,柔、两层 */
  screen: "-4px 8px 12px -4px rgba(0,0,0,.12), -18px 34px 54px -14px rgba(0,0,0,.16)",
  /** 纸桌底上的屏幕窗口(比 screen 更贴桌,比 card 轻) */
  winPaper: "-6px 10px 12px -3px rgba(0,0,0,.20), -24px 44px 56px -14px rgba(0,0,0,.26)",
  /** Dock(两种底通用) */
  dock: "-8px 22px 36px -10px rgba(0,0,0,.20)",
} as const;

/** 发光:标题字两段外发光(σ≈5 + σ≈26);颜色参数化(Astra 蓝字用 112,149,230) */
export const titleGlow = (rgb = "255,255,255") => `0 0 11px rgba(${rgb},.27), 0 0 53px rgba(${rgb},.51)`;

/** 标题框角点光点:19px 方形核 + 两层蓝雾 */
export const CornerDot: React.FC<{ x: number; y: number; opacity?: number; color?: string }> = ({ x, y, opacity = 1, color = "#8CBDF8" }) => (
  <div
    style={{
      position: "absolute",
      left: x - 9.5,
      top: y - 9.5,
      width: 19,
      height: 19,
      background: color,
      filter: "blur(1.5px)",
      opacity,
      boxShadow: "0 0 8px 2px rgba(120,170,245,.55), 0 0 30px 6px rgba(80,120,220,.18)",
    }}
  />
);

/** 标题栏图标(Safari 样式,照参考片 199s 概念卡原帧):侧栏、前进后退、地址栏胶囊、加号、标签页 */
const Chrome: React.FC<{ h: number }> = ({ h }) => {
  const u = h / 32; // 以 32px 高标题栏为基准缩放
  const ic = { stroke: "#6E6E6E", strokeWidth: 1.6 * u, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <>
      <svg width={20 * u} height={16 * u} viewBox="0 0 20 16" style={{ marginLeft: 10 * u }}>
        <rect x="2" y="2" width="16" height="12" rx="2" {...ic} strokeWidth={1.4} />
        <line x1="7.5" y1="2" x2="7.5" y2="14" {...ic} strokeWidth={1.4} />
      </svg>
      <svg width={12 * u} height={16 * u} viewBox="0 0 12 16" style={{ marginLeft: 8 * u }}>
        <polyline points="8,3 3,8 8,13" {...ic} strokeWidth={1.6} />
      </svg>
      <svg width={12 * u} height={16 * u} viewBox="0 0 12 16">
        <polyline points="4,3 9,8 4,13" {...ic} strokeWidth={1.6} />
      </svg>
      <div style={{ flex: 1, display: "flex", justifyContent: "center" }}>
        <div style={{ width: "62%", height: 15 * u, borderRadius: 8 * u, background: "linear-gradient(180deg,#E2E2E2,#E9E9E9)" }} />
      </div>
      <svg width={14 * u} height={14 * u} viewBox="0 0 14 14" style={{ marginRight: 10 * u }}>
        <line x1="7" y1="2" x2="7" y2="12" {...ic} strokeWidth={1.6} />
        <line x1="2" y1="7" x2="12" y2="7" {...ic} strokeWidth={1.6} />
      </svg>
      <svg width={16 * u} height={16 * u} viewBox="0 0 16 16" style={{ marginRight: 12 * u }}>
        <rect x="5" y="2" width="9" height="9" rx="2" {...ic} strokeWidth={1.4} />
        <path d="M11 13.5 H4 a2 2 0 0 1 -2 -2 V5" {...ic} strokeWidth={1.4} />
      </svg>
    </>
  );
};

/** 概念卡 / 窗口卡:直角卡身(微弯板渐变)+ Safari 样式白色标题栏 + 实测投影 */
export const WindowCard: React.FC<{
  width: number;
  height: number;
  titleBarHeight?: number;
  style?: React.CSSProperties;
  bodyStyle?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({ width, height, titleBarHeight = 32, style, bodyStyle, children }) => {
  const h = titleBarHeight;
  return (
    <div style={{ position: "relative", width, height, boxShadow: SHADOW.card, ...style }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          overflow: "hidden",
          background: "linear-gradient(180deg,#B0B0B0 0%,#D8D8D8 52%,#AFAFAF 100%)",
          boxShadow: "inset 2px 0 0 rgba(255,255,255,.18), inset 0 -2px 0 rgba(255,255,255,.18)",
          ...bodyStyle,
        }}
      >
        <div style={{ position: "absolute", left: 0, right: 0, top: h, bottom: 0 }}>{children}</div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: h,
          background: "linear-gradient(180deg,#F4F4F4 0%,#E4E4E4 100%)",
          borderBottom: "1px solid #ECECEC",
          borderRadius: 5,
          boxShadow: SHADOW.titlebar,
          display: "flex",
          alignItems: "center",
          paddingLeft: h * 0.36,
        }}
      >
        {["#EC3D3A", "#F2A43A", "#35C44A"].map((c) => (
          <div key={c} style={{ width: h * 0.3, height: h * 0.3, borderRadius: "50%", background: c, marginRight: h * 0.12 }} />
        ))}
        <Chrome h={h} />
      </div>
    </div>
  );
};

/** 左右边缘景深:中间约 800px(32%–68%)清晰,两侧 σ→2px;同一内容渲两份叠放 */
export const EdgeDof: React.FC<{ children: React.ReactNode; blur?: number; band?: [number, number] }> = ({ children, blur = 2, band = [32, 68] }) => (
  <AbsoluteFill>
    <AbsoluteFill style={{ WebkitMaskImage: `linear-gradient(90deg, transparent 0%, #000 ${band[0]}%, #000 ${band[1]}%, transparent 100%)` }}>{children}</AbsoluteFill>
    <AbsoluteFill style={{ filter: `blur(${blur}px)`, WebkitMaskImage: `linear-gradient(90deg, #000 0%, transparent ${band[0]}%, transparent ${band[1]}%, #000 100%)` }}>{children}</AbsoluteFill>
  </AbsoluteFill>
);

/** 由虚到实入场:20 帧,前 4 帧保持模糊,σ 3.5→0.8;可带从右滑入 */
export const BlurIn: React.FC<{ at: number; children: React.ReactNode; slide?: number; frames?: number; style?: React.CSSProperties }> = ({ at, children, slide = 0, frames = 20, style }) => {
  const f = useCurrentFrame() - at;
  if (f < 0) return null;
  const sigma = interpolate(f, [0, 4, frames], [3.5, 3.2, 0.8], clamp);
  const settle = interpolate(f, [frames, frames + 10], [0.8, 0], clamp); // 定住后回到清晰(边缘景深交给 EdgeDof)
  const p = ss(f / frames);
  return (
    <div style={{ ...style, filter: `blur(${f < frames ? sigma : settle}px)`, opacity: Math.min(1, f / 3), transform: `translateX(${(1 - p) * slide}px)` }}>
      {children}
    </div>
  );
};

/** 荧光笔:不透明实色块,11 帧左→右扫(实测前缘关键帧,比标准缓动准),前缘 45px 羽化,上下边硬 */
const HL_KEY = [0, 0.06, 0.12, 0.2, 0.32, 0.48, 0.62, 0.77, 0.85, 0.93, 0.98, 1];
export const Highlighter: React.FC<{ at: number; x: number; y: number; width: number; height: number; color?: string; feather?: number }> = ({
  at,
  x,
  y,
  width,
  height,
  color = "#D09F00",
  feather = 45,
}) => {
  const f = useCurrentFrame() - at;
  if (f < 0) return null;
  const p = interpolate(f, HL_KEY.map((_, i) => i), HL_KEY, clamp);
  const done = p >= 1;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        height,
        width: done ? width : width * p + (p > 0 ? feather / 2 : 0),
        background: color,
        WebkitMaskImage: done ? undefined : `linear-gradient(90deg,#000 calc(100% - ${feather}px),transparent)`,
      }}
    />
  );
};

/**
 * 去色提亮溶解(参考片招牌转场,19 帧):出画层去色到约 65%;入画层先 darken 混合压上去(亮处先变纸),再普通溶解。
 * 用法:在同一个父层里放 <DesatDissolve at={转场起帧} outgoing={…} incoming={…} />;叠卡不参与,放在它外面。
 */
export const DesatDissolve: React.FC<{ at: number; outgoing: React.ReactNode; incoming: React.ReactNode; desat?: number; frames?: number }> = ({
  at,
  outgoing,
  incoming,
  desat = 0.35,
  frames = 19,
}) => {
  const k = useCurrentFrame() - at;
  if (k < 0) return <AbsoluteFill>{outgoing}</AbsoluteFill>;
  if (k >= frames) return <AbsoluteFill>{incoming}</AbsoluteFill>;
  const s = frames / 19;
  return (
    <AbsoluteFill style={{ isolation: "isolate" }}>
      <AbsoluteFill style={{ filter: `saturate(${1 - desat * ss(k / (11.4 * s))})` }}>{outgoing}</AbsoluteFill>
      <AbsoluteFill style={{ mixBlendMode: "darken", opacity: ss((k - 2 * s) / (9 * s)) }}>{incoming}</AbsoluteFill>
      <AbsoluteFill style={{ opacity: ss((k - 4 * s) / (13 * s)) }}>{incoming}</AbsoluteFill>
    </AbsoluteFill>
  );
};
