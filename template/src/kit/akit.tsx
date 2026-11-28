// 屏中屏舞台：暗场、代码绘制的远景窗口、可钻入的内容窗口、HUD、字幕和鼠标。
// 坐标默认按 1920×1080 设计；所有文字和实际素材均由调用处提供。
import React from "react";
import { AbsoluteFill, Img, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmGrain, LensFx2, type LensFx2Props } from "./lens2";
import { FONT } from "./typekit";

export const AC = { void: "#070708", ink: "#F4F3EF", grey: "#8E8D88", red: "#FF3B30" };
export const TX = { cream: "#F4EEDF", red: "#E3332A", en: "#B6593E", gold: "#C9BF8C" };
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const ease3 = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export const Void: React.FC<{ glowY?: number; head?: number; headX?: number }> = ({ glowY = 60, head, headX = 50 }) => (
  <AbsoluteFill style={{ background: `${head !== undefined ? `radial-gradient(ellipse 38% 32% at ${headX}% ${head}%, rgba(162,164,174,.3) 0%, rgba(80,82,90,.13) 46%, rgba(0,0,0,0) 78%), ` : ""}radial-gradient(ellipse 62% 50% at 50% ${glowY}%, rgba(132,134,144,.17) 0%, rgba(46,46,52,.08) 48%, rgba(0,0,0,0) 76%), ${AC.void}` }} />
);

/** 纯代码画出的抽象编辑窗口，不依赖截图。 */
const MiniPanel: React.FC<{ variant: number }> = ({ variant }) => (
  <svg width="100%" height="100%" viewBox="0 0 640 360" aria-hidden>
    <rect width="640" height="360" rx="9" fill="#14151A" />
    <path d="M9 0H631Q640 0 640 9V30H0V9Q0 0 9 0Z" fill="#2B2C34" />
    {[0, 1, 2].map((i) => <circle key={i} cx={16 + i * 13} cy="15" r="3" fill="#73737D" />)}
    <rect x="14" y="46" width="126" height="298" rx="3" fill="#1E2027" />
    {Array.from({ length: 7 }, (_, i) => <rect key={i} x="26" y={63 + i * 34} width={66 + ((i * 19 + variant * 11) % 49)} height="7" rx="3" fill={i === variant % 7 ? "#A9956E" : "#50525E"} />)}
    <rect x="155" y="46" width="469" height="218" rx="3" fill="#090A0D" />
    <rect x="235" y="77" width="310" height="156" rx="5" fill="#292B34" />
    <circle cx={330 + variant * 5} cy="148" r="43" fill="#766F5C" />
    <rect x="386" y="119" width="116" height="12" rx="4" fill="#C8C4B8" />
    <rect x="386" y="145" width="84" height="8" rx="3" fill="#777984" />
    <rect x="386" y="166" width="100" height="8" rx="3" fill="#777984" />
    {Array.from({ length: 3 }, (_, row) => <g key={row}>{Array.from({ length: 5 }, (_, col) => <rect key={col} x={155 + col * 96} y={279 + row * 21} width={78 + ((row + col) % 2) * 12} height="14" rx="2" fill={row === 1 ? "#665E48" : "#3D465B"} />)}</g>)}
  </svg>
);

type BackWindow = readonly [x: number, y: number, w: number, blur: number, opacity: number, variant: number];
const BACKDROPS: readonly (readonly BackWindow[])[] = [
  [[-260, 40, 640, 11, 0.3, 0], [1500, -60, 720, 13, 0.26, 1], [1560, 700, 560, 9, 0.28, 2], [-200, 760, 560, 14, 0.2, 3]],
  [[-300, -40, 700, 13, 0.26, 1], [1480, 40, 640, 10, 0.3, 4], [1440, 760, 620, 14, 0.22, 0], [-180, 690, 520, 9, 0.28, 5]],
  [[-220, 120, 560, 9, 0.28, 2], [1560, -80, 680, 12, 0.24, 3], [1500, 650, 700, 13, 0.24, 1], [-260, 760, 640, 12, 0.22, 4]],
];

export const Backdrop: React.FC<{ v?: number; o?: number }> = ({ v = 0, o = 1 }) => {
  const windows = BACKDROPS[((Math.floor(v) % BACKDROPS.length) + BACKDROPS.length) % BACKDROPS.length] ?? [];
  return (
    <AbsoluteFill style={{ opacity: clamp01(o), pointerEvents: "none" }}>
      {windows.map(([x, y, w, blur, opacity, variant], i) => <div key={i} style={{ position: "absolute", left: x, top: y, width: w, height: (w * 9) / 16, borderRadius: w * 0.012, overflow: "hidden", opacity, filter: `blur(${blur}px) brightness(.62) saturate(.8)` }}><MiniPanel variant={variant} /></div>)}
    </AbsoluteFill>
  );
};

export type AStageProps = {
  id: string;
  children: React.ReactNode;
  glowY?: number;
  head?: number;
  headX?: number;
  back?: number | false;
  bright?: boolean;
  floorY?: number;
  lens?: Omit<LensFx2Props, "id" | "children">;
};

export const AStage: React.FC<AStageProps> = ({ id, children, glowY = 58, head, headX, back = 0, bright = false, floorY, lens }) => (
  <LensFx2 id={id} ca={bright ? 4 : 5} vig={0.5} grain={bright ? 0.014 : 0.03} bloom={bright ? 0.12 : 0.35} {...lens}>
    <Void glowY={glowY} head={head} headX={headX} />
    {back !== false ? <Backdrop v={back} /> : null}
    {floorY !== undefined ? <div style={{ position: "absolute", left: 0, right: 0, top: floorY, bottom: 0, background: "linear-gradient(180deg, #151517 0%, #0B0B0C 45%, #070708 100%)" }} /> : null}
    {children}
  </LensFx2>
);

export type WinProps = {
  src: string;
  x: number;
  y: number;
  w: number;
  iw?: number;
  ih?: number;
  cropH?: number;
  o?: number;
  blur?: number;
  dim?: number;
  children?: React.ReactNode;
};

/** 通用图片窗口；src 由调用处通过 staticFile 或远程 URL 提供。 */
export const Win: React.FC<WinProps> = ({ src, x, y, w, iw = 1920, ih = 1080, cropH, o = 1, blur = 0, dim = 0, children }) => {
  const h = (w * ih) / iw;
  const croppedHeight = cropH !== undefined ? (w * cropH) / iw : h;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: croppedHeight, borderRadius: w * 0.008, overflow: "hidden", opacity: clamp01(o), filter: blur > 0 || dim > 0 ? `${blur > 0 ? `blur(${blur}px) ` : ""}${dim > 0 ? `brightness(${1 - clamp01(dim)})` : ""}` : undefined, boxShadow: `0 ${w * 0.025}px ${w * 0.07}px rgba(0,0,0,.72), 0 0 0 ${Math.max(1, w / 1400)}px rgba(255,255,255,.13)` }}>
      <Img src={src} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, maxWidth: "none" }} />
      {children}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "linear-gradient(112deg, rgba(255,255,255,.075) 0%, rgba(255,255,255,0) 30%)" }} />
    </div>
  );
};

export type ScreenWinProps = {
  x: number;
  y: number;
  w: number;
  cw?: number;
  ch?: number;
  title?: string;
  o?: number;
  blur?: number;
  dim?: number;
  children: React.ReactNode;
};

/** 返回内容区在画面中的位置，便于与 diveCam 对齐。 */
export const screenRect = (x: number, y: number, w: number, cw = 1920, ch = 1080) => ({ x, y: y + Math.max(18, w * 0.026), w, h: (w * ch) / cw });

/** 里面的 children 按 cw×ch 排版，窗口高度含额外标题栏。 */
export const ScreenWin: React.FC<ScreenWinProps> = ({ x, y, w, cw = 1920, ch = 1080, title, o = 1, blur = 0, dim = 0, children }) => {
  const bar = Math.max(18, w * 0.026);
  const h = (w * ch) / cw;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h + bar, borderRadius: w * 0.009, overflow: "hidden", opacity: clamp01(o), filter: blur > 0 || dim > 0 ? `${blur > 0 ? `blur(${blur}px) ` : ""}${dim > 0 ? `brightness(${1 - clamp01(dim)})` : ""}` : undefined, background: "#0E0E10", boxShadow: `0 ${w * 0.025}px ${w * 0.07}px rgba(0,0,0,.72), 0 0 0 ${Math.max(1, w / 1400)}px rgba(255,255,255,.13)` }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: w, height: bar, background: "linear-gradient(180deg,#26262A,#1C1C1F)", display: "flex", alignItems: "center", gap: bar * 0.32, padding: `0 ${bar * 0.6}px`, boxSizing: "border-box" }}>
        {["#FF5F57", "#FEBC2E", "#28C840"].map((color) => <span key={color} style={{ width: bar * 0.42, height: bar * 0.42, borderRadius: bar, background: color, opacity: 0.85 }} />)}
        {title ? <span style={{ position: "absolute", left: bar * 3, right: bar * 3, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis", textAlign: "center", font: `700 ${bar * 0.5}px ${FONT.sans}`, color: "rgba(255,255,255,.55)" }}>{title}</span> : null}
      </div>
      <div style={{ position: "absolute", left: 0, top: bar, width: w, height: h, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: cw, height: ch, transform: `scale(${w / cw})`, transformOrigin: "0 0" }}>{children}</div>
      </div>
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "linear-gradient(112deg, rgba(255,255,255,.06) 0%, rgba(255,255,255,0) 30%)" }} />
    </div>
  );
};

export type CameraTarget = { x: number; y: number; w: number; h?: number };

/** 套在整场景外：e=0 为原机位，e=1 为目标内容区铺满画面。 */
export const diveCam = (target: CameraTarget, e: number, roll = -1.6, view = { width: 1920, height: 1080 }): React.CSSProperties => {
  const progress = clamp01(e);
  const h = target.h ?? (target.w * view.height) / view.width;
  const center = { x: target.x + target.w / 2, y: target.y + h / 2 };
  const fill = Math.max(view.width / Math.max(1, target.w), view.height / Math.max(1, h));
  const scale = Math.exp(Math.log(fill) * progress);
  return {
    transform: `translate(${(view.width / 2 - center.x) * progress}px, ${(view.height / 2 - center.y) * progress}px) scale(${scale}) rotate(${roll * Math.sin(Math.PI * progress)}deg)`,
    transformOrigin: `${center.x}px ${center.y}px`,
  };
};

export const timecode = (frame: number, fps: number) => {
  const f = Math.max(0, Math.floor(frame));
  const rate = Math.max(1, Math.round(fps));
  const seconds = Math.floor(f / rate);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}:${pad(f % rate)}`;
};

export const HudA: React.FC<{ f?: number; stage?: string; fps?: number }> = ({ f, stage, fps }) => {
  const current = useCurrentFrame();
  const config = useVideoConfig();
  return (
    <div style={{ position: "absolute", left: 64, top: 38, display: "flex", alignItems: "center", gap: 22, font: `400 20px ${FONT.mono}`, letterSpacing: 1, color: "rgba(244,243,239,.66)", pointerEvents: "none" }}>
      <span style={{ display: "flex", alignItems: "center", gap: 9 }}><span style={{ width: 13, height: 13, borderRadius: 7, background: AC.red, boxShadow: "0 0 14px rgba(255,59,48,.75)" }} />REC</span>
      <span>{timecode(f ?? current, fps ?? config.fps)}</span>
      {stage ? <span style={{ font: `700 21px ${FONT.sans}`, color: AC.ink, letterSpacing: 2 }}>{stage}</span> : null}
    </div>
  );
};

export type SubtitleCue = { from: number; to: number; text: string };

/** 帧区间为 [from,to)；cues 可直接传入 data.ts 的 CUES。Sequence 内可用 frame 显式传全局帧。 */
export const SubsA: React.FC<{ cues: readonly SubtitleCue[]; frame?: number; bottom?: number; fontSize?: number; style?: React.CSSProperties }> = ({ cues, frame, bottom = 62, fontSize = 44, style }) => {
  const current = useCurrentFrame();
  const f = frame ?? current;
  const active = cues.find((item) => f >= item.from && f < item.to);
  if (!active) return null;
  return <div style={{ position: "absolute", left: "5%", right: "5%", bottom, textAlign: "center", font: `700 ${fontSize}px/1.25 ${FONT.sans}`, letterSpacing: 1, color: "#FFFFFF", textShadow: "0 2px 12px rgba(0,0,0,.9), 0 0 3px rgba(0,0,0,.9)", pointerEvents: "none", ...style }}>{active.text}</div>;
};

export const MarkA: React.FC<{ text?: string }> = ({ text = "MOTION TEMPLATE" }) => (
  <div style={{ position: "absolute", left: 64, bottom: 40, display: "flex", alignItems: "center", gap: 10, pointerEvents: "none" }}>
    <span style={{ width: 9, height: 9, borderRadius: 5, background: AC.red }} />
    <span style={{ font: `400 19px ${FONT.mono}`, color: "rgba(244,243,239,.6)" }}>{text}</span>
  </div>
);

export const GrainFull: React.FC<{ id: string; o?: number }> = ({ id, o = 0.14 }) => <FilmGrain id={id} amount={o} />;

/** 对已有图像叠加暖色高光晕；style 应与原图的位置和尺寸保持一致。 */
export const Halation: React.FC<{ src: string; style: React.CSSProperties; o?: number }> = ({ src, style, o = 0.26 }) => (
  <Img src={src} style={{ ...style, maxWidth: "none", pointerEvents: "none", filter: "blur(16px) brightness(1.5) sepia(1) saturate(5) hue-rotate(-28deg)", mixBlendMode: "screen", opacity: clamp01(o) }} />
);

export const Cursor: React.FC<{ x: number; y: number; s?: number; ring?: string }> = ({ x, y, s = 1, ring }) => (
  <svg width={80 * s} height={80 * s} viewBox="-30 -30 80 80" aria-hidden style={{ position: "absolute", left: x - 30 * s, top: y - 30 * s, overflow: "visible", pointerEvents: "none" }}>
    {ring ? <circle cx="0" cy="0" r="22" fill="none" stroke={ring} strokeWidth="3" opacity="0.9" /> : null}
    <path d="M0 0 L0 25 L6.4 19 L10.8 29 L14.6 27.4 L10.3 17.6 L18.6 17.6 Z" fill="#fff" stroke="#111" strokeWidth="1.6" strokeLinejoin="round" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,.45))" }} />
  </svg>
);
