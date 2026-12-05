# portrait-reveal · 人物快推登场
人物照模糊→清晰+快推（fast）或渐亮慢推（slow），灰度+冷暖 duotone，深色径向底，姓名票签延迟滑入。无 src 时渲染代码剪影占位——demo 和素材未到货时都能跑。
- props：`src?`、`name`、`title?`、`tone: blue|warm`、`mode: fast|slow`
- 素材：人物照优先去底版 PNG（需求写入项目 `SHOTLIST.md`）；普通照片也可（底部渐隐融合）
