# wood-plank-impact · 牛皮纸木牌字卡(钩子核心)

参考片开场 0:03「3.7 万亿」镜头的可复用母版:多块撕纸毛边木牌横排砸入 + 引号包裹英文旁注 + 底部承接句。

## 导出

| 名称 | 说明 |
|---|---|
| `WoodPlank` | 单块木牌(spring 砸入) |
| `WoodPlankImpact` | 多块木牌成组 + 旁注 + 承接(组合用) |
| `KraftPaperBackground` | 牛皮纸纸纹底(配套 paper 主题,可选) |
| `DarkAmberBackground` | 暗底暖橙光辐射 + vignette(配套 dark-amber 主题,**v3 新增**) |
| `woodPlankImpactDuration(n, stagger, hold)` | 时长计算函数,默认 stagger=6 / hold=60 帧 |
| `DEFAULT_COLORS` | 牛皮纸色板常量(kraft/plank/ink/edge/orange) |
| `DARK_AMBER_COLORS` | v3 暗黑暖橙色板(bgNight/brandOrange/accentAmber/...) |
| `WoodPlankTheme` | `'paper' \| 'dark-amber'` 主题枚举 |

## 用法

```tsx
<AbsoluteFill>
  <KraftPaperBackground />
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
    <WoodPlankImpact
      planks={[{ text: "3.7" }, { text: "万" }, { text: "亿" }]}
      englishQuote='" 3.7 trillion "'
      caption="是苹果最高的市值"
      stagger={6}
    />
  </AbsoluteFill>
</AbsoluteFill>
```

## 关键 Props

- `planks: Array<{text, rotate?, fontSize?, tornSeed?}>` — 木牌文案与每块独立的旋转/字号
- `stagger` — 木牌间砸入间隔(帧),默认 6
- `englishQuote` — 顶部 Platypi 衬线粗斜旁注,如 `" 3.7 trillion "`
- `caption` — 底部白底圆角承接句
- 字体 `fontFamily` / `englishFont` / `captionFontFamily` — 全部走 props 默认 fallback `XiangcuiJixueSong → Songti SC → serif`
- 颜色 `bg` / `color` / `edge` — 牛皮纸暖棕系,可整体覆盖
- **🆕 `theme: 'paper' | 'dark-amber'`** — 主题切换,默认 `'paper'` 不破坏现有视频

## v3 dark-amber 主题(通用暗黑暖橙变体)

撤撕纸木牌容器,改 **暗底 + 暖橙金大字直接砸 + 描金边 + 暖橙光辐射圆扩散**。配套 `<DarkAmberBackground />` 全屏底使用。

```tsx
import { WoodPlankImpact, DarkAmberBackground } from "src/library/...";

<AbsoluteFill>
  <DarkAmberBackground />
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
    <WoodPlankImpact
      theme="dark-amber"
      planks={[{ text: "$699" }]}
      englishQuote='" Six Hundred Ninety-Nine Dollars "'
      caption="二零二四 · 最贵的别针"
      plankFontSize={240}
    />
  </AbsoluteFill>
</AbsoluteFill>
```

dark-amber 主题下:
- 字色自动用 `brandOrange #D97757`,描金边 `accentGold #C8932D`,外发光 `glowAmber rgba(232,160,74,0.32)`
- 砸入瞬间从字中心 radial 扩散暖橙光辐射圆(14 帧,opacity 0.55→0)
- englishQuote 颜色变为 `inkAmber #D4A87A` italic + 自带 textShadow 暖光晕
- caption 容器底变为 `rgba(42,31,21,0.85)` 深棕半透,描金边 inset stroke
- Demo:Studio EffectsLab `FX-WoodPlankImpact-DarkAmber`

## 截屏(变体 demo 静帧)

- `FX-WoodPlankImpact` (paper) — 三块木牌 "3.7 / 万 / 亿",牛皮纸底
- `FX-WoodPlankImpact-DarkAmber` (v3) — `$699` 大字直砸,暗底 + 暖橙金光晕辐射 + caption「二零二四 · 最贵的别针」

## 素材依赖

无 — 纯代码绘制。字体由调用方提前用 FontFace 加载。

## 已知坑

- **clip-path 撕纸毛边在 Studio 缩放预览下会因 subpixel 锯齿模糊**;静帧渲染正常,正片输出无影响。
- **木牌字号 ≥ 240 + 三块横排在 1080 宽下会溢出**,字号上限建议 220(已验证)。
- **入场 spring 默认 damping=12**,过高会"砸"得不脆,过低会震荡。改音效配合时按此基线调。
- **tornSeed 0-3** 共 4 种撕纸图案;同组木牌建议用不同 seed 增加随机感。
