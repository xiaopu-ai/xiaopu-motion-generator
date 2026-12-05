# article-zoom · 报道原文怼脸
高分辨率文章截图放大至 focus 段落区（占画布宽 82%）+ 慢速横向 pan + 四角暗角，关键词区半透明红色块衬底（multiply），入场 2 帧白闪。
- props：`src/imgW/imgH`、`focus{x,y,w,h}`、`highlight?`、`panPx`、`whiteFlashIn`
- 注意：focus.w 决定放大倍率，原图文字区分辨率越高越好（≥1600px 宽）
