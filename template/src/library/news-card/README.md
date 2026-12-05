# news-card · 深色新闻卡
代码绘制的报道卡：媒体票签+日期、左侧红条生长、标题滑入、重点短语红色荧光笔从左扫过、摘录淡入。**背景透明**（叠加用），底色由所在场景提供。多卡接力用 Sequence 排列。
- props：`card{source,date?,title,highlight?,excerpt?}`、`accent`、`width=1240`
- 时长：`newsCardDuration(tailFrames)`（入场动画 30 帧 + 停留）
- 素材：纯文案，无图片依赖
