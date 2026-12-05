import React from "react";
import { AbsoluteFill } from "remotion";
import { GridPaperBg, StaticNoise } from "../paper-desk-kit";
import { NegateGray } from "../negate-gray";
import { HalftoneDotWord } from ".";

// FX-HalftoneWord:上半 = 网格纸上的印刷网点(深墨 / 红墨,正片叠底,逐列显影 → 随机散点 / 逐列褪掉);
// 下半 = 暗底:发光点阵(glow)和白墨网点(ink + normal 混合),白墨那个在 @75 用 negate-gray 置灰。
// 素材:无(全部代码绘制;字体来自 paper-desk-kit,public/library/fonts/)
export const HALFTONE_WORD_DEMO_DURATION = 150;

const MONO: React.CSSProperties = { fontFamily: '"JetBrains Mono"', fontWeight: 500, letterSpacing: "0.3em", whiteSpace: "nowrap", fontSize: 22 };

export const HalftoneWordDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#14100E" }}>
    {/* 上半:纸 */}
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 540, overflow: "hidden" }}>
      <GridPaperBg />
      <div style={{ position: "absolute", left: 80, top: 50, ...MONO, color: "rgba(29,25,22,.55)" }}>SKIN = INK · BLEND = MULTIPLY</div>
      <div style={{ position: "absolute", left: 140, top: 150 }}>
        <HalftoneDotWord text="2026" em={28} pitch={9} family="Inter" weight={900} inAt={4} inDur={10} outAt={108} outDur={14} outMode="scatter" />
      </div>
      <div style={{ position: "absolute", left: 980, top: 150 }}>
        <HalftoneDotWord text="网点印刷" em={26} pitch={8} color="#C23A2B" inAt={14} inDur={12} outAt={116} outDur={10} />
      </div>
    </div>
    {/* 下半:暗底 */}
    <div style={{ position: "absolute", left: 0, top: 540, width: 1920, height: 540, overflow: "hidden", background: "radial-gradient(ellipse 70% 80% at 50% 50%, #3B2F29 0%, #1E1714 70%, #14100E 100%)" }}>
      <div style={{ position: "absolute", left: 80, top: 50, ...MONO, color: "rgba(240,232,219,.6)" }}>SKIN = GLOW</div>
      <div style={{ position: "absolute", left: 140, top: 150 }}>
        <HalftoneDotWord text="SIGNAL" skin="glow" em={32} pitch={7} family="Bebas Neue" weight={400} spacing={0.06} inAt={20} inDur={10} outAt={118} outDur={10} />
      </div>
      <div style={{ position: "absolute", left: 1060, top: 50, ...MONO, color: "rgba(240,232,219,.6)" }}>SKIN = INK · BLEND = NORMAL · NEGATE @75</div>
      <NegateGray at={75} mode="fade" opacity={0.55} style={{ position: "absolute", left: 1100, top: 140 }}>
        <HalftoneDotWord text="1:1" em={32} pitch={8} family="Inter" weight={900} color="#F0E8DB" blend="normal" inAt={30} inDur={8} outAt={120} outDur={8} />
      </NegateGray>
    </div>
    <StaticNoise amount={0.012} />
  </AbsoluteFill>
);
