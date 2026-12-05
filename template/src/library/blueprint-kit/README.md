# blueprint-kit · 图纸世界

整条片子是**一张越画越满的图纸**:网格纸上一支钢笔,把一个机制画出来;每讲一个词,图上多一个部件、多一个蓝色编号;真实产品界面像剪报一样浮在图纸上方当证据;换章 = 镜头在纸上平移到下一块区域;最后镜头拉远,整张图收成速查图。

demo:
- `FX-BlueprintKit`(530 帧):三章三块区域 + 收尾拉远。01 词元方块 → 钢笔画线 → 油墨块 → 候选条 → 胜出的字落进答案行;02 推进以后的盒子里一整面参数 + 问答纸条 + 问答卡流进去 + 一片参数变蓝;03 截图窗口浮上来 + 描框 + 虚墨线提出灰词条 + 模糊关窗;470 起三章冻在最后一帧拼成整张图、镜头拉远。
- `FX-BlueprintMap`(262 帧):片尾速查图一行行印出 → 按口播一组组亮 → 期号章盖下。
- `FX-BlueprintMiniMap`(Still 1440×1080):封面上斜放的小速查图 + 钢笔压角(= 4:3 封面右半)。
- `FX-BlueprintParts`(190 帧):讲「AI 接上手脚」那一层的部件一览。年份章砸下 → API 管子画出 → 一团线理顺成一排插口(60–110)→ 循环箭头画一圈(130–170);静态的有程序框、零件号标签、工具清单纸条、工具标签、外部服务框、Skill 文件夹、SKILL.md、终端外框、截图对焦窗。
- `FX-BlueprintTable`(210 帧):年份时间轴(灰词条)+ 对比表一行行印出,行间短箭头从上一行的短板指到这一行,最后一行回指 MCP 那一行。
- `FX-BlueprintWorld3D`(240 帧):3D 纸面世界。正面词条对焦入场 → 正面滑到斜切 → 四级台阶上的短字从纸面立起来、镜头沿台阶慢漂 → 斜切回正面。🔴 整片渲染 `--concurrency=1`。
- `FX-BlueprintStairCover`(Still 1080×1440): 竖版封面,五个词按年份走台阶。

素材:钢笔是道具库 `library/props/fountain-pen.webp`;demo 窗口截图 / 贴纸用 `library/demo/cover-kit/grokbot-*`。字体由 paper-desk-kit 装(思源宋、UI Sans SC、JetBrains Mono、Bebas Neue),D-DIN 由本 kit 装。

## 设计规则( DESIGN.md 的要点;全文存在 )

| 项 | 定死的值 |
|---|---|
| 舞台 | 一张很大的网格纸(`#E7E6E2`,64 px 格,2 px 线 α.11,纸纤维噪点),全片不换底:没有桌面、夜景、展厅 |
| 光 | 画外右上方一扇窗(`PaperLight` = paper-desk-kit `WindowLight` .45 / 角 .2),**只压纸**;暗角 .20 + 颗粒 .02 在最上面 |
| 两层 | **印 / 画在纸上的**(墨线、油墨块、字)正片叠底、没有投影,画在 paper 层;**浮在纸上方的**(界面窗口、纸条、实物、钢笔)有投影、落向左下,窗口画在 float 层(窗光上面) |
| 颜色 | 唯一强调色(默认蓝 `#2D5BDB`;界面里的选中 / 光标 `#3B94F7`),其余全是墨黑 `#16171A` 和纸灰。品牌 Logo 保留原色、只占小面积。不出现红黄绿、黄色荧光笔、白光扫字、划线否定 |
| 字 | 图上只有三种字:部件名(思源宋 900 压 .86 + 英文缩写 JetBrains Mono)、编号(mono 强调色)、真实界面里的原文。不放解释句(交给口播),不放出处小字 |
| 容器 | 不加卡片、托盘、圆角底板;主角是一块实心油墨块;真实界面才装窗口(无地址栏 = 不露网址) |
| 数量 | 同屏 ≤ 5 样,每样都挂在自己那句口播的词上;图越长越大,靠取景守住:旧部件出框或压到 40%(`dimTo` / `Term state="dim"`)。收尾全图是唯一例外 |
| 新词强调 | 新词第一次落定时色块从字后扫过一次(block-sweep 11 帧);全片 ≤ 12 处,相邻两处隔 ≥ 10 s,不够就只印编号不扫 |
| 钢笔 | 一章只画关键的两三条线,其余部件用油墨「印」上去(`printIn`:1.15 倍微虚 → 1,6 帧),别每条线都等笔 |
| 转场 | 只有三种:镜头在图纸上平移(换章)、推进去(推进油墨块 / 窗口)、窗口开合。不用 GL 转场、闪白闪黑 |
| 章节 | 章节号和章节名印在区域左上角(`ChapterHead`,章节卡是图纸的一部分),配一句提问式口播,停够 1.5 s |

## 文件和导出

| 文件 | 导出 |
|---|---|
| `theme.tsx` | `BP` 色板、`<BlueprintTheme palette>`(换强调色包一层就行)、`useBP`、`BP_FONT`、`INK`(四个滤镜的 `url(#bp-ink-*)`)、`alpha(hex, a)`、`bpText`、`clamp` / `outCubic` / `inOutCubic` / `outQuad` |
| `math.ts` | `rnd`(确定性伪随机)、`lerp`、`ramp`、`lerpRect`、`life`(淡入淡出)、`dimTo`、`rollNum`、`groupDigits`、`bez` / `bezD`、`polyAt` / `polyD`,类型 `Pt` / `Rect` |
| `ink.tsx` | 纸和油墨:`InkDefs`、`Sheet`、`PaperLight`、`ScreenFinish`、`gridBackground`、`printIn` / `Printed`、`InkBlock`、`Term`、`SweepWord`、`SplitTerm`、`GreyChip`、`InkLine`、`RevealX`、`TickLine`、`CutMark`、`InkFrame`、`InkTag`、`BlueCheck`、`BlueBox`、`InkToggle`、`DinText`、`ChapterHead` |
| `pen.tsx` | `Pen`、`penPose`(一笔)、`penMulti` / `strokeProgress`(多笔)、`loopPts`(手绘圈)、`qPts` / `dotPts`(问号)、`penDuration` |
| `float.tsx` | `PaperWindow`、`Sticker`(白底 + 透明 Logo)、`AppIcon`(方形官方图标裁圆角)、`stickerPos`、`CropWindow`(截图只露一块 + 描框)、`blurClose`、`Slip`、`TornSlip`、`tornClip` |
| `tokens.tsx` | `TokenTile` / `tokenW` / `tokenRow`、`CrackPiece`(纸条碎片 ⇄ 词元方块)、`Candidates`、`CandRows`、`AnswerLine`、`AnswerChars` / `slotLeft` / `FlyChar`、`TokenCounter`、`RuledPaper`(CoT 草稿纸) |
| `params.tsx` | `ParamGrid`(参数格)、`QASlip`、`QAFlow` / `MiniCard`、`TextSheet`、`FileShape` / `FileDigits`、`LaptopGlyph`、`ChannelGlyph` / `ChannelLabel`、`WaveBand` |
| `stage.tsx` | `BlueprintStage`(整片骨架)、`BlueprintFrame`(单镜 / 风格帧)、`MovingPaper`、`chapterCamera`、`isPanning`、`chapterLastFrame`、`BlueprintMosaic` / `mosaicTiles` / `mosaicCamera`、`blueprintStageDuration`,类型 `Layer` / `BlueprintChapter` |
| `map.tsx` | `SummaryMap`、`MapGroup` / `MapRow` / `MapGlyph`、`MiniMap` / `MapChip`、`GridSheet`、`IssueStamp`、`summaryMapDuration` / `issueStampDuration` |
| `timeline.ts` | `penLine`(钢笔长线音效)、`cueLookup`(按字幕找帧) |
| `world3d.tsx` |3D 纸面世界 `PaperWorld` / `Area` / `Stand` / `camAt` / `front` / `oblique`(类型 `Region` / `Cam3D`,`SHEET_3D` 18000×14000);出退场 `focusIn` / `FocusIn`(原位对焦入场)、`recede`(留场后退);英文斜体衬字 `EnItalic` / `FONT_PLAYFAIR`(Playfair Display Italic,字体在 `public/library/fonts/PlayfairDisplay/`)|
| `parts.tsx` |`YearHead`(年份章,词晚 `YEAR_HEAD_WORD_DELAY` 8 帧印上)、`PartLabel`、`ProgramBox`、`ApiPipe`、`MonoLines` / `MonoSlip` / `SlipLine`、`ToolTag`、`PlugHub` / `tangleD`(一团线 → 一排插口)、`TerminalFrame` / `TermLine`、`SkillFolder`、`SkillPage`、`ServerBox`、`FocusWindow`、`YearTimeline`、`StairTimeline`、`LoopArrow`、`CompareTable` / `TableRow` / `TableSpec` / `TABLE_SPEC` / `TableTimes` / `compareTableTimes` / `compareTableDuration` / `tableTextW`、`ptsD` |

### 主要 props

| 组件 | props |
|---|---|
| `BlueprintStage` | `chapters: {id, from, to?, region:[列,行], C}[]`(from = 全片帧;`C({layer})` 按 paper / float 各画一次,坐标是区域内 1920×1080);`outro?: {from, C, cam?}`(from 起整个世界交给它);`pan` 18 / `panPre` 8(平移从章节起点前 8 帧开始);`motionBlur` `{samples 6, shutterAngle 200}` 或 `false`;`light`(默认 `PaperLight`,`null` 不要);`finish`;`children` = 最上层(字幕、声音) |
| `BlueprintMosaic` | `tiles`(`mosaicTiles(chapters, outroFrom)`:每章冻在平移开始前一帧)、`layer`、`cam`(`mosaicCamera(f, {from, dur 32, fromRegion, center, zoom 1/3, backAt?, backDur 28})`,back = 推回 1 倍的进度,拼图按 1 − back 淡掉) |
| `Term` | `x, y, num?, zh, en?, size 64, state: new / lit / dim / grey, sweepAt, align: left / right / center, enBelow`。出现时机自己包 `Printed at` |
| `SplitTerm` | `cx, y, num, left, right, leftAt, rightAt, leftSweep?, rightSweep?`(两半各自印、各自扫) |
| `InkBlock` | `x, y, w 480, h 300, label "LLM", labelSize, dim, color` |
| `InkLine` | `d, progress 0–1, width 3, color, arrow {x, y, angle}, dash, opacity`;dash 线不能按 progress 画,包 `RevealX x` |
| `Pen` | `x, y`(笔尖)、`width 420, lift 0–1, opacity, flip(默认笔杆朝右下), rotate, prop`;位置用 `penPose(f, {enter, draw:[d0,d1], leave, at:(t)=>Pt})` 或 `penMulti(f, enter, strokes, leave)` 算,返回 null = 不在画面里 |
| `Candidates` | `x, y, items [{ch, p}], at, barLen 300, winner 0 / null, hideWinnerCharAt, fadeAt, opacity` |
| `AnswerChars` | `x, mid, chars, ats [{at, pop}], slot {from, to}, adv 46`;`slotLeft(x, n)` 算第 n 个空位 |
| `ParamGrid` | `x, y, cols, rows, cw 128, rh 50, printAt, rolls [{from, to, density}](预训练整面闪)、waves、patches [{at, hit(r,c)}](SFT 一片变强调色)、flashAt、theme paper / ink、colOpacity` |
| `QAFlow` | `p`(三次贝塞尔 4 点)、`start, count, gap 6, dur 24, clip [x0, x1], items` |
| `CropWindow` | `x, y, w, ch, title, src, img {w, h}, crop {x, y, w, h}(原图像素), icon?, box? {at, r}` |
| `SummaryMap` | `groups [{id, title, x, y, row?, items [{num, zh, en?, glyph}], link? [x, y], litAt?}]`、`center {x, y(块中心), w 350, h 220, num, zh}`、`at`(不给 = 静态全图)、`step 4, litAll, dim .38, style` |
| `MiniMap` | `terms`(第一个是中心块下的词,其余平分左右两列)、`w, h`(所在纸的尺寸)、`s`;外面套 `GridSheet` |
| `IssueStamp` | `land`(落定帧 = 落幕重击)、`series`、`num`、`cx, cy, size 176, rot −7` |
| `ChapterHead` | `num, title, at`(编号开始砸)、`dimAt`(之后压到 35%)、`x 110, y 54` |
| `YearHead` | `year, zh?, en?, at`(年份开始砸;不给 = 落定)、`x 96, y 50, dim`;词排在年份下面 |
| `ProgramBox` | `r {x, y, w, h}`、`label "程序"`、`sub?`、`size 64`、`dim`;墨线方框,和实心的 LLM 油墨块区分 |
| `ApiPipe` | `cx, y0, y1, w 84, progress, width 4, dim`:两根平行墨线连 LLM 底边和程序顶边 |
| `PlugHub` | `cx, y0, gap 60, n 10, spread 560, t`(0 一团线 → 1 一排插口)、`tangleGhost .1`、`busLabel "MCP"`(null 不写) |
| `TerminalFrame` | `x, y, w, h, lines: TermLine[]`(`you` 你说的 / `tool` 工具调用 + `arg` / `ask` 允许·拒绝 / `out` 灰输出 / `blank`)、`size 30, cursor, title "终端"` |
| `SkillFolder` | `x, y, w 420, name, desc, tokens?, lit, rotate, dim`;w < 250 时标签条会漏出文件夹,要小就整体 scale |
| `FocusWindow` | `x, y, w, title, src, img {w, h}, crop, focus: Rect[]`(只有这些块清楚,其余糊 + 压 `dimTo .78`)、`box?`(描框)、`logo?` |
| `StairTimeline` | `items [{year, en}]`、`x0 70, y0 210, dx 150, dy 146, size 108, yearSize 44, end`(末端箭头 x)、`yearColor`(封面系列红要单独传) |
| `CompareTable` | `f, rows: TableRow[]`(`num, en 或 zh, year, solved, short`)、`tt: TableTimes`(按口播 cue 写,或 `compareTableTimes(start, n, step 36)`)、`spec = TABLE_SPEC`(宽 1620、表头 84、行高 110、四列)、`back? {from, to}`(最后一行回指某一行,要配 `tt.back`) |

## 怎么拼一条「图纸讲解」片

1. **全片一条时间线**:`scripts/timeline.py` 出 `data.ts`(`SEGMENTS` / `CUES`);`const { segFrom, cue, at } = cueLookup(CUES, SEGMENTS)`。章组件里的时间一律写**全片帧**,按字幕挂:`const T = { tokens: at("s01c", "Token"), close: cue("s04a", "这叫闭源").to }`。改人声重跑 build_timeline,画面自己跟着走。
2. **一章一个组件、一块区域**:`export const ChapterA: React.FC<{layer: Layer}> = ({layer}) => layer === "paper" ? <PaperLayer/> : <FloatLayer/>`。坐标是这块区域的 1920×1080;区域在大纸上的位置写在 `CHAPTERS` 的 `region`(相邻章节放相邻区域,平移方向就是阅读方向)。
3. **整片**:
   ```tsx
   const CHAPTERS: BlueprintChapter[] = [
     { id: "H", from: 0, region: [0, 0], C: ChapterH },
     { id: "A", from: segFrom("c01"), region: [-1, 0], C: ChapterA },
     ...
   ];
   <BlueprintStage chapters={CHAPTERS} outro={{ from: segFrom("s06a"), C: ChapterG }}>
     <BoxedSubtitles cues={CUES} hide={SUB_HIDE} weight={500} />  {/* desktop-ui-kit 底框字幕 */}
     <SoundLayers />                                              {/* sound-kit 三层 */}
   </BlueprintStage>
   ```
   换强调色:外面包 `<BlueprintTheme palette={{ accent: "#…" }}>`。
4. **换章**:平移从 `from − 8` 开始 18 帧(bezier .6,0,.3,1 + 运动模糊),前一章最后一个动作带着镜头冲进下一章;新章的 `ChapterHead at={from}` 在平移落定时砸下(配乐换曲的首拍就是「0X」落定那帧 = `from + 14`)。
5. **推进去**(推进油墨块看参数):别放大油墨块那一层,在屏幕坐标里按当前尺寸**重画**(`lerpRect(块, 大框, t)`),边长到 ~2.5 倍时墨色换成 `InkFrame` 一圈墨线 + 左上标签,里面放 `ParamGrid`。
6. **收尾**:`outro.C` 里先画 `BlueprintMosaic`(各章冻在最后一帧,镜头拉远到 1/3 看整张图),再在 `backAt` 推回 1 倍、拼图淡掉、`SummaryMap` 一行行印出;最后一句说完 `IssueStamp` 和落幕重击同一帧盖下。
7. **单镜 / 风格帧**:`<BlueprintFrame above={浮起来的}>{印在纸上的}</BlueprintFrame>`。
8. **声音**:钢笔长线 `...penLine(at, 帧数, "说明")`(sound-kit `explainer` 的 `pen-line`);钢笔落纸 `pen-set`(`byPeak`)、打勾 `pen-tick`、纸条切成词元 `token-split`、印上 `ink-press`、置灰 `gray-out`、窗口 `win-open` / `win-close`、落幕 `curtain-hit`。密度:钩子 ≤ 45 / 分钟,正文 20–30,收尾 ≤ 15;次要的印上不配。

## 坑

- 🔴 **描框 `BlueBox` 的右边线被裁掉**:框线是元素外面一圈 box-shadow,「从左往右画出」的 clip-path 画完时右边停在 0%,正好裁掉右侧那圈。现在右边裁切按像素算,画完退到线外 width + 4 px。自己写别的「外描边 + 裁切显影」也要四边都留余量。

- 🔴 **墨线滤镜要 `filterUnits="userSpaceOnUse"`**(`bp-ink-line` 已经这样写):SVG 滤镜默认按元素外框算作用区,纯水平 / 竖直的线外框高度(或宽度)是 0,整条线被裁掉、什么都不显示。自己写别的线状元素也用 `INK.line`,不要用 `INK.edge`。
- 🔴 **放大 3 倍以上的层别带 SVG 滤镜**(油墨块、`INK.*`、drop-shadow 都算):Chrome 给带滤镜的层建离屏面,超过纹理上限会先缩小再贴回去,字形错位、发糊,单帧 still 常常复现不了。推进油墨块按上面第 5 步在屏幕坐标里重画;`BlueprintMosaic` 是缩小(≤ 1 倍)不受影响。
- **候选条的胜出字要隐藏**:胜出的字用 `FlyChar` 从候选行飞进空位时,同一帧给 `Candidates hideWinnerCharAt`,否则候选行里还留着一个,画面上同时有两个「像」;`fadeAt` 让整组 4 帧淡掉(一般和飞走同一帧,demo 晚 10 帧是为了截图里看得见)。
- **按字幕找帧**:build_timeline 生成的 `cue` 按「包含」找第一条,短字幕会先命中前一条(:单独成一条的「算」先命中了「…算不算…」)。用 `cueLookup` 的 `cue` / `at`(先找文字完全相等的一条,再按包含找,`nth` 取第几条);手写就按整条文字 `CUES.find(c => c.seg === s && c.text === "算")`。
- `SweepWord` / `SplitTerm` 的 `sweepAt` 不给 = 不扫。 原版默认 −999,等于「早就扫完」,不传就整块变蓝;时改了。
- 虚墨线(`dash`)不能按 `progress` 画出,外面包 `RevealX x={…}` 按 x 从左往右露出。
- `InkDefs` 每个场景放一次(`BlueprintStage` / `BlueprintFrame` 已放);滤镜 id 是 `bp-ink-*`,和 原版的 `ink-*` 不通用,搬旧代码时替换成 `INK.*`。
- 入场动画写 `transform` 会盖掉元素自己的 `translateX`(`Term align=center` 靠它居中):出现时机用外面包一层 `Printed`,别直接往 `Term` 的 style 里写 transform。
- 拼图收尾用 `<Freeze>` 把每章冻在某一帧:章组件必须是帧的纯函数(不能有 useState / 累计状态),否则冻出来的画面不对。
- 窗口、纸条、钢笔这类有投影的东西别画在 paper 层:窗光会压在它们上面(变脏),投影方向也乱。纸条(`Slip` / `QASlip`)在 里是印在纸上的提示词,画在 paper 层可以;真实界面窗口一律 float 层。
- 拉远到 1/3 时 2 px 网格线会细到看不清,这是对的(全图是一样东西);别为了拉远加粗网格。
- 合规:`PaperWindow` 没有地址栏,截图里的网址、二维码、下载地址先裁掉或打码(`src/library/redact`)。
- **对比表的格子是两层**:外层负责竖直居中(`translateY(-50%)`),里层负责 `printIn` 印上。印上的 `scale` 会整条盖掉同一层的 transform,写成一层字就会往下掉半行。
- **一团线要真随机**:`tangleD` 用确定性哈希给每根线的两个控制点随机偏移(横 ±260、纵 ±240);按线号规则偏移,一百根叠起来像编织纹,不像缠成一团( 自审时改过)。
- **截图里有绝对化用词、价格、安装命令**:用 `FocusWindow` 只露要说的那句,其余糊到读不出(:Claude Code 文档里的「最」字;对焦框收窄到只框那半句)。
- `LoopArrow progress = 0` 时不画(否则圆头线帽会留一个强调色圆点)。
- 封面上用这套部件:蓝图主题的 `c.accent` 是**蓝**,AI 扫盲封面系列的强调色是红 `#B8322A`,红色的地方直接传颜色(`StairTimeline yearColor`),别用主题色。

## rag.tsx / docs.tsx · RAG 与知识库部件

demo:`FX-BlueprintRag`(一张静帧一览)。讲知识库、文件处理、检索类的题目直接用。

| 组件 | 作用 | 要点 |
|---|---|---|
| `DocThumb` | 真实文件缩略页:`kind` = docx / pdf / pptx / xlsx / scan / png / chat / md | 系统预览缩略图样式(类型色条 + 扩展名角标 + 有内容的页面),不带任何品牌 Logo;`name` 在页下方,成摞时只给最上面那份传名字,否则被上层压住一半 |
| `ManualPage` | 手册封面 + 目录页,`lit` 高亮第几章 | |
| `SHADOW` | `float` 普通浮起 / `front` 压到前景 | 叠放时前面那张用 `front` 拉开前后景 |
| `Pipeline` + `NINE` | 九步流程条(离线五步 / 在线四步,中间一道竖线) | `state`:now 实心 / done 墨线 / todo 虚线;`inserted` 蓝格 = 演进插进来的步骤;当顶部导航用时外层 `scale(.8)` |
| `Cabinet` | 知识库柜子(部门名 + 两格抽屉) | `lit` 变强调色;成组出现时落下要错开 |
| `Chunk` | 切出来的一块(纸条 + 编号) | `lit` 找到的那块 / `bad` 被切坏的;只给「切出来的块」这个概念用,别拿它当通用文字卡 |
| `DotCloud` | 向量点图:点 + 问题点 + 最近邻圈 | 坐标是容器内像素 |
| `InkTable` | 油墨表格,`lit` 高亮一行 | 表格类镜头固定全景,靠逐行印出 / 高亮移动视线 |
| `PickList` | ✓ / — 推荐清单 | 每组方法收尾给推荐用 |

坑:这些部件出过的问题都是**布局**(砸下 / 放大过程扫到旁边的字、成摞文件名互压、表格底和下面的标签贴太近),走查看入场过程帧。
