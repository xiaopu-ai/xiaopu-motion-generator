# seg-timer · 七段数码管计时器

参考 vlog 拆解里的做法。叠在 B-roll 上讲时间:通勤打卡「07:55」、备考计时「00:53:21」。数字用 SVG 画七段,不依赖 DSEG 字体;可斜切、可显示熄灭段。

## 用法

```tsx
import { SegTimer } from "src/library/seg-timer/SegTimer";

<SegTimer value={7 * 3600 + 55 * 60} format="hh:mm" startAt={6} />                          // 定格时钟,冒号 1 秒一闪
<SegTimer value={53 * 60 + 21} format="hh:mm:ss" rate={40} blinkColon={false} digitHeight={80} /> // 快进的秒表
```

| Prop | 默认 | 说明 |
|---|---|---|
| `value` | — | 起始显示时间(秒) |
| `format` | `hh:mm` | 也可 `mm:ss`、`hh:mm:ss` |
| `rate` | 0 | 成片每过 1 秒,显示时间走多少秒:0 定格、1 实时、60 快进 |
| `x` / `y` | 画面中心 | 锚点是整组数字的中心 |
| `digitHeight` | 110 | 数字高度(参考片约 128) |
| `ghost` | 0.07 | 熄灭段透明度,0 为不显示 |
| `skew` | -6 | 斜切角度 |
| `blinkColon` / `glow` | true / true | 冒号闪烁(时钟用,秒表关掉)、轻微辉光 |
| `startAt` / `exitAt` | 0 / 不退场 | 入场 4 帧,退场 6 帧 |

`segTimerEnterDuration` = 4。demo:`FX-SegTimer`。
