// 卡准某个字:读 words.ts 的逐字帧号,找到这个词第一个字开始念的帧;没有逐字时间码时退回 data.ts 的 at()(按字数插值,误差约 ±3 帧)。
import { at } from "./data";
import { WORDS } from "./words";

const norm = (s: string) => s.replace(/\s+/g, "");

export const wordAt = (seg: string, text: string): number => {
  const words = WORDS[seg];
  if (words && words.length) {
    let joined = "";
    const starts: number[] = [];
    for (const [w] of words) {
      starts.push(joined.length);
      joined += norm(w);
    }
    const i = joined.indexOf(norm(text));
    if (i >= 0) {
      let k = 0;
      while (k + 1 < starts.length && starts[k + 1] <= i) k++;
      return words[k][1];
    }
  }
  return at(seg, text);
};
