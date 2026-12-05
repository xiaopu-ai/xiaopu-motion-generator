import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// ============================================================
// 【母版】ScreenshotFlow —— 截图走马灯
// 真实界面截图按固定节奏硬切（默认 0.8s/张），整图 contain 居中、
// 交替微歪斜，每张可框选一个重点区（如薪资）延迟红框 pop，
// 右上计数角标累加。锚点闪切的"无锚点"姊妹版：
// anchor-flash 论证"一个词被反复提到"，screenshot-flow 论证"一类东西有很多"。
// ============================================================

export type FlowShot = {
  src: string; // staticFile 相对路径
  imgW: number;
  imgH: number;
  /** 重点区在原图中的像素框（如薪资数字），切入约 5 帧后红框 pop */
  highlight?: { x: number; y: number; w: number; h: number };
  label?: string; // 左下角标（如 "字节跳动 · 70-100K·15薪"）
};

export type ScreenshotFlowProps = {
  shots: FlowShot[];
  startFrame?: number;
  framesPerShot?: number; // 默认 24（0.8s @30fps）
  accent?: string;
  counterLabel?: string; // 计数角标前缀，如 "岗位"
  showCounter?: boolean;
  tiltDeg?: number; // 交替歪斜幅度
  sfxTick?: string | false;
};

export const screenshotFlowDuration = (
  shotCount: number,
  framesPerShot = 24
) => shotCount * framesPerShot;

export const ScreenshotFlow: React.FC<ScreenshotFlowProps> = ({
  shots,
  startFrame = 0,
  framesPerShot = 24,
  accent = "#E5392E",
  counterLabel = "",
  showCounter = true,
  tiltDeg = 1,
  sfxTick = "library/sfx/tick.wav",
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);

  const idx = Math.min(shots.length - 1, Math.floor(local / framesPerShot));
  const fresh = local - idx * framesPerShot;
  const s = shots[idx];

  // contain 居中
  const maxW = width * 0.86;
  const maxH = height * 0.88;
  const scale = Math.min(maxW / s.imgW, maxH / s.imgH);
  const dispW = s.imgW * scale;
  const dispH = s.imgH * scale;
  const left = (width - dispW) / 2;
  const top = (height - dispH) / 2;

  const rot = (idx % 2 === 0 ? 1 : -1) * tiltDeg;
  // 每张常驻缓慢推近，画面不死站
  const drift = 1 + (fresh / framesPerShot) * 0.015;

  // 重点区红框：切入 5 帧后 pop
  const hlSpring = spring({
    frame: fresh - 5,
    fps,
    config: { damping: 10, mass: 0.4 },
  });
  const hlScale = fresh < 5 ? 0 : interpolate(hlSpring, [0, 1], [1.35, 1]);
  const hlOpacity = fresh < 5 ? 0 : interpolate(hlSpring, [0, 0.4], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: "#0B0B0D", overflow: "hidden" }}>
      {/* 每切一声咔哒 */}
      {sfxTick &&
        shots.map((_, i) => (
          <Sequence key={`tick-${i}`} from={startFrame + i * framesPerShot}>
            <Audio src={staticFile(sfxTick)} volume={0.55} />
          </Sequence>
        ))}

      {/* 同图模糊打底填边 */}
      <AbsoluteFill style={{ filter: "blur(32px) brightness(0.35)" }}>
        <Img
          src={staticFile(s.src)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            maxWidth: "none",
          }}
        />
      </AbsoluteFill>

      {/* 截图主体 */}
      <AbsoluteFill
        style={{
          transform: `rotate(${rot}deg) scale(${drift})`,
          transformOrigin: "50% 50%",
        }}
      >
        <div
          style={{
            position: "absolute",
            left,
            top,
            width: dispW,
            height: dispH,
            borderRadius: 14,
            overflow: "hidden",
            boxShadow: "0 30px 80px rgba(0,0,0,0.65)",
            outline: "1px solid rgba(255,255,255,0.12)",
          }}
        >
          <Img
            src={staticFile(s.src)}
            style={{
              width: "100%",
              height: "100%",
              maxWidth: "none",
              filter: fresh < 2 ? "brightness(1.4)" : "none",
            }}
          />
          {/* 重点区红框（图内坐标 → 显示坐标） */}
          {s.highlight && (
            <div
              style={{
                position: "absolute",
                left: s.highlight.x * scale - 10,
                top: s.highlight.y * scale - 8,
                width: s.highlight.w * scale + 20,
                height: s.highlight.h * scale + 16,
                border: `4px solid ${accent}`,
                borderRadius: 8,
                boxShadow: `0 0 28px ${accent}66`,
                transform: `scale(${hlScale})`,
                opacity: hlOpacity,
              }}
            />
          )}
        </div>
      </AbsoluteFill>

      {/* 计数角标 */}
      {showCounter && (
        <div
          style={{
            position: "absolute",
            top: 44,
            right: 60,
            fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
            fontSize: 32,
            fontWeight: 700,
            color: "#fff",
            background: "rgba(0,0,0,0.6)",
            border: `2px solid ${accent}`,
            borderRadius: 10,
            padding: "8px 20px",
            letterSpacing: 2,
          }}
        >
          {counterLabel}
          {String(idx + 1).padStart(2, "0")}/{shots.length}
        </div>
      )}

      {/* 来源/岗位角标 */}
      {s.label && (
        <div
          style={{
            position: "absolute",
            bottom: 44,
            left: 60,
            fontFamily:
              '-apple-system, "PingFang SC", "Hiragino Sans GB", sans-serif',
            fontSize: 26,
            color: "#fff",
            background: "rgba(0,0,0,0.6)",
            borderRadius: 8,
            padding: "8px 18px",
          }}
        >
          {s.label}
        </div>
      )}
    </AbsoluteFill>
  );
};
