# pip-demo · 圆形画中画演示

边讲边演示:左侧圆形口播画中画 + 中央手机(或窗口)里放录屏 + 背后一张虚化的环境照片。参考片里接在"实拍点 App 图标 → zoom blur"之后。

## 用法

```tsx
import { PipDemo } from "src/library/pip-demo/PipDemo";

<PipDemo
  background={<Img src={staticFile("<slug>/room.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
  pip={<OffthreadVideo src={staticFile("<slug>/proxy/A05.mp4")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
  screen={<OffthreadVideo src={staticFile("<slug>/proxy/sim01.mp4")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
  enterAt={0}
/>
```

| Prop | 默认 | 说明 |
|---|---|---|
| `pip` / `screen` / `background` | — | 三个插槽:圆形口播、设备屏幕、背景(会被模糊 + 压暗) |
| `device` | phone | `phone`(带边框和灵动岛)或 `window`(白底圆角窗口) |
| `pipDiameter` / `pipX` / `pipY` | 290 / 300 / 500 | 画中画尺寸和中心位置(参考片直径约 26% 画高) |
| `phoneWidth` / `phoneHeight` | 372 / 806 | 手机屏幕尺寸;`windowWidth` / `windowHeight` 给 window 用 |
| `bgBlur` / `bgDim` | 16 / 0.08 | 背景模糊和压暗 |
| `enterAt` / `exitAt` | 0 / 不退场 | 画中画轻弹 10 帧,4 帧后设备淡入上浮 14 帧 |

`pipDemoEnterDuration` = 18。demo:`FX-PipDemo`(全部代码绘制的占位)。

## 经验

- 画中画里的口播要单独拍(或从主机位裁),人脸居中;圆形会裁掉四角。
- 模拟器录屏比例要和手机屏幕一致(iPhone 约 0.46),否则 cover 会裁掉上下。
