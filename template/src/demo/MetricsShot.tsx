import React from "react";
import {G, morph} from "../kit/motion";
import {COL, FONT, T} from "../kit/typekit";
import {TitleFX} from "../kit/titlefx";
import {FineLabel, Folio, Paper, SafeArea, type ShotProps} from "./common";

const GrowthRow: React.FC<{t: number; y: number; label: string; value: number; from: number; duration: number; ink?: boolean}> = ({t, y, label, value, from, duration, ink = false}) => {
  const p = morph(t, from, duration, 0, 1);
  return (
    <>
      <T text={label} x={1047} y={y} size={40} font={FONT.sans} weight={700} color={COL.ink} shadow="none" />
      <T text={`${Math.round(value * p)}%`} x={1770} y={y + 5} size={35} font={FONT.mono} weight={400} align="r" color={ink ? COL.ink : COL.red2} shadow="none" />
      <div style={{position: "absolute", left: 1047, top: y + 79, width: 723, height: 24, background: "rgba(52,30,7,.11)"}} />
      <div style={{position: "absolute", left: 1047, top: y + 79, width: 723 * value / 100 * p, height: 24, background: ink ? COL.ink : COL.red2, transformOrigin: "0 50%"}} />
      <div style={{position: "absolute", left: 1047 + 723 * value / 100 * p, top: y + 70, width: 2, height: 42, background: "#AE8C54", opacity: p}} />
    </>
  );
};

/** 00:16–00:20：计数器与三条生长条共享可复用的帧驱动动画。 */
export const MetricsShot: React.FC<ShotProps> = ({f}) => {
  const t = f - 480;
  const value = Math.round(morph(t, 18, 60, 0, 84));
  return (
    <Paper>
      <SafeArea>
        <Folio n="05" label="MEASURE" />
        <G f={t} t={3} out={108} enter="info">
          <T text="让变化可见" x={123} y={169} size={116} font={FONT.song} sx={1.03} color={COL.ink} shadow="soft" />
          <FineLabel x={1442} y={240}>SAMPLE DATA</FineLabel>
        </G>
        <G f={t} t={8} out={108} enter="pop" origin="522px 585px">
          <div style={{position: "absolute", left: 126, top: 332, width: 788, height: 512, background: "linear-gradient(140deg,#25221E,#151413)", boxShadow: "-10px 24px 35px rgba(52,30,7,.22)", overflow: "hidden"}}>
            <div style={{position: "absolute", width: 620, height: 620, left: 345, top: -330, border: "1px solid rgba(195,163,107,.24)", borderRadius: "50%"}} />
            <div style={{position: "absolute", width: 510, height: 510, left: 400, top: -275, border: "1px solid rgba(195,163,107,.16)", borderRadius: "50%"}} />
          </div>
          <FineLabel x={184} y={373} dark>PROGRESS / EXAMPLE</FineLabel>
          <TitleFX text={String(value).padStart(2, "0")} x={177} y={403} size={323} font={FONT.num} weight={900} sx={1.02} preset="gold" glow={0.18} depth={5} edge={0.45} texOpacity={0.55} shine={morph(t, 45, 40, 0, 1)} />
          <T text="%" x={670} y={556} size={98} font={FONT.didone} weight={900} color="#C6A873" shadow="none" />
          <T text="每一步，都看得见" x={185} y={749} size={37} font={FONT.sans} weight={400} color="#D4C9B6" shadow="none" />
        </G>
        <G f={t} t={9} out={108} enter="info">
          <GrowthRow t={t} y={350} label="起点" value={38} from={12} duration={36} ink />
          <GrowthRow t={t} y={509} label="过程" value={64} from={24} duration={44} />
          <GrowthRow t={t} y={668} label="结果" value={84} from={36} duration={52} />
          <T text="示例数值 · 单位：%" x={1047} y={812} size={27} font={FONT.sans} weight={400} color="#746553" shadow="none" />
        </G>
      </SafeArea>
    </Paper>
  );
};
