import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";

// face-sticker · 实拍遮路人脸的表情贴纸
// 原创表情贴纸(代码画,不用网图):暖黄圆脸 + 白描边 + 投影,几种表情轮换
export type Mood = "smile" | "grin" | "wink" | "shy";

export const Sticker: React.FC<{ size: number; mood?: Mood; rotate?: number }> = ({ size, mood = "smile", rotate = 0 }) => {
  const eye = (cx: number) =>
    mood === "wink" && cx > 50 ? (
      <path d={`M${cx - 7} 42 Q${cx} 36 ${cx + 7} 42`} stroke="#3B2414" strokeWidth={4.5} fill="none" strokeLinecap="round" />
    ) : mood === "grin" ? (
      <path d={`M${cx - 7} 44 Q${cx} 34 ${cx + 7} 44`} stroke="#3B2414" strokeWidth={4.5} fill="none" strokeLinecap="round" />
    ) : (
      <ellipse cx={cx} cy={41} rx={4.6} ry={6.4} fill="#3B2414" />
    );
  const mouth =
    mood === "grin" ? (
      <path d="M31 58 Q50 80 69 58 Z" fill="#3B2414" />
    ) : mood === "shy" ? (
      <path d="M42 64 Q50 69 58 64" stroke="#3B2414" strokeWidth={4.5} fill="none" strokeLinecap="round" />
    ) : (
      <path d="M33 59 Q50 75 67 59" stroke="#3B2414" strokeWidth={5} fill="none" strokeLinecap="round" />
    );
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ transform: `rotate(${rotate}deg)`, overflow: "visible", filter: "drop-shadow(0 4px 6px rgba(0,0,0,.35))" }}>
      <defs>
        <radialGradient id={`sk-${mood}`} cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#FFE58A" />
          <stop offset="0.65" stopColor="#FFC93C" />
          <stop offset="1" stopColor="#F2A81D" />
        </radialGradient>
      </defs>
      <circle cx={50} cy={50} r={47} fill="#FFFFFF" />
      <circle cx={50} cy={50} r={42} fill={`url(#sk-${mood})`} />
      {eye(36)}
      {eye(64)}
      <ellipse cx={26} cy={56} rx={7} ry={4.5} fill="#FF8A65" opacity={0.55} />
      <ellipse cx={74} cy={56} rx={7} ry={4.5} fill="#FF8A65" opacity={0.55} />
      {mouth}
      <ellipse cx={36} cy={22} rx={11} ry={5} fill="#FFFFFF" opacity={0.45} transform="rotate(-20 36 22)" />
    </svg>
  );
};

const MOODS: Mood[] = ["smile", "grin", "wink", "shy"];

export type Track = { f0: number; box: [number, number, number][] };

/** 按原片帧号贴表情:tracks 是人脸轨迹(自己检测、跟踪后导出成 ts);srcFrame = 当前画面对应的原片帧号(30fps 代理) */
export const FaceStickers: React.FC<{ tracks: Record<string, Track>; srcFrame: number; scale?: number; exclude?: string[] }> = ({ tracks, srcFrame, scale = 1.75, exclude = [] }) => (
  <>
    {Object.entries(tracks).map(([id, t], i) => {
      const k = Math.round(srcFrame) - t.f0;
      // exclude 支持 "o2" 整条排除,或 "o2@150-228" 只排除原片这一段帧
      if (exclude.some((e) => { const [eid, r] = e.split("@"); if (eid !== id) return false; if (!r) return true; const [a, b] = r.split("-").map(Number); return srcFrame >= a && srcFrame <= b; })) return null;
      if (k < 0 || k >= t.box.length) return null;
      const [cx, cy, s] = t.box[k];
      const size = Math.max(70, s * scale);
      return (
        <div key={id} style={{ position: "absolute", left: cx - size / 2, top: cy - size / 2, width: size, height: size }}>
          <Sticker size={size} mood={MOODS[i % MOODS.length]} rotate={((i * 37) % 21) - 10} />
        </div>
      );
    })}
  </>
);

/** 贴纸遮脸时长(不是入场动画,跟着轨迹走;这里给 demo 用) */
export const faceStickerDuration = (track: Track) => track.box.length;

// demo:街景上两条合成轨迹(一条横移、一条原地放大),四种表情各出一次
const demoTrack = (f0: number, n: number, fn: (k: number) => [number, number, number]): Track => ({ f0, box: Array.from({ length: n }, (_, k) => fn(k)) });
const DEMO_TRACKS: Record<string, Track> = {
  o0: demoTrack(0, 90, (k) => [520 + k * 6, 560, 90]),
  o1: demoTrack(10, 80, (k) => [1380, 470, 70 + k * 0.6]),
  o2: demoTrack(0, 90, (k) => [960, 300, 60]),
  o3: demoTrack(30, 60, (k) => [1650, 720 - k * 2, 110]),
};
export const FACE_STICKER_DEMO_DURATION = 90;
export const FaceStickerDemo: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#111" }}>
      <Img src={staticFile("library/props/_contact-sheet.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", maxWidth: "none" }} />
      <FaceStickers tracks={DEMO_TRACKS} srcFrame={frame} exclude={["o2@40-70"]} />
    </AbsoluteFill>
  );
};
