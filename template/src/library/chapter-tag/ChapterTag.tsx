import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";

// =====================================================================
// chapter-tag · 章节标签
// 左上角常驻:竖条 + 「01.章节名」+ 宽字距英文副行;整章都在,换章时换文案
// 入场:竖条从上往下长出 + 文字从左 12px 淡入(8 帧);退场淡出(6 帧)
// =====================================================================

const CN = '"GenSenRounded", "Noto Sans SC", "PingFang SC", sans-serif';
const EN = '"Quicksand", "Avenir Next", sans-serif';
const ENTER = 8;
const EXIT = 6;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.bezier(0.22, 1, 0.36, 1);

/** 入场所需帧数(排期用) */
export const chapterTagEnterDuration = () => ENTER;

export type ChapterTagProps = {
  /** 序号,如 "01";不要序号就不传 */
  index?: string;
  title: string;
  /** 英文副行(宽字距小字) */
  subtitle?: string;
  startAt?: number;
  exitAt?: number;
  x?: number;
  y?: number;
  color?: string;
  barColor?: string;
  titleSize?: number;
  subtitleSize?: number;
  fontFamily?: string;
  subtitleFontFamily?: string;
};

export const ChapterTag: React.FC<ChapterTagProps> = ({
  index,
  title,
  subtitle,
  startAt = 0,
  exitAt,
  x = 64,
  y = 44,
  color = "#ffffff",
  barColor = "rgba(255,255,255,0.92)",
  titleSize = 38,
  subtitleSize = 15,
  fontFamily = CN,
  subtitleFontFamily = EN,
}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [startAt, startAt + ENTER], [0, 1], { ...clamp, easing: easeOut });
  const out = exitAt == null ? 1 : interpolate(f, [exitAt, exitAt + EXIT], [1, 0], clamp);
  if (p <= 0 || out <= 0) return null;
  const shadow = "0 2px 14px rgba(0,0,0,0.28)";
  return (
    <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "stretch", gap: 16, opacity: out }}>
      <div style={{ width: 4, borderRadius: 2, background: barColor, transformOrigin: "top", transform: `scaleY(${p})`, boxShadow: shadow }} />
      <div style={{ opacity: p, transform: `translateX(${(1 - p) * -12}px)`, color, paddingTop: 2, paddingBottom: 2 }}>
        <div style={{ fontFamily, fontWeight: 700, fontSize: titleSize, lineHeight: 1.15, letterSpacing: "0.02em", whiteSpace: "nowrap", textShadow: shadow }}>
          {index ? `${index}.` : ""}
          {title}
        </div>
        {subtitle ? (
          <div style={{ fontFamily: subtitleFontFamily, fontWeight: 600, fontSize: subtitleSize, marginTop: 8, letterSpacing: "0.16em", whiteSpace: "nowrap", opacity: 0.88, textShadow: shadow }}>
            {subtitle}
          </div>
        ) : null}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------
// demo:暖色底板上,章节 01 入场 → 常驻 → 退场,换成章节 02 入场
// ---------------------------------------------------------------------
export const ChapterTagDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(135deg, #3a2c22 0%, #1c1512 100%)" }}>
    <ChapterTag index="01" title="打造知识管理 Agent" subtitle="AI-powered knowledge management agent" startAt={10} exitAt={80} />
    <ChapterTag index="02" title="「今天吃什么」App" subtitle="Try to build an app with Xcode + Cursor" startAt={92} />
  </AbsoluteFill>
);
export const CHAPTER_TAG_DEMO_DURATION = 150;
