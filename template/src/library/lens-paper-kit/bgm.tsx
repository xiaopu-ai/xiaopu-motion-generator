// lens-paper-kit · 整片配乐层:一首曲子铺全片,音量按曲线走。
// 曲线和剪辑表由脚本按时间线生成(每 step 帧一个 dB 值,从整片第 0 帧起)。
import React from "react";
import { Audio, Sequence } from "remotion";
import { db } from "../sound-kit";

export type BgmCurve = { from: number; step: number; db: number[] };
/** 整片第 g 帧的配乐增益(dB):曲线每 step 帧一个值,中间线性插 */
export const bgmDb = (curve: BgmCurve, g: number) => {
  const x = Math.max(0, Math.min(curve.db.length - 1, g / curve.step));
  const i = Math.floor(x);
  const a = curve.db[i];
  const b = curve.db[Math.min(curve.db.length - 1, i + 1)];
  return a + (b - a) * (x - i);
};
export const BgmLayer: React.FC<{ src: string; curve: BgmCurve }> = ({ src, curve }) => (
  <Sequence from={curve.from} layout="none">
    <Audio src={src} volume={(f) => db(bgmDb(curve, f + curve.from))} />
  </Sequence>
);
