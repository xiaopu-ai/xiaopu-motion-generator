import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { CornerDot, WindowCard } from "./fx";
import { DarkCardBg, PaperDeskBg } from "./surfaces";
import { TYPE } from "./typography";

// 内部 A/B 验证:按参考片(199.5s 概念卡群、3.6s 标题卡)的版式整帧复刻,和原帧并排比对字体 + 材质 + 投影
// 只做验证,不进成片;卡里的物件照片是对方素材,不复制

const Concept: React.FC<{ zh: string; en: string; label: string; red?: boolean; size?: number; top?: number }> = ({ zh, en, label, red, size = 156, top = 60 }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top, textAlign: "center" }}>
    <div style={{ position: "relative", display: "inline-block" }}>
      <span
        style={{
          ...TYPE.conceptTitle,
          fontSize: size,
          transformOrigin: "50% 50%",
          ...(red ? { background: "linear-gradient(180deg,#5E1A1C 0%,#8E1F24 45%,#B3262C 100%)", WebkitBackgroundClip: "text", backgroundClip: "text" } : null),
        }}
      >
        {zh}
      </span>
      <span style={{ ...TYPE.enScript, position: "absolute", left: "30%", top: "46%", fontSize: size * 0.42 }}>{en}</span>
    </div>
    <div style={{ ...TYPE.enLabel, marginTop: 10 }}>{label}</div>
  </div>
);

const Frame199: React.FC = () => (
  <AbsoluteFill>
    <PaperDeskBg variant="window" />
    <div style={{ position: "absolute", left: 326, top: 140 }}>
      <WindowCard width={300} height={440} titleBarHeight={20}>
        <Concept zh="代码" en="code" label="code" size={110} top={40} />
      </WindowCard>
    </div>
    <div style={{ position: "absolute", left: 144, top: 516 }}>
      <WindowCard width={426} height={478} titleBarHeight={22}>
        <Concept zh="邮件" en="Email" label="Email" size={120} top={40} />
      </WindowCard>
    </div>
    <div style={{ position: "absolute", left: 1300, top: 254 }}>
      <WindowCard width={530} height={600} titleBarHeight={26}>
        <Concept zh="权限" en="Permission" label="Permission" size={148} top={70} />
      </WindowCard>
    </div>
    <div style={{ position: "absolute", left: 620, top: 120 }}>
      <WindowCard width={690} height={756} titleBarHeight={34}>
        <Concept zh="Astra" en="Astra" label="Astra" red size={210} top={70} />
      </WindowCard>
    </div>
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 1080 - 1003 - 8 }}>
      <span style={{ ...TYPE.subtitle, transformOrigin: "50% 50%" }}>就能引发一场海啸</span>
    </AbsoluteFill>
  </AbsoluteFill>
);

const Frame3: React.FC = () => (
  <AbsoluteFill>
    <DarkCardBg color="#141414" />
    {/* L 形细线:竖线从角点往上,横线往右(原帧 x 400、y 440–686) */}
    <div style={{ position: "absolute", left: 400, top: 686, width: 876, height: 1.5, background: "#5E5E5E" }} />
    <div style={{ position: "absolute", left: 399.25, top: 440, width: 1.5, height: 246, background: "linear-gradient(180deg, rgba(94,94,94,0), #5E5E5E 30%)" }} />
    <CornerDot x={400} y={686} />
    <div style={{ position: "absolute", left: 459, top: 440 }}>
      <span style={{ ...TYPE.titleCard, transformOrigin: "0 0" }}>
        <span style={TYPE.titleCardWhite}>GPT-6</span>
        {/* 原片的中点是小菱形(不是圆点),带蓝白光 */}
        {/* 父层 scaleX(.69) 会把菱形挤扁:先横向拉宽 1/.69 抵消 */}
        <span style={{ display: "inline-block", position: "relative", top: -78, width: 24, height: 24, margin: "0 46px 0 40px", transform: "scaleX(1.449) rotate(45deg)", background: "#CFEAFB", boxShadow: "0 0 10px rgba(140,190,250,.7)" }} />
        <span style={TYPE.titleCardBlue}>Astra</span>
      </span>
    </div>
  </AbsoluteFill>
);

export const PaperDeskKitAB: React.FC = () => (
  <AbsoluteFill>
    <Sequence durationInFrames={1}>
      <Frame199 />
    </Sequence>
    <Sequence from={1} durationInFrames={1}>
      <Frame3 />
    </Sequence>
  </AbsoluteFill>
);
