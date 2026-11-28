import type React from "react";
import { TitleShot, InkShot, LayersShot, DiveShot, MetricsShot, ChapterShot } from "./demo";

export type Shot = {
  id: string;
  from: number;
  to: number;
  El: React.ComponentType<{ f: number }>;
};

// El 收到整片绝对帧 f；各镜头内部减自己的 from，避免时序被 Sequence 再偏移一次。
export const SHOTS: Shot[] = [
  { id: "title", from: 0, to: 120, El: TitleShot },
  { id: "ink", from: 120, to: 240, El: InkShot },
  { id: "layers", from: 240, to: 360, El: LayersShot },
  { id: "dive", from: 360, to: 480, El: DiveShot },
  { id: "metrics", from: 480, to: 600, El: MetricsShot },
  { id: "chapter", from: 600, to: 720, El: ChapterShot },
];
