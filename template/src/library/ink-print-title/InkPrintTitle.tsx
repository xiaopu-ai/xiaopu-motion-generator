import React, { useId } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, Easing } from "remotion";
import { GridPaperBg, StaticNoise, WindowLight } from "../paper-desk-kit";

// =====================================================================
// ink-print-title · 油墨套印大字(的巨字「01」)
// 两块版:黑色油墨版(边缘毛糙 + 漏墨小白点)+ 彩色网点版,错位套印(像孔版 / 两色印刷没对准);
// 入场是「印上去」:整组从 1.5× 模糊砸下,色版晚 2 帧落定,错位从大收到固定值。
// 只用在纸面上(正片叠底,纸纹透出来);暗底上看不见,暗底用金属字 / CornerTitle。
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outQuad = Easing.out(Easing.quad);

export type InkPrintTitleProps = {
  text: string;
  /** 开始砸的帧;要在切点那帧就有东西,可以给负数(G6 用 −7,15 帧后落在「一@8」) */
  at: number;
  x?: number;
  y?: number;
  fontFamily?: string;
  fontWeight?: number;
  fontSize?: number;
  lineHeight?: number;
  letterSpacing?: number;
  /** 黑版颜色 */
  ink?: string;
  /** 网点色版颜色 = 本镜唯一强调色 */
  plate?: string;
  /** 网点间距 / 网点半径 px */
  dot?: number;
  dotR?: number;
  /** 色版相对黑版的最终错位 (x, y) px */
  offset?: [number, number];
  /** 色版落定时错位从多远收回来 (x, y) px */
  offsetFrom?: [number, number];
  /** 色版比黑版晚几帧 */
  plateLag?: number;
  /** 砸下用的帧数 */
  frames?: number;
  /** 起始放大倍数 / 起始模糊 */
  s0?: number;
  blur0?: number;
  /** 黑版边缘毛糙(位移像素) */
  rough?: number;
  /** 漏墨程度 0–1(0.5 = G6;越大白点越多) */
  speckle?: number;
  /** 混合:纸面 multiply(默认);要压在照片上可以试 normal */
  blend?: React.CSSProperties["mixBlendMode"];
  /** 不要入场(静态排版 / 封面) */
  still?: boolean;
  transformOrigin?: string;
};

/** 从开始砸到色版也落定的帧数 */
export const inkPrintTitleDuration = (frames = 15, plateLag = 2) => frames + plateLag;

export const InkPrintTitle: React.FC<InkPrintTitleProps> = ({
  text,
  at,
  x = 0,
  y = 0,
  fontFamily = '"Bebas Neue"',
  fontWeight = 400,
  fontSize = 820,
  lineHeight = 0.86,
  letterSpacing = -6,
  ink = "#161616",
  plate = "#2D5BDB",
  dot = 9,
  dotR = 3.1,
  offset = [16, 12],
  offsetFrom = [56, 38],
  plateLag = 2,
  frames = 15,
  s0 = 1.5,
  blur0 = 16,
  rough = 4,
  speckle = 0.5,
  blend = "multiply",
  still = false,
  transformOrigin = "30% 60%",
}) => {
  const f = useCurrentFrame();
  const id = `ink${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const p = still ? 1 : interpolate(f, [at, at + frames], [0, 1], { ...clamp, easing: outQuad });
  const p2 = still ? 1 : interpolate(f, [at + plateLag, at + plateLag + frames], [0, 1], { ...clamp, easing: outQuad });
  if (!still && f < at) return null;
  const s = 1 + (1 - p) * (s0 - 1);
  const blur = (1 - p) * blur0;
  const ox = offset[0] + (1 - p2) * (offsetFrom[0] - offset[0]);
  const oy = offset[1] + (1 - p2) * (offsetFrom[1] - offset[1]);
  // 漏墨:噪声 n 越高越挖空;alpha = −7n + k,k 越小白点越多
  const k = 6.6 - 2.7 * Math.min(1, Math.max(0, speckle));
  const font: React.CSSProperties = { position: "absolute", left: 0, top: 0, fontFamily, fontWeight, fontSize, lineHeight, letterSpacing, whiteSpace: "nowrap" };
  return (
    <>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={rough} xChannelSelector="R" yChannelSelector="G" result="d" />
          <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="3" result="m" />
          <feColorMatrix in="m" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 ${k.toFixed(3)}`} result="mm" />
          <feComposite in="d" in2="mm" operator="in" />
        </filter>
      </svg>
      <div
        style={{
          position: "absolute",
          left: x,
          top: y,
          opacity: Math.min(1, p * 2.4),
          transform: s !== 1 ? `scale(${s.toFixed(4)})` : undefined,
          transformOrigin,
          filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined,
          mixBlendMode: blend,
        }}
      >
        <div style={{ position: "relative" }}>
          {/* 色版:网点铺进字形 */}
          <div
            style={{
              ...font,
              left: ox,
              top: oy,
              color: "transparent",
              background: `radial-gradient(circle, ${plate} 0 ${dotR}px, transparent ${dotR + 0.7}px) 0 0/${dot}px ${dot}px`,
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              opacity: 0.95,
            }}
          >
            {text}
          </div>
          {/* 黑版:油墨边缘毛糙 + 漏墨 */}
          <div style={{ ...font, position: "relative", color: ink, filter: `url(#${id})` }}>{text}</div>
        </div>
      </div>
    </>
  );
};

// ---------------------------------------------------------------------
// demo:FX-InkPrintTitle —— G6 的「01」原参数 + 另一组参数(更粗的网点、更多漏墨、粗宋中文)
// ---------------------------------------------------------------------
export const INK_PRINT_TITLE_DEMO_DURATION = 90;
export const InkPrintTitleDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#E7E6E2" }}>
    <GridPaperBg />
    <WindowLight strength={0.55} corners={0.2} />
    <InkPrintTitle text="01" at={4} x={92} y={196} />
    <InkPrintTitle text="章节" at={30} x={900} y={250} fontFamily='"Noto Serif SC"' fontWeight={900} fontSize={300} lineHeight={1.1} letterSpacing={6} dot={11} dotR={3.8} offset={[12, 9]} offsetFrom={[40, 28]} speckle={0.7} />
    <InkPrintTitle text="2025" at={52} x={906} y={640} fontSize={260} letterSpacing={2} plate="#2D5BDB" dot={7} dotR={2.4} offset={[8, 6]} offsetFrom={[30, 20]} speckle={0.35} />
    <StaticNoise amount={0.02} />
  </AbsoluteFill>
);
