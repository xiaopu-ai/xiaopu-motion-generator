import React, { useEffect, useId, useState } from "react";
import { continueRender, delayRender, Easing, interpolate, useCurrentFrame } from "remotion";
import { paperDeskFontsReady } from "../paper-desk-kit";

// =====================================================================
// halftone-word · 网点字(点阵字)
// 用 canvas 把字形按点距超采样成「整点阵」(每颗点要么有、要么没有,不是 CSS 网点被字形裁成半颗),SVG 一颗颗画。
// 两种皮肤:
//   ink  = 印刷网点:油墨色,正片叠底(深墨在浅底上)或正常混合(白墨在暗底上);左上点小、右下点大的网点调子 + 套印误差 + 可选油墨毛边
//   glow = 发光点阵:白芯 + 窄色余光(LED 屏 / 灯牌感;别用在实拍人像上,会和画面割裂)
// 动作:逐列显影(inAt)、逐列褪掉 / 随机散点消失(outAt + outMode);否定置灰用 src/library/negate-gray 包一层。
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outQuad = Easing.out(Easing.quad);

/** 确定性哈希 0..1 */
const hash = (a: number, b: number, s = 1) => {
  let h = (a * 374761393 + b * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return ((h >>> 0) % 10000) / 10000;
};

export type DotMap = { cols: number; rows: number; dots: { c: number; r: number; v: number }[] };
export type DotFont = { em: number; family: string; weight: number; squeeze: number; spacing: number; threshold: number };

/** 字形 → 整点阵:每颗点 12×12 超采样求覆盖率,超过 threshold 的点亮(v = 覆盖率,用来让边缘点小一圈) */
export const sampleDots = (text: string, o: DotFont): DotMap => {
  const SS = 12;
  const fontPx = o.em * SS;
  const font = `${o.weight} ${fontPx}px "${o.family}"`;
  const setup = (ctx: CanvasRenderingContext2D) => {
    ctx.font = font;
    (ctx as unknown as { letterSpacing: string }).letterSpacing = `${o.spacing * fontPx}px`;
  };
  const cnv = document.createElement("canvas");
  let ctx = cnv.getContext("2d")!;
  setup(ctx);
  const m = ctx.measureText(text);
  const W = Math.ceil((m.actualBoundingBoxLeft + m.actualBoundingBoxRight) * o.squeeze + SS * 2);
  const H = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + SS * 2);
  cnv.width = W;
  cnv.height = H;
  ctx = cnv.getContext("2d")!;
  setup(ctx);
  ctx.fillStyle = "#fff";
  ctx.setTransform(o.squeeze, 0, 0, 1, SS + m.actualBoundingBoxLeft * o.squeeze, SS + m.actualBoundingBoxAscent);
  ctx.fillText(text, 0, 0);
  const data = ctx.getImageData(0, 0, W, H).data;
  const cols = Math.ceil(W / SS);
  const rows = Math.ceil(H / SS);
  const dots: DotMap["dots"] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let sum = 0;
      let n = 0;
      for (let y = r * SS; y < Math.min(H, (r + 1) * SS); y++) {
        for (let x = c * SS; x < Math.min(W, (c + 1) * SS); x++) {
          sum += data[(y * W + x) * 4 + 3];
          n++;
        }
      }
      const v = sum / (n * 255);
      if (v > o.threshold) dots.push({ c, r, v });
    }
  }
  return { cols, rows, dots };
};

const CACHE = new Map<string, DotMap>();
/** 字体装好后算一次点阵(模块级缓存;没算完 delayRender 挡住渲染) */
export const useDotMap = (text: string, o: DotFont): DotMap | null => {
  const key = `${text}|${JSON.stringify(o)}`;
  const [map, setMap] = useState<DotMap | null>(() => CACHE.get(key) ?? null);
  const [handle] = useState(() => (CACHE.has(key) ? null : delayRender(`halftone-word ${text}`)));
  useEffect(() => {
    if (map) {
      if (handle !== null) continueRender(handle);
      return;
    }
    let live = true;
    paperDeskFontsReady()
      .then(() => document.fonts.load(`${o.weight} 100px "${o.family}"`, text))
      .then(() => {
        const mm = CACHE.get(key) ?? sampleDots(text, o);
        CACHE.set(key, mm);
        if (live) setMap(mm);
        if (handle !== null) continueRender(handle);
      })
      .catch((e) => {
        console.error(e);
        if (handle !== null) continueRender(handle);
      });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return map;
};

/** 整段时长:显影 + 停留 + 退场(+2 帧最后一颗点的熄灭) */
export const halftoneWordDuration = (o: { inDur?: number; hold?: number; outDur?: number } = {}) => (o.inDur ?? 10) + (o.hold ?? 60) + (o.outDur ?? 10) + 2;

export const HalftoneDotWord: React.FC<{
  text: string;
  /** 一个字身多少颗点(竖向分辨率),中文 22–30、拉丁 24–32 */
  em?: number;
  /** 点距(px);屏幕上的字号 ≈ em × pitch */
  pitch?: number;
  family?: string;
  weight?: number;
  squeeze?: number;
  spacing?: number;
  threshold?: number;
  skin?: "ink" | "glow";
  /** ink = 油墨色;glow = 灯芯色 */
  color?: string;
  /** glow 的余光 rgb */
  glowRgb?: string;
  /** ink 的混合:深墨在浅底上 multiply;白墨在暗底上 normal */
  blend?: "multiply" | "normal";
  /** ink:左上点小、右下点大的网点调子 */
  tone?: boolean;
  /** ink:套印误差(点距的比例,0 = 不抖) */
  misregister?: number;
  /** ink:油墨毛边位移(px,0 = 关) */
  rough?: number;
  /** glow:点半径(点距的比例) */
  dotScale?: number;
  inAt?: number;
  inDur?: number;
  outAt?: number;
  outDur?: number;
  /** scan = 逐列褪掉;scatter = 随机散点消失 */
  outMode?: "scan" | "scatter";
  style?: React.CSSProperties;
}> = ({
  text,
  em = 24,
  pitch = 7,
  family = "UI Sans SC",
  weight = 900,
  squeeze = 1,
  spacing = 0.03,
  threshold = 0.4,
  skin = "ink",
  color,
  glowRgb = "205,228,255",
  blend,
  tone = true,
  misregister = 0.12,
  rough = 2.5,
  dotScale = 0.4,
  inAt = 0,
  inDur = 10,
  outAt,
  outDur = 10,
  outMode = "scan",
  style,
}) => {
  const f = useCurrentFrame();
  const fid = `hw${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const map = useDotMap(text, { em, family, weight, squeeze, spacing, threshold });
  if (!map) return null;
  const { cols, rows, dots } = map;
  const W = cols * pitch;
  const H = rows * pitch;
  const ink = skin === "ink";
  const fill = color ?? (ink ? "#1D1916" : "#F7FBFF");
  const circles: React.ReactNode[] = [];
  for (const d of dots) {
    const j = hash(d.c, d.r, 7);
    const tOn = inAt + (d.c / Math.max(1, cols - 1)) * inDur * 0.75 + j * inDur * 0.25;
    let b = interpolate(f, [tOn, tOn + 2], [0, 1], clamp);
    if (outAt != null) {
      const tOff = outMode === "scan" ? outAt + (d.c / Math.max(1, cols - 1)) * outDur * 0.75 + j * outDur * 0.25 : outAt + hash(d.c, d.r, 13) * outDur;
      b *= interpolate(f, [tOff, tOff + 2], [1, 0], clamp);
    }
    if (b <= 0.01) continue;
    const edge = 0.72 + 0.28 * Math.min(1, ((d.v - threshold) / (1 - threshold)) * 1.6);
    if (ink) {
      const t = tone ? Math.min(1, (d.c / Math.max(1, cols - 1)) * 0.35 + (d.r / Math.max(1, rows - 1)) * 0.65) : 0.6;
      const rr = pitch * (0.27 + 0.17 * t) * (0.8 + 0.2 * edge);
      const jx = (hash(d.c, d.r, 3) - 0.5) * pitch * misregister;
      const jy = (hash(d.c, d.r, 5) - 0.5) * pitch * misregister;
      circles.push(<circle key={`${d.c}-${d.r}`} cx={(d.c + 0.5) * pitch + jx} cy={(d.r + 0.5) * pitch + jy} r={rr * Math.min(1, b * 1.4)} opacity={Math.min(1, b * 1.6) * 0.94} />);
    } else {
      circles.push(<circle key={`${d.c}-${d.r}`} cx={(d.c + 0.5) * pitch} cy={(d.r + 0.5) * pitch} r={pitch * dotScale} opacity={b * edge} />);
    }
  }
  if (ink) {
    const mix = blend ?? "multiply";
    return (
      <div style={{ position: "relative", width: W, height: H, mixBlendMode: mix, ...style }}>
        {rough > 0 ? (
          <svg width={0} height={0} style={{ position: "absolute" }}>
            <filter id={fid} x="-5%" y="-10%" width="110%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.055" numOctaves="2" seed="7" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale={rough} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </svg>
        ) : null}
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", filter: rough > 0 ? `url(#${fid})` : undefined }}>
          <g fill={fill}>{circles}</g>
        </svg>
      </div>
    );
  }
  return (
    <div style={{ position: "relative", width: W, height: H, ...style }}>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        style={{ position: "absolute", left: 0, top: 0, overflow: "visible", filter: `drop-shadow(0 0 ${pitch * 0.55}px rgba(${glowRgb},.95)) drop-shadow(0 0 ${pitch * 2.4}px rgba(${glowRgb},.5))` }}
      >
        <g fill={fill}>{circles}</g>
      </svg>
    </div>
  );
};

/** 显影进度(给配套的发丝线 / 小标对时间用):inAt 起 inDur 帧内 0→1 */
export const halftoneRevealProgress = (f: number, inAt: number, inDur = 10) => interpolate(f, [inAt, inAt + inDur], [0, 1], { ...clamp, easing: outQuad });
