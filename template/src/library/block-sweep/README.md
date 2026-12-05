# block-sweep · 色块扫字

三种写法合成一个组件:标题(`BlockTitle`)、标签(`BlockLabel`)、通用的 `SweepBlock` / `ImgWordBlock`。

强调写法:**不透明实色块从字后面左→右扫过去,前缘羽化、上下边硬,字压在色块上反白**;字本身做字体设计(粗宋压窄等)。不用亮黄荧光笔正片叠底,不用一道白光扫字。扫法照 paper-desk-kit Highlighter 的 11 帧实测前缘曲线(`SWEEP_KEY`)。

## 用法

```tsx
import { BlockSweep, SweepBlock, ImageWordSweep, sweepProgress, blockSweepDuration } from "src/library/block-sweep/BlockSweep";

// 一行字 + 色块(G6 原参数:蓝块、白字、思源宋体 900 压 .84、转 −1.2°)
<BlockSweep at={2} text="第一个发现" x={806} y={196} fontSize={98} />

// 字一直在,色块扫过的部分反白
<BlockSweep at={34} text="字按色块前缘逐字变白" reveal="invert" inkColor="#26262A" rotate={0} />

// 只要色块,字自己排(字画在色块上面)
<SweepBlock at={88} x={378} y={8} w={384} h={84} color="#2D5BDB" />
```

### BlockSweep

| Prop | 默认 | 说明 |
|---|---|---|
| `at` | — | 开始扫的帧(建议关键字帧 − 2) |
| `text` / `children` | — | 文案,或自己排的内容(children 优先) |
| `x` / `y` | 0 / 0 | 左上角 |
| `color` | `#2D5BDB` | 色块 = 本镜唯一强调色(暗底红段用 `#D8301F`) |
| `textColor` | `#F7F9FF` | 色块上的字色 |
| `reveal` | `"mask"` | `mask`:字跟色块一起出现;`invert`:字一直在(`inkColor`),色块扫过的部分变 `textColor` |
| `inkColor` | `#1E1E22` | invert 模式下色块没扫到的字色 |
| `fontFamily` / `fontWeight` / `fontSize` | Noto Serif SC / 900 / 96 | 字体文件由 paper-desk-kit `typography.ts` 加载 |
| `squeeze` | 0.84 | 横向压缩;色块和字一起压,色块宽度永远贴字。英文 / Bebas 给 1 |
| `letterSpacing` | fontSize × 0.02 | |
| `padX` / `padY` | 30 / fontSize × 0.11 | 色块内边距(压缩前的像素) |
| `rotate` | −1.2 | 整组转角(度) |
| `frames` | 11 | 扫完用的帧数(11 = 实测;长条可放慢到 14–16) |
| `feather` | 45 | 前缘羽化宽度 px |
| `textLag` | 30 | mask 模式下字比色块前缘晚多少 px 显出(字压在色块上,而不是和前缘一起冒出来) |
| `shadow` | `-12px 18px 22px rgba(0,0,0,.22)` | 色块投影(纸面浅;暗底 `-10px 16px 22px rgba(0,0,0,.45)`);`"none"` 关掉 |
| `textShadow` | `0 2px 0 rgba(0,0,0,.18)` | 字的压印投影 |

### 其余导出

| 导出 | 用途 |
|---|---|
| `SweepBlock` | 只有色块(`at x y w h color feather skew frames`),自己排字时用 |
| `ImageWordSweep` | 真实截图里的一个词划重点:同图在词框里裁一份,去色 + 反相后 screen 叠在色块上 = 白字压色块。放在已按图片排好的父层里;`rect` / `pad` 是图片像素,`scale` = 屏幕像素 / 图片像素 |
| `sweepProgress(f, at, frames?)` | 扫过进度 0–1(自己排字时让字色跟着变白) |
| `SWEEP_KEY` | 11 帧实测前缘曲线 |
| `blockSweepDuration(frames = 11)` | 从开始扫到扫完的帧数(= frames + 1) |

demo:`FX-BlockSweep`(纸面蓝块 / invert / 暗底红块 + 英文 / 只有色块)。

## 规则

- 划重点只给整段最关键的一句,约每 10–15 s 一处,相邻两镜不连着用( 第 2 节)。
- 一镜只用一种强调色;色块颜色就是这一镜的强调色。禁止红配黄。
- 声音:`chalk` / `chalk-short`(粉笔一笔,起音对齐开始扫那一帧)。纸面上的墨色块也可以用 `ink-roll`(墨辊滚过)。

## 坑

- 色块和字的蒙版用 `calc(p × (100% + feather) − …)` 按容器宽度算,所以色块永远贴着字的实际宽度,不用估字宽;但父层不能裁掉色块右侧的羽化区。
- `squeeze` 是对整组做 `scaleX`,布局宽度还是压缩前的宽度。组件用绝对定位,不影响别的元素;如果要放进 flex 排版里,外面自己包一层固定宽度。
- 转角 `rotate` 和压缩 `squeeze` 分在两层 div 上,互不覆盖(同一个 transform 里先转后压会变成斜切)。
- invert 模式是两层字(深色底字 + 蒙版里的白字),字要能完全重合:别给其中一层单独加 letterSpacing / 投影偏移。

## SweepRail · 「N 件事」那一排

`SweepRail.tsx`，demo `FX-SweepRail`。一排编号短语印在画面上方：还没讲到的很淡（26%），讲过的半灰（62%），正在讲的那件由色块从后面扫出，字反白。每件都按「点亮时」的宽度留位，所以换亮哪一件，整排都不会挪。

```tsx
<SweepRail items={["能替你动手", "记得你", "你不在也在跑", "该你拍板时回来找你"]} cur={2} litAt={at("…", "你不在也在跑") - 2} y={96} fs={40} />
```

Props：`items`、`cur`（0 起，−1 = 都不亮）、`litAt`、`y`（96）、`fs`（40）、`gap`（46）、`color`（#2D5BDB）、`ink`（"30,30,34"）、`cx`（960）。排期用 `sweepRailDuration(litAts)`。字体是思源宋体 900，编号用 Tinos。整条片子讲「四个点」时，这一排常驻桌面上方，每讲到一件就亮那一件；配音效 `ink-roll` 或 `chalk-short`。
