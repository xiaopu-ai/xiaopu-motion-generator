# chart-draw-glow · 发光自绘线图

近黑暗场中辉光头点拖尾自绘样条曲线（相机贴脸跟随头点移动），画完瞬间面板成形：标题/tab/大数字计数滚动/涨幅票签/坐标轴/面积渐变依次出现，相机拉正拉远大定格（摆正即事件）。数据增长叙事的标准镜头。

- demo：`FX-ChartDrawGlow`（Lollipop 月营收曲线，零素材）

## props

| prop | 说明 |
|---|---|
| `values` | 数据点数组（任意量纲，内部归一化到图高 8%~92%） |
| `title/tabs` | 面板标题与 tab 组（tabs[0] 为激活态） |
| `value/prefix/suffix/decimals` | 大数字计数目标与格式 |
| `pill/pillUp/caption` | 涨幅票签文案、红绿、旁注 |
| `xLabels/yLabels` | 坐标轴标签（yLabels 自上而下，列在图右侧） |
| `accent` | 线/辉光/面积色，默认薄荷绿 `#5EE0B0` |
| `drawFrames/revealFrames/holdFrames` | 画线 66 / 成形 26 / 定格 50 |
| `sfx` | 成形前 riser + 数字锁定 impact；正片传 `false` |

## 时长

`chartDrawGlowDuration({drawFrames, revealFrames, holdFrames})`。

## 坑

- 画 path 和头点取位共用同一套 Catmull-Rom 采样（`pathLength={1}` + dashoffset 画线，JS 弧长参数化取头点），改曲线算法两处要同步。
- 相机 transformOrigin 在暗场阶段逐帧跟随头点坐标，values 首点决定开场画面位置——首点放低（小值起步）开场构图最稳。
- values 至少 2 个点；全相等会被钳到中线（max-min 有 1e-6 兜底）。
