import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { TrackedBlur, type TrackKey } from ".";

// FX-Redact:道具联系表慢推 1.0 → 1.12,其中一格(纸币)跟着镜头移动,TrackedBlur 按关键帧跟住它。
// 真实用法里 track 是 scripts/qr_scan.py --track 从「没打码的渲染」里量出来的;这里镜头运动是已知的,直接算关键帧。
// 素材:public/library/props/_contact-sheet.jpg(2400×1530,cover 铺满 1920×1080)
export const REDACT_DEMO_DURATION = 90;

const push = (f: number) => interpolate(f, [0, REDACT_DEMO_DURATION], [1, 1.12]);
/** 要打码的那块在 push = 1 时的框(1920×1080 画面坐标),四周留 10px */
const PLATE = [1206, 246, 1386, 378];
const at = (f: number): TrackKey => {
  const s = push(f);
  const m = (v: number, c: number) => c + (v - c) * s;
  return [f, m(PLATE[0], 960), m(PLATE[1], 540), m(PLATE[2], 960), m(PLATE[3], 540)];
};
const TRACK: TrackKey[] = [0, 30, 60, REDACT_DEMO_DURATION].map(at);

export const RedactDemo: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${push(f)})` }}>
        <Img src={staticFile("library/props/_contact-sheet.jpg")} style={{ width: 1920, height: 1080, objectFit: "cover", maxWidth: "none" }} />
      </AbsoluteFill>
      <TrackedBlur track={TRACK} blur={14} radius={8} tint="rgba(30,30,34,.12)" />
    </AbsoluteFill>
  );
};
