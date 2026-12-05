# virtual-camera · 虚拟机位

把整个场景当一张大画布（例如与真机同比例的 1920×1298 Mac 屏幕），用关键帧推拉平移。例如"界面始终挂在屏幕刘海下、只在屏幕上推近和横移、不把面板单独拎出来"就靠它实现。

## 用法

```tsx
import { camera, topAnchored, frameUnitsToWorld, CamKey } from "src/library/virtual-camera/VirtualCamera";

const KEYS: CamKey[] = [
  { f: 0, fx: 960, fy: 649, z: 1 },     // 全景:世界中心放画面中心
  topAnchored(40, 960, 1.9, 70),         // 推近刘海:世界顶边钉在画面 y=70
  topAnchored(110, 1400, 1.6),           // 同一推近程度横移到右侧(Tab 之间横移,不拉远)
];

const cam = camera(frame, KEYS);         // → { z, transform }
<AbsoluteFill style={{ transform: cam.transform, transformOrigin: "0 0" }}>{/* 世界 */}</AbsoluteFill>
```

| API | 说明 |
|---|---|
| `camera(f, keys, {width,height,ease})` | 关键帧插值；缩放按对数插值；返回 `z`（可用于反向缩放光标等）和 `transform` |
| `topAnchored(f, x, z, top=34)` | 顶边锚定关键帧：世界 y=0 永远在画面 y=top，贴顶类产品专用 |
| `frameUnitsToWorld(z, top)` | 按"镜头停住时的成片画面像素"写图层，再换算回世界坐标（开场光效这类精确构图用） |
| `virtualCameraDuration(keys)` | 最后一个关键帧 + 1 |

demo：`FX-VirtualCamera`。

## 经验

- 同一段里推近程度固定（例如 z=1.6），切换焦点只横移，观感稳；"拉远再推近"会显得乱。
- 快速推拉的段落外包 `CameraMotionBlur`（`@remotion/motion-blur`，shutterAngle 180、samples 8），平稳段不要包（省渲染时间）。
- 光标这类"不该跟着缩放变大"的元素，尺寸乘 `1 / cam.z`。
