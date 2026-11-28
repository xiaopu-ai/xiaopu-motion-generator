# 知识讲解视频模板

把整个 `template/` 复制到自己的项目目录，再在副本里工作。Node.js ≥ 18，首次预览或渲染需要联网加载 Google Fonts。模板只含代码绘制画面和合成音效，没有示例人声、截图或音乐。

```bash
npm install
npx tsc --noEmit
npm run studio
```

Studio 默认使用本地 3000 端口；终端会打印实际地址。若系统文件监听数量不足，可试 `npm run studio -- --no-open --webpack-poll=1000`。视频为 1920×1080、30 fps。依赖锁定为 Remotion 4.0.547（4.x）。

## 合成与演示

| 合成 | 用途 |
| --- | --- |
| `Demo` | 24 秒、六个镜头的效果演示；默认有字幕、无音频 |
| `Main` | 同一时间线的工作合成；换入自己的口播、镜头和音频后使用 |
| `StyleFrame` | 第一镜第 55 帧，固定画面、无字幕，用来核对字体和视觉基调 |

六镜分别展示多层大字砸入和退场、墨迹扫出、图层纵深展开、钻进代码绘制的窗口、数字计数与进度条、章节转场。所有图形都可在 `src/demo/` 编辑。

## 渲静帧与整片

从任意位置设置 `SK` 为 Skill 的安装目录，`PROJ` 为复制后的项目目录。重渲染统一经 Skill 的队列串行执行。

```bash
export SK="/path/to/xiaopu-motion-generator"
export PROJ="/path/to/my-project"

# 风格帧
bash "$SK/scripts/queue.sh" npm --prefix "$PROJ" run still

# 六张代表帧；一次打包，逐张渲染，固定 --gl=angle
BROWSER_LOG=1 node "$SK/scripts/stills.mjs" --project "$PROJ" --composition Demo \
  --frames 55,170,312,450,554,671 --out-dir out/stills --scale=1 --gl=angle

# 整片：PNG 中间帧、BT.709、yuv420p、单并发
bash "$SK/scripts/render.sh" --project "$PROJ" --composition Main \
  --output out/main.mp4
```

也可以在项目目录直接使用 CLI，但批量静帧和整片仍要套队列：

```bash
cd "$PROJ"
bash "$SK/scripts/queue.sh" npx remotion still src/index.ts StyleFrame out/style.png --gl=angle
bash "$SK/scripts/queue.sh" npx remotion render src/index.ts Main out/main.mp4 \
  --gl=angle --concurrency=1 --timeout=1800000
```

`IsoStack` 使用 CSS 3D，整片保持 `--concurrency=1`。这是为了让逐帧栅格结果一致。`npm run render` 使用相同参数；运行时也请套 `queue.sh`。

如果代理执行环境在 Chromium 启动时报 `MachPortRendezvousServer: Permission denied`，请在本机终端执行上面的静帧命令。渲染成功后，`[template/fonts]` 日志会列出浏览器实际加载的字体家族、样式、字重及分片数量；再打开 PNG 核对宋体与黑体字形。

## 导给剪映的无声、无字幕画面

四个布尔 props 相互独立：`voice`、`music`、`sfx` 默认 `false`，`subs` 默认 `true`。用 `--props` 覆盖：

```bash
bash "$SK/scripts/render.sh" --project "$PROJ" --composition Main \
  --output out/picture-only.mp4 --muted \
  --props='{"voice":false,"music":false,"sfx":false,"subs":false}'
```

这里的 `subs:false` 只关闭口播字幕。镜头内部的标题、标签和计数仍是画面设计的一部分。

## 接入人声、音乐、音效

人声按 `src/data.ts` 的段 id 放到 `public/voice/s01.mp3` 等位置。开启 `voice:true` 后，在各段的 `from` 帧开始播放，播放范围为 `frames` 帧。`voiceDir` 可改 public 下的目录，`voiceVolume` 默认 1；尚未准备人声文件时保持关闭。

音乐文件也放进 `public/`。`music:true` 和 `musicSrc` 同时存在时挂载，默认音量 0.16，片头尾各一秒淡入淡出。短音乐自动循环，循环文件应事先处理好接缝。

音效由 `sfxEvents` 指定，`from` 为绝对帧、`frames` 为播放时长、`src` 为 public 下的相对路径，`volume` 默认 0.65。附带的 `public/sfx/` 是数值合成的音效；可在 `work/props.json` 写：

```json
{
  "voice": true,
  "music": true,
  "sfx": true,
  "subs": true,
  "musicSrc": "music/background.wav",
  "musicVolume": 0.16,
  "sfxEvents": [
    {"id": "title-hit", "from": 16, "frames": 18, "src": "sfx/tock-1.wav", "volume": 0.55},
    {"id": "window-sweep", "from": 410, "frames": 30, "src": "sfx/w-mid.wav", "volume": 0.45}
  ]
}
```

准备对应文件后添加 `--props=work/props.json` 渲染。模板不生成配音、不连接付费 API。

## 时间线 API

`src/data.ts` 的示例帧号为手写。真实口播定稿后用 Skill 的 `scripts/timeline.py` 生成同接口文件，画面继续读取下列导出：

```ts
FPS; TOTAL_FRAMES;
SEGMENTS; // {id, from, frames}[]，人声段
CUES;     // {seg, from, to, text}[]，字幕
segFrom("s01");           // 段起帧；找不到抛错
cue("s01", "文字有层次");  // 先整条相等，再按包含查询；找不到抛错
at("s01", "关键词");      // 该词估计起帧；找不到抛错
```

所有 `from/to` 都是整片绝对帧，使用左闭右开区间 `[from,to)`。`at()` 在字幕内部按读音长度估计：汉字 1、数字 0.8、字母 0.4；需要精确逐字卡点时读取真实转写生成的 `src/words.ts`。

`src/shots.ts` 的 `SHOTS` 为 `{id,from,to,El}[]`。`Main` 每帧挑选当前镜头，给 `El` 传绝对帧 `f`。镜头内部再减自己的起帧，不要重复套偏移的 `Sequence`。换时间线后同步调整镜头边界，完整覆盖 `TOTAL_FRAMES`。

## 复用画面工具

| 文件 | 主要导出 |
| --- | --- |
| `kit/fonts.ts` | 显式 `loadFonts()`、加载计划及状态检查 |
| `kit/typekit.tsx` | `T`、`EnBack`、`FONT`、`COL` |
| `kit/titlefx.tsx` | 多层大字 `TitleFX`、代码生成的纹理与材质 |
| `kit/word.tsx` | `Word`，文字装饰、底板、可选发光 |
| `kit/faceType.tsx` | `slamIn`、`wipeIn`、`exitOut` 样式函数 |
| `kit/motion.tsx` | `G` 五类入场及退场、水平慢漂、`morph`、`lit` |
| `kit/layers.tsx` | `IsoStack`，按 1920×1080 画每层内容再整体缩放 |
| `kit/akit.tsx` | `AStage`、`ScreenWin`、`diveCam`、`HudA`、`SubsA`、`Cursor` |
| `kit/lens2.tsx` | `LensFx2`，暗角、边缘拉扯、光晕与颗粒 |

字体角色是 Noto Serif SC（宋体）、Noto Sans SC（黑体）、Playfair Display（高反差英文衬线）、JetBrains Mono（等宽）。不附带字体二进制；通过 `@remotion/google-fonts` 下载开源字体。入口必须显式调用 `loadFonts()`，只写 `import "./kit/fonts"` 可能被 tree shaking 删除。

默认加载完整中文分片，避免换文案后掉回系统字体。固定内容的项目可用 `loadFonts({text: "全部实际文字"})` 缩减请求；改文案时要一起更新。`getFontsStatus()` 按 `document.fonts` 检查实际加载的字体字重和分片；失败或超时会取消渲染。增加字重时修改 `FONT_LOAD_PLAN`，避免浏览器合成粗体。不要用 `document.fonts.check()` 单独判断是否加载成功，它可能在字体缺失时仍返回 true。

所有镜头动画由帧号驱动，不使用 CSS animation 或随机时间。扩大文字时注意安全边距、模糊滤镜和阴影的裁切；几何拉扯可用 `pull={0}` 关闭。先看每镜代表静帧，再检查进退场过程。
