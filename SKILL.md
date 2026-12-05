---
name: xiaopu-motion-generator
description: "手里没有任何素材,从一个主题开始,用「AI 写代码 + Remotion」做一条知识讲解视频(口播 + 动画 + 配乐音效 + 字幕),十一个环节:主题 → 脚本 → 口播稿(含人声)→ 风格帧 → 分镜 → 小样 → 分镜片段 → 样片 → 音乐 → 音效 → 成片(可导成剪映草稿)。每个环节都停下来让人说「行」或「不行」。用户说「用 AI 做一条讲解视频」「把这个话题做成动画视频」「Vibe Motion」「用 Remotion 做口播动画」「从零做一条知识视频」时使用。已有实拍素材要剪的,用 footage-to-vlog 一类的剪辑 skill。Make an explainer video from nothing but a topic: script, TTS voice, code-drawn motion graphics in Remotion, music and SFX, with a human sign-off at every step."
---

# xiaopu-motion-generator · 用 AI 写代码,从零做一条讲解视频

这套流程做了一个系列的知识讲解视频,每一期都从一个词开始。它不绑定某个模型或某个 Agent:任何能读 skill、能跑命令行的 Agent 工具都能照着做。

- **画面是代码**:Remotion(React)逐帧画出来,所有动画按帧驱动,跟着口播的每个字走。`template/` 是一个现成的 Remotion 工程,带一套审过的效果(`src/kit/`:多层大字、墨迹扫出、图层纵深展开、钻进窗口、镜头层……;`src/library/`:章节卡、图表、聊天窗、打码、虚拟机位、封面等更多效果)和素材库(`public/library/`:音效、道具图、字体、贴图,各有来源登记)。不要从零写特效;要用音效、道具,先在素材库里挑。
- **时间以声音为准**:口播稿先变成人声,每个字落在第几帧就定了;画面、字幕、音效全部对着这张时间表。
- **人守在节点上**:十一个环节,每个环节交出东西、停下来,等用户说「行」才往下;「不行」就按意见改。不要一口气做到整片——返工全会落在最贵的那一步。
- **规矩写在 `references/`**:写稿、画面、动效、声音、合规、自查。那是一条条真踩过的坑,开工前把相关那份读完。

## 0 · 开工前

```bash
export SK=<本 skill 目录的绝对路径>              # 下文的 scripts/、template/ 都指这里
export PROJ="$PWD/<项目名>"                      # 项目目录也用绝对路径,下文的 <proj> 都指它
cp -R "$SK/template" "$PROJ" && (cd "$PROJ" && npm install)
bash "$SK/scripts/doctor.sh" --project "$PROJ"  # ✗ 是必需项,缺什么装什么直到没有 ✗;⚠ 是可选项(key、ffprobe、cv2、yt-dlp),不影响开工
(cd "$PROJ" && npx remotion studio)             # 先看一眼自带的 Demo 和 Library 文件夹里的演示,知道效果库长什么样
```

- 需要 Node ≥ 18、ffmpeg、Python 3.9+(numpy、Pillow、jieba;扫二维码另需 opencv-python-headless)。
- 人声用 Fish Audio TTS(`FISH_API_KEY` + 你自己的音色 `FISH_VOICE_ID`),或者用户自己录;逐字时间码(字幕和对口型都靠它)、配乐、音效用 ElevenLabs(`ELEVENLABS_API_KEY`)。🔴 字幕这条链默认要 ElevenLabs Scribe 的逐字时间码;没有的话,用任何能出逐字时间码的转写(比如 whisper 的 word timestamps)转成同样的 `check/<段id>.scribe.json` 格式(`words: [{text, type: "word", start, end}]`)。key 只从环境变量读,不要打印、不要写进文件。没有 key 的那一步,先问用户有没有别的来源(自己录、宿主里连着的生成工具、现成的曲子),不要直接卡住。
- 🔴 **全机同一时间只跑一个重任务**(整片渲染、批量静帧、转码):一律经 `$SK/scripts/queue.sh` 排队。笔记本并行渲染会烧到 100°C。
- **给用户看东西用本地网页**(`scripts/review/`):风格帧、分镜、小样、几版人声 / 配乐的试听,都挂在 `http://127.0.0.1:<端口>/`,网址单独一行发给用户;用户在页面上点「过 / 不过」、写意见,你读回意见再改。详见 `references/workflow.md`。

**先问清楚**(用户没说就问):这期讲什么、给谁看、多长、发在哪(横屏 16:9 为默认);人声用 TTS 还是自己录;要不要真人露脸(开头结尾各一段就够);有没有对标的片子。

## 先有地基,再跑十一步

直接跑十一步,做出来的东西是没法看的。地基是两样(`references/breakdown.md`):

1. **拆解好视频**:找几条做得好的讲解片,按 **画面、文本、声音、动效** 四样拆清楚——画面是几层拼出来的、字怎么叠、声音谁主谁次、动作踩在哪个字上。
   ```bash
   python3 "$SK/scripts/fetch_ref.py" "<链接或分享文案>" --out refs --name <年-月_类型_主题>   # 下载 + 登记来源
   python3 "$SK/scripts/breakdown.py" refs/<名>.mp4 [--transcribe]                           # 切镜、联系表、文稿、.breakdown.md 骨架
   ```
   脚本只做量得出来的部分;你逐张读 `refs/<名>/shots/` 和 `sheet.jpg`,把骨架填完,动效用 `references/motion-vocab.md` 的词条名。下不了的片子请用户录屏放进 `refs/`,不去绕登录和风控。
2. **沉淀成自己的库**:拆出来的东西写成规矩(`references/`)和效果(`template/src/kit/`),每做完一期,把这期踩的坑改进规矩里(改写旧条,不追加),免得下次再犯。

这个 skill 自带的就是一份现成的地基;你的第一期可以直接用,之后按自己的口味改。

## 十一个环节

每一环:**做什么 → 交给用户看什么 → 用户定什么**。没有用户的「行」,不进下一环。

| # | 环节 | 你做什么 | 用户定什么 |
|---|---|---|---|
| 1 | 主题 | 从一个词或方向出发调研,给 2–3 个切入角度 | 从哪个角度讲 |
| 2 | 脚本 | 片子分几段、开头怎么起、每段讲什么、结尾落在哪 | 逻辑顺不顺 |
| 3 | 口播稿 + 人声 | 逐句写口播稿;合成几版人声,读错的挑出来重合成 | 稿子像不像他说话;哪版声音像他 |
| 4 | 风格帧 | 3–5 张定稿质量的静帧,把整条片子的画面基调定下来 | 基调对不对 |
| 5 | 分镜 | 每句话配什么画面,每镜按动作节拍渲关键帧,逐镜放进审核台 | 逐镜过或打回 |
| 6 | 小样 | 先做开头 15 秒的真动画(带声音),当整条片子的质量线 | 转场和动效对不对 |
| 7 | 分镜片段 | 一段一段渲,每段自查 | 有问题只改这几段 |
| 8 | 样片 | 片段拼成整片,从头到尾看节奏 | 哪里不顺,往回调 |
| 9 | 音乐 | 按每段话的情绪生成几首配乐,挑合适的 | 听着搭不搭 |
| 10 | 音效 | 给画面里的动作配上声音,配乐给音效让位 | 听着顺不顺 |
| 11 | 成片 | 整片渲染、扫描、响度;可导成剪映草稿再微调 | 发布 |

### 1 · 主题

- 用户给一个词或方向;你调研(官方文档、原始出处),列事实清单,每条带出处。
- 给 2–3 个切入角度,每个一句话说清「这期回答什么问题」。用户定一个。
- 选题是用户自己的方法 / 经验时:出完结构就请用户照着口述一遍,你只去口头语、断句、补连接,不替他归纳一套逻辑。

### 2 · 脚本

- 写 `script/OUTLINE.md`:开头的钩子(第一句就是观众自己撞过的问题)、几段、每段的结论、结尾。一期一条线,开头挂一个大问题,结尾收。
- 用户看逻辑顺不顺。规矩见 `references/script.md`。

### 3 · 口播稿 + 人声

- 逐句写 `script/SCRIPT.md`,口语、连得上、像他说话(`references/script.md`);过一遍合规(`references/compliance.md`)。用户改稿。
- 稿子定了,写 `voice/segments.json`(送 TTS 的读法 + 字幕写法),合成、校验、出时间线(`references/voice.md`):

```bash
bash "$SK/scripts/queue.sh" python3 "$SK/scripts/tts.py" --proj <proj> --voice "$FISH_VOICE_ID" --check   # Fish TTS → public/voice/
python3 $SK/scripts/cues.py --proj <proj>                                    # 句级字幕 → src/cues.json
python3 $SK/scripts/timeline.py <proj> --order "s01,s02,P,s03,…"             # → src/data.ts、src/words.ts
```

- 几版人声用试听页给用户挑(`scripts/review/take_picker.py`);英文词、多音字读错的,一次合三遍挑对的那遍。
- 用户自己录:按段切开、按段 id 命名并转成 `public/voice/<段id>.mp3`(模板按这个名字找),`scripts/duration.py` 量时长写 `TIMECODES.md`,`scripts/transcribe.py` 转写拿逐字时间码放进 `public/voice/check/`,一样走 `cues.py` → `timeline.py`。
- 🔴 **声音定了,每个字落在第几帧就定了**:之后画面全部用 `at("s03", "某个词")` 对齐,不手写帧号。`at()` 按字幕里的字数插值,误差约 ±3 帧;要卡准某个字(砸字、数字落定)用 `wordAt("s03", "某个词")`(`src/wordAt.ts`,读 `src/words.ts` 的逐字时间码,没有时退回 `at()`)。

### 4 · 风格帧

- 先写 `DESIGN.md`:底色和唯一强调色、字体角色、画面由哪几层拼(后景 / 中景 / 前景 / 镜头层)、一镜最多几个元素、全片用哪几种进场和转场(`references/visual.md`、`references/motion.md`)。
- 渲 3–5 张定稿质量的静帧(开场、典型讲解镜头、数据镜头、章节、结尾):`node $SK/scripts/stills.mjs --project <proj> --composition Main --frames 120,900,… --out-dir out/style --scale 1`。
- 放进审核台给用户看。用户只看基调对不对;基调定了再进分镜。

### 5 · 分镜

- 写 `STORYBOARD.md`:每句口播配什么画面、哪个效果、画面上的字是什么(🔴 画面字是浓缩或补充,不是字幕的高级版,两者不能是同样的字)。
- 在 `src/shots.ts` 里把每镜搭出来(只要画面成立,动画细节后面再做),每镜按动作节拍渲 2–4 张关键帧,加上镜头之间的转场图,做成分镜审核台:`python3 $SK/scripts/review/boards.py <proj> work/boards.json --serve`(镜头 id、起止帧、要渲的关键帧、口播、画面说明写进 `work/boards.json`,格式见 `--help`)。
- 用户逐镜点「过 / 不过」写意见;你读回 `feedback.json`,只改被打回的镜头。🔴 改完再出审核台时带上一轮结论:过了的镜头置灰跳过,打回的把上一轮意见钉在顶上。
- 这一步花的时间最多,是对的:静帧上能看出来的问题,不要拖到动画做完才发现。

### 6 · 小样

- 分镜全过以后,先把开头 15 秒做成真动画,挂上人声,渲出来给用户看(`bash "$SK/scripts/render.sh" --project <proj> --composition Main --output out/sample.mp4 --frames=0-449 --props='{"voice":true,"subs":true}'`;模板的 `Main` 默认不挂声音,出带人声的预览要显式打开)。画面到这里才第一次真正动起来,主要看转场和动效对不对得上。
- 小样过了就是整条片子的质量线:后面每一镜都对着它。

### 7 · 分镜片段

- 按段渲(一段 1–2 分钟,`--props='{"voice":true,"subs":true}'` 带上人声),每段渲完先自查(`references/qa.md`):联系表、「口播在说、画面不动」扫描(这时还没有混音,把这段带人声的视频同时当两个输入:`static_talk_scan.py seg.mp4 seg.mp4`)、来回闪的帧、二维码。有问题只改这几段,不连累别的片段重跑。

### 8 · 样片

- 片段拼成整片(局部重渲后拼回去用 `python3 $SK/scripts/splice.py <原片> <补丁> --start <帧> --end <帧> --out <新片>`,按帧号拼,不用 `-c copy`)。从头到尾看节奏,不顺的地方多轮往回调;调到什么程度收手,看用户的要求。

### 9 · 音乐

- 先给口播标一张**情绪表**(悬念、风险、平静讲解、推进、揭晓、释然、反思、收尾……,每段一个词,标出转折落在哪个字上)。
- 每种情绪生成一条曲子(同一套乐器、同一个调),每条两版:`python3 "$SK/scripts/music_gen.py" work/compose/<情绪>.json public/music/<情绪>_v1.mp3 --project <proj>`(这是送 ElevenLabs 的作曲计划,写法照 `scripts/data/compose.example.json`;和下面的混音计划 `music_plan.json` 是两回事),放进 `public/music/<情绪>_v<版本>.mp3`;能听音频的模型先听一遍,情绪对不上的不用;几版放试听页让用户挑。
- 写 `work/music_plan.json`:哪段话用哪条曲子、从曲子第几秒起、怎么接;换章、揭晓、悬疑底、闷住这类结构写 `work/structure.json`(示例在 `scripts/data/`)。

### 10 · 音效

- 从镜头代码里把画面事件列出来(东西出现、镜头推进、窗口弹出、计数……),每个事件写成 `at()` / `segFrom()` 表达式:`work/sfx_events.json`;`python3 $SK/scripts/eval_events.py --proj <proj> work/sfx_events.json --strict` 检查每个事件算出来的帧在不在自己的镜头里。音效:模板已带一组程序合成的(`scripts/synth_sfx.py` 可重做);墨、纸、木、布这类材质音效要生成:`python3 "$SK/scripts/sfx_gen.py" "$SK/scripts/data/sfx_prompts.json" work/sfx_raw --project <proj>`,再 `python3 "$SK/scripts/sfx_prep.py" <proj> --input work/sfx_raw` 整理进 `public/sfx/`(需要 ElevenLabs;没有就只用合成的那组,缺的文件混音时会跳过)。
- 混音:`bash "$SK/scripts/queue.sh" python3 "$SK/scripts/mix.py" --proj <proj>` → `out/audio/`(混音、纯人声、三条分轨、卡点表)。规则全在 `references/audio.md`:说话时配乐比人声低 22 dB 左右;换曲要听得出(旧曲退、新曲起);元素出场默认配声,但同一种声音不连着用;配乐给音效让位;整片 −14 LUFS。
- 先给用户听配乐 + 音效的整片混音,听着顺耳才过。

### 11 · 成片

- 整片渲染:`bash $SK/scripts/render.sh --project <proj> --composition Main --output out/film.mp4`,再把 `out/audio/mix.wav` 封装进去(`ffmpeg -i out/film.mp4 -i out/audio/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k out/成片.mp4`)。
- 交付前过 `references/qa.md` 的清单:二维码扫描、真空 / 静止扫描、来回闪扫描、响度、联系表。
- 用户要在剪映里做美颜、调色、微调时,出一版无字幕无声的画面 + 三条分轨导成剪映草稿(`references/workflow.md` 末节);不要替用户点导出。

## 文件放哪

```
<proj>/
  script/OUTLINE.md  script/SCRIPT.md        脚本、口播稿
  voice/segments.json                         送 TTS 的分段
  public/voice/                               人声 mp3、TIMECODES.md、check/(逐字时间码)
  src/cues.json                               句级字幕(cues.py 生成)
  public/sfx/  public/music/                  音效(混音器默认这组)、配乐
  public/library/                             素材库:sfx/ props/ fonts/ textures/(各有 README / SOURCES)
  DESIGN.md  STORYBOARD.md                    画面规矩、分镜
  src/data.ts  src/words.ts                   时间线(脚本生成,不要手改)
  src/shots.ts  src/kit/  src/library/  src/Main.tsx   镜头、效果库、整片
  work/                                       情绪表、music_plan / structure / sfx_events、分镜审核台、审核意见
  out/                                        渲染产出(只留最近两版)
```

## 规矩在哪

| 文件 | 管什么 |
|---|---|
| `references/overview.md` | 流程总览:架构、十一步、素材库(给人看的全貌) |
| `references/workflow.md` | 十一个环节的交付物、审核台、怎么带上一轮结论、自查、剪映草稿 |
| `references/breakdown.md` | 拆解好视频:画面、文本、声音、动效四样怎么拆、怎么沉淀成库 |
| `references/script.md` | 口播稿:口语、连贯、钩子、数字、判断、TTS 读法 |
| `references/voice.md` | 人声:合成、校验、自己录、时间线 |
| `references/visual.md` | 画面:分层、画面字不是字幕、多层字效、真素材优先、一个画面一个主体 |
| `references/motion.md` | 动效:进出场、运镜、转场、节奏、跟口播对齐、不卡不闪 |
| `references/motion-vocab.md` | 动效词汇表:拆解、分镜、代码注释统一叫法,对到模板里现成的组件 |
| `references/audio.md` | 声音:三层主次、情绪配乐、换曲、音效配法、不复读、让位、响度 |
| `references/compliance.md` | 平台合规:口播、画面、封面 |
| `references/qa.md` | 自查:每段、整片、交付前跑哪些扫描 |
| `references/pitfalls.md` | Remotion 工程坑 |

## 许可

本 skill 以 MIT 协议开源。模板依赖的 Remotion 另按 [Remotion License](https://www.remotion.dev/license) 授权(个人和小团队免费,公司超过一定人数需要买授权);素材库里的字体、音效、道具图、贴图各按自己的授权,见各自的 README / SOURCES。
