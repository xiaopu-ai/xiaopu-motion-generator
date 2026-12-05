import React from "react";
import { Audio, getInputProps, Sequence, staticFile } from "remotion";

// =====================================================================
// sound-kit · 人声 / 配乐 / 音效三层 + 拍点网格 + 卡点表导出
// 规律:,音效跟画面走,音乐跟章节走);
// 工具在 skill 的 scripts/(music_gen / bands / sfx_gen / sfx_probe / timeline / mix / loudnorm)。
// 三层可分开关,出纯人声版 / 分轨:--props='{"music":false,"sfx":false}'(两个渲染别同时跑,见 skill 的 references/)。
// =====================================================================

export const db = (v: number) => Math.pow(10, v / 20);

// ─── 音效 ───────────────────────────────────────────────────────────

/**
 * 一个声音。gain = 固定增益(线性):让这个声音的 50 ms K 加权峰值落在「人声中位 + target dB」上。
 * zeroDb = scripts/sfx_probe.py 量出的「峰值 = 人声中位」所需增益(人声中位按 −19.1 dBFS 量);
 * peak = 峰值在文件里的秒数(byPeak 用);sec = 文件时长。现成的一套见 ./explainer.ts
 */
export type SoundDef = { file: string; gain: number; target: number; peak: number; sec: number; note: string };
export const sound = (file: string, zeroDb: number, target: number, peak: number, sec: number, note: string): SoundDef => ({
  file,
  gain: db(zeroDb + target),
  target,
  peak,
  sec,
  note,
});
/** 同一个声音换目标偏移(某条片子里要更轻 / 更响) */
export const retarget = (d: SoundDef, target: number): SoundDef => ({ ...d, gain: d.gain * db(target - d.target), target });

/**
 * 一个音效:at = 镜内帧;db = 相对固定增益的微调(只给连击的第二下以后用);tone = 升降调(toneFrequency,不变速);
 * frames = 截断长度(末尾 fadeOut 帧淡出,默认 4);fadeIn = 淡入帧数(环境声跟软转场一起进);loop = 循环(环境声)
 */
export type Sfx<S extends string = string> = { at: number; s: S; note: string; db?: number; tone?: number; frames?: number; fadeIn?: number; fadeOut?: number; loop?: boolean };
export const sfx = <S extends string>(at: number, s: S, note: string, o: Omit<Sfx<S>, "at" | "s" | "note"> = {}): Sfx<S> => ({ at, s, note, ...o });
/** 按峰值挂:让声音最响的那一帧落在 frame 上(whoosh / swish / riser / jet) */
export const byPeak = (frame: number, d: SoundDef, fps = 30) => frame - Math.round(d.peak * fps);
/** 带位移入场的「到位」时刻:css-ease / outCubic 约在一半时长(参考片:行程 80–90% 处出声,比定格早 8–11f) */
export const arrive = (start: number, dur: number) => start + Math.round(0.5 * dur);
/** 实拍镜头的环境声:整镜铺底,跟进出的软转场淡入(dIn)、淡出(dOut,延续到下一镜的转场结束) */
export const amb = <S extends string>(s: S, len: number, note: string, dIn: number, dOut: number, loop = false): Sfx<S> =>
  sfx(0, s, note, { frames: len + dOut, fadeIn: dIn, fadeOut: dOut, loop });

/** 镜内音效换成整片帧号(镜头 / 转场层各自带 sfx,at 是相对它自己的起点) */
export type PlacedSfx<S extends string = string> = Sfx<S> & { frame: number; shot: string };
export const placeSfx = <S extends string>(shots: { id: string; from: number; sfx?: Sfx<S>[] }[]): PlacedSfx<S>[] =>
  shots.flatMap((s) => (s.sfx ?? []).map((x) => ({ ...x, frame: s.from + x.at, shot: s.id }))).sort((a, b) => a.frame - b.frame);

/**
 * 静音标点( 四节):[at, at + len) 配乐和音效同时压到无声,前面 8 帧线性收(0.2–0.3 s 硬收)。
 * 讲解片全片 2–3 次、每次 ≤12 帧(0.4 s),只给最重的转折;静音后那一帧 = 新曲首拍 + 转场 + 下一句
 */
export type Gap = [number, number];
export const gapGain = (f: number, gaps: Gap[] = []) => {
  let g = 1;
  for (const [at, len] of gaps) {
    if (f >= at && f < at + len) return 0;
    if (f >= at - 8 && f < at) g = Math.min(g, (at - f) / 8);
  }
  return g;
};

const SfxAudio: React.FC<{ c: Sfx & { frame?: number }; d: SoundDef; gaps?: Gap[] }> = ({ c, d, gaps = [] }) => {
  const g0 = d.gain * db(c.db ?? 0);
  const g = gaps.length ? (f: number) => g0 * gapGain((c.frame ?? 0) + f, gaps) : g0;
  // 截断的(打字、环境声)末尾淡出,不硬切;环境声跟软转场一起淡入
  const gv = (f: number) => (typeof g === "number" ? g : g(f));
  const vol = c.frames || c.fadeIn ? (f: number) => gv(f) * Math.max(0, Math.min(1, c.fadeIn ? f / c.fadeIn : 1, c.frames ? (c.frames - f) / (c.fadeOut ?? 4) : 1)) : g;
  // 循环的环境声:音量曲线按整段计帧(默认每圈从 0 重算,淡入会在每个接缝重来一次 = 断口)
  return <Audio src={staticFile(d.file)} volume={vol} toneFrequency={c.tone} loop={c.loop} loopVolumeCurveBehavior={c.loop ? "extend" : undefined} />;
};

/** 音效层:cues 用 placeSfx 排好的整片帧号 */
export const SfxLayer: React.FC<{ cues: PlacedSfx[]; sounds: Record<string, SoundDef>; fps?: number; gaps?: Gap[] }> = ({ cues, sounds, fps = 30, gaps }) => (
  <>
    {cues.map((c, i) => {
      const d = sounds[c.s];
      if (!d) throw new Error(`sound-kit:sounds 里没有 ${c.s}`);
      return (
        <Sequence key={`sfx-${i}`} name={`sfx-${c.s}`} from={c.frame} durationInFrames={c.frames ?? Math.ceil(d.sec * fps)} layout="none">
          <SfxAudio c={c} d={d} gaps={gaps} />
        </Sequence>
      );
    })}
  </>
);

// ─── 配乐 ───────────────────────────────────────────────────────────

/**
 * 一首配乐(换曲 = 换章):file = staticFile 路径(已按 EDL 剪好);from / to = 整片帧号(to 前 2 帧收掉,硬停防爆音);
 * env = 音量曲线 [帧, dB] 关键帧(线性插值,第一帧之前 / 最后一帧之后保持),按情绪弧线写:
 * 实拍段抬起、高潮推、结尾蓄力砸下推到离人声 2 dB;note 写进卡点表
 */
export type Bgm = {
  file: string;
  from: number;
  to: number;
  env: [number, number][];
  note?: string;
  /** 原声引用让位:[起, 止, dB] 整片帧号,段内整体压 dB(建议 −8),前后 9 帧斜坡 */
  duck?: [number, number, number][];
  /** 曲子里低音进 / 撤的整片帧号(bands.py 量出来;只做标注,随 dumpCues 进卡点表,审片核对「低音进 = 冲突句首」) */
  bass?: { in?: number[]; out?: number[] };
};
/**
 * 低音开关(explainer 档的情绪主旋钮):一首曲子 = 满版 + 无低音版两条
 * (无低音版:`ffmpeg -i x.wav -af "highpass=f=170:poles=2,highpass=f=170:poles=2" x-nobass.wav`),
 * 按关键帧 keys = [整片帧, 目标 dB(相对人声), 低音 1 = 满版 / 0 = 无低音版] 交叉。
 * lufs = [满版, 无低音版] 的实测整合响度,voiceLufs = 人声实测;文件增益 = 目标 + 人声响度 − 曲子响度。
 * 低音切换前 xf 帧(默认 12)开始交叉,关掉的那条压到 off(默认 −40 dB;dB 线性插值,从 −40 起交叉听起来是顺的)。
 */
export type BassKey = [number, number, 0 | 1];
export const bassSwap = (o: { file: string; noBassFile: string; from: number; to: number; lufs: [number, number]; voiceLufs: number; keys: BassKey[]; note?: string; xf?: number; off?: number }): Bgm[] => {
  const { xf = 12, off = -40 } = o;
  const ks: BassKey[] = [];
  o.keys.forEach((k, i) => {
    const prev = ks[ks.length - 1];
    if (i > 0 && prev[2] !== k[2]) ks.push([k[0] - xf, o.keys[i - 1][1], o.keys[i - 1][2]]);
    ks.push(k);
  });
  const env = (bass: 0 | 1, l: number): [number, number][] => ks.map(([f, t, b]) => [f, b === bass ? t + o.voiceLufs - l : off]);
  return [
    { file: o.file, from: o.from, to: o.to, env: env(1, o.lufs[0]), note: o.note ? `${o.note}(满版)` : undefined },
    { file: o.noBassFile, from: o.from, to: o.to, env: env(0, o.lufs[1]), note: o.note ? `${o.note}(无低音)` : undefined },
  ];
};
/** 让位量(dB,≤0) */
export const duckDb = (t: Bgm, f: number) =>
  (t.duck ?? []).reduce((acc, [a, b, d]) => Math.min(acc, d * Math.max(0, Math.min(1, (f - (a - 9)) / 9, (b + 9 - f) / 9))), 0);
/** 两种声音档:breath = 停顿抬 +11 dB 呼吸点;explainer = 讲解片不抬 */
export const PROFILE = { breath: { breathDb: 11 }, explainer: { breathDb: 0 } } as const;

/** 呼吸点:≥ min 帧(1.1 s)的空白在曲线上再抬 db;最后一个字后 5f 抬满,下一个字前 3f 开始压、字后 12f 压到底 */
export const BREATH = { db: 11, min: 33 };
/** 字幕 cue(整片帧号)→ 呼吸点 [最后一个字结束帧, 下一个字开始帧] */
export const breathsOf = (cues: { from: number; to: number }[], min = BREATH.min): [number, number][] =>
  cues
    .slice(1)
    .map((c, i): [number, number] => [cues[i].to, c.from])
    .filter(([a, b]) => b - a >= min);
/** 呼吸点抬高量(0–1) */
export const breathUp = (f: number, breaths: [number, number][]) => {
  let up = 0;
  for (const [a, b] of breaths) {
    if (f < a || f > b + 12) continue;
    const rise = Math.min(1, (f - a) / 5);
    const fall = f < b - 3 ? 1 : Math.max(0, 1 - (f - (b - 3)) / 15);
    up = Math.max(up, Math.min(rise, fall));
  }
  return up;
};
/** 音量曲线在整片第 f 帧的 dB */
export const envDb = (t: Bgm, f: number) => {
  const e = t.env;
  if (f <= e[0][0]) return e[0][1];
  for (let i = 1; i < e.length; i++) {
    if (f <= e[i][0]) return e[i - 1][1] + ((e[i][1] - e[i - 1][1]) * (f - e[i - 1][0])) / (e[i][0] - e[i - 1][0]);
  }
  return e[e.length - 1][1];
};
/** 某首配乐在整片第 f 帧的音量(线性):曲线 + 呼吸点抬高;到 to 前 2 帧收掉 */
export const bgmVolume = (t: Bgm, f: number, breaths: [number, number][] = [], breathDb = BREATH.db, gaps: Gap[] = []) =>
  db(envDb(t, f) + duckDb(t, f) + breathDb * breathUp(f, breaths)) * Math.min(1, Math.max(0, (t.to - f) / 2)) * gapGain(f, gaps);

/** 音量按 stepDb 一档取整(0 = 不取整)。渲染时 Remotion 把逐帧音量写成嵌套 if 表达式交给 ffmpeg,
 * 一首曲子里连续变化的帧太多(长渐变,如 100+ 帧的推起)会超出 ffmpeg 表达式的嵌套上限、整片渲染失败( 踩到);
 *  0.5 dB 一档听不出台阶,长渐变只剩几十档。 */
export const stepVolume = (v: number, stepDb: number) => {
  if (!stepDb || v <= 0) return v;
  const d = 20 * Math.log10(v);
  return db(Math.round(d / stepDb) * stepDb);
};

/** 配乐层 */
export const BgmLayer: React.FC<{ tracks: Bgm[]; breaths?: [number, number][]; breathDb?: number; gaps?: Gap[]; stepDb?: number }> = ({ tracks, breaths = [], breathDb = BREATH.db, gaps = [], stepDb = 0 }) => (
  <>
    {tracks.map((t) => (
      <Sequence key={`${t.file}-${t.from}`} name={`bgm-${t.file.split("/").pop()}`} from={t.from} durationInFrames={t.to - t.from} layout="none">
        <Audio src={staticFile(t.file)} volume={(f) => stepVolume(bgmVolume(t, t.from + f, breaths, breathDb, gaps), stepDb)} />
      </Sequence>
    ))}
  </>
);

// ─── 人声 ───────────────────────────────────────────────────────────

/** 人声层:segments = data.ts 的 SEGMENTS(scripts/timeline.py 生成);src(id) = 这一段的 staticFile 路径 */
export const VoiceLayer: React.FC<{ segments: { id: string; from: number; frames: number }[]; src: (id: string) => string }> = ({ segments, src }) => (
  <>
    {segments.map((s) => (
      <Sequence key={s.id} name={`voice-${s.id}`} from={s.from} durationInFrames={s.frames} layout="none">
        <Audio src={staticFile(src(s.id))} />
      </Sequence>
    ))}
  </>
);

// ─── 拍点网格与切点吸附 ─────────────────────────────────────────────

/** 一段用哪首曲子的拍子:origin = 某个拍点的整片帧号,beat = 一拍多少帧(拍点自己量;无鼓的曲子拍点不准) */
export type Grid = { from: number; to: number; origin: number; beat: number };

/** 网格工具:lead = 没有可吸附的拍点时,切点放在字前几帧 */
export const beatGrid = (grids: Grid[], lead = 4) => {
  const gridAt = (f: number) => grids.find((g) => f >= g.from && f < g.to) ?? grids[0];
  /** 离最近的拍点(div = 1)或八分音符点(div = 2)不到半帧 */
  const onGrid = (f: number, div: number) => {
    const g = gridAt(f);
    const step = g.beat / div;
    const k = (f - g.origin) / step;
    return Math.abs(k - Math.round(k)) * step < 0.5;
  };
  /**
   * 硬切吸附拍点( 第四节):切点在「字前 2–8f」窗口里挑离拍点最近的帧;没有拍点挑八分音符点;再没有用字前 lead 帧。
   * 前一镜最后一个动作(红圈、荧光笔)还没做完时不许切得更早:hold = 前一镜要保住的最晚帧。
   */
  const snapCut = (word: number, hold = -Infinity) => {
    const win: number[] = [];
    for (let f = word - 8; f <= word - 2; f++) if (f > hold) win.push(f);
    const byLead = (a: number, b: number) => Math.abs(a - (word - lead)) - Math.abs(b - (word - lead)) || a - b;
    const beat = win.filter((f) => onGrid(f, 1)).sort(byLead);
    if (beat.length) return beat[0];
    const eighth = win.filter((f) => onGrid(f, 2)).sort(byLead);
    if (eighth.length) return eighth[0];
    return Math.max(word - lead, win[0] ?? word - lead);
  };
  return { gridAt, onGrid, isBeat: (f: number) => onGrid(f, 1), snapCut };
};

// ─── 卡点表导出 ──────────────────────────────────────────────────────

/**
 * 卡点表数据。shots = [镜头 id, 起, 止, 转到下一镜的软转场 | null];sections = [段名, 起始帧](统计每段音效密度用,可省)。
 * 导出:npx remotion still src/index.ts <整片 Comp> /tmp/remotion-check/cues/f0.png --frame=0 --props='{"dumpCues":true}' --log=verbose 2>&1 \
 *   | grep -o 'SFX_CUES .*' | head -1 | sed 's/^SFX_CUES //' > /tmp/remotion-check/cues/dump.json
 * 再按 dump.json 出卡点表核对音效对位
 * (组件模块导入时会加载字体,node 里直接跑不了,所以走浏览器 console)
 */
export type CueDump = {
  title: string;
  fps?: number;
  shots: [string, number, number, { kind: string; dur: number } | null][];
  cues: PlacedSfx[];
  sounds: Record<string, SoundDef>;
  breaths: [number, number][];
  bgm: Bgm[];
  grids: Grid[];
  sections?: [string, number][];
};
/** 在整片组件模块顶层调用:带 dumpCues 属性渲染时把卡点数据打到 console */
export const dumpCues = (d: CueDump) => {
  if (getInputProps().dumpCues) console.log("SFX_CUES " + JSON.stringify(d));
};
