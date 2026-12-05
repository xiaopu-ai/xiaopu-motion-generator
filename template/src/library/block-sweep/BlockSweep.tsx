import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import { GridPaperBg, StaticNoise, WindowLight } from "../paper-desk-kit";

// =====================================================================
// block-sweep · 色块扫字(BlockTitle / BlockLabel / SweepBlock / ImgWordBlock 三种写法合一)
// 强调写法:不透明实色块从字后面左→右扫过去,前缘羽化、上下边硬,字压在色块上反白;
// 不用亮黄荧光笔正片叠底,不用一道白光扫字。扫法 = paper-desk-kit Highlighter 的 11 帧实测前缘曲线。
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 11 帧实测前缘曲线(片荧光笔逐帧测;同 paper-desk-kit Highlighter / markerProgress) */
export const SWEEP_KEY = [0, 0.06, 0.12, 0.2, 0.32, 0.48, 0.62, 0.77, 0.85, 0.93, 0.98, 1];

/** 扫过进度 0–1。frames = 扫完用的帧数(默认 11 = 实测;长条可以放慢到 14–16) */
export const sweepProgress = (f: number, at: number, frames = 11) => {
  const t = ((f - at) * 11) / Math.max(1, frames);
  return interpolate(t, SWEEP_KEY.map((_, i) => i), SWEEP_KEY, clamp);
};

/** 从开始扫到完全扫完的帧数 */
export const blockSweepDuration = (frames = 11) => frames + 1;

/** 色块 / 字共用的扫出蒙版:前缘在 p × (100% + feather) 处,前缘以内实、往外 feather px 羽化 */
const sweepMask = (p: number, feather: number, lag = 0): React.CSSProperties => {
  if (p >= 1 && lag <= 0) return {};
  const edge = `calc(${p.toFixed(4)} * (100% + ${feather}px) - ${lag}px)`;
  const solid = `calc(${p.toFixed(4)} * (100% + ${feather}px) - ${feather + lag}px)`;
  const m = `linear-gradient(90deg, #000 ${solid}, transparent ${edge})`;
  return { WebkitMaskImage: m, maskImage: m };
};

// ---------------------------------------------------------------------
// 1. BlockSweep:一行字 + 色块(最常用)
// ---------------------------------------------------------------------
export type BlockSweepProps = {
  /** 开始扫的帧(建议 = 关键字帧 − 2) */
  at: number;
  /** 文案;也可以传 children 自己排版(children 优先) */
  text?: string;
  children?: React.ReactNode;
  x?: number;
  y?: number;
  /** 色块颜色 = 本镜唯一强调色 */
  color?: string;
  /** 色块上的字色(反白) */
  textColor?: string;
  /**
   * mask(默认):字跟着色块一起出现(色块没到的地方没有字);
   * invert:字一直在(inkColor),色块扫过的部分变成 textColor(「字按色块前缘逐字变白」)
   */
  reveal?: "mask" | "invert";
  /** reveal="invert" 时色块没扫到的字色 */
  inkColor?: string;
  fontFamily?: string;
  fontWeight?: number;
  fontSize?: number;
  /** 横向压缩(粗宋 0.84;UI Sans SC / 英文 1) */
  squeeze?: number;
  letterSpacing?: number;
  /** 色块内边距(压缩前的像素) */
  padX?: number;
  padY?: number;
  /** 整组转角(度);拼贴感 −1 … −2 */
  rotate?: number;
  /** 扫完用的帧数 */
  frames?: number;
  /** 前缘羽化宽度 px(实测 45) */
  feather?: number;
  /** 字比色块前缘晚多少 px 显出(mask 模式;30 = 字压在色块上而不是和前缘一起冒出来) */
  textLag?: number;
  /** 色块投影(纸底上用浅的;暗底上可加深);传 "none" 关掉 */
  shadow?: string;
  /** 字的投影(压印感) */
  textShadow?: string;
  style?: React.CSSProperties;
};

export const BlockSweep: React.FC<BlockSweepProps> = ({
  at,
  text,
  children,
  x = 0,
  y = 0,
  color = "#2D5BDB",
  textColor = "#F7F9FF",
  reveal = "mask",
  inkColor = "#1E1E22",
  fontFamily = '"Noto Serif SC"',
  fontWeight = 900,
  fontSize = 96,
  squeeze = 0.84,
  letterSpacing,
  padX = 30,
  padY,
  rotate = -1.2,
  frames = 11,
  feather = 45,
  textLag = 30,
  shadow = "-12px 18px 22px rgba(0,0,0,.22)",
  textShadow = "0 2px 0 rgba(0,0,0,.18)",
  style,
}) => {
  const f = useCurrentFrame();
  if (f < at && reveal === "mask") return null;
  const p = f < at ? 0 : sweepProgress(f, at, frames);
  const py = padY ?? Math.round(fontSize * 0.11);
  const font: React.CSSProperties = {
    fontFamily,
    fontWeight,
    fontSize,
    lineHeight: 1.12,
    letterSpacing: letterSpacing ?? fontSize * 0.02,
    whiteSpace: "nowrap",
  };
  const body = children ?? text;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: rotate ? `rotate(${rotate}deg)` : undefined, transformOrigin: "0 50%", ...style }}>
      {/* 压缩整组(色块和字一起压,色块宽度永远贴字) */}
      <div style={{ position: "relative", display: "inline-block", transform: squeeze !== 1 ? `scaleX(${squeeze})` : undefined, transformOrigin: "0 50%" }}>
        {/* 色块 */}
        <div style={{ position: "absolute", inset: 0, background: color, boxShadow: shadow === "none" ? undefined : shadow, ...sweepMask(p, feather) }} />
        {/* 底字(invert 模式:色块没到的地方是深色字) */}
        {reveal === "invert" ? (
          <div style={{ position: "relative", padding: `${py}px ${padX}px`, color: inkColor, ...font }}>{body}</div>
        ) : null}
        {/* 色块上的反白字 */}
        <div
          style={{
            position: reveal === "invert" ? "absolute" : "relative",
            inset: reveal === "invert" ? 0 : undefined,
            padding: `${py}px ${padX}px`,
            color: textColor,
            textShadow,
            ...font,
            ...sweepMask(p, feather, reveal === "mask" ? textLag : 0),
          }}
        >
          {body}
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------
// 2. SweepBlock:只有色块(自己排字时用;放在字的父层里,字画在它上面)
// ---------------------------------------------------------------------
export const SweepBlock: React.FC<{ at: number; x: number; y: number; w: number; h: number; color?: string; feather?: number; skew?: number; frames?: number; style?: React.CSSProperties }> = ({
  at,
  x,
  y,
  w,
  h,
  color = "#2D5BDB",
  feather = 36,
  skew = 0,
  frames = 11,
  style,
}) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  const p = sweepProgress(f, at, frames);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: skew ? `skewX(${skew}deg)` : undefined, ...style }}>
      <div style={{ position: "absolute", inset: 0, background: color, ...sweepMask(p, feather) }} />
    </div>
  );
};

// ---------------------------------------------------------------------
// 3. ImageWordSweep:真实截图里的一个词划重点(截图里的字挪不到色块上面)
//    同一张图在词框里裁一份,去色 + 反相后 screen 叠在实色色块上 = 白字压色块。
//    放在已经按图片排好的父层里(左上角对齐图片);rect / pad 是图片像素,scale = 屏幕像素 / 图片像素。
// ---------------------------------------------------------------------
export const ImageWordSweep: React.FC<{
  src: string;
  imgW: number;
  imgH: number;
  scale: number;
  rect: [number, number, number, number];
  at: number;
  color?: string;
  pad?: number;
  frames?: number;
  feather?: number;
}> = ({ src, imgW, imgH, scale, rect, at, color = "#2D5BDB", pad = 6, frames = 11, feather = 26 }) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  const p = sweepProgress(f, at, frames);
  const [rx, ry, rw, rh] = rect;
  const x = (rx - pad) * scale;
  const y = (ry - pad * 0.6) * scale;
  const w = (rw + pad * 2) * scale;
  const h = (rh + pad * 1.2) * scale;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, overflow: "hidden", isolation: "isolate", ...sweepMask(p, feather * scale) }}>
      <div style={{ position: "absolute", inset: 0, background: color }} />
      <Img src={src} style={{ position: "absolute", left: -x, top: -y, width: imgW * scale, height: imgH * scale, maxWidth: "none", filter: "grayscale(1) contrast(1.6) invert(1)", mixBlendMode: "screen" }} />
    </div>
  );
};

// ---------------------------------------------------------------------
// demo:FX-BlockSweep —— 纸面版(G6 原样)/ 暗底版(G5)/ invert 模式 / 只有色块
// ---------------------------------------------------------------------
export const BLOCK_SWEEP_DEMO_DURATION = 120;
export const BlockSweepDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#E7E6E2" }}>
    <GridPaperBg />
    <WindowLight strength={0.55} corners={0.2} />
    {/* 1. 纸面:蓝色块反白粗宋 */}
    <BlockSweep at={10} text="第一个发现" x={140} y={150} />
    <div style={{ position: "absolute", left: 146, top: 300, fontFamily: '"Noto Serif"', fontStyle: "italic", fontWeight: 600, fontSize: 36, color: "#2A2A2E" }}>The First Finding</div>
    {/* 2. invert:字先在,色块扫过的部分反白 */}
    <BlockSweep at={34} text="字按色块前缘逐字变白" x={140} y={420} reveal="invert" fontSize={72} rotate={0} frames={16} inkColor="#26262A" />
    {/* 3. 暗底:红色块;强调色换成别的颜色时整镜只用这一种 */}
    <div style={{ position: "absolute", left: 1000, top: 120, width: 820, height: 420, background: "#141416" }}>
      <StaticNoise amount={0.01} />
      <BlockSweep at={56} text="他研究的是" x={60} y={70} color="#D8301F" textColor="#FFF6F2" rotate={-1.6} shadow="-10px 16px 22px rgba(0,0,0,.45)" textShadow="0 2px 0 rgba(90,0,0,.45)" />
      <div style={{ position: "absolute", left: 66, top: 230, fontFamily: '"Noto Serif SC"', fontWeight: 900, fontSize: 52, color: "#CFC9BF", transform: "scaleX(.84)", transformOrigin: "0 0", whiteSpace: "nowrap" }}>英文 / 数字也可以</div>
      <BlockSweep at={70} text="AI SAFETY" x={60} y={310} fontFamily='"Bebas Neue"' fontWeight={400} fontSize={64} squeeze={1} letterSpacing={8} rotate={0} color="#D8301F" frames={14} />
    </div>
    {/* 4. 只有色块:字自己排(色块在下、字在上;字色用 sweepProgress 跟着色块变白) */}
    <SelfLaidOut />
  </AbsoluteFill>
);
const SelfLaidOut: React.FC = () => {
  const f = useCurrentFrame();
  const p = sweepProgress(f, 88);
  const white = interpolate(p, [0.45, 0.8], [0, 1], clamp);
  const c = Math.round(30 + (247 - 30) * white);
  return (
    <div style={{ position: "absolute", left: 140, top: 680 }}>
      <SweepBlock at={88} x={378} y={8} w={384} h={84} color="#2D5BDB" />
      <div style={{ position: "relative", fontFamily: '"UI Sans SC"', fontWeight: 900, fontSize: 72, lineHeight: 1.3, color: "#1E1E22", whiteSpace: "nowrap" }}>
        自己排的字 <span style={{ color: `rgb(${c},${c},${Math.min(255, c + 8)})` }}>压在色块上</span>
      </div>
    </div>
  );
};
