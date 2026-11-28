import React from "react";
import {COL, EnBack, FONT, T} from "../kit/typekit";
import {WORN} from "../kit/titlefx";
import {Word} from "../kit/word";
import {G, morph} from "../kit/motion";
import {FineLabel, Folio, Paper, SafeArea, type ShotProps} from "./common";

/** 00:20–00:24：暗红章节页扫入，随后整页退场，露出下一页。 */
export const ChapterShot: React.FC<ShotProps> = ({f}) => {
  const t = f - 600;
  const curtainX = morph(t, 0, 16, -1920, 0) + morph(t, 80, 20, 0, 1920);
  return (
    <Paper>
      <SafeArea>
        <Folio n="06" label="CHAPTER" />
        <T text="现在，动起来" x={126} y={345} size={224} font={FONT.sans} weight={900} sx={0.98} color={COL.ink} shadow="soft" ls={-0.025} />
        <EnBack text="Your next idea." x={137} y={630} size={112} color={COL.enRed} />
        <FineLabel x={137} y={817}>BEGIN / MAKE IT YOURS</FineLabel>
        <div style={{position: "absolute", left: 0, top: 0, width: 1920, height: 1080, background: COL.red1, transform: `translateX(${curtainX}px)`, boxShadow: "-30px 0 70px rgba(0,0,0,.22)", overflow: "hidden"}}>
          <div style={{position: "absolute", inset: 0, background: "radial-gradient(ellipse at 70% 15%,rgba(221,181,108,.09),transparent 65%)"}} />
          <div style={{position: "absolute", inset: 0, backgroundImage: WORN, backgroundSize: "520px 520px", opacity: 0.13, mixBlendMode: "screen"}} />
          <T text="02" x={1160} y={99} size={601} font={FONT.num} weight={900} color="#190D09" shadow="none" o={0.35} />
          <G f={t} t={12} out={77} enter="info">
            <FineLabel x={137} y={125} color="#C5AA7C">THE NEXT CHAPTER</FineLabel>
            <div style={{position: "absolute", left: 137, right: 137, top: 185, height: 1, background: "rgba(241,233,216,.3)"}} />
          </G>
          <G f={t} t={22} out={76} enter="wipe" d={24}>
            <Word text="从一帧" x={126} y={252} size={217} sx={1.04} color={COL.cream} shadow="dark" glow={false} />
            <T text="开始创作" x={130} y={506} size={205} font={FONT.sans} weight={900} color={COL.cream} shadow="soft" sx={1.04} />
          </G>
          <G f={t} t={32} out={77} enter="info">
            <EnBack text="A new chapter begins." x={139} y={748} size={82} color="#C9AD7A" />
          </G>
        </div>
      </SafeArea>
    </Paper>
  );
};
