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
// 【母版】LogoAssembleOutro —— 碎片聚合 logo 收尾
// 上一镜画面（bg/bgSrc）模糊压暗退为背景，logo 碎片从四周
// 带旋转飞入逐个 spring 归位，字标从图标后滑出，整组居中定格。
// 注意：pieces/bg 是 React 节点 → 不能放 defaultProps，注册 demo 要包 wrapper。
// ============================================================

export type LogoAssembleOutroProps = {
  pieces: React.ReactNode[]; // 每片在 markW×markH 盒内绝对定位好（归位后的姿态）
  markW?: number;
  markH?: number;
  wordmark?: string;
  wordmarkSize?: number;
  wordmarkColor?: string;
  bg?: React.ReactNode; // 上一镜画面（与 bgSrc 二选一；都缺省则内置暗渐变）
  bgSrc?: string;
  bgBlur?: number; // 背景终态模糊
  bgDim?: number; // 背景终态亮度
  stagger?: number; // 碎片入场间隔帧
  holdFrames?: number;
  startFrame?: number;
  sfx?: { tick: string; impact: string } | false;
};

const DEFAULT_SFX = {
  tick: "library/sfx/tick.wav",
  impact: "library/sfx/impact.wav",
};

const FONT =
  '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC", Arial, sans-serif';

const PIECES_AT = 8;
const PIECE_SETTLE = 14;

const wordAt = (n: number, stagger: number) => PIECES_AT + (n - 1) * stagger + PIECE_SETTLE;

export const logoAssembleOutroDuration = (
  pieceCount: number,
  { stagger = 4, holdFrames = 45 } = {}
) => wordAt(pieceCount, stagger) + 18 + holdFrames;

export const LogoAssembleOutro: React.FC<LogoAssembleOutroProps> = ({
  pieces,
  markW = 240,
  markH = 280,
  wordmark = "",
  wordmarkSize = 110,
  wordmarkColor = "#F4F4F7",
  bg,
  bgSrc,
  bgBlur = 18,
  bgDim = 0.32,
  stagger = 4,
  holdFrames = 45,
  startFrame = 0,
  sfx = DEFAULT_SFX,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);
  void holdFrames;

  const tWord = wordAt(pieces.length, stagger);

  // 背景退场：清晰 → 模糊压暗
  const bgP = interpolate(local, [0, 14], [0, 1], { extrapolateRight: "clamp" });
  const blur = bgBlur * bgP;
  const dim = 1 - (1 - bgDim) * bgP;

  // 字标滑出 + 整组居中重排
  const wordS = spring({ frame: Math.max(0, local - tWord), fps, config: { damping: 15, mass: 0.9 } });
  const gapPx = 44;
  const wordW = wordmark ? wordmark.length * wordmarkSize * 0.55 : 0;
  const groupShift = wordmark ? (-(wordW + gapPx) / 2) * wordS : 0;

  return (
    <AbsoluteFill style={{ background: "#050507", overflow: "hidden", fontFamily: FONT }}>
      {sfx &&
        pieces.map((_, i) => (
          <Sequence key={`tick-${i}`} from={startFrame + PIECES_AT + i * stagger}>
            <Audio src={staticFile(sfx.tick)} volume={0.35} />
          </Sequence>
        ))}
      {sfx && (
        <Sequence from={startFrame + tWord + 8}>
          <Audio src={staticFile(sfx.impact)} volume={0.75} />
        </Sequence>
      )}

      {/* 背景 */}
      <AbsoluteFill style={{ filter: `blur(${blur}px) brightness(${dim})`, transform: "scale(1.06)" }}>
        {bg ??
          (bgSrc ? (
            <Img
              src={staticFile(bgSrc)}
              style={{ width: "100%", height: "100%", objectFit: "cover", maxWidth: "none" }}
            />
          ) : (
            <AbsoluteFill
              style={{
                background:
                  "radial-gradient(ellipse 70% 60% at 50% 40%, #16161D 0%, #0A0A0D 70%)",
              }}
            />
          ))}
      </AbsoluteFill>
      {/* 背景再压一层，保证 logo 对比度 */}
      <AbsoluteFill style={{ background: "rgba(0,0,0,0.25)", opacity: bgP }} />

      {/* logo 组（mark + wordmark） */}
      <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "relative", transform: `translateX(${groupShift}px)` }}>
          {/* mark：碎片归位 */}
          <div style={{ position: "relative", width: markW, height: markH }}>
            {pieces.map((node, i) => {
              const t = local - (PIECES_AT + i * stagger);
              const s = spring({ frame: Math.max(0, t), fps, config: { damping: 12, mass: 0.7 } });
              // 确定性散开姿态：黄金角分布 + 交替旋向
              const ang = (i * 137.5 * Math.PI) / 180;
              const dist = (1 - s) * (300 + (i % 3) * 130);
              const rot = (1 - s) * (i % 2 === 0 ? 1 : -1) * (50 + ((i * 23) % 40));
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    inset: 0,
                    transform: `translate(${Math.cos(ang) * dist}px, ${
                      Math.sin(ang) * dist
                    }px) rotate(${rot}deg)`,
                    opacity: t < 0 ? 0 : Math.min(1, s * 1.8),
                  }}
                >
                  {node}
                </div>
              );
            })}
          </div>
          {/* wordmark：从 mark 后滑出 */}
          {wordmark && (
            <div
              style={{
                position: "absolute",
                left: markW + gapPx,
                top: "50%",
                transform: "translateY(-50%)",
                overflow: "hidden",
                width: wordW + 20,
              }}
            >
              <div
                style={{
                  fontSize: wordmarkSize,
                  fontWeight: 800,
                  letterSpacing: 1,
                  color: wordmarkColor,
                  whiteSpace: "nowrap",
                  transform: `translateX(${(1 - wordS) * -55}%)`,
                  opacity: Math.min(1, wordS * 1.5),
                }}
              >
                {wordmark}
              </div>
            </div>
          )}
        </div>
      </AbsoluteFill>

      {/* 暗角 */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 78% 72% at 50% 50%, transparent 50%, rgba(0,0,0,0.6) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
