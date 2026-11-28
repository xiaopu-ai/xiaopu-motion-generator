# xiaopu-motion-generator

**手里没有任何素材,只给 AI 一个词,做出一条知识讲解视频。**

口播、动画、配乐、音效、字幕都由 AI 来做:画面是 AI 写的 [Remotion](https://www.remotion.dev/) 代码逐帧画出来的,声音由 TTS 和生成模型做,最后在本机渲染成片。这种用代码做动画的形式,也叫 Vibe Motion。

适用的 agent:Claude Code、Codex、DeepSeek Harness 等能跑命令行的 coding agent。

## 它怎么做

十一个环节,每个环节交出能看、能听的东西,停下来等你说「行」或「不行」:

| # | 环节 | 你定什么 |
|---|---|---|
| 1 | 主题 | 从哪个角度讲 |
| 2 | 脚本 | 逻辑顺不顺 |
| 3 | 口播稿 + 人声 | 稿子像不像你说话,哪版声音像你 |
| 4 | 风格帧 | 画面基调对不对 |
| 5 | 分镜 | 逐镜过,或者写意见打回去 |
| 6 | 小样 | 开头 15 秒的转场和动效对不对 |
| 7 | 分镜片段 | 有问题的段只改那几段 |
| 8 | 样片 | 整条的节奏 |
| 9 | 音乐 | 配乐搭不搭 |
| 10 | 音效 | 听着顺不顺 |
| 11 | 成片 | 发布;也可以导成剪映草稿再微调 |

风格帧、分镜、小样、几版人声和配乐的试听,都在本地网页上给你看,你在页面上点「过 / 不过」、写意见,它读回去再改。改版时过了的镜头会置灰跳过。

## 里面有什么

```
xiaopu-motion-generator/
├── SKILL.md      # 十一个环节:每一环做什么、谁来定
├── README.md
├── references/   # 规矩:写稿、画面、动效、声音、合规、自查、工程坑
├── scripts/      # 下载拆解参考片、合成人声、排时间线、配乐音效混音、审核台(review/)、检查
├── template/     # Remotion 模板工程 + 效果库
└── LICENSE       # MIT
```

- **时间以声音为准**:口播先变成人声,每个字落在第几帧就定了,画面、字幕、音效都用 `at("s03", "某个词")` 对齐,不手写帧号。
- **效果库**:多层大字(砸入、墨迹扫出)、图层纵深展开、钻进窗口、镜头层(暗角、边缘拉扯、光晕、颗粒)、字幕等,在 `template/src/kit/`;`npx remotion studio` 打开模板里的 Demo 合成就能看到。
- **声音规则写进了混音器**:配乐按每段话的情绪换,换了听得出;元素出场默认配声,但同一种声音不连着用;音效响的时候配乐让一点;整片 −14 LUFS。
- **规矩都是踩过的坑**:`references/` 里每一条都来自真实做片时被打回的地方。

## 准备

需要 macOS 或 Linux(Windows 没测过),Node ≥ 18、ffmpeg、Python 3.9+;下载参考片要 yt-dlp(可选)。

装好 skill 以后,对 agent 说一句:

```
按 xiaopu-motion-generator 的 README 帮我把环境装好:跑 scripts/doctor.sh,把 ✗ 的必需项都装上;⚠ 是可选项,告诉我缺了哪些就行。
```

手动装(macOS):

```bash
brew install node ffmpeg python
pip3 install numpy pillow jieba
```

用到的外部服务(都是可选的,没有就换成你自己的来源):

| 环境变量 | 干什么 | 没有的话 |
|---|---|---|
| `FISH_API_KEY` + `FISH_VOICE_ID` | Fish Audio 合成口播(音色用你自己的) | 自己录口播 |
| `ELEVENLABS_API_KEY` | 逐字时间码(字幕对齐靠它)、生成配乐和音效 | 曲子、音效用现成的;逐字时间码用别的转写(如 whisper)转成同样格式 |

## 安装

任选一种。

**1. 把仓库链接丢给 agent**(最省事,哪家都行):

```
把 https://github.com/xiaopu-ai/xiaopu-motion-generator 装成你的 skill,然后按 README 把环境装好。
```

**2. Claude Code 插件市场**:

```bash
claude plugin marketplace add xiaopu-ai/xiaopu-motion-generator
```

```bash
claude plugin install xiaopu-motion-generator@xiaopu-motion-generator
```

会话里也可以用 `/plugin install xiaopu-motion-generator --marketplace xiaopu-ai/xiaopu-motion-generator`(Claude Code 2.1.275 起)。

**3. `npx skills`**(支持 Claude Code、Codex 等多家,装的时候选):

```bash
npx skills add xiaopu-ai/xiaopu-motion-generator
```

**4. 手动**:把整个目录放到你的 agent 读 skill 的地方:

| Agent | 项目里 | 用户目录 |
|---|---|---|
| Claude Code | `.claude/skills/` | `~/.claude/skills/` |
| Codex | `.agents/skills/` | `~/.agents/skills/` |
| DeepSeek Harness | `.dsh/skills/` 或 `.agents/skills/` | `~/.dsh/skills/` 或 `~/.agents/skills/` |

```bash
git clone https://github.com/xiaopu-ai/xiaopu-motion-generator.git ~/.claude/skills/xiaopu-motion-generator
```

然后对 agent 说「用 xiaopu-motion-generator 做一条讲 XX 的视频」。

**建议一起装** Remotion 官方的 skill([remotion-dev/skills](https://github.com/remotion-dev/skills)):它教 agent 写对 Remotion 的 API;这个 skill 管的是流程、审美规矩和效果库,两者不重复。

```bash
npx skills add remotion-dev/skills
```

## 许可

- 本 skill:MIT。
- 模板依赖的 Remotion 另按 [Remotion License](https://www.remotion.dev/license) 授权:个人和小团队免费,达到一定规模的公司需要购买授权。
- 字体通过 Google Fonts 加载,遵循各自的开源协议。模板自带的音效是程序合成的;要生成的那一组音效只附提示词,由你自己生成。
