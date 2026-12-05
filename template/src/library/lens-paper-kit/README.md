# lens-paper-kit · 镜头层 + 做旧纸面 + 巨字

讲解片的一整套画面质感和镜头零件,做旧纸面:每个画面是很多层效果拼出来的。demo:`FX-LensPaper`(6 秒)、`FX-LensPaper-Still`。

| 文件 | 有什么 | 说明 |
|---|---|---|
| `look.tsx` | `LensFx` 镜头层(固定方向色散、贴边变虚、暗角、颗粒,没有几何畸变)、`Paper` 纸底、`Dark` 暗底、`Prop` 道具(`blur` > 0 = 虚化前景物)、`Word` 压窄粗宋巨字(`tone` 近黑 / 红 / 米白 / 金 / 底纹;`fat` 描粗,笔画少的字和拉丁字母用)、`En` 斜体小英文、`Chip` 深色标签 + 黄色关键词、`Tray`、`Arc` | 字体:Noto Serif SC / Noto Sans SC / Bebas Neue(项目里照 paper-desk-kit 的办法加载) |
| `motion.ts` | 缓动、`prog`(a ≥ b 时当一步到位,不报错)、`slamIn` + `drift`(元素从画边由大缩回、停稳后继续慢动)、`popRise` / `fadeFocus` / `propSettle` / `sweep` / `camera` / `defocus`、`wordFrames(WORDS)` → `W(句, 字)` / `S0` / `SE` | 规则见 末两节 |
| `shot.tsx` | `Slam` 字和标签的入场、`FadeIn` 图的入场、`Land` 原文页 / 录屏硬切落定、`lerpCam`、标记 `SweepYel` / `GrowBar` / `DevBar` / `DrawCirc`、`sfxAt`、`Chapter` 类型(一章交给整片的东西) | 音效表用 `sound-kit/explainer` |
| `parts.tsx` | `Plane` + `Cam` + `Persp`(3D 平面和机位)、`RecShot` 录屏镜头、`PageShot` 原文页镜头、`Vid`(定在第 t 秒)、`Dof` 景深带、`Yel` / `Bar` / `Circ`、`Strip` 黑纸字条、`Counter`、`MeterAt` / `Meter` 用量表、`Note` 便签、`Shade`、`Corner` / `Vert` / `Source` | 素材地址由调用方传 `staticFile` 过的 |
| `source.tsx` | `Zh` 中译黑条(外文原文页上压一条深色纸条写中文意思,`gold` / `red` 局部上色,`p` 从左往右露出)、`CodeWall` 代码墙(真实代码逐行原样上屏:行号、关键字提亮、注释压暗;`top` 滚动、`scan` 金色扫描线扫过的定义行亮金勾、`red` 标红一行 ✕、`focus` 只留一行亮) |。代码墙用 JetBrains Mono(`typekitFontsReady` 会装);默认按 Lean 认关键字和定义行,别的语言传 `keywords` / `decl`。🔴 代码墙只放真实原文,不改写、不编造(要标「错」的一行就单独造一行明显的错式,比如 2 + 2 = 5,别去标真证明里的行) |
| `lens2.tsx` | `LensFx2`:LensFx 外再加亮部光晕(`bloom`)和一角漏光(`leak`,`leakAt` / `leakColor`);几何拉扯 `pull` 默认关 |;暗底、纸底的图形镜头用,露脸不进 |
| `face.tsx` | `makeFace(cfg)` → `Face`(露脸满屏,嘴型按锚点贴到 TTS 上)、`FaceCut`(人站在大字前面)、`faceTime`;`Cast`(实景上的大字往墙上投影) | 两个组件都收可选 `frame`(整片帧号):镜头被 `<Freeze>` 喂了原时间线帧号时(时间线中间加长)要传成片帧号,锚点是按成片帧号算的 |
| `bgm.tsx` | `BgmLayer`(一首曲子铺全片,音量按曲线走)、`bgmDb` | 曲线由脚本按时间线生成(每 step 帧一个 dB 值) |

## 配套工具

- 按字取帧:skill 的 `scripts/timeline.py` 可导出 Scribe 逐字帧号。
- 露脸对口型:锚点、嘴型延迟(`lead`)和抠像逐帧图需要自己准备,对口型脚本不随模板提供。

## 已知的坑

- 🔴 含 `Plane` / `Persp`(CSS 3D)的整片用 `--concurrency=1` 渲,并发会让字抖(skill 的 references/pitfalls.md)。
- `LensFx` 把内容放大 1.012 倍来藏边缘色散的绿边,贴边的东西会被裁掉一点。
- `LensFx` / `LensFx2` 的 `spread`(默认 0,老项目不变):色散改成光谱拖尾,红蓝各按 (1∓spread … 1±spread) 倍位移取四次求平均。白纸台这种亮底上,脆的色散会在页边、照片边、黑卡边上拉出一根红 / 蓝细线,看着像描边;常用 0.6。代价是滤镜多六次位移,渲染略慢。
- 🔴 `PageShot` / `RecShot` 的机位 `s` 别拿来放大:Chrome 先按平面自己的 CSS 尺寸光栅化,再做 3D 变换,`s = 2.5` 时原文的字明显发糊(源图再清楚也没用)。要推近就把 `w`、`h`、`r` 都乘上倍数、`s` 留 1,截图按 4 倍像素密度截。
- 🔴 3D 平面里别用 `backdrop-filter` 做「挖洞压暗」:虚化会漏进洞里,把要读的那个词一起虚掉。改成叠一张「虚化 + 压暗」的同页副本再挖洞。
- 露脸镜头不进 `LensFx`、不缩放、不调色;`FaceCut` 的逐帧图一段约 1.3 MB / 帧,只抠要压大字的那几秒。
- `Word` 的字是「背景裁到字形」画的渐变:会被推近很多倍的字不要用它(放大 3 倍以上滤镜层会出错位,见 skill 的 references/)。
- `Word` 只有渐变 + 描粗 + 一层软影(太简单):露脸片尾卡这类要压在实景上的大字,用多层字效(`src/library/editorial-typekit` 的 `TitleFX`,收 `fat` 描粗、`fill` / `tex*` 换填色和材质)。`Cast` 收 `sh` 改墙上那层影的方向(默认往右下, 的光从右边来,传往左下的)。
- 剪映里给合成过的露脸段加美颜会在脸上出白块,原因没查清。
