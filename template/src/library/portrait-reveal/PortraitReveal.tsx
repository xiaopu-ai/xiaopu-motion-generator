import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// ============================================================
// 【母版】PortraitReveal —— 人物快推登场
// 人物照片模糊→清晰 + 快速推近，统一灰度+冷色调（duotone 感），
// 深色径向渐变底，姓名/头衔票签延迟滑入。
// 出处：参考片 S0（开场渐亮慢推）与 S9（模糊快推反转）。
// 无照片时渲染代码剪影占位（demo 用），照片到货传 src 即换真图。
// ============================================================

export type PortraitRevealProps = {
  src?: string; // staticFile 路径；缺省渲染剪影占位
  name: string;
  title?: string; // 头衔小字
  startFrame?: number;
  accent?: string;
  /** 色温：blue=冷蓝（质疑/反转），warm=暖（正面引入） */
  tone?: "blue" | "warm";
  /** slow=渐亮慢推（开场感），fast=模糊快推（反转感，默认） */
  mode?: "slow" | "fast";
  /** cutout=去底图融入暗底（底部渐隐）；card=原图圆角卡片（默认，干净背景的原图直接用） */
  variant?: "cutout" | "card";
  /** 灰度处理。🔴 在世人物禁用灰度（默认 false） */
  mono?: boolean;
};

export const portraitRevealDuration = (tailFrames = 60) => 20 + tailFrames;

const Silhouette: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <circle cx="50" cy="34" r="17" fill="#3A3A44" />
    <path d="M 18 96 Q 18 62 50 62 Q 82 62 82 96 Z" fill="#3A3A44" />
  </svg>
);

export const PortraitReveal: React.FC<PortraitRevealProps> = ({
  src,
  name,
  title,
  startFrame = 0,
  accent = "#E5392E",
  tone = "blue",
  mode = "fast",
  variant = "card",
  mono = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);

  const revealFrames = mode === "fast" ? 10 : 24;
  const blur = interpolate(local, [0, revealFrames], [mode === "fast" ? 14 : 8, 0], {
    extrapolateRight: "clamp",
  });
  const bright = interpolate(local, [0, revealFrames], [mode === "fast" ? 0.85 : 0.35, 1], {
    extrapolateRight: "clamp",
  });
  // 快推：1.18→1.0；慢推：1.0→1.07 持续
  const scale =
    mode === "fast"
      ? interpolate(
          spring({ frame: local, fps, config: { damping: 16, mass: 0.7 } }),
          [0, 1],
          [1.18, 1]
        )
      : 1 + Math.min(local / 240, 1) * 0.07;

  // 票签滑入
  const chip = spring({ frame: local - 12, fps, config: { damping: 13, mass: 0.5 } });
  const chipX = interpolate(chip, [0, 1], [-60, 0]);
  const chipOp = local < 12 ? 0 : interpolate(chip, [0, 0.4], [0, 1], { extrapolateRight: "clamp" });

  const bgTint = tone === "blue" ? "#10203C" : "#2C2113";
  const overlayTint = tone === "blue" ? "rgba(37,99,235,0.18)" : "rgba(229,164,46,0.14)";

  return (
    <AbsoluteFill style={{ background: "#0B0B0D", overflow: "hidden" }}>
      {/* 径向渐变底 */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse ${width * 0.5}px ${height * 0.62}px at 50% 42%, ${bgTint} 0%, #0B0B0D 75%)`,
        }}
      />
      {/* 人物 */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          transform: `scale(${scale})`,
          filter: `blur(${blur}px) brightness(${bright})`,
        }}
      >
        {src ? (
          <Img
            src={staticFile(src)}
            style={{
              height: height * (variant === "card" ? 0.78 : 0.82),
              maxWidth: "none",
              filter: mono ? "grayscale(0.85) contrast(1.06)" : "contrast(1.03)",
              ...(variant === "card"
                ? {
                    borderRadius: 28,
                    outline: "1px solid rgba(255,255,255,0.16)",
                    boxShadow: "0 36px 110px rgba(0,0,0,0.7)",
                  }
                : {}),
            }}
          />
        ) : (
          <Silhouette size={height * 0.66} />
        )}
      </AbsoluteFill>
      {/* duotone 冷色叠层（card 模式减弱，保住原图色彩） */}
      <AbsoluteFill
        style={{
          background: overlayTint,
          mixBlendMode: "soft-light",
          opacity: variant === "card" ? 0.4 : 1,
        }}
      />
      {/* 底部渐隐：仅 cutout 模式（让去底人物融进暗底） */}
      {variant === "cutout" && (
        <AbsoluteFill
          style={{
            background:
              "linear-gradient(to bottom, transparent 62%, rgba(11,11,13,0.9) 100%)",
          }}
        />
      )}
      {/* 姓名票签 */}
      <div
        style={{
          position: "absolute",
          left: 100,
          bottom: 110,
          transform: `translateX(${chipX}px)`,
          opacity: chipOp,
          fontFamily:
            '-apple-system, "PingFang SC", "Hiragino Sans GB", sans-serif',
        }}
      >
        <div
          style={{
            fontSize: 58,
            fontWeight: 900,
            color: "#fff",
            letterSpacing: 3,
            borderLeft: `8px solid ${accent}`,
            paddingLeft: 22,
            lineHeight: 1.15,
          }}
        >
          {name}
        </div>
        {title && (
          <div style={{ fontSize: 27, color: "#8A8A93", marginTop: 12, paddingLeft: 30 }}>
            {title}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
