# kinetic-text-stack · 暗底大字观点堆叠

大字观点逐行砸入（scale 1.55→1 + 模糊→清晰 + 投影收紧）并**停留在画面上堆叠**，重点词强调色，每行背后可挂半透明英文装饰词，每行入场一记 impact。与锚点闪切（单点反复）相对，这是"观点罗列"语法。


## 用法

```tsx
<KineticTextStack
  lines={[
    { text: "一波人说他心眼小", emphasis: "心眼小", ghost: "petty grudge" },
    { text: "另一波说他没事找事", emphasis: "没事找事" },
  ]}
/>
// 时长：kineticStackDuration(lines, { fps, bpm, tailFrames })
// 正片中用调暗的实拍 b-roll 当底：
<KineticTextStack lines={...}>
  <AbsoluteFill style={{ filter: "brightness(0.15)" }}>
    <OffthreadVideo src={staticFile("<项目>/broll/xxx.mp4")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
  </AbsoluteFill>
</KineticTextStack>
```

| prop | 默认 | 说明 |
|---|---|---|
| `lines` | 必填 | `atFrame` 缺省按 2 拍/行自动排；`emphasis` 是 text 的子串 |
| `accent` | #E5392E | 强调色（参考片为红） |
| `fontSize` | 92 | 行多时调小，行与行间距随动 |
| `children` | 内置暗渐变 | 背景层，b-roll 务必先调暗（≤20% 亮度），字才压得住 |
| `sfxImpact` | library/sfx/impact.wav | `false` 关闭 |

## 注意

- 行数 ≤4 为宜，再多字号缩小气势就没了；超过就拆两屏。
- `emphasis` 找不到子串时整行白字（不报错），检查别名/标点差异。
- b-roll 素材写入项目 `SHOTLIST.md`（免版权库 + 记录来源）。
