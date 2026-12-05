import React, { createContext, useContext } from "react";
import { continueRender, delayRender, Easing, staticFile } from "remotion";
// 字体(思源宋 / UI Sans SC / JetBrains Mono / Bebas Neue)由 paper-desk-kit 在模块加载时装好;这里引一下保证它被打包进来
import "../paper-desk-kit";

// =====================================================================
// blueprint-kit · 图纸世界的色板 / 字体 / 缓动(原 world.tsx 的 C / FONT)
// 网格纸 + 油墨 + 唯一的强调色。颜色走 <BlueprintTheme palette={...}>(默认 = 的蓝),
// 组件里一律 useBP 取色,换一条片子的强调色只改一处。
// =====================================================================

export type BlueprintPalette = {
  /** 纸(唯一的底) */
  paper: string;
  /** 墨线、油墨块、大字 */
  ink: string;
  /** 草稿带(CoT)的字 */
  draft: string;
  /** 唯一强调色(印刷物:编号、网点、色块扫过、被调过的参数格) */
  accent: string;
  /** 真实界面里的选中 / 光标 */
  ui: string;
  /** 浮在纸上的纸条 */
  slip: string;
};

export const BP: BlueprintPalette = {
  paper: "#E7E6E2",
  ink: "#16171A",
  draft: "#8A8C90",
  accent: "#2D5BDB",
  ui: "#3B94F7",
  slip: "#F6F4EE",
};

const BPContext = createContext<BlueprintPalette>(BP);
/** 换色板:包住整条片子(或某一段) */
export const BlueprintTheme: React.FC<{ palette?: Partial<BlueprintPalette>; children: React.ReactNode }> = ({ palette, children }) => (
  <BPContext.Provider value={{ ...BP, ...palette }}>{children}</BPContext.Provider>
);
export const useBP = () => useContext(BPContext);

export const BP_FONT = {
  /** 部件名 · 中文(思源宋 900,用时压 scaleX .86) */
  serif: '"Noto Serif SC", serif',
  /** 英文缩写、编号、参数格 */
  mono: '"JetBrains Mono", monospace',
  /** 候选字、草稿带、问答卡、界面字 */
  ui: '"UI Sans SC", sans-serif',
  /** 数据镜头的数字(D-DIN 本身是比例数字,滚动要用 DinText 等宽排) */
  num: '"D-DIN", "JetBrains Mono", sans-serif',
};

/** 本 kit 里四个 SVG 滤镜的引用(InkDefs 每个场景放一次) */
export const INK = {
  /** 油墨毛边 + 漏墨小白点(实心块、大字) */
  rough: "url(#bp-ink-rough)",
  /** 实心油墨块(块、方块、文件形状) */
  solid: "url(#bp-ink-solid)",
  /** 墨线专用 */
  line: "url(#bp-ink-line)",
  /** 只有毛边(细字、墨条、小标签) */
  edge: "url(#bp-ink-edge)",
};

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const outCubic = Easing.out(Easing.cubic);
export const inOutCubic = Easing.inOut(Easing.cubic);
export const outQuad = (t: number) => 1 - (1 - t) * (1 - t);

/** #RRGGBB + 透明度 → rgba */
export const alpha = (hex: string, a: number) => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${+a.toFixed(3)})`;
};

/** 界面字(UI Sans SC)样式简写 */
export const bpText = (size: number, weight = 500, color = BP.ink): React.CSSProperties => ({ fontFamily: BP_FONT.ui, fontWeight: weight, fontSize: size, color, whiteSpace: "nowrap" });

// D-DIN 不在 paper-desk-kit 的字体表里,单独装(数据镜头的数字)
let dinLoaded: Promise<void> | null = null;
export const loadDin = () => {
  if (!dinLoaded) {
    const h = delayRender("blueprint-kit D-DIN");
    dinLoaded = new FontFace("D-DIN", `url(${staticFile("library/fonts/D-DIN/D-DIN-Bold.ttf")})`, { weight: "700" })
      .load()
      .then((f) => {
        document.fonts.add(f);
        continueRender(h);
      })
      .catch((e) => {
        console.error(e);
        continueRender(h);
      });
  }
  return dinLoaded;
};
loadDin();
