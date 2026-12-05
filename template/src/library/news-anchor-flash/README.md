# news-anchor-flash · 新闻截图锚点闪切

多张含同一关键词的截图按加速节奏硬切（整拍→×1/1.3→最快4帧），关键词通过"平移+缩放归一化"钉在画布锚点不动；右上角计数器累加；最后一张定格：高亮框 pop + 四周压暗 + 缓慢推近。音效三层：每切咔哒（音调渐升）、加速段 riser、定格 impact。


## 用法

```tsx
import { NewsAnchorFlash, anchorFlashDuration } from ".../src/library/news-anchor-flash/NewsAnchorFlash";

<NewsAnchorFlash shots={SHOTS} />                      // 独立成段
<NewsAnchorFlash shots={SHOTS} startFrame={120} sfx={false} />  // 嵌正片、关音效
// Composition 时长：anchorFlashDuration(SHOTS.length, { fps, bpm, holdFrames })
```

| prop | 默认 | 说明 |
|---|---|---|
| `shots` | 必填 | `AnchorShot[]`，播放顺序=数组顺序（建议：大字开场→小字快闪→最大字定格） |
| `anchor` | 画布正中, w:150 | 关键词落点与统一宽度；w 越大越冲击但小字截图放大会发虚（≤5 倍） |
| `holdFrames` | 75 | 定格时长 |
| `bpm` | 120 | 首切为整拍，对齐 BGM |
| `accent` | #2563EB | 高亮框/计数器颜色 |
| `counterLabel` | 提及 | 计数器前缀文案 |
| `sfx` | library/sfx 三件套 | 传 `false` 关闭（正片已有 BGM 卡点时） |

## 素材规格

截图包 + 包围盒 JSON。素材需求写入项目 `SHOTLIST.md`；JSON 先例：。要点：

- 8–13 张不同媒体、1920×1080 视口、deviceScaleFactor 1，**不裁浏览器框**（真实感来源）。
- `box` 必须是精确可见的锚定词包围盒；首张和定格张选大字版（box.w ≥ 60px）。

## 坑（都踩过）

1. **Tailwind v4 preflight 给 img 加 `max-width:100%`**——母版已用 `maxWidth:"none"` 解除，改代码别删。
2. 小字截图（box.w ≈ 30px）放大 5 倍就发虚，闪 4 帧能接受，**定格张绝不可用小字版**。
3. 关键词靠近页面边缘时截图盖不满画布——母版已用"同图模糊填充"打底，无需处理。
4. 数据顺序即播放顺序，组件不排序。
