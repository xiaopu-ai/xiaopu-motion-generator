# chat-card · 深色 IM 群聊卡

"某人在群里说了一句"的叙事镜头界面模拟。三态:

| 态 | props | 用途 |
|---|---|---|
| 正在输入 | `mode="typing"` | 内容悬念(不剧透消息文本) |
| 已发出 | `mode="sent" message="…"` | 揭晓消息内容 |
| 收灯离线 | `mode="sent" dimmed durationInFrames={seg帧数}` | "说完就去睡了":整卡渐暗 + 状态点转灰 + 离线标签 |

## 用法

```tsx
import { ChatCard } from ".../chat-card/ChatCard";

<ChatCard mode="typing" senderName="杰西" avatarSrc={staticFile("…/avatar.jpg")} time="23:47" />
<ChatCard mode="sent" dimmed durationInFrames={60} senderName="杰西" message="试试把两个审核环节合并成一个" />
```

- 头像可选:不传 `avatarSrc` 渲染首字母圆标(demo 自包含)。
- 默认黑白灰冷调;颜色/宽度/群名/时间全走 props。
- demo:`FX-ChatCard`(上 typing / 下 sent+dimmed)。

