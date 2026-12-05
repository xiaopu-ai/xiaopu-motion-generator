# halftone-word · 网点字

由点阵字(LedWord)泛化而来。把任意字按点距采样成**整点阵**(每颗点要么有、要么没有),SVG 一颗颗画;和 paper-desk-kit 的 `HalftoneWord`(CSS 网点裁进字形,点会被字形切成半颗)是两回事。

demo:`FX-HalftoneWord`(`HalftoneWordDemo.tsx`,150 帧):上半网格纸上的印刷网点(深墨数字随机散点消失、红墨中文逐列褪掉),下半暗底上的发光点阵和白墨网点(白墨那个 @75 用 negate-gray 置灰)。素材:无,全部代码绘制;字体来自 paper-desk-kit(`public/library/fonts/`)。

## 两种皮肤

| `skin` | 样子 | 用在 | 不要用在 |
|---|---|---|---|
| `ink`(默认) | 印刷网点:油墨色、不发光;左上点小、右下点大的网点调子(`tone`)+ 套印误差(`misregister`)+ 油墨毛边(`rough`) | 纸底(深墨 + `blend="multiply"`,默认);暗底 / 压暗的实拍(白墨 #F0E8DB + `blend="normal"`) | — |
| `glow` | 发光点阵:白芯 + 窄色余光(`glowRgb`) | 暗场、屏幕 / 灯牌感的画面 | 叠在真人实拍上(发光点阵和金属字在人像上割裂感太强,改用白墨网点) |

## 动作

- **逐列显影**:`inAt` 起 `inDur` 帧,左 → 右逐列点亮,每颗点带一点抖动(像 LED 通电 / 网点显影),2 帧点亮。
- **退场**:`outAt` 起 `outDur` 帧;`outMode="scan"` 逐列褪掉,`"scatter"` 随机散点消失(「名字记不记都无所谓」那种被忘掉的感觉)。最后一颗点在 `outAt + outDur + 2` 熄灭 —— 配套的发丝线、小标、局部压暗要在这之前一起走完,不能留暗斑。
- **置灰(否定)**:包一层 `src/library/negate-gray` 的 `<NegateGray>`;暗底上用 `mode="fade"`(白墨原色降透明度,深灰会看不见)。

## 导出

| 导出 | 作用 | 参数(默认) |
|---|---|---|
| `HalftoneDotWord` | 网点字 | `text`;`em` 24(一个字身多少颗点,中文 22–30);`pitch` 7(点距 px,屏幕字号 ≈ em × pitch);`family` "UI Sans SC";`weight` 900;`squeeze` 1;`spacing` 0.03;`threshold` 0.4;`skin` "ink";`color`(ink #1D1916 / glow #F7FBFF);`glowRgb` "205,228,255";`blend` "multiply";`tone` true;`misregister` 0.12;`rough` 2.5(0 = 关);`dotScale` 0.4(glow);`inAt` 0;`inDur` 10;`outAt`;`outDur` 10;`outMode` "scan";`style` |
| `halftoneWordDuration({ inDur, hold, outDur })` | 整段时长(默认 10 + 60 + 10 + 2) | |
| `halftoneRevealProgress(f, inAt, inDur)` | 显影进度 0→1,给配套元素对时间 | |
| `sampleDots(text, font)` / `useDotMap(text, font)` | 字形 → 整点阵(12×12 超采样求覆盖率);hook 版带 delayRender 和模块级缓存 | |

## 素材 / 字体

- 字体只用 `public/library/fonts/` 里已有的(paper-desk-kit 已加载):中文 UI Sans SC 900 笔画粗、点阵下最好认;数字 Inter 900;窄长拉丁 Bebas Neue。
- 中文字身少于 22 颗点时,「差」「距」这类笔画多的字会糊;宽度不够就降 `pitch`,别降 `em`。

## 坑

- 点阵在字体装好之后才算(`paperDeskFontsReady` + `document.fonts.load`),没算完会 `delayRender`;同一个字、同一组参数在一个标签页里只算一次。
- canvas 的 `letterSpacing` 需要较新的 Chrome(Remotion 自带的够用)。
- `ink` 皮肤默认 `mix-blend-mode: multiply`:放进带 `transform` / `z-index` 的容器里,正片叠底只在容器内部生效。所以白墨放在暗底上必须 `blend="normal"`,否则会被吃掉。
- 一个字几百到一两千颗 `<circle>`,一屏放三四个没问题;满屏铺小点就把 `pitch` 调大。
- 网点字放在实拍上要配局部压暗(柔边椭圆,不是框),右下的小号英文要盖在压暗里(实测落地灯暖光上只有 2.9:1,往下多压 40px 后到 4.6:1)。
