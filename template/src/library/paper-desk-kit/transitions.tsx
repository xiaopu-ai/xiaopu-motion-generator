import React, { useId } from "react";
import { AbsoluteFill, Easing, Img, interpolate, Sequence, useCurrentFrame } from "remotion";

// =====================================================================
// paper-desk-kit · 实物转场
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * 实物掠过镜头转场(FlyPast):抠好的实物侧面图(飞机等,朝右)分三段——
 * ① 以完整外形从画左外飞进来(一眼认得出是什么);② 冲向镜头急速放大,band(图片像素竖向范围,如机身)盖满全屏,硬切藏在这里;
 * ③ 盖满后停一两帧给近景细节,再加速往右上方掠出,下一镜从下往上揭开。水平运动模糊跟速度走。
 * 用法:硬切放在盖满之后的第一帧——from = 切点 − (floor(frames × coverAt) + 1)
 */
export const FlyPast: React.FC<{
  src: string;
  imgW: number;
  imgH: number;
  band: [number, number];
  frames: number;
  /** 盖满时 band 的高度 = 1080 × overscan */
  overscan?: number;
  /** 进场时的大小(相对盖满时的比例),0.14 ≈ 整架飞机横跨大半个画面 */
  startScale?: number;
  /** 盖满发生在第几成(0–1) */
  coverAt?: number;
  /** 盖满时对准画面中心的机身位置(图片宽度的比例) */
  pivotX?: number;
  flip?: boolean;
  tilt?: number;
  blurK?: number;
  blurMax?: number;
  /** 掠出终点(机身中心的画面坐标)和终点放大倍数;往右上方掠出,下一镜从下往上揭开 */
  exitX?: number;
  exitY?: number;
  exitScale?: number;
}> = ({ src, imgW, imgH, band, frames, overscan = 1.32, startScale = 0.14, coverAt = 0.55, pivotX = 0.55, flip = false, tilt = -3, blurK = 0.06, blurMax = 55, exitX = 2500, exitY = -700, exitScale = 1.1 }) => {
  const f = useCurrentFrame();
  const id = `fp${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const sCover = (1080 * overscan) / (band[1] - band[0]);
  const s0 = sCover * startScale;
  const cx = imgW * pivotX;
  const cy = (band[0] + band[1]) / 2;
  // 关键帧:t 是 0–1;log(s) 线性插值,避免放大时"忽快忽慢"
  const T = [0, coverAt * 0.7, coverAt, 1];
  const S = [Math.log(s0), Math.log(s0 * 1.35), Math.log(sCover), Math.log(sCover * exitScale)];
  const PX = [-(imgW - cx) * s0, 780, 960, exitX];
  const PY = [455, 505, 540, exitY];
  const E = [Easing.linear, Easing.in(Easing.quad), Easing.in(Easing.sin)];
  const at = (t: number, V: number[]) => {
    const tt = Math.min(1, Math.max(0, t));
    for (let i = 0; i < T.length - 1; i++) {
      if (tt <= T[i + 1] || i === T.length - 2) {
        const p = interpolate(tt, [T[i], T[i + 1]], [0, 1], { ...clamp, easing: E[i] });
        return V[i] + (V[i + 1] - V[i]) * p;
      }
    }
    return V[V.length - 1];
  };
  const pose = (fr: number) => {
    const t = fr / frames;
    const s = Math.exp(at(t, S));
    return { s, px: at(t, PX), py: at(t, PY) };
  };
  if (f < 0 || f > frames) return null;
  const { s, px, py } = pose(f);
  const a = pose(f - 0.5);
  const b = pose(f + 0.5);
  // 画面中心附近的视在速度:平移 + 缩放带来的外扩(按 960px 半宽估)
  const speed = Math.abs(b.px - a.px) + 960 * Math.abs(Math.log(b.s) - Math.log(a.s));
  const sigma = Math.min(blurMax, speed * blurK);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation={`${sigma.toFixed(1)} ${(sigma * 0.12).toFixed(1)}`} />
        </filter>
      </svg>
      <div
        style={{
          position: "absolute",
          left: px - cx * s,
          top: py - cy * s,
          width: imgW * s,
          height: imgH * s,
          transform: `rotate(${tilt}deg)`,
          transformOrigin: `${cx * s}px ${cy * s}px`,
          filter: sigma > 0.6 ? `url(#${id}) drop-shadow(0 ${30 * (s / sCover)}px ${40 * (s / sCover)}px rgba(0,0,0,.25))` : "drop-shadow(0 18px 22px rgba(0,0,0,.22))",
        }}
      >
        <Img src={src} style={{ width: imgW * s, height: imgH * s, maxWidth: "none", display: "block", transform: flip ? "scaleX(-1)" : undefined }} />
      </div>
    </AbsoluteFill>
  );
};

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/**
 * 实物飞过转场:
 * 完整外形的实物(客机侧面,朝右)以正常大小从画左外飞到画右外,带一点爬升和放大;
 * 换镜的分界线跟着它走——分界 x = speed × t(t 从硬切那帧算起,可为负),飞机中心在分界前 offset × 机长。
 * 上一镜在分界右边(`wipeMask`),下一镜在左边露出来,像被飞机带进画面。lead = 硬切前多少帧开始画飞机
 */
export const FlyBy: React.FC<{
  src: string;
  imgW: number;
  imgH: number;
  lead: number;
  frames: number;
  speed: number;
  /** 机身在屏幕上的长度(px) */
  length: number;
  offset?: number;
  y0?: number;
  y1?: number;
  s0?: number;
  s1?: number;
  tilt?: number;
  blurK?: number;
}> = ({ src, imgW, imgH, lead, frames, speed, length, offset = 0.1, y0 = 640, y1 = 470, s0 = 0.94, s1 = 1.06, tilt = -5, blurK = 0.08 }) => {
  const f = useCurrentFrame();
  const id = `fb${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (f < 0 || f > frames) return null;
  const t = f - lead;
  const u = Math.min(1, Math.max(0, f / frames));
  const L = length * lerp(s0, s1, u);
  const H = (L * imgH) / imgW;
  const cx = speed * t + offset * L;
  const cy = lerp(y0, y1, Easing.inOut(Easing.sin)(u));
  const sigma = speed * blurK;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation={`${sigma.toFixed(1)} ${(sigma * 0.1).toFixed(1)}`} />
        </filter>
      </svg>
      <div style={{ position: "absolute", left: cx - L / 2, top: cy - H / 2, width: L, height: H, transform: `rotate(${tilt}deg)`, filter: `url(#${id}) drop-shadow(0 22px 26px rgba(0,0,0,.22))` }}>
        <Img src={src} style={{ width: L, height: H, maxWidth: "none", display: "block" }} />
      </div>
    </AbsoluteFill>
  );
};

/** FlyBy 配套:上一镜只留分界右边(b = 分界 x,feather = 羽化宽度) */
export const wipeMask = (b: number, feather = 160): React.CSSProperties => {
  const g = `linear-gradient(90deg, rgba(0,0,0,0) ${(b - feather / 2).toFixed(1)}px, #000 ${(b + feather / 2).toFixed(1)}px)`;
  return { WebkitMaskImage: g, maskImage: g };
};

// =====================================================================
// 软转场 + 镜头时间线
// 切进 / 切出实拍视频不要硬切 —— 进实拍 = 暗角切换,出实拍 = 叠化;图形镜头之间照旧踩拍硬切。
// 转场以原切点为中心:上一镜带 tail 压在下一镜上面退场,下一镜提前 dur/2 帧开始渲染(layoutCuts 负责挪切点)。
// =====================================================================

/** dissolve = 叠化(上一镜渐隐露出下一镜);vignette = 暗角切换(暗角收拢压暗、在最暗处换镜、再张开) */
export type SoftCut = { kind: "dissolve" | "vignette"; dur: number };

/** 包住上一镜:at = 镜内切点帧(镜长),tail 期间按转场类型退场;暗角切换只在最暗的中间三分之一里交叉,换镜藏在暗角里 */
export const SoftOut: React.FC<{ cut: SoftCut; at: number; children: React.ReactNode }> = ({ cut, at, children }) => {
  const f = useCurrentFrame();
  const t = (f - at) / cut.dur;
  const op =
    cut.kind === "dissolve"
      ? interpolate(t, [0, 1], [1, 0], { ...clamp, easing: Easing.inOut(Easing.quad) })
      : interpolate(t, [0.34, 0.66], [1, 0], { ...clamp, easing: Easing.inOut(Easing.quad) });
  return <AbsoluteFill style={{ opacity: op }}>{children}</AbsoluteFill>;
};

/** 暗角切换的压暗层(压在两镜上面、字幕下面):暗角从四周收拢到中心再张开,中心最多压到 55% 亮度,不是闪黑 */
export const VignetteWipe: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const k = Math.sin(Math.PI * Math.min(1, Math.max(0, f / dur)));
  const inner = 72 - 60 * k;
  return (
    <AbsoluteFill style={{ opacity: k }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 78% 74% at 50% 48%, rgba(0,0,0,0) ${inner}%, rgba(0,0,0,.96) 100%)` }} />
      <AbsoluteFill style={{ background: "rgba(0,0,0,.45)" }} />
    </AbsoluteFill>
  );
};

/** 时间线上的一镜:from / to = 整片帧号;tail = 切点后继续渲染的帧数(软转场退场用);out = 切到下一镜的软转场 */
export type TrackShot = { id: string; from: number; to: number; el: React.ReactNode; tail?: number; out?: SoftCut };

/**
 * 切点表 → 每镜起止:bounds = [镜头 id, 切点帧][](最后一条是片尾,id 随意);soft[id] = 转进这一镜用的软转场。
 * 软转场以原切点为中心:进软转场的镜头提前 dur/2 开始,上一镜带 tail = dur、out = 这个转场。
 * 镜内时间(len、踩词帧)按返回的 from / to 算。
 */
export const layoutCuts = (bounds: [string, number][], soft: Record<string, SoftCut> = {}) => {
  const b = bounds.map(([id, f]): [string, number] => [id, f - (soft[id] ? soft[id].dur / 2 : 0)]);
  return b.slice(0, -1).map(([id, from], i) => {
    const out = soft[b[i + 1][0]];
    return { id, from, to: b[i + 1][1], tail: out?.dur, out };
  });
};

/**
 * 镜头时间线:按 from / to 排镜。带 tail 的镜头切点后继续渲染,压在下一镜上面执行退场(SoftOut)。
 * 相邻两镜都带 tail 时(实拍进出都软转场)靠序号分高低,前一镜永远在上:zIndex 一样会让后一镜盖住前一镜的退场( 踩过)。
 * 暗角切换的压暗层 zIndex 100;字幕层放在它上面(zIndex ≥ 200)。
 */
export const ShotTrack: React.FC<{ shots: TrackShot[] }> = ({ shots }) => (
  <>
    {shots.map((s, i) => (
      <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.to - s.from + (s.tail ?? 0)} style={s.tail ? { zIndex: 10 + shots.length - i } : undefined}>
        {s.out ? (
          <SoftOut cut={s.out} at={s.to - s.from}>
            {s.el}
          </SoftOut>
        ) : (
          s.el
        )}
      </Sequence>
    ))}
    {shots
      .filter((s) => s.out?.kind === "vignette")
      .map((s) => (
        <Sequence key={`vig-${s.id}`} name={`vignette-${s.id}`} from={s.to} durationInFrames={s.out!.dur} style={{ zIndex: 100 }}>
          <VignetteWipe dur={s.out!.dur} />
        </Sequence>
      ))}
  </>
);
