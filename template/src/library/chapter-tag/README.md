# chapter-tag · 章节标签

参考 vlog 拆解里的做法。左上角常驻的章节标识:竖条 + 「01.章节名」+ 宽字距英文副行,整章都在,换章时换文案。和 corner-label(撕纸边做旧风)是两种风格。

## 用法

```tsx
import { ChapterTag } from "src/library/chapter-tag/ChapterTag";

<ChapterTag index="01" title="打造知识管理 Agent" subtitle="AI-powered knowledge management agent" startAt={10} exitAt={900} />
```

| Prop | 默认 | 说明 |
|---|---|---|
| `index` / `title` / `subtitle` | — | 序号(可省)、中文标题、英文副行 |
| `startAt` / `exitAt` | 0 / 不退场 | 入场 8 帧(竖条长出 + 文字左移淡入),退场淡出 6 帧 |
| `x` / `y` | 64 / 44 | 左上角位置(参考片约 x 3.5%、y 4%) |
| `titleSize` / `subtitleSize` | 38 / 15 | 1920 画幅下的字号 |
| `color` / `barColor` | 白 | 字色、竖条色 |
| `fontFamily` / `subtitleFontFamily` | 圆体 / Quicksand 栈 | **项目里要用 FontFace 加载真字体**,默认栈只是兜底 |

`chapterTagEnterDuration` = 8。demo:`FX-ChapterTag`。

## 经验

- 章节标签和录屏底板(screen-stage)一起用最像参考片:底板 + 窗口 + 左上标签。
- 标题别太长(一行放得下),不折行。
