import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { CornerDot, DesatDissolve, EdgeDof, Highlighter, SHADOW, WindowCard, titleGlow } from "./fx";
import { DarkCardBg, DataCardBg, PaperDeskBg } from "./surfaces";

// demo:0–60 纸桌窗影版 + 两张窗口卡 + 胶囊 → 60–79 去色溶解到纯暗角版 → 90–150 暗底原文卡 + 景深 + 荧光笔 → 150–210 标题卡 → 210–240 数据底
// ⚠️ 字体此处用系统兜底,只看材质 / 光 / 阴影;字体以  为准

const Cards: React.FC = () => {
  const f = useCurrentFrame();
  const drift = interpolate(f, [0, 90], [0, -18]);
  return (
    <AbsoluteFill style={{ transform: `translateX(${drift}px)` }}>
      <div style={{ position: "absolute", left: 300, top: 230 }}>
        <WindowCard width={520} height={600}>
          <div style={{ padding: "60px 44px", fontFamily: "PingFang SC", fontWeight: 800, fontSize: 120, color: "#1B1B1B", letterSpacing: -2 }}>邮件</div>
        </WindowCard>
      </div>
      <div style={{ position: "absolute", left: 1000, top: 300 }}>
        <WindowCard width={560} height={420}>
          <div style={{ padding: "50px 44px", fontFamily: "PingFang SC", fontWeight: 800, fontSize: 96, color: "#1B1B1B" }}>权限</div>
        </WindowCard>
      </div>
      <div style={{ position: "absolute", left: 1040, top: 820, width: 460, height: 96, borderRadius: 14, background: "#2B2B2B", border: "1px solid #151515", boxShadow: SHADOW.capsule, color: "#EEE", fontFamily: "PingFang SC", fontSize: 40, display: "flex", alignItems: "center", justifyContent: "center" }}>
        喂数据
      </div>
    </AbsoluteFill>
  );
};

const Article: React.FC = () => (
  <AbsoluteFill>
    <DarkCardBg />
    <EdgeDof>
      <AbsoluteFill style={{ padding: "150px 110px", color: "#9D9D9D", fontFamily: "Songti SC", fontSize: 44, lineHeight: 1.7 }}>
        <div style={{ color: "#EDEDED", fontWeight: 900, fontSize: 92, marginBottom: 40 }}>对外资收购项目作出安全审查决定</div>
        <div style={{ position: "relative" }}>
          <Highlighter at={30} x={-10} y={8} width={1500} height={64} color="#A06848" />
          <span style={{ position: "relative", color: "#F2F2F2", fontWeight: 700 }}>依法依规作出禁止投资决定,要求当事人撤销该收购交易。</span>
        </div>
        <div>来源:政府信息公开(demo 文字)。两侧 σ≈2px 景深,中间清晰。</div>
      </AbsoluteFill>
    </EdgeDof>
  </AbsoluteFill>
);

const TitleCard: React.FC = () => (
  <AbsoluteFill>
    <DarkCardBg color="#141414" />
    <div style={{ position: "absolute", left: 422, top: 405, width: 1073, height: 278, border: "1.5px solid #6E6E6E" }} />
    <CornerDot x={1495} y={405} />
    <CornerDot x={422} y={683} />
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", fontFamily: "Avenir Next", fontWeight: 700, fontSize: 170, color: "#F2F2F2", textShadow: titleGlow() }}>
      Grok Bot
    </AbsoluteFill>
  </AbsoluteFill>
);

export const PaperDeskKitDemo: React.FC = () => (
  <AbsoluteFill>
    <Sequence durationInFrames={90}>
      <DesatDissolve
        at={60}
        outgoing={
          <AbsoluteFill>
            <PaperDeskBg variant="window" />
            <Cards />
          </AbsoluteFill>
        }
        incoming={<PaperDeskBg variant="plain" />}
      />
    </Sequence>
    <Sequence from={90} durationInFrames={60}>
      <Article />
    </Sequence>
    <Sequence from={150} durationInFrames={60}>
      <TitleCard />
    </Sequence>
    <Sequence from={210} durationInFrames={30}>
      <DataCardBg />
    </Sequence>
  </AbsoluteFill>
);
export const PAPER_DESK_KIT_DEMO_DURATION = 240;
