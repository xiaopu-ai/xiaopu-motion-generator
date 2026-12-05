import React, { useState } from "react";
import { AbsoluteFill, Img } from "remotion";
import { noiseUrl, weaveUrl } from "./texture";

// =====================================================================
// paper-desk-kit · 底(照 第 1–5 节实测,Chrome 回测 ΔE 0.01–2.2)
//   PaperDeskBg  亚麻纸桌底(窗影版 / 纯暗角版)+ 灰白窗影底(tone="neutral")
//   DarkCardBg   原文卡 / 标题卡近黑底(纯平;默认叠 0.6% 静态噪点防抖音二压色带)
//   DataCardBg   暗棕数据卡底
//   StaticNoise  静态噪点层(三条参考片都没有逐帧跳动的颗粒)
// 全部静态:纹理 mount 时算一次;黑色 rgba 叠加 = 乘法,不依赖 blend mode(只有布纹 / 色温用 multiply,父层 isolation)
// =====================================================================

const layer: React.CSSProperties = { position: "absolute", inset: 0 };

// 窗影 · 亚麻底(周期 524px、暗带中心 295px、15° → CSS 165deg;暗带 = 亮带 × 0.80,光带静止)
const WINDOW_LINEN = `repeating-linear-gradient(165deg,
  rgba(0,0,0,.197) -229px, rgba(0,0,0,.184) -185px, rgba(0,0,0,.141) -142px, rgba(0,0,0,.137) -98px,
  rgba(0,0,0,.052) -54px, rgba(0,0,0,.016) -11px, rgba(0,0,0,.005) 33px, rgba(0,0,0,.001) 77px,
  rgba(0,0,0,.012) 120px, rgba(0,0,0,.081) 164px, rgba(0,0,0,.144) 208px, rgba(0,0,0,.189) 251px,
  rgba(0,0,0,.197) 295px)`;
// 窗光方向性衰减:左上暗、右下亮 ×1.28(亚麻窗影版必须加)
const WINDOW_FALLOFF = `linear-gradient(165deg, rgba(0,0,0,.215) 0%, rgba(0,0,0,.20) 13%, rgba(0,0,0,.18) 25%,
  rgba(0,0,0,.145) 42%, rgba(0,0,0,.135) 60%, rgba(0,0,0,.115) 77%, rgba(0,0,0,.06) 88%, rgba(0,0,0,0) 100%)`;
// 窗影 · 灰白 Excel 底(周期 512、暗带中心 309)
const WINDOW_NEUTRAL = `repeating-linear-gradient(165deg,
  rgba(0,0,0,.199) -203px, rgba(0,0,0,.191) -160px, rgba(0,0,0,.150) -118px, rgba(0,0,0,.089) -75px,
  rgba(0,0,0,.027) -32px, rgba(0,0,0,.003) 10px, rgba(0,0,0,0) 53px, rgba(0,0,0,.003) 96px,
  rgba(0,0,0,.022) 138px, rgba(0,0,0,.079) 181px, rgba(0,0,0,.155) 224px, rgba(0,0,0,.191) 266px,
  rgba(0,0,0,.199) 309px)`;
// 暗角 · 窗影版(角落只剩中心 23–35%)
const VIG_HEAVY = `radial-gradient(ellipse closest-side at 50% 50%,
  rgba(0,0,0,0) 0%, rgba(0,0,0,.012) 30%, rgba(0,0,0,.030) 45%, rgba(0,0,0,.066) 60%, rgba(0,0,0,.098) 70%,
  rgba(0,0,0,.142) 80%, rgba(0,0,0,.196) 90%, rgba(0,0,0,.255) 100%, rgba(0,0,0,.351) 110%,
  rgba(0,0,0,.503) 120%, rgba(0,0,0,.667) 130%, rgba(0,0,0,.769) 140%)`;
// 暗角 · 纯暗角版(中心下移到 y=702 + 29.5° 线性补光)
const VIG_SOFT = `radial-gradient(ellipse 960px 540px at 960px 702px, rgba(0,0,0,0) 0%, rgba(0,0,0,.012) 49%,
  rgba(0,0,0,.028) 65%, rgba(0,0,0,.051) 81%, rgba(0,0,0,.09) 97%, rgba(0,0,0,.134) 113%,
  rgba(0,0,0,.175) 129%, rgba(0,0,0,.22) 145%, rgba(0,0,0,.25) 153%),
  linear-gradient(29.5deg, rgba(0,0,0,.176) 0%, rgba(0,0,0,0) 100%)`;
// 暗角 · 桌面版(角落 ≥0.80,屏幕界面同框不发闷)
const VIG_DESK = `radial-gradient(ellipse closest-side at 50% 50%, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 55%,
  rgba(0,0,0,.025) 75%, rgba(0,0,0,.06) 95%, rgba(0,0,0,.11) 120%, rgba(0,0,0,.17) 140%)`;
// 暗角 · 灰白底(只压四角)
const VIG_CORNERS = `radial-gradient(ellipse closest-side at 50% 50%, rgba(0,0,0,0) 100%, rgba(0,0,0,.053) 110%,
  rgba(0,0,0,.186) 120%, rgba(0,0,0,.368) 130%, rgba(0,0,0,.506) 140%)`;

export type PaperDeskProps = {
  /** window = 窗影版(A 主舞台);plain = 纯暗角版(报告原文、表格段);
 * desk = 桌面版(讲解片桌面舞台的默认壁纸:窗影 ×0.75、窗光衰减 ×0.35、轻暗角,底色更白) */
  variant?: "window" | "plain" | "desk";
  /** neutral = 灰白窗影底(无布纹,只压四角) */
  tone?: "warm" | "neutral";
  weave?: boolean;
  /** 推镜倍率:纸和纸上的光一起放大,暗角和色温(镜头属性)不动 */
  scale?: number;
  /** 推镜中心(画面坐标比例) */
  origin?: string;
};

export const PaperDeskBg: React.FC<PaperDeskProps> = ({ variant = "window", tone = "warm", weave = true, scale = 1, origin = "50% 50%" }) => {
  const neutral = tone === "neutral";
  const withWeave = weave && !neutral;
  const [url] = useState(() => (withWeave ? weaveUrl(1920, 1080) : ""));
  const lit = variant === "window" || variant === "desk";
  const base = neutral ? "#E5E5E5" : variant === "desk" ? "#FFFCF9" : variant === "window" ? "#FFF9F7" : "#F0EBE9";
  const weaveStyle: React.CSSProperties = { ...layer, width: 1920, height: 1080, maxWidth: "none", mixBlendMode: "multiply" };
  return (
    <AbsoluteFill style={{ background: base, isolation: "isolate", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${scale})`, transformOrigin: origin, isolation: "isolate" }}>
        <div style={{ ...layer, background: base }} />
        {withWeave ? (
          <>
            {/* 布纹只在中心椭圆清晰,外圈是纸底自带的浅景深(σ≥4px) */}
            <Img src={url} style={{ ...weaveStyle, WebkitMaskImage: "radial-gradient(ellipse closest-side, #000 45%, transparent 70%)" }} />
            <Img src={url} style={{ ...weaveStyle, filter: "blur(4px)", WebkitMaskImage: "radial-gradient(ellipse closest-side, transparent 45%, #000 70%)" }} />
          </>
        ) : null}
        {neutral ? <div style={{ ...layer, background: WINDOW_NEUTRAL }} /> : null}
        {!neutral && lit ? (
          <>
            <div style={{ ...layer, background: WINDOW_LINEN, opacity: variant === "desk" ? 0.75 : 1 }} />
            <div style={{ ...layer, background: WINDOW_FALLOFF, opacity: variant === "desk" ? 0.35 : 1 }} />
          </>
        ) : null}
      </AbsoluteFill>
      <div style={{ ...layer, background: neutral ? VIG_CORNERS : variant === "desk" ? VIG_DESK : variant === "window" ? VIG_HEAVY : VIG_SOFT }} />
      {/* 色温:左暖右中性 */}
      {!neutral ? <div style={{ ...layer, background: "linear-gradient(90deg, rgb(255,255,241) 0%, #fff 100%)", mixBlendMode: "multiply" }} /> : null}
    </AbsoluteFill>
  );
};

/** 静态噪点层(multiply)。amount = 相对 std:暗底防色带 0.006;B 方格纸风格 0.105 */
/** o = 透明度(镜头层要淡出时用,比如 Window 接 LensFx 的颗粒;写在图上,不套外层,套外层会把 multiply 隔离掉) */
export const StaticNoise: React.FC<{ amount?: number; seed?: number; sigma?: number; o?: number }> = ({ amount = 0.006, seed = 11, sigma = 0.9, o = 1 }) => {
  const [url] = useState(() => noiseUrl(1920, 1080, seed, amount, sigma, amount * 1.3));
  return <Img src={url} style={{ ...layer, width: 1920, height: 1080, maxWidth: "none", mixBlendMode: "multiply", opacity: o < 1 ? o : undefined }} />;
};

/** 原文卡 / 标题卡底:纯平,无纹理、无暗角(实测 std=0);默认叠 0.6% 静态噪点只防色带 */
export const DarkCardBg: React.FC<{ color?: string; antiBanding?: boolean }> = ({ color = "#171717", antiBanding = true }) => (
  <AbsoluteFill style={{ background: color, isolation: "isolate" }}>{antiBanding ? <StaticNoise amount={0.006} /> : null}</AbsoluteFill>
);

/** 暗棕数据卡底:横向 20 段实测渐变 + 底部 27% 压暗 */
export const DataCardBg: React.FC<{ antiBanding?: boolean; haze?: string }> = ({ antiBanding = true, haze }) => (
  <AbsoluteFill
    style={{
      isolation: "isolate",
      background: `linear-gradient(180deg, rgba(0,0,0,0) 62%, rgba(0,0,0,.08) 78%, rgba(0,0,0,.16) 88%, rgba(0,0,0,.27) 100%),
        linear-gradient(90deg, #140B02 2.5%, #1A0D02 12.5%, #1B1003 22.5%, #1C1402 32.5%, #1D1603 42.5%, #221904 52.5%, #261704 62.5%, #271503 72.5%, #2C1604 82.5%, #2D1804 97.5%)`,
    }}
  >
    {haze ? <div style={{ ...layer, background: haze }} /> : null}
    {antiBanding ? <StaticNoise amount={0.006} /> : null}
  </AbsoluteFill>
);

/**
 * 借光层:给纯平屏幕壁纸叠中性窗影 + 轻压四角,让纯平底有层次又不发灰。
 * 🔴 只放在壁纸层(窗口、标签、字幕画在它上面),不压界面。strength 默认 0.7
 */
export const WindowLight: React.FC<{ strength?: number; corners?: number }> = ({ strength = 0.7, corners = 0.3 }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ ...layer, background: WINDOW_NEUTRAL, opacity: strength }} />
    <div style={{ ...layer, background: VIG_CORNERS, opacity: corners }} />
  </AbsoluteFill>
);
