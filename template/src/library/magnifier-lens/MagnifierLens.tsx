import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { GridPaperBg, StaticNoise, WindowLight } from "../paper-desk-kit";

// =====================================================================
// magnifier-lens · 放大镜(;讲解类质量基准段的一半)
// 实物放大镜(道具库 magnifier.webp)在纸面上扫过一排东西,镜片里是「同一层内容」按镜片圆心放大重渲;
// 停在目标上(落定:投影收紧 = 放低贴近纸面),目标以外的东西可以褪下去;最后可以推近镜片当转场。
// 依据: 第 1、5、6 节。
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 镜片圆心关键帧(画面坐标);最后一个 = 停在目标上 */
export type LensKey = { f: number; x: number; y: number };

/** 放大镜道具:图 + 镜片圆心 / 半径(原图像素) */
export type LensProp = { src: string; imgW: number; cx: number; cy: number; r: number };
/** 道具库 magnifier.webp(1381×1600,Pexels 授权抠图):镜片圆心 (950, 430),内半径约 330 */
export const DEFAULT_MAGNIFIER: LensProp = { src: "library/props/magnifier.webp", imgW: 1381, cx: 950, cy: 430, r: 330 };

/** 场景渲染时拿到的状态:inLens = 正在镜片里渲染(镜片里一般不做褪色);arrived = 停到目标后的进度 0–1 */
export type LensSceneState = { inLens: boolean; arrived: number; lens: { x: number; y: number }; frame: number };

export type MagnifierLensProps = {
  /** 镜片下面那一层(1920×1080 画面坐标)。会渲两份:一份是纸面本身,一份放大进镜片 */
  scene: (s: LensSceneState) => React.ReactNode;
  /** 镜片圆心路径。扫过一排东西 = 从画外到目标的两个关键帧(中间可加停顿点);最后一帧 = 停住 */
  path: LensKey[];
  /** 段内缓动(默认 G6 实测:前段快、末段慢慢停住) */
  ease?: (t: number) => number;
  /** 镜片放大倍数 */
  zoom?: number;
  /** 道具显示宽度 px(900 → 镜片半径约 215) */
  width?: number;
  prop?: LensProp;
  /** 道具调色:去掉一半饱和,黄铜别抢强调色 */
  propFilter?: string;
  /** 绕镜片圆心转的角度(度) */
  rotate?: number;
  /** 投影(光从右上来);停住后贴近纸面:偏移 / 模糊 ×0.65,不透明度 +0.08 */
  shadow?: { dx: number; dy: number; blur: number; alpha: number };
  /** 停住前后多少帧完成「放低」 */
  settle?: number;
  /** arrived 从 0 到 1 用的帧数(场景里「其余褪下去」用) */
  dimFrames?: number;
  /** 镜片移动超过这个速度(px/帧)时镜片里加运动模糊(最多 3px) */
  blurSpeed?: number;
  /** 停住后整屏往镜片慢推 */
  drift?: { to: number; frames: number };
  /** 推近镜片转场:at 起 frames 帧内加速推近 + 全屏模糊,接下一镜硬切 */
  push?: { at: number; frames?: number; amount?: number; blur?: number };
  /** 镜片玻璃:边缘暗圈 + 小弧形反光;false 关掉 */
  glass?: boolean;
};

const lensAt = (f: number, path: LensKey[], ease: (t: number) => number) => {
  if (f <= path[0].f) return { x: path[0].x, y: path[0].y };
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    if (f <= b.f) {
      const t = ease(interpolate(f, [a.f, b.f], [0, 1], clamp));
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
  }
  const z = path[path.length - 1];
  return { x: z.x, y: z.y };
};

/** 时长:有推近转场 = 推完那一帧;没有 = 停住后再留 hold 帧 */
export const magnifierLensDuration = (o: { path: LensKey[]; push?: { at: number; frames?: number }; hold?: number }) =>
  o.push ? o.push.at + (o.push.frames ?? 8) : o.path[o.path.length - 1].f + (o.hold ?? 20);

export const MagnifierLens: React.FC<MagnifierLensProps> = ({
  scene,
  path,
  ease = Easing.bezier(0.3, 0.05, 0.25, 1),
  zoom = 1.7,
  width = 900,
  prop = DEFAULT_MAGNIFIER,
  propFilter = "saturate(.55) contrast(1.05)",
  rotate = 0,
  shadow = { dx: -26, dy: 44, blur: 20, alpha: 0.3 },
  settle = 10,
  dimFrames = 8,
  blurSpeed = 6,
  drift,
  push,
  glass = true,
}) => {
  const f = useCurrentFrame();
  const stop = path[path.length - 1].f;
  const { x, y } = lensAt(f, path, ease);
  const prev = lensAt(f - 1, path, ease);
  const v = Math.hypot(x - prev.x, y - prev.y);
  const k = width / prop.imgW;
  const lcx = prop.cx * k;
  const lcy = prop.cy * k;
  const R = prop.r * k;
  const arrived = interpolate(f, [stop + 2, stop + 2 + dimFrames], [0, 1], { ...clamp, easing: Easing.bezier(0.25, 0.1, 0.25, 1) });
  const st = interpolate(f, [stop - 2, stop - 2 + settle], [0, 1], { ...clamp, easing: Easing.bezier(0.25, 0.1, 0.25, 1) });
  const lift = 1 - st * 0.35;
  // 机位:停住后慢推 + 切前推近(都以当前镜片圆心为中心)
  const dz = drift ? interpolate(f, [stop - 2, stop - 2 + drift.frames], [1, drift.to], { ...clamp, easing: Easing.inOut(Easing.sin) }) : 1;
  const pp = push ? interpolate(f, [push.at, push.at + (push.frames ?? 8)], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) }) : 0;
  const pz = 1 + (push?.amount ?? 0.16) * pp;
  const pb = (push?.blur ?? 4) * pp;
  const state = (inLens: boolean): LensSceneState => ({ inLens, arrived, lens: { x, y }, frame: f });
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${(dz * pz).toFixed(4)})`, transformOrigin: `${x}px ${y}px`, filter: pb > 0.3 ? `blur(${pb.toFixed(1)}px)` : undefined }}>
        {scene(state(false))}
        {/* 镜片里:同一层内容以镜片圆心放大 */}
        <div style={{ position: "absolute", left: x - R, top: y - R, width: R * 2, height: R * 2, borderRadius: "50%", overflow: "hidden" }}>
          <div
            style={{
              position: "absolute",
              left: -(x - R),
              top: -(y - R),
              width: 1920,
              height: 1080,
              transform: `scale(${zoom})`,
              transformOrigin: `${x}px ${y}px`,
              filter: v > blurSpeed ? `blur(${Math.min(3, (v - blurSpeed) / 8).toFixed(2)}px)` : undefined,
            }}
          >
            {scene(state(true))}
          </div>
          {glass ? (
            <>
              <div style={{ position: "absolute", inset: 0, borderRadius: "50%", boxShadow: "inset 0 0 26px 6px rgba(40,30,10,.35), inset 0 0 3px 2px rgba(255,255,255,.35)" }} />
              <div style={{ position: "absolute", left: R * 0.22, top: R * 0.16, width: R * 0.9, height: R * 0.5, borderRadius: "50%", borderTop: "5px solid rgba(255,255,255,.32)", transform: "rotate(-24deg)", filter: "blur(1.5px)" }} />
            </>
          ) : null}
        </div>
        {/* 镜框 + 手柄:原图镜片挖空;投影跟着「放低」收紧 */}
        <div
          style={{
            position: "absolute",
            left: x - lcx,
            top: y - lcy,
            width,
            transform: rotate ? `rotate(${rotate}deg)` : undefined,
            transformOrigin: `${lcx}px ${lcy}px`,
            filter: `drop-shadow(${(shadow.dx * lift).toFixed(1)}px ${(shadow.dy * lift).toFixed(1)}px ${(shadow.blur * lift).toFixed(1)}px rgba(0,0,0,${(shadow.alpha + 0.08 * st).toFixed(3)}))`,
          }}
        >
          <Img
            src={staticFile(prop.src)}
            style={{
              width,
              maxWidth: "none",
              display: "block",
              filter: propFilter,
              WebkitMaskImage: `radial-gradient(circle ${R - 1}px at ${lcx}px ${lcy}px, transparent 98%, #000 100%)`,
              maskImage: `radial-gradient(circle ${R - 1}px at ${lcx}px ${lcy}px, transparent 98%, #000 100%)`,
            }}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------
// demo:FX-MagnifierLens —— 网格纸上印了一排六件实物的照片(道具库),放大镜从画外右边扫进来,
// 镜片里依次放大经过的东西,停在第 03 件上,其余五件去色褪下去,最后推近镜片(接下一镜的转场)
// ---------------------------------------------------------------------
const DEMO_ROW: { src: string; h: number; name: string }[] = [
  { src: "hourglass", h: 118, name: "HOURGLASS" },
  { src: "brass-padlock", h: 112, name: "PADLOCK" },
  { src: "cpu-chip", h: 92, name: "CPU" },
  { src: "coins-alt", h: 56, name: "COINS" },
  { src: "tin-robot", h: 122, name: "ROBOT" },
  { src: "desk-phone", h: 96, name: "PHONE" },
];
/** 道具原图宽高比(像素实测) */
const DEMO_RATIO: Record<string, number> = { hourglass: 784 / 1600, "brass-padlock": 611 / 986, "cpu-chip": 1167 / 875, "coins-alt": 1600 / 564, "tin-robot": 716 / 1396, "desk-phone": 1600 / 1351 };
const ROW_Y = 650;
const ROW_X0 = 760;
const ROW_GAP = 64;
const DEMO_PLACED = (() => {
  let x = ROW_X0;
  return DEMO_ROW.map((it) => {
    const w = it.h * DEMO_RATIO[it.src];
    const r = { ...it, w, x, cx: x + w / 2 };
    x += w + ROW_GAP;
    return r;
  });
})();
const TARGET = DEMO_PLACED[2];
const DEMO_PATH: LensKey[] = [
  { f: -10, x: 2160, y: ROW_Y + 40 },
  { f: 48, x: TARGET.cx, y: ROW_Y },
];
const DEMO_PUSH = { at: 92, frames: 8, amount: 0.16, blur: 4 };
export const MAGNIFIER_LENS_DEMO_DURATION = magnifierLensDuration({ path: DEMO_PATH, push: DEMO_PUSH });

const DemoScene: React.FC<LensSceneState> = ({ inLens, arrived }) => (
  <AbsoluteFill>
    <GridPaperBg />
    {inLens ? null : <WindowLight strength={0.55} corners={0.2} />}
    {/* 印刷细线 */}
    <div style={{ position: "absolute", left: ROW_X0 - 20, top: ROW_Y - 96, width: 1120, height: 1.5, background: "rgba(30,30,30,.35)" }} />
    <div style={{ position: "absolute", left: ROW_X0 - 20, top: ROW_Y + 92, width: 1120, height: 1.5, background: "rgba(30,30,30,.35)" }} />
    {DEMO_PLACED.map((it, i) => {
      const fade = inLens || i === 2 ? 0 : arrived;
      return (
        <React.Fragment key={it.src}>
          <Img
            src={staticFile(`library/props/${it.src}.webp`)}
            style={{ position: "absolute", left: it.x, top: ROW_Y - it.h / 2, width: it.w, height: it.h, maxWidth: "none", mixBlendMode: "multiply", opacity: 0.95 - fade * 0.62, filter: `grayscale(${0.35 + 0.65 * fade}) contrast(1.05)` }}
          />
          <div style={{ position: "absolute", left: it.cx - 60, top: ROW_Y + 104, width: 120, textAlign: "center", fontFamily: '"JetBrains Mono"', fontSize: 17, letterSpacing: 1, color: `rgba(40,40,40,${0.55 - fade * 0.3})` }}>
            {String(i + 1).padStart(2, "0")} · {it.name}
          </div>
        </React.Fragment>
      );
    })}
    <div style={{ position: "absolute", left: 120, top: 150, fontFamily: '"Noto Serif SC"', fontWeight: 900, fontSize: 120, lineHeight: 1.1, color: "#1A1A1C", transform: "scaleX(.84)", transformOrigin: "0 0", mixBlendMode: "multiply", whiteSpace: "nowrap" }}>
      找到它
    </div>
    <div style={{ position: "absolute", left: 126, top: 300, fontFamily: '"Noto Serif"', fontStyle: "italic", fontWeight: 600, fontSize: 36, color: "#2A2A2E" }}>scan · stop · push in</div>
  </AbsoluteFill>
);

export const MagnifierLensDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#E7E6E2" }}>
    <MagnifierLens scene={(s) => <DemoScene {...s} />} path={DEMO_PATH} drift={{ to: 1.05, frames: 40 }} push={DEMO_PUSH} />
    <StaticNoise amount={0.02} />
  </AbsoluteFill>
);
