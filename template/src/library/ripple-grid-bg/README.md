# ripple-grid-bg · 暗场涟漪网格背景

移植自 Eagle React Bits · Backgrounds · **RippleGrid**(reactbits.dev/backgrounds/ripple-grid,MIT,仓库 DavidHDev/react-bits)。原版基于 `ogl` + `requestAnimationFrame` 真实时间驱动 + 鼠标交互;本母版**去掉鼠标交互**,纯 GLSL fragment shader 生成(画面只由 `iTime` 决定,无状态积累),裸 WebGL2 实现(不引入 `ogl` 依赖),`iTime` 改为 `frame / cyclePeriodInFrames * 2π`,同一帧渲两次结果完全一致。

## 用法

```tsx
<AbsoluteFill style={{ backgroundColor: "#1A1410" }}>
  <RippleGridBg gridColor="#E8A04A" opacity={0.5} />
  {/* 前景内容 */}
</AbsoluteFill>
```

## Props

| Prop | 默认值 | 说明 |
|---|---|---|
| `gridColor` | `#E8A04A`(dark-amber 主题 accentAmber) | 网格线条颜色 |
| `rippleIntensity` | 0.04 | 涟漪扭曲强度 |
| `gridSize` | 8 | 网格密度 |
| `gridThickness` | 22 | 线条粗细(越大线越细) |
| `fadeDistance` | 1.6 | 边缘淡出距离 |
| `vignetteStrength` | 2.2 | 暗角强度 |
| `glowIntensity` | 0.12 | 发光强度 |
| `opacity` | 0.55 | 整体不透明度(建议 ≤0.6,避免盖过前景文字) |
| `gridRotation` | 0 | 网格旋转角度(度) |
| `cyclePeriodInFrames` | 240(@30fps=8秒) | 涟漪一个周期用多少帧,越大越慢 |

## 渲染要求

🔴 **含 WebGL,渲染必须加 `--gl=angle`**,出静帧和整片渲染都加。

## 已知坑

- 固定 `dpr=2`,不依赖 `window.devicePixelRatio`(远程渲染环境这个值不确定,写死才能保证确定性)
- WebGL2 上下文创建失败会直接跳过渲染(不 throw),画面留空;如果发现整段背景空白,先查是否 `--gl=angle` 没生效
- 无鼠标交互(移除了原版的 `mouseInteraction`),纯粹靠 `frame` 驱动,适合做整段氛围底而非交互演示

##记录

静态网格图不够动感,先查 Eagle 动效参考库(React Bits · Backgrounds 子夹,45 个候选),命中 RippleGrid 后移植上架,未走代码从零硬造。
