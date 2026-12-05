# loop-ring-outro · 旋转环收幕

横线时间轴弯成旋转圆环 + 环上环形文字 + 中心标题「居中放大入场后停住」+ 副标 + 命令行角标。环与文字**同心于屏幕正中**（无穿模——这是 片尾踩过的坑：环和文字不同心会穿模）。

## 用法

```tsx
import { LoopRingOutro, loopRingOutroDuration } from "src/library/loop-ring-outro/LoopRingOutro";

<LoopRingOutro
  title="我是小普"
  subtitle="我们下期见"
  ringText="LOOP ENGINEER · LOOP ENGINEER · "
  cornerText="$ while (true) keep_learning"
>
  {/* 可选：传视频/渐变背景层 */}
  <VideoBackdrop ... />
</LoopRingOutro>
```

时长：`loopRingOutroDuration(tailFrames=90, bendFrames=28)`。

## props

| prop | 默认 | 说明 |
|---|---|---|
| title / subtitle | 我是小普 / 我们下期见 | 中心大字 + 副标 |
| ringText | LOOP ENGINEER · … | 环上循环文字（自动重复） |
| cornerText | `$ while (true) keep_learning` | 底部命令行角标，空则不显示 |
| bendFrames | 28 | 横线弯成环用时 |
| bg/ring/accent/text/muted | GitHub Dark 系 | 配色，按片子主题改 |
| children | — | 背景层（视频/渐变），叠最底 |

## 坑

- 🔴 环与中心文字必须同心（都用屏幕正中），否则缩放/移动时穿模。
- 标题用「居中放大→停住」，不要「放大后再左移」（左移到偏心点会与环穿模）。
- 字体走 props；接正片时传项目已加载的 @font-face family。

## 素材依赖

无。纯代码绘制 + 文案 props。背景层由调用方传入。
