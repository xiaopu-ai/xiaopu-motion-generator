import React from "react";
import {AbsoluteFill} from "remotion";
import {COL, FONT} from "../kit/typekit";
import {GRAIN, WORN} from "../kit/titlefx";

/** 演示统一接收全片帧号；镜头自己换算局部帧。 */
export type ShotProps = {f: number};
export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
export const outCubic = (n: number) => 1 - (1 - clamp01(n)) ** 3;
export const unit = (f: number, from: number, duration: number) =>
  clamp01((f - from) / duration);

/** 下方 160px 只留给主合成字幕；相机也不会把内容放进这里。 */
export const SafeArea: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{position: "absolute", left: 0, top: 0, width: 1920, height: 920, overflow: "hidden"}}>
    {children}
  </div>
);

export const Paper: React.FC<{children?: React.ReactNode; dark?: boolean}> = ({children, dark = false}) => (
  <AbsoluteFill style={{background: dark ? "#151413" : COL.paper, overflow: "hidden"}}>
    <AbsoluteFill
      style={{
        background: dark
          ? "radial-gradient(ellipse at 62% 25%, #302B24 0%, transparent 70%)"
          : "radial-gradient(ellipse at 70% 12%, #F4F0E7 0%, transparent 72%), linear-gradient(120deg, transparent 60%, #D6D0C5)",
      }}
    />
    <AbsoluteFill style={{backgroundImage: WORN, backgroundSize: "540px 540px", mixBlendMode: dark ? "screen" : "multiply", opacity: dark ? 0.08 : 0.16}} />
    <AbsoluteFill style={{backgroundImage: GRAIN, backgroundSize: "260px 260px", mixBlendMode: "overlay", opacity: 0.2}} />
    {children}
  </AbsoluteFill>
);

export const Folio: React.FC<{n: string; label: string; dark?: boolean}> = ({n, label, dark = false}) => (
  <>
    <div style={{position: "absolute", left: 126, top: 76, right: 126, display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: FONT.mono, fontSize: 23, fontWeight: 400, letterSpacing: "0.075em", color: dark ? "#C6BDAA" : "#665C51"}}>
      <span style={{display: "flex", alignItems: "center", gap: 18}}>
        <span style={{width: 10, height: 10, background: dark ? "#C3A36B" : COL.red2, display: "block", rotate: "45deg"}} />
        MOTION / {label}
      </span>
      <span>{n} — 06</span>
    </div>
    <div style={{position: "absolute", left: 126, right: 126, top: 126, height: 1, background: dark ? "rgba(241,233,216,.22)" : "rgba(52,30,7,.23)"}} />
  </>
);

export const FineLabel: React.FC<{x: number; y: number; children: React.ReactNode; dark?: boolean; color?: string}> = ({x, y, children, dark = false, color}) => (
  <div style={{position: "absolute", left: x, top: y, fontFamily: FONT.mono, fontSize: 23, fontWeight: 400, letterSpacing: "0.04em", color: color ?? (dark ? "#BBB1A1" : "#75695C"), whiteSpace: "nowrap"}}>{children}</div>
);
