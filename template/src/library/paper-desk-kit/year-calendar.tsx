import React from "react";
import { Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";

// =====================================================================
// 年份台历 YearCalendar:DeskCalendar 的同一个道具和撕页动作(掀起 → 撕口断开),两处不同:
// ① 正页印「英文小标 + 四位年份 + 一个词」(DeskCalendar 的页只排得下两位数的日子);
// ② 撕下来的页不甩出画面,而是丢到台历旁边的桌上,一页压一页叠起来;deadAt 时几页一起置灰、往下沉(「一直没做成」)。
// 台历道具的红色页头去色成墨色(强调色只用 accent)。帧号 = 所在序列的帧。
// 用法见 README:pages[i] 印在第 i 页;tears[i] 撕掉第 i 页,到点 = 开始掀的帧(+8 帧撕口断开,撕纸声的峰对这里)。
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** 道具 desk-calendar.webp(913×1083):页头 y 75–273,正页 x 53–886 / y 316–1053(同 DeskCalendar) */
export const YEAR_CAL = { w: 913, h: 1083, page: { x: 53, y: 316, w: 833, h: 737 } };
/** 掀起到撕口断开 */
export const YEAR_CAL_LIFT = 8;
/** 丢到桌上落定 */
export const YEAR_CAL_TOSS = 15;
const LIFT = YEAR_CAL_LIFT;
const TOSS = YEAR_CAL_TOSS;
const FOLD = 0.4;

export type YearPage = { head: string; year: string; word: string; accent?: boolean; /** 词什么时候印上(默认一直在) */ wordAt?: number };
export type PageTear = { at: number; to: { dx: number; dy: number; rot: number } };

const mix = (a: [number, number, number], b: [number, number, number], k: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`;

/** 正页上印的字(按正页像素 833×737 排版,再按 s 缩放);dead = 置灰程度(油墨褪成灰) */
const hexRgb = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const Face: React.FC<{ p: YearPage; s: number; dead: number; accent: string }> = ({ p, s, dead, accent }) => {
  const f = useCurrentFrame();
  const ink = mix([29, 28, 26], [150, 148, 144], dead);
  const word = p.accent ? mix(hexRgb(accent), [150, 148, 144], dead) : ink;
  const head = mix([87, 83, 76], [168, 166, 162], dead);
  const wp = p.wordAt == null ? 1 : interpolate(f, [p.wordAt, p.wordAt + 8], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: YEAR_CAL.page.w, height: YEAR_CAL.page.h, transform: `scale(${s})`, transformOrigin: "0 0", mixBlendMode: "multiply" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 62, textAlign: "center", fontFamily: '"Adventor"', fontSize: 36, letterSpacing: "0.22em", marginLeft: "0.22em", color: head, whiteSpace: "nowrap" }}>{p.head}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 118, textAlign: "center", fontFamily: '"Tinos"', fontWeight: 700, fontSize: 318, lineHeight: 1, letterSpacing: -8, color: ink, whiteSpace: "nowrap" }}>{p.year}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 470, height: 2, margin: "0 120px", background: head, opacity: 0.35 }} />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 500,
          textAlign: "center",
          fontFamily: '"Noto Serif SC"',
          fontWeight: 900,
          fontSize: 112,
          lineHeight: 1.1,
          color: word,
          whiteSpace: "nowrap",
          opacity: wp,
          transform: `scale(${1 + (1 - wp) * 0.25})`,
          transformOrigin: "50% 60%",
        }}
      >
        {p.word}
      </div>
    </div>
  );
};

/** 撕下的那页的一截:同一张道具图裁出正页区域 + 印字(纸纹和台历一致) */
const Slice: React.FC<{ width: number; s: number; p: YearPage; dead: number; y0: number; h: number; shade: string; accent: string; src: string }> = ({ width, s, p, dead, y0, h, shade, accent, src }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: YEAR_CAL.page.w * s, height: h, overflow: "hidden" }}>
    <div style={{ position: "absolute", left: 0, top: -y0, width: YEAR_CAL.page.w * s, height: YEAR_CAL.page.h * s }}>
      <Img src={src} style={{ position: "absolute", left: -YEAR_CAL.page.x * s, top: -YEAR_CAL.page.y * s, width, maxWidth: "none", filter: "grayscale(1) brightness(1.04)" }} />
      <Face p={p} s={s} dead={dead} accent={accent} />
    </div>
    <div style={{ position: "absolute", inset: 0, background: shade }} />
  </div>
);

/**
 * pages[i] 印在第 i 页;tears[i] 撕掉第 i 页(at = 开始掀的帧,to = 落在桌上的位置:相对正页原位的位移 + 转角)。
 * deadAt / deadPages:到 deadAt 这几页 3 帧内置灰、往下沉一点(落在桌上的页一起沉)。
 */
export const YearCalendar: React.FC<{ width: number; pages: YearPage[]; tears: PageTear[]; deadAt?: number; deadPages?: number[]; accent?: string }> = ({ width, pages, tears, deadAt, deadPages = [], accent = "#2D5BDB" }) => {
  const f = useCurrentFrame();
  const SRC = staticFile("library/props/desk-calendar.webp");
  const s = width / YEAR_CAL.w;
  const PW = YEAR_CAL.page.w * s;
  const H = YEAR_CAL.page.h * s;
  const deadK = deadAt == null ? 0 : interpolate(f, [deadAt, deadAt + 3], [0, 1], clamp);
  const dead = (i: number) => (deadPages.includes(i) ? deadK : 0);
  const sink = deadK * 8;
  // 当前露在台历上的页 = 第一张还没开始撕的页
  const tOf = (i: number) => (i < tears.length ? f - tears[i].at : -1);
  const top = pages.findIndex((_, i) => tOf(i) < 0);
  const shown = top < 0 ? pages.length - 1 : top;
  const pageBox: React.CSSProperties = { position: "absolute", left: YEAR_CAL.page.x * s, top: YEAR_CAL.page.y * s, width: PW, height: H };
  // 正在掀的那页在下一页上的投影
  const lifting = tears.findIndex((_, i) => tOf(i) >= 0 && tOf(i) < LIFT + 4);
  const castP = lifting < 0 ? 0 : Math.min(1, tOf(lifting) / LIFT);
  const castQ = lifting < 0 ? 0 : interpolate(tOf(lifting), [LIFT, LIFT + 4], [0, 1], clamp);
  const cast = 0.3 * castP * (1 - castQ);

  const torn = tears
    .map((tr, i) => ({ tr, i, t: tOf(i) }))
    .filter((x) => x.t >= 0)
    .map(({ tr, i, t }) => ({ i, landed: t >= LIFT + TOSS, el: (() => {
      const lift = Math.min(1, t / LIFT);
      const p = 1 - (1 - lift) * (1 - lift); // 掀:ease-out
      const q = interpolate(t, [LIFT, LIFT + TOSS], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }); // 丢:先快后慢落定
      const arc = Math.sin(Math.PI * q); // 半空中离镜头近一点
      const a1 = 22 * p * (1 - q);
      const a2 = 32 * p * (1 - q);
      const twist = -4 * p * (1 - q) + tr.to.rot * q;
      const dx = tr.to.dx * q;
      const dy = tr.to.dy * q + sink * (deadPages.includes(i) ? 1 : 0);
      const sc = 1 + 0.06 * arc - 0.04 * q;
      const sh = q < 1 ? `drop-shadow(${-10 - 26 * arc}px ${16 + 40 * arc}px ${12 + 18 * arc}px rgba(0,0,0,${0.22 + 0.06 * arc}))` : "drop-shadow(-10px 16px 12px rgba(0,0,0,.22))";
      return (
        <div key={i} style={{ ...pageBox, perspective: 2600, perspectiveOrigin: "50% 20%", zIndex: t >= LIFT + TOSS ? 0 : 2 + i, filter: q > 0 ? sh : undefined }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              transformStyle: "preserve-3d",
              transformOrigin: "50% 0%",
              transform: `translate(${dx}px, ${dy}px) rotateZ(${twist}deg) scale(${sc}) rotateX(${a1}deg)`,
            }}
          >
            {q >= 1 ? (
              // 落定后是一整张平铺的纸(不再分两截,免得折线处有一道缝)
              <Slice width={width} s={s} src={SRC} accent={accent} p={pages[i]} dead={dead(i)} y0={0} h={H} shade="rgba(0,0,0,0)" />
            ) : (
              <>
                <Slice width={width} s={s} src={SRC} accent={accent} p={pages[i]} dead={dead(i)} y0={0} h={H * FOLD} shade={`linear-gradient(180deg, rgba(255,255,255,${0.05 * p * (1 - q)}) 0%, rgba(0,0,0,${0.06 * p * (1 - q)}) 100%)`} />
                <div style={{ position: "absolute", left: 0, top: H * FOLD, width: PW, height: H * (1 - FOLD), transformStyle: "preserve-3d", transformOrigin: "50% 0%", transform: `rotateX(${a2}deg)` }}>
                  <Slice width={width} s={s} src={SRC} accent={accent} p={pages[i]} dead={dead(i)} y0={H * FOLD} h={H * (1 - FOLD)} shade={`linear-gradient(180deg, rgba(0,0,0,${0.16 * p * (1 - q)}) 0%, rgba(255,255,255,${0.07 * p * (1 - q)}) 60%, rgba(255,255,255,0) 100%)`} />
                </div>
              </>
            )}
          </div>
        </div>
      );
    })() }));

  return (
    <div style={{ position: "relative", width, height: YEAR_CAL.h * s }}>
      {/* 落在桌上的页压在台历底下(台历立在桌上,页是丢在桌面上的) */}
      {torn.filter((x) => x.landed).map((x) => x.el)}
      <div style={{ position: "relative", zIndex: 1, transform: `translateY(${sink * 0.5}px)` }}>
        <Img src={SRC} style={{ width, maxWidth: "none", display: "block", filter: "grayscale(1) brightness(1.04) contrast(1.04) drop-shadow(-18px 30px 22px rgba(0,0,0,.34))" }} />
        <div style={pageBox}>
          <Face p={pages[shown]} s={s} dead={dead(shown)} accent={accent} />
          {cast > 0 ? <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, rgba(0,0,0,${cast}) 0%, rgba(0,0,0,${cast * 0.45}) 45%, rgba(0,0,0,0) 85%)` }} /> : null}
        </div>
      </div>
      {torn.filter((x) => !x.landed).map((x) => x.el)}
    </div>
  );
};

/** 排期用:最后一页撕完落到桌上 + hold */
export const yearCalendarDuration = (tears: PageTear[], hold = 30) => Math.max(0, ...tears.map((t) => t.at)) + LIFT + TOSS + hold;
