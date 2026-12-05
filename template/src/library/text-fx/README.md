# text-fx · 五字效合包

五个 React Bits 字效的帧驱动重写，共用一个模块，按需 import 单个组件。

出处：Eagle「动效参考」（React Bits 源码）， 项目验证版。

## 组件清单

| 组件 | Duration 函数 | 用法 |
|---|---|---|
| `SplitChars` | `splitCharsDuration(text, stagger?, settle?)` | 逐字弹入（spring damping 12），可选「越靠后字越大」(growTo) |
| `GlitchText` | `glitchTextDuration(glitchFor?, tail?)` | 红青错位 + clip-path 切片抖，抖完定格干净字 |
| `ShinyText` | `shinyTextDuration(sweep?)` | 高光带从左扫到右（linear-gradient + bg-clip:text） |
| `DecryptedText` | `decryptedTextDuration(text, lockEvery?, tail?)` | 乱码逐位锁定（伪随机字符池可换） |
| `CountUp` | `countUpDuration(duration?, flash?)` | 数值缓动 + 落定一闪强调色 |

## 用法

```tsx
import {
  SplitChars,
  GlitchText,
  ShinyText,
  DecryptedText,
  CountUp,
  splitCharsDuration,
} from "src/library/text-fx/TextFX";

<SplitChars text="标题逐字砸入" startAt={0} growTo={1.15} />
<GlitchText text="LOOP" glitchFor={24} />
<ShinyText text="$ keep_learning" sweepFrames={40} />
<DecryptedText text="MISSION_OK" lockEvery={3} />
<CountUp to={48290} suffix=" 次" durationFrames={45} />
```

## props（共通项）

`fontFamily` / `color` / `fontSize` / `style` 全部走 props 带默认值；接正片时传项目已加载的 @font-face family（如 `"ChillDuanSans"`）。

| 组件 | 关键 props（默认值） |
|---|---|
| SplitChars | `stagger=2.5` 帧/字 · `growTo=1` 末字字号倍率 · `fontFamily=ChillDuanSans/PingFangSC` |
| GlitchText | `glitchFor=24` · `ghostA=#E5392E 红` · `ghostB=#2EC8E5 青` |
| ShinyText | `sweepFrames=36` · `highlight=#3FB950 绿` · `fontFamily=SF Mono` |
| DecryptedText | `lockEvery=3` · `pool=ABCD...#$%&` · `color/lockedColor` 灰→白 |
| CountUp | `durationFrames=45` · `flashColor=#E5A42E 金` · `format=Intl 默认` |

## 坑

- 🔴 GlitchText 用绝对定位叠两层，外层必须 `position:relative` 才不脱流——母版已内建 wrapper，无需调用方处理。
- DecryptedText 的字符池里有反斜杠 `\`，多行 string 模板别再转义。
- CountUp 的 `format` 传函数即可自定义千分位 / 小数位；suffix 默认空。
- 🔴 接 Tailwind 项目时 preflight 给 img 加 maxWidth:100%——这五个组件都是纯文字不受影响，但同屏的 `<Img>` 注意 maxWidth:"none"。

## 素材依赖

无。纯文字 + 配色 props。
