import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

// ============================================================
// corner-label ·左上角双语撕纸角标(章节常驻装饰)
// 撕纸边小卡,中英双语两行,固定在任意角
// 自包含:颜色/字体/节奏全走 props 带默认值,不依赖项目代码。
// 出处:参考片常驻角标(如「创办苹果公司 / Founding Apple inc.」)
// ============================================================

const DEFAULT_CN_FONT = '"XiangcuiJixueSong", "Songti SC", serif';
const DEFAULT_EN_FONT = '"TradeWinds", "Georgia", serif';
const DEFAULT_KRAFT_LIGHT = "#EAD8AE";
const DEFAULT_INK = "#2A1A0C";
const DEFAULT_EDGE = "#6B4A2A";

const TORN_LABEL_CLIP =
  "polygon(0% 12%, 5% 4%, 14% 8%, 25% 2%, 38% 6%, 52% 1%, 68% 5%, 82% 2%, 94% 6%, 100% 12%, 97% 35%, 100% 60%, 96% 82%, 100% 95%, 88% 100%, 72% 96%, 55% 100%, 38% 96%, 22% 100%, 8% 96%, 0% 88%, 4% 65%, 0% 38%, 3% 22%)";

// 主题预设(dark-amber 通用主题)
export type CornerLabelTheme = "paper" | "dark-amber";

const CL_DARK_AMBER = {
  bgCard: "#2A1F15",
  accentAmber: "#E8A04A",
  accentGold: "#C8932D",
  inkCream: "#F5EBD8",
  glowAmber: "rgba(232, 160, 74, 0.45)",
  shadowWarm: "rgba(217, 119, 87, 0.30)",
};

export type CornerLabelProps = {
  zh: string;
  en: string;
  /** 角:左上/右上/左下/右下 */
  corner?: "tl" | "tr" | "bl" | "br";
  /** 距画面边的偏移 px */
  offset?: number;
  /** 倾斜角度 deg */
  rotate?: number;
  /** 入场偏移帧 */
  startAt?: number;
  /** 中文字号 */
  zhFontSize?: number;
  /** 英文字号 */
  enFontSize?: number;
  /** 字体 */
  zhFontFamily?: string;
  enFontFamily?: string;
  /** 配色 */
  bg?: string;
  color?: string;
  edge?: string;
  /** 内边距 */
  padding?: string | number;
  /** v3 主题:'paper' 默认撕纸毛边牛皮纸 / 'dark-amber' 暗底胶囊 + 暖橙光晕边 */
  theme?: CornerLabelTheme;
};

const positionForCorner = (corner: "tl" | "tr" | "bl" | "br", offset: number): React.CSSProperties => {
  switch (corner) {
    case "tr":
      return { top: offset, right: offset };
    case "bl":
      return { bottom: offset, left: offset };
    case "br":
      return { bottom: offset, right: offset };
    case "tl":
    default:
      return { top: offset, left: offset };
  }
};

export const CornerLabel: React.FC<CornerLabelProps> = ({
  zh,
  en,
  corner = "tl",
  offset = 60,
  rotate = -2,
  startAt = 0,
  zhFontSize = 44,
  enFontSize = 32,
  zhFontFamily = DEFAULT_CN_FONT,
  enFontFamily = DEFAULT_EN_FONT,
  bg,
  color,
  edge,
  padding = "14px 22px",
  theme = "paper",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - startAt, fps, config: { damping: 18, stiffness: 140 } });
  const opacity = interpolate(enter, [0, 1], [0, 1]);
  const dx = corner.includes("r") ? interpolate(enter, [0, 1], [30, 0]) : interpolate(enter, [0, 1], [-30, 0]);

  // 主题默认色推断
  const effectiveBg = bg ?? (theme === "dark-amber" ? CL_DARK_AMBER.bgCard : DEFAULT_KRAFT_LIGHT);
  const effectiveColor = color ?? (theme === "dark-amber" ? CL_DARK_AMBER.inkCream : DEFAULT_INK);
  const effectiveEdge = edge ?? (theme === "dark-amber" ? CL_DARK_AMBER.accentGold : DEFAULT_EDGE);

  // dark-amber 主题:撤撕纸 clip-path,改胶囊圆角 + 暖橙光晕边
  if (theme === "dark-amber") {
    return (
      <div
        style={{
          position: "absolute",
          ...positionForCorner(corner, offset),
          transform: `translateX(${dx}px) rotate(${rotate}deg)`,
          backgroundColor: effectiveBg,
          padding,
          borderRadius: 10,
          boxShadow: `
            0 6px 18px ${CL_DARK_AMBER.shadowWarm},
            0 0 24px ${CL_DARK_AMBER.glowAmber},
            inset 0 0 0 1.5px ${effectiveEdge}
          `,
          opacity,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          lineHeight: 1.1,
          minWidth: 200,
        }}
      >
        <span
          style={{
            fontFamily: zhFontFamily,
            fontWeight: 900,
            fontSize: zhFontSize,
            color: effectiveColor,
            letterSpacing: 2,
            textShadow: `0 0 12px ${CL_DARK_AMBER.glowAmber}`,
          }}
        >
          {zh}
        </span>
        <span
          style={{
            fontFamily: enFontFamily,
            fontSize: enFontSize,
            color: CL_DARK_AMBER.accentAmber,
            letterSpacing: 1.5,
            marginTop: 4,
            opacity: 0.92,
            fontStyle: "italic",
          }}
        >
          {en}
        </span>
      </div>
    );
  }

  // 默认 paper 主题
  return (
    <div
      style={{
        position: "absolute",
        ...positionForCorner(corner, offset),
        transform: `translateX(${dx}px) rotate(${rotate}deg)`,
        backgroundColor: effectiveBg,
        clipPath: TORN_LABEL_CLIP,
        padding,
        boxShadow: `0 6px 16px rgba(58,30,10,0.35), inset 0 0 0 3px ${effectiveEdge}`,
        opacity,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        lineHeight: 1.1,
        minWidth: 200,
      }}
    >
      <span
        style={{ fontFamily: zhFontFamily, fontWeight: 900, fontSize: zhFontSize, color: effectiveColor, letterSpacing: 2 }}
      >
        {zh}
      </span>
      <span
        style={{
          fontFamily: enFontFamily,
          fontSize: enFontSize,
          color: effectiveColor,
          letterSpacing: 1.5,
          marginTop: 4,
          opacity: 0.8,
        }}
      >
        {en}
      </span>
    </div>
  );
};
