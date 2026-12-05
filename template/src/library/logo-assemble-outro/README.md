# logo-assemble-outro · 碎片聚合 logo 收尾

上一镜画面模糊压暗退为背景，logo 碎片从四周（黄金角分布 + 交替旋向，确定性无随机）spring 飞入逐片归位，字标从图标后滑出，整组居中定格。任何片子的品牌收尾，与开场呼应。

- demo：`FX-LogoAssembleOutro`（Lollipop 标志拆 5 片 + 模糊版 Lollipop 仪表盘做背景）

## props

| prop | 说明 |
|---|---|
| `pieces` | React 节点数组，每片在 `markW×markH` 盒内按**归位后姿态**绝对定位；数组顺序 = 入场顺序 = 叠放顺序 |
| `markW/markH` | 标志盒尺寸，默认 240×280 |
| `wordmark/wordmarkSize/wordmarkColor` | 字标文案/字号(默认110)/颜色 |
| `bg` / `bgSrc` | 背景：上一镜画面节点或截图路径；都缺省用内置暗渐变 |
| `bgBlur/bgDim` | 背景终态模糊 18px / 亮度 0.32 |
| `stagger` | 碎片入场间隔，默认 4 帧 |
| `sfx` | 每片 tick + 字标锁定 impact；正片传 `false` |

## 时长

`logoAssembleOutroDuration(pieceCount, {stagger, holdFrames})`。

## 坑

- **`pieces`/`bg` 是 React 节点 → 不能放 Composition 的 `defaultProps`**（CLI 渲染 JSON 序列化报 React #31），注册 demo 必须包 wrapper（见 index.tsx `LogoOutroDemo`）。
- 字标宽度按 `字符数×字号×0.55` 估算用于整组居中；全大写或特宽字体时目检微调 `wordmarkSize` 或字间距。
- 正片接上一镜时，把上一镜组件原样传给 `bg`（或末帧截图传 `bgSrc`），开头 14 帧的模糊压暗渐变会做无缝交接。
- logo 素材需要分片版 SVG/分层导出；单个整体 logo 退化为 `pieces=[整标]` 一片飞入也成立。
