# chapter-card · 全屏木牌章节卡

参考片编年体核心结构:全屏牛皮纸底 + 中央大木牌(画面 66% 宽) + 中文章节名 + 引号包裹英文对照,顶部可加 `01 / 04` 章节角注。stagger 砸入 + hold + exit 三段动画。

## 导出

| 名称 | 说明 |
|---|---|
| `ChapterCard` | 全屏章节卡组件 |
| `chapterCardDuration(holdFrames, exitFrames)` | 时长计算,默认 hold=60 / exit=14 帧 |

## 用法

```tsx
<Series>
  <Series.Sequence durationInFrames={chapterCardDuration(60)}>
    <ChapterCard
      zh="第1章 创意阶段"
      en="Idea Stage"
      badge="01 / 04"
      holdFrames={60}
    />
  </Series.Sequence>
  {/* 后续幕 */}
</Series>
```

## 关键 Props

- `zh` — 中文章节名(必填)
- `en` — 英文对照(可选,引号会自动加)
- `badge` — 顶部角注(如 "01 / 04")
- `holdFrames` — 入场后停留时长,默认 60(2s @ 30fps)
- `plankWidthRatio` — 牌宽占屏比,默认 0.66
- 字体 / 颜色 / 旋转角 全走 props 带默认值
- **🆕 `theme: 'paper' | 'dark-amber'`** — 主题切换,默认 `'paper'` 不破坏现有视频

## v3 dark-amber 主题(通用暗黑暖橙变体)

撤底纹噪点 + 撤撕纸大木牌容器,改 **全屏 bg-night `#1A1410` + 暖橙光从左上 45° 辐射 + vignette 四角暗角 + 中文 ink-cream 大字直接显(带 32px+64px 双层 glow)+ 英文 brand-orange italic**。

```tsx
<ChapterCard
  theme="dark-amber"
  zh="现身说法"
  en="Eat My Own Dog Food"
  badge="Chapter 2 · Founder's Confessional"
  holdFrames={60}
  zhFontSize={140}
  enFontSize={56}
  badgeFontSize={32}
  plankWidthRatio={0.8}
/>
```

dark-amber 主题下:
- 背景由 `kraft` 转为 `bgNight`,撤 `paperTexture` SVG 噪点
- 上层叠两层 radial-gradient:左上 25% 22% 暖橙光辐射 + 中央 vignette 到 `bgDeep` 暗角
- 中文 textShadow 三层:`0 0 32px glowAmber` + `0 0 64px glowAmber` + `0 6px 18px rgba(0,0,0,0.6)` 立体感
- 英文颜色变为 `brandOrange #D97757` italic + 自带暖光晕
- badge 顶部颜色 `inkAmber #D4A87A` + textShadow 暖光
- Demo:Studio EffectsLab `FX-ChapterCard-DarkAmber`

## 截屏(变体 demo 静帧)

- `FX-ChapterCard` (paper) — 全屏牛皮纸 + 撕纸大木牌「第1章 创意阶段」
- `FX-ChapterCard-DarkAmber` (v3) — 全屏暗底 + 左上 45° 暖橙光打下 + 「现身说法 / Eat My Own Dog Food」中央悬浮

## 素材依赖

无 — 纯代码绘制。字体走 props。

## 已知坑

- **SVG filter id 用 zh 拼接** 避免多张卡同帧时 id 冲突 (`chapterPaperNoise-${zh}`)。若同帧出现两张同名章节,需手动加 suffix。
- **plankWidthRatio > 0.8** 在 1080 宽下会让木牌字溢出 — 长章节名建议拆两行或缩字号。
- **入场 + 退出双 spring** 各自独立 damping,改节奏时记得两段都调。
- **paperTexture=true 在低端机器渲染有 SVG filter 性能开销**,demo 多张同屏建议关闭。

## InkGridChapter · 网格纸油墨章节卡

`InkGridChapter.tsx`，demo `FX-ChapterCard-InkGrid`。讲解类默认用这一版章节卡。画面构成：网格纸加窗影；油墨黑版和网点色版错位套印的大号编号砸下（ink-print-title）；色块从章节名后面扫出（block-sweep）；英文斜体小标加一条发丝线；右下角可以压一件道具。

```tsx
import { InkGridChapter, inkChapterCamera, inkGridChapterDuration, INK_CHAPTER_LAND } from "src/library/chapter-card/InkGridChapter";

<InkGridChapter at={cut - 4} num="04" title="离 AGI 多远" en="How far to AGI" accent="#2D5BDB"
  prop={{ src: "library/props/hourglass.webp", x: 1370, y: 560, w: 360, rot: -8 }} />
```

| Prop | 默认 | 说明 |
|---|---|---|
| `at` | — | 编号开始砸的帧，可以比切点早几帧，这样切进来那一帧就有东西 |
| `num` / `title` / `en` | — | 编号（两位）、章节名、英文副标 |
| `accent` | `#2D5BDB` | 本片唯一的强调色：网点色版和章节名色块都用它 |
| `prop` | 无 | 右下角道具：`src` 是 staticFile 路径；落下用 14 帧，带重投影 |
| `numPos` / `numSize` / `titlePos` / `titleSize` | [150,170] / 760 / [830,360] / 124 | 版式 |
| `children` | — | 跟着同一个机位走的附加层（贴纸、一排 Logo） |

机位 `inkChapterCamera(f, at)`：切进来时带着前一镜的冲势，16 帧内从 1.2 倍落到 1.0（Easing.out exp）；编号落定那一帧（`at + INK_CHAPTER_LAND` = 9）轻震一下，振幅 7 px、3 帧衰减；之后在 104 帧里慢推 4.5%。用户说换章「停顿非常生硬」「没有开幕的感觉」，所以定了这套写法：
- 前一镜最后 9 帧加速推近 1.28 倍，加 4 px 模糊，「冲进」章节卡（调用方自己做， 的 `Main.tsx` 里叫 `EXIT_PUSH`）；
- 换章停顿 ≤0.6 s，章节名至少停 1.5 s（`inkGridChapterDuration(hold=45)`）；
- 口播没有念章节名时，配一句提问式口播把它说出来；
- 声音照 05-audio：上扬 0.5–0.8 s 冲到编号落定那一帧的重击，配乐在同一帧换首拍。

坑：编号要把墨色收干净（`speckle` 0.15、套印错位 [9, 7]）。实测原来的噪点加大错位「标题有点模糊」，像重影。
