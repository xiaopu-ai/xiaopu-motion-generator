# cover-kit · 视频封面组件(3:4 / 4:3)+ 文章头图横幅(5:2 / 2.35:1)

字体来自 paper-desk-kit(导入即加载)。
demo:`FX-CoverKit-3x4` / `FX-CoverKit-4x3`(`CoverKitDemo.tsx`)= 一张完整的封面示例,素材在 `public/library/demo/cover-kit/` 和 `public/library/props/`。新封面照它的结构写,主体换成当条片子自己的。
横幅 demo:`FX-CoverKit-5x2` / `FX-CoverKit-235x1`(`CoverKitBannerDemo.tsx`)= 作者文章《我用 Grok Bot 搭了一支 AI 团队》的 X 头图和公众号封面。

| 组件 / 常量 | 作用 | 参数 |
|---|---|---|
| `COVER_SIZE` | 四种尺寸 | 视频 `"3:4"` 1080×1440、`"4:3"` 1440×1080;文章头图 `"5:2"` 1500×600(X)、`"2.35:1"` 1410×600(公众号) |
| `COVER_MARGIN` / `COVER_MARGIN_BANNER` | 四角边距 | 56px;横幅 44px。`CoverPaper` / `CoverCorners` 传横幅 ratio 时自动切横幅参数(窗影更细更长,四角元素收一号) |
| `CoverPaper` | 纸底 / 暗底 | `tone` warm / cool / dark;`base` 覆盖底色;`grain` 颗粒倍数;`window` 右上窗框斜影(亮底默认开) |
| `CoverCorners` | 四角系列元素 + 报头细线 | `tag` 左上栏目标签、`accent` 强调色、`date` 右上日期线、`en` 左下英文副标(`enWidth` 限宽)、`sign` 右下签名(默认「小普」) |
| `CoverLine` | 一行标题 | `size`;`font` serif(思源宋体 900)/ sans;`squeeze` 横向压缩(默认 0.92);`color` |
| `Accent` | 强调色整词 | `color`(默认 #B8322A) |
| `Brush` | 毛笔下划线 | `color`、`thick`(em) |
| `Knock` | 黑块反白 | `bg`、`color` |
| `Caps` | 英文大字距小标 | `size`、`color` |
| `COVER_SHADOW` | 主体落地投影 | 两层:接触阴影 + 远投影,光从右上来 |
| `INK` / `INK_LIGHT` | 标题墨色 | #1C1B1A / #F2ECE0 |

出图:在项目 `index.tsx` 注册 `<Still id="<项目>-Cover-3x4" component={…} width={1080} height={1440} />`,再 `npx remotion still src/index.ts <id>。文章头图加 `--scale=2`。
