/** 开源字体；在 src/index.ts 里显式调用 loadFonts()，不要只作副作用导入。
 * 默认覆盖完整简体中文分片；指定 text 仅适合内容固定的工程，改文案后须更新 text。
 * 字重表是模板的实际使用范围，新增字重时一起改 FONT_LOAD_PLAN。
 */
import {getInfo as serifInfo, fontFamily as serif} from '@remotion/google-fonts/NotoSerifSC';
import {getInfo as sansInfo, fontFamily as sans} from '@remotion/google-fonts/NotoSansSC';
import {getInfo as monoInfo, fontFamily as mono} from '@remotion/google-fonts/JetBrainsMono';
import {getInfo as displayInfo, fontFamily as display} from '@remotion/google-fonts/PlayfairDisplay';
import {loadFontFromInfo} from '@remotion/google-fonts/from-info';
import type {FontInfo} from '@remotion/google-fonts';
import {cancelRender, continueRender, delayRender} from 'remotion';

export const FONT_FAMILIES = {serif, sans, mono, display} as const;

export const FONT_LOAD_PLAN = [
  {info: serifInfo(), style: 'normal', weights: ['900'], cjk: true},
  {info: sansInfo(), style: 'normal', weights: ['400', '700', '900'], cjk: true},
  {info: monoInfo(), style: 'normal', weights: ['400'], cjk: false},
  {info: displayInfo(), style: 'normal', weights: ['900'], cjk: false},
  {info: displayInfo(), style: 'italic', weights: ['600'], cjk: false},
] as const;

export type FontLoadState = 'idle' | 'loading' | 'loaded' | 'error';
export type FontsStatus = {
  state: FontLoadState;
  expectedFaces: number;
  loadedFaces: number;
  error: string | null;
};
export type FontLoadOptions = {text?: string; timeoutMs?: number};
type ExpectedFace = {family: string; style: string; weight: string; range: string};
let status: FontsStatus = {state: 'idle', expectedFaces: 0, loadedFaces: 0, error: null};
let expected: ExpectedFace[] = [];
let promise: Promise<void> | null = null;

const normalizedRange = (range: string) => range.toUpperCase().replace(/\s/g, '').split(',')
  .map((part) => part.replace(/^U\+/, '').split('-').map((n) => parseInt(n, 16)).join('-')).join(',');
const faceKey = (family: string, style: string, weight: string, range: string) =>
  `${family.replace(/["']/g, '')}|${style}|${weight}|${normalizedRange(range)}`;

/** 对 FontFaceSet 作逐分片验证；document.fonts.check 对不存在的字体可能也返回 true。 */
const countLoadedFaces = () => {
  if (typeof document === 'undefined') return 0;
  const loaded = new Set<string>();
  document.fonts.forEach((face) => {
    if (face.status === 'loaded') loaded.add(faceKey(face.family, face.style, face.weight, face.unicodeRange));
  });
  return expected.filter((face) => loaded.has(faceKey(face.family, face.style, face.weight, face.range))).length;
};

export const getFontsStatus = (): FontsStatus => ({...status, loadedFaces: countLoadedFaces()});

/** 日志从浏览器实际 FontFaceSet 统计，不把加载计划当成成功证据。 */
const loadedFontGroups = () => {
  const groups = new Map<string, {family: string; style: string; weight: string; faces: number}>();
  const families = new Set<string>(Object.values(FONT_FAMILIES));
  document.fonts.forEach((face) => {
    const family = face.family.replace(/["']/g, '');
    if (face.status !== 'loaded' || !families.has(family)) return;
    const key = `${family}|${face.style}|${face.weight}`;
    const group = groups.get(key) ?? {family, style: face.style, weight: face.weight, faces: 0};
    group.faces += 1;
    groups.set(key, group);
  });
  return [...groups.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([, group]) => group);
};

const includesCodePoint = (range: string, code: number) => range.split(',').some((part) => {
  const [first, last] = part.trim().replace(/^U\+/i, '').split('-');
  const start = parseInt(first, 16);
  const end = last === undefined ? start : parseInt(last, 16);
  return code >= start && code <= end;
});

const subsetsFor = (info: FontInfo, cjk: boolean, text?: string) => {
  const available = Object.keys(info.unicodeRanges);
  // 数字分片包含汉字、中文标点；只写 latin 会导致汉字静默落到系统字体。
  const relevant = available.filter((subset) => subset === 'latin' || (cjk && /^\[\d+\]$/.test(subset)));
  if (text === undefined) return relevant;
  const codes = Array.from(text, (character) => character.codePointAt(0)!);
  return relevant.filter((subset) => subset === 'latin' || codes.some((code) => includesCodePoint(info.unicodeRanges[subset], code)));
};

/** 幂等：重复调用复用第一次的配置和 Promise。失败取消渲染，绝不带系统替代字体出片。 */
export const loadFonts = (options: FontLoadOptions = {}): Promise<void> => {
  // Node 端打包 / 类型检查没有 FontFace，不把它误报为浏览器加载成功。
  if (typeof document === 'undefined' || typeof FontFace === 'undefined') return Promise.resolve();
  if (promise) return promise;
  const timeoutMs = options.timeoutMs ?? 60_000;
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new Error('loadFonts: timeoutMs 必须为正数');
  status = {...status, state: 'loading'};
  const handle = delayRender('等待模板字体并验证中文分片', {timeoutInMilliseconds: timeoutMs + 5_000});
  promise = (async () => {
    let deadline: ReturnType<typeof setTimeout> | undefined;
    let poll: ReturnType<typeof setInterval> | undefined;
    try {
      expected = [];
      const loads = FONT_LOAD_PLAN.map((plan) => {
        const {style, weights, cjk} = plan;
        const info: FontInfo = plan.info;
        const subsets = subsetsFor(info, cjk, options.text);
        for (const weight of weights) {
          for (const subset of subsets) expected.push({family: info.fontFamily, style, weight, range: info.unicodeRanges[subset]});
        }
        return loadFontFromInfo(info, style, {weights: [...weights], subsets, ignoreTooManyRequestsWarning: cjk}).waitUntilDone();
      });
      status.expectedFaces = expected.length;
      const verified = new Promise<void>((resolve) => {
        const check = () => {
          status.loadedFaces = countLoadedFaces();
          if (status.loadedFaces === status.expectedFaces) resolve();
        };
        poll = setInterval(check, 40);
        check();
      });
      const timeout = new Promise<never>((_, reject) => {
        deadline = setTimeout(() => reject(new Error(`字体加载超时：${countLoadedFaces()}/${expected.length} 个字重及分片已就绪。请检查 fonts.gstatic.com 网络连接。`)), timeoutMs);
      });
      await Promise.race([Promise.all([...loads, verified]), timeout]);
      status = {...status, state: 'loaded', loadedFaces: expected.length};
      console.info('[template/fonts]', JSON.stringify({...getFontsStatus(), groups: loadedFontGroups()}));
      continueRender(handle);
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error(String(cause));
      status = {...status, state: 'error', error: error.message};
      cancelRender(error);
      throw error;
    } finally {
      if (deadline !== undefined) clearTimeout(deadline);
      if (poll !== undefined) clearInterval(poll);
    }
  })();
  // 保留 rejected Promise 供显式 await 的调用方检查，也允许入口 void loadFonts()。
  void promise.catch(() => undefined);
  return promise;
};

export const fontsReady = loadFonts;
