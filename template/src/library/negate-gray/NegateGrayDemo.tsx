import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { GridPaperBg, StaticNoise } from "../paper-desk-kit";
import { NegateDim, NegateGray } from ".";

// FX-NegateGray:左半 = 暗底(fade:保持原色只降透明度),右半 = 浅纸底(tint:压成中灰 + 降透明度)。
// 「不是 A,而是 B」:A 在念完时 3 帧内退到后景,B 随后用强调色上来;附带的发丝线降到 0.65、英文小标降到 0.85。
// 素材:无(全部代码绘制;字体来自 paper-desk-kit,public/library/fonts/)
export const NEGATE_GRAY_DEMO_DURATION = 120;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const SERIF: React.CSSProperties = { fontFamily: '"Noto Serif SC"', fontWeight: 900, whiteSpace: "nowrap", lineHeight: 1.1 };
const MONO: React.CSSProperties = { fontFamily: '"JetBrains Mono"', fontWeight: 500, letterSpacing: "0.3em", whiteSpace: "nowrap" };

const In: React.FC<{ at: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, children, style }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [at, at + 9], [0, 1], { ...clamp });
  if (f < at) return null;
  return <div style={{ ...style, opacity: Math.min(1, p * 1.8), transform: `scale(${1 + 0.12 * (1 - p)})`, transformOrigin: "0 60%", filter: p < 0.9 ? `blur(${(1 - p) * 8}px)` : undefined }}>{children}</div>;
};

const Half: React.FC<{
  left: number;
  dark: boolean;
  label: string;
  pre: string;
  negated: string;
  en: string;
  post: string;
  affirmed: string;
  at: number;
}> = ({ left, dark, label, pre, negated, en, post, affirmed, at }) => {
  const ink = dark ? "#F0E8DB" : "#1D1916";
  const red = dark ? "#EC5A47" : "#C23A2B";
  return (
    <div style={{ position: "absolute", left, top: 0, width: 960, height: 1080, overflow: "hidden" }}>
      {dark ? (
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 40% 45%, #3B2F29 0%, #241C18 55%, #14100E 100%)" }} />
      ) : (
        <GridPaperBg />
      )}
      <div style={{ position: "absolute", left: 80, top: 70, ...MONO, fontSize: 22, color: dark ? "rgba(240,232,219,.6)" : "rgba(29,25,22,.55)" }}>{label}</div>
      <In at={4} style={{ position: "absolute", left: 120, top: 250 }}>
        <div style={{ ...SERIF, fontSize: 52, color: ink, opacity: 0.85 }}>{pre}</div>
      </In>
      <NegateGray at={at} mode={dark ? "fade" : "tint"} origin="0% 60%" style={{ position: "absolute", left: 120, top: 320 }}>
        <In at={8}>
          <div style={{ ...SERIF, fontSize: 150, color: ink }}>{negated}</div>
        </In>
      </NegateGray>
      <NegateDim at={at} to={0.65} style={{ position: "absolute", left: 124, top: 505, width: 560, height: 1.5, background: ink, opacity: 0.7 }}>
        <span />
      </NegateDim>
      <NegateDim at={at} to={0.85} style={{ position: "absolute", left: 124, top: 522 }}>
        <In at={14}>
          <div style={{ ...MONO, fontSize: 24, color: ink }}>{en}</div>
        </In>
      </NegateDim>
      <In at={at + 14} style={{ position: "absolute", left: 120, top: 640 }}>
        <div style={{ ...SERIF, fontSize: 52, color: ink, opacity: 0.85 }}>{post}</div>
      </In>
      <In at={at + 18} style={{ position: "absolute", left: 120, top: 710 }}>
        <div style={{ ...SERIF, fontSize: 150, color: red }}>{affirmed}</div>
      </In>
    </div>
  );
};

export const NegateGrayDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#14100E" }}>
    <Half left={0} dark label="FADE · 暗底:原色 + 降透明度" pre="不是" negated="技术差距" en="NOT THE TECH GAP" post="而是" affirmed="国籍标签" at={40} />
    <Half left={960} dark={false} label="TINT · 浅纸底:压成中灰" pre="没有" negated="网上对线" en="FLAME WAR" post="而是" affirmed="买张机票" at={66} />
    <StaticNoise amount={0.012} />
  </AbsoluteFill>
);
