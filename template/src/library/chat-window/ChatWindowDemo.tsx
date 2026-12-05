import React from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { AppWindow, DesktopStage } from "../desktop-ui-kit";
import { PhoneShell } from "../paper-desk-kit";
import { ChatInput, ChatWindow, LockScreen, TaskChips, TodoPanel, type ChatMembers, type ChatMsg, type ChatSideItem } from ".";

// FX-ChatWindow:三段(纸桌桌面, 原镜头的通用版)
//   0–120    群聊窗口(侧栏 + 气泡逐条上推 + 谁在说话谁亮)+ 桌角手机锁屏弹通知
//   120–230  只留一个输入框:桌面压暗,输入框亮起、逐字打字,下面三个进度胶囊转圈 → 勾 → 「等你确认」
//   230–360  人在回路:助理提议 → 待办里那一条虚着「待确认」→ 我回 OK → 落定
// 素材:public/library/demo/chat-window/avatar-*.png(Grok Bot 截图里的助理头像,来源见同目录 SOURCES.md);「开发」故意不给头像,演示首字圆标
export const CHAT_WINDOW_DEMO_DURATION = 360;

const AV = (k: string) => `library/demo/chat-window/avatar-${k}.png`;
const MEMBERS: ChatMembers = {
  boss: { name: "总管", avatar: AV("boss"), color: "#C0362C", tag: "日程" },
  editor: { name: "责编", avatar: AV("editor"), color: "#C2307A", tag: "写书" },
  pm: { name: "课程助理", avatar: AV("pm"), tag: "课程" },
  geek: { name: "资讯助理", avatar: AV("geek"), tag: "日报" },
  ip: { name: "剪辑助理", avatar: AV("ip"), tag: "自媒体" },
  dev: { name: "开发", tag: "产品" },
};
const GROUP = ["boss", "editor", "pm", "geek", "ip", "dev"];

const SIDE = (lit: number): ChatSideItem[] => [
  { group: GROUP, name: "助理群", preview: "今天收工，总管记着…", sel: true },
  { who: "geek", name: "资讯助理", tag: "日报", preview: "早报来了：三家发了新模型…", lit },
  { who: "editor", name: "责编", tag: "写书", preview: "今晚 0:30 前收工…" },
  { who: "boss", name: "总管", tag: "日程", preview: "回个 OK 我就加。" },
  { who: "pm", name: "课程助理", tag: "课程", preview: "订单表拉好了，20 条…" },
  { who: "ip", name: "剪辑助理", tag: "自媒体", preview: "播完把文件给我…" },
  { who: "dev", name: "开发", tag: "产品", preview: "有几处要你确认：" },
];

const GROUP_MSGS: ChatMsg[] = [
  { kind: "time", text: "今天 01:39" },
  { kind: "bot", who: "editor", text: "已经过 0:30 了，今天的章节先收在这里，明早九点我把修改意见发你。", at: 6 },
  { kind: "bot", who: "boss", text: "日程我记下了：明早九点看责编的意见，十点开课程会。", at: 34 },
  { kind: "me", text: "好，今天收工", at: 58 },
  { kind: "bot", who: "geek", text: "收到。九点二十五我照常发早报，每小时再盯一次有没有新模型。", at: 78 },
];

const SceneGroup: React.FC = () => {
  const f = useCurrentFrame();
  const speaking = [-1, 1, 2, 3, 4];
  const cur = GROUP_MSGS.reduce((c, m, i) => (m.at != null && f >= m.at ? i : c), 1);
  const lit = interpolate(f, [92, 102], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <DesktopStage surface="paper" menu={{ appName: "助理", menus: ["文件", "编辑", "显示", "窗口", "帮助"], date: "10月10日 周六", time: "01:39" }} dock={false}>
      <AppWindow x={110} y={150} w={1240} h={760} titlebar={false} open="none">
        <ChatWindow
          width={1240}
          height={760}
          fs={24}
          sidebar
          members={MEMBERS}
          side={SIDE(lit)}
          title="助理群"
          titleGroup={GROUP}
          messages={GROUP_MSGS}
          dim={(i) => (speaking.includes(i) && i !== cur && f < 90 ? 0.55 : 0)}
        />
      </AppWindow>
      <div style={{ position: "absolute", left: 1450, top: 420, transform: "rotate(7deg)" }}>
        <PhoneShell width={380} screenBg="#DCE3EA">
          <LockScreenDemo />
        </PhoneShell>
      </div>
    </DesktopStage>
  );
};

const LockScreenDemo: React.FC = () => <LockScreen time="1:39" date="10月10日 星期六" members={MEMBERS} notifs={[{ group: GROUP, title: "助理群", time: "现在", body: "资讯助理：收到。九点二十五我照常发早报……", at: 80 }]} />;

const SceneEntry: React.FC = () => {
  const f = useCurrentFrame();
  const dim = interpolate(f, [0, 16], [0, 0.72], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const glow = interpolate(f, [8, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <DesktopStage surface="paper" menu={false} dock={false}>
      <AbsoluteFill style={{ background: `rgba(10,12,16,${dim})` }} />
      <ChatInput x={960} y={470} w={980} h={116} glow={glow} text="周六去杭州：订票、订酒店，付完款发群里" typeAt={14} />
      <TaskChips
        cx={960}
        y={560}
        chips={[
          { label: "订票", running: "出票中", done: "已出票", at: 62, flip: 78 },
          { label: "订酒店", running: "预订中", done: "已预订", at: 66, flip: 88 },
          { label: "付款", running: "待付款", done: "等你确认", at: 70, flip: 98, confirm: true },
        ]}
      />
    </DesktopStage>
  );
};

const DECIDE_MSGS: ChatMsg[] = [
  { kind: "time", text: "今天 18:02" },
  { kind: "bot", who: "boss", text: "周五要交第 9 章，我想把它加进待办，P0。回个 OK 我就加。", at: 8 },
  { kind: "me", text: "OK", at: 52 },
  { kind: "bot", who: "boss", text: "加好了，周五 18:00 前提醒你。", at: 76 },
];

const SceneDecide: React.FC = () => (
  <DesktopStage surface="paper" menu={{ appName: "助理", menus: ["文件", "编辑", "显示", "窗口", "帮助"], date: "10月9日 周五", time: "18:02" }} dock={false}>
    <AppWindow x={110} y={190} w={1100} h={712} titlebar={false} open="none">
      <ChatWindow width={1100} height={712} fs={26} members={MEMBERS} title="总管" titleWho="boss" messages={DECIDE_MSGS} inputGlow={0} />
    </AppWindow>
    <AppWindow x={1290} y={262} w={520} h={56 + 300} title="待办" at={10} open="fade">
      <TodoPanel
        sub="10月9日 周五"
        pending={{ tag: "P0", title: "书稿 · 交第 9 章", due: "周五 18:00", comeAt: 18, landAt: 56 }}
        rows={[
          { tag: "P1", title: "课程 · 开营稿提纲", due: "今晚 23:30" },
          { tag: "P1", title: "课程 · 二班学员背景", due: "已完成", done: true },
        ]}
      />
    </AppWindow>
  </DesktopStage>
);

export const ChatWindowDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Sequence durationInFrames={120}>
      <SceneGroup />
    </Sequence>
    <Sequence from={120} durationInFrames={110}>
      <SceneEntry />
    </Sequence>
    <Sequence from={230} durationInFrames={130}>
      <SceneDecide />
    </Sequence>
  </AbsoluteFill>
);
