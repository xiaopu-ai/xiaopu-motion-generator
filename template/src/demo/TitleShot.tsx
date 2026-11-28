import React from "react";
import {COL, EnBack, FONT, T} from "../kit/typekit";
import {TitleFX} from "../kit/titlefx";
import {Word} from "../kit/word";
import {G} from "../kit/motion";
import {FineLabel, Folio, Paper, SafeArea, type ShotProps} from "./common";

/** 00:00–00:04：不同字形扮演不同角色；55帧也是整套模板的风格帧。 */
export const TitleShot: React.FC<ShotProps> = ({f}) => {
  const t = f;
  return (
    <Paper>
      <SafeArea>
        <Folio n="01" label="TYPE" />
        <G f={t} t={7} out={100} enter="info">
          <T text="IDEAS" x={95} y={132} size={222} font={FONT.didone} italic weight={600} color="#BEB4A3" shadow="none" o={0.26} ls={0.02} />
        </G>
        <G f={t} t={16} out={99} enter="slam" d={20}>
          <EnBack text="Make ideas visible." x={130} y={394} size={87} color={COL.enRed} o={0.72} />
          <Word text="把想法" x={126} y={198} size={272} sx={1.02} color={COL.ink} shadow="paper" glow={false} />
        </G>
        <G f={t} t={30} out={103} enter="slam" d={18}>
          <T text="变成画面" x={126} y={470} size={234} font={FONT.sans} weight={900} sx={1.04} color={COL.red2} shadow="soft" ls={-0.015} />
        </G>
        <G f={t} t={34} out={103} enter="info">
          <div style={{position: "absolute", left: 126, top: 783, width: 72, height: 4, background: "#AD8B52"}} />
          <T text="一套可编辑的视觉语法" x={224} y={760} size={38} font={FONT.sans} weight={400} color="#62574A" shadow="none" />
        </G>
        <G f={t} t={21} out={104} enter="info" d={24}>
          <div style={{position: "absolute", left: 1280, top: 184, width: 1, height: 632, background: "rgba(52,30,7,.23)"}} />
          <FineLabel x={1358} y={185}>FOUR VOICES</FineLabel>
          <T text="字" x={1350} y={237} size={124} font={FONT.song} color={COL.ink} shadow="none" />
          <FineLabel x={1532} y={290}>宋体 / SERIF</FineLabel>
          <T text="字" x={1350} y={390} size={124} font={FONT.sans} weight={900} color={COL.red2} shadow="none" />
          <FineLabel x={1532} y={443}>黑体 / SANS</FineLabel>
          <TitleFX text="Aa" x={1340} y={530} size={138} font={FONT.didone} weight={900} sx={1} preset="gold" glow={0} depth={3} texOpacity={0.35} edge={0.35} />
          <FineLabel x={1532} y={590}>PLAYFAIR</FineLabel>
          <T text="01" x={1357} y={720} size={75} font={FONT.mono} weight={400} color={COL.ink} shadow="none" />
          <FineLabel x={1532} y={752}>MONO</FineLabel>
        </G>
      </SafeArea>
    </Paper>
  );
};
