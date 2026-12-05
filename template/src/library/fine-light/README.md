# fine-light · 细光语言

起因：v5 开场用了渐变方块图标 + 带重力的火花 + 大团模糊光晕，被评价"过时、低级"；v6 换成这套细光后通过。凡是"苹果发布会级"的产品片、暗场科技风镜头，光效默认用这一套。

**原则**：光要有明确的形状和出处（从哪儿亮、往哪儿走），白色芯 + 窄彩色余光；克制数量；一律帧驱动。**不用**：大团 `blur` 光斑、径向渐变大光晕、带重力的火花、扩散圆环、闪白。

## 组件

```tsx
import { Point, Glint, Streak, Motes, EdgeRun, Trail, AURORA_STOPS } from "src/library/fine-light/FineLight";
```

| 组件 | 用途 | 关键 props |
|---|---|---|
| `Point` | 会动的光点（光球、描光的光头） | `x y color r a`；`stretch rot` 按速度沿运动方向拉长 |
| `Glint` | 十字星芒：撞击、落点、点亮的瞬间 | `g at` 触发；`size`（1 ≈ 横向半长 150px）、`life` 默认 14 帧 |
| `Streak` | 横向细光线（变形镜头式）：落版、面板落下、提醒弹出 | `w` 初始半宽、`grow` 每帧展开、`band` 自定义余光渐变（如品牌极光） |
| `Motes` | 少量光尘：落点后向外飘、减速、熄灭 | `n` 默认 9、`spread`、`flat` 纵向压扁、`seed` 必填保证确定性 |
| `EdgeRun` | 两个光点从圆角矩形底边正中向两侧跑，身后留细亮边（刘海 / 提醒条 / 卡片） | 放进目标元素的同一坐标系，`w h r` 与元素一致；`p` 0→1；`lit` 已点亮边亮度 |
| `Trail` | 光点的细拖尾，按轨迹函数回溯采样、线段收尖 | `path(g)` 返回坐标或 null；`n step width` |

- 时长：`fineLightDuration("glint" | "streak" | "motes")` 返回默认寿命（帧）。
- demo：`FX-FineLight`（描边点亮 → 光点弹跳落地 → 横向细光）。

## 搭配经验（TO-DO Panel 实测）

- **开场"关灯"**：光效段先把背景压暗（深色半透明层 0.6–0.8），面板 / 主画面出现时再撤掉，光才显得亮。
- **彩色光要有来源**：例如刘海底边亮起一小段模块色（44px × 3px 的光条）+ 下方一小片窄光锥（径向渐变，别用硬边梯形）。
- **拖尾别太长**：高速运动时 8 段 × 0.6 帧足够，太长会像多出一条线。
- 配 `@remotion/motion-blur` 的 `CameraMotionBlur`（shutterAngle 180、samples 8）后，高速光点自然成光条。

## 坑

- 这些组件用 `position:absolute` 且以 `(x,y)` 为中心，父容器要有定位。
- 放在带 `transform` 的容器里时，`mix-blend-mode` 只和同容器内元素混合，所以组件本身不依赖混合模式。
