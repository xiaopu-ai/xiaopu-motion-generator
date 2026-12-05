# terminal-window · macOS 风终端窗口容器

左上红黄绿三圆点 + 标题栏 + 圆角面板的终端外框，内容区 `children` 随便塞——配合 `typewriter` 做完整终端镜头，或塞代码块 / 任意 React 节点。

## 用法

```tsx
import { TerminalWindow, terminalWindowEnterDuration } from "src/library/terminal-window/TerminalWindow";
import { Typewriter } from "src/library/typewriter/Typewriter";

<TerminalWindow title="zsh — claude" width={1400} enterAt={0}>
  <Typewriter text="$ claude --help" prompt />
</TerminalWindow>
```

## props（默认值）

| prop | 默认 | 说明 |
|---|---|---|
| `width` | 1200 | 数字（px）或字符串（百分比） |
| `title` | — | 标题栏右侧 mono 小字 |
| `enterAt` | undefined | 给一帧号触发 spring scale+fade 入场；缺省常驻 |
| `bg` | `#10141D` | 面板底色 |
| `border` | `#2A3140` | 边框/分隔线色 |
| `titleColor` | `#8A93A6` | |
| `titleFontFamily` | SF Mono 系列 | |
| `padding` | `36px 44px` | 内容区内边距 |
| `borderRadius` | 12 | |

`terminalWindowEnterDuration` = 14（入场到位的帧数；常驻不入场可忽略）。

## 坑

- 三圆点用 36% 透明度（避免太亮喧宾夺主）；想强调"激活态"再传更亮的颜色。
- 接 ElectricBorder 等边框效果时把 `borderRadius` 同步给外层效果，否则圆角不一致。

## 素材依赖

无。纯代码绘制 + children。
