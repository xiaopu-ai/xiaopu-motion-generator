import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { TYPE } from "./typography";

// 字幕层:照参考片 06/07 实测。
// 白字 #FEFCFB、思源黑体 Regular 70px 压到 71%、右下投影 (3,4) σ1.75 α.70、无描边无底框;字面墨迹 y≈943–1010。
// 🔴 字幕禁折行(nowrap);画面上已经有同义大字时用 hide 隐藏。
// 纯画面口播用 desktop-ui-kit 的 BoxedSubtitles,不用这个。

/** 一条字幕;浅纸底上投影加深到 .85(tone="light") */
export const SubtitleLine: React.FC<{ text: string; tone?: "dark" | "light" }> = ({ text, tone = "dark" }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: 0, width: 1920, top: 938, textAlign: "center", lineHeight: 1, whiteSpace: "nowrap" }}>
      <span style={{ ...TYPE.subtitle, transformOrigin: "50% 50%", textShadow: tone === "light" ? "3px 4px 3.5px rgba(0,0,0,.85)" : TYPE.subtitle.textShadow }}>{text}</span>
    </div>
  </AbsoluteFill>
);

/** 整片字幕轨:cues 用整片帧号(scripts/timeline.py 生成的 data.ts 里的 CUES);hide / light = 整片帧区间 [起, 止) */
export const SubtitleTrack: React.FC<{ cues: { from: number; to: number; text: string }[]; hide?: [number, number][]; light?: [number, number][] }> = ({ cues, hide = [], light = [] }) => {
  const f = useCurrentFrame();
  if (hide.some(([a, b]) => f >= a && f < b)) return null;
  const c = cues.find((x) => f >= x.from && f < x.to);
  if (!c) return null;
  return <SubtitleLine text={c.text} tone={light.some(([a, b]) => f >= a && f < b) ? "light" : "dark"} />;
};
