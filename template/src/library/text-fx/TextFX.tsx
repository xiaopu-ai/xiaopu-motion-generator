import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

// ============================================================
// text-fx · 五个 React Bits 字效合包（帧驱动重写）
// SplitChars / GlitchText / ShinyText / DecryptedText / CountUp
// 自包含：颜色/字体/节奏全走 props 带默认值，不依赖项目代码。
// 出处：Eagle「动效参考」React Bits 源码改写（ 项目验证版）。
// ============================================================

const DEFAULT_TITLE_FONT = '"ChillDuanSans", "PingFang SC", sans-serif';
const DEFAULT_MONO_FONT = '"SF Mono", Menlo, monospace';
const DEFAULT_TEXT = "#F2F4F8";
const DEFAULT_MUTED = "#8A93A6";
const DEFAULT_GREEN = "#3FB950";
const DEFAULT_GOLD = "#E5A42E";
const DEFAULT_RED = "#E5392E";
const DEFAULT_CYAN = "#2EC8E5";

// ── SplitChars：逐字弹入（spring damping 12），stagger 可调 ──
export type SplitCharsProps = {
  text: string;
  startAt?: number;
  stagger?: number;
  fontSize?: number;
  color?: string;
  fontWeight?: number;
  fontFamily?: string;
  /** 逐字字号放大终点倍率（如 1.15 用于"越来越长"的字面演绎），默认 1 不放大 */
  growTo?: number;
  style?: React.CSSProperties;
};

export const splitCharsDuration = (text: string, stagger = 2.5, settleFrames = 18) =>
  Math.ceil(text.length * stagger + settleFrames);

export const SplitChars: React.FC<SplitCharsProps> = ({
  text,
  startAt = 0,
  stagger = 2.5,
  fontSize = 96,
  color = DEFAULT_TEXT,
  fontWeight = 600,
  fontFamily = DEFAULT_TITLE_FONT,
  growTo = 1,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const n = text.length;
  return (
    <div style={{ display: "flex", fontFamily, fontSize, color, fontWeight, ...style }}>
      {Array.from(text).map((ch, i) => {
        const p = spring({ frame: frame - startAt - i * stagger, fps, config: { damping: 12 } });
        const sizeMul = growTo === 1 ? 1 : 1 + (growTo - 1) * (n <= 1 ? 1 : i / (n - 1));
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              fontSize: fontSize * sizeMul,
              transform: `translateY(${(1 - p) * 60}px) scale(${0.6 + 0.4 * p})`,
              opacity: p,
              whiteSpace: "pre",
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
};

// ── GlitchText：红青错位 + clip-path 切片抖（React Bits 源码改写）──
// 源码精髓：两个伪元素层 ±10px 错位 + 红/青 text-shadow + clip-path inset 横切片逐帧跳变。
// 帧驱动版：切片上下边界用伪随机（按帧 tick），错位与阴影同源码；包络衰减后定格干净字。
export type GlitchTextProps = {
  text: string;
  startAt?: number;
  /** 抖动持续帧数，之后定格干净字；传大数=持续抖 */
  glitchFor?: number;
  fontSize?: number;
  color?: string;
  fontWeight?: number;
  fontFamily?: string;
  /** ±错位用的两个鬼影色（默认红/青） */
  ghostA?: string;
  ghostB?: string;
  style?: React.CSSProperties;
};

export const glitchTextDuration = (glitchFor = 24, tailFrames = 12) => glitchFor + tailFrames;

export const GlitchText: React.FC<GlitchTextProps> = ({
  text,
  startAt = 0,
  glitchFor = 24,
  fontSize = 120,
  color = DEFAULT_TEXT,
  fontWeight = 900,
  fontFamily = DEFAULT_TITLE_FONT,
  ghostA = DEFAULT_RED,
  ghostB = DEFAULT_CYAN,
  style,
}) => {
  const frame = useCurrentFrame();
  const t = frame - startAt;
  const env = t < 0 ? 0 : t > glitchFor ? 0 : Math.min(1, 1.4 - t / glitchFor);
  const tick = Math.floor(t / 2); // 源码 keyframes 每 5% 跳一档 → 帧驱动每 2 帧换切片
  const rnd = (k: number) => Math.abs(Math.sin(tick * 12.9898 + k * 78.233)) % 1;
  const base: React.CSSProperties = {
    fontFamily,
    fontSize,
    fontWeight,
    whiteSpace: "pre",
    position: "absolute",
    left: 0,
    top: 0,
  };
  const sliceA = { top: 10 + rnd(1) * 30, bottom: 30 + rnd(2) * 35 };
  const sliceB = { top: 40 + rnd(3) * 35, bottom: 5 + rnd(4) * 25 };
  return (
    <div style={{ position: "relative", display: "inline-block", opacity: t < 0 ? 0 : 1, ...style }}>
      <span style={{ ...base, position: "relative", color }}>{text}</span>
      {env > 0 && (
        <>
          <span
            style={{
              ...base,
              color,
              left: 10 * env,
              textShadow: `-5px 0 ${ghostA}`,
              clipPath: `inset(${sliceA.top}% 0 ${sliceA.bottom}% 0)`,
              opacity: 0.9,
            }}
          >
            {text}
          </span>
          <span
            style={{
              ...base,
              color,
              left: -10 * env,
              textShadow: `5px 0 ${ghostB}`,
              clipPath: `inset(${sliceB.top}% 0 ${sliceB.bottom}% 0)`,
              opacity: 0.9,
            }}
          >
            {text}
          </span>
        </>
      )}
    </div>
  );
};

// ── ShinyText：高光带扫过（React Bits ShinyText 重写）──
export type ShinyTextProps = {
  text: string;
  startAt?: number;
  /** 扫一遍用时（帧） */
  sweepFrames?: number;
  fontSize?: number;
  color?: string;
  highlight?: string;
  fontFamily?: string;
  fontWeight?: number;
  style?: React.CSSProperties;
};

export const shinyTextDuration = (sweepFrames = 36) => sweepFrames;

export const ShinyText: React.FC<ShinyTextProps> = ({
  text,
  startAt = 0,
  sweepFrames = 36,
  fontSize = 64,
  color = DEFAULT_TEXT,
  highlight = DEFAULT_GREEN,
  fontFamily = DEFAULT_MONO_FONT,
  fontWeight = 600,
  style,
}) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame - startAt, [0, sweepFrames], [-30, 130], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <span
      style={{
        fontFamily,
        fontSize,
        fontWeight,
        color: "transparent",
        backgroundImage: `linear-gradient(100deg, ${color} ${x - 25}%, ${highlight} ${x}%, ${color} ${x + 25}%)`,
        backgroundClip: "text",
        WebkitBackgroundClip: "text",
        whiteSpace: "pre",
        ...style,
      }}
    >
      {text}
    </span>
  );
};

// ── DecryptedText：乱码逐位锁定（React Bits DecryptedText 重写）──
const DEFAULT_POOL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#$%&@*+=<>/\\01";
export type DecryptedTextProps = {
  text: string;
  startAt?: number;
  /** 每个字符锁定间隔帧 */
  lockEvery?: number;
  fontSize?: number;
  color?: string;
  lockedColor?: string;
  fontFamily?: string;
  pool?: string;
  style?: React.CSSProperties;
};

export const decryptedTextDuration = (text: string, lockEvery = 3, tailFrames = 12) =>
  text.length * lockEvery + tailFrames;

export const DecryptedText: React.FC<DecryptedTextProps> = ({
  text,
  startAt = 0,
  lockEvery = 3,
  fontSize = 96,
  color = DEFAULT_MUTED,
  lockedColor = DEFAULT_TEXT,
  fontFamily = DEFAULT_MONO_FONT,
  pool = DEFAULT_POOL,
  style,
}) => {
  const frame = useCurrentFrame();
  const t = frame - startAt;
  return (
    <div style={{ fontFamily, fontSize, display: "flex", ...style }}>
      {Array.from(text).map((ch, i) => {
        const lockAt = i * lockEvery + 6;
        const locked = t >= lockAt;
        const scrambled = pool[Math.abs(Math.floor(Math.sin(i * 37.1 + Math.floor(t / 2) * 7.3) * 39)) % pool.length];
        if (t < 0) return null;
        return (
          <span key={i} style={{ color: locked ? lockedColor : color, whiteSpace: "pre" }}>
            {locked || ch === " " ? ch : scrambled}
          </span>
        );
      })}
    </div>
  );
};

// ── CountUp：数值缓动 + 落定闪（React Bits CountUp/Counter 重写）──
export type CountUpProps = {
  to: number;
  startAt?: number;
  durationFrames?: number;
  fontSize?: number;
  color?: string;
  /** 落定时闪的强调色 */
  flashColor?: string;
  fontFamily?: string;
  suffix?: string;
  format?: (n: number) => string;
  style?: React.CSSProperties;
};

export const countUpDuration = (durationFrames = 45, flashFrames = 10) => durationFrames + flashFrames;

export const CountUp: React.FC<CountUpProps> = ({
  to,
  startAt = 0,
  durationFrames = 45,
  fontSize = 120,
  color = DEFAULT_TEXT,
  flashColor = DEFAULT_GOLD,
  fontFamily = DEFAULT_MONO_FONT,
  suffix = "",
  format = (n) => n.toLocaleString("en-US"),
  style,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame - startAt, [0, durationFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const eased = 1 - Math.pow(1 - p, 3);
  const val = Math.round(to * eased);
  const sinceLand = frame - startAt - durationFrames;
  const flash = sinceLand >= 0 && sinceLand < 10 ? 1 - sinceLand / 10 : 0;
  return (
    <span
      style={{
        fontFamily,
        fontSize,
        fontWeight: 700,
        color: flash > 0.3 ? flashColor : color,
        transform: `scale(${1 + flash * 0.06})`,
        display: "inline-block",
        ...style,
      }}
    >
      {format(val)}
      {suffix}
    </span>
  );
};
