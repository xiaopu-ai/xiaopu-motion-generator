import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

// =====================================================================
// seg-timer · 七段数码管计时器
// 叠在 B-roll 上讲时间:通勤打卡「07:55」、备考计时「00:53:21」。
// 数字用 SVG 画七段(不依赖 DSEG 字体),可斜切、可显示熄灭段;冒号 1 秒一闪
// rate:每过 1 秒成片时间,显示时间走多少秒(0 = 定格的时钟,1 = 实时秒表,60 = 快进)
// =====================================================================

const ENTER = 4;
const EXIT = 6;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 入场帧数(排期用) */
export const segTimerEnterDuration = () => ENTER;

// 段编号:a 上 b 右上 c 右下 d 下 e 左下 f 左上 g 中
const DIGITS: Record<string, string> = {
  "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc",
  "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg",
};

/** 单段的六边形(两端尖),digit 高 h、宽 w、段厚 t */
const segPolygons = (w: number, h: number, t: number) => {
  const g = t * 0.18; // 段与段之间的缝
  const half = t / 2;
  const hor = (y: number) => `${half + g},${y} ${t + g},${y - half} ${w - t - g},${y - half} ${w - half - g},${y} ${w - t - g},${y + half} ${t + g},${y + half}`;
  const ver = (x: number, y0: number, y1: number) => `${x},${y0 + g} ${x + half},${y0 + half + g} ${x + half},${y1 - half - g} ${x},${y1 - g} ${x - half},${y1 - half - g} ${x - half},${y0 + half + g}`;
  const mid = h / 2;
  return {
    a: hor(half), g: hor(mid), d: hor(h - half),
    f: ver(half, half, mid), e: ver(half, mid, h - half),
    b: ver(w - half, half, mid), c: ver(w - half, mid, h - half),
  } as Record<string, string>;
};

export type SegTimerProps = {
  /** 起始显示时间(秒)。时钟 07:55 → 7 * 3600 + 55 * 60 */
  value: number;
  format?: "hh:mm" | "mm:ss" | "hh:mm:ss";
  rate?: number;
  /** 锚点 = 数字整体的中心 */
  x?: number;
  y?: number;
  digitHeight?: number;
  color?: string;
  /** 熄灭段的透明度(0 = 不显示) */
  ghost?: number;
  /** 斜切角度(度),负数向右斜 */
  skew?: number;
  blinkColon?: boolean;
  glow?: boolean;
  startAt?: number;
  exitAt?: number;
};

export const SegTimer: React.FC<SegTimerProps> = ({
  value,
  format = "hh:mm",
  rate = 0,
  x = 960,
  y = 540,
  digitHeight = 110,
  color = "#ffffff",
  ghost = 0.07,
  skew = -6,
  blinkColon = true,
  glow = true,
  startAt = 0,
  exitAt,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = interpolate(f, [startAt, startAt + ENTER], [0, 1], clamp) * (exitAt == null ? 1 : interpolate(f, [exitAt, exitAt + EXIT], [1, 0], clamp));
  if (a <= 0) return null;

  const shown = Math.max(0, Math.floor(value + (Math.max(0, f - startAt) / fps) * rate));
  const hh = String(Math.floor(shown / 3600) % 100).padStart(2, "0");
  const mm = String(Math.floor(shown / 60) % 60).padStart(2, "0");
  const ss = String(shown % 60).padStart(2, "0");
  const text = format === "hh:mm" ? `${hh}:${mm}` : format === "mm:ss" ? `${String(Math.floor(shown / 60) % 100).padStart(2, "0")}:${ss}` : `${hh}:${mm}:${ss}`;

  const h = digitHeight;
  const w = h * 0.52;
  const t = h * 0.12;
  const gap = h * 0.16;
  const colonW = h * 0.3;
  const segs = segPolygons(w, h, t);
  const colonOn = !blinkColon || Math.floor((f - startAt) / (fps / 2)) % 2 === 0;

  let cursor = 0;
  const items: React.ReactNode[] = [];
  [...text].forEach((ch, i) => {
    if (ch === ":") {
      const cx = cursor + colonW / 2;
      [h * 0.3, h * 0.7].forEach((cy, k) => (
        items.push(<rect key={`c${i}${k}`} x={cx - t / 2} y={cy - t / 2} width={t} height={t} fill={color} opacity={colonOn ? 1 : ghost} />)
      ));
      cursor += colonW;
      return;
    }
    const on = DIGITS[ch] ?? "";
    items.push(
      <g key={`d${i}`} transform={`translate(${cursor},0)`}>
        {Object.entries(segs).map(([k, pts]) => (
          <polygon key={k} points={pts} fill={color} opacity={on.includes(k) ? 1 : ghost} />
        ))}
      </g>,
    );
    cursor += w + gap;
  });
  const total = cursor - gap;

  return (
    <svg
      width={total + h}
      height={h + 20}
      viewBox={`${-h / 2} -10 ${total + h} ${h + 20}`}
      style={{ position: "absolute", left: x - (total + h) / 2, top: y - (h + 20) / 2, opacity: a, overflow: "visible", filter: glow ? `drop-shadow(0 0 ${h * 0.05}px ${color}88) drop-shadow(0 2px 8px rgba(0,0,0,0.4))` : undefined }}
    >
      <g transform={`skewX(${skew})`}>{items}</g>
    </svg>
  );
};

// ---------------------------------------------------------------------
// demo:① 定格时钟 07:55(冒号闪)② 备考秒表从 00:53:21 快进
// ---------------------------------------------------------------------
export const SegTimerDemo: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "linear-gradient(160deg, #5b6470 0%, #2b2f36 100%)" }}>
      {f < 90 ? <SegTimer value={7 * 3600 + 55 * 60} format="hh:mm" startAt={6} exitAt={84} /> : <SegTimer value={53 * 60 + 21} format="hh:mm:ss" rate={40} digitHeight={80} blinkColon={false} startAt={92} />}
    </AbsoluteFill>
  );
};
export const SEG_TIMER_DEMO_DURATION = 180;
