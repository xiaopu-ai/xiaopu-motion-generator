import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { Brush, Caps, COVER_SHADOW, CoverCorners, CoverLine, CoverPaper, type CoverRatio } from ".";
import { LaptopMockup, PHONE, PhoneShell, StatusBar } from "../paper-desk-kit";
import { ChatWindow, type ChatMembers } from "../chat-window";

// FX-CoverKit-3x4 / -4x3:封面 demo。
// 文案:主体 + 事件 + 钩子三行;主视觉:笔记本里一张截图 + 手机里一屏代码画的界面(号码打码:号码 = 联系方式)+ 一个道具从手机后面探头;强调色 = 红。
// 素材:public/library/props/、public/library/demo/chat-window/ 头像;笔记本屏幕是代码画的群聊窗口

const ACCENT = "#B8322A";
const EN = "Six AI assistants, one group chat — and each of them gets its own line.";
const UI_FONT: React.CSSProperties = { fontFamily: '"UI Sans SC", "Inter", sans-serif', color: "#1C1C1E" };

/** 笔记本屏幕:代码画的群聊窗口(chat-window),头像用 demo/chat-window */
const SCREEN_MEMBERS: ChatMembers = {
  a: { name: "总管", avatar: "library/demo/chat-window/avatar-boss.png", color: "#C0362C" },
  b: { name: "责编", avatar: "library/demo/chat-window/avatar-editor.png", color: "#C2307A" },
  c: { name: "AI PM", avatar: "library/demo/chat-window/avatar-pm.png", color: "#3A6FD8" },
};
const ScreenChat: React.FC<{ width: number; height: number }> = ({ width, height }) => (
  <ChatWindow
    width={width}
    height={height}
    fs={34}
    members={SCREEN_MEMBERS}
    sidebar
    side={[
      { group: ["a", "b", "c"], name: "项目群", preview: "今天收工…", sel: true },
      { who: "a", name: "总管", preview: "明早九点开会。" },
      { who: "b", name: "责编", preview: "第 9 章意见发你了" },
      { who: "c", name: "AI PM", preview: "开营稿排在周五" },
    ]}
    title="项目群"
    titleGroup={["a", "b", "c"]}
    messages={[
      { kind: "bot", who: "b", text: "第 9 章的修改意见发你了。" },
      { kind: "bot", who: "c", text: "开营稿排在周五,P0。" },
      { kind: "bot", who: "a", text: "明早九点看意见,十点开会。" },
      { kind: "me", text: "收到" },
    ]}
  />
);

/** 屏幕玻璃反光:一道斜向的淡高光(光从右上来,和纸面窗光方向一致) */
const Glare: React.FC<{ strength?: number }> = ({ strength = 0.16 }) => (
  <div style={{ position: "absolute", inset: 0, background: `linear-gradient(118deg, rgba(255,255,255,0) 38%, rgba(255,255,255,${strength}) 52%, rgba(255,255,255,0) 66%)`, pointerEvents: "none" }} />
);

/** 手机屏:这个 Agent 的专属号码(打码) */
const AgentNumberUI: React.FC = () => (
  <div style={{ width: PHONE.sw, height: PHONE.sh, background: "#F6F5F1", ...UI_FONT, position: "relative", overflow: "hidden" }}>
    <StatusBar />
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 120 }}>
      <div style={{ width: 300, height: 300, borderRadius: 150, background: "#E3EEFF", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Img src={staticFile("library/props/chat-bubbles-color.webp")} style={{ width: 230, height: 230, objectFit: "contain" }} />
      </div>
      <div style={{ fontSize: 52, fontWeight: 700, marginTop: 46 }}>Mail Assistant</div>
      <div style={{ fontSize: 32, color: "#8A8A8E", marginTop: 12 }}>Your agent on Grok Bot</div>
      <div style={{ marginTop: 110, fontFamily: '"Inter"', fontWeight: 700, fontSize: 104, letterSpacing: -1, lineHeight: 1.08, textAlign: "center", fontOpticalSizing: "none" }}>
        +1 (•••)
        <br />
        •••-••••
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 34, fontSize: 36, color: "#3F8F4E", fontWeight: 600 }}>
        <span style={{ width: 18, height: 18, borderRadius: 9, background: "#34C759" }} />
        Dedicated line
      </div>
      <div style={{ marginTop: 120, width: 190, height: 190, borderRadius: 95, background: "#34C759", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 18px 40px rgba(52,199,89,.35)" }}>
        <svg width="90" height="90" viewBox="0 0 24 24" fill="#FFF">
          <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1z" />
        </svg>
      </div>
    </div>
    <Glare />
  </div>
);

/** 主视觉组:笔记本(截图)在后,手机(专属号码)压在前面右侧,道具从手机后面探头 */
const Hero: React.FC<{ laptop: { x: number; y: number; w: number }; phone: { x: number; y: number; w: number; r: number }; peek: { x: number; y: number; w: number; r: number } }> = ({ laptop, phone, peek }) => (
  <>
    <div style={{ position: "absolute", left: laptop.x, top: laptop.y, filter: COVER_SHADOW }}>
      <LaptopMockup width={laptop.w} screenBackground="#0B0D14" shadow={false}>
        <div style={{ position: "relative", width: 1600, height: 900 }}>
          <ScreenChat width={1600} height={900} />
          <Glare strength={0.1} />
        </div>
      </LaptopMockup>
    </div>
    <Img src={staticFile("library/props/tin-robot.webp")} style={{ position: "absolute", left: peek.x, top: peek.y, width: peek.w, maxWidth: "none", transform: `rotate(${peek.r}deg)`, filter: COVER_SHADOW }} />
    <div style={{ position: "absolute", left: phone.x, top: phone.y, transform: `rotate(${phone.r}deg)`, filter: COVER_SHADOW }}>
      <PhoneShell width={phone.w}>
        <AgentNumberUI />
      </PhoneShell>
    </div>
  </>
);

const Title: React.FC<{ big: number; mid: number }> = ({ big, mid }) => (
  <div>
    <CoverLine size={big}>我的 AI 团队</CoverLine>
    <Caps size={Math.round(mid * 0.24)} style={{ margin: `${mid * 0.26}px 0 ${mid * 0.18}px 4px` }}>
      SIX AGENTS, ONE GROUP CHAT
    </Caps>
    <CoverLine size={mid}>每个助理都有</CoverLine>
    <CoverLine size={big} color={ACCENT}>
      自己的<Brush color={ACCENT}>手机号</Brush>
    </CoverLine>
  </div>
);

const Frame: React.FC<{ ratio: CoverRatio; children: React.ReactNode; enWidth?: number }> = ({ ratio, children, enWidth }) => (
  <AbsoluteFill>
    <CoverPaper ratio={ratio} tone="warm" />
    {children}
    <CoverCorners ratio={ratio} tag="AI Agent" accent={ACCENT} date="2026 · 10" en={EN} enWidth={enWidth} />
  </AbsoluteFill>
);

/** 3:4(1080×1440):标题占上 38%,主视觉占下 60% */
export const CoverKitDemo34: React.FC = () => (
  <Frame ratio="3:4">
    <Hero laptop={{ x: -64, y: 772, w: 760 }} phone={{ x: 604, y: 628, w: 352, r: 5 }} peek={{ x: 850, y: 546, w: 176, r: 14 }} />
    <div style={{ position: "absolute", left: 64, top: 128 }}>
      <Title big={132} mid={92} />
    </div>
  </Frame>
);

/** 4:3(1440×1080):标题在左半,主视觉在右半 */
export const CoverKitDemo43: React.FC = () => (
  <Frame ratio="4:3" enWidth={600}>
    <Hero laptop={{ x: 700, y: 636, w: 560 }} phone={{ x: 1128, y: 318, w: 272, r: 6 }} peek={{ x: 1052, y: 262, w: 150, r: -12 }} />
    <div style={{ position: "absolute", left: 72, top: 214 }}>
      <Title big={116} mid={80} />
    </div>
  </Frame>
);
