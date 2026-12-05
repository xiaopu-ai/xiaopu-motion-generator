# pipeline-flow · 横向流程图

节点错峰弹入 → 连线生长 → 光点沿全程扫过 → 可选高亮节点亮环。讲"流程/链路/环节"镜头的通用图形语法(替代静止大字复述字幕)。

## 用法

```tsx
import { PipelineFlow, pipelineFlowDuration } from ".../pipeline-flow/PipelineFlow";

<PipelineFlow
  nodes={["分析", "构建", "测试", "发布"]}
  highlight={3}                 // 光点到达后该节点亮环;-1 不高亮
  caption="他自己的开发流程"      // 图下小注,别与字幕同文
/>
// durationInFrames 建议 ≥ pipelineFlowDuration(nodes.length, tail)
```

- 自包含纯代码,无素材依赖;默认黑白灰冷调,颜色全走 props。
- 节点合并/分裂类变体(如"审核A+B→合并")按本母版的 nodeStyle 语法在正片内手写。
- demo:`FX-PipelineFlow`。

