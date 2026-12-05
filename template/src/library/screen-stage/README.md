# screen-stage · 录屏底板舞台

录屏和截图从不裸铺满屏:垫一张方格纸或渐变底板,窗口居中偏上、圆角 + 柔投影,下方留出字幕区。切进来先亮 1–2 帧空底板,窗口再淡入放大。

## 用法

```tsx
import { ScreenStage } from "src/library/screen-stage/ScreenStage";

<ScreenStage windowWidth={1280} aspectRatio={16 / 10}>
  <OffthreadVideo src={staticFile("<slug>/proxy/rec01.mp4")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
</ScreenStage>

<ScreenStage background={{ type: "gradient", from: "#F7CDB4", to: "#E0715B" }}>…</ScreenStage>
```

| Prop | 默认 | 说明 |
|---|---|---|
| `children` | — | 窗口内容,铺满窗口(录屏用 OffthreadVideo,截图用 Img,放大时记得 `maxWidth: "none"`) |
| `background` | 方格纸 | `{type:"grid", color, lineColor, cell=28, line=1}` / `{type:"gradient", from, to, angle}` / `{type:"color", color}`。**颜色按项目 DESIGN 定,不照搬参考片的橙色** |
| `windowWidth` / `aspectRatio` | 1280 / 16:10 | 窗口尺寸 |
| `offsetY` | -30 | 窗口相对画面中心上移,给字幕留位置 |
| `radius` / `shadow` | 16 / 双层柔投影 | 窗口样式 |
| `enterAt` / `enterFrames` / `exitAt` | 2 / 16 / 不退场 | 空底板停留帧数、窗口入场帧数(淡入 + 0.965→1 + 上浮 16px)、退场 |

也单独导出 `StageBackdrop`(只要底板)。`screenStageEnterDuration(enterAt, enterFrames)`。demo:`FX-ScreenStage`。
