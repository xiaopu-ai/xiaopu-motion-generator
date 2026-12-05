import React from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { DesktopStage } from "../desktop-ui-kit";
import { camera } from "../virtual-camera/VirtualCamera";
import { ChatWindow, type ChatMembers, type ChatMsg } from "../chat-window";
import { Anim, DeskPool, NightDesktop, NightLaptop, NightRoom, NightVignette, P, YearCalendar, type PageTear, type YearPage } from ".";

// FX-PaperDeskKit-Night:paper-desk-kit 的夜桌和年份台历
//   0–110    夜桌:屋里只有笔记本屏幕亮着,屏幕里是群聊窗口,消息逐条亮;镜头慢慢推向屏幕
//   110–300  年份台历:1987 → 2011 → 2024 每撕一页丢到桌上叠起来,「一直没做成」三页一起置灰下沉,撕掉 2024 露出亮着的 2026
// 素材:public/library/props(laptop-mockup、desk-calendar)+ public/library/demo/chat-window 头像
export const PAPER_DESK_NIGHT_DEMO_DURATION = 300;

const AV = (k: string) => `library/demo/chat-window/avatar-${k}.png`;
const MEM: ChatMembers = { editor: { name: "责编", avatar: AV("editor"), color: "#C2307A" }, boss: { name: "总管", avatar: AV("boss"), color: "#C0362C" }, pm: { name: "课程助理", avatar: AV("pm") } };
const MSGS: ChatMsg[] = [
  { kind: "time", text: "今天 01:39" },
  { kind: "bot", who: "editor", text: "已经过 0:30 了，今天先收在这里。", at: 10 },
  { kind: "bot", who: "boss", text: "明早九点看意见，十点开课程会，我记下了。", at: 36 },
  { kind: "bot", who: "pm", text: "开营稿提纲我放进待办了，明天你拍板。", at: 62 },
];

const Night: React.FC = () => {
  const f = useCurrentFrame();
  const cam = camera(f, [
    { f: 0, fx: 960, fy: 545, z: 0.94 },
    { f: 110, fx: 1000, fy: 560, z: 1.12 },
  ]);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <NightRoom />
      <AbsoluteFill style={{ transform: cam.transform, transformOrigin: "0 0" }}>
        <DeskPool x={960} y={1060} />
        <NightLaptop width={1900} x={10} y={30}>
          <NightDesktop app="助理" date="10月10日 周六" time="01:39">
            <div style={{ position: "absolute", left: 70, top: 52, borderRadius: 14, overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,.55), 0 0 0 1px rgba(255,255,255,.08)" }}>
              <ChatWindow width={1460} height={858} fs={28} members={MEM} title="助理群" titleGroup={["editor", "boss", "pm"]} messages={MSGS} sidebar side={[{ group: ["editor", "boss", "pm"], name: "助理群", preview: "开营稿提纲我放进待办了…", sel: true }, { who: "editor", name: "责编", preview: "今天先收在这里。" }, { who: "boss", name: "总管", preview: "我记下了。" }, { who: "pm", name: "课程助理", preview: "明天你拍板。" }]} inputGlow={0.6} />
            </div>
          </NightDesktop>
        </NightLaptop>
      </AbsoluteFill>
      <NightVignette />
    </AbsoluteFill>
  );
};

const PAGES: YearPage[] = [
  { head: "KNOWLEDGE NAVIGATOR", year: "1987", word: "概念片", wordAt: 14 },
  { head: "VOICE ASSISTANT", year: "2011", word: "语音助手" },
  { head: "AI HARDWARE", year: "2024", word: "AI 硬件" },
  { head: "THIS YEAR", year: "2026", word: "今年", accent: true },
];
const TEARS: PageTear[] = [
  { at: 40, to: { dx: -800, dy: -40, rot: -9 } },
  { at: 76, to: { dx: -735, dy: 6, rot: 5 } },
  { at: 140, to: { dx: -850, dy: 52, rot: -3 } },
];

const Years: React.FC = () => {
  const f = useCurrentFrame();
  const cam = camera(f, [
    { f: 0, fx: 1130, fy: 530, z: 1.22 },
    { f: 20, fx: 1130, fy: 530, z: 1.22 },
    { f: 96, fx: 960, fy: 540, z: 1.02 },
    { f: 150, fx: 960, fy: 540, z: 1.02 },
    { f: 190, fx: 1060, fy: 525, z: 1.12 },
  ]);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: cam.transform, transformOrigin: "0 0" }}>
        <DesktopStage surface="paper" menu={false} dock={false}>
          <Anim e={P.prop(0, { y: -60, x: 40, r0: 4, s0: 1.12, dur: 24 })} style={{ position: "absolute", left: 1010, top: 196 }}>
            <YearCalendar width={560} pages={PAGES} tears={TEARS} deadAt={112} deadPages={[0, 1, 2]} />
          </Anim>
        </DesktopStage>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 60, textAlign: "center", fontFamily: '"UI Sans SC"', fontSize: 30, color: "rgba(30,30,34,.5)", opacity: interpolate(f, [112, 118], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>一直没做成 → 三页一起置灰</div>
    </AbsoluteFill>
  );
};

export const PaperDeskNightDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Sequence durationInFrames={110}>
      <Night />
    </Sequence>
    <Sequence from={110} durationInFrames={190}>
      <Years />
    </Sequence>
  </AbsoluteFill>
);
