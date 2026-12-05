# desktop-ui-kit · 讲解片的「桌面设备皮肤」组件

- 颜色、圆角、投影、开合帧数和缓动都是逐像素 / 逐帧实测后定的,集中在 `DUI` / `EASE_DUI` / `WINDOW_FRAMES` 里。
- demo:`FX-DesktopUiKit`(`DesktopUiKitDemo.tsx`):三段三种底;`FX-DesktopUiChapters`(`ChaptersDemo.tsx`):日历章节卡 + 工牌 + 名牌、节点图、社交时间轴;`FX-DesktopUiApps`(`AppsDemo.tsx`):月历盖事件 + iPhone 镜像窗口 + 右上角 App 图标贴纸。素材在 `public/library/demo/` 和道具库。
- 底和装饰可以和 paper-desk-kit 的纸桌窗影互通。搭配规则:
  - 窗影只压壁纸和桌上的实物,不压窗口和字;
  - 全片一个光源(右上),投影朝左下;
  - 界面用柔投影,实物用重投影。
- 字体来自 paper-desk-kit(导入即加载):界面字西文 Inter、中文 UI Sans SC;字幕 UI Sans SC Bold。

## 用法

```tsx
import { AppWindow, BoxedSubtitles, CalloutTag, Cursor, CutTag, DesktopStage, PopOut, RecorderWindow, SelectLabel } from "src/library/desktop-ui-kit";

<DesktopStage surface="paper" menu={{ appName: "小普", date: "Wed Oct 1" }} dock={{ active: ["notes"] }}
  front={<RecorderWindow at={6} open="drop" closeAt={92} close="blur"><OffthreadVideo src={…} /></RecorderWindow>}>
  <AppWindow x={300} y={120} w={1160} h={680} title="备忘录" at={100} open="dock" closeAt={190} close="minimize">
    <SelectLabel at={118} x={70} y={50} text="复古座机" />
  </AppWindow>
  <PopOut src={抠图} x={1180} y={260} w={480} h={380} at={126} inner={[0, 0.3, 0.55, 0.7]} />
  <Cursor path={[{ at: 144, x: 1720, y: 900 }, { at: 164, x: 1420, y: 520 }]} clicks={[168]} label="复古座机" />
</DesktopStage>
<BoxedSubtitles cues={[{ from: 8, to: 92, text: "…" }, { from: 292, to: 330, text: "…", variant: "quote" }]} hide={[[400, 460]]} />
```

## 组件

| 组件 | 作用 | 参数(默认值都是实测,帧数 @30fps) |
|---|---|---|
| `DesktopStage` | 桌面舞台 | `surface`:`paper` 纸桌窗影·桌面版(默认)/ `flat` 纯平 / `flat-light` 纯平 + 借光 / `grid` 平面系网格底;`menu` / `dock` 传给菜单栏和 Dock,`false` 关掉;`dust` 灰尘个数(只在纯平底,默认 150);`introAt` 全片第一个桌面镜头:Dock 升起 22f、菜单栏下滑 20f。窗口画在 Dock 下面一层;`front` 是撑满全屏的录像窗 |
| `useSurface` | 读当前底 | 窗口 / 抠图按它挑投影,菜单栏 / Dock 按它挑实色还是毛玻璃 |
| `FlatWallpaper` / `GridFloorBg` | 单独用的底 | 纯平:#E9E9E9 + 横向细纹 0.76% + 灰尘;网格:蓝灰 #D3DAE4 + 6 个白光斑 + 透视网格 + 1.25% 颗粒(不叠窗影) |
| `MenuBar` / `Dock` / `DEFAULT_DOCK` / `dockSlot(i)` | 菜单栏、Dock、默认图标、第 i 个图标中心 | 纯平底实色(#CDCDCD / #D7D7D9,实测不透明),纸桌 / 借光底毛玻璃;菜单 20.5px 500、App 名 600;Dock 高 132、圆角 32、投影只往下 |
| `AppWindow` | App 窗口 | `open`:`dock` 从 Dock 长出 16f(宽 0.72→1 css-ease、高 0.08→1 slide、不回弹)/ `drop` 标题栏 2f + 内容自顶揭开 19f / `fade` 10f;`close`:`blur` 12f(σ 5f 到 20、缩到 0.82、往上收)/ `minimize` = 实测的「掉出画面」14f(往下掉、缩到 0.57、略往 Dock 一侧偏、不淡);圆角 28(宽 ≥1500 用 35),不描边;投影纸桌底 `SHADOW.winPaper`、其余 `SHADOW.screen` |
| `RecorderWindow` | 相机 App 式录像窗 | 几何 `RECORDER`(视频区约 1862×962);`drop` 19f 自顶揭开,底栏 + 快门 +17f 出、快门 6f 放大;撑满全屏时只有 1px 描边不加投影,缩小摆进场景加柔投影;窗里只硬切 |
| `FlatWindow` | 平面系窗口 | 2px #202133 描边 + 2px 硬投影、圆角 20、标题栏 56 #FCF9F2 + 三个圆点(实心蓝 + 两个空心) |
| `FilmFrame` | 胶片框 | 只包档案 / 老资料实拍:圆角 55、内缘压暗、通道平移 R −2 / B +3(只作用在框里,字幕和标签保持锐利) |
| `PopOut` | 抠图出框 | 干笔刷沿 45° 斜向刷出,两段:卡内部分 12f(`inner` 比例框)→ 出框部分 8f(晚 8f),出框那段留淡笔痕 6f 后收;变换框在揭示完成 +2f 淡入,固定倾角 `boxTilt`(默认 7°),不落正;投影:屏幕底硬边无影(实测),纸桌底用 disc 投影;在世人物保持原色 |
| `TransformBox` | 变换框 | 1px 青蓝 #09BBFA + 8 个实心手柄 16px |
| `Cursor` | 光标 | `path` 关键帧(先加速后急停);`clicks` 按下 0.9(2f 下、4f 回),`ripple` 默认关;`label` 胶囊和光标同帧出、从中心向两侧长 10f、+12f 变实色,Inter 300 26px;`variant="collab"` 多人协作小三角 |
| `SelectLabel` | 选中高亮标签(屏幕系左上标题) | UI Sans SC 500 + 半透明蓝高亮条 + 首尾蓝点;逐字进度 outCubic,`T = 14 + 0.5×字数`;前 7f 字距 0.3em→0;`exitAt` 倒删 12f |
| `CutTag` / `cutTagDuration` | 切角米色标签(平面系左上标签) | 框横向展开 5f → 空心圆 +3f → 填色 +2f → 宽字距逐字 1.7f / 字 → 最后 3f 收字距;#FCF4EB / #23222C、2px 硬投影、切角 15;思源宋 800 横压 .776,字号 = 牌高 × 0.6(默认 57) |
| `CalloutTag` / `calloutTagDuration` | 产品引线标签 | 部件点 → 斜段 11f → 水平段 4f(3.5px #4D8CF4)→ 标签体从拐点展开(CutTag 入场);第一个字对部件名首字 −4f |
| `BoxedSubtitle` / `BoxedSubtitles` | 底框字幕 | 旁白:UI Sans SC 700 55.5px + 1.5px 白描边,黑 α0.5 圆角 12 底框,框高 90,离底 58;`quote` 原声引用:思源宋 700 横压 .79、无底框、轻投影,字中心 y≈930;`quote-sans` 常规黑体版;`hide` 区间隐藏 |
| `SUBTITLE_FONT` | 字幕字体 | 换字体只改这一处 |
| `CalendarCard` | 日历章节卡(`chapters.tsx`) | 窗口从 Dock 长出 → 月份年份 +16f → 事件块擦出 +18f → 标题逐字 +20f → 英文副题 +26f → 正文 `bodyAt` 起每行 12f;标题 UI Sans SC 500 50px #0866CD,正文思源黑 28;搭完至少留 1 s 慢推再切 |
| `BadgeDrop` | 工牌 / 印章落下 | 2f 放大虚影 → 从右上落下 10f,由糊变清;落定帧 = at + 12,`chapter-mark` 音效对落定 |
| `NotifTag` | 名牌(通知卡) | 中心放大 0.12→1 18f material、不回弹;人名 UI Sans SC 500 40px(30px 太小)、头衔 30px;可跨切口保留 |
| `TimelinePage` | 社交时间轴页 | 暗底、年份大字 + 日月 + 照片卡 + 文案 + 点赞行;`stops` 惯性滚到第几条(850px ≈ 48f),峰速 > 80px/f 加纵向运动模糊;照片保持原色 |
| `NodeBoard` | 节点图 / 产品树 | 人物卡 → 圆角连线 14f → 蓝三角箭头 → 产品方块错开 4f 落位;方块里必须有内容 |
| `MonthCalendar` / `MonthEvent` / `monthCalendarDuration`(`apps.tsx`) | macOS 日历月视图 | `year` / `month` 自动排 6 周网格(`weekStart` 周一 / 周日、`rows`),周末底色更灰、非本月日期变灰、每月 1 日写「9月1日」、`today` 实心圆;`events: {month, day, name, icon?, at?}[]` 落成日历自己的全天事件(左竖线 + 同色浅底 + 单行省略,文字收在格子里),`at` 起 8 帧 1.12→1「盖」进去;`accent` 默认系统蓝(macOS 今天圆是红的,片子只用一种强调色时改);撑满父容器,装进 `AppWindow titlebar={false}`(工具栏自带红黄绿) |
| `PhoneMirror` / `phoneMirrorH` | 「iPhone 镜像」窗口 | 只有手机界面的 App 装进来,不和手机样机混排;`src` + `crop`(官方截图里界面那一块,原图像素)或 `children` + `size`(代码界面,如 710×1520);窗口高 = `phoneMirrorH(w, cw, ch)`;`at` / `open` 同 AppWindow |
| `MacShot` | 厂商官方 Mac 客户端截图当窗口 | App Store 截图里裁出的窗口(四角已透明)+ 统一投影 `MAC_SHOT_SHADOW`,圆角按宽度缩放;children 叠在窗口上 |
| `IconSticker` / `stickerCorner` | App 图标贴纸 | 圆角 22.5% 白底方块 + 投影;`src` = 方形 App 图标,单色 Logo 用 children(占 0.62)。🔴 统一放窗口右上角:`stickerCorner(窗宽, 尺寸)` = 相对窗口左上角的位置 |
| `DUI` / `EASE_DUI` / `WINDOW_FRAMES` | 实测色、缓动、开合帧数 | dock 16、drop 19、fade 10、blur 12、minimize 14 |

## 坑

- 帧数都按 30fps 给;从 25fps 的参考片里抄帧数要 ×1.2。
- 窗口开合用整体缩放做(像系统动画),动画中字会被压扁一下,这是有意的;录像窗是 clip 揭开,内容不缩放。
- 界面动画统一不回弹、ease-out。
- `PopOut` 的笔刷蒙版用 SVG `<mask>` + 干笔纹理(feTurbulence 位移),刷完换回普通 `<Img>`。
- 菜单栏、Dock 不放苹果 logo 和苹果 App 图标。讲苹果的片子要用官方素材时,另传 `logo`、`apps`。
- 道具不能是纯白 / 单色、表面空白的。
- 还没做:节点图里「产品方块沿弧线飞到另一棵树」、钞票纸页。用到再做。
