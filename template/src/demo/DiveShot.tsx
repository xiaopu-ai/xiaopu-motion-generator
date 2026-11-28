import React from "react";
import {AStage, Cursor, diveCam, ScreenWin} from "../kit/akit";
import {G, morph} from "../kit/motion";
import {COL, EnBack, FONT, T} from "../kit/typekit";
import {FineLabel, Folio, Paper, SafeArea, type ShotProps} from "./common";

const DetailPage: React.FC = () => (
  <Paper>
    <FineLabel x={138} y={105}>IDEA / 004</FineLabel>
    <div style={{position: "absolute", left: 140, top: 174, width: 1640, height: 2, background: "rgba(52,30,7,.22)"}} />
    <T text="看见细节" x={136} y={264} size={218} font={FONT.sans} weight={900} sx={0.98} color={COL.ink} shadow="soft" />
    <EnBack text="A closer look." x={143} y={539} size={110} color={COL.enRed} weight={600} />
    <svg width={1920} height={1080} style={{position: "absolute", left: 0, top: 0}}>
      <circle cx={1450} cy={493} r={244} fill={COL.red1} />
      <circle cx={1450} cy={493} r={288} fill="none" stroke="#AE8C54" strokeWidth={4} />
      <ellipse cx={1450} cy={493} rx={338} ry={90} fill="none" stroke="#AE8C54" strokeWidth={8} transform="rotate(-34 1450 493)" />
      <circle cx={1715} cy={316} r={16} fill="#AE8C54" />
      <path d="M1392 493 H1508 M1450 435 V551" stroke={COL.cream} strokeWidth={5} />
    </svg>
    <FineLabel x={143} y={813}>FOCUS / FORM / DETAIL</FineLabel>
    <T text="由远及近，保持清晰" x={143} y={705} size={44} font={FONT.sans} weight={400} color="#746553" shadow="none" />
  </Paper>
);

/** 00:12–00:16：同一幅代码画面先在窗口内，再由镜头连续钻入。 */
export const DiveShot: React.FC<ShotProps> = ({f}) => {
  const t = f - 360;
  const win = {x: 434, y: 220, w: 1052};
  const bar = Math.max(18, win.w * 0.026);
  const dive = morph(t, 35, 60, 0, 1);
  const furniture = 1 - morph(t, 42, 22, 0, 1);
  return (
    <AStage id="demo-dive" back={false} glowY={51} head={45} headX={50}>
      <SafeArea>
        <div style={{position: "absolute", inset: 0, ...diveCam({x: win.x, y: win.y + bar, w: win.w}, dive, -1.2)}}>
          <ScreenWin x={win.x} y={win.y} w={win.w} title="Composition / Detail">
            <DetailPage />
          </ScreenWin>
          <div style={{position: "absolute", inset: 0, opacity: furniture}}>
            <Cursor x={1190} y={590} s={2} ring="#C3A36B" />
          </div>
        </div>
        <div style={{position: "absolute", inset: 0, opacity: furniture}}>
          <Folio n="04" label="CAMERA" dark />
          <G f={t} t={2} enter="info">
            <T text="再靠近一点" x={132} y={157} size={49} font={FONT.song} color={COL.cream} shadow="none" />
            <FineLabel x={133} y={854} dark>WINDOW → WORLD</FineLabel>
          </G>
        </div>
      </SafeArea>
    </AStage>
  );
};
