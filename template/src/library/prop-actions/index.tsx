import React from "react";
import { Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { motionStyle, P } from "../paper-desk-kit";
import "../paper-desk-kit/typography";

// =====================================================================
// prop-actions · 道具库实物的几个动作(都在纸桌上用)
// - slamDrop:实物从镜头方向砸到桌上(先快后更快,落定那一下投影收紧变实)
// - PriceTag / PriceDrop:牛皮纸价签印上马克笔价位;一排旧价签置灰 → 掉下桌,新价签从镜头方向落定
//   (🔴 不用划线:划线否定禁用;置灰照 negate-gray)
// - ChainLock:钢链从画外被拉过来横压在目标上,黄铜挂锁砸下扣住链(锁梁穿过链环:一条腿在链后、一条在链前)
// - Dangle:实物挂在细绳上从画外放下来,停在半空轻轻摆(衰减),钥匙圈上的钥匙再晃一下
// 道具图都在 public/library/props/(price-tag / steel-chain / brass-padlock / key-bunch / coins / dollar-bills),
// 下面的几何常数(价签牌面中心、链节周期、锁梁腿位置、钥匙圈挂点)都是按那几张原图量的,换图要重量。
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const lib = (p: string) => staticFile(`library/props/${p}`);

// ─── 从镜头方向砸下 ─────────────────────────────────────────────────────

/**
 * 从镜头方向砸到桌上:t0 → land 先快后更快(ease-in),从 s0 倍、r0 度、往上偏 y0 落到原位;落定后 6 帧投影收紧。
 * 返回 opacity / transform / shadow(drop-shadow 字符串,写在外层 filter 上,别和 transform 放同一层)。
 */
export const slamDrop = (f: number, t0: number, land: number, o: { s0?: number; r0?: number; y0?: number } = {}) => {
  const { s0 = 1.32, r0 = -14, y0 = -40 } = o;
  const p = interpolate(f, [t0, land], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const settle = interpolate(f, [land, land + 6], [0, 1], clamp);
  const m = Math.max(p, settle);
  return {
    p,
    settle,
    opacity: interpolate(p, [0, 0.3], [0, 1], clamp),
    transform: `translateY(${(y0 * (1 - p)).toFixed(1)}px) scale(${(1 + (s0 - 1) * (1 - p)).toFixed(4)}) rotate(${(r0 * (1 - p)).toFixed(2)}deg)`,
    shadow: `drop-shadow(${(-34 + 16 * m).toFixed(1)}px ${(54 - 24 * m).toFixed(1)}px ${(36 - 18 * settle).toFixed(1)}px rgba(0,0,0,${(0.16 + 0.18 * p + 0.06 * settle).toFixed(3)}))`,
  };
};

// ─── 价签 ───────────────────────────────────────────────────────────────

/** price-tag.webp 原图 1141×901:长轴约 42.7°(孔和棉绳在左上),牌面印字中心约 (735, 522) */
export const PRICE_TAG = { src: "price-tag.webp", iw: 1141, ih: 901, angle: 42.7, cx: 735, cy: 522 };

/** 一张印了价位的牛皮纸价签(未旋转;摆正要外面再转 −PRICE_TAG.angle + 想要的角度)。gray 0–1 = 置灰程度 */
export const PriceTag: React.FC<{ price: string; w: number; color?: string; fontSize?: number; font?: string; gray?: number }> = ({ price, w, color = "#1E1E22", fontSize = 210, font = '"Permanent Marker"', gray = 0 }) => {
  const T = PRICE_TAG;
  const h = (w * T.ih) / T.iw;
  const k = w / T.iw;
  return (
    <div style={{ position: "relative", width: w, height: h, filter: gray > 0 ? `grayscale(${(0.9 * gray).toFixed(3)})` : undefined }}>
      <Img src={lib(T.src)} style={{ position: "absolute", inset: 0, width: w, height: h, maxWidth: "none" }} />
      {/* 印上去的内容:按原图像素排版,整体正片叠底(纸纹透出来) */}
      <div style={{ position: "absolute", left: 0, top: 0, width: T.iw, height: T.ih, transform: `scale(${k})`, transformOrigin: "0 0", mixBlendMode: "multiply" }}>
        <div style={{ position: "absolute", left: T.cx, top: T.cy, transform: `translate(-50%, -50%) rotate(${T.angle}deg)` }}>
          <div style={{ fontFamily: font, fontSize, lineHeight: 1, color, whiteSpace: "nowrap", letterSpacing: 2 }}>{price}</div>
        </div>
      </div>
    </div>
  );
};

/** 一张旧价签:x / y = 中心;rot = 摆正后的倾角;enter = 落到桌上(道具入场 26 帧);grayAt = 置灰(3 帧)→ +4 帧开始掉下桌(12 帧) */
export type OldTag = { price: string; x: number; y: number; rot?: number; enter: number; grayAt: number };
/** 新价签:land = 从镜头方向落定的帧 */
export type NewTag = { price: string; x: number; y: number; rot?: number; land: number; color?: string; w?: number };

export const PRICE_GRAY = 3;
export const PRICE_FALL_DELAY = 4;
export const PRICE_FALL = 12;
/** 排期用:最后一张旧价签掉出画 / 新价签落定 + hold */
export const priceDropDuration = (tags: OldTag[], next?: NewTag, hold = 30) => Math.max(...tags.map((t) => t.grayAt + PRICE_FALL_DELAY + PRICE_FALL), next ? next.land + 8 : 0) + hold;

/**
 * 价签数据镜头(DESIGN:不做静止大数字卡):一排旧价签 → 念到「降到」时逐张置灰、掉下桌(往画面下方、离镜头越来越远)→ 新价签落定。
 * 放在纸桌(DesktopStage paper)上;镜头推拉由调用方包。音效:落桌 pricetag、置灰 gray-out、新价签 paper / pricetag。
 * ⚠️ 合规:境外产品的价格 / 订阅档位和产品同框 = 购买链路的一环,讲境外 AI 产品时慎用。
 */
export const PriceDrop: React.FC<{ tags: OldTag[]; next?: NewTag; w?: number; color?: string; accent?: string }> = ({ tags, next, w = 440, color = "#1E1E22", accent = "#2D5BDB" }) => {
  const f = useCurrentFrame();
  const T = PRICE_TAG;
  const h = (w * T.ih) / T.iw;
  return (
    <>
      {tags.map((t) => {
        const g = interpolate(f, [t.grayAt, t.grayAt + PRICE_GRAY], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
        const f0 = t.grayAt + PRICE_FALL_DELAY;
        const fall = interpolate(f, [f0, f0 + PRICE_FALL], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
        if (fall >= 1) return null;
        const enter = motionStyle(f, P.prop(t.enter, { x: 0, y: 50, r0: 14, s0: 1.15, dur: 26 }));
        return (
          <div
            key={t.price + t.x}
            style={{
              position: "absolute",
              left: t.x - w / 2,
              top: t.y - h / 2 + fall * 860,
              opacity: (enter.opacity as number) * (1 - 0.4 * g),
              filter: `drop-shadow(${(-16 + 8 * fall).toFixed(1)}px ${(26 - 10 * fall).toFixed(1)}px ${(16 + 10 * fall).toFixed(1)}px rgba(0,0,0,${(0.36 - 0.2 * fall - 0.1 * g).toFixed(3)}))`,
            }}
          >
            <div style={{ transform: `${enter.transform ?? ""} rotate(${(-T.angle + (t.rot ?? 0) + 34 * fall).toFixed(2)}deg) scale(${((1 - 0.05 * g) * (1 - 0.16 * fall)).toFixed(4)})`, transformOrigin: "50% 50%" }}>
              <PriceTag price={t.price} w={w} color={color} gray={g} />
            </div>
          </div>
        );
      })}
      {next && f >= next.land - 10
        ? (() => {
            const nw = next.w ?? w * 1.14;
            const nh = (nw * T.ih) / T.iw;
            const d = slamDrop(f, next.land - 10, next.land, { s0: 1.3, r0: -14, y0: -40 });
            return (
              <div style={{ position: "absolute", left: next.x - nw / 2, top: next.y - nh / 2, opacity: d.opacity, filter: d.shadow }}>
                <div style={{ transform: `${d.transform} rotate(${(-T.angle + (next.rot ?? 3)).toFixed(2)}deg)`, transformOrigin: "50% 50%" }}>
                  <PriceTag price={next.price} w={nw} color={next.color ?? accent} />
                </div>
              </div>
            );
          })()
        : null}
    </>
  );
};

// ─── 钢链 + 挂锁 ────────────────────────────────────────────────────────

/** steel-chain.webp 1600×150:大环扁环交替,三张首尾各压一节拼成长链(偏移 1380 时接缝那一节对得上);第二张第三节扁环在原图 x≈790 */
export const CHAIN = { src: "steel-chain.webp", iw: 1600, ih: 150, step: 1380, hookX: 790 };
/** brass-padlock.webp 611×986:锁梁外缘 x 67–545,右腿 x 438–552(含余量);锁梁内侧 y 115–430,锁身 430–974 */
export const PADLOCK = { src: "brass-padlock.webp", iw: 611, ih: 986, innerTop: 115, innerBottom: 430, legClip: [438, 110, 552, 415] as [number, number, number, number] };

export const CHAIN_PULL = 9;
export const LOCK_FALL = 7;
/** 挂锁落定的进度 0–1(5 帧):给「框的光被压灭、桌子暗一档」这类联动用 */
export const lockLanded = (f: number, lockAt: number) => interpolate(f, [lockAt, lockAt + 5], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
export const chainLockDuration = (lockAt: number, hold = 30) => lockAt + 5 + hold;

/**
 * 钢链横压 + 挂锁扣住。x / y = 挂锁套住的那一节链环在画面上的位置(一般 = 被锁住的东西的中心);被锁的东西由调用方画在下面。
 * chainAt:链从右边被拉过来(CHAIN_PULL 帧停住);lockAt:挂锁从镜头方向砸下扣上(之前 LOCK_FALL 帧出发)。
 * 链默认 3 张拼接、缩到 0.55(屏幕上约 2400×83,两端出画)。音效:chain-drop 对链停住前 3 帧,padlock 对 lockAt。
 */
export const ChainLock: React.FC<{ x: number; y: number; chainAt: number; lockAt: number; scale?: number; links?: number; rot?: number; lockW?: number; pullFrom?: number }> = ({
  x,
  y,
  chainAt,
  lockAt,
  scale = 0.55,
  links = 3,
  rot = -2.2,
  lockW = 240,
  pullFrom = 2400,
}) => {
  const f = useCurrentFrame();
  const C = CHAIN;
  const L = PADLOCK;
  const chW = (C.step * (links - 1) + C.iw) * scale;
  const chH = C.ih * scale;
  const hookSrcX = C.step * Math.min(1, links - 1) + C.hookX;
  const x0 = x - hookSrcX * scale;
  const lk = lockW / L.iw;
  const lockH = L.ih * lk;
  // 锁梁内侧的竖直中点对到链的中线:链整段被锁梁圈住,锁身垂在下面
  const lockX = x - (L.iw / 2) * lk - x0;
  const lockY = y - ((L.innerTop + L.innerBottom) / 2) * lk - (y - chH / 2);
  const pull = interpolate(f, [chainAt, chainAt + CHAIN_PULL], [1, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  if (f < chainAt) return null;
  const p = interpolate(f, [lockAt - LOCK_FALL, lockAt], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const landed = lockLanded(f, lockAt);
  const hooked = f >= lockAt;
  const lockShadow = `drop-shadow(${(-30 + 14 * landed).toFixed(1)}px ${(48 - 22 * landed).toFixed(1)}px ${(30 - 16 * landed).toFixed(1)}px rgba(0,0,0,${(0.2 + 0.18 * landed).toFixed(3)}))`;
  const lockImg = <Img src={lib(L.src)} style={{ position: "absolute", left: 0, top: 0, width: lockW, height: lockH, maxWidth: "none" }} />;
  const [cl, ct, cr, cb] = L.legClip;
  return (
    <div style={{ position: "absolute", left: x0, top: y - chH / 2, width: chW, height: chH, transform: `rotate(${rot}deg)`, transformOrigin: `${x - x0}px ${chH / 2}px` }}>
      {/* 扣上之后:锁在链后面(左腿和锁梁被链挡住) */}
      {hooked ? <div style={{ position: "absolute", left: lockX, top: lockY, width: lockW, height: lockH, filter: lockShadow }}>{lockImg}</div> : null}
      {/* 链:投影落在下面的东西和桌上;前一张压在后一张上面 */}
      <div style={{ position: "absolute", inset: 0, transform: `translateX(${(pullFrom * pull).toFixed(1)}px)`, filter: "drop-shadow(-12px 18px 9px rgba(0,0,0,.36))" }}>
        {Array.from({ length: links }, (_, i) => links - 1 - i).map((i) => (
          <Img key={i} src={lib(C.src)} style={{ position: "absolute", left: i * C.step * scale, top: 0, width: C.iw * scale, height: chH, maxWidth: "none" }} />
        ))}
      </div>
      {/* 右腿压在链前面:锁梁穿过链环(只留右腿那一段) */}
      {hooked ? (
        <div style={{ position: "absolute", left: lockX, top: lockY, width: lockW, height: lockH, clipPath: `inset(${(ct * lk).toFixed(1)}px ${((L.iw - cr) * lk).toFixed(1)}px ${((L.ih - cb) * lk).toFixed(1)}px ${(cl * lk).toFixed(1)}px)` }}>{lockImg}</div>
      ) : null}
      {/* 砸下来的过程中:锁离镜头更近,整个在链前面 */}
      {!hooked && f >= lockAt - LOCK_FALL ? (
        <div style={{ position: "absolute", left: lockX, top: lockY, width: lockW, height: lockH, filter: lockShadow }}>
          <div style={{ position: "absolute", inset: 0, opacity: interpolate(p, [0, 0.25], [0, 1], clamp), transform: `translateY(${(-140 * (1 - p)).toFixed(1)}px) scale(${(1 + 0.6 * (1 - p)).toFixed(4)}) rotate(${(-12 * (1 - p)).toFixed(2)}deg)`, transformOrigin: "50% 30%" }}>{lockImg}</div>
        </div>
      ) : null}
    </div>
  );
};

// ─── 悬挂实物 ───────────────────────────────────────────────────────────

/** key-bunch.webp 868×1017:钥匙圈顶(挂点)在原图 (443, 14) */
export const KEY_BUNCH = { src: "key-bunch.webp", iw: 868, ih: 1017, ring: [443, 14] as [number, number] };

export const DANGLE_FALL = 18;
/** 停在半空的那一帧(晃响的音效挂这里前 1 帧) */
export const dangleStop = (at: number, fall = DANGLE_FALL) => at + fall;

/**
 * 挂在细绳上的实物:绳子挂点在 (x, anchorY)(默认画外上方),at 开始往下放,fall 帧先快后慢停住,挂点(ring)停在 y;
 * 停住后整串绕绳子挂点轻摆(swing 度,按 swingDecay 衰减),实物再绕自己的挂点晃一下(jingle)。默认道具 = 钥匙串。
 * 用法:「不敢把权限交给它」= 钥匙悬在输入框正上方没落下去。
 */
export const Dangle: React.FC<{
  x: number;
  y: number;
  at: number;
  w?: number;
  prop?: { src: string; iw: number; ih: number; ring: [number, number] };
  anchorY?: number;
  fall?: number;
  /** 往下放的行程(px) */
  drop?: number;
  swing?: number;
  swingDecay?: number;
  jingle?: number;
  cord?: string;
  propFilter?: string;
}> = ({ x, y, at, w = 330, prop = KEY_BUNCH, anchorY = -60, fall = DANGLE_FALL, drop = 640, swing = 1.1, swingDecay = 34, jingle = 4, cord = "linear-gradient(90deg, #3A3A3F, #1C1C20)", propFilter = "saturate(.8)" }) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  const k = w / prop.iw;
  const stop = at + fall;
  const kp = interpolate(f, [at, stop], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const ringY = y - (1 - kp) * drop;
  const tk = Math.max(0, f - stop);
  const sw = f < stop ? 0 : swing * Math.exp(-tk / swingDecay) * Math.sin(tk / 7);
  const jg = f < stop ? -3 * (1 - kp) : jingle * Math.exp(-tk / 22) * Math.sin(tk / 4.2 + 0.6);
  return (
    <div style={{ position: "absolute", left: x, top: anchorY, width: 0, height: 0, transform: `rotate(${sw.toFixed(3)}deg)`, transformOrigin: "0 0", filter: "drop-shadow(-22px 34px 16px rgba(0,0,0,.26))" }}>
      <div style={{ position: "absolute", left: -1.5, top: 0, width: 3, height: ringY - anchorY + 4, background: cord, borderRadius: 2 }} />
      <Img
        src={lib(prop.src)}
        style={{
          position: "absolute",
          left: -prop.ring[0] * k,
          top: ringY - anchorY - prop.ring[1] * k,
          width: w,
          height: prop.ih * k,
          maxWidth: "none",
          transform: `rotate(${jg.toFixed(3)}deg)`,
          transformOrigin: `${prop.ring[0] * k}px ${prop.ring[1] * k}px`,
          filter: propFilter,
        }}
      />
    </div>
  );
};

export { Crack } from "./crack"; // 裂开掉落
