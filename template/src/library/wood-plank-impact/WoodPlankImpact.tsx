import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

// ============================================================
// wood-plank-impact · 参考片牛皮纸木牌字卡(钩子核心模板)
// 多块撕纸毛边木牌横排砸入 + 引号英文旁注 + 中文承接句
// 自包含:颜色/字体/节奏全走 props 带默认值,不依赖项目代码。
// 出处:参考片开场 0:03 "3.7 万亿" 拆解。
// ============================================================

const DEFAULT_CN_FONT = '"XiangcuiJixueSong", "Songti SC", serif';
const DEFAULT_EN_ITALIC_FONT = '"Platypi", "Georgia", serif';
const DEFAULT_KRAFT = "#E2CDA0";
const DEFAULT_PLANK = "#C9A876";
const DEFAULT_INK = "#2A1A0C";
const DEFAULT_EDGE = "#6B4A2A";
const DEFAULT_ORANGE = "#D26A1A";

// ============================================================
// 主题预设(dark-amber 通用主题)
// 'paper'(默认)=参考片牛皮纸做旧拼贴调,撕纸毛边木牌
// 'dark-amber' = 暗黑暖橙油画调,撤木牌容器,大字直接砸 + 暖橙光晕辐射 + 描金边
// ============================================================
export type WoodPlankTheme = "paper" | "dark-amber";

// dark-amber 调色板
const DARK_AMBER = {
  bgNight: "#1A1410",
  bgDeep: "#100A06",
  brandOrange: "#D97757",
  accentAmber: "#E8A04A",
  accentGold: "#C8932D",
  inkCream: "#F5EBD8",
  inkAmber: "#D4A87A",
  glowAmber: "rgba(232, 160, 74, 0.32)",
  shadowWarm: "rgba(217, 119, 87, 0.35)",
};

// 撕纸毛边 clip-path(预生成 4 种 seed,避免每块牌都一样)
const TORN_PATHS = [
  "polygon(0% 8%, 5% 2%, 12% 6%, 22% 0%, 33% 5%, 45% 1%, 58% 6%, 70% 0%, 82% 5%, 92% 1%, 100% 7%, 97% 28%, 100% 52%, 96% 75%, 100% 93%, 90% 100%, 76% 95%, 62% 100%, 48% 96%, 33% 100%, 20% 96%, 8% 100%, 0% 92%, 4% 70%, 0% 48%, 3% 26%)",
  "polygon(0% 5%, 8% 0%, 18% 5%, 30% 2%, 42% 6%, 55% 0%, 67% 5%, 80% 1%, 92% 6%, 100% 10%, 96% 32%, 100% 55%, 97% 78%, 100% 95%, 85% 100%, 70% 96%, 55% 100%, 40% 95%, 25% 100%, 10% 96%, 0% 88%, 4% 65%, 0% 42%, 3% 22%)",
  "polygon(0% 10%, 7% 3%, 16% 7%, 27% 1%, 38% 5%, 50% 0%, 62% 6%, 75% 2%, 87% 5%, 96% 0%, 100% 9%, 98% 32%, 100% 58%, 95% 80%, 100% 96%, 88% 100%, 72% 96%, 56% 100%, 40% 95%, 24% 100%, 10% 95%, 0% 87%, 5% 64%, 0% 40%, 2% 24%)",
  "polygon(0% 6%, 6% 1%, 14% 6%, 25% 0%, 36% 5%, 48% 1%, 60% 5%, 73% 0%, 85% 5%, 95% 1%, 100% 8%, 96% 30%, 100% 50%, 97% 73%, 100% 92%, 92% 100%, 78% 96%, 64% 100%, 50% 95%, 36% 100%, 22% 96%, 8% 100%, 0% 90%, 3% 68%, 0% 45%, 4% 22%)",
];

export type WoodPlankProps = {
  text: string;
  /** 进入帧偏移(相对父 Sequence) */
  startAt?: number;
  /** 倾斜角度,度,默认 0 */
  rotate?: number;
  /** 字号 */
  fontSize?: number;
  /** 字体 family(默认 XiangcuiJixueSong fallback Songti SC) */
  fontFamily?: string;
  /** 牌底色 */
  bg?: string;
  /** 字色 */
  color?: string;
  /** 内描边色 */
  edge?: string;
  /** 撕纸毛边图案 seed 0-3,默认 0 */
  tornSeed?: 0 | 1 | 2 | 3;
  /** 入场弹性 */
  damping?: number;
  /** 额外样式 */
  style?: React.CSSProperties;
  /** v3 主题切换:'paper' 默认牛皮纸木牌 / 'dark-amber' 暗底暖橙金大字直砸无容器 */
  theme?: WoodPlankTheme;
};

/** 单块木牌(spring 砸入) */
export const WoodPlank: React.FC<WoodPlankProps> = ({
  text,
  startAt = 0,
  rotate = 0,
  fontSize = 220,
  fontFamily = DEFAULT_CN_FONT,
  bg = DEFAULT_PLANK,
  color = DEFAULT_INK,
  edge = DEFAULT_EDGE,
  tornSeed = 0,
  damping = 12,
  style,
  theme = "paper",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - startAt, fps, config: { damping, stiffness: 180, mass: 0.8 } });
  const scale = interpolate(enter, [0, 1], [0.4, 1]);
  const ty = interpolate(enter, [0, 1], [-160, 0]);
  const opacity = interpolate(enter, [0, 1], [0, 1]);

  // ─────────── dark-amber 主题:撤木板容器,大字直接砸 + 描金边 + 周围暖橙光晕 ───────────
  if (theme === "dark-amber") {
    // 暖橙光辐射圆扩散动画(0→1 在前 14 帧)
    const glowProgress = interpolate(
      frame - startAt,
      [0, 14],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
    const glowOpacity = interpolate(glowProgress, [0, 0.4, 1], [0, 0.55, 0]);
    const glowScale = interpolate(glowProgress, [0, 1], [0.3, 1.6]);
    return (
      <div
        style={{
          position: "relative",
          transform: `translateY(${ty}px) rotate(${rotate}deg) scale(${scale})`,
          opacity,
          display: "inline-block",
          ...style,
        }}
      >
        {/* 暖橙光辐射圆(背后) */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            transform: `translate(-50%, -50%) scale(${glowScale})`,
            width: fontSize * 2.2,
            height: fontSize * 2.2,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${DARK_AMBER.accentAmber} 0%, ${DARK_AMBER.glowAmber} 40%, transparent 70%)`,
            opacity: glowOpacity,
            pointerEvents: "none",
            filter: "blur(8px)",
          }}
        />
        {/* 大字(无容器) */}
        <div
          style={{
            position: "relative",
            color: color === DEFAULT_INK ? DARK_AMBER.brandOrange : color,
            fontFamily,
            fontWeight: 900,
            fontSize,
            lineHeight: 1,
            letterSpacing: text.match(/[一-龥]/) ? 4 : -2,
            WebkitTextStroke: `2px ${DARK_AMBER.accentGold}`,
            textShadow: `
              0 0 24px ${DARK_AMBER.glowAmber},
              0 0 48px ${DARK_AMBER.glowAmber},
              4px 4px 0 ${DARK_AMBER.accentGold},
              0 8px 16px rgba(0,0,0,0.45)
            `,
            whiteSpace: "nowrap",
            zIndex: 2,
          }}
        >
          {text}
        </div>
      </div>
    );
  }

 // ─────────── 默认 'paper' 主题(原参考片牛皮纸木牌) ───────────
  return (
    <div
      style={{
        transform: `translateY(${ty}px) rotate(${rotate}deg) scale(${scale})`,
        backgroundColor: bg,
        color,
        fontFamily,
        fontWeight: 900,
        fontSize,
        lineHeight: 1,
        padding: "40px 40px 56px",
        boxShadow: `0 18px 36px rgba(58,30,10,0.45), inset 0 0 0 6px ${edge}`,
        clipPath: TORN_PATHS[tornSeed],
        opacity,
        ...style,
      }}
    >
      {text}
    </div>
  );
};

export type WoodPlankImpactProps = {
  /** 木牌文案数组,每个一块牌 */
  planks: Array<{ text: string; rotate?: number; fontSize?: number; tornSeed?: 0 | 1 | 2 | 3 }>;
  /** 砸入间隔,帧 */
  stagger?: number;
  /** 入场偏移 */
  startAt?: number;
  /** 顶部英文引号旁注(可选) */
  englishQuote?: string;
  /** 底部中文承接句(可选) */
  caption?: string;
  /** 牌之间间距 px */
  gap?: number;
  /** 字号(同时影响所有牌,可被 plank 单独覆盖) */
  plankFontSize?: number;
  /** 颜色覆写 */
  bg?: string;
  color?: string;
  edge?: string;
  /** 字体 */
  fontFamily?: string;
  englishFont?: string;
  /** 容器样式(用于定位) */
  style?: React.CSSProperties;
  /** 旁注与承接的字号 */
  englishFontSize?: number;
  captionFontSize?: number;
  captionFontFamily?: string;
  captionBg?: string;
  /** v3 主题切换:'paper' 默认牛皮纸木牌 / 'dark-amber' 暗底暖橙金大字直砸 + 光晕辐射 */
  theme?: WoodPlankTheme;
};

export const woodPlankImpactDuration = (plankCount: number, stagger = 6, holdFrames = 60) =>
  Math.ceil(plankCount * stagger + 24 + holdFrames);

/** 多块木牌成组砸入 + 旁注 + 承接 */
export const WoodPlankImpact: React.FC<WoodPlankImpactProps> = ({
  planks,
  stagger = 6,
  startAt = 0,
  englishQuote,
  caption,
  gap = 22,
  plankFontSize = 220,
  bg = DEFAULT_PLANK,
  color = DEFAULT_INK,
  edge = DEFAULT_EDGE,
  fontFamily = DEFAULT_CN_FONT,
  englishFont = DEFAULT_EN_ITALIC_FONT,
  englishFontSize = 80,
  captionFontSize = 84,
  captionFontFamily = DEFAULT_CN_FONT,
  captionBg = "rgba(255,255,255,0.55)",
  style,
  theme = "paper",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const captionEnter = spring({ frame: frame - startAt - planks.length * stagger - 12, fps, config: { damping: 18 } });
  const quoteEnter = spring({ frame: frame - startAt - 4, fps, config: { damping: 18 } });

  // dark-amber 主题:字色统一为 brandOrange,旁注 inkAmber,承接句深底胶囊 inkCream
  const themedColor = theme === "dark-amber" ? DARK_AMBER.brandOrange : color;
  const themedEnglishColor = theme === "dark-amber" ? DARK_AMBER.inkAmber : color;
  const themedCaptionColor = theme === "dark-amber" ? DARK_AMBER.inkCream : color;
  const themedCaptionBg = theme === "dark-amber" ? "rgba(42, 31, 21, 0.85)" : captionBg;
  const themedCaptionShadow = theme === "dark-amber"
    ? `0 8px 20px ${DARK_AMBER.shadowWarm}, inset 0 0 0 1.5px ${DARK_AMBER.accentGold}`
    : "0 8px 20px rgba(58,30,10,0.25)";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40, ...style }}>
      {englishQuote ? (
        <div
          style={{
            fontFamily: englishFont,
            fontStyle: "italic",
            fontWeight: 800,
            fontSize: englishFontSize,
            color: themedEnglishColor,
            letterSpacing: 2,
            opacity: quoteEnter,
            transform: `translateY(${interpolate(quoteEnter, [0, 1], [20, 0])}px)`,
            textShadow: theme === "dark-amber" ? `0 0 16px ${DARK_AMBER.glowAmber}` : undefined,
          }}
        >
          {englishQuote}
        </div>
      ) : null}

      <div style={{ display: "flex", justifyContent: "center", gap }}>
        {planks.map((p, i) => (
          <WoodPlank
            key={i}
            text={p.text}
            startAt={startAt + i * stagger}
            rotate={p.rotate ?? (i % 2 === 0 ? -2 : 2)}
            fontSize={p.fontSize ?? plankFontSize}
            tornSeed={p.tornSeed ?? ((i % 4) as 0 | 1 | 2 | 3)}
            bg={bg}
            color={themedColor}
            edge={edge}
            fontFamily={fontFamily}
            theme={theme}
          />
        ))}
      </div>

      {caption ? (
        <div
          style={{
            fontFamily: captionFontFamily,
            fontWeight: 900,
            fontSize: captionFontSize,
            color: themedCaptionColor,
            letterSpacing: 6,
            padding: "32px 60px",
            backgroundColor: themedCaptionBg,
            borderRadius: 18,
            boxShadow: themedCaptionShadow,
            opacity: captionEnter,
            transform: `translateY(${interpolate(captionEnter, [0, 1], [30, 0])}px)`,
          }}
        >
          {caption}
        </div>
      ) : null}
    </div>
  );
};

/** 牛皮纸纸纹背景(可选用,套在 WoodPlankImpact 外层做全屏底) */
export const KraftPaperBackground: React.FC<{ color?: string; opacity?: number }> = ({
  color = DEFAULT_KRAFT,
  opacity = 0.55,
}) => (
  <div style={{ position: "absolute", inset: 0, backgroundColor: color }}>
    <svg
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", mixBlendMode: "multiply", opacity }}
    >
      <defs>
        <filter id="kraftPaperNoise">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" />
          <feColorMatrix values="0 0 0 0 0.42 0 0 0 0 0.30 0 0 0 0 0.16 0 0 0 0.35 0" />
        </filter>
        <filter id="kraftPaperBlotch">
          <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="2" seed="9" />
          <feColorMatrix values="0 0 0 0 0.55 0 0 0 0 0.42 0 0 0 0 0.22 0 0 0 0.18 0" />
        </filter>
      </defs>
      <rect width="100%" height="100%" filter="url(#kraftPaperBlotch)" />
      <rect width="100%" height="100%" filter="url(#kraftPaperNoise)" />
    </svg>
  </div>
);

export const DEFAULT_COLORS = {
  kraft: DEFAULT_KRAFT,
  plank: DEFAULT_PLANK,
  ink: DEFAULT_INK,
  edge: DEFAULT_EDGE,
  orange: DEFAULT_ORANGE,
};

// ============================================================
// DarkAmberBackground · 'dark-amber' 主题配套全屏底
// 暗底 bg-night + vignette 四角暗角 + 左上 45° 暖橙光辐射
// 配合 <WoodPlankImpact theme="dark-amber" /> 使用
// ============================================================
export const DarkAmberBackground: React.FC<{
  showLightFlare?: boolean;
  showVignette?: boolean;
}> = ({ showLightFlare = true, showVignette = true }) => (
  <div style={{ position: "absolute", inset: 0, backgroundColor: DARK_AMBER.bgNight }}>
    {showLightFlare ? (
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse 70% 60% at 30% 25%, ${DARK_AMBER.glowAmber} 0%, rgba(232, 160, 74, 0.08) 35%, transparent 70%)`,
          pointerEvents: "none",
        }}
      />
    ) : null}
    {showVignette ? (
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse at center, transparent 45%, ${DARK_AMBER.bgDeep} 100%)`,
          pointerEvents: "none",
        }}
      />
    ) : null}
  </div>
);

export const DARK_AMBER_COLORS = DARK_AMBER;
