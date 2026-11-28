import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { CUES, SEGMENTS } from "./data";
import { SubsA } from "./kit/akit";
import { SHOTS } from "./shots";

export type SfxEvent = {
  id: string;
  from: number;
  frames: number;
  src: string;
  volume?: number;
};

export type MainProps = {
  voice?: boolean;
  music?: boolean;
  sfx?: boolean;
  subs?: boolean;
  /** public 内的相对路径；开启 voice 后默认 public/voice/<段id>.mp3。 */
  voiceDir?: string;
  voiceVolume?: number;
  musicSrc?: string;
  musicVolume?: number;
  sfxEvents?: SfxEvent[];
};

export const DEFAULT_PROPS = {
  voice: false,
  music: false,
  sfx: false,
  subs: true,
  voiceDir: "voice",
  voiceVolume: 1,
  musicVolume: 0.16,
  sfxEvents: [],
} satisfies MainProps;

// 媒体源一律指向复制后工程的 public，不依赖模板外的资产。
export const Main: React.FC<MainProps> = ({
  voice = false, music = false, sfx = false, subs = true,
  voiceDir = "voice", voiceVolume = 1, musicSrc, musicVolume = 0.16,
  sfxEvents = [],
}) => {
  const f = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const shot = SHOTS.find((item) => f >= item.from && f < item.to);
  return (
    <AbsoluteFill style={{ background: "#E4E2DE" }}>
      {shot ? <shot.El f={f} /> : null}
      {subs ? <SubsA cues={CUES} /> : null}
      {voice ? SEGMENTS.map((seg) => (
        <Sequence key={seg.id} name={`人声 ${seg.id}`} from={seg.from}
          durationInFrames={seg.frames} premountFor={fps}>
          <Audio src={staticFile(`${voiceDir.replace(/\/$/, "")}/${seg.id}.mp3`)} volume={voiceVolume} />
        </Sequence>
      )) : null}
      {music && musicSrc ? (
        <Audio src={staticFile(musicSrc)} loop loopVolumeCurveBehavior="extend"
          volume={(frame) => musicVolume * Math.max(0, Math.min(1, frame / fps, (durationInFrames - 1 - frame) / fps))} />
      ) : null}
      {sfx ? sfxEvents.map((event) => (
        <Sequence key={event.id} name={`音效 ${event.id}`} from={event.from}
          durationInFrames={event.frames} premountFor={fps}>
          <Audio src={staticFile(event.src)} volume={event.volume ?? 0.65} />
        </Sequence>
      )) : null}
    </AbsoluteFill>
  );
};
