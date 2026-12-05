# power-on-mark · 通电的品牌标



比喻是「**它是光源,别人活在它的影子里**」。一个标的点亮分三步:

1. 先是暗剪影,从第一帧就在场;
2. 一道细光沿轮廓描出来;
3. 通电变成光源:白芯光晕 + 窄冷雾,之后有 ±3% 的电流呼吸。

和它配套的几件都能单独开关:

- 别家射灯熄灭、长影拉出;
- 视线错开出发、一起收拢到它身上;
- 准星从外面收拢;
- 光里的浮尘。

`PowerOnStage` 一次把整套编排好,底是 `concrete-gallery` 展厅。

任何品牌标都能用:

- **路径模式**:从官方 SVG 里抄出 `d`。描边沿真实路径走,最准,推荐用这个。
- **图片模式**:直接给 PNG / SVG 文件。轮廓用 `feMorphology` 从 alpha 抠出 1.6 px 的边,从左往右描出。

demo(都用中性示意图形,不用真实品牌):
- `FX-PowerOnMark`(214 帧):完整的 G7 编排。主角是一枚抽象标(圆环 + 五根竖条),别家是五枚几何徽章。
- `FX-PowerOnMark-Image`(110 帧):同一枚标做成 SVG 文件走图片模式,验证抠边描边和原色点亮。

## 用法

```tsx
import { PowerOnStage, PowerOnMark, type MarkPaths } from "src/library/power-on-mark/PowerOnMark";

// 整套编排(镜内帧):别家射灯逐个点亮 → 描边 → 通电 → 射灯灭、长影拉出 → 视线收拢 → 准星
<PowerOnStage
  hero={{ source: MY_MARK, width: 860, cx: 1424 }}
  others={[{ node: <Img src={…} style={{ height: 86 }} />, w: 86, h: 86 }, …]}
  t={{ spots: [18, 24, 29, 33, 37], trace: [148, 177], ignite: 177, sight: [260, 267, 271, 275, 281], stare: 296, lock: 300 }}
  len={323}
>
  {/* 屏幕层:原文引用等 */}
</PowerOnStage>

// 只要标本身(自己搭场景)
<PowerOnMark source={MY_MARK} width={860} lit={lit} trace={trace} hum={humAt(f, igniteAt)} />
```

`MarkPaths` 怎么从官方 SVG 里抄:
- 把每个 `<path d>` 抄进 `paths`。外层 `<g transform="translate(a,b)">` 并进 `viewBox`,写成 `[−a, −b, w, h]` 的形式。
- 每条路径可以用 `lit` 给点亮后的颜色:竖条用提亮的品牌色,字标用 `#F4F8FF`。
- 镂空的形状写 `fillRule: "evenodd"`。

## 组件和 props

### `PowerOnMark`

| prop | 默认 | 说明 |
|---|---|---|
| `source` | — | `{ kind: "paths", viewBox, paths: [{ d, lit?, fillRule? }] }` 或 `{ kind: "image", src, aspect, lit?: "original" \| 颜色 }` |
| `width` | — | 显示宽度(高 = 宽 / 比例,`markAspect(source)`) |
| `lit` | — | 0 = 暗剪影,1 = 通电。基准:通电 14 帧亮满(outCubic) |
| `trace` | 0 | 细光描边进度 0–1。路径模式按真实路径描,每条错开 0.04;图片模式从左往右显出。点亮后描边跟着 `lit` 淡出 |
| `dark` | `#141519` | 暗剪影色(比墙略深) |
| `litColor` | `#F4F8FF` | 路径模式点亮后的默认色 |
| `traceColor` | `#DCE8FF` | 描边色 |
| `glow` / `haze` | `"200,220,255"` / `"60,140,255"` | 白芯光晕(3→5 px)和窄雾(18 px,.42)的颜色。光晕跟着轮廓走,不是大团光 |
| `hum` | 1 | 光晕强度倍率,配 `humAt(f, igniteAt)` 做 ±3% 电流呼吸 |
| `bare` | false | 不带光晕(画倒影用) |

### `PowerOnStage`(整套编排)

| prop | 默认 | 说明 |
|---|---|---|
| `hero` | — | `{ source, width, cx = 1424 }`,底边落在墙脚线上 |
| `others` | `[]` | 别家 `{ node, w, h }`,从 `othersX0` 起沿墙脚线一字排开,间距 `gap`。`node` 可以是任意 Logo 图或道具图 |
| `t` | `POWER_ON_DEFAULT_T` | 节拍(镜内帧):`spots[]` 射灯点亮;`trace: [起, 止]`;`ignite` 通电;`sight[]` 视线出发;`stare` 一起落定;`lock` 准星收拢。不要的段不传就关掉 |
| `len` | `powerOnMarkDuration(t)` | 总时长,默认机位要用 |
| `horizon` / `othersX0` / `gap` | 650 / 108 / 30 | 几何 |
| `light` | `"200,220,255"` | 主光色,也就是这一镜唯一的强调色。视线、准星、轮廓光、落光都用它 |
| `camera` | 照基准段 | 世界坐标关键帧(`virtual-camera` 的 `CamKey`)。默认:贴近别家 z 1.42 → 最后一盏射灯后 23 帧 z 1.37 → **通电前一帧拉满全景 z 1.0** → 结尾慢推到 1.04。`false` = 不动 |
| `spotlights` `shadows` `reflections` `sightlines` `reticle` `dust` `sparkle` | 全开 | 各自开关:射灯、长影、倒影、视线、准星、浮尘、通电星芒 + 横向细光 |
| `gallery` | `{}` | 透传给 `ConcreteGallery` 的 props(换材质、改压暗等) |
| `overlay` | true | 暗角 + 颗粒 |
| `children` | — | 屏幕层(原文引用等),画在暗角上面 |

### 单独可用的件

| 组件 | 说明 |
|---|---|
| `Sightlines` | `from[]` 每个起点画一条二次曲线拱到 `to`:白芯 1.4 px + 6 px 冷光,线头跑 fine-light 光点。`departs[i]` 错开出发,`arrive` 一起落定(css-ease),落定后线变淡留着。`lift` 拱高 230,`liftStep` 30 |
| `Reticle` | 4 个 L 角从外面(`pad + travel`)收拢到目标框四周,12 帧 outCubic,线宽 2.4,不带手柄 |
| `LightDust` | 点亮后十几粒极小亮点在光源前慢慢上飘(确定性随机) |
| `humAt(f, at, amp)` | 电流呼吸倍率 |
| `mixHex(a, b, t)` | 两个 hex 颜色线性混色(SVG `fill` 里不用 `color-mix`) |
| `powerOnMarkDuration(t, hold)` | 最后一个事件 + 12 帧动作 + 停留 |
| `DEMO_MARK` | 中性示意标(路径),做占位测试用 |

## 素材规格

- **主角标**:官方 SVG 优先,把路径抄成 `MarkPaths`。只有 PNG 时,用透明底、≥ 显示宽度 1.5 倍的图。用户给的 Logo 原样引用,点亮色在官方色上提亮,不改形状。
- **别家**:透明底 Logo 原图(暗底上文字型 Logo 转白,品牌色块保留原色),高 37–86 px(G7 用原尺寸 ×0.74)。不加底板。
- `SHOTLIST.md` 写清:主角标的 SVG 来源、别家清单、每个节拍对应的口播字。

## 基准段的对位(G7,镜内帧)

| 口播 | 动作 | 帧 |
|---|---|---|
| 每@21 一@26 家@32 实@35 验@38 | 别家射灯逐个点亮 | 18 / 24 / 29 / 33 / 37(比字早 1–3 帧) |
| 同@152 … 名字@165–173 | 细光沿主角标描边 | 148→177 |
| 字@179(字节跳动) | 通电 | 177(14 帧亮满) |
| 通电后 | 射灯熄灭 / 长影拉出 | +4→+24 / +4→+40 |
| 所@262 有@270 人@274 都@277 | 视线错开出发 | 260 / 267 / 271 / 275 / 281 |
| 盯@296 | 视线一起落定 + 星芒 | 296 |
| 着@300 那家公司 | 准星收拢 | 300→312 |

声音:射灯用 `spot-on`(五声逐次升调 0.90→1.14),通电用 `sign-on`,视线落定用 `dive`。这两条已经在 `public/library/sfx/explainer/`,校准见 `sound-kit/explainer.ts`。

## 已知的坑

- **SVG `fill` 里不要用 `color-mix`**。混色用 `mixHex`,在 JS 里算好再给。
- **路径模式描边**用 `pathLength={1}` + `strokeDasharray="1 1"`。一条 `d` 里有多段子路径(字标通常是一整条)时,会按顺序一段段描完。线宽按 viewBox 单位换算成屏幕约 1.6 px。
- **图片模式**的轮廓粗细由 `feMorphology radius 1.6` 决定(单位是屏幕 px);图很小时轮廓会断。只有一张小 PNG 时,先放大到显示尺寸再用。
- **别家的变暗、轮廓光、投影**是挂在外层 div 上的 `filter`。`node` 里面再有 `filter` 会叠加,别重复加投影。
- **长影**用 `CastShadow`(在 concrete-gallery 里),光从右边来、影子往左。主角放在左边时,传 `side="right"` 就得自己搭场景,`PowerOnStage` 目前只支持主角在右、别家在左。
- **默认机位**的「通电前一帧拉满」是按世界中心 (948, 550) 写的,主角放到别的位置时自己传 `camera`。
