import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

// ============================================================
// loop-ring-outro 收幕母版：横线时间轴弯成旋转圆环 + 环上环形文字 +
// 中心标题「居中放大入场后停住」+ 副标 + 角标命令行。环与文字同心于屏幕正中（无穿模）。
// 自包含：颜色/文案/节奏全走 props 带默认值，不依赖任何项目代码。
// 出处： 片尾。
// ============================================================

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export type LoopRingOutroProps = {
  title?: string; // 中心大字（如频道名"我是小普"）
  subtitle?: string; // 副标（如"我们下期见"）
  ringText?: string; // 环上循环文字（自动重复填满）
  cornerText?: string; // 左下/底部角标（命令行风，可空）
  startFrame?: number;
  /** 横线弯成环的用时 */
  bendFrames?: number;
  /** 中心标题/副标延迟入场帧数(环/角标不受影响)。用于"收幕视觉先起、
      自我介绍那句旁白到点再出标题"的对齐场景(默认 0) */
  titleDelayFrames?: number;
  bg?: string; // 背景色
  ring?: string; // 环线/角标强调色
  accent?: string; // 流动光点色
  text?: string; // 主文字色
  muted?: string; // 副文字色
  titleFontFamily?: string;
  bodyFontFamily?: string;
  decoFontFamily?: string;
  /** 背景层（视频底/渐变），叠在最底；缺省纯色 */
  children?: React.ReactNode;
};

export const loopRingOutroDuration = (tailFrames = 90, bendFrames = 28) => bendFrames + tailFrames;

export const LoopRingOutro: React.FC<LoopRingOutroProps> = ({
  title = "我是小普",
  subtitle = "我们下期见",
  ringText = "LOOP ENGINEER · LOOP ENGINEER · ",
  cornerText = "$ while (true) keep_learning()",
  startFrame = 0,
  bendFrames = 28,
  titleDelayFrames = 0,
  bg = "#07090F",
  ring = "#E5392E",
  accent = "#E5A42E",
  text = "#F2F4F8",
  muted = "#8A93A6",
  titleFontFamily = '"ZhuoTeYueDongHei", "PingFang SC", sans-serif',
  bodyFontFamily = '"PingFang SC", sans-serif',
  decoFontFamily = '"Platypi", serif',
  children,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const e = frame - startFrame;

  const cx = width / 2;
  const cy = height / 2;
  const R = Math.min(width, height) * 0.28;

  // 横线（贯穿画面）弯成圆环
  const bendP = clamp01((e - 4) / bendFrames);
  const spin = e * 0.018;
  const pts: string[] = [];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64;
    const lx = width * 0.13 + t * width * 0.74;
    const ly = cy;
    const ang = -Math.PI / 2 + t * Math.PI * 2 + spin;
    const ax = cx + R * Math.cos(ang);
    const ay = cy + R * Math.sin(ang);
    pts.push(`${lx + (ax - lx) * bendP},${ly + (ay - ly) * bendP}`);
  }

  // 标题：居中放大入场后停住(可整体延迟,环先转、标题后出)
  const te = e - titleDelayFrames;
  const settleP = clamp01(te / 22);
  const titleScale = 1.0 + (1 - settleP) * 0.5;

  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      {children}
      <svg width={width} height={height} style={{ position: "absolute" }}>
        <polyline points={pts.join(" ")} fill="none" stroke={ring} strokeWidth={5} strokeLinecap="round" opacity={0.95} />
        {bendP >= 1 && (
          <circle cx={cx + R * Math.cos(-Math.PI / 2 + spin * 4)} cy={cy + R * Math.sin(-Math.PI / 2 + spin * 4)} r={9} fill={accent} />
        )}
      </svg>
      {/* 环上环形文字 */}
      {bendP >= 1 &&
        Array.from(ringText).map((ch, i) => {
          const ang = (i / ringText.length) * Math.PI * 2 + spin * 1.6;
          const r = R + 52;
          return (
            <span
              key={i}
              style={{
                position: "absolute",
                left: cx + r * Math.cos(ang) - 11,
                top: cy + r * Math.sin(ang) - 13,
                fontFamily: decoFontFamily,
                fontSize: 24,
                color: muted,
                transform: `rotate(${(ang * 180) / Math.PI + 90}deg)`,
                opacity: clamp01((e - bendFrames) / 12),
              }}
            >
              {ch}
            </span>
          );
        })}
      {/* 中心标题（居中放大停住） */}
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ textAlign: "center", transform: `scale(${titleScale})`, opacity: interpolate(te, [0, 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ fontFamily: titleFontFamily, fontSize: 132, color: text, textShadow: "0 6px 36px rgba(0,0,0,0.85)", whiteSpace: "nowrap" }}>{title}</div>
          {subtitle && <div style={{ fontFamily: bodyFontFamily, fontSize: 52, color: text, marginTop: 18, textShadow: "0 3px 18px rgba(0,0,0,0.9)" }}>{subtitle}</div>}
        </div>
      </AbsoluteFill>
      {cornerText && (
        <div style={{ position: "absolute", bottom: 90, width: "100%", textAlign: "center", fontFamily: "SF Mono, Menlo, monospace", fontSize: 26, color: muted, opacity: clamp01((e - bendFrames - 30) / 14) }}>
          {cornerText}
        </div>
      )}
    </AbsoluteFill>
  );
};
