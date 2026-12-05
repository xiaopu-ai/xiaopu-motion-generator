import React from "react";
import { AbsoluteFill, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";

// =====================================================================
// screen-stage · 录屏底板舞台
// 录屏 / 截图从不裸铺满屏:垫一张方格纸或渐变底板,窗口居中偏上、圆角 + 柔投影,下方留字幕区
// 时序:切进来先亮 enterAt 帧空底板,窗口再淡入 + 从 0.965 放大、上浮 16px(16 帧)
// 窗口内容是 children:<OffthreadVideo>(录屏)或 <Img>(截图),铺满窗口
// =====================================================================

const EXIT = 8;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.bezier(0.22, 1, 0.36, 1);

export type StageBackground =
  | { type: "grid"; color?: string; lineColor?: string; cell?: number; line?: number }
  | { type: "gradient"; from?: string; to?: string; angle?: number }
  | { type: "color"; color: string };

/** 空底板帧 + 窗口入场帧(排期用) */
export const screenStageEnterDuration = (enterAt = 2, enterFrames = 16) => enterAt + enterFrames;

export const StageBackdrop: React.FC<{ background?: StageBackground }> = ({ background = { type: "grid" } }) => {
  if (background.type === "grid") {
    const { color = "#E7DDCF", lineColor = "rgba(255,255,255,0.55)", cell = 28, line = 1 } = background;
    return (
      <AbsoluteFill
        style={{
          backgroundColor: color,
          backgroundImage: `linear-gradient(${lineColor} ${line}px, transparent ${line}px), linear-gradient(90deg, ${lineColor} ${line}px, transparent ${line}px)`,
          backgroundSize: `${cell}px ${cell}px`,
          backgroundPosition: "-1px -1px",
        }}
      >
        {/* 轻暗角,让中间的窗口更聚焦 */}
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(60,40,20,0.14) 100%)" }} />
      </AbsoluteFill>
    );
  }
  if (background.type === "gradient") {
    const { from = "#F7CDB4", to = "#E0715B", angle = 160 } = background;
    return <AbsoluteFill style={{ background: `linear-gradient(${angle}deg, ${from} 0%, ${to} 100%)` }} />;
  }
  return <AbsoluteFill style={{ background: background.color }} />;
};

export type ScreenStageProps = {
  children: React.ReactNode;
  background?: StageBackground;
  /** 窗口宽度;高度 = 宽 / aspectRatio */
  windowWidth?: number;
  aspectRatio?: number;
  /** 窗口中心相对画面中心的纵向偏移(负数向上,给字幕留位置) */
  offsetY?: number;
  radius?: number;
  shadow?: string;
  /** 空底板停留帧数(参考片:先亮 1–2 帧空底板) */
  enterAt?: number;
  enterFrames?: number;
  exitAt?: number;
};

export const ScreenStage: React.FC<ScreenStageProps> = ({
  children,
  background,
  windowWidth = 1280,
  aspectRatio = 16 / 10,
  offsetY = -30,
  radius = 16,
  shadow = "0 34px 80px rgba(40,24,10,0.28), 0 10px 26px rgba(40,24,10,0.18)",
  enterAt = 2,
  enterFrames = 16,
  exitAt,
}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [enterAt, enterAt + enterFrames], [0, 1], { ...clamp, easing: easeOut });
  const out = exitAt == null ? 1 : interpolate(f, [exitAt, exitAt + EXIT], [1, 0], clamp);
  const h = windowWidth / aspectRatio;
  return (
    <AbsoluteFill>
      <StageBackdrop background={background} />
      {p > 0 && out > 0 ? (
        <div
          style={{
            position: "absolute",
            left: 960 - windowWidth / 2,
            top: 540 - h / 2 + offsetY,
            width: windowWidth,
            height: h,
            borderRadius: radius,
            overflow: "hidden",
            background: "#fff",
            boxShadow: shadow,
            opacity: p * out,
            transform: `translateY(${(1 - p) * 16}px) scale(${0.965 + 0.035 * p})`,
          }}
        >
          {children}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------
// demo:① 方格纸底板 + 截图窗口 ② 渐变底板 + 同一截图
// ---------------------------------------------------------------------
const SHOT = "library/props/_contact-sheet.jpg";
const shot = <Img src={staticFile(SHOT)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top", maxWidth: "none" }} />;

export const ScreenStageDemo: React.FC = () => (
  <AbsoluteFill>
    <Sequence durationInFrames={90}>
      <ScreenStage windowWidth={820} aspectRatio={1194 / 1000} exitAt={82}>
        {shot}
      </ScreenStage>
    </Sequence>
    <Sequence from={90}>
      <ScreenStage background={{ type: "gradient" }} windowWidth={820} aspectRatio={1194 / 1000}>
        {shot}
      </ScreenStage>
    </Sequence>
  </AbsoluteFill>
);
export const SCREEN_STAGE_DEMO_DURATION = 180;
