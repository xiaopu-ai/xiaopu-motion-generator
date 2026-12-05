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
// 【母版】ChapterTitle3D —— 章节预告 · 3D 金属字逐个弹出
// 暗调氛围背景（AI 生图或内置渐变）模糊起幅渐清晰，
// 多个章节词以 3D 金属质感逐个卡点弹出、错落悬浮，
// 最后一个词强调色 + riser→impact 收尾。
// 出处： X 层」章节卡）
// 注意：字必须代码画（要逐个卡点入场），背景图只管氛围、中心 60% 留空。
// ============================================================

export type ChapterTitle3DProps = {
  items: string[]; // 如 ["第一层","第二层","第三层","第四层"]
  ghosts?: string[]; // 各词背后的英文装饰（可缺省）
  emphasisIndex?: number; // 强调哪个词，默认最后一个
  startFrame?: number;
  bpm?: number;
  accent?: string;
  bgSrc?: string; // 氛围背景图 staticFile 路径；缺省内置暗渐变
  sfx?: { hit: string; riser: string; impact: string } | false;
};

const DEFAULT_SFX = {
  hit: "library/sfx/tick.wav",
  riser: "library/sfx/riser.wav",
  impact: "library/sfx/impact.wav",
};

// 错落布局（画布百分比），仿参考片绕中心物件的悬浮感
const SLOTS4 = [
  { x: 27, y: 30, rotY: -16, size: 1.0 },
  { x: 66, y: 26, rotY: 14, size: 0.92 },
  { x: 24, y: 58, rotY: -12, size: 0.96 },
  { x: 64, y: 64, rotY: 16, size: 1.12 },
  { x: 45, y: 42, rotY: 0, size: 1.0 }, // 超过 4 个词时兜底
];
// 三词专用：上二下一（强调词居中靠下），避免四角缺一只角的失衡
const SLOTS3 = [
  { x: 28, y: 28, rotY: -14, size: 0.95 },
  { x: 71, y: 30, rotY: 14, size: 0.95 },
  { x: 50, y: 66, rotY: 0, size: 1.15 },
];

export const chapterTitle3DDuration = (
  itemCount: number,
  { fps = 30, bpm = 120, tailFrames = 75 } = {}
) => {
  const beat = Math.round((60 / bpm) * fps);
  return 12 + itemCount * beat + tailFrames; // 12 帧模糊起幅
};

export const ChapterTitle3D: React.FC<ChapterTitle3DProps> = ({
  items,
  ghosts,
  emphasisIndex,
  startFrame = 0,
  bpm = 120,
  accent = "#E5392E",
  bgSrc,
  sfx = DEFAULT_SFX,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);
  const beat = Math.round((60 / bpm) * fps);
  const emph = emphasisIndex ?? items.length - 1;
  const ats = items.map((_, i) => 12 + i * beat); // 起幅后每拍一个
  const lastAt = ats[ats.length - 1];
  const riserFrames = Math.round(1.8 * fps);

  // 背景模糊起幅
  const bgBlur = interpolate(local, [0, 14], [16, 0], {
    extrapolateRight: "clamp",
  });
  const bgScale = interpolate(local, [0, 14], [1.08, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: "#0A0A0C", overflow: "hidden" }}>
      {/* 音效 */}
      {sfx &&
        ats.map((at, i) => (
          <Sequence key={`hit-${i}`} from={startFrame + at}>
            <Audio
              src={staticFile(i === emph ? sfx.impact : sfx.hit)}
              playbackRate={i === emph ? 1 : 0.7} // tick 降速近似金属 hit
              volume={i === emph ? 0.85 : 0.6}
            />
          </Sequence>
        ))}
      {sfx && lastAt - riserFrames > 0 && (
        <Sequence from={startFrame + lastAt - riserFrames}>
          <Audio src={staticFile(sfx.riser)} volume={0.45} />
        </Sequence>
      )}

      {/* 背景：生图或内置暗渐变 */}
      <AbsoluteFill
        style={{
          filter: `blur(${bgBlur}px) brightness(0.7)`,
          transform: `scale(${bgScale})`,
        }}
      >
        {bgSrc ? (
          <Img
            src={staticFile(bgSrc)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              maxWidth: "none",
            }}
          />
        ) : (
          <AbsoluteFill
            style={{
              background: `radial-gradient(ellipse ${width * 0.55}px ${
                height * 0.6
              }px at 50% 75%, #2A2118 0%, #14100C 55%, #0A0A0C 100%)`,
            }}
          />
        )}
      </AbsoluteFill>
      {/* 暗角 */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 75% 70% at 50% 50%, transparent 50%, rgba(0,0,0,0.65) 100%)",
        }}
      />

      {/* 3D 金属字 */}
      <AbsoluteFill style={{ perspective: 900 }}>
        {items.map((word, i) => {
          const t = local - ats[i];
          if (t < 0) return null;
          const SLOTS = items.length === 3 ? SLOTS3 : SLOTS4;
          const slot = SLOTS[Math.min(i, SLOTS.length - 1)];
          const s = spring({ frame: t, fps, config: { damping: 10, mass: 0.6 } });
          const scaleV = interpolate(s, [0, 1], [2.2, 1]);
          const op = interpolate(s, [0, 0.35], [0, 1], {
            extrapolateRight: "clamp",
          });
          // 悬浮微漂
          const floatY = Math.sin((local + i * 37) / 22) * 5;
          const isEmph = i === emph;
          const size = Math.round(96 * slot.size * (isEmph ? 1.15 : 1));
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: `${slot.x}%`,
                top: `${slot.y}%`,
                transform: `translate(-50%, -50%) translateY(${floatY}px) rotateY(${slot.rotY}deg) scale(${scaleV})`,
                opacity: op,
              }}
            >
              {/* 背后英文装饰 */}
              {ghosts?.[i] && (
                <div
                  style={{
                    position: "absolute",
                    left: "8%",
                    top: "78%",
                    fontFamily: 'Georgia, "Times New Roman", serif',
                    fontStyle: "italic",
                    fontSize: size * 0.26,
                    whiteSpace: "nowrap",
                    color: isEmph ? accent : "#C8B68C",
                    opacity: 0.5,
                  }}
                >
                  {ghosts[i]}
                </div>
              )}
              <div
                style={{
                  fontFamily:
                    '"Songti SC", "STSong", "Hiragino Mincho ProN", serif',
                  fontWeight: 900,
                  fontSize: size,
                  letterSpacing: 6,
                  whiteSpace: "nowrap",
                  // 金属渐变字
                  background: isEmph
                    ? `linear-gradient(178deg, ${accent} 20%, #7A130C 90%)`
                    : "linear-gradient(178deg, #F4E9D0 12%, #C8B68C 45%, #6E5F43 78%, #A99368 100%)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                  filter:
                    "drop-shadow(0 3px 1px rgba(0,0,0,0.85)) drop-shadow(0 14px 22px rgba(0,0,0,0.7))",
                }}
              >
                {word}
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
