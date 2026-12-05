import React, { useId } from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

// ============================================================
// chapter-card · 全屏木牌章节卡(参考片编年体核心结构)
// 全屏牛皮纸 + 中央大木牌 + 中文大字 + 引号英文对照
// 自包含:颜色/字体/节奏全走 props 带默认值,不依赖项目代码。
// 出处:参考片全屏章节字卡(如「苹果」「富可敌国」「圣克拉拉县」)
// ============================================================

const DEFAULT_CN_FONT = '"XiangcuiJixueSong", "Songti SC", serif';
const DEFAULT_EN_TITLE_FONT = '"TradeWinds", "Georgia", serif';
const DEFAULT_EN_ITALIC_FONT = '"Platypi", "Georgia", serif';
const DEFAULT_KRAFT = "#E2CDA0";
const DEFAULT_PLANK = "#C9A876";
const DEFAULT_INK = "#2A1A0C";
const DEFAULT_EDGE = "#6B4A2A";

const TORN_BIG_CLIP =
  "polygon(0% 6%, 4% 1%, 10% 5%, 18% 0%, 28% 4%, 38% 1%, 48% 5%, 58% 0%, 68% 4%, 78% 1%, 88% 5%, 95% 0%, 100% 6%, 98% 25%, 100% 50%, 98% 75%, 100% 94%, 90% 100%, 78% 96%, 65% 100%, 50% 96%, 35% 100%, 22% 96%, 8% 100%, 0% 94%, 3% 75%, 0% 50%, 2% 25%)";

// 主题预设(dark-amber 通用主题)
export type ChapterCardTheme = "paper" | "dark-amber";

const CC_DARK_AMBER = {
  bgNight: "#1A1410",
  bgDeep: "#100A06",
  brandOrange: "#D97757",
  accentAmber: "#E8A04A",
  accentGold: "#C8932D",
  inkCream: "#F5EBD8",
  inkAmber: "#D4A87A",
  glowAmber: "rgba(232, 160, 74, 0.45)",
  shadowWarm: "rgba(217, 119, 87, 0.35)",
};

export type ChapterCardProps = {
  /** 中文章节名(如「第1章 创意阶段」) */
  zh: string;
  /** 英文对照(如 "Chapter 1 · Idea Stage") */
  en?: string;
  /** 章节小角注(如 "01 / 04") */
  badge?: string;
  /** 入场偏移帧 */
  startAt?: number;
  /** 木牌停留帧数,默认 60 */
  holdFrames?: number;
  /** 牌宽占画面比例,默认 0.66 */
  plankWidthRatio?: number;
  /** 字号 */
  zhFontSize?: number;
  enFontSize?: number;
  badgeFontSize?: number;
  /** 字体 */
  zhFontFamily?: string;
  enFontFamily?: string;
  badgeFontFamily?: string;
  /** 颜色 */
  kraft?: string;
  plank?: string;
  ink?: string;
  edge?: string;
  /** 是否画底纹噪点,默认 true */
  paperTexture?: boolean;
  /** 微旋转 deg */
  rotate?: number;
  /** v3 主题:'paper' 默认全屏牛皮纸 + 大撕纸木牌 / 'dark-amber' 暗底 + 暖橙打光从左上 + 中文 ink-cream + 英文 accent-amber */
  theme?: ChapterCardTheme;
};

export const chapterCardDuration = (holdFrames = 60, exitFrames = 14) => Math.ceil(24 + holdFrames + exitFrames);

export const ChapterCard: React.FC<ChapterCardProps> = ({
  zh,
  en,
  badge,
  startAt = 0,
  holdFrames = 60,
  plankWidthRatio = 0.66,
  zhFontSize = 200,
  enFontSize = 64,
  badgeFontSize = 36,
  zhFontFamily = DEFAULT_CN_FONT,
  enFontFamily = DEFAULT_EN_ITALIC_FONT,
  badgeFontFamily = DEFAULT_EN_TITLE_FONT,
  kraft,
  plank,
  ink,
  edge,
  paperTexture = true,
  rotate = -1.5,
  theme = "paper",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const reactId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const filterId = `chapterPaperNoise-${reactId}`;
  const enter = spring({ frame: frame - startAt, fps, config: { damping: 14, stiffness: 160, mass: 0.9 } });
  const exitStart = startAt + 24 + holdFrames;
  const exit = spring({ frame: frame - exitStart, fps, config: { damping: 30, stiffness: 220 } });
  const scale = interpolate(enter, [0, 1], [0.5, 1]);
  const ty = interpolate(enter, [0, 1], [-180, 0]);
  const opacity = interpolate(enter, [0, 1], [0, 1]) * (1 - exit);
  const exitTy = interpolate(exit, [0, 1], [0, -40]);

  // 主题默认色推断
  const effectiveKraft = kraft ?? (theme === "dark-amber" ? CC_DARK_AMBER.bgNight : DEFAULT_KRAFT);
  const effectiveInk = ink ?? (theme === "dark-amber" ? CC_DARK_AMBER.inkCream : DEFAULT_INK);

  // dark-amber 主题:撤底纹噪点 + 撤撕纸大木牌容器,改全屏暗底 + 暖橙打光从左上 + 大字 ink-cream 直接显
  if (theme === "dark-amber") {
    return (
      <div style={{ position: "absolute", inset: 0, backgroundColor: effectiveKraft }}>
        {/* 暖橙光从左上 45° 辐射 */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `radial-gradient(ellipse 75% 65% at 25% 22%, ${CC_DARK_AMBER.glowAmber} 0%, rgba(232, 160, 74, 0.10) 35%, transparent 70%)`,
            pointerEvents: "none",
          }}
        />
        {/* vignette 四角暗角 */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `radial-gradient(ellipse at center, transparent 40%, ${CC_DARK_AMBER.bgDeep} 100%)`,
            pointerEvents: "none",
          }}
        />

        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 40,
          }}
        >
          {badge ? (
            <div
              style={{
                fontFamily: badgeFontFamily,
                fontSize: badgeFontSize,
                color: CC_DARK_AMBER.inkAmber,
                letterSpacing: 4,
                opacity,
                transform: `translateY(${exitTy}px)`,
                textShadow: `0 0 16px ${CC_DARK_AMBER.glowAmber}`,
              }}
            >
              {badge}
            </div>
          ) : null}

          <div
            style={{
              transform: `translateY(${ty + exitTy}px) scale(${scale})`,
              opacity,
              color: effectiveInk,
              fontFamily: zhFontFamily,
              fontWeight: 900,
              fontSize: zhFontSize,
              lineHeight: 1.05,
              padding: "0 80px",
              width: `${plankWidthRatio * 100}%`,
              textAlign: "center",
              textShadow: `
                0 0 32px ${CC_DARK_AMBER.glowAmber},
                0 0 64px ${CC_DARK_AMBER.glowAmber},
                0 6px 18px rgba(0,0,0,0.6)
              `,
            }}
          >
            {zh}
          </div>

          {en ? (
            <div
              style={{
                fontFamily: enFontFamily,
                fontStyle: "italic",
                fontWeight: 800,
                fontSize: enFontSize,
                color: CC_DARK_AMBER.brandOrange,
                letterSpacing: 2,
                opacity,
                transform: `translateY(${exitTy}px)`,
                textShadow: `0 0 18px ${CC_DARK_AMBER.glowAmber}`,
              }}
            >
              " {en} "
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  // 默认 paper 主题
  const finalPlank = plank ?? DEFAULT_PLANK;
  const finalEdge = edge ?? DEFAULT_EDGE;
  return (
    <div style={{ position: "absolute", inset: 0, backgroundColor: effectiveKraft }}>
      {paperTexture ? (
        <svg
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            mixBlendMode: "multiply",
            opacity: 0.55,
          }}
        >
          <defs>
            <filter id={filterId}>
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" />
              <feColorMatrix values="0 0 0 0 0.42 0 0 0 0 0.30 0 0 0 0 0.16 0 0 0 0.35 0" />
            </filter>
          </defs>
          <rect width="100%" height="100%" fill="transparent" filter={`url(#${filterId})`} />
        </svg>
      ) : null}

      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 40,
        }}
      >
        {badge ? (
          <div
            style={{
              fontFamily: badgeFontFamily,
              fontSize: badgeFontSize,
              color: effectiveInk,
              letterSpacing: 4,
              opacity,
              transform: `translateY(${exitTy}px)`,
            }}
          >
            {badge}
          </div>
        ) : null}

        <div
          style={{
            transform: `translateY(${ty + exitTy}px) rotate(${rotate}deg) scale(${scale})`,
            opacity,
            backgroundColor: finalPlank,
            color: effectiveInk,
            fontFamily: zhFontFamily,
            fontWeight: 900,
            fontSize: zhFontSize,
            lineHeight: 1.05,
            padding: "60px 80px",
            width: `${plankWidthRatio * 100}%`,
            textAlign: "center",
            boxShadow: `0 22px 44px rgba(58,30,10,0.5), inset 0 0 0 7px ${finalEdge}`,
            clipPath: TORN_BIG_CLIP,
          }}
        >
          {zh}
        </div>

        {en ? (
          <div
            style={{
              fontFamily: enFontFamily,
              fontStyle: "italic",
              fontWeight: 800,
              fontSize: enFontSize,
              color: effectiveInk,
              letterSpacing: 2,
              opacity,
              transform: `translateY(${exitTy}px)`,
            }}
          >
            " {en} "
          </div>
        ) : null}
      </div>
    </div>
  );
};
