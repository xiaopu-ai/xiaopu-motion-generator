import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { PaperDeskBg } from "../paper-desk-kit";

// =====================================================================
// app-wall · 一面真实界面墙整体退到后台
// 
// → 「退到后台」= 整面完整地往景深推、压暗、虚化;上屏的界面要完整,不硬拉连线。
// ① 开场一屏真实界面按瀑布流平铺(等宽 N 列、高度不一、间距统一、圆角 + 细投影),列与列反向慢漂;
// ② focusAt:前景主体(输入框等,由 children 自己画)浮起,墙先压暗一档;
// ③ backAt:整面墙当一堵完整的墙往景深退(缩小 + 一点透视倾斜 + 压暗 + 虚化),缩向 origin(前景主体背后);
// ④ 到位后极慢地继续远去(速度从主动作平滑接过来,到位那一帧没有顿挫)。
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outCubic = Easing.out(Easing.cubic);
const BACK_EASE = Easing.bezier(0.5, 0, 0.2, 1);

/**
 * 一张卡:截图(src + size 原图尺寸 + crop 露出的那块,原图像素)或代码画的界面(node + nodeSize 排版尺寸,超出部分裁掉)。
 * blur = 要糊掉的区域(原图像素,如截图里的真人照片),只对截图有效。卡宽 = 列宽,高按比例。
 */
export type WallCard = {
  key: string;
  src?: string;
  size?: [number, number];
  crop?: [number, number, number, number];
  blur?: [number, number, number, number][];
  node?: React.ReactNode;
  nodeSize?: [number, number];
};
/** 一列:top = 第一张卡顶边(列与列错开,避免横向缝对齐);drift = 漂移方向(1 下 / −1 上) */
export type WallColumn = { top: number; drift?: 1 | -1; cards: WallCard[] };

export type AppWallOpts = {
  /** 墙开始后退 */
  backAt: number;
  /** 后退主动作帧数 */
  backDur?: number;
  /** 前景主体浮起、墙先压暗一档(不给 = 不预压暗) */
  focusAt?: number;
  /** 透视距离 / 主动作退到的深度(投影缩放 ≈ persp / (persp − zEnd))/ 到位后每帧继续退多少 */
  persp?: number;
  zEnd?: number;
  creep?: number;
  /** 退到位时的倾斜(度) */
  tilt?: [number, number];
  /** 预压暗 / 后退再压暗 / 后退后屏幕上的虚化(px) */
  preDim?: number;
  backDim?: number;
  blur?: number;
};

const DEF = { backDur: 40, persp: 1800, zEnd: -1200, creep: 3, tilt: [9, -5] as [number, number], preDim: 0.36, backDim: 0.32, blur: 3.2 };

/** 墙在 f 帧的状态(给音效 / 别的层对位用) */
export const appWallState = (f: number, o: AppWallOpts) => {
  const backDur = o.backDur ?? DEF.backDur;
  const p = BACK_EASE(Math.min(1, Math.max(0, (f - o.backAt) / backDur)));
  const z = (o.zEnd ?? DEF.zEnd) * p - (o.creep ?? DEF.creep) * Math.max(0, f - o.backAt) * p;
  const persp = o.persp ?? DEF.persp;
  const s = persp / (persp - z);
  const [tx, ty] = o.tilt ?? DEF.tilt;
  const pre = o.focusAt == null ? 0 : interpolate(f, [o.focusAt, o.focusAt + 16], [0, o.preDim ?? DEF.preDim], clamp);
  return { p, z, s, rx: tx * p, ry: ty * p, radius: 30 * p, dim: pre + (o.backDim ?? DEF.backDim) * p, blur: (o.blur ?? DEF.blur) * p };
};

/** 后退最快的那一帧(呼啸类音效的峰对这里) */
export const appWallPeak = (backAt: number, backDur = DEF.backDur) => {
  let best = 0;
  let bestV = -1;
  for (let i = 0; i < backDur; i++) {
    const v = BACK_EASE((i + 1) / backDur) - BACK_EASE(i / backDur);
    if (v > bestV) {
      bestV = v;
      best = i;
    }
  }
  return backAt + best;
};

/** 排期用:主动作结束 + hold */
export const appWallDuration = (backAt: number, backDur = DEF.backDur, hold = 60) => backAt + backDur + hold;

const CardFace: React.FC<{ c: WallCard; w: number; h: number; radius: number; shadow: string }> = ({ c, w, h, radius, shadow }) => {
  const box: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: w, height: h, borderRadius: radius, overflow: "hidden", background: "#FFFFFF", boxShadow: shadow };
  if (c.node != null) {
    const [nw, nh] = c.nodeSize ?? [w, h];
    const k = w / nw;
    return (
      <div style={box}>
        <div style={{ position: "absolute", left: 0, top: 0, width: nw, height: nh, transform: `scale(${k})`, transformOrigin: "0 0" }}>{c.node}</div>
      </div>
    );
  }
  const [iw, ih] = c.size ?? [w, h];
  const [cx, cy, cw] = c.crop ?? [0, 0, iw, ih];
  const sc = w / cw;
  // 直接按版面尺寸铺图(不用 transform 缩放原图):缩小走排版重采样,多次渲染像素一致
  return (
    <div style={box}>
      <Img src={staticFile(c.src!)} style={{ position: "absolute", left: -cx * sc, top: -cy * sc, width: iw * sc, height: ih * sc, maxWidth: "none" }} />
      {(c.blur ?? []).map(([bx, by, bw, bh], i) => (
        <div key={i} style={{ position: "absolute", left: (bx - cx) * sc, top: (by - cy) * sc, width: bw * sc, height: bh * sc, overflow: "hidden", borderRadius: 4 }}>
          <Img src={staticFile(c.src!)} style={{ position: "absolute", left: -bx * sc, top: -by * sc, width: iw * sc, height: ih * sc, maxWidth: "none", filter: "blur(5px)" }} />
        </div>
      ))}
    </div>
  );
};

const cardH = (c: WallCard, w: number) => {
  if (c.node != null) {
    const [nw, nh] = c.nodeSize ?? [w, w];
    return (nh * w) / nw;
  }
  const [iw, ih] = c.size ?? [w, w];
  const [, , cw, ch] = c.crop ?? [0, 0, iw, ih];
  return (ch * w) / cw;
};

/**
 * 整面界面墙 + 后退。画面 1920×1080;children = 前景层(输入框、进度胶囊等,不跟墙走)。
 * 墙后面默认是同一张纸桌压成夜色(behind 可换);墙里默认铺 PaperDeskBg desk(wallBg 可换)。
 */
export const AppWall: React.FC<
  AppWallOpts & {
    columns: WallColumn[];
    gap?: number;
    radius?: number;
    cardShadow?: string;
    /** 列漂移速度(px/帧);后退开始后 36 帧缓到 0(墙边露出来时列头列尾不能有缺口) */
    drift?: number;
    /** 漂移从哪一帧算起 */
    driftFrom?: number;
    /** 墙缩向的点(前景主体中心) */
    origin?: { x: number; y: number };
    wallBg?: React.ReactNode;
    behind?: React.ReactNode;
    /** 退开以后四周压暗角 */
    vignette?: boolean;
    children?: React.ReactNode;
  }
> = ({ columns, gap = 24, radius = 12, cardShadow = "-3px 6px 10px -4px rgba(0,0,0,.20), -10px 18px 34px -12px rgba(0,0,0,.18)", drift = 0.45, driftFrom = 0, origin = { x: 960, y: 480 }, wallBg, behind, vignette = true, children, ...o }) => {
  const f = useCurrentFrame();
  const st = appWallState(f, o);
  const n = columns.length;
  const colW = (1920 - gap * (n + 1)) / n;
  const persp = o.persp ?? DEF.persp;
  const driftY = (dir: number) => dir * drift * (Math.min(f, o.backAt) - driftFrom + 18 * outCubic(Math.min(1, Math.max(0, (f - o.backAt) / 36))));
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {behind ?? (
        <>
          <PaperDeskBg variant="desk" />
          <AbsoluteFill style={{ background: "rgba(12,14,18,.86)" }} />
        </>
      )}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 1920,
          height: 1080,
          transform: `perspective(${persp}px) translateZ(${st.z.toFixed(2)}px) rotateX(${st.rx.toFixed(3)}deg) rotateY(${st.ry.toFixed(3)}deg)`,
          transformOrigin: `${origin.x}px ${origin.y}px`,
          borderRadius: st.radius,
          overflow: "hidden",
          boxShadow: st.p > 0 ? `0 ${(60 * st.p).toFixed(1)}px ${(140 * st.p).toFixed(1)}px rgba(0,0,0,${(0.55 * st.p).toFixed(3)})` : undefined,
        }}
      >
        {/* 虚化写在不带变换的内层:局部模糊 = 屏幕上的模糊 ÷ 缩放 */}
        <div style={{ position: "absolute", inset: 0, filter: st.blur > 0.05 ? `blur(${(st.blur / st.s).toFixed(2)}px)` : undefined }}>
          {wallBg ?? <PaperDeskBg variant="desk" />}
          {columns.map((col, ci) => {
            let y = col.top;
            const dy = driftY(col.drift ?? (ci % 2 ? 1 : -1));
            return col.cards.map((c) => {
              const h = cardH(c, colW);
              const top = y;
              y += h + gap;
              return (
                <div key={c.key} style={{ position: "absolute", left: gap + ci * (colW + gap), top: top + dy, width: colW, height: h }}>
                  <CardFace c={c} w={colW} h={h} radius={radius} shadow={cardShadow} />
                </div>
              );
            });
          })}
        </div>
        <div style={{ position: "absolute", inset: 0, background: `rgba(9,11,15,${st.dim.toFixed(3)})` }} />
      </div>
      {vignette ? <AbsoluteFill style={{ background: "radial-gradient(ellipse 62% 66% at 50% 45%, rgba(0,0,0,0) 45%, rgba(6,7,10,.5) 100%)", opacity: st.p }} /> : null}
      {children}
    </AbsoluteFill>
  );
};
