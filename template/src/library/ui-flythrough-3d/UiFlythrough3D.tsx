import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// ============================================================
// 【母版】UiFlythrough3D —— 暗场 UI 巡游
// 把整张产品 UI（代码绘制 children 或高分截图）当实体平面放进 3D 空间：
// 极端透视特写起手 → 沿 shots 关键点推拉巡游 → 末镜摆正大定格（摆正本身是事件）。
// 光扫逐区点亮（暗版/亮版双层 + 动画 mask），相机速度联动假运动模糊。
// 注意：UI 优先用代码画（DOM 文字任意倍率都锐利）；截图模式 ≥1600px 宽。
// ============================================================

export type FlythroughPose = {
  u: number; // 注视点在 UI 上的横向位置 0..1
  v: number; // 注视点纵向位置 0..1
  zoom: number; // 1 = UI 宽度恰好铺满画布宽
  rotX?: number; // deg
  rotY?: number;
  rotZ?: number;
};

export type FlythroughShot = {
  pose: FlythroughPose;
  travelFrames: number; // 从上一镜运动到本镜的帧数（首镜忽略）
  holdFrames?: number; // 到位后停留帧数，默认 0
};

export type UiFlythrough3DProps = {
  ui?: React.ReactNode; // 代码绘制的 UI（与 src 二选一，ui 优先）
  src?: string; // 截图 staticFile 路径
  uiW?: number; // UI 设计稿尺寸，默认 1920×1080
  uiH?: number;
  shots: FlythroughShot[];
  startFrame?: number;
  baseBrightness?: number; // 未点亮区亮度，默认 0.16
  sweepAt?: number; // 光扫起始帧（local），默认 6
  sweepFrames?: number; // 光扫时长，默认 42
  sweepAngle?: number; // 光扫方向 deg，默认 115（左上→右下偏斜）
  accent?: string; // 扫光带色调，默认暖白
  motionBlur?: boolean; // 速度联动模糊，默认开
  perspective?: number; // 默认 1100
  sfx?: { tick: string; impact: string } | false;
};

const DEFAULT_SFX = {
  tick: "library/sfx/tick.wav",
  impact: "library/sfx/impact.wav",
};

// 关键帧时间表：首镜 travel 忽略；hold>0 时同位姿补一个关键帧形成停留段
const buildKeys = (shots: FlythroughShot[]) => {
  const keys: { t: number; pose: FlythroughPose }[] = [];
  let t = 0;
  shots.forEach((s, i) => {
    if (i > 0) t += Math.max(1, s.travelFrames);
    keys.push({ t, pose: s.pose });
    const hold = s.holdFrames ?? 0;
    if (hold > 0) {
      t += hold;
      keys.push({ t, pose: s.pose });
    }
  });
  return { keys, total: t };
};

export const uiFlythrough3DDuration = (
  shots: FlythroughShot[],
  { tailFrames = 16 } = {}
) => buildKeys(shots).total + tailFrames;

export const UiFlythrough3D: React.FC<UiFlythrough3DProps> = ({
  ui,
  src,
  uiW = 1920,
  uiH = 1080,
  shots,
  startFrame = 0,
  baseBrightness = 0.16,
  sweepAt = 2,
  sweepFrames = 34,
  sweepAngle = 115,
  accent = "#FFF6EC",
  motionBlur = true,
  perspective = 1100,
  sfx = DEFAULT_SFX,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);
  const { keys } = buildKeys(shots);

  const poseAt = (f: number): Required<FlythroughPose> => {
    const pick = (sel: (p: FlythroughPose) => number) =>
      keys.length > 1
        ? interpolate(
            f,
            keys.map((k) => k.t),
            keys.map((k) => sel(k.pose)),
            {
              easing: Easing.inOut(Easing.cubic),
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }
          )
        : sel(keys[0].pose);
    return {
      u: pick((p) => p.u),
      v: pick((p) => p.v),
      zoom: pick((p) => p.zoom),
      rotX: pick((p) => p.rotX ?? 0),
      rotY: pick((p) => p.rotY ?? 0),
      rotZ: pick((p) => p.rotZ ?? 0),
    };
  };

  const p = poseAt(local);
  const prev = poseAt(Math.max(0, local - 1));

  // 微漂移保活：越接近摆正越收敛为零（让"摆正"成为干净的事件）
  const tiltMag = Math.abs(p.rotX) + Math.abs(p.rotY) + Math.abs(p.rotZ);
  const driftScale = Math.min(1, tiltMag / 10);
  const driftY = Math.sin(local / 34) * 0.55 * driftScale;
  const driftX = Math.cos(local / 41) * 0.4 * driftScale;
  const breathe = 1 + 0.006 * Math.sin(local / 80);

  const S = (p.zoom * width) / uiW;
  const prevS = (prev.zoom * width) / uiW;
  const fx = p.u * uiW;
  const fy = p.v * uiH;

  // 假运动模糊：注视点平移速度 + 旋转速度 → blur 半径
  const vx = fx * S - prev.u * uiW * prevS;
  const vy = fy * S - prev.v * uiH * prevS;
  const rotV =
    Math.abs(p.rotX - prev.rotX) +
    Math.abs(p.rotY - prev.rotY) +
    Math.abs(p.rotZ - prev.rotZ);
  const speed = Math.hypot(vx, vy);
  const blurPx = motionBlur
    ? Math.min(20, speed * 0.3 + rotV * 1.4)
    : 0;

  // 光扫进度：mask 边缘从 -18% 推到 130%
  const sweepP = interpolate(
    local,
    [sweepAt, sweepAt + sweepFrames],
    [-18, 130],
    { easing: Easing.inOut(Easing.quad), extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const maskCss = `linear-gradient(${sweepAngle}deg, rgba(0,0,0,1) ${sweepP - 8}%, rgba(0,0,0,0) ${sweepP + 4}%)`;
  const sweeping = local >= sweepAt && local <= sweepAt + sweepFrames + 4;

  const planeTransform = `translate(${width / 2}px, ${height / 2}px) rotateX(${
    p.rotX + driftX
  }deg) rotateY(${p.rotY + driftY}deg) rotateZ(${p.rotZ}deg) scale(${
    S * breathe
  }) translate(${-fx}px, ${-fy}px)`;

  const uiContent = ui ?? (
    <Img
      src={staticFile(src ?? "")}
      style={{ width: uiW, height: uiH, maxWidth: "none", display: "block" }}
    />
  );

  const planeBase: React.CSSProperties = {
    position: "absolute",
    left: 0,
    top: 0,
    width: uiW,
    height: uiH,
    transform: planeTransform,
    transformOrigin: "0 0",
    backfaceVisibility: "hidden",
    borderRadius: 12,
    overflow: "hidden",
  };

  // 到位时间点（sfx 卡点用）
  const arrivals: number[] = [];
  {
    let t = 0;
    shots.forEach((s, i) => {
      if (i > 0) {
        t += Math.max(1, s.travelFrames);
        arrivals.push(t);
      }
      t += s.holdFrames ?? 0;
    });
  }
  const lastArrival = arrivals[arrivals.length - 1];

  return (
    <AbsoluteFill style={{ background: "#050507", overflow: "hidden" }}>
      {sfx &&
        arrivals.map((at, i) => (
          <Sequence key={`arr-${i}`} from={startFrame + at}>
            <Audio
              src={staticFile(at === lastArrival ? sfx.impact : sfx.tick)}
              volume={at === lastArrival ? 0.8 : 0.45}
            />
          </Sequence>
        ))}

      {/* 顶光 */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 62% 55% at 50% -12%, rgba(255,255,255,0.10) 0%, transparent 65%)",
        }}
      />

      <AbsoluteFill
        style={{
          perspective,
          perspectiveOrigin: "50% 50%",
          filter: blurPx > 0.4 ? `blur(${blurPx.toFixed(1)}px)` : undefined,
        }}
      >
        {/* 暗版（未点亮的底） */}
        <div
          style={{
            ...planeBase,
            filter: `brightness(${baseBrightness}) saturate(0.75)`,
          }}
        >
          {uiContent}
        </div>
        {/* 亮版（被光扫 mask 渐次揭出） */}
        <div
          style={{
            ...planeBase,
            WebkitMaskImage: maskCss,
            maskImage: maskCss,
          }}
        >
          {uiContent}
          {/* 扫光亮带（贴在 UI 平面坐标系内，跟 mask 边缘同步推进） */}
          {sweeping && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: `linear-gradient(${sweepAngle}deg, transparent ${
                  sweepP - 9
                }%, ${accent}2E ${sweepP - 2}%, transparent ${sweepP + 5}%)`,
                mixBlendMode: "screen",
              }}
            />
          )}
        </div>
      </AbsoluteFill>

      {/* 暗角 */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 78% 72% at 50% 50%, transparent 52%, rgba(0,0,0,0.62) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
