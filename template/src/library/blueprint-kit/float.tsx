import React from "react";
import { Img, staticFile } from "remotion";
import { SHADOW } from "../paper-desk-kit";
import { BlueBox } from "./ink";
import { type Rect } from "./math";
import { BP_FONT, outCubic, outQuad, useBP } from "./theme";

// =====================================================================
// blueprint-kit · 浮在纸上方的东西(有投影,落向左下):真实界面窗口、App 图标贴纸、纸条
// 原 world.tsx PaperWindow / Sticker / Slip + A/B/F-common AppIcon、TornSlip、CropWindow、blurClose。
// 这一层画在 BlueprintStage 的 float 层(窗光上面)。
// =====================================================================

/** Safari 风格窗口(无地址栏 = 不出现网址,抖音合规);logo = 右上角贴纸(AppIcon / Sticker) */
export const PAPER_WINDOW_BAR = 54;
export const PaperWindow: React.FC<{ x: number; y: number; w: number; h: number; title?: string; children?: React.ReactNode; logo?: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, w, h, title, children, logo, style }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, ...style }}>
    <div style={{ position: "absolute", inset: 0, borderRadius: 24, background: "#FFFFFF", boxShadow: SHADOW.winPaper, overflow: "hidden" }}>
      <div style={{ height: PAPER_WINDOW_BAR, display: "flex", alignItems: "center", gap: 22, padding: "0 24px", background: "#F6F6F6", borderBottom: "1px solid rgba(0,0,0,.07)" }}>
        <div style={{ display: "flex", gap: 12 }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
            <span key={c} style={{ width: 18, height: 18, borderRadius: 9, background: c }} />
          ))}
        </div>
        <span style={{ fontFamily: BP_FONT.ui, fontWeight: 500, fontSize: 22, color: "#6B6B70", whiteSpace: "nowrap" }}>{title}</span>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: PAPER_WINDOW_BAR, bottom: 0, overflow: "hidden" }}>{children}</div>
    </div>
    {logo}
  </div>
);

/** 贴在窗口右上角的位置(size 的贴纸压出窗口 55% / 40%) */
export const stickerPos = (w: number, size: number) => ({ x: w - size * 0.55, y: -size * 0.4 });

/** 白底圆角贴纸 + Logo(透明底 Logo / SVG 用这个;inset = Logo 离边距的比例) */
export const Sticker: React.FC<{ x: number; y: number; size?: number; src: string; rot?: number; inset?: number }> = ({ x, y, size = 112, src, rot = 6, inset = 0.2 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: size, height: size, borderRadius: size * 0.225, background: "#FFFFFF", transform: `rotate(${rot}deg)`, boxShadow: "-8px 14px 18px rgba(0,0,0,.26)", display: "grid", placeItems: "center" }}>
    <Img src={staticFile(src)} style={{ width: size * (1 - inset * 2), maxWidth: "none" }} />
  </div>
);

/** App 图标:1024² 方形官方图标,圆角 22.5% 裁成图标形状(不套白底),像贴纸压在窗口右上角 */
export const AppIcon: React.FC<{ x: number; y: number; size?: number; src: string; rot?: number; style?: React.CSSProperties }> = ({ x, y, size = 100, src, rot = 6, style }) => (
  <div style={{ position: "absolute", left: x, top: y, width: size, height: size, transform: `rotate(${rot}deg)`, borderRadius: size * 0.225, overflow: "hidden", boxShadow: "-8px 14px 18px rgba(0,0,0,.26), 0 0 0 1px rgba(0,0,0,.06)", ...style }}>
    <Img src={staticFile(src)} style={{ width: size, height: size, maxWidth: "none", display: "block" }} />
  </div>
);

/** 模糊关窗的帧数 */
export const BLUR_CLOSE_FRAMES = 12;
/** 模糊关窗(12 帧):往上收着缩、糊、淡(explainer-style MOTION 三节);任何浮起的东西都能用,写在它的外层 style */
export const blurClose = (f: number, at: number, origin = "50% 9%"): React.CSSProperties => {
  const c = f - at;
  if (c < 0) return {};
  const p = Math.max(0, Math.min(1, c / BLUR_CLOSE_FRAMES));
  return { transform: `scale(${(1 - 0.18 * p).toFixed(4)})`, transformOrigin: origin, opacity: 1 - outQuad(p), filter: `blur(${(20 * outCubic(Math.min(1, c / 5))).toFixed(2)}px)` };
};

// ─── 纸条(纸上的另一张纸):撕边 + 投影 ─────────────────────────────────────────────
const TEETH = [0, 7, 3, 9, 2, 8, 4, 10, 1, 6, 3, 9, 5, 8, 2, 7, 4, 10, 1, 6];
/** 左右两边撕边的 clip-path(上下是直边) */
export const tornClip = (depth = 0.8) => {
  const n = TEETH.length;
  const left = TEETH.map((t, i) => `${t * depth}px ${(i / (n - 1)) * 100}%`);
  const right = TEETH.slice()
    .reverse()
    .map((t, i) => `calc(100% - ${t * depth}px) ${100 - (i / (n - 1)) * 100}%`);
  return `polygon(${[...left, ...right].join(",")})`;
};
const TORN = tornClip();

/** 纸条(尺寸跟内容走):印着字的提示词、问答范例 */
export const Slip: React.FC<{ x: number; y: number; rotate?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, rotate = 0, children, style }) => {
  const c = useBP();
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `rotate(${rotate}deg)`, filter: "drop-shadow(-8px 14px 12px rgba(0,0,0,.24))", ...style }}>
      <div style={{ background: c.slip, padding: "20px 44px", clipPath: TORN }}>{children}</div>
    </div>
  );
};

/** 纸条(尺寸可动画,宽高由 r 给):纸条被拉长 / 切开时用 */
export const TornSlip: React.FC<{ r: Rect; opacity?: number; children?: React.ReactNode; style?: React.CSSProperties }> = ({ r, opacity = 1, children, style }) => {
  const c = useBP();
  if (opacity <= 0.001) return null;
  return (
    <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, opacity, filter: "drop-shadow(-8px 14px 12px rgba(0,0,0,.24))", ...style }}>
      <div style={{ position: "absolute", inset: 0, background: c.slip, clipPath: TORN }} />
      {children}
    </div>
  );
};

// ─── 裁到局部的界面小窗:一张大截图只露出 crop 那块(铺满窗口内容区),可选描框圈出一处 ───────────────
export type Crop = { x: number; y: number; w: number; h: number };
export const CropWindow: React.FC<{
  x: number;
  y: number;
  /** 窗口宽;内容区高 ch(不含标题栏) */
  w: number;
  ch: number;
  title: string;
  /** 截图(staticFile 路径)和它的原始像素尺寸 */
  src: string;
  img: { w: number; h: number };
  /** 截图里要露出的那块(原图像素) */
  crop: Crop;
  /** 右上角 App 图标(方形官方图标) */
  icon?: string;
  iconSize?: number;
  /** 描框:at 帧起圈出 r(原图像素) */
  box?: { at: number; r: Crop };
  style?: React.CSSProperties;
}> = ({ x, y, w, ch, title, src, img, crop, icon, iconSize = 92, box, style }) => {
  const k = w / crop.w;
  const pos = stickerPos(w, iconSize);
  return (
    <PaperWindow x={x} y={y} w={w} h={ch + PAPER_WINDOW_BAR} title={title} style={style} logo={icon ? <AppIcon x={pos.x} y={pos.y} size={iconSize} src={icon} /> : null}>
      <Img src={staticFile(src)} style={{ position: "absolute", left: -crop.x * k, top: -crop.y * k, width: img.w * k, maxWidth: "none" }} />
      {box ? <BlueBox at={box.at} x={(box.r.x - crop.x) * k} y={(box.r.y - crop.y) * k} w={box.r.w * k} h={box.r.h * k} /> : null}
    </PaperWindow>
  );
};
