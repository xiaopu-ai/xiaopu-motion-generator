<div align="center">

<img src=".github/readme/hero.webp" width="100%" alt="用这套流程做出来的讲解视频画面:大字砸入、代码变成片名、十一张环节牌立起来、画面分层、金币环" />

# xiaopu-motion-generator

**手里没有任何素材，只给 AI 一个主题，做出一条知识讲解视频。**

口播、画面、配乐、音效、字幕都由 AI 来做。画面是 AI 写的 [Remotion](https://www.remotion.dev/) 代码逐帧画出来的，<br/>声音由 TTS 和生成模型做，最后在你自己的电脑上渲染成片。这种用代码做动画的做法，也叫 Vibe Motion。

Claude Code &nbsp;·&nbsp; Codex &nbsp;·&nbsp; DeepSeek Harness

<sub>上面这段画面，出自用这套流程做的一期讲解视频，那一期讲的就是这套流程本身。</sub>

</div>

<br/>

## 十一个环节，每一环都等你点头

<img src=".github/readme/steps.jpg" width="100%" alt="十一张环节牌:主题、脚本、口播稿、风格帧、分镜、小样、分镜片段、样片、音乐、音效、成片" />

AI 不会一口气做到整片。每个环节交出一样能看、能听的东西，停下来等你说「行」或「不行」：不行就按你的意见改，行了才往下走。返工越往后越贵，所以把关放在前面。

<details>
<summary><b>每一环交什么、你定什么</b></summary>

<br/>

| # | 环节 | 你定什么 |
|---|---|---|
| 1 | 主题 | 从哪个角度讲 |
| 2 | 脚本 | 逻辑顺不顺 |
| 3 | 口播稿 + 人声 | 稿子像不像你说话，哪版声音像你 |
| 4 | 风格帧 | 画面基调对不对 |
| 5 | 分镜 | 逐镜过，或者写意见打回去 |
| 6 | 小样 | 开头 15 秒的转场和动效对不对 |
| 7 | 分镜片段 | 有问题的段只改那几段 |
| 8 | 样片 | 整条的节奏 |
| 9 | 音乐 | 配乐搭不搭 |
| 10 | 音效 | 听着顺不顺 |
| 11 | 成片 | 发布；也可以导成剪映草稿再微调 |

</details>

<br/>

## 它和「一句话生成视频」不一样的地方

### 时间跟着声音走

<img src=".github/readme/voice.jpg" width="100%" alt="挑读音的本地网页:同一句口播合成了六版,点一版试听" />

先把口播合成人声。同一句话可以出好几版，在本地网页上点着听、挑一版。人声定下来，每个字落在第几帧也就定了。之后画面、字幕、音效都按字去对：代码里写 `at("s03", "某个词")`，不手算帧号。

### 你在网页上审，它读回意见再改

<img src=".github/readme/review.jpg" width="100%" alt="分镜审核台:这条片子过了 24 轮,97 次通过,38 次要改" />

风格帧、分镜、小样、几版人声和配乐的试听，都挂在本地网页上。你逐镜点「过」或「不过」、写一句意见，它读回去只改没过的那几镜。下一轮已经过了的镜头会变灰、自动跳过。上面那期片子在分镜审核台上过了 24 轮。

### 声音规矩写进了混音器

<img src=".github/readme/sound.jpg" width="100%" alt="三条音轨:背景音乐、音效、人声" />

背景音乐、音效、人声分三层，人声永远是主角。配乐按每段话的情绪换，换了听得出来。东西出场时配一声，但同一种声音不会连着用。音效响的时候，配乐自动让一点。整片响度是 −14 LUFS。

<br/>

## 自带的效果库

模板里有一套调好的画面做法，直接拿来用，不用每次从头写。下面六段是模板 Demo 合成直接渲染出来的：打开 `npx remotion studio` 就能看到，改字、换图就能用。

<table>
<tr>
<td width="50%"><img src=".github/readme/kit-title.webp" width="100%" alt="大字砸入" /><br/><sub><b>大字砸入</b> · 多层字效，缩小落位、模糊散开</sub></td>
<td width="50%"><img src=".github/readme/kit-ink.webp" width="100%" alt="墨迹扫出" /><br/><sub><b>墨迹扫出</b> · 字跟着口播从左往右显影</sub></td>
</tr>
<tr>
<td><img src=".github/readme/kit-layers.webp" width="100%" alt="画面分层" /><br/><sub><b>画面分层</b> · 一帧画面沿纵深拆成几层</sub></td>
<td><img src=".github/readme/kit-dive.webp" width="100%" alt="钻进窗口" /><br/><sub><b>钻进窗口</b> · 镜头冲进屏幕，里面的画面成为下一镜</sub></td>
</tr>
<tr>
<td><img src=".github/readme/kit-metrics.webp" width="100%" alt="数据镜头" /><br/><sub><b>数据镜头</b> · 数字滚动、条按比例长满</sub></td>
<td><img src=".github/readme/kit-chapter.webp" width="100%" alt="章节转场" /><br/><sub><b>章节转场</b> · 换章时一块色幕横扫过去</sub></td>
</tr>
</table>

另外还有罩在整个画面上的镜头层：暗角、边缘拉扯、光晕、颗粒，让画面不像 PPT。

<br/>

## 先有地基，再跑十一步

<img src=".github/readme/foundation.jpg" width="100%" alt="十一张环节牌立在一块写着「拆解 · 效果库 · 规则」的底座上" />

不搭地基直接跑，做出来的东西是没法看的。地基是两件事：

1. **拆解好视频**：找几条做得好的讲解片，按画面、文本、声音、动效四样拆清楚。下载和机械那部分有脚本代劳：
   ```bash
   python3 scripts/fetch_ref.py "<链接>" --out refs --name 2026-01_讲解_某主题
   python3 scripts/breakdown.py refs/2026-01_讲解_某主题.mp4
   ```
   出来的是切镜、全片联系表和一份拆解文档的骨架，剩下的由 agent 逐张看图填完。
2. **沉淀成自己的库**：拆出来的东西写成规矩（`references/`）和效果（`template/src/kit/`）。每做完一期，把这期踩的坑改进规矩里。

这个 skill 自带的就是一份现成的地基。第一期直接用，之后按你自己的口味改。

<br/>

## 里面有什么

```
xiaopu-motion-generator/
├── SKILL.md      # 十一个环节:每一环做什么、谁来定
├── README.md
├── references/   # 规矩:写稿、画面、动效、声音、合规、自查、工程坑
├── scripts/      # 下载拆解参考片、合成人声、排时间线、混音、审核台、检查
├── template/     # Remotion 模板工程 + 效果库
└── LICENSE       # MIT
```

`references/` 里的每一条规矩，都来自真实做片时被打回的地方。

<br/>

## 安装

最省事的办法：把仓库链接丢给你的 agent。

```
把 https://github.com/xiaopu-ai/xiaopu-motion-generator 装成你的 skill,然后按 README 把环境装好。
```

装好以后对它说「用 xiaopu-motion-generator 做一条讲 XX 的视频」就开工了。

<details>
<summary><b>其他装法</b>：Claude Code 插件市场、npx skills、手动</summary>

<br/>

**Claude Code 插件市场**

```bash
claude plugin marketplace add xiaopu-ai/xiaopu-motion-generator
```

```bash
claude plugin install xiaopu-motion-generator@xiaopu-motion-generator
```

会话里也可以用 `/plugin install xiaopu-motion-generator --marketplace xiaopu-ai/xiaopu-motion-generator`（Claude Code 2.1.275 起）。

**npx skills**（支持 Claude Code、Codex 等多家，装的时候选）

```bash
npx skills add xiaopu-ai/xiaopu-motion-generator
```

**手动**：把整个目录放到你的 agent 读 skill 的地方。

| Agent | 项目里 | 用户目录 |
|---|---|---|
| Claude Code | `.claude/skills/` | `~/.claude/skills/` |
| Codex | `.agents/skills/` | `~/.agents/skills/` |
| DeepSeek Harness | `.dsh/skills/` 或 `.agents/skills/` | `~/.dsh/skills/` 或 `~/.agents/skills/` |

```bash
git clone https://github.com/xiaopu-ai/xiaopu-motion-generator.git ~/.claude/skills/xiaopu-motion-generator
```

**建议一起装** Remotion 官方的 skill（[remotion-dev/skills](https://github.com/remotion-dev/skills)）。它教 agent 写对 Remotion 的 API；这个 skill 管的是流程、审美规矩和效果库，两者不重复。

```bash
npx skills add remotion-dev/skills
```

</details>

<details>
<summary><b>环境准备</b>：Node、ffmpeg、Python，以及可选的外部服务</summary>

<br/>

需要 macOS 或 Linux（Windows 没测过），Node ≥ 18、ffmpeg、Python 3.9+；下载参考片要 yt-dlp（可选）。

可以让 agent 代劳：

```
按 xiaopu-motion-generator 的 README 帮我把环境装好:跑 scripts/doctor.sh,把 ✗ 的必需项都装上;⚠ 是可选项,告诉我缺了哪些就行。
```

也可以手动装（macOS）：

```bash
brew install node ffmpeg python
pip3 install numpy pillow jieba
```

用到的外部服务都是可选的，没有就换成你自己的来源：

| 环境变量 | 干什么 | 没有的话 |
|---|---|---|
| `FISH_API_KEY` + `FISH_VOICE_ID` | Fish Audio 合成口播（音色用你自己的） | 自己录口播 |
| `ELEVENLABS_API_KEY` | 逐字时间码（字幕对齐靠它）、生成配乐和音效 | 曲子、音效用现成的；逐字时间码用别的转写（如 whisper）转成同样格式 |

</details>

<br/>

## 许可

- 本 skill：MIT。
- 模板依赖的 Remotion 另按 [Remotion License](https://www.remotion.dev/license) 授权：个人和小团队免费，达到一定规模的公司需要购买授权。
- 字体通过 Google Fonts 加载，遵循各自的开源协议。模板自带的音效是程序合成的；要生成的那一组音效只附提示词，由你自己生成。
- README 里的画面出自作者自己的视频和模板 Demo 的渲染。
