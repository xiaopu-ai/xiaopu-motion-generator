# chat-window · AI 助手 / IM 聊天窗口一组

原型是照作者本人 Grok Bot 桌面端截图重建的群聊窗口（全片反复出现），这里去掉了品牌：名字、头像、颜色、字体都通过 props 传入。讲 AI 助手、Agent、群聊协作类的片子，可以直接拿来当「界面证据」和「那一个入口」。

demo：`FX-ChatWindow`（`ChatWindowDemo.tsx`，分三段：群聊窗口加手机锁屏通知 → 只留一个输入框加进度胶囊 → 助理提议后待办落定）。素材在 `public/library/demo/chat-window/`（6 个助理头像，来源见同目录 SOURCES.md）。

## 用法

```tsx
import { ChatInput, ChatWindow, LockScreen, TaskChips, TodoPanel, chatWindowDuration, type ChatMembers, type ChatMsg } from "src/library/chat-window";

const members: ChatMembers = {
  boss: { name: "总管", avatar: "library/demo/chat-window/avatar-boss.png", color: "#C0362C", tag: "日程" },
  dev: { name: "开发" }, // 没有头像 → 首字圆标
};
const msgs: ChatMsg[] = [
  { kind: "time", text: "今天 01:39" },
  { kind: "bot", who: "boss", text: "明早九点看意见。", at: 10 }, // at = 这一条弹出的帧
  { kind: "me", text: "好，今天收工", at: 40 },
];

<AppWindow x={110} y={150} w={1240} h={760} titlebar={false} open="none">   {/* desktop-ui-kit 的窗口 */}
  <ChatWindow width={1240} height={760} fs={24} members={members} title="助理群" titleGroup={["boss", "dev"]}
    messages={msgs} sidebar side={[{ group: ["boss", "dev"], name: "助理群", preview: "…", sel: true }]} />
</AppWindow>
<ChatInput x={960} y={470} w={980} h={116} glow={1} text="周六去杭州：订票、订酒店" typeAt={14} />
```

## 组件

| 导出 | 作用 | 关键 props（默认值） |
|---|---|---|
| `ChatWindow` | 浅色桌面聊天窗口 | `width` / `height` 是窗口像素，`fs` 是消息字号（默认 30，侧栏字号 = fs × 0.62）；`members` 成员表；`messages` 是 `time` / `me` / `bot`（`who`），`at` 表示弹出帧，不写就表示一开始已在；`dim(i)` 按条压暗（谁说话谁亮）；`sidebar` / `side` / `sideW`（默认宽的 25%）/ `sideP` 控制侧栏，`sideP` 是展开进度 0–1；`titleWho` 或 `titleGroup` 决定标题胶囊里的头像；`inputGlow` 输入框聚焦光 0–1；`chrome` 红黄绿三点；`theme` 覆盖 `CHAT_THEME` 的颜色和字体 |
| `CHAT_PUSH` / `chatWindowDuration(msgs, hold=30)` | 排期 | 新消息出现时整列上推 12 帧，缓入缓出 |
| `ChatInput` | 单独的输入框实物（「那一个入口」） | `x` / `y` 是中心；`w` 1180 / `h` 128；`glow` 0–1 蓝光；`text` + `typeAt` + `charFrames`（默认 2）逐字打出，带闪烁光标；`placeholder`；`glowRgb` 默认 `"59,148,247"`；`shadow` 默认 `SHADOW.screen` |
| `chatInputDuration(text, charFrames)` | 打完要多少帧 | |
| `TaskChips` | 输入框下方一排等宽进度胶囊 | `chips: {label, running, done, at, flip?, confirm?}[]`：在 `at` 出现（8 帧），到 `flip` 从转圈翻成勾；`confirm` 的那颗翻成蓝底「等你确认」；`cx` / `y` 定位，`w` 264 / `h` 50 / `gap` 18；`tone` 取 `dark`（压暗的底）或 `light` |
| `LockScreen` | 手机锁屏加通讯类通知 | 尺寸 710×1520，配合 paper-desk-kit `PhoneShell` 用；`time` / `date` / `members` / `notifs: {who? / group?, title, body, time, at?}[]`，通知 9 帧从上往下落；`night` 切夜间壁纸 |
| `TodoPanel` | 待办面板（人在回路） | 撑满父容器，一般装进 AppWindow；`rows: {tag, title, due, done?, solid?}[]`；`pending: {…, comeAt, landAt, dueBefore?}`：新条目在 `comeAt` 落进来，显示为虚线框「待确认」，到 `landAt`（你回 OK 的那一刻）落定、标签填色 |
| `Avatar` / `GroupAvatar` | 头像 / 群头像 | 有 `avatar` 就画圆图，没有就画首字圆标；群头像叠三个，再加「+N」 |

## 素材规格

- 头像用 1:1 的 PNG，≥ 94 px（侧栏里约 45 px，通知里 78 px）。真人头像要按「在世人物不做灰度」处理；截图里抠出来的助理头像可以直接用。
- 消息文字照口播稿或真实截图写。🔴 角色原话在画面上保留全文，配音只念大意。界面里的号码、网址照合规要求处理。
- 中文文案用全角标点（，：），半角逗号在 UI Sans SC 字体里很难看。

## 坑

- 气泡高度靠 canvas `measureText` 模拟折行算出来，要求字体已加载（import 本组件时会带上 paper-desk-kit typography 的 delayRender）。如果换了 `theme.font`，要保证那个字体也已加载，否则折行会算错，整列会跳。
- 消息很多时，列是从底往上排的，顶部有一条淡出遮罩。没有侧栏时遮罩会盖住左上角的三色点，所以三色点已经画在遮罩上面（ 原版有这个 bug）。
- 新消息上推用的是 12 帧 inOut。6 帧 outCubic 推 100+ px 时，。
- `ChatInput` 当主体时，从出现到出镜要一直高亮。「受挫 / 被挡」做在背景上，输入框本身不置灰。
- 这一组没有画任何真实 App 的图标或品牌界面。要表现真实软件，用官方截图（desktop-ui-kit `MacShot` / `PhoneMirror`）。
