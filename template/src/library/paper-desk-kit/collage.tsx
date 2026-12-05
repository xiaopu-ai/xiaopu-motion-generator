import React, { useId } from "react";
import { AbsoluteFill, Img } from "remotion";
import { noiseUrl } from "./texture";

// =====================================================================
// paper-desk-kit · 拼贴类组件(照参考片原片:网格纸金句卡 / 撕边纸条、网点巨字「关键级」「全才」、手写弧线版数据、四角选框)
// 截帧:、typo-keyword-1.png;原片 worker 6s、45s
// =====================================================================

/** 网格纸底:浅灰纸 + 64px 灰色网格 + 纸张噪点 + 柔和暗角(照 mat-grid-paper-emp-1) */
export const GridPaperBg: React.FC<{ cell?: number; tone?: string; scale?: number; origin?: string }> = ({ cell = 64, tone = "#E7E6E2", scale = 1, origin = "50% 50%" }) => (
  <AbsoluteFill style={{ background: tone, overflow: "hidden" }}>
    <AbsoluteFill style={{ transform: `scale(${scale})`, transformOrigin: origin }}>
      <AbsoluteFill
        style={{
          background: `linear-gradient(rgba(0,0,0,.11) 2px, transparent 2px) 0 0/${cell}px ${cell}px, linear-gradient(90deg, rgba(0,0,0,.11) 2px, transparent 2px) 0 0/${cell}px ${cell}px, ${tone}`,
        }}
      />
      <Img src={noiseUrl(1920, 1080, 7, 0.05, 1.1, 0.065)} style={{ position: "absolute", inset: 0, width: 1920, height: 1080, maxWidth: "none", mixBlendMode: "multiply", opacity: 0.9 }} />
    </AbsoluteFill>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 70% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,.20) 100%)" }} />
  </AbsoluteFill>
);

/**
 * 手绘线(马克笔):SVG path + 湍流位移做出手抖;progress 0→1 按笔画长度画出。
 * 坐标系 = 传入的 w × h;arrow 在终点画一个箭头
 */
export const HandPath: React.FC<{
  d: string;
  w: number;
  h: number;
  x?: number;
  y?: number;
  progress?: number;
  color?: string;
  width?: number;
  rough?: number;
  seed?: number;
  arrow?: { x: number; y: number; angle: number; size?: number };
  style?: React.CSSProperties;
}> = ({ d, w, h, x = 0, y = 0, progress = 1, color = "#1E1E1E", width = 8, rough = 4, seed = 3, arrow, style }) => {
  const id = `hp${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const a = arrow;
  const s = a?.size ?? width * 3.2;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", left: x, top: y, overflow: "visible", ...style }}>
      <defs>
        <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed={seed} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={rough} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <g filter={`url(#${id})`}>
        <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - progress} opacity={0.92} />
        {a && progress >= 0.98 ? (
          <path
            d={`M ${a.x - s * Math.cos(((a.angle - 28) * Math.PI) / 180)} ${a.y - s * Math.sin(((a.angle - 28) * Math.PI) / 180)} L ${a.x} ${a.y} L ${a.x - s * Math.cos(((a.angle + 28) * Math.PI) / 180)} ${a.y - s * Math.sin(((a.angle + 28) * Math.PI) / 180)}`}
            fill="none"
            stroke={color}
            strokeWidth={width}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.92}
          />
        ) : null}
      </g>
    </svg>
  );
};

/**
 * 网点巨字(照「关键级」「全才」):字形里铺深色网点,底色偏灰,外加实测投影。
 * squeeze = 横向压缩比例;dot = 网点间距(px)
 */
export const HalftoneWord: React.FC<{
  text: string;
  fontFamily?: string;
  fontWeight?: number;
  fontSize: number;
  squeeze?: number;
  letterSpacing?: number;
  base?: string;
  ink?: string;
  dot?: number;
  shadow?: string;
  style?: React.CSSProperties;
}> = ({ text, fontFamily = '"Noto Sans SC"', fontWeight = 700, fontSize, squeeze = 0.62, letterSpacing = 0, base = "#5A5A5A", ink = "#1B1B1B", dot = 6, shadow = "drop-shadow(-12px 20px 16px rgba(0,0,0,.42))", style }) => (
  <div style={{ display: "inline-block", filter: shadow, ...style }}>
    <span
      style={{
        display: "inline-block",
        fontFamily,
        fontWeight,
        fontSize,
        lineHeight: 1,
        letterSpacing,
        whiteSpace: "nowrap",
        transform: `scaleX(${squeeze})`,
        transformOrigin: "0 50%",
        background: `radial-gradient(circle, ${ink} 0 ${dot * 0.3}px, transparent ${dot * 0.36}px) 0 0/${dot}px ${dot}px, ${base}`,
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        color: "transparent",
      }}
    >
      {text}
    </span>
  </div>
);

/** 撕边纸条(照网格纸金句卡):白纸条 + 左右锯齿撕边 + 投影,里面放字 */
export const TornStrip: React.FC<{ children: React.ReactNode; x: number; y: number; rotate?: number; padding?: string; background?: string; style?: React.CSSProperties }> = ({
  children,
  x,
  y,
  rotate = 0,
  padding = "18px 54px",
  background = "#FBFBF8",
  style,
}) => {
  // 固定的锯齿序列(不随机,每帧一致)
  const teeth = [0, 7, 3, 9, 2, 8, 4, 10, 1, 6, 3, 9, 5, 8, 2, 7, 4, 10, 1, 6];
  const n = teeth.length;
  const left = teeth.map((t, i) => `${t * 0.9}px ${(i / (n - 1)) * 100}%`);
  const right = teeth
    .slice()
    .reverse()
    .map((t, i) => `calc(100% - ${t * 0.9}px) ${100 - (i / (n - 1)) * 100}%`);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `rotate(${rotate}deg)`, filter: "drop-shadow(-10px 16px 14px rgba(0,0,0,.30))", ...style }}>
      <div style={{ background, padding, clipPath: `polygon(${[...left, ...right].join(",")})` }}>{children}</div>
    </div>
  );
};

/** 四角选框标记(照 worker 6s 人像框):四个 L 角 + 角上小方块 */
export const CornerMarks: React.FC<{ x: number; y: number; w: number; h: number; color?: string; len?: number; stroke?: number; handles?: boolean; opacity?: number }> = ({
  x,
  y,
  w,
  h,
  color = "rgba(40,40,40,.75)",
  len = 34,
  stroke = 2.5,
  handles = true,
  opacity = 1,
}) => {
  const corners: [number, number, number, number][] = [
    [0, 0, 1, 1],
    [w, 0, -1, 1],
    [0, h, 1, -1],
    [w, h, -1, -1],
  ];
  return (
    <svg width={w + 20} height={h + 20} viewBox={`-10 -10 ${w + 20} ${h + 20}`} style={{ position: "absolute", left: x - 10, top: y - 10, overflow: "visible", opacity }}>
      {corners.map(([cx, cy, dx, dy], i) => (
        <g key={i}>
          <path d={`M ${cx} ${cy + dy * len} L ${cx} ${cy} L ${cx + dx * len} ${cy}`} fill="none" stroke={color} strokeWidth={stroke} />
          {handles ? <rect x={cx - 4} y={cy - 4} width={8} height={8} fill="#FFFFFF" stroke={color} strokeWidth={1.5} /> : null}
        </g>
      ))}
    </svg>
  );
};
