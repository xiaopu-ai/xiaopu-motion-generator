# typewriter · 终端打字机

按字符匀速输出 + 闪光标的终端打字机；适合命令行 / 代码 / 终端风提示文案。

## 用法

```tsx
import { Typewriter, typewriterDuration } from "src/library/typewriter/Typewriter";

<Typewriter
  text="$ deploy production --confirm"
  speed={2.5}      // 帧/字
  prompt           // 行首加绿色 $（提示符显示开关）
  cursor           // 末尾闪光标
/>
// 时长：typewriterDuration(text, speed=2.5, tailFrames=0)
```

包进 `TerminalWindow` 母版做完整终端镜头：

```tsx
<TerminalWindow title="zsh — npm run build" width={1400}>
  <Typewriter text="$ npm run build" prompt />
</TerminalWindow>
```

## props（默认值）

| prop | 默认 | 说明 |
|---|---|---|
| `text` | 必填 | 要打的字符串 |
| `startAt` | 0 | 第几帧开始打 |
| `speed` | 2.5 | 帧/字 |
| `fontSize` | 48 | |
| `color` | `#F2F4F8` | 主文字色 |
| `fontFamily` | SF Mono 系列 | 接项目字体传入 |
| `prompt` / `promptColor` | false / `#3FB950` | 行首 `$` 提示符开关 + 色 |
| `cursor` / `cursorColor` | true / `#3FB950` | 末尾光标开关 + 色 |

## 坑

- 🔴 **不要给外层加固定 height + overflow:hidden**——长文本换行时会被裁，文字段失踪（踩坑记录）。母版内置 `minHeight + flexWrap`，让它自由撑高。
- 接 `TerminalWindow` 时把 prompt/cursor 颜色和 TerminalWindow 的标题色区分开，否则视觉上分不清行首符号。

## 素材依赖

无。纯文字。
