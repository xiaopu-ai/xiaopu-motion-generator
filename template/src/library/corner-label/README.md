# corner-label · 撕纸边双语角标(常驻装饰)

参考片风格的"当前在哪一节"标识:撕纸边小卡固定在画面任一角,中文 + 中文小标题对应的 Title Case 英文两行。整段镜头都在,作为章节锚点装饰。

## 导出

| 名称 | 说明 |
|---|---|
| `CornerLabel` | 单组件,通过 `corner` props 切换四个角位置 |

## 用法

```tsx
<AbsoluteFill>
  {/* 你的镜头内容 */}
  <CornerLabel zh="钩子" en="Hook" corner="tl" />
</AbsoluteFill>
```

整个 5 节切换示例:

```tsx
{secNum === 0 && <CornerLabel zh="钩子" en="Hook" />}
{secNum === 1 && <CornerLabel zh="手册全景" en="Playbook Overview" />}
{secNum === 2 && <CornerLabel zh="创意阶段" en="Idea Stage" />}
{secNum === 3 && <CornerLabel zh="MVP 阶段" en="MVP Stage" />}
{secNum === 4 && <CornerLabel zh="发布 & 规模化" en="Launch & Scale" />}
{secNum === 5 && <CornerLabel zh="收尾" en="Wrap-up" />}
```

## 关键 Props

- `zh` / `en` — 中英双语
- `corner: "tl" | "tr" | "bl" | "br"` — 默认 `tl` 左上
- `offset` — 距画面边偏移,默认 60px
- `rotate` — 微旋转,默认 -2°(增加手贴感)
- `startAt` — 入场偏移帧
- 字体 / 颜色全 props 带默认值
- **🆕 `theme: 'paper' | 'dark-amber'`** — 主题切换,默认 `'paper'` 不破坏现有视频

## v3 dark-amber 主题(通用暗黑暖橙变体)

撤撕纸 clip-path,改 **暗底胶囊 `bg-card #2A1F15` + accent-amber 字 + 暖橙光晕边框 + accent-gold 1.5px inset stroke**。中英双行:中文 `inkCream` 主色,英文 `accentAmber` italic 副色。配合 `<DarkAmberBackground />`(从 wood-plank-impact 导出) 使用。

```tsx
import { CornerLabel } from "src/library/corner-label/CornerLabel";
import { DarkAmberBackground } from "src/library/wood-plank-impact/WoodPlankImpact";

<AbsoluteFill>
  <DarkAmberBackground />
  <CornerLabel theme="dark-amber" zh="手册 · 第二章" en="Chapter 2 MVP" corner="tr" />
</AbsoluteFill>
```

dark-amber 主题下:
- 撤撕纸毛边 clipPath,改 `borderRadius: 10` 胶囊
- boxShadow 三层:外暖橙阴影 + glow-amber 光晕边 + accent-gold inset stroke
- 中文 textShadow `0 0 12px glowAmber` 轻发光
- 英文颜色 `accentAmber` + italic + opacity 0.92
- Demo:Studio EffectsLab `FX-CornerLabel-DarkAmber`

## 截屏(变体 demo 静帧)

- `FX-CornerLabel` (paper) — 四角各贴一张牛皮纸撕纸标签,牛皮纸底
- `FX-CornerLabel-DarkAmber` (v3) — 四角各贴一张暗底胶囊标签,暖橙光晕边

## 素材依赖

无 — 纯代码绘制。字体走 props。

## 已知坑

- **clip-path 在 1.5px 描边下,撕纸毛边边缘会"咬到"内描边**;增加 padding 或减小 inset shadow 厚度可缓解(默认 3px 已是平衡值)。
- **rotate 过大(±5°+)会让"挂在角"的感觉变成"飘起来"**,保持 ±1~3° 最自然。
- **不要叠在牛皮纸底之外**(深色背景上撕纸边会失真) — 镜头底色必须是牛皮纸暖棕系。
