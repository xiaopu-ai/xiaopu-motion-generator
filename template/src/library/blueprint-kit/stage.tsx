import React from "react";
import { AbsoluteFill, Easing, Freeze, interpolate, useCurrentFrame } from "remotion";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { InkDefs, PaperLight, ScreenFinish, fiberUrl, gridBackground } from "./ink";
import { clamp, inOutCubic, useBP } from "./theme";

// =====================================================================
// blueprint-kit · 整片骨架(原 Main.tsx + G.tsx 的拉远拼图)
// 一张很大的网格纸分成若干「区域」(一个区域 = 一屏 1920×1080,用 [列, 行] 编号)。
// 换章 = 镜头在纸上平移到下一块区域(默认 18 帧,带运动模糊),网格跟着走,所以始终是同一张纸。
// 每章分两层画:paper(印在纸上的,在窗光下面)、float(浮起来的真实界面窗口,在窗光上面)。
// 收尾可以把各章最后一帧拼成整张图、镜头拉远(BlueprintMosaic)。
// =====================================================================

export type Layer = "paper" | "float";
/** 一章:from–to 全片帧;region = 它在大纸上的区域 [列, 行](可以是负数);C 按 layer 分两次画,坐标是区域内的 1920×1080 */
export type BlueprintChapter = { id: string; from: number; to?: number; region: [number, number]; C: React.FC<{ layer: Layer }> };
export type PanOpts = { pan?: number; panPre?: number; ease?: (t: number) => number };

/** 换章平移的帧数 / 平移比章节起点提前几帧(前一章最后一个动作带着镜头冲进下一章) */
export const BLUEPRINT_PAN = 18;
export const BLUEPRINT_PAN_PRE = 8;
const PAN_EASE = Easing.bezier(0.6, 0, 0.3, 1);
const W = 1920;
const H = 1080;

/** 某一帧镜头在纸上的位置(单位 = 一屏):第 i 章从 from − panPre 起 pan 帧移过去 */
export const chapterCamera = (chapters: BlueprintChapter[], f: number, o: PanOpts = {}): [number, number] => {
  const pan = o.pan ?? BLUEPRINT_PAN;
  const pre = o.panPre ?? BLUEPRINT_PAN_PRE;
  let cam = chapters[0].region;
  for (let i = 1; i < chapters.length; i++) {
    const b = chapters[i].from;
    const t = interpolate(f, [b - pre, b - pre + pan], [0, 1], { ...clamp, easing: o.ease ?? PAN_EASE });
    if (t <= 0) break;
    const r = chapters[i].region;
    cam = [cam[0] + (r[0] - cam[0]) * t, cam[1] + (r[1] - cam[1]) * t];
  }
  return cam;
};
/** 这一帧是不是正在换章平移(平移时套运动模糊) */
export const isPanning = (chapters: BlueprintChapter[], f: number, o: PanOpts = {}) => {
  const pan = o.pan ?? BLUEPRINT_PAN;
  const pre = o.panPre ?? BLUEPRINT_PAN_PRE;
  return chapters.slice(1).some((c) => f >= c.from - pre && f < c.from - pre + pan);
};
/** 第 i 章最后一个完整的帧(换章平移开始前一帧;拉远拼图时冻在这一帧) */
export const chapterLastFrame = (chapters: BlueprintChapter[], i: number, end?: number, o: PanOpts = {}) => {
  const next = chapters[i + 1];
  if (next) return next.from - (o.panPre ?? BLUEPRINT_PAN_PRE) - 1;
  return (end ?? chapters[i].to ?? chapters[i].from + 1) - 1;
};
/** 排期用:整片帧数 = 收尾结束(没有收尾 = 最后一章的 to) */
export const blueprintStageDuration = (chapters: BlueprintChapter[], outro?: { from: number; frames: number }) => (outro ? outro.from + outro.frames : (chapters[chapters.length - 1].to ?? chapters[chapters.length - 1].from));

/** 跟着镜头动的网格纸(屏幕大小,网格和纸纹的相位随镜头偏移) */
export const MovingPaper: React.FC<{ cam: [number, number]; cell?: number }> = ({ cam, cell = 64 }) => {
  const c = useBP();
  const ox = -cam[0] * W;
  const oy = -cam[1] * H;
  return (
    <AbsoluteFill style={{ background: c.paper }}>
      <AbsoluteFill style={{ background: gridBackground(cell, ox, oy) }} />
      <AbsoluteFill style={{ backgroundImage: `url(${fiberUrl()})`, backgroundSize: "1920px 1080px", backgroundPosition: `${ox}px ${oy}px`, mixBlendMode: "multiply", opacity: 0.9 }} />
    </AbsoluteFill>
  );
};

/** 各章按镜头位置平移摆好(只画当前章和平移中相邻的那章) */
const ChapterLayers: React.FC<{ chapters: BlueprintChapter[]; layer: Layer; end?: number; o: PanOpts }> = ({ chapters, layer, end, o }) => {
  const f = useCurrentFrame();
  const pan = o.pan ?? BLUEPRINT_PAN;
  const pre = o.panPre ?? BLUEPRINT_PAN_PRE;
  const cam = chapterCamera(chapters, f, o);
  return (
    <>
      {chapters.map((ch, i) => {
        const next = chapters[i + 1];
        const start = i === 0 ? -1e9 : ch.from - pre - 2;
        const stop = next ? next.from - pre + pan + 2 : (end ?? ch.to ?? 1e9) + 2;
        if (f < start || f >= stop) return null;
        const dx = (ch.region[0] - cam[0]) * W;
        const dy = (ch.region[1] - cam[1]) * H;
        return (
          <AbsoluteFill key={ch.id} style={{ transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` }}>
            <ch.C layer={layer} />
          </AbsoluteFill>
        );
      })}
    </>
  );
};

export type BlueprintOutro = { from: number; C: React.FC<{ layer: Layer }>; /** 收尾期间底下那张纸的镜头位置(收尾自己画纸时随便给) */ cam?: [number, number] };

const World: React.FC<{ chapters: BlueprintChapter[]; layer: Layer; outro?: BlueprintOutro; o: PanOpts; blur: { samples: number; shutterAngle: number } | false }> = ({ chapters, layer, outro, o, blur }) => {
  const f = useCurrentFrame();
  if (outro && f >= outro.from) return <outro.C layer={layer} />;
  const inner = <ChapterLayers chapters={chapters} layer={layer} end={outro?.from} o={o} />;
  return blur && isPanning(chapters, f, o) ? (
    <CameraMotionBlur samples={blur.samples} shutterAngle={blur.shutterAngle}>
      <AbsoluteFill>{inner}</AbsoluteFill>
    </CameraMotionBlur>
  ) : (
    inner
  );
};

/**
 * 整片舞台:纸(跟镜头走)→ 各章 paper 层 → 窗光 → 各章 float 层 → 暗角颗粒 → children(字幕、声音)。
 * InkDefs 已经放好。chapters 的 from 是全片帧;章组件里用全片帧排时间(useCurrentFrame 不重置)。
 */
export const BlueprintStage: React.FC<{
  chapters: BlueprintChapter[];
  outro?: BlueprintOutro;
  pan?: number;
  panPre?: number;
  /** 平移时的运动模糊(false = 不加) */
  motionBlur?: { samples: number; shutterAngle: number } | false;
  cell?: number;
  /** 窗光(默认 PaperLight .45 / .2;null = 不要) */
  light?: React.ReactNode;
  /** 暗角 + 颗粒(默认开) */
  finish?: boolean;
  children?: React.ReactNode;
}> = ({ chapters, outro, pan, panPre, motionBlur = { samples: 6, shutterAngle: 200 }, cell = 64, light, finish = true, children }) => {
  const f = useCurrentFrame();
  const c = useBP();
  const o: PanOpts = { pan, panPre };
  const cam = outro && f >= outro.from ? (outro.cam ?? chapters[chapters.length - 1].region) : chapterCamera(chapters, f, o);
  return (
    <AbsoluteFill style={{ background: c.paper, overflow: "hidden" }}>
      <InkDefs />
      <MovingPaper cam={cam} cell={cell} />
      <World chapters={chapters} layer="paper" outro={outro} o={o} blur={motionBlur} />
      {light === undefined ? <PaperLight /> : light}
      <World chapters={chapters} layer="float" outro={outro} o={o} blur={motionBlur} />
      {finish ? <ScreenFinish /> : null}
      {children}
    </AbsoluteFill>
  );
};

/** 单镜 / 风格帧用的一屏图纸(镜头不动):纸 → children(印在纸上)→ 窗光 → above(浮起来的)→ 暗角颗粒 */
export const BlueprintFrame: React.FC<{ children?: React.ReactNode; above?: React.ReactNode; cell?: number; finish?: boolean }> = ({ children, above, cell = 64, finish = true }) => {
  const c = useBP();
  return (
    <AbsoluteFill style={{ background: c.paper, overflow: "hidden" }}>
      <InkDefs />
      <MovingPaper cam={[0, 0]} cell={cell} />
      {children}
      <PaperLight />
      {above}
      {finish ? <ScreenFinish /> : null}
    </AbsoluteFill>
  );
};

// ─── 收尾:各章最后一帧拼成整张图,镜头拉远 ────────────────────────────────────────
export type MosaicTile = { C: React.FC<{ layer: Layer }>; region: [number, number]; frame: number };
/** 每章冻在它最后一个完整的帧(end = 收尾开始的帧) */
export const mosaicTiles = (chapters: BlueprintChapter[], end?: number, o: PanOpts = {}): MosaicTile[] => chapters.map((ch, i) => ({ C: ch.C, region: ch.region, frame: chapterLastFrame(chapters, i, end, o) }));

/**
 * 拉远镜头:from 起 dur 帧从 fromRegion 拉到 center、缩到 zoom(对数插值);
 * backAt 起 backDur 帧再推回 1 倍(收成速查图时),back = 推回的进度(拼图层按 1 − back 淡掉)
 */
export const mosaicCamera = (f: number, o: { from: number; dur?: number; fromRegion: [number, number]; center: [number, number]; zoom?: number; backAt?: number; backDur?: number }) => {
  const out = interpolate(f, [o.from, o.from + (o.dur ?? 32)], [0, 1], { ...clamp, easing: inOutCubic });
  const back = o.backAt == null ? 0 : interpolate(f, [o.backAt, o.backAt + (o.backDur ?? 28)], [0, 1], { ...clamp, easing: inOutCubic });
  const zoom = o.zoom ?? 1 / 3;
  const cx = o.fromRegion[0] + (o.center[0] - o.fromRegion[0]) * out;
  const cy = o.fromRegion[1] + (o.center[1] - o.fromRegion[1]) * out;
  const z = Math.exp(Math.log(zoom) * out) * Math.exp(-Math.log(zoom) * back);
  return { cx, cy, z, back };
};

/** 拼图层:paper 层会自己铺一张纸(网格和纸纹对齐世界原点,和 MovingPaper 同相位,拉远 / 推回时不跳) */
export const BlueprintMosaic: React.FC<{ tiles: MosaicTile[]; layer: Layer; cam: { cx: number; cy: number; z: number; back?: number }; cell?: number }> = ({ tiles, layer, cam, cell = 64 }) => {
  const c = useBP();
  const tilesOn = 1 - (cam.back ?? 0);
  const xs = tiles.map((t) => t.region[0]);
  const ys = tiles.map((t) => t.region[1]);
  const L = (Math.min(...xs) - 2) * W;
  const T = (Math.min(...ys) - 2) * H;
  const PW = (Math.max(...xs) - Math.min(...xs) + 5) * W;
  const PH = (Math.max(...ys) - Math.min(...ys) + 5) * H;
  const tf = `translate(960px, 540px) scale(${cam.z.toFixed(4)}) translate(${(-(cam.cx * W + W / 2)).toFixed(1)}px, ${(-(cam.cy * H + H / 2)).toFixed(1)}px)`;
  return (
    <AbsoluteFill style={{ transform: tf, transformOrigin: "0 0" }}>
      {layer === "paper" ? (
        <div style={{ position: "absolute", left: L, top: T, width: PW, height: PH, background: c.paper }}>
          <div style={{ position: "absolute", inset: 0, background: gridBackground(cell, -L, -T) }} />
          <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${fiberUrl()})`, backgroundSize: "1920px 1080px", backgroundPosition: `${-L}px ${-T}px`, mixBlendMode: "multiply", opacity: 0.9 }} />
        </div>
      ) : null}
      {tilesOn > 0.01
        ? tiles.map((t, i) => (
            <div key={i} style={{ position: "absolute", left: t.region[0] * W, top: t.region[1] * H, width: W, height: H, opacity: tilesOn }}>
              <Freeze frame={t.frame}>
                <t.C layer={layer} />
              </Freeze>
            </div>
          ))
        : null}
    </AbsoluteFill>
  );
};
