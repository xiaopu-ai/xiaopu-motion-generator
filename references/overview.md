# 流程总览:一个 Agent,从头做到尾

这份是整套流程的总说明,先给人看:它由哪几块组成、一条片子怎么走、素材从哪来。Agent 开工照 `SKILL.md` 一步步做;想先弄明白全貌,看这一份。

## 1. 架构:谁做什么

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../.github/readme/arch-dark.png">
  <img src="../.github/readme/arch-light.png" width="100%" alt="架构图:用户在上拍板;Agent 居中;左边接 Fish Audio 和 ElevenLabs 两家可选的音频服务;右边读 skill 本体、复制模板工程;下面交给 Remotion 和 ffmpeg 在本机渲染出成片">
</picture>

整条线上只有**一个 Agent**:调研、写稿、写画面代码、跑脚本、渲染、自查都是它。Claude Code、Codex,或者任何能读 skill、能跑命令行的 Agent 都行,不需要再配第二个模型。

| 角色 | 做什么 | 没有的话 |
|---|---|---|
| 用户 | 只在关口拍板:在本地网页上点「过 / 不过」、写一句意见 | — |
| Agent | 照 `SKILL.md` 的十一步做;每一步交东西之前先自己查一遍 | — |
| Fish Audio | 把口播稿合成人声(音色用你自己的) | 自己录口播 |
| ElevenLabs | 逐字时间码(字幕对齐靠它)、生成配乐 | 时间码用 whisper 一类转写换成同样格式;配乐用现成的曲子 |
| Remotion + ffmpeg | 在你自己的电脑上逐帧渲染、转码、混音 | 必需 |

外部服务的 key 只从环境变量读。缺哪一样,Agent 先问你有没有别的来源,不会卡住。

## 2. 它是 skill,里面带着一个完整工程

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../.github/readme/tree-dark.png">
  <img src="../.github/readme/tree-light.png" width="100%" alt="仓库结构:skill 目录里有 SKILL.md、references、scripts、template;每期把 template 复制成项目目录">
</picture>

- **skill 本体装一次**:`SKILL.md` 是流程,`references/` 是规矩,`scripts/` 是工具(合成人声、排时间线、混音、审核台、扫描、拆参考片)。
- **`template/` 每期复制一份**:它是一个能直接 `npx remotion studio` 打开的 Remotion 工程,带着效果库和素材库。一期一个副本,在副本里写镜头代码;skill 本体不动。

## 3. 一条片子走十一步

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../.github/readme/steps-dark.png">
  <img src="../.github/readme/steps-light.png" width="100%" alt="十一步:主题、脚本、口播稿加人声、风格帧、分镜、小样、分镜片段、样片、音乐、音效、成片,每一步写明做什么、查什么、给用户看什么">
</picture>

每一步都是:Agent **做**完,自己**查**一遍,再交一样**看**得见、听得见的东西,用户说「行」才往下;「不行」就按意见改。

| # | 步 | 做 | 查 | 给用户看 |
|---|---|---|---|---|
| 1 | 主题 | 调研,列带出处的事实清单 | 每条事实有出处 | 2–3 个切入角度,选一个 |
| 2 | 脚本 | `OUTLINE.md`:钩子、几段、结尾 | `script.md` | 结构顺不顺 |
| 3 | 口播稿 + 人声 | `SCRIPT.md`;合成或自己录 | 合规、逐字比对、声调 | 稿子;试听页挑一版声音 |
| 4 | 风格帧 | `DESIGN.md` + 3–5 张定稿静帧 | `visual.md`、`motion.md` | 审核台:基调对不对 |
| 5 | 分镜 | `shots.ts` 搭镜头,每镜渲关键帧 | 画面字不重复字幕 | 分镜审核台:逐镜过 / 打回 |
| 6 | 小样 | 前 15 秒做成真动画,挂上人声 | 和认过的分镜对照 | 15 秒视频,认了就是全片的质量线 |
| 7 | 分镜片段 | 一段一段渲 | 联系表、静止扫描、闪帧、二维码 | 有问题的段 |
| 8 | 样片 | 拼成整片 | 从头看节奏 | 整片节奏 |
| 9 | 音乐 | 标情绪表,每种情绪生成两版 | 情绪对不对、换曲听不听得出 | 试听页挑曲 |
| 10 | 音效 | 列画面事件,混音 | 事件帧校验、−14 LUFS | 整片混音 |
| 11 | 成片 | 整片渲染,可导剪映草稿 | `qa.md` 清单 | 发布 |

3–6 步是重点关口:人声定了,每个字落在第几帧就定了;风格帧和分镜定了,画面就定了;小样认了,后面每一镜都拿它比。返工越往后越贵,所以把关放在前面。

几条贯穿全程的做法:

- **时间跟着声音走**:画面、字幕、音效都用 `at("s03", "某个词")` 对到字上,不手写帧号。
- **静帧上先过完**:风格帧、分镜都在静帧上审,能在静帧里看出的问题,不留到动画做完。
- **给用户看东西用本地网页**:审核台、试听页挂在 `http://127.0.0.1:<端口>/`;用户点完,Agent 读回意见,只改没过的那几处。下一轮已经过了的变灰、自动跳过。
- **一次只跑一个重任务**:渲染、批量静帧、转码都经 `scripts/queue.sh` 排队。

每一步的细节在 `workflow.md`,具体规矩在各自那份 `references/`。

## 4. 地基:拆参考片,沉淀成库

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../.github/readme/library-dark.png">
  <img src="../.github/readme/library-light.png" width="100%" alt="拆解流程和仓库里带的素材库:效果、音效、道具、字体、贴图">
</picture>

规矩只能提高下限。要把画面质量稳住,得先找几条做得好的讲解片拆清楚,把拆出来的东西沉淀成效果和素材,下一期直接拿来用。

**拆**:`fetch_ref.py` 下载、登记来源;`breakdown.py` 切镜、出联系表和逐句文稿、生成拆解文档的骨架;Agent 逐张看图,按画面、文本、声音、动效四样填完(方法在 `breakdown.md`)。

**沉淀**:结论写进 `references/`,能复用的画面做法写成组件放进效果库,好用的音效、道具图进素材库。

仓库里带的,就是作者拆片、做片沉淀下来的那一份:

| 库 | 带了什么 | 在哪 | 来源登记 |
|---|---|---|---|
| 效果 | 50 套画面效果、75 段演示 | `template/src/library/`,Studio 里的 Library 文件夹 | 各效果的 README |
| 音效 | 153 个(纸、墨、木、卡片、粉笔、章节、悬疑、界面、实景);混音器默认用的 43 个另放一份 | `template/public/library/sfx/`、`template/public/sfx/` | `sfx/README.md` |
| 道具 | 75 张透明底实物(23 张授权图库,52 张 AI 生成) | `template/public/library/props/` | `props/SOURCES.md` |
| 字体 | 18 套可再分发的开源字体 | `template/public/library/fonts/` | `fonts/README.md` |
| 贴图 | 2 张 CC0 材质 | `template/public/library/textures/` | `textures/SOURCES.md` |

**拆解文档不带**:拆的是别人的片子,拆解里的截帧和对作者的点名不能再分发。你自己拆出来的文档留在自己的 `refs/` 里(`.gitignore` 已排除)。

## 5. 每期做完

把这期被打回、踩坑的地方过一遍:改写 `references/` 里管这个问题的那一条(不往后追加,一个问题只留一条最有效的写法);这期新做的、能复用的效果和音效挪进库里。库越厚,下一期越稳。
