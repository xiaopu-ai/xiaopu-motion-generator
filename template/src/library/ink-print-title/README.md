# ink-print-title · 油墨套印大字

的巨字「01」。

两块版套印,像孔版 / 两色印刷没对准:
- **黑色油墨版**:边缘毛糙(feTurbulence 位移)+ 漏墨小白点(高频噪声挖空);
- **网点色版**:径向网点铺进字形,和黑版错位。

入场是「印上去」:整组从 1.5× 模糊砸下,色版晚 2 帧落定,错位从大收到固定值。正片叠底印在纸面上,纸纹透出来。

适合:章节号、年份、关键数字、一两个字的章节名。**只用在纸面 / 浅底上**;暗底上正片叠底会消失,暗底用 paper-desk-kit `CornerTitle` 或金属字。

## 用法

```tsx
import { InkPrintTitle, inkPrintTitleDuration } from "src/library/ink-print-title/InkPrintTitle";

// G6 原参数:切点前 7 帧开始砸,15 帧后落在「一@8」
<InkPrintTitle text="01" at={-7} x={92} y={196} />

// 中文粗宋 + 粗网点 + 多一点漏墨
<InkPrintTitle text="章节" at={30} x={900} y={250} fontFamily='"Noto Serif SC"' fontWeight={900} fontSize={300} lineHeight={1.1} dot={11} dotR={3.8} speckle={0.7} />
```

| Prop | 默认 | 说明 |
|---|---|---|
| `text` | — | 内容 |
| `at` | — | 开始砸的帧;切点那帧要有东西就给负数 |
| `x` / `y` | 0 / 0 | 左上角 |
| `fontFamily` / `fontWeight` / `fontSize` / `lineHeight` / `letterSpacing` | Bebas Neue / 400 / 820 / .86 / −6 | 字体文件由 paper-desk-kit `typography.ts` 加载 |
| `ink` | `#161616` | 黑版颜色 |
| `plate` | `#2D5BDB` | 网点色版颜色 = 本镜唯一强调色 |
| `dot` / `dotR` | 9 / 3.1 | 网点间距 / 半径 px |
| `offset` | [16, 12] | 色版最终错位 px |
| `offsetFrom` | [56, 38] | 色版落定前从多远收回来 |
| `plateLag` | 2 | 色版比黑版晚几帧 |
| `frames` | 15 | 砸下用的帧数(outQuad) |
| `s0` / `blur0` | 1.5 / 16 | 起始放大倍数 / 起始模糊 px |
| `rough` | 4 | 黑版边缘毛糙(位移 px) |
| `speckle` | 0.5 | 漏墨程度 0–1(0.5 = G6;0 基本没有白点;0.7 以上是做旧) |
| `blend` | `multiply` | 混合模式 |
| `still` | false | 不要入场(封面 / 静态排版) |
| `transformOrigin` | `30% 60%` | 砸下的锚点 |

`inkPrintTitleDuration(frames = 15, plateLag = 2)` = 色版也落定的帧数。demo:`FX-InkPrintTitle`。

## 规则

- 和 `block-sweep` 的色块、`magnifier-lens` 一起组成 G6 章节卡:网格纸 + 「01」套印 + 色块反白章节名 + 实物。色版和色块用同一种强调色。
- 一个画面只用一个套印大字,别和金属字、网点巨字(paper-desk-kit `HalftoneWord`)混用。
- 音效:落定那一帧给 `chapter-mark`(章节锚点)或 `rubber-stamp`(印章按在纸上)。

## 坑

- SVG 滤镜 id 用 `useId` 生成,同一画面放多个不会串。滤镜作用在字上,超大字号(>1000 px)渲染会慢一点。
- 噪声种子固定(seed 7 / 3),同参数每帧一样,不会闪。别改成逐帧变种子:漏墨点会跳,像故障。
- `blend: multiply` 在带 transform 的容器里只和同一容器里的东西混合(skill 的 references/pitfalls.md):把它和纸底放在同一层级,别包进另一个有 transform 的父层,否则纸纹透不出来。
