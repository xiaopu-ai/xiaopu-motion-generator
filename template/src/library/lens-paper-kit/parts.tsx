// lens-paper-kit · 镜头里的零件:景深带、3D 平面 + 机位、录屏镜头、原文页镜头、标记、字条、计数、用量表、便签
// 坐标都按 1920×1080;录屏 / 原文页的素材路径由调用方传已经 staticFile 过的地址
import React from "react";
import { AbsoluteFill, Freeze, Img, OffthreadVideo } from "remotion";
import { PROP } from "./look";

const SANS = '"Noto Sans SC", sans-serif';
const SERIF = '"Noto Serif SC", serif';
const NUM = '"Bebas Neue", sans-serif';
const grad = (g: string): React.CSSProperties => ({ backgroundImage: g, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" });
const PEN = "#D8201F";
const INK_GRAD = "linear-gradient(180deg, #2A2A2A 0%, #2E2E2E 38%, #5A5864 100%)";


export const Dof: React.FC<{ top?: number; bottom?: number }> = ({ top = 260, bottom = 260 }) => (
  <>
    {top ? <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: top, backdropFilter: "blur(5px)", WebkitBackdropFilter: "blur(5px)", WebkitMaskImage: "linear-gradient(180deg,#000 0%,#000 30%,transparent 100%)" }} /> : null}
    {bottom ? <div style={{ position: "absolute", left: 0, top: 1080 - bottom, width: 1920, height: bottom, backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)", WebkitMaskImage: "linear-gradient(0deg,#000 0%,#000 35%,transparent 100%)" }} /> : null}
  </>
);

// ───── 平面 + 机位:(fx, fy) 是平面上的对焦点,落在屏幕 (cx, cy)

export type Cam = { s: number; fx: number; fy: number; cx?: number; cy?: number; rx?: number; ry?: number; rz?: number };
export const Plane: React.FC<{ w: number; h: number; cam: Cam; radius?: number; children: React.ReactNode }> = ({ w, h, cam, radius = 0, children }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transformOrigin: "0 0", transform: `translate(${cam.cx ?? 960}px, ${cam.cy ?? 520}px) rotateZ(${cam.rz ?? 0}deg) rotateX(${cam.rx ?? 0}deg) rotateY(${cam.ry ?? 0}deg) scale(${cam.s}) translate(${-cam.fx}px, ${-cam.fy}px)` }}>
    <div style={{ position: "absolute", inset: 0, borderRadius: radius, boxShadow: "0 60px 120px rgba(30,24,16,.30), 0 16px 36px rgba(30,24,16,.20), 0 0 0 1.5px rgba(0,0,0,.10)" }} />
    <div style={{ position: "absolute", inset: 0, borderRadius: radius, overflow: "hidden", background: "#FFFFFF" }}>{children}</div>
  </div>
);
export const Persp: React.FC<{ children: React.ReactNode; clip?: [number, number] }> = ({ children, clip }) => (
  <AbsoluteFill style={{ perspective: 2400, perspectiveOrigin: "50% 50%", clipPath: clip ? `inset(0 ${1920 - clip[1]}px 0 ${clip[0]}px)` : undefined }}>{children}</AbsoluteFill>
);

/** 视频定在第 t 秒那一帧(时间由调用方每帧算,可以变速、倒放、定格)。
 *  t×30 落在两帧之间时(镜头被时间重映射、慢放)两帧按比例叠化,不取整:取整会让慢放的地方每隔几帧重复一帧、一顿一顿
 * (实测:整镜按新人声拉伸时,实拍出现 32 处「前后都在动、中间一帧不动」)。整数帧时和原来完全一样。 */
export const Vid: React.FC<{ src: string; t: number; w: number; h: number; style?: React.CSSProperties }> = ({ src, t, w, h, style }) => {
  const x = Math.max(0, t * 30);
  const a = Math.floor(x + 1e-6);
  const frac = x - a;
  const one = (n: number, extra?: React.CSSProperties) => (
    <Freeze frame={0}>
      <OffthreadVideo src={src} muted trimBefore={n} style={{ width: w, height: h, maxWidth: "none", display: "block", objectFit: "cover", ...style, ...extra }} />
    </Freeze>
  );
  if (frac < 0.03 || frac > 0.97) return one(Math.round(x));
  return (
    <div style={{ position: "relative", width: w, height: h }}>
      {one(a)}
      {one(a + 1, { position: "absolute", left: 0, top: 0, opacity: frac })}
    </div>
  );
};

/** 录屏镜头:录屏贴在一块 3D 平面上,机位对着平面上的 (fx, fy);win = 加一条 macOS 窗口标题栏;children 画在录屏坐标里(荧光笔、红圈) */
export const RecShot: React.FC<{ src: string; w: number; h: number; t: number; cam: Cam; win?: boolean; clip?: [number, number]; children?: React.ReactNode }> = ({ src, w, h, t, cam, win, clip, children }) => {
  const bar = win ? 46 : 0;
  return (
    <Persp clip={clip}>
      <Plane w={w} h={h + bar} cam={{ ...cam, fy: cam.fy + bar }} radius={win ? 18 : 0}>
        {win ? (
          <div style={{ position: "absolute", left: 0, top: 0, width: w, height: bar, background: "linear-gradient(180deg,#F6F5F3,#E9E7E3)", borderBottom: "1px solid rgba(0,0,0,.08)" }}>
            {["#EC5F57", "#F4BE4F", "#5FCB5A"].map((c, i) => (
              <div key={c} style={{ position: "absolute", left: 20 + i * 24, top: 15, width: 15, height: 15, borderRadius: "50%", background: c }} />
            ))}
          </div>
        ) : null}
        <div style={{ position: "absolute", left: 0, top: bar, width: w, height: h, overflow: "hidden" }}>
          <Vid src={src} t={t} w={w} h={h} />
          {children}
        </div>
      </Plane>
    </Persp>
  );
};

type Rect = [number, number, number, number];
/** 原文页镜头:整页截图贴在 3D 平面上,对焦到 r(要读的那句的框)的中心;fs = 那句的字号(决定默认放大多少);children 画在页面坐标里 */
export const PageShot: React.FC<{ src: string; w?: number; h?: number; r: Rect; fs?: number; s?: number; dx?: number; dy?: number; cx?: number; cy?: number; rx?: number; ry?: number; rz?: number; clip?: [number, number]; children?: React.ReactNode }> = ({ src, w = 1440, h = 2200, r, fs = 16, s, dx = 0, dy = 0, cx = 960, cy = 520, rx = 13, ry = 2, rz = -3, clip, children }) => (
  <Persp clip={clip}>
    <Plane w={w} h={h} cam={{ s: s ?? Math.min(3.1, 46 / fs), fx: r[0] + r[2] / 2 + dx, fy: r[1] + r[3] / 2 + dy, cx, cy, rx, ry, rz }}>
      <Img src={src} style={{ width: w, height: h, maxWidth: "none", display: "block" }} />
      {children}
    </Plane>
  </Persp>
);


// ───── 标记(坐标在平面里)
export const Yel: React.FC<{ r: Rect; pad?: number; dark?: boolean }> = ({ r, pad = 3, dark }) => (
  <div style={{ position: "absolute", left: r[0] - pad - 2, top: r[1] - pad, width: r[2] + 2 * pad + 4, height: r[3] + 2 * pad, background: dark ? "rgba(250,236,40,.34)" : "rgba(250,236,40,.95)", mixBlendMode: dark ? "normal" : "multiply" }} />
);
export const Bar: React.FC<{ r: Rect; pad?: number }> = ({ r, pad = 4 }) => <div style={{ position: "absolute", left: r[0] - pad - 2, top: r[1] - pad, width: r[2] + 2 * pad + 4, height: r[3] + 2 * pad, background: "#FFFFFF", mixBlendMode: "difference" }} />;
export const Circ: React.FC<{ c: [number, number]; rx?: number; ry?: number; sw?: number }> = ({ c, rx = 20, ry = 16, sw = 3 }) => (
  <svg width={rx * 2} height={ry * 2} viewBox="0 0 44 40" preserveAspectRatio="none" style={{ position: "absolute", left: c[0] - rx, top: c[1] - ry, overflow: "visible" }}>
    <path d="M 30 5 C 14 0, 3 9, 4 21 C 5 33, 20 38, 31 33 C 42 28, 42 12, 31 6 C 27 4, 22 4, 19 6" fill="none" stroke={PEN} strokeWidth={sw} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
  </svg>
);

// ───── 字

type Part = string | { t: string; red?: boolean; yel?: boolean };
// 字条 v3:一张黑纸签。压窄粗宋、米白字;重点词放大一号;按位置轻微歪一点;右下柔和投影(色散交给镜头层)
export const Strip: React.FC<{ x: number; y: number; parts: Part[]; fs?: number }> = ({ x, y, parts, fs = 150 }) => {
  const rot = [-1.1, 0.7, -0.5, 1.0][Math.abs(Math.round(x / 10 + y / 7)) % 4];
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `rotate(${rot}deg) scaleX(.8)`, transformOrigin: "0 0" }}>
      <div style={{ display: "inline-flex", alignItems: "baseline", whiteSpace: "pre", padding: `${fs * 0.07}px ${fs * 0.24}px ${fs * 0.13}px`, background: "linear-gradient(180deg, #262524 0%, #161615 100%)", boxShadow: `${fs * 0.09}px ${fs * 0.17}px ${fs * 0.24}px rgba(16,12,8,.42), inset 0 1.5px 0 rgba(255,255,255,.10)`, fontFamily: SERIF, fontWeight: 900, fontSize: fs, lineHeight: 1.05 }}>
        {parts.map((p, k) =>
          typeof p === "string" ? (
            <span key={k} style={{ ...grad("linear-gradient(180deg,#FFFDF6 0%,#F1ECDD 55%,#D6CEB8 100%)") }}>{p}</span>
          ) : (
            <span key={k} style={{ fontSize: fs * 1.2, color: p.red ? "#FF3B2F" : p.yel ? "#FAEC28" : "#F5F2EA", textShadow: p.red ? "0 0 26px rgba(255,40,30,.45)" : p.yel ? "0 0 26px rgba(250,236,40,.4)" : undefined }}>{p.t}</span>
          ),
        )}
      </div>
      <div style={{ position: "absolute", left: -fs * 0.07, top: -fs * 0.07, width: fs * 0.16, height: fs * 0.16, background: "#E9B42A", transform: "rotate(45deg)", boxShadow: "0 0 10px rgba(255,200,60,.7)" }} />
    </div>
  );
};
export const Counter: React.FC<{ n: number; unit: string; x?: number; y?: number }> = ({ n, unit, x = 64, y = 330 }) => (
  <div style={{ position: "absolute", left: x, top: y }}>
    <div style={{ position: "absolute", left: 0, top: 0, display: "flex", fontFamily: NUM, fontSize: 430, lineHeight: 1, ...grad(INK_GRAD) }}>
      {[...String(n).padStart(2, "0")].map((ch, i) => (
        <span key={i} style={{ display: "inline-block", width: 168, textAlign: "center" }}>{ch}</span>
      ))}
    </div>
    <div style={{ position: "absolute", left: 346, top: 216, fontFamily: SERIF, fontWeight: 900, fontSize: 128, lineHeight: 1, color: "#2E2E2E", transform: "scaleX(.72)", transformOrigin: "0 0" }}>{unit}</div>
  </div>
);

// ───── 用量表(本片装置):左边常带「上下文」三个字;只有结尾「快满了」(hot)才变红

export const MeterAt: React.FC<{ pct: number; x: number; y: number; S?: number; dark?: boolean; hot?: boolean; label?: string; dim?: boolean }> = ({ pct, x, y, S = 1, dark, hot, label = "上下文", dim }) => {
  const w = 300 * S;
  const ink = dark ? "#F2F0EA" : "#232326";
  const col = hot ? "#C61112" : ink;
  const glow = dark ? "0 2px 12px rgba(0,0,0,.6)" : "0 2px 10px rgba(255,255,255,.8)";
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: dim ? 0.38 : 1 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 40 * S, lineHeight: 1, color: ink, whiteSpace: "nowrap", transform: "scaleX(.82)", transformOrigin: "0 100%", marginBottom: 8 * S, textShadow: glow }}>{label}</div>
        <div style={{ fontFamily: NUM, fontSize: 96 * S, lineHeight: 0.9, color: col, textShadow: glow }}>
          {Math.round(pct)}
          <span style={{ fontSize: 52 * S }}>%</span>
        </div>
      </div>
      <div style={{ marginTop: 6 * S, height: 10 * S, background: dark ? "rgba(255,255,255,.25)" : "rgba(30,30,34,.16)", boxShadow: dark ? undefined : "0 0 0 1.5px rgba(255,255,255,.7)" }}>
        <div style={{ width: `${Math.min(100, pct)}%`, height: "100%", background: col }} />
      </div>
    </div>
  );
};
export const Meter: React.FC<{ pct: number; mode?: "corner" | "mid" | "big"; dark?: boolean; hot?: boolean }> = ({ pct, mode = "corner", dark, hot }) => {
  const S = mode === "big" ? 3.4 : mode === "mid" ? 1.9 : 1;
  return <MeterAt pct={pct} S={S} dark={dark} hot={hot} x={mode === "big" ? (1920 - 300 * S) / 2 : 1920 - 64 - 300 * S} y={mode === "big" ? 330 : 50} />;
};
export const Arrow: React.FC<{ x: number; y: number; size?: number }> = ({ x, y, size = 200 }) => <div style={{ position: "absolute", left: x, top: y, fontFamily: SANS, fontWeight: 900, fontSize: size, lineHeight: 1, color: "#232326" }}>→</div>;

export const Note: React.FC<{ x: number; y: number; w: number; lines: string[]; rot?: number; blur?: number }> = ({ x, y, w, lines, rot = 0, blur = 0 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: w * 0.97, transform: `rotate(${rot}deg)`, filter: `drop-shadow(${w * 0.05}px ${w * 0.08}px ${w * 0.07}px rgba(0,0,0,.38))${blur ? ` blur(${blur}px)` : ""}` }}>
    <Img src={PROP("sticky-note")} style={{ position: "absolute", left: 0, top: 0, width: w, maxWidth: "none" }} />
    <div style={{ position: "absolute", left: 0, top: w * 0.2, width: w, textAlign: "center", fontFamily: SERIF, fontWeight: 900, fontSize: w * 0.27, lineHeight: 1.12, color: "#2A2416" }}>
      {lines.map((l, i) => <div key={i} style={{ transform: "scaleX(.82)" }}>{l}</div>)}
    </div>
  </div>
);
/** 直角引号(细线,比字高出一截) */
export const Corner: React.FC<{ x: number; y: number; open?: boolean; h?: number; color?: string }> = ({ x, y, open, h = 120, color = "#F6F1E4" }) => (
  <div style={{ position: "absolute", left: x, top: y, width: h * 0.42, height: h, borderTop: open ? `4px solid ${color}` : undefined, borderLeft: open ? `4px solid ${color}` : undefined, borderBottom: open ? undefined : `4px solid ${color}`, borderRight: open ? undefined : `4px solid ${color}`, filter: "drop-shadow(0 2px 6px rgba(0,0,0,.5))" }} />
);
/** 竖排的暗字(两侧出画当底纹) */
export const Vert: React.FC<{ text: string; x: number; y: number; size: number; op?: number; blur?: number }> = ({ text, x, y, size, op = 0.3, blur = 4 }) => (
  <div style={{ position: "absolute", left: x, top: y, writingMode: "vertical-rl", fontFamily: SERIF, fontWeight: 900, fontSize: size, lineHeight: 1, letterSpacing: size * 0.02, color: `rgba(250,244,228,${op})`, filter: `blur(${blur}px)`, whiteSpace: "nowrap" }}>{text}</div>
);
/** 演讲来源条:左端一根红线 + 米白粗宋 */
export const Source: React.FC<{ x?: number; y?: number; a: string; b?: string }> = ({ x = 64, y = 52, a, b }) => (
  <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", padding: "12px 26px 14px 22px", background: "rgba(14,14,14,.72)", borderLeft: "7px solid #D8201F", fontFamily: SERIF, fontWeight: 900, fontSize: 46, lineHeight: 1, whiteSpace: "nowrap", boxShadow: "0 10px 24px rgba(0,0,0,.4)", transform: "scaleX(.86)", transformOrigin: "0 50%" }}>
    <span style={{ color: "#EDDEB7" }}>{a}</span>
    {b ? <span style={{ color: "#FFF8E4" }}>{b}</span> : null}
  </div>
);
export const Shade: React.FC<{ a?: number; blur?: number }> = ({ a = 0.5, blur = 0 }) => <AbsoluteFill style={{ background: `rgba(10,10,12,${a})`, backdropFilter: blur ? `blur(${blur}px)` : undefined, WebkitBackdropFilter: blur ? `blur(${blur}px)` : undefined }} />;
