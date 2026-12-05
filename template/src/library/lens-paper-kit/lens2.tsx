// lens-paper-kit · LensFx2:
// 在 LensFx(色散 / 贴边虚化 / 暗角 / 颗粒)上再加两层 —— 亮部晕开的光晕(bloom)、一角漏光(leak);几何拉扯(pull)默认关(会把靠边的字拉歪)。
// 露脸镜头不进镜头层。
import React, { useState } from "react";
import { AbsoluteFill } from "remotion";
import { LensFx } from "./look";

// ───── 第二章的镜头层 LensFx2
// 在 lens-paper-kit 的 LensFx(固定方向色散、贴边虚化、暗角、颗粒)外面再包两层:
//   ① 四周往外拉扯 + 折射:越靠边越强的径向位移(像透过老镜头的边缘,直线在边上被拉弯一点)
//   ② 光晕:亮部提出来糊开再叠回去(纸面高光、字、灯有一圈晕)
//   ③ 漏光:一角一团暖光(可选,leak 0–1,leakAt 位置)
const pullMap = () => {
  const w = 384;
  const h = 216;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const im = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = ((x + 0.5) / w) * 2 - 1;
      const v = ((y + 0.5) / h) * 2 - 1;
      const r = Math.sqrt(u * u * 0.82 + v * v);
      const t = Math.max(0, Math.min(1, (r - 0.62) / 0.7));
      const wgt = t * t * (3 - 2 * t);
      const k = (y * w + x) * 4;
      im.data[k] = Math.round(127.5 + 127.5 * u * wgt);
      im.data[k + 1] = Math.round(127.5 + 127.5 * v * wgt);
      im.data[k + 2] = 128;
      im.data[k + 3] = 255;
    }
  ctx.putImageData(im, 0, 0);
  return c.toDataURL("image/png");
};
export const LensFx2: React.FC<{ children: React.ReactNode; id: string; ca?: number; vig?: number; grain?: number; bloom?: number; pull?: number; leak?: number; leakAt?: [number, number]; leakColor?: string; spread?: number }> = ({ children, id, ca = 6, vig = 0.55, grain = 0.03, bloom = 0.45, pull = 0, leak = 0, leakAt = [0.08, 0.12], leakColor = "255,170,90", spread = 0 }) => {
  const [map] = useState(pullMap);
  const fid = `${id}-pull`;
  return (
    <LensFx ca={ca} vig={vig} grain={grain} edgeBlur={3.2} id={id} spread={spread}>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs>
          <filter id={fid} filterUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080" colorInterpolationFilters="sRGB">
            <feImage href={map} x="0" y="0" width="1920" height="1080" preserveAspectRatio="none" result="map" />
            {/* v10:几何拉扯会把靠边的字拉歪,默认关掉(pull = 0),只留光晕 + 漏光 */}
            {pull ? <feDisplacementMap in="SourceGraphic" in2="map" scale={-30 * pull} xChannelSelector="R" yChannelSelector="G" result="warp" /> : <feOffset in="SourceGraphic" dx="0" dy="0" result="warp" />}
            <feColorMatrix in="warp" type="matrix" values="1.6 3.1 .6 0 -4.35  1.6 3.1 .6 0 -4.35  1.6 3.1 .6 0 -4.35  0 0 0 1 0" result="hi" />
            <feGaussianBlur in="hi" stdDeviation="16" result="glow" />
            <feComposite in="warp" in2="glow" operator="arithmetic" k1="0" k2="1" k3={bloom} k4="0" />
          </filter>
        </defs>
      </svg>
      <AbsoluteFill style={{ filter: `url(#${fid})` }}>{children}</AbsoluteFill>
      {leak > 0 ? <AbsoluteFill style={{ background: `radial-gradient(ellipse 46% 52% at ${leakAt[0] * 100}% ${leakAt[1] * 100}%, rgba(${leakColor},${0.42 * leak}) 0%, rgba(${leakColor},${0.14 * leak}) 40%, rgba(${leakColor},0) 72%)`, mixBlendMode: "screen" }} /> : null}
    </LensFx>
  );
};

