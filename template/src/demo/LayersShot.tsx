import React from "react";
import {AbsoluteFill} from "remotion";
import {AStage} from "../kit/akit";
import {IsoStack, type Layer} from "../kit/layers";
import {G, morph} from "../kit/motion";
import {COL, EnBack, FONT, T} from "../kit/typekit";
import {Word} from "../kit/word";
import {FineLabel, Folio, SafeArea, type ShotProps} from "./common";

const DemoLayers: Layer[] = [
  {
    name: "01  背景",
    solid: true,
    node: (
      <AbsoluteFill style={{background: "linear-gradient(135deg,#EEE8DD,#CFC6B6)"}}>
        <AbsoluteFill style={{backgroundImage: "linear-gradient(rgba(52,30,7,.1) 1px,transparent 1px),linear-gradient(90deg,rgba(52,30,7,.1) 1px,transparent 1px)", backgroundSize: "120px 120px"}} />
        <T text="COMPOSITION / 004" x={110} y={105} size={45} font={FONT.mono} weight={400} color="#665849" shadow="none" />
      </AbsoluteFill>
    ),
  },
  {
    name: "02  图形",
    node: (
      <svg width={1920} height={1080}>
        <circle cx={980} cy={540} r={347} fill={COL.red1} opacity={0.92} />
        <circle cx={980} cy={540} r={386} fill="none" stroke="#BC985C" strokeWidth={8} />
        <path d="M420 902 L1550 184" stroke="#BC985C" strokeWidth={12} />
        <circle cx={1550} cy={184} r={17} fill="#BC985C" />
      </svg>
    ),
  },
  {
    name: "03  主字",
    node: (
      <>
        <T text="层次" x={535} y={304} size={392} font={FONT.song} sx={1.08} color={COL.cream} shadow="dark" />
        <EnBack text="Depth, by design." x={570} y={741} size={100} color="#D6BC8D" />
      </>
    ),
  },
  {
    name: "04  注释",
    node: (
      <>
        <svg width={1920} height={1080}>
          <path d="M1256 756 H1600 V653" fill="none" stroke="#AD8B52" strokeWidth={7} />
          <circle cx={1256} cy={756} r={13} fill="#D6BC8D" />
        </svg>
        <T text="04" x={1518} y={788} size={105} font={FONT.mono} weight={400} color="#D6BC8D" shadow="dark" />
      </>
    ),
  },
];

/** 00:08–00:12：一幅代码绘图拆成四层，沿纵深连续展开。 */
export const LayersShot: React.FC<ShotProps> = ({f}) => {
  const t = f - 240;
  const spread = morph(t, 14, 48, 0, 1);
  return (
    <AStage id="demo-layers" back={false} head={42} headX={63} floorY={790}>
      <SafeArea>
        <Folio n="03" label="DEPTH" dark />
        <G f={t} t={4} out={108} enter="info">
          <Word text="层次" x={120} y={238} size={202} sx={1.02} color={COL.cream} shadow="dark" glow={false} />
          <EnBack text="Make room." x={128} y={486} size={78} color="#C3A36B" />
          <T text="四层，一幅画" x={128} y={629} size={45} font={FONT.sans} weight={400} color="#CEC5B5" shadow="none" />
          <FineLabel x={128} y={750} dark>ONE IMAGE / FOUR PLANES</FineLabel>
        </G>
        <G f={t} t={3} out={108} enter="info" d={22}>
          <IsoStack
            x={1200}
            y={530}
            w={764}
            layers={DemoLayers}
            gap={212}
            spread={spread}
            rx={morph(t, 14, 48, -3, -12)}
            ry={morph(t, 14, 48, -8, -40)}
            persp={3400}
            radius={14}
            tab={28}
            line="rgba(237,225,204,.45)"
            axis="rgba(195,163,107,.55)"
            far={0.5}
          />
        </G>
      </SafeArea>
    </AStage>
  );
};
