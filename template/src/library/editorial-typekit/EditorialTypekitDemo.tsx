// editorial-typekit demo(FX-EditorialTypekit / FX-EditorialTypekit-Still):左半亮纸底墨字、右半暗底暖色字 + TitleFX 材质;
// 元素按 In 的几类入场(缓入缓出)依次进来,左下那张纸签演示缓出(out)。静帧版入场全挪到过去
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Dark, Paper } from "../lens-paper-kit";
import { COL, EnBack, FONT, Line, NumU, PaperStrip, Pill, SourceBar, StarNote, T } from "./typekit";
import { TitleFX } from "./titlefx";
import { In } from "./motion";

export const EDITORIAL_TYPEKIT_DEMO_DURATION = 150;

/** still = 静帧版:入场全挪到 200 帧前(和 LensPaperDemo 一样;Still 只有 1 帧,Freeze 冻不到后面的帧),缓出不演 */
const Scene: React.FC<{ still?: boolean }> = ({ still }) => {
  const f = useCurrentFrame();
  const A = (n: number) => (still ? n - 200 : n);
  return (
    <AbsoluteFill>
      {/* 左:亮纸底墨字 */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 960, height: 1080, overflow: "hidden" }}>
        <Paper tone="#E4E2DE" />
        <In at={A(4)} kind="anchor" ax={300} ay={140}><SourceBar x={60} y={60} a="字效图谱" b=" · 亮纸底墨字" en="type atlas · paper" size={40} /></In>
        <In at={A(12)} kind="big" ax={260} ay={420}><T text="瘦高粗宋" x={60} y={180} size={330} sx={0.42} color={COL.ink} /></In>
        <In at={A(26)} kind="text" ax={300} ay={640}><Line x={60} y={600} items={[{ t: "一句里", size: 84, sx: 0.55, color: COL.ink, gap: 16 }, { t: "一个词", size: 150, sx: 0.5, color: COL.red2 }]} /></In>
        <In at={A(34)} kind="text" ax={300} ay={790}><EnBack text="one word, twice as big" x={70} y={760} size={46} color={COL.enInk} /></In>
        <In at={A(46)} kind="page" ax={340} ay={900} out={still ? undefined : 120}><PaperStrip x={70} y={860} items={[{ t: "撕下来的纸条", size: 70, sx: 0.6, color: COL.ink, gap: 14 }, { t: "缓出", size: 80, sx: 0.6, color: COL.red3 }]} /></In>
        <In at={A(58)} kind="text" ax={760} ay={420}><StarNote x={650} y={400} text="星号批注" size={48} /></In>
      </div>
      {/* 右:暗底暖色字 + TitleFX */}
      <div style={{ position: "absolute", left: 960, top: 0, width: 960, height: 1080, overflow: "hidden" }}>
        <Dark tone="#121110" />
        <In at={A(8)} kind="big" ax={480} ay={250}><TitleFX text="Harness" x={70} y={110} size={200} preset="chrome" font={FONT.didone} sx={0.86} depth={12} shine={0.62} /></In>
        <In at={A(22)} kind="num" ax={300} ay={560}><NumU x={70} y={420} n="2.1" u="×" size={260} font={FONT.didone} italic weight={900} color={COL.cream} uScale={0.5} /></In>
        <In at={A(36)} kind="label" ax={700} ay={520}><Pill x={560} y={470} a="标签" b=" 金字" en="label · gold" size={72} /></In>
        <In at={A(48)} kind="label" ax={700} ay={640}><Pill x={560} y={600} a="循环" en="loop" size={60} /></In>
        <In at={A(62)} kind="big" ax={480} ay={860}>
          <TitleFX text="AI" x={60} y={720} size={300} sx={0.55} preset="cream" texSize={150} texOpacity={0.22} fat={6} />
          <TitleFX text="扫" x={360} y={740} size={260} sx={0.47} preset="cream" fill="linear-gradient(180deg, #F3EEE4 0%, #D8D0C0 100%)" tex="scratch" texBlend="multiply" texOpacity={0.2} texSize={200} fat={6} />
          <TitleFX text="盲" x={360 + 260 * 0.47} y={740} size={260} sx={0.47} preset="red" fill="linear-gradient(180deg, #B41416 0%, #C61112 50%, #8E0D10 100%)" texOpacity={0.55} glow={0.35} fat={6} />
        </In>
      </div>
      {/* 帧号(看入场节奏用) */}
      <div style={{ position: "absolute", right: 24, bottom: 18, font: '500 24px "JetBrains Mono", monospace', color: "rgba(255,255,255,.4)" }}>{f}</div>
    </AbsoluteFill>
  );
};

export const EditorialTypekitDemo: React.FC<{ still?: boolean }> = ({ still }) => <Scene still={still} />;
