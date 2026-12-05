# floating-caption · 人物旁双语标签 + 手绘圈注

口播画面里,把身份、选项、关键词放在人物胸口或脸两侧的空白处:中文在上(粗体、宽字距),英文在下;可选一个手绘椭圆把某个词圈出来。画面不切走也有变化。

## 用法

```tsx
import { FloatingCaption } from "src/library/floating-caption/FloatingCaption";

// 胸前身份标签,40 帧时圈住英文末尾的词
<FloatingCaption zh="企业传讯" en="Corporate communication analyst" x={960} y={690} startAt={8}
  circle={{ at: 40, cx: 146, cy: 72, rx: 60, ry: 24 }} />

// 脸两侧两个选项
<FloatingCaption zh="转工" en="make a career move" x={560} y={420} startAt={0} />
<FloatingCaption zh="念书" en="for further study" x={1360} y={420} startAt={0} />
```

| Prop | 默认 | 说明 |
|---|---|---|
| `zh` / `en` | — | 中文 / 英文,都可省其一 |
| `x` / `y` / `align` | — / — / center | 锚点是文字块顶边的中点(left / right 时为顶边左 / 右端) |
| `startAt` / `exitAt` | 0 / 不退场 | 入场 5 帧(淡入 + 模糊 6→0),退场 6 帧 |
| `zhSize` / `enSize` / `zhSpacing` | 40 / 22 / 0.5em | 字号和中文字距 |
| `circle` | 无 | `{ at, cx, cy, rx, ry, frames=12, color, width=3, seed }`,中心相对锚点;路径从右上起笔逆时针多画一截、带轻微抖动,和起笔交叉 |
| `zhFont` / `enFont` | 思源黑体 / Jost 栈 | 项目里用 FontFace 加载真字体 |

`floatingCaptionEnterDuration(circleFrames)` = 5 + 圈注帧数。demo:`FX-FloatingCaption`。

## 经验

- 圈注位置按"成片像素"手调:先渲一张静帧量出目标词的中心和宽度,再填 `cx / cy / rx`(rx 约为词宽一半)。
- 放在人物身上时,确认不挡脸、不压字幕;背景亮的地方靠 textShadow 撑不住,换位置。
