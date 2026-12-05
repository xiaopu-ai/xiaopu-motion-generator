import { sfx, type Sfx } from "../sound-kit";

// =====================================================================
// blueprint-kit · 时间线小工具(原 sfx-helpers.ts + data.ts 的字幕找帧)
// 图纸讲解片全片用一条时间线:章组件里的时间一律是全片帧,按字幕(Scribe 逐字时间码 → build_timeline.py → CUES)挂。
// =====================================================================

/**
 * 钢笔画一条长线的音效:pen-line 录音只有 44 帧,线更长时用几段录音交叉淡化接起来(每段 ≤ seg 帧,重叠 over 帧),
 * 不用 loop(首尾硬接会有约 2 帧的空隙,听着像抬了一下笔)。相邻两段音高错开 3%,听不出是同一段。
 */
export const penLine = (at: number, len: number, note: string, o: { seg?: number; over?: number; sound?: string } = {}): Sfx<string>[] => {
  const SEG = o.seg ?? 40;
  const OVER = o.over ?? 8;
  const s = o.sound ?? "pen-line";
  if (len <= SEG) return [sfx(at, s, note, { frames: len, fadeOut: 6 })];
  const out: Sfx<string>[] = [];
  let start = 0;
  let k = 0;
  while (start < len) {
    const last = start + SEG >= len;
    const frames = last ? len - start : SEG;
    out.push(sfx(at + start, s, k === 0 ? note : `${note}(续 ${k})`, { frames, fadeIn: k === 0 ? undefined : OVER, fadeOut: last ? 6 : OVER, tone: k % 2 ? 1.03 : 1 }));
    start += SEG - OVER;
    k++;
  }
  return out;
};

export type CueLike = { seg: string; from: number; to: number; text: string };
export type SegLike = { id: string; from: number };

/**
 * 按字幕找帧(build_timeline.py 生成的 data.ts 里的 CUES / SEGMENTS 传进来):
 * - segFrom(id):某段人声开始的帧;
 * - cue(seg, text):这一段里的那条字幕。先找文字完全相等的一条,找不到再找第一条包含 text 的
 *   (data.ts 自带的 cue 只按包含找:短字幕「算」会先命中前一条「…算不算…」,所以短字幕要按整条找);nth = 包含时取第几条;
 * - at(seg, text):某个词开始念的帧,按读音长度(汉字 1、数字 0.8、字母 0.4)在它那条字幕里插值,误差约 ±3 帧。
 */
export const cueLookup = (cues: CueLike[], segments: SegLike[] = []) => {
  const segFrom = (id: string) => {
    const s = segments.find((x) => x.id === id);
    if (!s) throw new Error(`找不到人声段 ${id}`);
    return s.from;
  };
  const cue = (seg: string, text: string, nth = 0) => {
    const exact = cues.find((x) => x.seg === seg && x.text === text);
    if (exact && nth === 0) return exact;
    const c = cues.filter((x) => x.seg === seg && x.text.includes(text))[nth];
    if (!c) throw new Error(`找不到字幕 ${seg}:${text}`);
    return c;
  };
  const weight = (s: string) => [...s].reduce((a, ch) => a + (/[一-鿿]/.test(ch) ? 1 : /[0-9]/.test(ch) ? 0.8 : /[A-Za-z]/.test(ch) ? 0.4 : 0), 0);
  const at = (seg: string, text: string, nth = 0) => {
    const c = cue(seg, text, nth);
    const total = weight(c.text) || 1;
    return Math.round(c.from + (weight(c.text.slice(0, c.text.indexOf(text))) / total) * (c.to - c.from));
  };
  return { segFrom, cue, at };
};
