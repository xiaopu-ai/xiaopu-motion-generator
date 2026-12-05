# ui-flythrough-3d · 暗场 UI 巡游

把整张产品 UI 当实体平面放进 3D 空间：极端透视特写起手 → 沿 shots 关键点推拉巡游 → 末镜摆正大定格。光扫逐区点亮（暗/亮双层 + 动画 mask + 扫光亮带），相机速度联动假运动模糊，接近摆正时微漂移自动收敛为零（让"摆正"成为干净的事件）。

- demo：`FX-UiFlythrough3D`（Lollipop 虚构糖果电商仪表盘，纯代码绘制，零素材）

## props

| prop | 说明 |
|---|---|
| `ui` / `src` | UI 来源二选一：代码绘制的 React 节点（优先，文字任意倍率锐利）或截图 staticFile 路径 |
| `uiW/uiH` | UI 设计稿尺寸，默认 1920×1080 |
| `shots` | `FlythroughShot[]`：`pose{u,v,zoom,rotX,rotY,rotZ}` + `travelFrames`（首镜忽略）+ `holdFrames`。u/v 为注视点在 UI 上的 0..1 坐标，zoom=1 时 UI 宽度铺满画布 |
| `baseBrightness` | 未点亮区亮度，默认 0.16 |
| `sweepAt/sweepFrames/sweepAngle` | 光扫起始帧/时长/方向，默认 2 / 34 / 115° |
| `accent` | 扫光带色调，默认暖白 |
| `motionBlur` | 速度联动模糊（上限 20px），默认开 |
| `sfx` | 每镜到位 tick、末镜 impact；正片传 `false` |

## 时长

`uiFlythrough3DDuration(shots, {tailFrames=16})` = Σ(travel+hold) + tail。

## 设计建议（来自参考片拆解）

- 末镜务必 rot 全 0 + zoom ≈0.95 的大定格，且 hold 给足（≥50 帧）——全片只摆正这一次。
- 特写镜 zoom 2.3–3.0、复合倾角（rotX+rotY+rotZ 都给值）最有"实体物件"感。
- travel 34–46 帧配合 hold 12–26 帧，快慢交替；卡点对齐 ≈1.75s 重音周期。

## 坑

- **`ui` 是 React 节点，不能放 Composition 的 `defaultProps`**（CLI 渲染会 JSON 序列化报 React #31），必须包一层 demo/wrapper 组件再注册（见 index.tsx 的 `UiFlythroughDemo`）。
- 截图模式内部已设 `maxWidth:"none"`（Tailwind preflight 坑）；截图 ≥1600px 宽，特写镜 zoom 别超过截图原始分辨率允许的倍率。
- `travelFrames` 至少 1（关键帧时间表必须严格递增）；`holdFrames:0` 不会生成重复关键帧。
- 代码绘制 UI 时遵守内容铁律：同组并列模块行数一致、数字用 `tabular-nums`。
