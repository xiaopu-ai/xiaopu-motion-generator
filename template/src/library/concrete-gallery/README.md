# concrete-gallery · 混凝土展厅底



一个暗场展厅:清水混凝土墙 + 透视铺开的抛光水泥地,用的都是真实 CC0 贴图。贴图先降饱和、压暗,再用光去「照」出纹理。光全部做成 props:

- 环境顶光;
- 射灯:墙上一道扇形光,地上一块光斑;
- 一个主光源:墙上、地上落光,墙脚线朝光源那一侧发亮。

地上的东西有配套组件:倒影、长影。屏幕层还有暗角 + 静态颗粒。

适合「把几样东西摆进一个空间,用开灯 / 关灯讲比喻」的讲解镜头:谁是光源、谁被照亮、谁活在影子里。通电的品牌标和整套 G7 编排见 `power-on-mark`。

demo:`FX-ConcreteGallery`(180 帧)。展厅里放 4 件道具库实物,射灯逐个点亮 → 右侧画外主光源亮起 → 射灯熄灭、长影往左拖出 → 慢推。

## 用法

```tsx
import { ConcreteGallery, CastShadow, Reflection, GalleryOverlay } from "src/library/concrete-gallery/ConcreteGallery";
import { camera } from "src/library/virtual-camera/VirtualCamera";

const cam = camera(f, KEYS, { ease: Easing.inOut(Easing.sin) });
<AbsoluteFill style={{ background: "#0B0B0D", overflow: "hidden" }}>
  {/* 世界层:1920×1080,transformOrigin 0 0,机位 transform 挂这里 */}
  <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: cam.transform }}>
    <ConcreteGallery horizon={650} spots={[{ cx: 400, w: 160, top: 360, on }]} source={{ cx: 1424, cy: 576, lit }}>
      <Reflection x={340} floorY={650}><Img src={…} style={{ width: 120 }} /></Reflection>
      <CastShadow x={340} top={410} w={120} h={240} progress={cast}><Img src={…} style={{ width: 120 }} /></CastShadow>
      <Img src={…} style={{ position: "absolute", left: 340, top: 410, width: 120 }} />
    </ConcreteGallery>
  </div>
  <GalleryOverlay />
</AbsoluteFill>
```

## 组件和 props

所有坐标都是**世界坐标**:以 1920×1080 为基准,墙左右各多铺 300 px,地多铺 900 px,给机位推拉留余量。

### `ConcreteGallery`(世界层本体)

| prop | 默认 | 说明 |
|---|---|---|
| `horizon` | 650 | 墙脚线的世界 y |
| `wallTexture` / `floorTexture` | `library/textures/concrete042a.jpg` / `concrete030.jpg` | staticFile 路径 |
| `wallTile` / `floorTile` | 900 / 640 | 平铺尺寸 px |
| `wallBrightness` / `floorBrightness` | .36 / .42 | 贴图压暗 |
| `saturate` | .25 | 贴图降饱和(基准段:底子先降饱和,只留一种强调色) |
| `floorTilt` / `perspective` | 70° / 1000 | 地面透视 |
| `wallShade` | [.78, .42, .30, .50] | 墙上压暗渐变在 顶 / 42% / 80% / 墙脚 的黑色不透明度 |
| `ambient` | `{ cx: 500, w: 1200 }`(冷灰 170,180,200 @ .10) | 环境顶光,保证切进来那一帧东西看得见;`false` 关掉 |
| `spots` | `[]` | 射灯数组 `{ cx, w, top, on, color?, pool? }`。`top` 是扇形上沿 y,一般取物件顶 −210;`on` 为 0–1 |
| `spotColor` | `"255,226,196"` | 射灯暖白 |
| `source` | `null` | 主光源 `{ cx, cy, lit, color?, wall?, floor?, seam? }`。`color` 默认冷白 `200,220,255`;`wall` / `floor` 是落光强度倍率;地上横向落光按 `cx` 自动算「哪边最亮」 |
| `children` | — | 世界层里的物件、倒影、长影,画在墙和地上面 |

画的顺序:墙 → 压暗 → 环境光 → 主光源墙上落光 → 射灯扇形 → 地 → 地上压暗 → 主光源地上落光 → 射灯光斑 → 墙脚线 → children。

### 单独可用的件

| 组件 | 说明 | 关键 props |
|---|---|---|
| `Scallop` | 射灯打在墙上的抛物线扇形光:上沿尖、清楚,往下变宽变淡;竖向渐变 .05 → .30 → .14 → .05,5 px 柔边,screen 叠在墙上 | `cx w top bottom on color blur strength` |
| `FloorPool` | 地上射灯光斑(径向 .40 → .10 → 0) | `cx w y on color h` |
| `Reflection` | 抛光地面倒影:内容绕自身中心竖向翻转,盒子贴在墙脚线下,往下渐隐 | `x floorY opacity(.16) blur(1.2) fade(80%) gap(2)` |
| `CastShadow` | 长影:物件涂黑后以底边为轴往下翻再斜切,往光源反方向拖出,远端渐淡 | `x top w h progress side("left") length(.92) skew(72°) blur(2.6) opacity(.9)` |
| `GalleryOverlay` | 屏幕层:椭圆暗角(78%×70%,中心 55% / 52%,55% 以内不压,边缘 .5)+ 静态颗粒 .022 | `vignette grain center` |
| `concreteGalleryDuration(spots, stagger, hold, lead)` | 排期:射灯逐个点亮 + 停留 | 默认 4 盏、间隔 7、停 100、前导 12 |
| `GALLERY_TEXTURES` | 两张贴图的 staticFile 路径 | — |

## 素材规格

- **贴图**:`public/library/textures/`(进 git),来源和 CC0 授权见同目录 `SOURCES.md`。只用 Color 贴图,2048² 可无缝平铺。要换材质(比如木地板、水磨石),只从 CC0 材质站拿(ambientCG、Poly Haven),先登记再用。
- **放进展厅的东西**:透明底实物(道具库 `public/library/props/`)或透明底 Logo。底边要落在 `horizon` 上(`top = horizon − 高`)。纯白、单色、表面空白的东西不放(硬标准)。
- `SHOTLIST.md` 写清:几件物件、每件的透明底图、哪个是光源、光从哪边来(决定长影方向)。

## 基准段的用法(照着做不会错)

- **光就是剧情**:念到每一家时射灯逐个点亮;主光源通电后 4 帧,射灯开始熄灭(20 帧灭完);长影在通电后 4→40 帧拉出。情绪变化靠开灯 / 关灯,不靠调色。
- **一种强调色**:主光源的冷白就是这一镜唯一的强调色。暖射灯亮度低,通电后熄灭,任何时刻画面上只有一种主光色。
- **机位**:用 `virtual-camera` 的 `camera` + 正弦缓动。切进来时贴近物件(z 1.42);把**拉满全景正好放在主光源通电的前一帧**;之后慢推 4%。最快一段平均每帧 0.32% 缩放、3.2 px 平移,不抖。
- 物件被主光源照到时,朝光源那一侧加 2.5 px 冷白轮廓光(`drop-shadow(2.5px 0 0 …)`),亮度降到 .78 左右,显得「被别人的光照着」。

## 已知的坑

- **倒影的翻转中心要用盒子中心**(`transformOrigin: 50% 50%`)。绕顶边翻会把倒影翻到地平线上面,叠在物件背后,结果看不见。G7 原稿五家 Logo 的倒影就是这个 bug,母版已经修了。
- 主光源墙上那层亮光的盒子要留够高度,椭圆不能被盒子边缘切出一道硬边。主光源脚下的地面光斑上沿就是墙脚线,不要伸到墙上去。主光源在画外时这些硬边最明显。
- 墙、地的 `filter` 放在贴图层上,不要放在世界容器上,否则会把物件和光一起压暗。
- 世界层带 `transform`,会隔离 `mix-blend-mode`。所有 screen 光都放在世界层里面,和墙、地在同一个层叠上下文里。
- 地面是 CSS 3D(`perspective` + `rotateX`),静帧、整片都能渲,不需要 `--gl=angle`。
- 贴图约 0.7 MB / 张。同一镜里别再叠其他大图,否则整片渲染可能触发字体加载超时(见 skill 的 references/pitfalls.md)。
