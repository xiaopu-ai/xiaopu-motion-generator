// layer-stack demo(FX-LayerStack / FX-LayerStack-Still):暗场里一帧画面拆成五层,逐层立起来 → 整摞展开 → 前景那层描金。
// 每层都是纯代码画的(不用外部素材),按 1920×1080 画;静帧版直接给展开后的样子
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FONT, T } from "../editorial-typekit/typekit";
import { Layer, LayerStack, layerStackAnim, layerStackDuration } from "./LayerStack";

const N = 5;
export const LAYER_STACK_DEMO_DURATION = layerStackDuration(N, { hold: 70 });

const Window: React.FC = () => (
  <div style={{ position: "absolute", left: 260, top: 170, width: 1400, height: 740, borderRadius: 20, background: "linear-gradient(180deg,#24262B,#17181C)", boxShadow: "0 30px 60px rgba(0,0,0,.5), 0 0 0 2px rgba(255,255,255,.1)", overflow: "hidden" }}>
    <div style={{ height: 52, display: "flex", alignItems: "center", gap: 12, padding: "0 22px", background: "#2B2D33" }}>
      {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} style={{ width: 15, height: 15, borderRadius: 8, background: c, opacity: 0.85 }} />)}
    </div>
    <div style={{ position: "absolute", left: 40, top: 92, width: 1320, height: 420, borderRadius: 12, background: "radial-gradient(ellipse 70% 80% at 40% 40%, #5B4A3A, #1E1A17)" }} />
    {[0, 1, 2, 3].map((r) => (
      <div key={r} style={{ position: "absolute", left: 40, top: 548 + r * 44, width: 1320, height: 30, borderRadius: 6, background: "rgba(255,255,255,.05)" }}>
        <div style={{ position: "absolute", left: 120 + r * 160, width: 380 - r * 40, top: 4, bottom: 4, borderRadius: 4, background: ["#C8553D", "#4F86C6", "#8FB26B", "#D9A441"][r], opacity: 0.8 }} />
      </div>
    ))}
  </div>
);

const LAYERS: Layer[] = [
  { name: "后景", solid: true, node: <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 50% 40%, #26221F, #0D0C0B)" }}><T text="LAYERS" x={1880} y={-120} size={500} font={FONT.latin} weight={900} stretch={70} color="rgba(241,233,216,.07)" shadow="none" align="r" /></AbsoluteFill> },
  { name: "中景", node: <Window /> },
  { name: "前景", node: <AbsoluteFill><T text="一帧画面" x={200} y={330} size={300} font={FONT.song} sx={0.86} color="#F4ECDC" shadow="dark" /></AbsoluteFill> },
  { name: "暗角", node: <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 66% at 50% 50%, rgba(0,0,0,0) 46%, rgba(0,0,0,.55) 82%, rgba(0,0,0,.9) 100%)" }} /> },
  { name: "光晕", node: <AbsoluteFill style={{ background: "radial-gradient(ellipse 26% 30% at 30% 52%, rgba(255,170,90,.55), rgba(255,140,60,0) 70%), radial-gradient(ellipse 18% 22% at 78% 40%, rgba(255,200,140,.4), rgba(255,160,80,0) 70%)" }} /> },
];

export const LayerStackDemo: React.FC<{ still?: boolean }> = ({ still }) => {
  const frame = useCurrentFrame();
  const f = still ? LAYER_STACK_DEMO_DURATION : frame;
  const { rise, spread, settled } = layerStackAnim(f, N);
  const gold = settled ? "rgba(233,180,42,.85)" : undefined;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 80% at 50% 55%, #1A1816, #070707)" }}>
      <LayerStack x={1000} y={600} w={900} layers={LAYERS} gap={170} spread={spread} rise={rise} rx={-12} ry={-40} persp={3200} tab={40} far={1.2} line="rgba(232,224,210,.42)" lines={[undefined, undefined, gold, undefined, undefined]} />
      <T text="一帧画面 · 拆开是五层" x={90} y={70} size={64} font={FONT.song} sx={0.9} color="#F4ECDC" shadow="dark" />
    </AbsoluteFill>
  );
};
