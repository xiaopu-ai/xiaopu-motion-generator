# editorial-typekit · 字效组件 + 多层字效 + 缓入缓出入场

讲解片的字怎么做:照一份字效图谱(36 张原片裁切 + 六类说明)做的一套字和标签组件,外加多层字效 `TitleFX` 和入场动效 `In`。几条常见毛病(字效太简单、全片白字黄字、元素一直在飞)都在这里避开了。demo:`FX-EditorialTypekit`(150 帧,入场依次进来、纸签演示缓出)、`FX-EditorialTypekit-Still`。

| 文件 | 有什么 | 说明 |
|---|---|---|
| `typekit.tsx` | `COL` / `FONT` 色板和字体;`T`(一个设计过的词:压窄 / 斜切 / 投影 / 做旧印刷 / 颗粒)、`Line`(一行里几种字按基线排,`show` / `o` 逐词出)、`EnBack`(中文下面的斜体英文)、`Pill`(深灰标签 + 黄菱形 + 条内小英文)、`PaperStrip`(撕下来的纸条)、`Tag`(纸签 + 胶带)、`SourceBar`(来源条)、`StarNote`(星号批注)、`NumU`(数字 + 1/5 单位)、`Marker`(荧光笔)、`BarFlip`(黑条反白)、`Brackets`(直角引号)、`SelBox`(选区框)、`ThinArc` / `Leader`(细弧线 / 引线) | 规矩见 「大字一律做多层字效」:亮纸底墨字和暗底暖色字交替;红分三档不发光;每镜一种「字和东西的关系」 |
| `titlefx.tsx` | `TitleFX`:落地投影 + 两层辉光 + 渐变填色 + 材质(划痕 / 颗粒 / 霜面闪点 / 做旧 / 横纹)+ 受光明暗 + 一道扫光;预设 gold / lemon / chrome / white / fire / frost / cream / ink / red;`fat` 描粗、`fill` / `tex` / `texBlend` / `texOpacity` / `texSize` 换填色和材质;`ghost` 背后压一行拉开字距的斜体英文 | 发光只给主角(片名字、全片最大的数);巨字(700–800 px)上材质贴图缩到 150 px、浓度压到 0.2 左右,否则成大理石斑 |
| `motion.tsx` | `In`(八类入场:text / big / num / label / page / line / anchor / over,缓入缓出 `EASE_IO` = bezier(.4,0,.2,1);`out` 缓出 10 帧;落定后水平慢漂 0.2 px/帧)、`PRESET`、`PunchOut` / `PunchIn`(换章:前一镜推近虚掉冲进去、章节卡由大虚落定) | 行程 16–60 px、起始缩放 1.03–1.14、首帧虚 2–6 px、18–24 帧。停稳帧 = 入场帧 + 时长 × 0.633(缓入缓出走到 90%),音效峰值卡这一帧 |
| `fonts.ts` | `typekitFontsReady`:FontFace 加载 Playfair Display Italic / Noto Serif(宽度轴)/ EB Garamond Italic(都在 `public/library/fonts/`) | typekit 模块顶层显式调用 |

## 已知的坑

- 🔴 **只写 `import "./fonts"` 会被打包删掉**(package.json 的 sideEffects 只白名单了 css):fonts.ts 导出函数、typekit 顶层显式调用;新字体渲一帧把 `document.fonts` 列出来核过再用。
- 🔴 **落定后别用缩放慢长**:transform 每帧放大一点点会让字每隔约 9 帧单独跳一帧又跳回来,CSS zoom 慢长会在两个像素位置之间来回取整;`In` 停稳后改成水平慢漂(`DRIFT = "slide"`)。同一组元素要一起漂,别每件各套一个 `In`(会漂散,签漂离卡)。
- `In` 里读的是 `useCurrentFrame`:镜头被 `<Freeze frame={g}>` 喂原帧时照常工作;静帧 demo 要把入场帧挪到过去(Still 只有 1 帧,`Freeze` 冻不到后面的帧)。
- `TitleFX` 的拉丁字母 / 笔画少的汉字和粗宋并排显细:`fat` 描粗(填色层八方向各挪 fat/2 叠一遍,投影和辉光用同宽描边跟着粗);别用 CSS 描边(笔画交叠处露接缝)。
- 投影方向跟场景的光走,同一场景里的字、卡、标签一致(typekit 默认光从右上来,影子落左下)。
- 🔴 **渐变色的字只画在自己的盒子里**(`background-clip:text`):行高压低时伸出盒子的笔画被切平,缩小看不出来。`NumU` 用 Playfair 斜体时旧式数字 3 4 5 7 9 往下伸 0.14–0.19 em,行高 0.86 的盒子底边只比基线低 0.015 em,尾巴全被切( 连漏两轮)→ 已改成四周垫 0.3–0.4 em、负外边距抵回、渐变停点按行盒换 px(`gradIn`)。自己写渐变字照这个做;改完跑 `scripts/grad-clip-check.py`(要用 typekit 里的 `SOLID_CHECK` 开关)。
