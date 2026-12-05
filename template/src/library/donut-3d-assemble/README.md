# donut-3d-assemble · 3D 环形图聚合

暗场竖卡上，有厚度的环形图分段沿各自外法线方向逐段卡点飞入拼合，拼合完成后釉面高光扫过一圈，卡片由大倾角沉降到微倾定格（保留厚度可读性）。占比/构成类数据的标准镜头。伪 3D 实现：每段双层 path（底层下移 18px 调暗 38% = 挤出厚度），无 R3F 依赖。

- demo：`FX-Donut3DAssemble`（Lollipop 口味营收占比，零素材）

## props

| prop | 说明 |
|---|---|
| `segments` | `{label, value(占比权重), display(图例金额), pct(图例百分比), color?}[]`，缺省色板 = 白领头段 + 薄荷绿渐深（参考片同款） |
| `title/tabs` | 卡片标题与 tab（tabs[0] 激活） |
| `footerLeft/footerRight` | 环图下方左大数字 / 右百分比（纯字符串） |
| `beat` | 分段入场间隔，默认 9 帧 |
| `holdFrames` | 默认 40 |
| `sfx` | 每段入场 tick + 釉光 impact；正片传 `false` |

## 时长

`donut3DAssembleDuration(segmentCount, {beat, holdFrames})`。

## 坑

- 环图几何写死在 760×930 卡片、460 高 svg 内（cx 380 / cy 228 / 外径 185）：cy 改大环底会出视口被裁（踩过）。分段多于 5 个时图例行会变挤，建议 ≤5 段。
- 卡片终态保留 rotX 9° 微倾——完全摆正会让"厚度"穿帮（侧面投影方向固定朝下）。
- 色板顺序即入场顺序，白色领头段放最大占比（参考片语汇）。
