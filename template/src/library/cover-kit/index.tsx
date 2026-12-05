import React, { useState } from "react";
import { AbsoluteFill, Img } from "remotion";
import { noiseUrl } from "../paper-desk-kit";

// =====================================================================
// cover-kit · 视频封面(3:4 / 4:3)+ 文章头图横幅(5:2 / 2.35:1)
// 框架出处:;拆解依据:
// 结构照参考片(报头 / 大标题 / 主视觉 / 页脚,四角固定系列元素),四角符号自己定
// 字体全部来自 paper-desk-kit(导入 paper-desk-kit 时会装字体)
// =====================================================================

export type CoverRatio = "3:4" | "4:3" | "5:2" | "2.35:1";
export const COVER_SIZE: Record<CoverRatio, { width: number; height: number }> = {
  "3:4": { width: 1080, height: 1440 },
  "4:3": { width: 1440, height: 1080 },
  /** X 文章头图 */
  "5:2": { width: 1500, height: 600 },
  /** 公众号封面 */
  "2.35:1": { width: 1410, height: 600 },
};
/** 四角安全边距(抖音主页宫格左下角会压播放量,左上角可能压「置顶」:这两处只放装饰性元素) */
export const COVER_MARGIN = 56;
/** 横幅只有 600 高,四角边距和字号都收一号 */
export const COVER_MARGIN_BANNER = 44;
const isBanner = (ratio: CoverRatio) => COVER_SIZE[ratio].width / COVER_SIZE[ratio].height > 2;

export type CoverTone = "warm" | "cool" | "dark";
const PAPER: Record<CoverTone, string> = { warm: "#E8E4DC", cool: "#E4E7EA", dark: "#1D1E21" };
/** 标题墨色:不用纯黑(实测参考片标题 #191818–#232323) */
export const INK = "#1C1B1A";
export const INK_LIGHT = "#F2ECE0";

/** 纸底 / 暗底:底色 + 左上柔光 + 细颗粒 + 暗角(不依赖 1920×1080 的布纹图,任意尺寸可用) */
/** window = 右上方来的窗光:两道斜向柔和窗框影压在纸上(主体投影方向一致:光从右上来,影子往左下) */
export const CoverPaper: React.FC<{ ratio: CoverRatio; tone?: CoverTone; base?: string; grain?: number; window?: boolean }> = ({ ratio, tone = "warm", base, grain = 1, window = true }) => {
  const { width, height } = COVER_SIZE[ratio];
  const dark = tone === "dark";
  const banner = isBanner(ratio);
  // std = 相对起伏(纸底 4.5%,暗底 6%),和 GridPaperBg 同一量级;全尺寸生成,颗粒 1px
  const amt = (dark ? 0.06 : 0.045) * grain;
  const [noise] = useState(() => noiseUrl(width, height, 7, amt, 0.9, amt * 1.3));
  // 横幅的窗框影要更细、更长、间距更紧,不然两道影子在扁画面里糊成一片
  const beam = banner ? { x0: 0.22, dx: 0.26, top: -0.3, w: 0.07, h: 1.8, blur: 30 } : { x0: 0.18, dx: 0.3, top: -0.2, w: 0.1, h: 1.5, blur: 38 };
  return (
    <AbsoluteFill style={{ background: base ?? PAPER[tone], overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background: dark
            ? "radial-gradient(ellipse 80% 60% at 30% 22%, rgba(255,255,255,.08), transparent 70%)"
            : "radial-gradient(ellipse 85% 65% at 28% 18%, rgba(255,255,255,.62), transparent 68%), radial-gradient(ellipse 60% 50% at 88% 92%, rgba(90,70,50,.10), transparent 70%)",
        }}
      />
      {window && !dark ? (
        <AbsoluteFill style={{ filter: `blur(${beam.blur}px)`, opacity: 0.9 }}>
          {[0, 1].map((i) => (
            <div key={i} style={{ position: "absolute", left: width * (beam.x0 + i * beam.dx), top: height * beam.top, width: width * beam.w, height: height * beam.h, background: "rgba(92,70,48,.10)", transform: "rotate(28deg)", transformOrigin: "50% 0" }} />
          ))}
        </AbsoluteFill>
      ) : null}
      <Img src={noise} style={{ position: "absolute", inset: 0, width, height, maxWidth: "none", mixBlendMode: dark ? "overlay" : "multiply" }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 70% at 50% 46%, transparent 58%, rgba(0,0,0,${dark ? 0.45 : banner ? 0.14 : 0.16}) 100%)` }} />
    </AbsoluteFill>
  );
};

/** 四角系列元素:左上栏目标签、右上日期线、左下英文副标、右下频道签名(都是装饰层级,不承载主信息) */
export const CoverCorners: React.FC<{
  ratio: CoverRatio;
  tone?: CoverTone;
  tag?: string;
  accent?: string;
  date?: string;
  en?: string;
  sign?: string;
  /** 英文副标最大宽度(横版主视觉压到左下时收窄成两行) */
  enWidth?: number;
}> = ({ ratio, tone = "warm", tag, accent = "#B8322A", date, en, sign = "小普", enWidth }) => {
  const dark = tone === "dark";
  const { width } = COVER_SIZE[ratio];
  // 横幅版(文章头图):边距 44,四角元素整体收一号
  const s = isBanner(ratio)
    ? { m: COVER_MARGIN_BANNER, rule: 46, tag: { top: -4, size: 22, pad: "8px 12px 9px", r: 5 }, date: { top: 2, gap: 12, size: 20, dash: [28, 2.5] }, en: { bottom: -10, k: 0.5, size: 17 }, sign: { bottom: -12, gap: 10, dot: 11, size: 30 } }
    : { m: COVER_MARGIN, rule: 62, tag: { top: -6, size: 30, pad: "10px 16px 12px", r: 6 }, date: { top: 0, gap: 14, size: 26, dash: [34, 3] }, en: { bottom: -4, k: 0.56, size: 23 }, sign: { bottom: -6, gap: 14, dot: 14, size: 40 } };
  const m = s.m;
  const fg = dark ? "rgba(242,236,224,.78)" : "rgba(40,36,32,.72)";
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: m, right: m, top: m + s.rule, height: 1.5, background: dark ? "rgba(242,236,224,.22)" : "rgba(40,36,32,.18)" }} />
      {tag ? (
        <div style={{ position: "absolute", left: m, top: m + s.tag.top, background: accent, color: "#FFF", fontFamily: '"UI Sans SC"', fontWeight: 700, fontSize: s.tag.size, lineHeight: 1, padding: s.tag.pad, borderRadius: s.tag.r, letterSpacing: 1 }}>{tag}</div>
      ) : null}
      {date ? (
        <div style={{ position: "absolute", right: m, top: m + s.date.top, display: "flex", alignItems: "center", gap: s.date.gap, fontFamily: '"DM Sans"', fontStyle: "italic", fontWeight: 600, fontSize: s.date.size, letterSpacing: 2, color: fg, fontOpticalSizing: "none" }}>
          <span style={{ width: s.date.dash[0], height: s.date.dash[1], background: fg }} />
          {date}
        </div>
      ) : null}
      {en ? (
        <div style={{ position: "absolute", left: m, bottom: m + s.en.bottom, width: Math.min(width * s.en.k, enWidth ?? 9999), fontFamily: '"Noto Serif"', fontStyle: "italic", fontWeight: 500, fontSize: s.en.size, lineHeight: 1.35, color: fg }}>{en}</div>
      ) : null}
      <div style={{ position: "absolute", right: m, bottom: m + s.sign.bottom, display: "flex", alignItems: "center", gap: s.sign.gap }}>
        <span style={{ width: s.sign.dot, height: s.sign.dot, background: accent, transform: "rotate(45deg)" }} />
        <span style={{ fontFamily: '"Noto Serif SC"', fontWeight: 900, fontSize: s.sign.size, color: dark ? INK_LIGHT : INK, letterSpacing: 2 }}>{sign}</span>
      </div>
    </AbsoluteFill>
  );
};

/** 标题行:粗宋 900(或粗黑),横向压到 squeeze;强调用下面几个 span */
export const CoverLine: React.FC<{ size: number; children: React.ReactNode; font?: "serif" | "sans"; color?: string; squeeze?: number; style?: React.CSSProperties }> = ({
  size,
  children,
  font = "serif",
  color = INK,
  squeeze = 0.92,
  style,
}) => (
  <div style={{ fontFamily: font === "serif" ? '"Noto Serif SC"' : '"Noto Sans SC"', fontWeight: 900, fontSize: size, lineHeight: 1.12, color, whiteSpace: "nowrap", transform: `scaleX(${squeeze})`, transformOrigin: "0 50%", ...style }}>
    {children}
  </div>
);

/** 强调色整词 */
export const Accent: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = "#B8322A" }) => <span style={{ color }}>{children}</span>;

/** 黑块反白(「分水岭?」式) */
export const Knock: React.FC<{ children: React.ReactNode; bg?: string; color?: string }> = ({ children, bg = INK, color = "#FFFFFF" }) => (
  <span style={{ background: bg, color, padding: "0 .12em .04em", margin: "0 .06em", display: "inline-block", lineHeight: 1.08 }}>{children}</span>
);

/** 毛笔下划线:两头收尖、边缘不齐的一笔(固定形状,每次一致) */
export const Brush: React.FC<{ children: React.ReactNode; color?: string; thick?: number }> = ({ children, color = "#B8322A", thick = 0.13 }) => (
  <span style={{ position: "relative", display: "inline-block" }}>
    <svg viewBox="0 0 400 40" preserveAspectRatio="none" style={{ position: "absolute", left: "-2%", bottom: "-0.06em", width: "104%", height: `${thick}em`, overflow: "visible" }}>
      <path d="M2 24 C 40 14, 90 12, 150 13 S 290 10, 398 6 L 396 18 C 330 22, 250 26, 170 29 S 60 34, 6 36 Z" fill={color} opacity={0.92} />
      <path d="M30 30 L 120 27 M 200 24 L 330 18" stroke={color} strokeWidth="3" opacity={0.5} />
    </svg>
    <span style={{ position: "relative" }}>{children}</span>
  </span>
);

/** 大字距英文小标(「DESIGN BECOMES」式排版装饰) */
export const Caps: React.FC<{ children: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties }> = ({ children, size = 22, color = "rgba(40,36,32,.66)", style }) => (
  <div style={{ fontFamily: '"Libre Baskerville"', fontWeight: 700, fontSize: size, letterSpacing: size * 0.32, color, whiteSpace: "nowrap", ...style }}>{children}</div>
);

/** 抠图 / 设备的落地投影(纸底上),两层:接触阴影 + 远投影 */
export const COVER_SHADOW = "drop-shadow(-18px 34px 26px rgba(40,28,16,.30)) drop-shadow(-4px 8px 6px rgba(40,28,16,.22))";
