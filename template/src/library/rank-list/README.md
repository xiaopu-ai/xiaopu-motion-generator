# rank-list · 手机榜单页（名次在页面里变化）

两个 Logo 上下换位置「看不出到底什么意思，get 不到榜单的逻辑」。所以排名类数据要画成看得懂的榜单界面，名次变化在页面里发生。

demo：`FX-RankList`（纸桌上一部手机，第 6 名往上超车 → 停在第 2 → 和第 1 换位，落定后染蓝）。`FX-DesktopUiApps` 里还有一份装进「iPhone 镜像」窗口的版本。全部用代码绘制，不需要素材。

## 用法

```tsx
import { RankList, RankListScreen, rankListDuration, type RankRow } from "src/library/rank-list";

const rows: RankRow[] = [
  { key: "a", name: "某 App", sub: "效率", icon: "xxx/appicon.png", clear: true }, // rows[0] = 开场第 1
  { key: "b", name: "随手记账", sub: "财务" },                                        // 上下文行：虚化，图标代码画
  // …
  { key: "m", name: "主角", sub: "生活", icon: "xxx/hero.png" },                      // mover
];
<RankList x={750} y={110} width={430} rows={rows}
  mover={{ key: "m", keys: [{ at: 20, pos: 7 }, { at: 50, pos: 2 }, { at: 66, pos: 2 }, { at: 80, pos: 1 }] }} />
// 只要屏幕：<RankListScreen …/>，放进 paper-desk-kit PhoneShell，或 desktop-ui-kit PhoneMirror（size={[710, 1520]}）
```

| Prop | 默认 | 说明 |
|---|---|---|
| `rows` | — | 按开场名次排好。每行有 `key`、`name`、`sub`；`icon` 可以是 staticFile 路径或节点；不给 `icon` 时用 `tile` 双色渐变 + `glyph`（ring / dot / bar）画一个低饱和图标；`clear` 表示这一行是清楚的，其余行做景深虚化 |
| `mover` | 无 | 被「拿起来」超车的那一行：`key`，加上名次关键帧 `keys: {at, pos}[]`，相邻两帧之间用 inOut。经过的行往下让一格（smoothstep），起点以下的行不动。只能往上走 |
| `title` / `tabs` / `activeTab` / `back` | 排行榜 / [付费 App, 免费 App] / 1 / App | 导航和分段控件；`tabs={null}` 表示不画分段 |
| `visible` | 8 | 显示几行（行高 160，第 1 行顶在 y 372） |
| `accent` / `litRgb` | `#0A7AFF` / `59,148,247` | 返回按钮的蓝 / 落定后那一行染的颜色 |

另外导出：`rankPos(f, keys)`，表示 mover 在某一帧的名次（小数）；`rankListDuration(keys, hold=30)`；`RANK_ROW_H`。

时序：mover 在第一个关键帧前 4 帧被「拿起来」（白底加投影、放大 1.03），最后一个关键帧后 8 帧放下，同时染一层蓝（10 帧）。名次数字固定在左列，那一格上有清楚的行时对焦，否则跟着景深虚掉。

## 素材规格

- 只有真正上榜、有出处的那一两个 App 用官方图标，`clear: true`。上下文行不写真实 App（否则就是编排名），用虚构的通用名加代码画的图标，整行虚化到读不清。
- 名次和时间要有出处（官方新闻、榜单截图），在口播里引用化（「官方数据」「XX 自己说」）。

## 坑

- 🔴 **合规**（投不了 DOU+ 的根因之一）：不画「获取 / 下载 / 打开」按钮，也不画地区标签（「美国」）。榜单只留名次、图标和名字，本组件已经去掉了这些。口播也别同时说「上架美区」「只在美国能用」。
- 上下文行原来用灰色字形条，看着像加载中的骨架屏或占位符，所以改成了真文字加虚化，不要改回去。
- 虚化的行每帧都带 `filter: blur`，手机放得很大、推镜头很近时注意性能。镜头推近 3 倍以上时，先看 「放大很多倍的元素不能带滤镜」那条。
