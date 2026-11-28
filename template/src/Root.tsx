import React from "react";
import { Composition, Freeze, Still } from "remotion";
import { FPS, TOTAL_FRAMES } from "./data";
import { DEFAULT_PROPS, Main } from "./Main";

const StyleFrame: React.FC = () => (
  <Freeze frame={55}>
    <Main voice={false} music={false} sfx={false} subs={false} />
  </Freeze>
);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Demo" component={Main} durationInFrames={TOTAL_FRAMES}
      fps={FPS} width={1920} height={1080} defaultProps={DEFAULT_PROPS} />
    <Composition id="Main" component={Main} durationInFrames={TOTAL_FRAMES}
      fps={FPS} width={1920} height={1080} defaultProps={DEFAULT_PROPS} />
    <Still id="StyleFrame" component={StyleFrame} width={1920} height={1080} />
  </>
);
