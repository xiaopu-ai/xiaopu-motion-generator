import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { Brush, Caps, COVER_SHADOW, CoverCorners, CoverLine, CoverPaper, type CoverRatio } from ".";
import { LaptopMockup } from "../paper-desk-kit";
import { ChatWindow, type ChatMembers } from "../chat-window";

// FX-CoverKit-5x2 / -235x1:文章《我用 Grok Bot 搭了一支 AI 团队：绝对忠诚，各怀鬼胎》的头图,当 demo
// 尺寸:X 文章头图 5:2(1500×600)、公众号封面 2.35:1(1410×600),出图都 --scale=2。左标题右主视觉。
// 主视觉全是真实素材:笔记本里是 Grok Bot 群聊那一屏,前排是侧栏里六个助理的真实头像。
// 素材:public/library/demo/cover-kit/grokbot-avatar-*(作者自己的头像);笔记本屏幕是代码画的群聊窗口(chat-window)

const demo = (n: string) => staticFile(`library/demo/cover-kit/${n}`);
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
const ACCENT = "#B8322A";
const EN = "Six AI assistants in one Grok Bot group: absolutely loyal, each with its own agenda.";
const AVATARS = ["boss", "editor", "pm", "ip", "dev", "geek"];

const Title: React.FC<{ big: number; mid: number }> = ({ big, mid }) => (
  <div>
    <CoverLine size={big}>我用 Grok Bot</CoverLine>
    <CoverLine size={mid} style={{ marginTop: mid * 0.08 }}>
      搭了一支 AI 团队：
    </CoverLine>
    <Caps size={Math.round(mid * 0.26)} style={{ margin: `${mid * 0.22}px 0 ${mid * 0.16}px 4px` }}>
      SIX ASSISTANTS · ONE GROUP CHAT
    </Caps>
    <CoverLine size={big} color={ACCENT}>
      {/* 全角逗号后会空一大块,文章标题要逐字一致不能删,收 0.42em */}
      绝对忠诚<span style={{ marginRight: "-0.42em" }}>，</span>
      <Brush color={ACCENT}>各怀鬼胎</Brush>
    </CoverLine>
  </div>
);

/** 主视觉:笔记本里是代码画的群聊窗口;前面一排六个助理头像,一高一低错开 */
const Hero: React.FC<{ x: number; y: number; w: number; row: { x: number; y: number; size: number } }> = ({ x, y, w, row }) => (
  <>
    <div style={{ position: "absolute", left: x, top: y, filter: COVER_SHADOW }}>
      <LaptopMockup width={w} screenBackground="#FFFFFF" shadow={false}>
        <ScreenChat width={1600} height={1249} />
      </LaptopMockup>
    </div>
    <div style={{ position: "absolute", left: row.x, top: row.y, display: "flex", gap: row.size * 0.16 }}>
      {AVATARS.map((k, i) => (
        <div
          key={k}
          style={{
            width: row.size,
            height: row.size,
            borderRadius: row.size / 2,
            background: "#FFF",
            padding: row.size * 0.06,
            boxSizing: "border-box",
            filter: "drop-shadow(-6px 12px 10px rgba(40,28,16,.28))",
            transform: `translateY(${i % 2 ? row.size * 0.12 : 0}px)`,
          }}
        >
          <Img src={demo(`grokbot-avatar-${k}.png`)} style={{ width: "100%", height: "100%", borderRadius: "50%", display: "block" }} />
        </div>
      ))}
    </div>
  </>
);

/** 2.35:1 比 5:2 窄 90px:主视觉整体左移,标题末行和头像之间另留 20px 左右 */
const Banner: React.FC<{ ratio: CoverRatio; laptopX: number; rowX: number }> = ({ ratio, laptopX, rowX }) => (
  <AbsoluteFill>
    <CoverPaper ratio={ratio} />
    <Hero x={laptopX} y={112} w={590} row={{ x: rowX, y: 420, size: 66 }} />
    <div style={{ position: "absolute", left: 56, top: 140 }}>
      <Title big={84} mid={60} />
    </div>
    <CoverCorners ratio={ratio} tag="Personal AI Agent" date="2026 · 10" en={EN} enWidth={600} />
  </AbsoluteFill>
);

export const CoverKitDemo5x2: React.FC = () => <Banner ratio="5:2" laptopX={866} rowX={804} />;
export const CoverKitDemo235x1: React.FC = () => <Banner ratio="2.35:1" laptopX={808} rowX={766} />;
