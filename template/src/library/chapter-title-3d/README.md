# chapter-title-3d · 章节预告 3D 金属字

暗调氛围背景模糊起幅（blur 16→0）渐清晰，章节词以 3D 金属质感（金色渐变 + perspective 微转 + 悬浮微漂）逐拍弹出、错落悬浮，强调项（默认末项）红色金属渐变 + riser→impact 收尾。这是"内容结构预告"镜头——把后续分几层讲做成视觉钩子。


## 用法

```tsx
<ChapterTitle3D
  items={["第一层", "第二层", "第三层", "第四层"]}
  ghosts={["the first layer", "...", "...", "the final loop"]}
  bgSrc="<项目>/gen/chapter_bg_01.png"   // 可缺省，缺省用内置暗渐变
/>
// 时长：chapterTitle3DDuration(items.length, { fps, bpm, tailFrames })
```

| prop | 默认 | 说明 |
|---|---|---|
| `items` | 必填 | ≤4 个为宜（内置 4 个错落槽位 + 1 个兜底中心位） |
| `ghosts` | 无 | 每词背后的英文装饰，长度与 items 对齐 |
| `emphasisIndex` | 末项 | 强调色项 |
| `bgSrc` | 内置暗渐变 | 氛围背景图：**中心 60% 必须留空**、暗调、无文字 |
| `accent` | #E5392E | 强调色 |

## 注意

- **字必须代码画**（逐个卡点入场 + 悬浮微漂），背景只管氛围——背景图里不要任何文字。
- 金属感字体用宋体系（Songti SC）衬线才像；默认字体栈已配，别换无衬线。
- 背景图会被 `brightness(0.7)` 压暗 + 暗角，素材本身别太亮。
