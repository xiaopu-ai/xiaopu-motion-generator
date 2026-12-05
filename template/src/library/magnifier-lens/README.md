# magnifier-lens · 放大镜

实物放大镜在纸面上扫过一排东西,**镜片里是同一层内容按镜片圆心放大重渲**(不是另贴一张放大图),停在目标上时放低贴近纸面、其余东西褪下去,最后可以推近镜片当转场接下一镜。

## 用法

```tsx
import { MagnifierLens, magnifierLensDuration } from "src/library/magnifier-lens/MagnifierLens";

<MagnifierLens
  scene={({ inLens, arrived }) => <PaperWithRow dimOthers={inLens ? 0 : arrived} />}
  path={[{ f: -10, x: 2160, y: 716 }, { f: 36, x: 1065, y: 676 }]} // 从画外右边扫进来,停在目标上
  drift={{ to: 1.05, frames: 26 }}                                    // 停住后往镜片慢推
  push={{ at: 44, frames: 8, amount: 0.16, blur: 4 }}                  // 切前推近镜片(接下一镜硬切)
/>
```

| Prop | 默认 | 说明 |
|---|---|---|
| `scene` | — | 镜片下面那一层,画面坐标 1920×1080。**会渲两份**:纸面本身(`inLens=false`)和镜片里放大的一份(`inLens=true`)。`arrived` = 停住后 0→1,给「其余褪下去」用,镜片里一般不褪 |
| `path` | — | 镜片圆心关键帧 `{f, x, y}`;最后一个 = 停在目标上。扫过一排 = 画外一点 → 目标;中间可以加停顿点 |
| `ease` | `bezier(.3,.05,.25,1)` | 段内缓动(G6 实测:前段快,末段慢慢停) |
| `zoom` | 1.7 | 放大倍数 |
| `width` | 900 | 道具显示宽度(镜片半径约 215) |
| `prop` | `DEFAULT_MAGNIFIER` | `{src, imgW, cx, cy, r}`:道具图和镜片圆心 / 半径(原图像素)。默认道具库 `magnifier.webp`(1381×1600,镜片 (950, 430) r 330) |
| `propFilter` | `saturate(.55) contrast(1.05)` | 黄铜去掉一半饱和,别抢本镜强调色 |
| `rotate` | 0 | 绕镜片圆心转 |
| `shadow` | `{dx:-26, dy:44, blur:20, alpha:.3}` | 光从右上来;停住后偏移 / 模糊 ×0.65、不透明度 +0.08(放低贴近纸面) |
| `settle` / `dimFrames` | 10 / 8 | 放低用的帧数 / `arrived` 0→1 的帧数(停住后 2 帧开始) |
| `blurSpeed` | 6 | 镜片移动超过这个速度(px/帧)时镜片里加运动模糊,最多 3 px |
| `drift` | 无 | 停住后整屏往镜片慢推 `{to, frames}` |
| `push` | 无 | 推近镜片转场:三次方加速推近 + 全屏模糊(默认 8 帧 / +16% / 4 px) |
| `glass` | true | 镜片边缘暗圈 + 小弧形反光 |

`magnifierLensDuration({ path, push?, hold? })`:有 `push` = 推完那一帧;没有 = 停住后再留 `hold`(默认 20)帧。demo:`FX-MagnifierLens`(网格纸上一排道具照片,停在 03 · CPU,其余去色,最后推近)。

## 素材规格

- 道具:默认 `public/library/props/magnifier.webp`。换别的放大镜要量出镜片圆心和内半径(原图像素),填进 `prop`;镜片必须是道具图里能挖空的圆。
- `scene` 里的东西按画面坐标排。印在纸上的 Logo / 照片用 `mixBlendMode: "multiply"`(纸纹透出来,不加投影);纯白 Logo 在纸上反相成黑。
- 镜片直径 = 2 × r × width / imgW,要能装下目标放大后的宽度(G6:字节字标 232 px × 1.7 ≈ 394 px,镜片 430 px)。

## 对位(G6 实测)

- 镜片停住 = 关键字帧 − 2(字@38 → 36);其余褪色从关键字帧开始,8 帧。
- 推近镜片放在最后一个字上(节@49 落在 44–52 的推近里),下一镜第 0 帧主体要已经在画面上(G7 字节暗剪影)。
- 音效:`magnifier`(放大镜在纸上滑进来停住,峰 = 停住那一帧)。

## 坑

- `scene` 渲两份:里面有 `useState` 生成纹理的组件(GridPaperBg 等)会各算一次(有模块缓存,不慢);别在 `scene` 里放 `<Audio>`,会响两遍。
- 镜片里那份是整张 1920×1080 按镜片圆心缩放后用圆形裁出来的,所以镜片外的东西也会被放大进镜片,不需要另外准备高清图。但放大的是浏览器渲染结果,位图素材 1.7× 后会软:Logo 用 SVG,照片用 ≥2 倍尺寸的原图。
- 窗影(WindowLight)这类「镜头属性」的层,放在 `inLens=false` 的分支里,别放大进镜片(G6 / demo 都这样)。
- 道具图的镜片区用径向蒙版挖空;`rotate` 绕镜片圆心转,挖空的圆不受影响。
- `push` 的模糊作用在整组上,下一镜要硬切接;别在推近后再叠化。
