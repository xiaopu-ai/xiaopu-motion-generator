import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { GridPaperBg, WindowLight } from "../paper-desk-kit";
import { InkPrintTitle } from "../ink-print-title/InkPrintTitle";
import { BlockSweep } from "../block-sweep/BlockSweep";

// =====================================================================
// InkGridChapter · 网格纸油墨章节卡
// 网格纸 + 窗影 → 油墨黑版 + 网点色版错位套印的大号编号砸下 → 色块从章节名后面扫出 → 英文斜体小标 + 发丝线 → 可选一件道具压在右下角。
// 机位:
// 切进来带着前一镜冲进来的势头,从 1.2 倍 16 帧落到 1.0(先快后慢);编号落定那一帧轻震一下,随后极慢推近。
// 前一镜最后 9 帧加速推近 + 一点模糊冲进来(调用方做),两边连成一次「冲进去」;章节名至少停 1.5 s。
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 编号落定(轻震)相对 at 的帧 */
export const INK_CHAPTER_LAND = 9;
/** 章节名色块开始扫的帧(相对 at) */
export const INK_CHAPTER_TITLE = 10;

/** 章节卡机位;在章节卡上另叠东西(贴纸、Logo)时用同一个机位 */
export const inkChapterCamera = (f: number, at: number) => {
  const p = interpolate(f, [at, at + 16], [0, 1], { ...clamp, easing: Easing.out(Easing.exp) });
  const drift = interpolate(f, [at + 16, at + 120], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const s = 1 + 0.2 * (1 - p) + 0.045 * drift;
  const t = f - (at + INK_CHAPTER_LAND);
  const amp = t >= 0 ? 7 * Math.exp(-t / 3.2) : 0;
  const dx = amp * Math.sin(t * 2.3);
  const dy = amp * 0.8 * Math.cos(t * 2.9);
  return { transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${s.toFixed(4)})`, transformOrigin: "960px 540px" };
};

/** 排期用:章节名扫完后再停 hold 帧(默认 45 = 1.5 s) */
export const inkGridChapterDuration = (hold = 45) => INK_CHAPTER_TITLE + 12 + hold;

export const InkGridChapter: React.FC<{
  /** 编号开始砸的帧(可以比切点早几帧,切进来那一帧就有东西) */
  at: number;
  num: string;
  title: string;
  en: string;
  /** 本片唯一强调色(网点色版 + 章节名色块) */
  accent?: string;
  /** 一件道具压在右下角:src = staticFile 路径(道具库 library/props/xxx.webp) */
  prop?: { src: string; x: number; y: number; w: number; rot?: number };
  numPos?: [number, number];
  numSize?: number;
  titlePos?: [number, number];
  titleSize?: number;
  /** 跟着同一个机位的附加层(贴纸、Logo 排) */
  children?: React.ReactNode;
}> = ({ at, num, title, en, accent = "#2D5BDB", prop, numPos = [150, 170], numSize = 760, titlePos = [830, 360], titleSize = 124, children }) => {
  const f = useCurrentFrame();
  const cam = inkChapterCamera(f, at);
  const propP = interpolate(f - at - 6, [0, 14], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const enP = interpolate(f - at - 18, [0, 10], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={cam}>
        <GridPaperBg />
        <WindowLight strength={0.55} corners={0.2} />
 {/* 编号:墨色收干净、套印错位收小 */}
        <InkPrintTitle text={num} at={at} x={numPos[0]} y={numPos[1]} fontSize={numSize} plate={accent} speckle={0.15} offset={[9, 7]} offsetFrom={[44, 30]} rough={2.5} />
        <BlockSweep at={at + INK_CHAPTER_TITLE} text={title} x={titlePos[0]} y={titlePos[1]} fontSize={titleSize} color={accent} />
        <div style={{ position: "absolute", left: titlePos[0] + 32, top: titlePos[1] + 200, fontFamily: '"Noto Serif"', fontStyle: "italic", fontWeight: 600, fontSize: 46, color: "#3A3A40", opacity: enP, whiteSpace: "nowrap", mixBlendMode: "multiply" }}>
          {en}
          <div style={{ marginTop: 18, height: 2, width: 560 * enP, background: "rgba(30,30,34,.35)" }} />
        </div>
        {prop ? (
          <Img
            src={staticFile(prop.src)}
            style={{ position: "absolute", left: prop.x, top: prop.y + (1 - propP) * 60, width: prop.w, maxWidth: "none", opacity: propP, transform: `rotate(${(prop.rot ?? 0) + (1 - propP) * 6}deg)`, filter: "drop-shadow(-22px 34px 26px rgba(0,0,0,.34))" }}
          />
        ) : null}
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const INK_GRID_CHAPTER_DEMO_DURATION = 90;
/** FX-ChapterCard-InkGrid:「04 · 离终点多远」+ 道具库沙漏压在右下角 */
export const InkGridChapterDemo: React.FC = () => <InkGridChapter at={-4} num="04" title="离终点多远" en="How far to go" prop={{ src: "library/props/hourglass.webp", x: 1370, y: 560, w: 360, rot: -8 }} />;
