# layer-stack · 拆层玻璃

一帧画面在三维里沿纵深拆成一排玻璃层:后景、中景、前景、暗角、拉扯、光晕……每层左上角一张深色名牌。层可以逐张立起来、整摞合拢 / 展开、单层描金或压暗、越往后越虚。

- 适合讲「好看的镜头都是很多图层拼出来的」这类内容,也能做封面主视觉。别名 `IsoStack`,两个名字都导出。
- 样子:玻璃**不染色**。参考图只是让人看懂「分层」这件事,不照搬它的粉色半透明面、彩色手柄和坐标轴。层和层要拉开,每层露出一大半,看得清它自己贡献了什么。
- demo:`FX-LayerStack`(逐层立起 → 展开 → 前景描金)、`FX-LayerStack-Still`(展开后的静帧)。

```tsx
import { LayerStack, layerStackAnim, Layer } from "./library/layer-stack";

const layers: Layer[] = [
  { name: "后景", solid: true, node: <MyBackdrop /> }, // 每层都按 1920×1080 画
  { name: "中景", node: <ScreenShot /> },
  { name: "前景", node: <BigWord /> },
];
const { rise, spread } = layerStackAnim(frame, layers.length); // 逐层立起来,再展开
<LayerStack x={1000} y={600} w={900} layers={layers} gap={170} spread={spread} rise={rise} tab={40} far={1.2} />
```

## props

| prop | 默认 | 说明 |
|---|---|---|
| `x` `y` | — | 这摞层的中心在屏幕上的位置 |
| `w` | — | 每层的宽,高按 16:9;层的内容按 1920×1080 画好再整体缩到这个宽 |
| `layers` | — | `{ name, node, solid?, back? }[]`,第 0 层在最后面;`solid` = 自带不透明底(带投影),`back` = 这块玻璃的底色 |
| `gap` / `spread` | 150 / 1 | 层间距;`spread` 0 = 合在一起,1 = 展开到头 |
| `rx` `ry` `persp` | −11 / −38 / 3400 | 整摞的俯角、侧转角、透视距离 |
| `tab` | 34 | 名牌字号,0 = 不出名牌。缩到封面宫格那么小时 ≥ 38,否则糊成一片 |
| `on` / `lv` | — | 只亮某几层(其余压到 0.5)/ 每层亮度,做亮暗过渡时给 `lv` |
| `lines` | — | 某几层单独描一圈颜色(带外发光),比如把讲到的那层描金 |
| `far` / `blurs` | 0 / — | 越往后越虚(最后一层的虚化 px)/ 每层额外虚化 |
| `zs` | — | 每层自己的纵深位置,不等距排时用 |
| `rise` | — | 每层「立起来」的进度 0–1:绕底边从往后躺倒转到立直 |
| `axis` | — | 穿过各层中心的细线颜色,不给不画 |

`layerStackDuration(n, { stagger, riseLen, spreadLen, hold })` 算「逐层立起 → 展开 → 停住」的总帧数;`layerStackAnim(frame, n, …)` 按帧给出 `rise[]` 和 `spread`。

## 坑

- 🔴 CSS 3D(preserve-3d):整片用 `--concurrency=1` 渲,并发时字会来回抖(skill 的 references/pitfalls.md)。
- 不拿机位推进去放大:层是 1920×1080 缩下来的,放大超过 1 倍就糊。要看某一层,就把那层单独拿出来全屏。
- 封面上用:竖版 `w 600, gap 112, tab 38`;横版同一摞整组放大到 `w 640, gap 119`,放右下,背景层可以出右边。最前面那层的名牌离左边文字至少 70 px。
- 合拢时(`spread` 小)名牌会叠在一起,只在动画过程里出现,停住的画面要展开到头。
