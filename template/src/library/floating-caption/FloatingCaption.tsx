import React, { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";

// =====================================================================
// floating-caption · 人物旁双语标签 + 手绘圈注
// 口播画面里,把身份 / 选项 / 关键词放在人物胸口或脸两侧的空白处:中文在上(宽字距粗体),英文在下
// 可选一个手绘椭圆圈住某个词:SVG 路径逐段描出(Line drawing),路径带轻微抖动和收尾交叉,像笔画的
// 入场:淡入 + 模糊 6→0(5 帧);退场淡出(6 帧)。全部帧驱动,抖动用 remotion random(seed) 固定
// =====================================================================

const CN = '"Noto Sans SC", "PingFang SC", sans-serif';
const EN = '"Jost", "Avenir Next", sans-serif';
const ENTER = 5;
const EXIT = 6;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeInOut = Easing.bezier(0.45, 0, 0.25, 1);

/** 入场帧数;带圈注时再加 circle.frames(默认 12) */
export const floatingCaptionEnterDuration = (circleFrames = 0) => ENTER + circleFrames;

export type CaptionCircle = {
  /** 圈注开始画的帧 */
  at: number;
  /** 椭圆中心,相对标签锚点(x, y)的偏移 */
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  frames?: number;
  color?: string;
  width?: number;
  seed?: string;
};

export type FloatingCaptionProps = {
  zh?: string;
  en?: string;
  /** 锚点:align=center 时是文字块顶边中点;left / right 时是顶边左 / 右端 */
  x: number;
  y: number;
  align?: "center" | "left" | "right";
  startAt?: number;
  exitAt?: number;
  color?: string;
  zhSize?: number;
  enSize?: number;
  zhSpacing?: string;
  zhFont?: string;
  enFont?: string;
  circle?: CaptionCircle;
};

/** 手绘椭圆路径:从右上起笔逆时针一圈多一点,半径带低频抖动并略微内收,收尾和起笔交叉 */
const handEllipse = (cx: number, cy: number, rx: number, ry: number, seed: string) => {
  const n = 90;
  const start = -0.35;
  const sweep = Math.PI * 2 + 0.55;
  const ph1 = random(`${seed}-a`) * Math.PI * 2;
  const ph2 = random(`${seed}-b`) * Math.PI * 2;
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const th = start - sweep * t;
    const wob = 1 + 0.035 * Math.sin(3 * th + ph1) + 0.02 * Math.sin(5 * th + ph2);
    const shrink = 1 - 0.06 * t;
    const px = cx + rx * wob * shrink * Math.cos(th);
    const py = cy + ry * wob * shrink * Math.sin(th) + (t - 0.5) * ry * 0.12;
    pts.push(`${i === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`);
  }
  return pts.join(" ");
};

export const FloatingCaption: React.FC<FloatingCaptionProps> = ({
  zh,
  en,
  x,
  y,
  align = "center",
  startAt = 0,
  exitAt,
  color = "#ffffff",
  zhSize = 40,
  enSize = 22,
  zhSpacing = "0.5em",
  zhFont = CN,
  enFont = EN,
  circle,
}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [startAt, startAt + ENTER], [0, 1], clamp);
  const out = exitAt == null ? 1 : interpolate(f, [exitAt, exitAt + EXIT], [1, 0], clamp);
  const path = useMemo(() => (circle ? handEllipse(circle.cx, circle.cy, circle.rx, circle.ry, circle.seed ?? "cap") : ""), [circle]);
  if (p <= 0 || out <= 0) return null;

  const shift = align === "center" ? "-50%" : align === "right" ? "-100%" : "0";
  const shadow = "0 2px 12px rgba(0,0,0,0.35)";
  const cp = circle ? interpolate(f, [circle.at, circle.at + (circle.frames ?? 12)], [0, 1], { ...clamp, easing: easeInOut }) : 0;

  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: p * out }}>
      <div style={{ transform: `translateX(${shift})`, textAlign: align, color, filter: `blur(${(1 - p) * 6}px)` }}>
        {zh ? (
          // 中文宽字距:letter-spacing 会在最后一个字后面多出一截,用负 margin 抵消,保证居中
          <div style={{ fontFamily: zhFont, fontWeight: 700, fontSize: zhSize, letterSpacing: zhSpacing, marginRight: `calc(-1 * ${zhSpacing})`, lineHeight: 1.2, whiteSpace: "nowrap", textShadow: shadow }}>{zh}</div>
        ) : null}
        {en ? (
          <div style={{ fontFamily: enFont, fontWeight: 400, fontSize: enSize, letterSpacing: "0.04em", marginTop: zh ? 8 : 0, whiteSpace: "nowrap", textShadow: shadow }}>{en}</div>
        ) : null}
      </div>
      {circle && cp > 0 ? (
        <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1} height={1}>
          <path d={path} pathLength={1} fill="none" stroke={circle.color ?? color} strokeWidth={circle.width ?? 3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - cp} style={{ filter: "drop-shadow(0 1px 4px rgba(0,0,0,0.35))" }} />
          <path d={path} pathLength={1} fill="none" stroke={circle.color ?? color} strokeWidth={(circle.width ?? 3) * 0.45} strokeOpacity={0.55} strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - cp} transform="translate(1.6,-1.2)" />
        </svg>
      ) : null}
    </div>
  );
};

// ---------------------------------------------------------------------
// demo:① 胸前身份标签 + 圈注末尾英文词 ② 脸两侧两个选项
// ---------------------------------------------------------------------
const Stage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 35%, #5a4332 0%, #2a1f18 55%, #140f0c 100%)" }}>
    {/* 代码画的人物剪影,只给标签一个参照位置 */}
    <div style={{ position: "absolute", left: 960 - 170, top: 250, width: 340, height: 400, borderRadius: "170px 170px 150px 150px", background: "#7a6454", opacity: 0.55 }} />
    <div style={{ position: "absolute", left: 960 - 420, top: 620, width: 840, height: 520, borderRadius: "320px 320px 0 0", background: "#b9ad9f", opacity: 0.35 }} />
    {children}
  </AbsoluteFill>
);

export const FloatingCaptionDemo: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <Stage>
      {f < 100 ? (
        <FloatingCaption zh="企业传讯" en="Corporate communication analyst" x={960} y={690} startAt={8} exitAt={90} circle={{ at: 40, cx: 146, cy: 72, rx: 60, ry: 24 }} />
      ) : (
        <>
          <FloatingCaption zh="转工" en="make a career move" x={560} y={420} startAt={104} />
          <FloatingCaption zh="念书" en="for further study" x={1360} y={420} startAt={104} />
        </>
      )}
    </Stage>
  );
};
export const FLOATING_CAPTION_DEMO_DURATION = 160;
