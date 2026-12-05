# app-wall · 一面真实界面墙整体退到后台

「所有软件界面后置，不是让你把所有页面都做破碎拆分」「那几个页面都是残片」「没必要再拉箭头去关联」。因此  定了：「退到后台」= 整面墙完整地往景深推、压暗、虚化。

demo：`FX-AppWall`。界面墙由库里的 demo 截图和库里代码画的界面（聊天窗口、月历、榜单、锁屏、待办）组成，列与列反向慢漂 → 输入框浮起、墙压暗一档 → 整面墙往景深退 → 只剩亮着的输入框，下方三个进度胶囊翻状态。

## 用法

```tsx
import { AppWall, appWallPeak, type WallColumn } from "src/library/app-wall";

const columns: WallColumn[] = [
  { top: -140, cards: [
    { key: "a", src: "proj/apps/taobao-home.png", size: [3200, 2000], crop: [150, 190, 1450, 940], blur: [[1180, 890, 390, 225]] },
    { key: "b", node: <MonthCalendar w={1180} h={760} year={2026} month={9} />, nodeSize: [1180, 760] },
  ] },
  // …5 列,每列铺到 1080 + 200 以上
];
<AppWall columns={columns} focusAt={F - 6} backAt={B} origin={{ x: 960, y: 480 }}>
  <ChatInput x={960} y={480} … />   {/* 前景:不跟墙走 */}
</AppWall>
// 呼啸音效的峰对 appWallPeak(B)
```

| Prop | 默认 | 说明 |
|---|---|---|
| `columns` | — | `{top, drift?, cards}[]`：`top` 是第一张卡的顶边，列与列要错开；`drift` 取 1 / −1，不写时奇偶列交替。卡片有两种：截图写 `src` + `size`（原图宽高）+ `crop`（露出哪块，原图像素）+ `blur`（要糊掉的区域）；代码界面写 `node` + `nodeSize`（排版尺寸，超出部分裁掉）。卡宽 = 列宽，高按比例算 |
| `gap` / `radius` / `cardShadow` | 24 / 12 / 细两层投影 | 瀑布流的间距、圆角、投影 |
| `drift` / `driftFrom` | 0.45 px/帧 / 0 | 列漂移速度。墙开始后退后 36 帧内缓到 0 |
| `focusAt` | 无 | 前景主体浮起，墙在 16 帧内先压暗到 `preDim`（0.36） |
| `backAt` / `backDur` | — / 40 | 墙开始后退 / 后退主动作的帧数，缓动 bezier(.5,0,.2,1) |
| `origin` | (960, 480) | 墙缩向的点（前景主体中心） |
| `persp` / `zEnd` / `creep` / `tilt` | 1800 / −1200 / 3 / [9, −5] | 退到的投影缩放 ≈ 0.6；到位后每帧继续往远处退 3（速度从主动作平滑接过来）；到位时的倾斜角度 |
| `backDim` / `blur` | 0.32 / 3.2 px | 后退过程中继续压暗多少（在 preDim 上叠加）；屏幕上的虚化量 |
| `wallBg` / `behind` / `vignette` | 纸桌 / 纸桌压成夜色 / true | 墙里的底 / 墙后面露出来的底 / 退开后四周压暗角 |

另外导出：`appWallState(f, opts)`，返回 `p`、`z`、`s`、`dim`、`blur`，给别的层对位用；`appWallPeak(backAt, backDur)` 是后退最快的那一帧；`appWallDuration(backAt, backDur, hold=60)`。

## 素材规格

- 用观众熟悉的真实软件界面：官网首屏截图（dpr 2）或厂商发布的官方客户端截图（App Store 截图里的窗口）。不画仿冒界面。每张卡要完整，不切残片。
- 上屏前按  过一遍：二维码、电话、地图、真人照片（用 `blur` 糊掉）、下载按钮、促销价、站外平台露出。 的做法见它的 `assets/apps/SOURCES.md`（截图时用 CSS 隐藏弹窗和浮层，不事后改图）。
- 每列要铺到 1080 + |top| + 漂移量以上（demo 每列 5–6 张），否则墙后退时底边会露出空纸。

## 坑

- 图片要按版面尺寸直接铺（width / height），不要用 transform 缩放原图。超大图（3800 宽的 RGBA）在高并发渲染时，缩小采样会帧间不一致（会闪）。 遇到过这个问题，换成 2048 宽的图后解决。
- 虚化写在不带变换的内层，局部模糊 = 屏幕上的模糊 ÷ 缩放。墙本身带 3D transform，别再往里面加 mix-blend-mode。
- 代码界面卡（`node`）会和墙一起被缩放、虚化，里面不要放 `<Audio>`。
