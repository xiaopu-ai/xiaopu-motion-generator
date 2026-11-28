import React from "react";
import {COL, EnBack, FONT, T} from "../kit/typekit";
import {Word} from "../kit/word";
import {G, morph} from "../kit/motion";
import {exitOut, wipeIn} from "../kit/faceType";
import {FineLabel, Folio, Paper, SafeArea, type ShotProps} from "./common";

/** 00:04–00:08：字沿软墨边显影，扫线与文字使用同一段帧时间。 */
export const InkShot: React.FC<ShotProps> = ({f}) => {
  const t = f - 120;
  const sweep = morph(t, 15, 45, 0, 1);
  return (
    <Paper>
      <SafeArea>
        <Folio n="02" label="REVEAL" />
        <G f={t} t={2} out={108} enter="info">
          <FineLabel x={132} y={182}>A THOUGHT, REVEALED</FineLabel>
        </G>
        <div style={t >= 104 ? exitOut(t, 104, 10) : wipeIn(t, 12, 44)}>
          <Word text="顺着声音" x={116} y={246} size={314} sx={1.13} color={COL.ink} shadow="paper" glow={false} />
          <EnBack text="Let the words unfold." x={136} y={577} size={105} color={COL.enRed} weight={600} />
        </div>
        <svg width={1920} height={920} style={{position: "absolute", left: 0, top: 0, overflow: "visible"}}>
          <path d="M134 710 C424 700 714 722 1030 708 S1520 700 1768 710" fill="none" stroke={COL.red2} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - sweep} opacity={t >= 104 ? Math.max(0, 1 - (t - 104) / 12) : 0.82} />
          <path d="M142 720 C580 713 1000 722 1492 716" fill="none" stroke="#9E8051" strokeWidth={1} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - sweep} opacity={0.65} />
        </svg>
        <G f={t} t={41} out={103} enter="info">
          <T text="让文字逐渐清晰" x={132} y={763} size={55} font={FONT.sans} weight={700} color={COL.ink} shadow="none" />
          <FineLabel x={1444} y={792}>INK / 0 → 1</FineLabel>
        </G>
      </SafeArea>
    </Paper>
  );
};
