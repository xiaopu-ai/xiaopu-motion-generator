import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { AppWall, type WallColumn } from ".";
import { MonthCalendar } from "../desktop-ui-kit";
import { ChatInput, ChatWindow, LockScreen, TaskChips, TodoPanel, type ChatMembers } from "../chat-window";
import { RankListScreen } from "../rank-list";
import { DEMO_ROWS } from "../rank-list/RankListDemo";

// FX-AppWall:一屏完整的界面墙(库里 demo 截图 + 库里代码画的界面)列与列反向慢漂 → 输入框浮起、墙压暗一档
// → 整面墙往景深退、压暗、虚化 → 只剩亮着的输入框,下面三个进度胶囊翻状态。
// 素材:public/library/props/_contact-sheet.jpg;其余是 chat-window / desktop-ui-kit / rank-list 的代码界面
export const APP_WALL_DEMO_DURATION = 170;

const D = "library/demo";
const MEM: ChatMembers = { a: { name: "总管", avatar: `${D}/chat-window/avatar-boss.png`, color: "#C0362C" }, b: { name: "责编", avatar: `${D}/chat-window/avatar-editor.png`, color: "#C2307A" }, c: { name: "开发" } };
const sheet = (k: string): { key: string; src: string; size: [number, number] } => ({ key: k, src: "library/props/_contact-sheet.jpg", size: [2400, 1530] });

const chat = (
  <ChatWindow
    width={1240}
    height={760}
    fs={26}
    members={MEM}
    sidebar
    side={[
      { group: ["a", "b", "c"], name: "项目群", preview: "今天收工…", sel: true },
      { who: "a", name: "总管", preview: "回个 OK 我就加。" },
      { who: "b", name: "责编", preview: "今晚 0:30 前收工…" },
      { who: "c", name: "开发", preview: "有几处要你确认:" },
    ]}
    title="项目群"
    titleGroup={["a", "b", "c"]}
    messages={[
      { kind: "bot", who: "b", text: "第 9 章的修改意见发你了。" },
      { kind: "bot", who: "a", text: "明早九点看意见,十点开会。" },
      { kind: "me", text: "收到" },
    ]}
  />
);

const cal = (k: string, month: number) => ({ key: k, node: <MonthCalendar w={1180} h={760} year={2026} month={month} />, nodeSize: [1180, 760] as [number, number] });
const chatCard = (k: string) => ({ key: k, node: chat, nodeSize: [1240, 760] as [number, number] });

const COLUMNS: WallColumn[] = [
  { top: -140, cards: [sheet("n1"), { key: "cal", node: <MonthCalendar w={1180} h={760} year={2026} month={9} />, nodeSize: [1180, 760] }, sheet("sheet1"), sheet("n2"), chatCard("c0b"), sheet("n0c")] },
  { top: -60, cards: [{ key: "chat", node: chat, nodeSize: [1240, 760] }, { key: "rank", node: <RankListScreen rows={DEMO_ROWS} />, nodeSize: [710, 1150] }, sheet("n3"), cal("c1c", 11), sheet("sheet1b")] },
  { top: -110, cards: [chatCard("g1"), sheet("sheet2"), { key: "todo", node: <TodoPanel sub="周五" rows={[{ tag: "P0", title: "书稿 · 第 9 章", due: "周五", solid: true }, { tag: "P1", title: "课程 · 开营稿", due: "今晚" }, { tag: "P1", title: "二班学员背景", due: "已完成", done: true }]} />, nodeSize: [520, 300] }, sheet("n4"), chatCard("c2b"), sheet("n2c")] },
  { top: -70, cards: [{ key: "lock", node: <LockScreen time="9:25" date="10月9日 星期五" members={MEM} notifs={[{ who: "a", title: "总管", time: "现在", body: "早报来了:三家发了新模型……" }]} />, nodeSize: [710, 1150] }, sheet("n5"), { key: "cal2", node: <MonthCalendar w={1180} h={760} year={2026} month={10} />, nodeSize: [1180, 760] }, sheet("n3c"), chatCard("g3x")] },
  { top: -190, cards: [sheet("n6"), { key: "chat2", node: chat, nodeSize: [1240, 760] }, sheet("sheet3"), chatCard("g2"), cal("c4c", 8), sheet("n4c")] },
];

const FOCUS = 24;
const BACK = 44;

export const AppWallDemo: React.FC = () => {
  const f = useCurrentFrame();
  const rise = interpolate(f, [FOCUS - 8, FOCUS + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const glow = interpolate(f, [FOCUS - 2, FOCUS + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  return (
    <AbsoluteFill>
      <AppWall columns={COLUMNS} focusAt={FOCUS - 6} backAt={BACK} origin={{ x: 960, y: 480 }}>
        <div style={{ position: "absolute", inset: 0, opacity: rise, transform: `translateY(${((1 - rise) * 26).toFixed(2)}px)` }}>
          <ChatInput x={960} y={480} w={980} h={116} glow={glow} text="周六去杭州：订票、订酒店，付完款发群里" typeAt={FOCUS + 6} />
        </div>
        <TaskChips
          cx={960}
          y={568}
          chips={[
            { label: "订票", running: "出票中", done: "已出票", at: 100, flip: 122 },
            { label: "订酒店", running: "预订中", done: "已预订", at: 104, flip: 134 },
            { label: "付款", running: "待付款", done: "等你确认", at: 108, flip: 146, confirm: true },
          ]}
        />
      </AppWall>
    </AbsoluteFill>
  );
};
