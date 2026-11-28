// 手写示例时间线：24 秒、四段中性口播。真实项目可由 scripts/timeline.py 替换本文件。
// from/to 均为整片绝对帧，区间 [from, to)，时间线与画面统一使用 FPS。
export const FPS = 30;
export const TOTAL_FRAMES = 720;
export type Seg = { id: string; from: number; frames: number };
export const SEGMENTS: Seg[] = [
  { id: "s01", from: 0, frames: 172 },
  { id: "s02", from: 180, frames: 172 },
  { id: "s03", from: 360, frames: 172 },
  { id: "s04", from: 540, frames: 172 },
];
export type Cue = { seg: string; from: number; to: number; text: string };
export const CUES: Cue[] = [
  { seg: "s01", from: 8, to: 64, text: "让一个关键词成为画面的焦点" },
  { seg: "s01", from: 64, to: 118, text: "文字有层次" },
  { seg: "s01", from: 126, to: 172, text: "动作也有起落" },
  { seg: "s02", from: 188, to: 236, text: "接着把画面拆开" },
  { seg: "s02", from: 244, to: 294, text: "背景、图形和文字" },
  { seg: "s02", from: 300, to: 352, text: "各有自己的位置" },
  { seg: "s03", from: 368, to: 422, text: "从一个窗口走近细节" },
  { seg: "s03", from: 430, to: 478, text: "再用数字和进度" },
  { seg: "s03", from: 484, to: 532, text: "让变化一眼可见" },
  { seg: "s04", from: 548, to: 596, text: "最后用一次转场" },
  { seg: "s04", from: 604, to: 654, text: "进入下一章节" },
  { seg: "s04", from: 662, to: 712, text: "替换内容，开始新的讲解" },
];

export const segFrom = (id: string): number => {
  const s = SEGMENTS.find((item) => item.id === id);
  if (!s) throw new Error(`找不到段 ${id}`);
  return s.from;
};

/** 整条文字相等优先，再找本段第一条包含 text 的字幕。 */
export const cue = (seg: string, text: string): Cue => {
  if (!text) throw new Error(`字幕查询不能为空 ${seg}`);
  const c = CUES.find((x) => x.seg === seg && x.text === text)
    ?? CUES.find((x) => x.seg === seg && x.text.includes(text));
  if (!c) throw new Error(`找不到字幕 ${seg}:${text}`);
  return c;
};

/** 词起帧的估计值；按汉字 1、数字 0.8、字母 0.4 插值，精确跟字请使用 words.ts。 */
export const at = (seg: string, text: string): number => {
  const c = cue(seg, text);
  const w = (s: string) => [...s].reduce((a, ch) => a +
    (/[\u4e00-\u9fff]/.test(ch) ? 1 : /[0-9]/.test(ch) ? 0.8 : /[A-Za-z]/.test(ch) ? 0.4 : 0), 0);
  const before = c.text.slice(0, c.text.indexOf(text));
  const weight = w(c.text);
  const fraction = weight > 0 ? w(before) / weight : [...before].length / [...c.text].length;
  return Math.round(c.from + fraction * (c.to - c.from));
};
