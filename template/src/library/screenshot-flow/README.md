# screenshot-flow · 截图走马灯
真实界面截图按固定节奏硬切（默认 0.8s/张），contain 居中+交替微歪斜+同图模糊填边，每张可框选重点区（薪资等）延迟红框 pop，右上计数累加。与 news-anchor-flash 的分工：锚点闪切论证"一个词被反复提到"，走马灯论证"一类东西有很多"。
- props：`shots[{src,imgW,imgH,highlight?,label?}]`、`framesPerShot=24`、`accent`、`counterLabel`、`sfxTick`
- 时长：`screenshotFlowDuration(n, framesPerShot)`
- 素材：截图任意分辨率（组件自适应 contain）；highlight 用原图像素坐标
