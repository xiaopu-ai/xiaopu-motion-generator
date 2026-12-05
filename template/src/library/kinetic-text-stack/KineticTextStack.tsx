import React from "react";
import {
  AbsoluteFill,
  Audio,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// ============================================================
// 【母版】KineticTextStack —— 暗底大字观点堆叠
// 大字观点逐行砸入并停留在画面上（与"锚点闪切"的单点反复相对，
// 这是"观点罗列"语法），重点词强调色，背后半透明英文装饰词慢漂。
// 出处：）
// 背景：默认内置暗色渐变；接正片时用 children 传调暗的 b-roll。
// ============================================================

export type StackLine = {
  text: string;
  emphasis?: string; // text 中要标强调色的子串
  atFrame?: number; // 入场帧（相对 startFrame）；缺省按 2 拍/行排
  ghost?: string; // 这行背后的英文装饰词
};

export type KineticTextStackProps = {
  lines: StackLine[];
  startFrame?: number;
  bpm?: number;
  accent?: string; // 强调色，参考片为红
  fontSize?: number;
  /** 背景层（如调暗的 <OffthreadVideo>）；缺省内置暗渐变 */
  children?: React.ReactNode;
  sfxImpact?: string | false; // 每行入场的砸点音效
};

export const kineticStackDuration = (
  lines: StackLine[],
  { fps = 30, bpm = 120, tailFrames = 60 } = {}
) => {
  const beat = Math.round((60 / bpm) * fps);
  const last = lines[lines.length - 1]?.atFrame ?? (lines.length - 1) * beat * 2;
  return last + tailFrames;
};

export const KineticTextStack: React.FC<KineticTextStackProps> = ({
  lines,
  startFrame = 0,
  bpm = 120,
  accent = "#E5392E",
  fontSize = 92,
  children,
  sfxImpact = "library/sfx/impact.wav",
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);
  const beat = Math.round((60 / bpm) * fps);
  const ats = lines.map((l, i) => l.atFrame ?? i * beat * 2);

  const renderLine = (l: StackLine) => {
    if (!l.emphasis || !l.text.includes(l.emphasis)) return l.text;
    const [pre, ...rest] = l.text.split(l.emphasis);
    return (
      <>
        {pre}
        <span style={{ color: accent }}>{l.emphasis}</span>
        {rest.join(l.emphasis)}
      </>
    );
  };

  return (
    <AbsoluteFill style={{ background: "#0B0B0D", overflow: "hidden" }}>
      {/* 背景：外部 b-roll 或内置暗渐变 */}
      {children ?? (
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse ${width * 0.6}px ${
              height * 0.55
            }px at 50% 42%, #1C1C22 0%, #0B0B0D 70%)`,
          }}
        />
      )}
      {/* 四角暗角，把视线收进中心 */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 70% 65% at 50% 50%, transparent 55%, rgba(0,0,0,0.6) 100%)",
        }}
      />

      {/* 音效：每行一记砸点 */}
      {sfxImpact &&
        ats.map((at, i) => (
          <Sequence key={`hit-${i}`} from={startFrame + at}>
            <Audio src={staticFile(sfxImpact)} volume={0.5 + i * 0.08} />
          </Sequence>
        ))}

      {/* 文字堆叠 */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "column",
          gap: Math.round(fontSize * 0.45),
        }}
      >
        {lines.map((l, i) => {
          const t = local - ats[i];
          if (t < 0) return null;
          const s = spring({ frame: t, fps, config: { damping: 11, mass: 0.5 } });
          const scaleV = interpolate(s, [0, 1], [1.55, 1]);
          const blur = interpolate(s, [0, 1], [10, 0]);
          // 砸落瞬间整屏震一下的错觉：本行投影从大到小收紧
          const shadow = interpolate(s, [0, 1], [40, 14]);
          return (
            <div key={i} style={{ position: "relative" }}>
              {/* 背后英文装饰词 */}
              {l.ghost && (
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "50%",
                    transform: "translate(-46%, -68%)",
                    fontFamily: 'Georgia, "Times New Roman", serif',
                    fontStyle: "italic",
                    fontSize: fontSize * 0.52,
                    whiteSpace: "nowrap",
                    color: i === lines.length - 1 ? accent : "#fff",
                    opacity: interpolate(s, [0, 1], [0, 0.12]),
                  }}
                >
                  {l.ghost}
                </div>
              )}
              <div
                style={{
                  fontFamily:
                    '-apple-system, "PingFang SC", "Hiragino Sans GB", sans-serif',
                  fontWeight: 900,
                  fontSize,
                  color: "#fff",
                  letterSpacing: 4,
                  whiteSpace: "nowrap",
                  transform: `scale(${scaleV})`,
                  filter: `blur(${blur}px)`,
                  textShadow: `0 ${Math.round(shadow / 3)}px ${shadow}px rgba(0,0,0,0.9)`,
                }}
              >
                {renderLine(l)}
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
