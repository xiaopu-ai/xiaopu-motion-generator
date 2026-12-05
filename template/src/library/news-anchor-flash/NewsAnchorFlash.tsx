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
// 【母版】NewsAnchorFlash —— 新闻截图锚点闪切
// 多张含同一关键词的截图按加速节奏硬切，关键词通过
// "平移+缩放归一化"钉在画布锚点不动，论证"这个词正被全网反复提到"。
// 出处： 0:11.5 标题闪切）
// 自包含：不依赖任何项目的 theme/shared；素材/音效/颜色全走 props。
// ============================================================

export type AnchorShot = {
  id: string;
  src: string; // staticFile 相对路径
  imgW: number;
  imgH: number;
  box: { x: number; y: number; w: number; h: number }; // 关键词在原图中的包围盒
  source: string; // 媒体名角标
};

export type NewsAnchorFlashProps = {
  shots: AnchorShot[];
  startFrame?: number;
  /** 关键词落点与统一宽度，默认画布正中 150px 宽 */
  anchor?: { x: number; y: number; w: number };
  holdFrames?: number; // 最后一张定格时长
  bpm?: number; // 卡点节奏，首切为整拍
  accent?: string;
  counterLabel?: string; // 计数器文案，如 "提及"
  showCounter?: boolean;
  /** 音效 staticFile 路径；false 关闭（嵌正片已有 BGM 卡点时） */
  sfx?: { tick: string; riser: string; impact: string } | false;
  /** accelerate=慢起加速（默认）；steady=全程匀速高频快切（截图多时用） */
  mode?: "accelerate" | "steady";
  /** steady 模式下每张帧数，默认 9 */
  steadyFrames?: number;
};

const DEFAULT_SFX = {
  tick: "library/sfx/tick.wav",
  riser: "library/sfx/riser.wav", // 1.8s，结尾压定格帧
  impact: "library/sfx/impact.wav",
};
const RISER_SECONDS = 1.8;

// 加速节奏表：整拍起步，逐张 ×1/1.3，最快 4 帧/张
export const buildAnchorSchedule = (n: number, beatFrames: number) =>
  Array.from({ length: n }, (_, i) =>
    Math.max(4, Math.round(beatFrames / Math.pow(1.3, i)))
  );

/** Composition durationInFrames 用：闪切总长 + 定格 */
export const anchorFlashDuration = (
  shotCount: number,
  { fps = 30, bpm = 120, holdFrames = 75 } = {}
) => {
  const beat = Math.round(((60 / bpm) * fps * 100) / 100);
  return (
    buildAnchorSchedule(shotCount, beat).reduce((a, b) => a + b, 0) + holdFrames
  );
};

export const NewsAnchorFlash: React.FC<NewsAnchorFlashProps> = ({
  shots,
  startFrame = 0,
  anchor,
  holdFrames = 75,
  bpm = 120,
  accent = "#2563EB",
  counterLabel = "提及",
  showCounter = true,
  sfx = DEFAULT_SFX,
  mode = "accelerate",
  steadyFrames = 9,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);
  const A = anchor ?? { x: width / 2, y: height / 2, w: 150 };
  const beat = Math.round((60 / bpm) * fps);

  const schedule =
    mode === "steady"
      ? shots.map(() => steadyFrames)
      : buildAnchorSchedule(shots.length, beat);
  const cutStarts = schedule.map((_, i) =>
    schedule.slice(0, i).reduce((a, b) => a + b, 0)
  );
  let idx = shots.length - 1;
  for (let i = 0; i < cutStarts.length; i++) {
    if (local < cutStarts[i] + schedule[i]) {
      idx = i;
      break;
    }
  }
  const isLast = idx === shots.length - 1;
  const holdStart = cutStarts[cutStarts.length - 1];
  const fresh = local - cutStarts[idx]; // 本张切入后经过的帧数

  const s = shots[idx];
  // 锚点对齐：包围盒中心搬到 A，宽度归一化到 A.w
  const scale = A.w / s.box.w;
  const left = A.x - (s.box.x + s.box.w / 2) * scale;
  const top = A.y - (s.box.y + s.box.h / 2) * scale;
  const wordH = s.box.h * scale;

  // 页面轻微歪斜（围绕锚点旋转，词不动、页在晃）；定格张回正
  const rot = isLast ? 0 : (((idx * 53) % 7) - 3) * 0.5;
  // 定格后围绕锚点缓慢推近
  const push = isLast
    ? interpolate(local - holdStart, [0, holdFrames + 30], [1, 1.06], {
        extrapolateRight: "clamp",
      })
    : 1;
  // 定格瞬间高亮框弹一下
  const popSpring = spring({
    frame: local - holdStart,
    fps,
    config: { damping: 9, mass: 0.4 },
  });
  const pop =
    local < holdStart ? 1 : 1 + interpolate(popSpring, [0, 1], [0.18, 0]);

  const boxW = A.w + 36;
  const boxH = wordH + 28;
  const riserFrames = Math.round(RISER_SECONDS * fps);

  return (
    <AbsoluteFill style={{ background: "#191919", overflow: "hidden" }}>
      {/* ===== 音效层 ===== */}
      {sfx &&
        cutStarts.slice(0, -1).map((cs, i) => (
          <Sequence key={`tick-${i}`} from={startFrame + cs}>
            <Audio
              src={staticFile(sfx.tick)}
              playbackRate={mode === "steady" ? 1 + (i % 3) * 0.03 : 1 + i * 0.06}
              volume={0.5 + (i / shots.length) * 0.4}
            />
          </Sequence>
        ))}
      {sfx && (
        <Sequence from={startFrame + Math.max(0, holdStart - riserFrames)}>
          <Audio src={staticFile(sfx.riser)} volume={0.55} />
        </Sequence>
      )}
      {sfx && (
        <Sequence from={startFrame + holdStart}>
          <Audio src={staticFile(sfx.impact)} volume={0.85} />
        </Sequence>
      )}

      {/* 同图模糊打底：锚点对齐可能让截图盖不满画布，露出的边用虚化版填充 */}
      <AbsoluteFill style={{ filter: "blur(28px) brightness(0.45)" }}>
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

      {/* ===== 截图层 ===== */}
      <AbsoluteFill
        style={{
          transform: `rotate(${rot}deg) scale(${push})`,
          transformOrigin: `${A.x}px ${A.y}px`,
        }}
      >
        <Img
          src={staticFile(s.src)}
          style={{
            position: "absolute",
            left,
            top,
            width: s.imgW * scale,
            maxWidth: "none", // 解除 Tailwind preflight 的 img max-width:100% 钳制（必须）
            height: "auto",
            filter:
              fresh < 2 ? "brightness(1.45)" : "brightness(0.97) saturate(0.95)",
          }}
        />
      </AbsoluteFill>

      {/* 定格时四周压暗聚焦 */}
      {isLast && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse ${width * 0.47}px ${
              height * 0.52
            }px at ${A.x}px ${A.y}px, transparent 55%, rgba(0,0,0,0.45) 100%)`,
            opacity: interpolate(local - holdStart, [10, 40], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        />
      )}

      {/* 固定高亮框：画在画布层，跨切换纹丝不动 */}
      <div
        style={{
          position: "absolute",
          left: A.x - boxW / 2,
          top: A.y - boxH / 2,
          width: boxW,
          height: boxH,
          border: `5px solid ${accent}`,
          borderRadius: 12,
          boxShadow: `0 0 44px ${accent}55, inset 0 0 24px ${accent}22`,
          transform: `scale(${pop})`,
        }}
      />

      {/* 计数器："反复提到"的可视化证据 */}
      {showCounter && (
        <div
          style={{
            position: "absolute",
            top: 48,
            right: 64,
            fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
            fontSize: 34,
            fontWeight: 700,
            color: "#fff",
            background: "rgba(0,0,0,0.55)",
            border: `2px solid ${accent}`,
            borderRadius: 10,
            padding: "10px 22px",
            letterSpacing: 2,
          }}
        >
          {counterLabel} {String(idx + 1).padStart(2, "0")}/{shots.length}
        </div>
      )}

      {/* 来源角标 */}
      <div
        style={{
          position: "absolute",
          bottom: 48,
          left: 64,
          fontFamily:
            '-apple-system, "PingFang SC", "Hiragino Sans GB", sans-serif',
          fontSize: 28,
          color: "#fff",
          background: "rgba(0,0,0,0.55)",
          borderRadius: 8,
          padding: "8px 18px",
        }}
      >
        {s.source}
      </div>
    </AbsoluteFill>
  );
};
