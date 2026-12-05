# sound-kit · 人声 / 配乐 / 音效三层

。四类视频都由我配乐配音效,都用这一套。

- 规律:。
- 工具在 skill 的 `scripts/`:`music_gen.py` 作曲、`bands.py` 看段落、`sfx_gen.py` / `sfx_probe.py` 生成和校准音效、`timeline.py` 排人声时间线、`mix.py` 混音、`loudnorm.py` 响度。
- demo:`FX-SoundKit`(`SoundKitDemo.tsx`):10 秒,画面是示意图(音量曲线、拍点、切点、音效点),要开声音听。素材 `public/library/demo/sound-kit/bgm-demo.mp3`。

## 用法(整片组件)

```tsx
import { BgmLayer, beatGrid, breathsOf, dumpCues, placeSfx, SfxLayer, VoiceLayer, type Bgm } from "src/library/sound-kit";
import { EXPLAINER } from "src/library/sound-kit/explainer";
import { CUES, SEGMENTS } from "./data"; // scripts/timeline.py 生成

const BGM: Bgm[] = [{ file: "<slug>/music/bgm-a.wav", from: 0, to: 1175, env: [[0, -18.9]], note: "120 BPM,钩子段" }];
const GRID = beatGrid([{ from: 0, to: 1175, origin: 5, beat: 15 }]); // grid.py 量
const BREATHS = breathsOf(CUES);
// 切点:GRID.snapCut(cue("s01", "某句").from, hold?);镜头 / 转场层各自带 sfx: [sfx(at, "ticket", "画面事件"), …]
const SFX_CUES = placeSfx(shots);
dumpCues({ title: "…卡点表", shots: shots.map((s) => [s.id, s.from, s.to, s.out ?? null]), cues: SFX_CUES, sounds: EXPLAINER, breaths: BREATHS, bgm: BGM, grids: GRIDS, sections: [["s01", 0], …] });

export const Main: React.FC<{ voice?: boolean; music?: boolean; sfx?: boolean }> = ({ voice = true, music = true, sfx = true }) => (
  <AbsoluteFill>
    {/* 画面:paper-desk-kit 的 ShotTrack;字幕:SubtitleTrack */}
    {voice ? <VoiceLayer segments={SEGMENTS} src={(id) => `<slug>/voice/${id}.mp3`} /> : null}
    {music ? <BgmLayer tracks={BGM} breaths={BREATHS} /> : null}
    {sfx ? <SfxLayer cues={SFX_CUES} sounds={EXPLAINER} /> : null}
  </AbsoluteFill>
);
```

- 三层可分开关:纯人声版 `--props='{"music":false,"sfx":false}'`;分轨用 `--codec=wav --props=…` 逐轨渲,混音轨直接 ffmpeg `amix=inputs=3:normalize=0` 相加,再 `loudnorm.py` 到 −14 LUFS。**两个渲染别同时跑**。
- 卡点表(交付物):`dumpCues` 打到浏览器 console → `cuesheet.py` 出 `BGM_SFX_CUES.md`,命令见 `index.tsx` 的 `CueDump` 注释。

## 导出

| 导出 | 作用 |
|---|---|
| `sound(file, zeroDb, target, peak, sec, note)` / `retarget` / `db` | 定义一个声音:固定增益 = 让 50 ms K 加权峰值落在「人声中位 + target」上 |
| `EXPLAINER`(`./explainer.ts`) | `public/library/sfx/explainer/` 85 个声音的校准表 + 默认目标偏移 + 用途。每种动作 / 材质一个专属声音,同一个声音全片只给同一种动作 |
| `sfx` / `byPeak` / `arrive` / `amb` | 挂一个音效:镜内帧;按峰值挂(whoosh / swish / riser / jet);带位移入场挂在到位时刻;实拍环境声整镜铺底跟软转场淡入淡出 |
| `placeSfx` / `SfxLayer` | 镜内音效 → 整片帧号;音效层(截断的末尾淡出、`tone` 升降调不变速、循环环境声 `loopVolumeCurveBehavior="extend"`) |
| `Bgm` / `BgmLayer` / `bgmVolume` / `envDb` | 配乐:按章节列多首,`env` 音量曲线关键帧(dB)按情绪弧线写;to 前 2 帧收掉 |
| `breathsOf` / `breathUp` / `BREATH` | 呼吸点:≥ 33 帧的停顿在曲线上再抬 +11 dB(字后 5f 抬满,下一个字前 3f 开始压,字后 12f 到底) |
| `beatGrid(grids, lead)` → `snapCut` / `isBeat` / `onGrid` | 硬切吸附拍点:「字前 2–8f」窗口挑拍点,其次八分音符,再次字前 lead 帧;`hold` 保住前一镜没做完的动作 |
| `PROFILE` | 声音档 | `breath`:停顿抬 +11 dB 呼吸点;`explainer`(讲解片):不抬,`<BgmLayer breathDb={PROFILE.explainer.breathDb}>`,情绪靠低音进 / 撤 |
| `Bgm.duck` / `duckDb` | 原声引用让位 | `[起, 止, dB]`,段内整体压(建议 −8),前后 9 帧斜坡 |
| `Bgm.bass` | 低音进 / 撤标注 | `bands.py` 量出的帧,随 dumpCues 进卡点表,审片核对「低音进 = 冲突句首」 |
| `bassSwap` / `BassKey` | 低音开关 | 一首曲子拆满版 + 无低音版(两道 170 Hz 高通)两条,按 `[帧, 目标 dB, 低音 1/0]` 关键帧交叉,换档前 12 帧开始交叉;返回两条 `Bgm`( 每章一首都这么写) |
| `Gap` / `gapGain` / `gaps` | 静音标点 | `[at, len]`,`BgmLayer` 和 `SfxLayer` 都传同一组;段内无声,前 8 帧收;讲解片全片 2–3 次、每次 ≤12 帧 |
| `VoiceLayer` | 人声:每段一个文件 |
| `dumpCues` / `CueDump` | 卡点表数据导出 |

## 坑

- `explainer/` 里 card-slide、darkrush、paper、pop、slide、whoosh 6 个文件没有校准数据(早期用过,后来换掉了),要用先跑 `scripts/sfx_probe.py` 量 zeroDb / peak 再加进表里。
- 换音效:同名覆盖 wav 后,重跑 `sfx_probe.py` 更新 zeroDb / peak(峰值位置变了,byPeak 挂的点会偏)。
- 🔴 配乐音量曲线里长渐变(连续 100+ 帧都在变)会让整片渲染失败:Remotion 把逐帧音量写成嵌套 if 表达式交给 ffmpeg,超出嵌套上限报「Missing ')' or too many args」。`<BgmLayer stepDb={0.5}>` 把音量按 0.5 dB 一档取整(听不出台阶),长渐变只剩几十档( 踩到)。
- `<Audio loop>` 的 volume 回调默认每圈从第 0 帧重算:循环环境声必须 `loopVolumeCurveBehavior="extend"`(SfxLayer 已处理),素材本身首尾要交叉淡化过。
- 音高变化用 `tone`(toneFrequency),不要用 playbackRate(会变速)。
- 生成的配乐常常不按作曲计划走(段落时长、变速),剪之前先 `bands.py` 看段落、`grid.py` 测拍点;无鼓的曲子别用 `beat.py`。
- `snapCut` 判「在拍点上」用的是离网格不到半帧:刚好半帧的会按浮点误差落在任一边(demo 里 72 帧就是这样),要严格就调 `GRID` 的 origin。
