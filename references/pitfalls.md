# Remotion 工程坑

每条都是真踩过的。

## 渲染

- 含 WebGL 的渲染必须加 `--gl=angle`(`scripts/stills.mjs`、`scripts/render.sh` 已内置)。
- 3D 透视(`preserve-3d`)多的片子整片用 `--concurrency=1`:并发时每个标签页的栅格缓存不同,同一帧的字差 1–7 px,成片里字来回抖;单帧静帧、短片段都复现不了,只有长段并发才出。
- `--timeout` 要大于整段渲染的总时长(整片用 `--timeout=1800000`):有的 `delayRender` 句柄在正常渲染里也一直不清,时间一到就报超时退出。
- 全机同一时间只跑一个重任务;两个渲染一起跑会互相拖到超时。
- 局部重渲以后拼回整片:按帧号解码再编码(`scripts/splice.py`),不要 `-c copy` 拼——关键帧处切会丢一帧,后半片整体早一帧,音画差 33 ms。
- 分轨音频不要用整片合成渲(每帧还要解一遍画面里的视频,极慢):人声按时间线用 ffmpeg 拼,配乐和音效用 `scripts/mix.py` 算。

## 代码

- 动效全部帧驱动;三方引擎钉到当前帧。
- 只写 `import "./fonts"` 的模块会被打包删掉(`package.json` 的 `sideEffects` 只白名单了 css):字体加载写成导出函数并显式调用(模板的 `loadFonts()`)。
- 入场动画写的 `transform` 会整条覆盖元素自己的 `rotate` / 3D 倾斜 / `scale`(同一个 style 里后写的赢):基础变换拼在入场变换前面,或拆成两层 div。
- `<Sequence>` 默认铺满且会逃出没有定位的祖先:放进普通 div 时容器要 `position: relative`。
- 带 `transform` 的容器会隔离 `mix-blend-mode`。
- 组件的 prop 不能叫 `key`(React 会吞掉)。
- 放大超出画布的 `<Img>` 如果用了 Tailwind,要 `maxWidth: "none"`。
- 会被推近、频繁变换的字不要用 SVG `<text>`:并发渲染时偶尔拿到别的帧的旧光栅;用 HTML 字或字形路径。
- 慢速持续变化的 `transform`(慢长、慢转)会让字每隔约 9 帧单独跳一帧又跳回来:落定后改成水平慢漂。
- 放大很多倍的元素不能带 `filter` / `drop-shadow` / 混合 / 半透明组:超过 GPU 纹理上限后被缩小再贴回,字形放大错位。

## 素材

- `<OffthreadVideo>` 的 `trimBefore / trimAfter` 单位是合成帧;`playbackRate < 0.5` 整片渲染时会黑帧;录屏先转 CFR H.264(`-g 60`)、切掉坏尾。
- 24 / 25 帧素材要插帧到真 30 帧(规律的 3:2 下拉用 `decimate=cycle=5` 再 `minterpolate`;`mpdecimate` 会把真静止的帧也删掉)。
- 放进 `public/` 的素材用复制或硬链接,不要用文件软链(Remotion 会 404);目录软链可以。
- `<Audio loop>` 的音量回调默认每圈从第 0 帧重算:带淡入的循环环境声要 `loopVolumeCurveBehavior="extend"`。
- 音高变化用 `toneFrequency`,不要用 `playbackRate`(会变速)。
- mp3 解码带约 22 ms 编码延迟,裁 wav 对拍点时一起切掉。

## 时间线

- 时间线中间要加长一段、而各镜帧号都写死时,不要逐个改帧号:做一张「成片帧 ↔ 原帧」换算表,`Main` 里用 `<Freeze frame={原帧}>` 喂给各镜;音效、配乐用同一张表换帧。最好一开始就全部用 `at()` / `segFrom()` 取帧。
