import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

// ============================================================
// glitch-backdrops · 两款赛博/终端风全屏背景层
// - FaultyTerminalBg：低对比 CRT 扫线 + 字符噪点（暗底终端）
// - LetterGlitchBg：低密度字符闪变（暗底网格，少数 hot 字符着色）
// 自包含：颜色/字体走 props 默认值；尺寸读 useVideoConfig，适配任意画布。
// 出处：Eagle「动效参考」React Bits FaultyTerminal / LetterGlitch 重写（ Hook 段验证版）。
// 伪随机用 Math.sin 不用 Math.random（确定性渲染）。
// ============================================================

const DEFAULT_BG = "#07090F";
const DEFAULT_GREEN = "#3FB950";
const DEFAULT_RED = "#E5392E";
const DEFAULT_LINE = "#2A3140";
const DEFAULT_MONO_FONT = '"SF Mono", Menlo, monospace';

// ── FaultyTerminalBg：CRT 扫线 + 字符噪点 ──
export type FaultyTerminalBgProps = {
  /** 整体强度 0~1（控制字符不透明度与扫线亮带） */
  intensity?: number;
  bg?: string;
  glyphColor?: string;
  fontFamily?: string;
  /** 字符格子大小（像素），越小越密 */
  cell?: number;
  /** 字符稀疏度阈值 0~1，越小字符越少（默认 0.12 ≈ 12% 格子有字符） */
  density?: number;
  glyphs?: string;
  fontSize?: number;
};

export const FaultyTerminalBg: React.FC<FaultyTerminalBgProps> = ({
  intensity = 1,
  bg = DEFAULT_BG,
  glyphColor = DEFAULT_GREEN,
  fontFamily = DEFAULT_MONO_FONT,
  cell = 56,
  density = 0.12,
  glyphs = "01<>/\\{}[]$#*+-=;:",
  fontSize = 26,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const cols = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const items: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const h = Math.sin(c * 127.1 + r * 311.7) * 43758.5453;
      const v = h - Math.floor(h);
      if (v > density) continue;
      const tick = Math.floor(frame / (6 + Math.floor(v * 40)));
      const gi = Math.abs(Math.floor(Math.sin(c * 91.3 + r * 17.7 + tick * 7.1) * 977)) % glyphs.length;
      const a = (0.05 + v * 0.4) * intensity;
      items.push(
        <span
          key={`${r}-${c}`}
          style={{
            position: "absolute",
            left: c * cell,
            top: r * cell,
            fontFamily,
            fontSize,
            color: glyphColor,
            opacity: a,
          }}
        >
          {glyphs[gi]}
        </span>,
      );
    }
  }
  // CRT 扫线：整屏横纹 + 一道缓慢下移的亮带
  const sweepY = ((frame * 2.2) % (height + 400)) - 200;
  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      {items}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `repeating-linear-gradient(180deg, transparent 0px, transparent 3px, ${bg}55 3px, ${bg}55 4px)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: sweepY,
          width: "100%",
          height: 320,
          background: `linear-gradient(180deg, transparent, ${glyphColor}08, transparent)`,
        }}
      />
    </AbsoluteFill>
  );
};

// ── LetterGlitchBg：低密度字符闪变 ──
export type LetterGlitchBgProps = {
  intensity?: number;
  bg?: string;
  /** 默认暗灰字符 */
  baseColor?: string;
  /** 偶发亮起的两色（hot / cool 各 ~7%） */
  hotColor?: string;
  coolColor?: string;
  fontFamily?: string;
  cell?: number;
  density?: number;
  glyphs?: string;
  fontSize?: number;
};

export const LetterGlitchBg: React.FC<LetterGlitchBgProps> = ({
  intensity = 1,
  bg = DEFAULT_BG,
  baseColor = DEFAULT_LINE,
  hotColor = DEFAULT_RED,
  coolColor = DEFAULT_GREEN,
  fontFamily = DEFAULT_MONO_FONT,
  cell = 88,
  density = 0.3,
  glyphs = "ABCDEFGHIKLMNOPRSTUVXZ#$%&",
  fontSize = 34,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const cols = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const items: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const h = Math.sin(c * 269.5 + r * 183.3) * 43758.5453;
      const v = h - Math.floor(h);
      if (v > density) continue;
      const tick = Math.floor(frame / 5);
      const gi = Math.abs(Math.floor(Math.sin(c * 13.3 + r * 71.7 + tick * 3.7) * 633)) % glyphs.length;
      const hot = Math.sin(c * 7.7 + r * 3.3 + tick * 1.9);
      const color = hot > 0.93 ? hotColor : hot < -0.93 ? coolColor : baseColor;
      items.push(
        <span
          key={`${r}-${c}`}
          style={{
            position: "absolute",
            left: c * cell + 20,
            top: r * cell + 10,
            fontFamily,
            fontSize,
            color,
            opacity: (0.18 + v * 0.5) * intensity,
          }}
        >
          {glyphs[gi]}
        </span>,
      );
    }
  }
  return <AbsoluteFill style={{ backgroundColor: bg }}>{items}</AbsoluteFill>;
};
