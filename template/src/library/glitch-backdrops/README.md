# glitch-backdrops · 赛博/终端风背景层

两款全屏背景，叠最底当氛围层：

- **FaultyTerminalBg**：CRT 扫线 + 字符噪点（暗底终端，缓慢下移的亮带模拟阴极射线）
- **LetterGlitchBg**：低密度字符网格闪变（暗灰底，少数字符偶发亮红/绿）

伪随机用 `Math.sin` 不用 `Math.random`（确定性渲染，远程渲染像素一致）。尺寸读 `useVideoConfig`，自适配任意画布。

出处：Eagle「动效参考」React Bits FaultyTerminal / LetterGlitch 源码改写（ Hook 段验证版）。

## 用法

```tsx
import { FaultyTerminalBg, LetterGlitchBg } from "src/library/glitch-backdrops/GlitchBackdrops";

// Hook 段：终端 CRT 背景 + 前景文字
<AbsoluteFill>
  <FaultyTerminalBg intensity={1} />
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <SplitChars text="LOOP ENGINEER" />
  </AbsoluteFill>
</AbsoluteFill>

// 质疑段：字符网格背景
<LetterGlitchBg intensity={0.8} hotColor="#E5392E" />
```

## props（共通）

| prop | 默认 | 说明 |
|---|---|---|
| `intensity` | 1 | 整体不透明度倍率 0~1 |
| `bg` | `#07090F` | 底色 |
| `fontFamily` | SF Mono | |
| `cell` | 56 / 88 | 字符格大小（越小越密，性能开销越高） |
| `density` | 0.12 / 0.3 | 字符稀疏度阈值（0~1，越大越密） |
| `glyphs` | `"01<>/\\..."` / `"ABC...#$%&"` | 字符池 |
| `fontSize` | 26 / 34 | |

FaultyTerminalBg 独有：`glyphColor`（默认绿）。
LetterGlitchBg 独有：`baseColor` / `hotColor` / `coolColor`（默认暗灰 / 红 / 绿）。

## 时长

无固定 duration——背景层按调用方 Composition 时长跟随。

## 坑

- `cell` 设小于 30 + density 拉高 会产生 ~3000 个 span 节点，4K 渲染卡。建议 1080p 维持默认 56/88。
- 接前景文字时务必再叠一层 `vignette` 暗角 + `0.3-0.5` 黑色蒙版，否则字符背景会跟前景字打架。
- 🔴 不要用 Math.random（每帧重渲会闪烁不一致）；母版用 `Math.sin(seed)` 确定性。

## 素材依赖

无。纯代码绘制。
