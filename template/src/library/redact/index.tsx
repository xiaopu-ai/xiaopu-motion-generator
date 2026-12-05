import React from "react";
import { interpolate, useCurrentFrame } from "remotion";

// =====================================================================
// redact · 打码
// 抖音合规红线:画面里不出现二维码、电话号码、地图 / 地球仪,官方素材里自带的也一样(因此被限制自己可见)。
// 会动的(实拍里的二维码、车牌)用 TrackedBlur;不动的字(界面上的号码)补块;地图 / 地球仪道具直接换掉。做法见 README。
// =====================================================================

/** [镜内帧, x0, y0, x1, y1]:画面坐标(1920×1080)的框,关键帧之间线性插值;用 scripts/qr_scan.py --track 从没打码的渲染里量 */
export type TrackKey = [number, number, number, number, number];

/**
 * 跟踪模糊框:第一个关键帧之前、最后一个之后不画。
 * 背景模糊(backdrop-filter)只模糊同一个容器里画在它前面的东西:放在要打码的画面后面、同一层(兄弟节点),
 * 别隔着带 opacity / filter / mask 的容器。blur = 模糊半径;tint = 盖一层薄色,压掉模糊后残留的高反差;pad = 框四周外扩
 */
export const TrackedBlur: React.FC<{ track: TrackKey[]; blur?: number; radius?: number; tint?: string; pad?: number }> = ({
  track,
  blur = 24,
  radius = 26,
  tint = "rgba(245,245,245,.18)",
  pad = 0,
}) => {
  const f = useCurrentFrame();
  if (!track.length || f < track[0][0] || f > track[track.length - 1][0]) return null;
  const v = (j: number) =>
    track.length === 1 ? track[0][j] : interpolate(f, track.map((k) => k[0]), track.map((k) => k[j]), { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const x0 = v(1) - pad;
  const y0 = v(2) - pad;
  return (
    <div
      style={{
        position: "absolute",
        left: x0,
        top: y0,
        width: v(3) + pad - x0,
        height: v(4) + pad - y0,
        borderRadius: radius,
        backdropFilter: `blur(${blur}px)`,
        WebkitBackdropFilter: `blur(${blur}px)`,
        background: tint,
        pointerEvents: "none",
      }}
    />
  );
};

/** 打码后的电话号码写法(号码 = 联系方式,假号也算) */
export const MASKED_PHONE = "+1 (•••) •••-••••";
