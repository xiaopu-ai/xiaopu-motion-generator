// 通用镜头层：边缘色散、虚化、暗角、逐帧颗粒、光晕、径向拉扯和漏光。
// 所有效果由 props 和当前帧决定；无图片、外部素材或浏览器 Canvas 初始化依赖。
import React, { useId } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT } from "./typekit";

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const filterName = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, "_");

/** 将径向权重写进 R/G 通道，作为 SVG 位移图。低分辨率色块经平滑后使用。 */
const displacementMap = (kind: "ca" | "pull") => {
  const cols = 48;
  const rows = 27;
  const cells: string[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const u = ((x + 0.5) / cols) * 2 - 1;
      const v = ((y + 0.5) / rows) * 2 - 1;
      const t = clamp01((Math.sqrt(u * u * 0.82 + v * v) - 0.62) / 0.7);
      const weight = kind === "ca" ? Math.min(1, (u * u + v * v) / 1.25) : t * t * (3 - 2 * t);
      const r = Math.round(127.5 + 127.5 * (kind === "ca" ? 0.857 : u) * weight);
      const g = Math.round(127.5 + 127.5 * (kind === "ca" ? -0.514 : v) * weight);
      cells.push(`<rect x="${x * 8}" y="${y * 8}" width="8" height="8" fill="rgb(${r},${g},128)"/>`);
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="384" height="216" viewBox="0 0 384 216"><defs><filter id="smooth" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="4"/></filter></defs><rect width="384" height="216" fill="rgb(128,128,128)"/><g filter="url(#smooth)">${cells.join("")}</g></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const CA_MAP = displacementMap("ca");
const PULL_MAP = displacementMap("pull");

export type LensFxProps = {
  children: React.ReactNode;
  ca?: number;
  vig?: number;
  grain?: number;
  edgeBlur?: number;
  id?: string;
};

/** 同一帧始终得到相同颗粒；id 只用于避免 SVG filter 重名。 */
export const FilmGrain: React.FC<{ amount?: number; id?: string; seed?: number }> = ({ amount = 0.03, id = "grain", seed = 5 }) => {
  const frame = useCurrentFrame();
  const reactId = useId();
  const fid = filterName(`${id}-${reactId}`);
  if (amount <= 0) return null;
  return (
    <svg width="100%" height="100%" aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: clamp01(amount), mixBlendMode: "overlay" }}>
      <defs>
        <filter id={fid} x="0%" y="0%" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={Math.abs(Math.floor(frame * 7 + seed)) % 65536} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>
      <rect width="100%" height="100%" filter={`url(#${fid})`} />
    </svg>
  );
};

/** children 应铺满且有底色；ca 为边缘处红蓝偏移的像素数。 */
export const LensFx: React.FC<LensFxProps> = ({ children, ca = 5.5, vig = 0.5, grain = 0.028, edgeBlur = 2, id = "lens" }) => {
  const { width, height } = useVideoConfig();
  const reactId = useId();
  const fid = filterName(`${id}-ca-${reactId}`);
  const edgeMask = "radial-gradient(ellipse 72% 70% at 50% 50%, transparent 58%, #000 100%)";
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden", isolation: "isolate" }}>
      <svg width="0" height="0" aria-hidden style={{ position: "absolute" }}>
        <defs>
          <filter id={fid} filterUnits="userSpaceOnUse" x="0" y="0" width={width} height={height} colorInterpolationFilters="sRGB">
            <feImage href={CA_MAP} x="0" y="0" width={width} height={height} preserveAspectRatio="none" result="map" />
            <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
            <feDisplacementMap in="r" in2="map" scale={-2 * ca} xChannelSelector="R" yChannelSelector="G" result="r2" />
            <feDisplacementMap in="b" in2="map" scale={2 * ca} xChannelSelector="R" yChannelSelector="G" result="b2" />
            <feComposite in="r2" in2="g" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rg" />
            <feComposite in="rg" in2="b2" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" />
          </filter>
        </defs>
      </svg>
      <AbsoluteFill style={{ transform: "scale(1.012)" }}>
        <AbsoluteFill style={{ filter: ca > 0 ? `url(#${fid})` : undefined }}>{children}</AbsoluteFill>
      </AbsoluteFill>
      {edgeBlur > 0 ? <AbsoluteFill style={{ pointerEvents: "none", backdropFilter: `blur(${edgeBlur}px)`, WebkitBackdropFilter: `blur(${edgeBlur}px)`, maskImage: edgeMask, WebkitMaskImage: edgeMask }} /> : null}
      {vig > 0 ? <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse 76% 74% at 50% 48%, rgba(14,12,10,0) 44%, rgba(14,12,10,${clamp01(vig) * 0.42}) 78%, rgba(14,12,10,${clamp01(vig)}) 100%)` }} /> : null}
      <FilmGrain amount={grain} id={`${id}-grain`} />
    </AbsoluteFill>
  );
};

export type LensFx2Props = LensFxProps & {
  bloom?: number;
  pull?: number;
  leak?: number;
  leakAt?: readonly [number, number];
  /** CSS rgb() 内的三个通道，例如 "255,170,90"。 */
  leakColor?: string;
};

/** pull 默认 0；需要边缘几何拉扯时再逐帧推高，避免影响边缘文字。 */
export const LensFx2: React.FC<LensFx2Props> = ({ children, id = "lens2", ca = 6, vig = 0.55, grain = 0.03, edgeBlur = 3.2, bloom = 0.45, pull = 0, leak = 0, leakAt = [0.08, 0.12], leakColor = "255,170,90" }) => {
  const { width, height } = useVideoConfig();
  const reactId = useId();
  const fid = filterName(`${id}-pull-${reactId}`);
  const active = pull !== 0 || bloom > 0;
  return (
    <LensFx id={id} ca={ca} vig={vig} grain={grain} edgeBlur={edgeBlur}>
      <svg width="0" height="0" aria-hidden style={{ position: "absolute" }}>
        <defs>
          <filter id={fid} filterUnits="userSpaceOnUse" x="0" y="0" width={width} height={height} colorInterpolationFilters="sRGB">
            <feImage href={PULL_MAP} x="0" y="0" width={width} height={height} preserveAspectRatio="none" result="map" />
            {pull !== 0 ? <feDisplacementMap in="SourceGraphic" in2="map" scale={-30 * pull} xChannelSelector="R" yChannelSelector="G" result="warp" /> : <feOffset in="SourceGraphic" dx="0" dy="0" result="warp" />}
            <feColorMatrix in="warp" type="matrix" values="1.6 3.1 .6 0 -4.35  1.6 3.1 .6 0 -4.35  1.6 3.1 .6 0 -4.35  0 0 0 1 0" result="hi" />
            <feGaussianBlur in="hi" stdDeviation="16" result="glow" />
            <feComposite in="warp" in2="glow" operator="arithmetic" k1="0" k2="1" k3={Math.max(0, bloom)} k4="0" />
          </filter>
        </defs>
      </svg>
      <AbsoluteFill style={{ filter: active ? `url(#${fid})` : undefined }}>{children}</AbsoluteFill>
      {leak > 0 ? <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse 46% 52% at ${leakAt[0] * 100}% ${leakAt[1] * 100}%, rgba(${leakColor},${0.42 * clamp01(leak)}) 0%, rgba(${leakColor},${0.14 * clamp01(leak)}) 40%, rgba(${leakColor},0) 72%)`, mixBlendMode: "screen" }} /> : null}
    </LensFx>
  );
};

export type CodeCardProps = {
  name: string;
  lines: readonly string[];
  first?: number;
  x: number;
  y: number;
  w: number;
  fs?: number;
  hl?: readonly number[];
  hlColor?: string;
  rot?: number;
  blur?: number;
  o?: number;
  dim?: number;
};

/** 中性代码卡：调用处提供文件名、内容和需要提亮的行号。 */
export const CodeCard: React.FC<CodeCardProps> = ({ name, lines, first = 1, x, y, w, fs = 26, hl = [], hlColor = "rgba(250,214,64,.22)", rot = 0, blur = 0, o = 1, dim = 0 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, transform: `rotate(${rot}deg)`, transformOrigin: "50% 0", opacity: clamp01(o), filter: `drop-shadow(-24px 44px 50px rgba(0,0,0,.55))${blur > 0 ? ` blur(${blur}px)` : ""}${dim > 0 ? ` brightness(${1 - clamp01(dim)})` : ""}` }}>
    <div style={{ borderRadius: 14, overflow: "hidden", background: "linear-gradient(180deg,#1D1E22 0%,#15161A 100%)", boxShadow: "0 0 0 1.5px rgba(255,255,255,.07)" }}>
      <div style={{ height: fs * 2, display: "flex", alignItems: "center", gap: 10, padding: `0 ${fs}px`, background: "linear-gradient(180deg,#2A2B30,#222327)", font: `400 ${fs * 0.8}px ${FONT.mono}`, color: "#C9C2B2" }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ width: fs * 0.5, height: fs * 0.5, borderRadius: fs, background: "#4A4B50", display: "inline-block" }} />)}
        <span style={{ marginLeft: fs * 0.6 }}>{name}</span>
      </div>
      <div style={{ padding: `${fs * 0.8}px 0 ${fs}px` }}>
        {lines.map((line, i) => {
          const no = first + i;
          const comment = /^\s*(\/\/|#|--)/.test(line);
          const on = hl.includes(no);
          return (
            <div key={no} style={{ display: "flex", font: `${fs}px/1.62 ${FONT.mono}`, background: on ? hlColor : undefined, boxShadow: on ? "inset 4px 0 0 #C9BF8C" : undefined }}>
              <span style={{ flex: `0 0 ${fs * 3.6}px`, textAlign: "right", paddingRight: fs * 1.1, color: "#5F5D57" }}>{no}</span>
              <span style={{ flex: 1, whiteSpace: "pre", overflow: "hidden", color: comment ? "#8A8578" : on ? "#F4EBD8" : "#D6D0C2", paddingRight: fs }}>{line || " "}</span>
            </div>
          );
        })}
      </div>
    </div>
  </div>
);
