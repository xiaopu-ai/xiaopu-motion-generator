// FX-LensPaper:lens-paper-kit 的样张(静帧 + 6 秒动画)——纸底、虚化道具、巨字左右夹、标签、字条、用量表,整体过镜头层
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Chip, LensFx, Paper, Prop, Word } from "./look";
import { MeterAt, Strip } from "./parts";
import { Slam } from "./shot";

export const LENS_PAPER_DEMO_DURATION = 180;
export const LensPaperDemo: React.FC<{ still?: boolean }> = ({ still }) => {
  const f0 = useCurrentFrame();
  const f = still ? 150 : f0;
  const pct = Math.round(Math.min(91, (f / 120) * 91));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <LensFx>
        <Paper tone="#DFD8CC" />
        <Prop n="chat-bubbles-color" x={1500} y={-150} w={560} rot={14} blur={9} />
        <Slam at={still ? -99 : 20} c={[340, 500]} dx={-420} s0={1.3}><Word text="越聊" x={66} y={150} size={660} sx={0.42} /></Slam>
        <Slam at={still ? -99 : 34} c={[1580, 500]} dx={420} s0={1.3}>
          <Word text="越" x={1300} y={150} size={660} sx={0.42} />
          <Word text="笨" x={1300 + 660 * 0.42} y={150} size={660} sx={0.42} tone="red" />
        </Slam>
        <Slam at={still ? -99 : 8} c={[230, 120]} dx={-200} dy={-120} s0={1.5} dur={18}><Chip x={96} y={66} a="你的 " b="AI" size={96} rot={-3} /></Slam>
        <Slam at={still ? -99 : 60} c={[960, 820]} dy={300} s0={1.45}><Strip x={640} y={740} parts={["它回了", { t: "九行", red: true }]} fs={130} /></Slam>
        <Prop n="receipt-printed" x={-150} y={700} w={470} rot={-22} blur={8} />
      </LensFx>
      <MeterAt pct={pct} x={710} y={380} S={1.7} hot={pct >= 91} />
    </AbsoluteFill>
  );
};
