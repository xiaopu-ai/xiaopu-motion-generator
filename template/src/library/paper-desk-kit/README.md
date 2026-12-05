# paper-desk-kit · 讲解片质感组件

本目录把讲解片常用的材质 / 光 / 阴影 / 转场做成可复用组件,参数来自逐像素实测。字体和文字效果见同目录 `typography.ts`(按 `` 实测,待补)。

demo:`FX-PaperDeskKit`(纸桌 + 窗口卡 → 去色溶解 → 暗底原文卡 + 景深 + 荧光笔 → 标题卡 → 数据底);`FX-PaperDeskKit-Night`(夜桌 + 年份台历,`PaperDeskNightDemo.tsx`);`FX-PaperDeskKit-Track`(口播骨架件:白道具上色 / 印内容 → 暗角切换进实拍 → 叠化出实拍到真实手机样机 + 字幕轨,`PaperDeskTrackDemo.tsx`)。

## 组件

| 导出 | 用途 | 关键参数(默认 = 实测值) |
|---|---|---|
| `PaperDeskBg` | 亚麻纸桌底(参考片主舞台) | `variant="window"`(15° 窗影,周期 524px,重暗角)/ `"plain"`(纯暗角,中心下移);`tone="neutral"` = 灰白窗影底(无布纹);`scale` 推镜(纸和光一起放大,暗角不动) |
| `PaperDeskBg variant="desk"` / `WindowLight` | 桌面版纸桌底 / 借光层 | 桌面版:底色 #FFFCF9、窗影 ×0.75、窗光衰减 ×0.35、轻暗角(角落 ≥0.80),给纯画面口播当默认底和桌面舞台壁纸;`WindowLight` 给纯平屏幕底叠中性窗影 ×0.7 + 轻压四角。🔴 窗影只压壁纸 / 桌上实物,不压窗口和字。原来的 `window` / `plain` 不变 |
| `DarkCardBg` | 原文卡 / 标题卡底 | `#171717`(标题卡传 `#141414`),纯平;默认叠 0.6% 静态噪点防抖音二压色带 |
| `DataCardBg` | 暗棕数据卡底 | 20 段实测横向渐变 + 底部压暗;`haze` 可加一团彩色雾 |
| `StaticNoise` | 静态噪点层 | 三条参考片都**没有**逐帧跳动的颗粒,别加动态颗粒 |
| `SHADOW` | 投影 token | `card` / `titlebar` / `disc` / `capsule`:单层、光从右上、α 0.40–0.56;桌面组件用的 `screen`(屏幕底上的窗口 / 卡片,柔两层)、`winPaper`(纸桌底上的窗口)、`dock` |
| `WindowCard` | 概念卡(浏览器窗口卡) | 直角卡身微弯板渐变 + Safari 样式标题栏(三色点、侧栏、前进后退、地址栏、加号、标签页)+ 实测投影 |
| `EdgeDof` | 原文卡左右边缘景深 | 中间 32%–68% 清晰,两侧 σ→2px;内容渲两份 |
| `BlurIn` | 文字由虚到实 | 20 帧,前 4 帧保持模糊,σ 3.5→0.8 |
| `Highlighter` | 荧光块 | **不透明实色**,11 帧实测前缘关键帧,前缘 45px 羽化 |
| `titleGlow` / `CornerDot` | 标题字外发光 / 标题框角点光 | 两段 text-shadow(11px .27 + 53px .51);19px 方形核 + 蓝雾 |
| `DesatDissolve` | 去色提亮溶解(招牌转场) | 19 帧:出画层去色 35%,入画层先 darken 混合再普通溶解;叠卡放外面不参与 |
| `CornerTitle` | 左上角大字标题 | 只写这一镜「是什么」(例「Agent 群聊」),不写出处 / 免责。`face="serif"`(默认,思源宋体 900 压 84%)/ `"sans"`;`tone="ink"` 亮底枪灰金属(底边亮线 = 压印感)/ `"chrome"` 暗底银色金属;落定后一道高光扫过;`scrim` 放实拍上时左上柔和压暗 |
| ~~`SourceTag`~~ / `Key` | 出处标签 | `variant="bar"`:深色网格底条 + 思源宋体 800 米白、关键短语 `<Key>` 浅黄 `#F3FA90` + 英文斜体小行,整组压 80.6%(照134s);`"plain"`:纸底上的浅灰「信息来源 XX」+ 文档小图标(照参考片 168s) |
| `NewsShot` | 新闻 / 官方页截图证据 | 按标题区裁好的截图出血放大 + 3D 倾斜 + 左右景深;`marks` 按图片像素坐标扫黄色荧光笔(正片叠底,字还是黑的);`cropH` 只露上半截、`cropY` 从中间开始露;children 是跟着倾斜走的叠加层。**引用一句话时优先用 `ArticleFocus`,别把截图截成小块漂着** |
| `FocusStage` / `ArticleFocus` | 全屏对焦(引用文章 / 评论里的一句话) | 整页平铺铺满全屏,`cams` 关键帧让镜头跟着口播移到这句(缓入缓出),`focus` 到点后焦点以外压暗(默认 34%)+ 轻虚化,焦点框羽化;`marks` 荧光笔、`overlay` 跟着页面走的手绘线;前景道具 / 标签由调用方叠在上面。`ArticleFocus` = 一张整页截图,`FocusStage` 可以放任意界面(如评论流) |
| `DeskCalendar` | 撕页台历(时间线道具) | 道具库 `desk-calendar.webp`(Codex 生成,正页空白);`page` 印月份 / 大数字 / 年份;`tear` 0→1(线性走 `CAL_TEAR_FRAMES` = 20 帧)撕掉这一页露出 `next`:页底朝镜头掀起、纸在 40% 处弯、在下一页上投影 → `CAL_TEAR_AT` 处从撕口断开 → 往左上方加速甩出;撕纸声的峰对准 `tTear + round(CAL_TEAR_AT × CAL_TEAR_FRAMES)`;s03–s04 用同一本台历贯穿时间线 |
| `YearCalendar` / `YearPage` / `PageTear`(`year-calendar.tsx`) | 年份台历 | 和 `DeskCalendar` 同一个道具、同一种撕页(掀起 8 帧 → 撕口断开),两处不同:正页印「英文小标 + 四位年份 + 一个词」(`wordAt` 词晚一点印上);撕下的页不甩出画,丢到台历旁的桌上一页压一页(`tears[i] = {at, to: {dx, dy, rot}}`,15 帧落定);`deadAt` + `deadPages` 几页 3 帧内一起置灰下沉(「一直没做成」);`accent` 页上的强调词色。撕纸声峰对 `at + YEAR_CAL_LIFT`;`yearCalendarDuration(tears)` |
| `NightRoom` / `NightLaptop` / `DeskPool` / `NightVignette` / `NightDesktop`(`night.tsx`) | 夜桌(钩子 / 片尾) | 同一张纸桌关掉窗光,唯一光源是笔记本屏幕(冷白 `NIGHT_SCREEN_LIGHT`):`NightRoom` 暗房间 + 压暗纸纹(放机位层外,推拉不露边);`NightLaptop` 机身压暗 + 屏幕光从上往下照亮键盘面(机身轮廓当蒙版 screen 混合),屏幕内容不受影响,按 `NIGHT_SCREEN` 1600×923 排版;`DeskPool` 屏幕光落在桌上的光斑;`NightDesktop` 深色壁纸 + 深色菜单栏(`app` / `menus` / `date` / `time`,不放苹果 Logo);`NightVignette` 最上层暗角。`glow` 0–1 联动屏幕变暗 |
| `QuoteBar` | 黑条引用(原话) | 中文黑色直角条 + 思源宋体 900;英文黑胶囊 + PT Serif(照参考片 168s / 256s) |
| `CommentThread` | 模拟评论区 | 暗色 App 界面(不仿任何平台):帖子 + 评论逐条弹出、心形变红;`likes` / `time` 可选,没有出处的数字不要编(不写就只显示心形);名字头像统一打码,标题栏默认「评论」 |
| `GridPaperBg` / `TornStrip` | 网格纸底 / 撕边纸条 | 64px 灰网格 + 纸噪点 + 柔暗角;纸条左右锯齿撕边 + 投影 |
| `HandPath` | 马克笔手绘线 | SVG + 湍流位移手抖;`progress` 按笔画长度画出,可带箭头(手写弧线版数据、划掉、红圈) |
| `HalftoneWord` | 网点巨字 | 字形里铺深色网点 + 投影(照「关键级」「全才」) |
| `CornerMarks` | 四角选框 | 四个 L 角 + 角上小方块(照 worker 6s) |
| `Prop` 的 `tint` / `printSize` + children | 白色 / 单色道具上色、印内容 | 🔴 白色 / 单色、表面空白的道具不能直接上屏。`tint="#7DB8F0"`:用道具轮廓当蒙版正片叠底一层颜色,明暗保留(键帽);`printSize={[原图宽, 原图高]}` + children:按道具原图像素坐标排版要印的内容,整体正片叠底、纸纹透出来(登机牌、清单本)。上色 / 印内容时一般配 `gray={false}` |
| `PhoneShell` / `PHONE` / `StatusBar` | 真实手机样机 | 道具库 `smartphone-alt.webp` 做壳(比代码画的 `PhoneMockup` 更像实物, 全片和封面用的这个);界面按 `PHONE.sw × PHONE.sh`(710×1520)排版,刘海用同一张图裁出来盖回去;`StatusBar` 只有 9:41 + 电池 |
| `LaptopMockup` | 真实电脑样机 | 道具库 `laptop-mockup.webp`(Codex 生成的银色笔记本,屏幕已抠绿);children 按 1600×923 排版自动缩进屏幕,带玻璃反光和投影。设备别再用色块拼 |
| `FlyBy` / `wipeMask` | 实物飞过转场(默认用这个) | 飞机正常大小从左往右飞过去,不放大、不盖满;换镜分界 x = speed × t 跟着飞机走,上一镜用 `wipeMask(b)` 只留分界右边(镜头 tail 压在下一镜上面) |
| `FlyPast` | 实物冲向镜头盖满全屏 | 抠好的实物侧面图(如客机)三段:完整外形从画左飞入 → 冲向镜头放大、`band`(机身)盖满全屏 → 往右上方掠出揭开下一镜;硬切放在盖满后的第一帧(`from = 切点 − (floor(frames × coverAt) + 1)`);水平运动模糊跟速度走 |
| `SoftCut` / `SoftOut` / `VignetteWipe` / `layoutCuts` / `ShotTrack` | 软转场 + 镜头时间线 | 切进 / 切出实拍不要硬切,进 = 暗角切换(`vignette` 16f,中心最暗 55%,不是闪黑)、出 = 叠化(`dissolve` 12f);图形镜头之间照旧踩拍硬切。`layoutCuts(切点表, soft)` 把转场摆在原切点中间(下一镜提前 dur/2 开始,上一镜带 `tail` + `out`);`ShotTrack` 排镜:带 tail 的镜头压在下一镜上面退场,**按序号给 zIndex,前一镜永远在上**(同 zIndex 时后一镜会盖住前一镜的退场),暗角压暗层 zIndex 100,字幕放 ≥200 |
| `BRoll` | 实拍放松节点 | 每 ~20 s 插一段授权图库实拍;全屏 + 调色压到灰度气质(saturate .78 / contrast 1.06 / brightness .94)+ 暗角 + 底部压暗 + 慢推 `push`;不加「示意画面」角标、不放出处小字;`src` = staticFile 路径,`still` 用图代替视频,`start` = 素材起始帧;进出用上面的软转场 |
| `SubtitleLine` / `SubtitleTrack` | 字幕轨 | 照参考片 06/07 实测:思源黑体白字 + 右下投影、无描边无底框、禁折行;`cues` = data.ts 的 CUES(整片帧号);`hide` 区间隐藏(画面已有同义大字时),`light` 区间投影加深(浅纸底)。纯画面口播用 desktop-ui-kit 的 `BoxedSubtitles` |
| `CodeTerminal` | 深色代码终端 | One Dark 配色 + 行号 + 按字符打出;`visibleLines` 写到下面自动上滚;和 Safari 白窗口区分开,别在一帧里堆同款窗口 |
| `P` / `X` / `useMotion` / `Anim` | 素材出场 / 退场预设( 逐帧实测) | `P.anchor`(主体短滑入)、`P.unit`(标准信息单元:淡入 + 短位移 + 高斯模糊入)、`P.card`(0.88→1 放大)、`P.prop`(道具转正 + 1.15→1 缩小落位)、`P.window`(大窗口升入)、`P.flyIn`(画外带速度进)、`P.label`(小标签上浮 + 模糊入)、`P.slam`(巨字 1.55→1 + 模糊砸下)、`P.title`(分句标题轻落位);`X.up` / `X.through` / `X.split` 退场。**全部不回弹**;时长只看角色和行程 |
| `EASE` / `holdPush` / `pullBack` / `preCut` / `darken` | 实测缓动 + 机位 | slide `1−(1−t)^2.5`、css-ease、material、outCubic、camera inOutSine、exit inCubic;定格慢推、多元素慢拉远、切前加速推近 + 全屏模糊、压暗到空底 |

## 实测里推翻旧拆解的点

- 参考片**没有** RGB 色差、**没有**动态胶片颗粒;原文卡底**没有**暗角(纯平)。
- 窗影是 15°(不是 30°);纸桌窗影版的暗角很重,角落只剩中心亮度的 23–35%。
- 投影比常见 UI 重得多(α 0.40–0.56),这是"实物摆在桌上"的关键。

## 坑

- 布纹 / 噪点纹理 mount 时生成一次(约 0.3–1s),模块级缓存,同参数只算一次。
- 黑色 rgba 渐变叠加 = 乘法,不依赖 blend mode;只有布纹和色温层用 multiply,父层已加 `isolation`。
- ffmpeg 抽的原片 PNG 带色彩块,Chrome 显示会暗 7.6 级:拿原帧做并排比对前先用 PIL 重存。
- 纸底布纹本地看偏强是正常的,抖音压缩后会掉一半,不要为了本地观感调低。
