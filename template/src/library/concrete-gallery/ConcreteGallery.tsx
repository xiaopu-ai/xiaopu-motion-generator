import React, { useId } from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { StaticNoise } from "../paper-desk-kit";
import { camera, type CamKey } from "../virtual-camera/VirtualCamera";

// =====================================================================
// concrete-gallery · 混凝土展厅底(;讲解类质量基准段)
// 暗场展厅:清水混凝土墙 + 透视抛光水泥地(ambientCG CC0 真贴图,先降饱和、压暗,再用光去「照」出纹理)。
// 光全部做成 props:环境顶光、射灯打在墙上的扇形光(Scallop)+ 地上光斑、一个主光源(墙上 / 地上落光 + 墙脚线发亮);
// 地上的东西配套:倒影(Reflection)、长影(CastShadow);屏幕层的暗角 + 静态颗粒(GalleryOverlay)。
// 参数默认值 = 基准段实测( 第 1、2 节)。
// 坐标都是「世界坐标」(1920×1080 为基准,墙和地左右各多铺 300 / 600 px,给虚拟机位推拉留余量)。
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 贴图(public/library/textures/,CC0,见同目录 SOURCES.md) */
export const GALLERY_TEXTURES = {
  wall: "library/textures/concrete042a.jpg",
  floor: "library/textures/concrete030.jpg",
};

/** 一盏射灯:cx 中心、w 扇形宽、top 扇形上沿的 y(打在墙上的位置)、on 亮度 0–1 */
export type GallerySpot = { cx: number; w: number; top: number; on: number; color?: string; pool?: number };
/** 主光源(比如通电的灯牌):cx / cy 光源中心,lit 亮度 0–1;wall / floor 墙上、地上落光的强度倍率 */
export type GallerySource = { cx: number; cy: number; lit: number; color?: string; wall?: number; floor?: number; seam?: boolean };

export type ConcreteGalleryProps = {
  /** 墙脚线(地平线)的世界 y */
  horizon?: number;
  wallTexture?: string;
  floorTexture?: string;
  /** 平铺尺寸(px) */
  wallTile?: number;
  floorTile?: number;
  wallBrightness?: number;
  floorBrightness?: number;
  /** 贴图降饱和(基准 .25) */
  saturate?: number;
  /** 地面透视:rotateX 角度、perspective 距离 */
  floorTilt?: number;
  perspective?: number;
  /** 墙上压暗渐变:[顶, 42%, 80%, 墙脚] 的黑色不透明度 */
  wallShade?: [number, number, number, number];
  /** 环境顶光(切进来那一帧东西就看得见);false 关掉 */
  ambient?: { cx: number; w: number; alpha?: number; color?: string } | false;
  spots?: GallerySpot[];
  /** 射灯色 "r,g,b"(基准暖白) */
  spotColor?: string;
  source?: GallerySource | null;
  /** 世界层里的东西(物件、倒影、长影…),画在墙和地上面 */
  children?: React.ReactNode;
};

/**
 * 展厅本体(世界层)。放进一个 1920×1080、transformOrigin "0 0" 的世界容器里,虚拟机位的 transform 挂在容器上。
 * 画的顺序:墙 → 墙上压暗 → 环境光 → 主光源墙上落光 → 射灯扇形 → 地 → 地上压暗 → 主光源地上落光 → 射灯光斑 → 墙脚线 → children
 */
export const ConcreteGallery: React.FC<ConcreteGalleryProps> = ({
  horizon = 650,
  wallTexture = GALLERY_TEXTURES.wall,
  floorTexture = GALLERY_TEXTURES.floor,
  wallTile = 900,
  floorTile = 640,
  wallBrightness = 0.36,
  floorBrightness = 0.42,
  saturate = 0.25,
  floorTilt = 70,
  perspective = 1000,
  wallShade = [0.78, 0.42, 0.3, 0.5],
  ambient = { cx: 500, w: 1200 },
  spots = [],
  spotColor = "255,226,196",
  source = null,
  children,
}) => {
  const HZ = horizon;
  const src = source && source.lit > 0 ? source : null;
  const sc = src?.color ?? "200,220,255";
  const sw = src?.wall ?? 1;
  const sf = src?.floor ?? 1;
  return (
    <>
      {/* 墙 */}
      <div style={{ position: "absolute", left: -300, top: -260, width: 2520, height: HZ + 260, backgroundImage: `url(${staticFile(wallTexture)})`, backgroundSize: `${wallTile}px ${wallTile}px`, filter: `brightness(${wallBrightness}) saturate(${saturate}) contrast(1.15)` }} />
      <div style={{ position: "absolute", left: -300, top: -260, width: 2520, height: HZ + 260, background: `linear-gradient(180deg, rgba(4,4,6,${wallShade[0]}) 0%, rgba(4,4,6,${wallShade[1]}) 42%, rgba(4,4,6,${wallShade[2]}) 80%, rgba(4,4,6,${wallShade[3]}) 100%)` }} />
      {ambient ? (
        <div style={{ position: "absolute", left: ambient.cx - ambient.w / 2, top: HZ - 420, width: ambient.w, height: 520, mixBlendMode: "screen", background: `radial-gradient(ellipse 50% 50% at 50% 80%, rgba(${ambient.color ?? "170,180,200"},${ambient.alpha ?? 0.1}), rgba(${ambient.color ?? "170,180,200"},0))` }} />
      ) : null}
      {src ? (
        <>
          <div style={{ position: "absolute", left: src.cx - 1250, top: src.cy - 700, width: 2500, height: 1200, opacity: src.lit * sw, mixBlendMode: "screen", background: `radial-gradient(ellipse 50% 50% at 50% 64%, rgba(${sc},.30) 0%, rgba(${sc},.13) 36%, rgba(${sc},.04) 66%, rgba(${sc},0) 100%)` }} />
          {/* 贴着光源的一层更亮的墙光(盒子留够高度,椭圆不会被盒子边缘切出硬边) */}
          <div style={{ position: "absolute", left: src.cx - 700, top: src.cy - 280, width: 1400, height: 600, opacity: src.lit * sw, mixBlendMode: "screen", background: `radial-gradient(ellipse 50% 25% at 50% 36%, rgba(${sc},.18), rgba(${sc},0))` }} />
        </>
      ) : null}
      {spots.map((s, i) => (
        <Scallop key={i} cx={s.cx} w={s.w} top={s.top} bottom={HZ} on={s.on} color={s.color ?? spotColor} />
      ))}
      {/* 地:抛光水泥,透视铺开 */}
      <div style={{ position: "absolute", left: -900, top: HZ, width: 3720, height: 1300, perspective, perspectiveOrigin: "50% 0%", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, transformOrigin: "50% 0%", transform: `rotateX(${floorTilt}deg)`, backgroundImage: `url(${staticFile(floorTexture)})`, backgroundSize: `${floorTile}px ${floorTile}px`, filter: `brightness(${floorBrightness}) saturate(${saturate}) contrast(1.1)` }} />
      </div>
      <div style={{ position: "absolute", left: -300, top: HZ, width: 2520, height: 760, background: "linear-gradient(180deg, rgba(4,4,6,.25) 0%, rgba(4,4,6,.45) 30%, rgba(4,4,6,.72) 75%, rgba(4,4,6,.85) 100%)" }} />
      {src ? (
        <>
          {/* 地上横向落光:靠近光源最亮,往远处拖;长影要靠它才看得见 */}
          <div
            style={{
              position: "absolute",
              left: -300,
              top: HZ,
              width: 2520,
              height: 560,
              opacity: src.lit * sf,
              mixBlendMode: "screen",
              background: floorWash(src.cx, sc),
              WebkitMaskImage: "linear-gradient(180deg, #000 0%, rgba(0,0,0,.55) 30%, transparent 78%)",
            }}
          />
          {/* 光源脚下的地面光斑:上沿就是墙脚线(不往墙上切出一道硬边) */}
          <div style={{ position: "absolute", left: src.cx - 800, top: HZ, width: 1600, height: 260, opacity: src.lit * sf, mixBlendMode: "screen", background: `radial-gradient(ellipse 50% 70% at 50% 0%, rgba(${sc},.3), rgba(${sc},.08) 55%, rgba(${sc},0))` }} />
        </>
      ) : null}
      {spots.map((s, i) => (
        <FloorPool key={i} cx={s.cx} w={s.w + 80} y={HZ} on={s.on * (s.pool ?? 1)} color={s.color ?? spotColor} />
      ))}
      {/* 墙脚线:有主光源时朝光源那一侧发亮 */}
      <div style={{ position: "absolute", left: -300, top: HZ - 1, width: 2520, height: 2, background: `linear-gradient(90deg, rgba(0,0,0,.6), rgba(${sc},${0.06 + 0.3 * (src && src.seam !== false ? src.lit : 0)}) ${src ? Math.round(((src.cx + 300) / 2520) * 100) : 70}%, rgba(0,0,0,.6))` }} />
      {children}
    </>
  );
};

/** 地上横向落光:光源在哪边,哪边最亮(左右按光源位置自动算) */
const floorWash = (cx: number, c: string) => {
  const p = ((cx + 300) / 2520) * 100;
  return `linear-gradient(90deg, rgba(${c},.08) ${Math.max(0, p - 62)}%, rgba(${c},.2) ${Math.max(0, p - 48)}%, rgba(${c},.26) ${Math.max(0, p - 26)}%, rgba(${c},.34) ${p}%, rgba(${c},.2) ${Math.min(100, p + 29)}%)`;
};

/**
 * 射灯打在墙上的扇形光(展厅射灯的抛物线光斑):上沿尖、清楚,往下变宽变淡;screen 叠在墙上,把混凝土纹理照出来。
 * 竖向渐变 .05 → .30(8%)→ .14(45%)→ .05;5 px 模糊做柔边。
 */
export const Scallop: React.FC<{ cx: number; w: number; top: number; bottom: number; on: number; color?: string; blur?: number; strength?: number }> = ({
  cx,
  w,
  top,
  bottom,
  on,
  color = "255,226,196",
  blur = 5,
  strength = 0.85,
}) => {
  const id = `scallop${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (on <= 0) return null;
  const H = bottom - top;
  const W = w;
  return (
    <svg width={W + 40} height={H + 10} style={{ position: "absolute", left: cx - W / 2 - 20, top, overflow: "visible", opacity: on * strength, mixBlendMode: "screen", filter: `blur(${blur}px)` }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={`rgb(${color})`} stopOpacity={0.05} />
          <stop offset="0.08" stopColor={`rgb(${color})`} stopOpacity={0.3} />
          <stop offset="0.45" stopColor={`rgb(${color})`} stopOpacity={0.14} />
          <stop offset="1" stopColor={`rgb(${color})`} stopOpacity={0.05} />
        </linearGradient>
      </defs>
      <path d={`M ${W / 2 + 20} 0 C ${W / 2 + 20 + W * 0.06} ${H * 0.12}, ${W + 20} ${H * 0.3}, ${W + 20} ${H} L 20 ${H} C 20 ${H * 0.3}, ${W / 2 + 20 - W * 0.06} ${H * 0.12}, ${W / 2 + 20} 0 Z`} fill={`url(#${id})`} />
    </svg>
  );
};

/** 地上的一块射灯光斑(椭圆,径向 .40 → .10 → 0) */
export const FloorPool: React.FC<{ cx: number; w: number; y: number; on: number; color?: string; h?: number }> = ({ cx, w, y, on, color = "255,232,206", h = 40 }) =>
  on > 0 ? (
    <div style={{ position: "absolute", left: cx - w / 2, top: y - h * 0.4, width: w, height: h, borderRadius: "50%", opacity: on, mixBlendMode: "screen", background: `radial-gradient(ellipse closest-side, rgba(${color},.40), rgba(${color},.10) 60%, rgba(${color},0))` }} />
  ) : null;

/**
 * 抛光地面上的倒影:内容绕自身中心竖向翻转,盒子放在地平线下面(上沿贴着墙脚线),往下渐隐。x / floorY = 物件左下角的世界坐标。
 * 注意:翻转中心必须是盒子中心;绕顶边翻会把倒影翻到地平线上面、叠在物件背后(G7 原稿五家 Logo 的倒影就是这样「看不见」的)
 */
export const Reflection: React.FC<{ x: number; floorY: number; opacity?: number; blur?: number; fade?: number; gap?: number; children: React.ReactNode }> = ({
  x,
  floorY,
  opacity = 0.16,
  blur = 1.2,
  fade = 80,
  gap = 2,
  children,
}) => (
  <div style={{ position: "absolute", left: x, top: floorY + gap, transform: "scaleY(-1)", transformOrigin: "50% 50%", opacity, filter: `blur(${blur}px)`, WebkitMaskImage: `linear-gradient(0deg, rgba(0,0,0,.9), rgba(0,0,0,0) ${fade}%)` }}>
    {children}
  </div>
);

/**
 * 长影:物件涂黑后以底边为轴往下翻(scaleY 负)再斜切,压在地上往光源反方向拖出去;远端渐淡。
 * 光从右边低处来(基准段)→ side="left";length = 影子长度相对物件高度(.92),skew = 斜切角(72°,越大越长越斜),progress 0→1 拉出。
 * x / top / w / h = 物件的世界坐标和尺寸;children = 物件本身(会被涂黑)
 */
export const CastShadow: React.FC<{
  x: number;
  top: number;
  w: number;
  h: number;
  progress: number;
  side?: "left" | "right";
  length?: number;
  skew?: number;
  blur?: number;
  opacity?: number;
  children: React.ReactNode;
}> = ({ x, top, w, h, progress, side = "left", length = 0.92, skew = 72, blur = 2.6, opacity = 0.9, children }) =>
  progress > 0 ? (
    <div
      style={{
        position: "absolute",
        left: x,
        top,
        width: w,
        height: h,
        transformOrigin: "50% 100%",
        transform: `scaleY(${-length * progress}) skewX(${side === "left" ? skew : -skew}deg)`,
        opacity: opacity * progress,
        filter: `brightness(0) blur(${blur}px)`,
        WebkitMaskImage: "linear-gradient(0deg, rgba(0,0,0,.25), #000 70%)",
      }}
    >
      {children}
    </div>
  ) : null;

/** 屏幕层:椭圆暗角(78%×70%,中心 55% / 52%,55% 以内不压,边缘 .5)+ 静态颗粒(.022) */
export const GalleryOverlay: React.FC<{ vignette?: number; grain?: number; center?: [number, number] }> = ({ vignette = 0.5, grain = 0.022, center = [55, 52] }) => (
  <>
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 78% 70% at ${center[0]}% ${center[1]}%, rgba(0,0,0,0) 55%, rgba(0,0,0,${vignette}) 100%)`, pointerEvents: "none" }} />
    {grain > 0 ? <StaticNoise amount={grain} seed={77} sigma={0.8} /> : null}
  </>
);

/** 展厅类镜头的排期:n 盏射灯逐个点亮(间隔 stagger)+ 主光源 + 停留 hold;demo 和正片排期用 */
export const concreteGalleryDuration = (spots = 4, stagger = 7, hold = 100, lead = 12) => lead + spots * stagger + hold;

// =====================================================================
// demo:展厅里 4 件道具库实物,射灯逐个点亮 → 右侧画外主光源亮起,射灯熄灭、长影往左拖出 → 慢推
// =====================================================================
const DEMO_HZ = 650;
// ar = 高 / 宽(道具图原始比例),物件底边落在墙脚线上
const DEMO_PROPS = [
  { src: "library/props/hourglass.webp", w: 112, ar: 2.041, x: 300 },
  { src: "library/props/brass-padlock.webp", w: 124, ar: 1.614, x: 530 },
  { src: "library/props/tin-robot.webp", w: 118, ar: 1.95, x: 760 },
  { src: "library/props/desk-phone.webp", w: 236, ar: 0.844, x: 990 },
];
const DEMO_T = { spots: [12, 19, 26, 33], source: 70 };
export const CONCRETE_GALLERY_DEMO_DURATION = concreteGalleryDuration(4, 7, 140);
const DEMO_CAM: CamKey[] = [
  { f: -10, fx: 760, fy: 560, z: 1.3 },
  { f: 66, fx: 900, fy: 548, z: 1.06 },
  { f: CONCRETE_GALLERY_DEMO_DURATION, fx: 940, fy: 552, z: 1.1 },
];

export const ConcreteGalleryDemo: React.FC = () => {
  const f = useCurrentFrame();
  const cam = camera(f, DEMO_CAM, { ease: Easing.inOut(Easing.sin) });
  const lit = interpolate(f, [DEMO_T.source, DEMO_T.source + 14], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const off = interpolate(f, [DEMO_T.source + 4, DEMO_T.source + 24], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const cast = interpolate(f, [DEMO_T.source + 4, DEMO_T.source + 40], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const items = DEMO_PROPS.map((p, i) => ({ ...p, h: p.w * p.ar, on: interpolate(f, [DEMO_T.spots[i], DEMO_T.spots[i] + 5], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) * (1 - off) }));
  return (
    <AbsoluteFill style={{ background: "#0B0B0D", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: cam.transform }}>
        <ConcreteGallery
          horizon={DEMO_HZ}
          ambient={{ cx: 760, w: 1300 }}
          spots={items.map((it) => ({ cx: it.x + it.w / 2, w: it.w + 70, top: DEMO_HZ - it.h - 200, on: it.on }))}
          source={{ cx: 1900, cy: 520, lit, wall: 0.8 }}
        >
          {items.map((it, i) => (
            <React.Fragment key={i}>
              <Reflection x={it.x} floorY={DEMO_HZ} opacity={0.1 + 0.1 * it.on + 0.08 * lit}>
                <Img src={staticFile(it.src)} style={{ width: it.w, maxWidth: "none", display: "block" }} />
              </Reflection>
              <CastShadow x={it.x} top={DEMO_HZ - it.h} w={it.w} h={it.h} progress={cast}>
                <Img src={staticFile(it.src)} style={{ width: it.w, maxWidth: "none", display: "block" }} />
              </CastShadow>
              <Img
                src={staticFile(it.src)}
                style={{
                  position: "absolute",
                  left: it.x,
                  top: DEMO_HZ - it.h,
                  width: it.w,
                  maxWidth: "none",
                  filter: `brightness(${(0.45 + 0.55 * it.on) * (1 - 0.25 * lit) + 0.25 * lit}) saturate(.85) drop-shadow(${2.5 * lit}px 0 0 rgba(200,220,255,${0.6 * lit})) drop-shadow(-6px 10px 10px rgba(0,0,0,.55))`,
                }}
              />
            </React.Fragment>
          ))}
        </ConcreteGallery>
      </div>
      <GalleryOverlay />
    </AbsoluteFill>
  );
};
