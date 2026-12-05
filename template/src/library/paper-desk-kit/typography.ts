import type React from "react";
import { continueRender, delayRender, staticFile } from "remotion";

// =====================================================================
// paper-desk-kit · 字体
// 中文标题字多用"常规字体 + 大幅 scaleX":窄长粗黑 = 思源黑体压到 35–73%;粗宋 = 思源宋体 Heavy 压扁
// 字体文件在 public/library/fonts/(staticFile("library/fonts/…")),授权见各文件夹
// 注意:Inter / DM Sans 是带光学尺寸轴的可变字体,必须 font-optical-sizing:none(参数在这个前提下测的)
// =====================================================================

const F = (p: string) => `url(${staticFile(`library/fonts/${p}`)})`;

const FACES: [string, string, FontFaceDescriptors?][] = [
  ["Noto Sans SC", F("NotoSansSC/NotoSansSC-VF.ttf"), { weight: "100 900" }],
  ["Noto Serif SC", F("NotoSerifSC/NotoSerifSC-VF.ttf"), { weight: "200 900" }],
  /** 界面中文(Noto Sans SC 可变字重 400–900) */
  ["UI Sans SC", F("NotoSansSC/NotoSansSC-VF.ttf"), { weight: "100 900" }],
  /** 界面西文 / 标题卡数字(Inter 可变字重,斜体用 Inter Italic) */
  ["UI Sans", F("Inter/Inter-VF.ttf"), { weight: "100 900" }],
  ["UI Sans", F("Inter/Inter-Italic-VF.ttf"), { weight: "100 900", style: "italic" }],
  ["Bebas Neue", F("BebasNeue/BebasNeue-Regular.ttf")],
  ["Inter", F("Inter/Inter-VF.ttf"), { weight: "100 900" }],
  ["DM Sans", F("DMSans/DMSans-Italic-VF.ttf"), { weight: "100 1000", style: "italic" }],
  ["Tinos", F("Tinos/Tinos-Bold.ttf"), { weight: "700" }],
  ["PT Serif", F("PTSerif/PT_Serif-Web-Bold.ttf"), { weight: "700" }],
  ["Noto Serif", F("NotoSerif/NotoSerif-Italic-VF.ttf"), { weight: "100 900", style: "italic" }],
  ["Libre Baskerville", F("LibreBaskerville/LibreBaskerville-VF.ttf"), { weight: "400 700" }],
  ["Mr De Haviland", F("MrDeHaviland/MrDeHaviland-Regular.ttf")],
  ["Adventor", F("TeXGyreAdventor/texgyreadventor-regular.otf")],
  /** 马克笔手写(价签、手写弧线版数据);Apache 2.0 */
  ["Permanent Marker", F("PermanentMarker/PermanentMarker-Regular.ttf")],
  /** 等宽(终端 / 代码);OFL */
  ["JetBrains Mono", F("JetBrainsMono/JetBrainsMono-VF.ttf"), { weight: "100 800" }],
];

let loaded: Promise<void> | null = null;
/** 模块加载时就开始装字体,装完才放行渲染(每个渲染标签页一次) */
export const paperDeskFontsReady = () => {
  if (!loaded) {
    const handle = delayRender("paper-desk-kit 字体");
    loaded = Promise.all(
      FACES.map(([family, src, desc]) => {
        const face = new FontFace(family, src, desc);
        return face.load().then((f) => {
          document.fonts.add(f);
        });
      }),
    )
      .then(() => continueRender(handle))
      .catch((e) => {
        console.error("paper-desk-kit 字体加载失败", e);
        continueRender(handle);
        throw e;
      });
  }
  return loaded;
};
paperDeskFontsReady();

const clip = (gradient: string): React.CSSProperties => ({
  background: gradient,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
});

const squeeze = (sx: number): React.CSSProperties => ({ display: "inline-block", transform: `scaleX(${sx})`, whiteSpace: "nowrap", lineHeight: 1 });

/** 文字样式(px@1080;transformOrigin 由使用处决定:居中文字用 50% 50%,左对齐用 0 0) */
export const TYPE = {
  /** 字幕:他 06/07 的做法(思源黑体 Regular 70px 压到 71%);09 用的华文细黑是付费字体, 文末 */
  subtitle: { fontFamily: "Noto Sans SC", fontWeight: 400, fontSize: 70, letterSpacing: 2, color: "#FEFCFB", textShadow: "3px 4px 3.5px rgba(0,0,0,.70)", ...squeeze(0.71) },
  /** 概念卡标题:思源黑体 Medium 压到 63%,竖向渐变 #2E2E2E → #565464 */
  conceptTitle: { fontFamily: "Noto Sans SC", fontWeight: 500, fontSize: 156, letterSpacing: 0.5, ...squeeze(0.633), ...clip("linear-gradient(180deg,#2E2E2E,#565464)") },
  /** 纸底大字:思源黑体 Medium 压到 70%,上 40% 深灰、往下提亮 */
  paperWord: { fontFamily: "Noto Sans SC", fontWeight: 500, fontSize: 220, letterSpacing: -10, ...squeeze(0.7), ...clip("linear-gradient(180deg,#333 0%,#343434 30%,#747474 100%)") },
  /** 超窄巨字(关键级 / 剧本):思源黑体 Bold 压到 35–46% + 实测投影 */
  squeezeWord: { fontFamily: "Noto Sans SC", fontWeight: 700, fontSize: 660, letterSpacing: 35, color: "#3C3C3C", filter: "drop-shadow(-10px 16px 15px rgba(0,0,0,.48))", ...squeeze(0.35) },
  /** 粗宋标题(章节卡 / 对照卡 / 原文卡标题):思源宋体 900 压到 61–70% */
  serifTitle: { fontFamily: "Noto Serif SC", fontWeight: 900, ...squeeze(0.63) },
  /** 原文卡引用句 */
  serifQuote: { fontFamily: "Noto Serif SC", fontWeight: 900, fontSize: 83, color: "#F2F2F2", ...squeeze(0.76) },
  /** 双语卡中文译句(不压) */
  serifBody: { fontFamily: "Noto Serif SC", fontWeight: 900, fontSize: 67, letterSpacing: 2 },
  /** 报告橙色重点 */
  serifAccent: { fontFamily: "Noto Serif SC", fontWeight: 800, fontSize: 117, color: "#E09A6A", textShadow: "0 0 10px rgba(230,150,100,.45)" },
  /** 出处标签中文 */
  sourceTagCn: { fontFamily: "Noto Serif SC", fontWeight: 800, fontSize: 51, color: "#F3EFD8", ...squeeze(0.806) },
  /** 标题卡:UI Sans Bold 240px 压到 69%;白 / 蓝两种渐变 + 双层发光(用 titleCardWhite / titleCardBlue) */
  titleCard: { fontFamily: "UI Sans", fontWeight: 700, fontSize: 240, letterSpacing: 2, ...squeeze(0.69) },
  titleCardWhite: {
    ...clip("linear-gradient(180deg,#FCFDFE 0%,#F2F3F4 30%,#E5E7E9 52%,#D7D9DD 75%,#D3D5D9 100%)"),
    filter: "drop-shadow(0 0 8px rgba(255,255,255,.30)) drop-shadow(0 0 45px rgba(255,255,255,.45))",
  },
  titleCardBlue: {
    ...clip("linear-gradient(180deg,#CEEFFD 0%,#CAEEFC 25%,#B9E0FA 40%,#A5D0F6 55%,#87B4F4 70%,#6F9DF2 82%,#5F8DEF 100%)"),
    filter: "drop-shadow(0 0 12px rgba(77,140,255,.40)) drop-shadow(0 0 50px rgba(77,140,255,.60))",
  },
  /** 06 橙色大数字:Bebas Neue(IoU 0.955)+ 竖向渐变 + 外发光 */
  bigNum: { fontFamily: "Bebas Neue", fontSize: 716, lineHeight: 1, letterSpacing: "-0.033em", filter: "drop-shadow(0 0 18px rgba(253,146,62,.45))", ...clip("linear-gradient(180deg,#FCBA75 0%,#FD923E 50%,#FCBA75 100%)") },
  /** 数据卡标题 / 数字 */
  dataTitle: { fontFamily: "UI Sans SC", fontWeight: 700, fontSize: 115, letterSpacing: 5, color: "#FFFFFF" },
  dataNum: { fontFamily: "UI Sans", fontStyle: "italic", fontWeight: 700, fontSize: 68, color: "#F2F2F2" },
  dataNumDm: { fontFamily: "DM Sans", fontStyle: "italic", fontWeight: 700, fontSize: 71, fontOpticalSizing: "none", color: "#F2F2F2" },
  /** 对比表数字(他用 Helvetica Bold,付费 → Inter ExtraBold) */
  tableNum: { fontFamily: "Inter", fontWeight: 800, fontSize: 99, letterSpacing: -9.3, fontOpticalSizing: "none", color: "#2B2B2B", ...squeeze(1.075) },
  /** 英文 */
  enTitle: { fontFamily: "Tinos", fontWeight: 700, fontSize: 135, letterSpacing: -12, color: "#E6E6E6", ...squeeze(0.66) },
  enCapsule: { fontFamily: "PT Serif", fontWeight: 700, fontSize: 73, color: "#EDEDED" },
  enItalic: { fontFamily: "Noto Serif", fontStyle: "italic", fontWeight: 700, fontSize: 21, ...squeeze(0.855) },
  /** 红色手写英文(原款是商用签名体,未找到;目测最接近) */
  enScript: { fontFamily: "Mr De Haviland", fontSize: 64, color: "#D14A57", opacity: 0.85, display: "inline-block", transform: "rotate(-6deg)", whiteSpace: "nowrap" },
  /** 概念卡灰色小英文 */
  enLabel: { fontFamily: "Adventor", fontSize: 20, letterSpacing: "0.1em", color: "#8A8A8A", whiteSpace: "nowrap" },
  /** 小字(来源 / 头衔 / 胶囊;UI Sans SC);人名小字 ≥34px */
  sourceLine: { fontFamily: "UI Sans SC", fontSize: 34, color: "#8C8C8C", whiteSpace: "nowrap" },
  chatPill: { fontFamily: "UI Sans SC", fontSize: 52, color: "#FFFFFF", whiteSpace: "nowrap" },
  nameTitle: { fontFamily: "UI Sans SC", fontSize: 34, color: "#6E6A62", whiteSpace: "nowrap" },
} satisfies Record<string, React.CSSProperties>;
