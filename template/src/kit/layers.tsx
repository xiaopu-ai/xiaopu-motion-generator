// 纵深分层：每层内容按 contentWidth × contentHeight 排好，再整体缩放。
// spread 可逐帧从 0 推到 1；第 0 层位于最远处。CSS 3D 建议单并发渲染。
import React from "react";
import { FONT } from "./typekit";

export type Layer = {
  name: string;
  node: React.ReactNode;
  solid?: boolean;
  back?: string;
};

export type IsoStackProps = {
  x: number;
  y: number;
  w: number;
  layers: readonly Layer[];
  gap?: number;
  spread?: number;
  rx?: number;
  ry?: number;
  persp?: number;
  radius?: number;
  tab?: number;
  on?: number | readonly number[];
  axis?: string;
  line?: string;
  far?: number;
  /** 自定义纵深坐标；缺项回退到等距坐标。 */
  zs?: readonly number[];
  /** 每层绕底边立起的进度，范围 0–1。 */
  rise?: readonly number[];
  /** 每层透明度；传入后优先于 on。 */
  lv?: readonly number[];
  lines?: readonly (string | undefined)[];
  blurs?: readonly number[];
  contentWidth?: number;
  contentHeight?: number;
};

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

const Tab: React.FC<{ text: string; size: number }> = ({ text, size }) => (
  <div style={{ position: "absolute", left: 0, bottom: "100%", marginBottom: size * 0.3, padding: `${size * 0.16}px ${size * 0.42}px ${size * 0.22}px`, background: "linear-gradient(180deg,#262524,#171716)", borderRadius: size * 0.16, boxShadow: `${size * 0.1}px ${size * 0.16}px ${size * 0.3}px rgba(0,0,0,.34)`, whiteSpace: "nowrap" }}>
    <span style={{ fontFamily: FONT.song, fontWeight: 900, fontSize: size, lineHeight: 1, color: "#F4EEDF", transform: "scaleX(.8)", transformOrigin: "0 50%", display: "inline-block", marginRight: -size * 0.2 * text.length }}>{text}</span>
  </div>
);

export const IsoStack: React.FC<IsoStackProps> = ({
  x, y, w, layers, gap = 150, spread = 1, rx = -11, ry = -38,
  persp = 3400, radius = 22, tab = 34, on, axis,
  line = "rgba(25,24,25,.5)", far = 0, zs, rise, lv, lines, blurs,
  contentWidth = 1920, contentHeight = 1080,
}) => {
  const h = (w * contentHeight) / contentWidth;
  const k = w / contentWidth;
  const n = layers.length;
  if (n === 0) return null;
  const positions = layers.map((_, i) => zs?.[i] ?? (i - (n - 1) / 2) * gap * clamp01(spread));
  const near = Math.max(...positions);
  const farthest = Math.min(...positions);
  const depth = near - farthest;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, perspective: persp }}>
      <div style={{ position: "absolute", transformStyle: "preserve-3d", transform: `rotateX(${rx}deg) rotateY(${ry}deg)` }}>
        {axis && depth > 0 ? <div style={{ position: "absolute", left: 0, top: -1.5, width: depth + gap * 0.8, height: 3, background: axis, transformOrigin: "0 50%", transform: `translateZ(${farthest - gap * 0.2}px) rotateY(-90deg)` }} /> : null}
        {layers.map((layer, i) => {
          const active = on === undefined || (typeof on === "number" ? on === i : on.includes(i));
          const r = clamp01(rise?.[i] ?? 1);
          if (r <= 0) return null;
          const tilt = r < 1 ? ` rotateX(${Math.pow(1 - r, 2) * 84}deg)` : "";
          const opacity = clamp01(lv?.[i] ?? (active ? 1 : 0.5)) * Math.min(1, r * 3);
          const blur = Math.max(0, (far * (n - 1 - i)) / Math.max(1, n - 1) + (blurs?.[i] ?? 0));
          const highlight = lines?.[i];
          return (
            <div key={`${layer.name}-${i}`} style={{ position: "absolute", left: -w / 2, top: -h / 2, width: w, height: h, transform: `translateZ(${positions[i]}px)${tilt}`, transformOrigin: "50% 100%", transformStyle: "preserve-3d", opacity, filter: blur > 0 ? `blur(${blur.toFixed(2)}px)` : undefined }}>
              <div style={{ position: "absolute", inset: 0, borderRadius: radius, overflow: "hidden", background: layer.back ?? (layer.solid ? undefined : "rgba(255,255,255,.05)"), boxShadow: layer.solid ? "0 26px 54px rgba(0,0,0,.26)" : undefined }}>
                <div style={{ position: "absolute", left: 0, top: 0, width: contentWidth, height: contentHeight, transform: `scale(${k})`, transformOrigin: "0 0" }}>{layer.node}</div>
              </div>
              <div style={{ position: "absolute", inset: 0, borderRadius: radius, pointerEvents: "none", boxShadow: highlight ? `inset 0 0 0 3px ${highlight}, 0 0 22px ${highlight}` : `inset 0 0 0 2px ${line}, inset 0 3px 0 rgba(255,255,255,${layer.solid ? 0 : 0.35})` }} />
              {tab > 0 ? <Tab text={layer.name} size={tab} /> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};
