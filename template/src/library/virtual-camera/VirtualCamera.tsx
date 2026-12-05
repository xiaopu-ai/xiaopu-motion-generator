import React from "react";
import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";

// =====================================================================
// virtual-camera · 虚拟机位
// 把整个"世界"(例如 1920×1298 的 Mac 屏幕)当一张大画布,机位用关键帧推拉平移:
// 世界点 (fx,fy) 放到画面 (sx,sy)、缩放 z;缩放按对数插值,推拉速度更自然
// =====================================================================

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const cameraEase = Easing.bezier(0.65, 0, 0.35, 1);

export type CamKey = { f: number; fx: number; fy: number; z: number; sx?: number; sy?: number };

/** 关键帧插值 → { z, transform };transform 挂在世界层上,transformOrigin 必须是 "0 0" */
export const camera = (f: number, keys: CamKey[], opts: { width?: number; height?: number; ease?: (t: number) => number } = {}) => {
  const { width = 1920, height = 1080, ease = cameraEase } = opts;
  const k = keys.map((q) => ({ sx: width / 2, sy: height / 2, ...q }));
  let a = k[0];
  let b = k[0];
  for (let i = 0; i < k.length; i++) {
    if (f >= k[i].f) {
      a = k[i];
      b = k[Math.min(i + 1, k.length - 1)];
    }
  }
  const t = b.f === a.f ? 1 : ease(clamp((f - a.f) / (b.f - a.f)));
  const L = (p: number, q: number) => p + (q - p) * t;
  const z = Math.exp(L(Math.log(a.z), Math.log(b.z)));
  return {
    z,
    transform: `translate(${L(a.sx!, b.sx!)}px, ${L(a.sy!, b.sy!)}px) scale(${z}) translate(${-L(a.fx, b.fx)}px, ${-L(a.fy, b.fy)}px)`,
  };
};

/**
 * 顶边锚定机位:世界顶边(y=0)始终落在画面 y=top 处,水平聚焦 x,缩放 z。
 * 贴顶类产品(刘海 / 灵动岛 / 菜单栏)用它:推近、横移都不会把屏幕顶边和刘海推出画面。
 */
export const topAnchored = (f: number, x: number, z: number, top = 34, height = 1080): CamKey => ({ f, fx: x, fy: (height / 2 - top) / z, z });

/**
 * 在"机位 z、顶边在 top"时按画面像素写的图层,换算回世界坐标用的 transform。
 * 适合开场这类"镜头停住时的构图"——坐标直接按成片画面写,镜头再动时跟着世界一起动。
 */
export const frameUnitsToWorld = (z: number, top: number, width = 1920) => `translate(${(width / 2) * (1 - 1 / z)}px, ${-top / z}px) scale(${1 / z})`;

export const virtualCameraDuration = (keys: CamKey[]) => (keys.length ? keys[keys.length - 1].f + 1 : 1);

// ---------------------------------------------------------------------
// demo:一块 1920×1298 的"屏幕世界",机位从全景推近顶边,再横移
// ---------------------------------------------------------------------
const DEMO_KEYS: CamKey[] = [
  { f: 0, fx: 960, fy: 649, z: 1 },
  topAnchored(40, 960, 1.9, 70),
  topAnchored(80, 960, 1.9, 70),
  topAnchored(110, 1400, 1.6),
  topAnchored(140, 500, 1.6),
  { f: 180, fx: 960, fy: 649, z: 1 },
];

export const VirtualCameraDemo: React.FC = () => {
  const f = useCurrentFrame();
  const cam = camera(f, DEMO_KEYS);
  return (
    <AbsoluteFill style={{ background: "#020205", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: cam.transform, transformOrigin: "0 0" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1298, borderRadius: 22, background: "linear-gradient(180deg, #0c0f1a, #1b2233)", boxShadow: "0 0 0 2px rgba(190,200,215,0.3)" }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} style={{ position: "absolute", left: 80 + i * 225, top: 300, width: 180, height: 120, borderRadius: 18, background: `hsl(${i * 45} 60% 50% / 0.35)`, border: "1px solid rgba(255,255,255,0.2)", color: "#fff", display: "grid", placeItems: "center", fontSize: 40, fontFamily: "sans-serif" }}>
              {i + 1}
            </div>
          ))}
          <div style={{ position: "absolute", left: 960 - 127, top: 0, width: 254, height: 40, borderRadius: "0 0 14px 14px", background: "#000" }} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
export const VIRTUAL_CAMERA_DEMO_DURATION = virtualCameraDuration(DEMO_KEYS);
