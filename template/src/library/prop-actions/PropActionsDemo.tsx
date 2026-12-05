import React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { DesktopStage } from "../desktop-ui-kit";
import { ChatInput } from "../chat-window";
import { ChainLock, Crack, Dangle, dangleStop, lockLanded, PriceDrop, slamDrop } from ".";

// FX-PropActions:纸桌上三段( / L1 / L6 的通用版;素材全部来自 public/library/props)
//   0–100    价签:三张旧价签落桌 → 逐张置灰、掉下桌 → 新价签从镜头方向落定;一摞硬币 slamDrop 砸在旁边
//   100–190  钢链从右边拉过来横压在输入框上 → 黄铜挂锁砸下扣住链,框的光被压灭、桌子暗一档
//   190–300  输入框浮上来,一串钥匙挂在细绳上从画外放下来,停在框正上方半空轻晃
//   300–380  两张深色名牌,后一张从中间裂开、碎成两半往下掉(Crack)
export const PROP_ACTIONS_DEMO_DURATION = 380;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const ScenePrice: React.FC = () => {
  const f = useCurrentFrame();
  const coin = slamDrop(f, 66, 76, { s0: 1.42, r0: -9, y0: -70 });
  return (
    <DesktopStage surface="paper" menu={false} dock={false}>
      <PriceDrop
        tags={[
          { price: "$300", x: 420, y: 430, rot: -5, enter: 0, grayAt: 36 },
          { price: "$200", x: 960, y: 400, rot: 4, enter: 5, grayAt: 40 },
          { price: "$120", x: 1500, y: 435, rot: -3, enter: 10, grayAt: 44 },
        ]}
        next={{ price: "$20", x: 960, y: 460, land: 64 }}
      />
      {f >= 66 ? (
        <div style={{ position: "absolute", left: 1290, top: 640, width: 420, opacity: coin.opacity, filter: `saturate(.55) ${coin.shadow}` }}>
          <div style={{ transform: coin.transform, transformOrigin: "50% 70%" }}>
            <Img src={staticFile("library/props/coins.webp")} style={{ width: 420, maxWidth: "none", display: "block" }} />
          </div>
        </div>
      ) : null}
    </DesktopStage>
  );
};

const SceneLock: React.FC = () => {
  const f = useCurrentFrame();
  const LOCK = 26;
  const landed = lockLanded(f, LOCK);
  return (
    <DesktopStage surface="paper" menu={false} dock={false}>
      <AbsoluteFill style={{ background: `rgba(16,18,22,${(0.2 + 0.32 * landed).toFixed(3)})` }} />
      <ChatInput x={960} y={478} w={1000} h={120} glow={1 - 0.95 * landed} />
      <ChainLock x={960} y={478} chainAt={4} lockAt={LOCK} />
    </DesktopStage>
  );
};

const SceneKeys: React.FC = () => {
  const f = useCurrentFrame();
  const bx = interpolate(f, [4, 20], [0, 1], clamp);
  return (
    <DesktopStage surface="paper" menu={false} dock={false}>
      <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, bx * 2), transform: `translateY(${((1 - bx) * 50).toFixed(1)}px)` }}>
        <ChatInput x={960} y={700} w={760} h={110} glow={0.35} />
      </div>
      <Dangle x={960} y={210} at={22} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 960, textAlign: "center", fontFamily: '"UI Sans SC"', fontSize: 30, color: "rgba(30,30,34,.5)", opacity: f > dangleStop(22) ? 1 : 0 }}>停在半空 · 衰减轻摆</div>
    </DesktopStage>
  );
};

const SceneCrack: React.FC = () => {
  const f = useCurrentFrame();
  const p = interpolate(f, [18, 66], [0, 1], clamp);
  const plate = (text: string) => (
    <div style={{ width: "100%", height: "100%", borderRadius: 14, background: "linear-gradient(180deg,#2A2826,#161514)", boxShadow: "0 18px 34px rgba(0,0,0,.35)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: '"Noto Serif SC"', fontWeight: 900, fontSize: 84, color: "#F4EEDF" }}>{text}</div>
  );
  return (
    <DesktopStage surface="paper" menu={false} dock={false}>
      <div style={{ position: "absolute", left: 520, top: 430, width: 380, height: 150, transform: "rotate(-3deg)" }}>{plate("画面")}</div>
      <Crack x={1000} y={436} w={420} h={150} rot={2} seed={7} p={p}>
        {plate("是谁做的")}
      </Crack>
    </DesktopStage>
  );
};

export const PropActionsDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Sequence durationInFrames={100}>
      <ScenePrice />
    </Sequence>
    <Sequence from={100} durationInFrames={90}>
      <SceneLock />
    </Sequence>
    <Sequence from={190} durationInFrames={110}>
      <SceneKeys />
    </Sequence>
    <Sequence from={300} durationInFrames={80}>
      <SceneCrack />
    </Sequence>
  </AbsoluteFill>
);
