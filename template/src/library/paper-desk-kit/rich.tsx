import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { SHADOW, WindowCard } from "./fx";

// =====================================================================
// paper-desk-kit · 画面丰富度组件
// 照参考片:40.5 / 42 / 44–45s(窗口 3D 叠放 + 标签条 + App 图标贴纸)、3.6s(贴图蒙版描边字 + 前景虚化图标)、
// 199.5s(概念卡里的实物道具)。见 
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** macOS / Safari 原生窗口:白色内容区 + Safari 标题栏(三色点、侧栏、前进后退、地址栏、加号、标签页)+ 实测投影 */
export const MacWindow: React.FC<{
  width: number;
  height: number;
  titleBarHeight?: number;
  background?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({ width, height, titleBarHeight = 44, background = "#FFFFFF", style, children }) => (
  <WindowCard width={width} height={height} titleBarHeight={titleBarHeight} style={style} bodyStyle={{ background, boxShadow: "none" }}>
    {children}
  </WindowCard>
);

const CHIP: Record<string, string> = { blue: "#1E5BD8", green: "#1E7B34", orange: "#C9731E", red: "#C8322B", gray: "#3A3A3A" };

/**
 * 标签条(照 44–45s「浏览器查销量 / 填数据做图表」):毛玻璃半透明块(透出后面的界面)+ 左上实色方块 + 白色粗字 + 右下 L 形角括号。
 * 入场照参考片实测:15f 线性淡入 + 9f 上移 30px(css-ease),不缩放、不模糊、不回弹
 */
export const TagChip: React.FC<{
  at: number;
  text: string;
  x: number;
  y: number;
  color?: keyof typeof CHIP | string;
  fontSize?: number;
  exitAt?: number;
}> = ({ at, text, x, y, color = "blue", fontSize = 64, exitAt }) => {
  const frame = useCurrentFrame(); // hook 只调一次,放在任何提前 return 之前
  const f = frame - at;
  if (f < 0) return null;
  const c = CHIP[color] ?? color;
  const op = interpolate(f, [0, 15], [0, 1], clamp);
  const rise = interpolate(f, [0, 9], [30, 0], { ...clamp, easing: Easing.bezier(0.25, 0.1, 0.25, 1) });
  const out = exitAt == null ? 1 : interpolate(frame, [exitAt, exitAt + 6], [1, 0], clamp);
  const h = fontSize * 1.5;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: op * out, transform: `translateY(${rise}px)` }}>
      <div
        style={{
          position: "relative",
          height: h,
          padding: `0 ${fontSize * 0.55}px 0 ${fontSize * 0.5}px`,
          display: "flex",
          alignItems: "center",
          background: "rgba(92,92,92,0.42)",
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
        }}
      >
        <div style={{ position: "absolute", left: -fontSize * 0.18, top: -fontSize * 0.18, width: fontSize * 0.62, height: fontSize * 0.62, background: c }} />
        <span style={{ position: "relative", fontFamily: '"Noto Sans SC"', fontWeight: 900, fontSize, color: "#FFFFFF", whiteSpace: "nowrap", lineHeight: 1, letterSpacing: 1, textShadow: "0 2px 8px rgba(0,0,0,.35)", transform: "scaleX(.92)", transformOrigin: "0 50%", display: "inline-block" }}>
          {text}
        </span>
        {/* 右下 L 形角括号 */}
        <div style={{ position: "absolute", right: -fontSize * 0.2, bottom: -fontSize * 0.2, width: fontSize * 0.5, height: fontSize * 0.5, borderRight: `${fontSize * 0.08}px solid ${c}`, borderBottom: `${fontSize * 0.08}px solid ${c}` }} />
      </div>
    </div>
  );
};

/**
 * 实物道具:透明 PNG(public/library/props/ 或官方图标)+ 实测投影(drop-shadow 跟随轮廓)。
 * 参考片的道具统一去饱和成灰阶(gray 默认 true;人物照片不适用——在世人物不做静止黑白照);blur 用来做前景虚化。
 * 🔴 白色 / 单色、表面空白的道具不能直接上屏,两种办法:
 * - tint:用道具自己的轮廓当蒙版,正片叠底一层颜色,塑料 / 纸的明暗保留(白键帽各上一色);
 * - children + printSize:按道具原图像素坐标排版要印上去的内容(printSize = 原图宽高),整体正片叠底,纸纹透出来(登机牌、清单本)。
 */
export const Prop: React.FC<{
  src: string;
  width: number;
  x?: number;
  y?: number;
  rotate?: number;
  gray?: boolean;
  shadow?: "card" | "disc" | "capsule" | "none";
  blur?: number;
  opacity?: number;
  style?: React.CSSProperties;
  tint?: string;
  printSize?: [number, number];
  children?: React.ReactNode;
}> = ({ src, width, x, y, rotate = 0, gray = true, shadow = "disc", blur = 0, opacity = 1, style, tint, printSize, children }) => {
  // box-shadow 的 blur = 2σ;drop-shadow 的参数就是 σ,换算后贴近 SHADOW 实测值(drop-shadow 不支持 spread)
  const ds = { card: "drop-shadow(-28px 48px 15px rgba(0,0,0,.40))", disc: "drop-shadow(-16px 31px 18px rgba(0,0,0,.46))", capsule: "drop-shadow(-9px 28px 35px rgba(0,0,0,.56))", none: "" }[shadow];
  const filters = [gray ? "grayscale(1) contrast(1.05)" : "", ds, blur ? `blur(${blur}px)` : ""].filter(Boolean).join(" ");
  const place: React.CSSProperties = { position: x == null ? "relative" : "absolute", left: x, top: y, transform: rotate ? `rotate(${rotate}deg)` : undefined, opacity };
  if (!tint && !children) return <Img src={src} style={{ ...place, width, maxWidth: "none", filter: filters || undefined, ...style }} />;
  if (children && !printSize) throw new Error("Prop:印内容(children)要给 printSize = 道具原图宽高");
  const mask = `url(${src})`;
  return (
    <div style={{ ...place, width, ...style }}>
      <Img src={src} style={{ display: "block", width, maxWidth: "none", filter: filters || undefined }} />
      {tint ? <div style={{ position: "absolute", inset: 0, background: tint, mixBlendMode: "multiply", WebkitMaskImage: mask, WebkitMaskSize: "100% 100%", maskImage: mask, maskSize: "100% 100%" }} /> : null}
      {children && printSize ? (
        <div style={{ position: "absolute", left: 0, top: 0, width: printSize[0], height: printSize[1], transform: `scale(${width / printSize[0]})`, transformOrigin: "0 0", mixBlendMode: "multiply" }}>{children}</div>
      ) : null}
    </div>
  );
};

/**
 * 背后巨型描边字(照 3.6s「OPENAI」):细描边 + 字形内嵌一张图(蒙版),整体很暗。
 * 默认 Bebas Neue(瘦长无衬线,和原片同类);image 用官方物料(星云 / 品牌渐变图)
 */
export const GhostText: React.FC<{
  text: string;
  image: string;
  x: number;
  y: number;
  fontSize?: number;
  fontFamily?: string;
  letterSpacing?: number;
  brightness?: number;
  stroke?: string;
}> = ({ text, image, x, y, fontSize = 900, fontFamily = '"Bebas Neue"', letterSpacing = 30, brightness = 0.55, stroke = "rgba(255,255,255,0.14)" }) => {
  const common: React.CSSProperties = { position: "absolute", left: x, top: y, fontFamily, fontSize, lineHeight: 1, letterSpacing, whiteSpace: "nowrap" };
  return (
    <>
      <div
        style={{
          ...common,
          backgroundImage: `url(${image})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
          filter: `brightness(${brightness}) saturate(.9)`,
        }}
      >
        {text}
      </div>
      <div style={{ ...common, color: "transparent", WebkitTextStroke: `1.5px ${stroke}` }}>{text}</div>
    </>
  );
};

/**
 * 手机样机(iPhone 类,代码绘制,无品牌标识):钛金属边框渐变 + 黑色屏幕边 + 灵动岛 + 侧键 + 玻璃反光。
 * 内容区按 390×844 逻辑尺寸排版,自动缩放到 width
 */
export const PhoneMockup: React.FC<{ width: number; children?: React.ReactNode; style?: React.CSSProperties; screenBackground?: string }> = ({
  width,
  children,
  style,
  screenBackground = "#000",
}) => {
  const s = width / 430; // 430 = 390 屏幕 + 2×20 边
  const W = 430 * s;
  const H = 884 * s;
  const R = 68 * s;
  return (
    <div style={{ position: "relative", width: W, height: H, filter: "drop-shadow(-24px 40px 30px rgba(0,0,0,.38))", ...style }}>
      {/* 侧键 */}
      {[
        { left: -3.5 * s, top: 170 * s, h: 34 * s },
        { left: -3.5 * s, top: 236 * s, h: 62 * s },
        { left: -3.5 * s, top: 312 * s, h: 62 * s },
        { right: -3.5 * s, top: 262 * s, h: 98 * s },
      ].map((b, i) => (
        <div key={i} style={{ position: "absolute", left: b.left, right: b.right, top: b.top, width: 5 * s, height: b.h, borderRadius: 3 * s, background: "linear-gradient(90deg,#5E6066,#B9BBC1,#6A6C72)" }} />
      ))}
      {/* 钛金属外框 */}
      <div style={{ position: "absolute", inset: 0, borderRadius: R, background: "linear-gradient(135deg,#C9CBD0 0%,#7C7F86 18%,#E4E5E8 42%,#6F7278 64%,#B8BAC0 86%,#8A8D93 100%)", padding: 4.5 * s }}>
        <div style={{ width: "100%", height: "100%", borderRadius: R - 4.5 * s, background: "#050505", padding: 14 * s, boxSizing: "border-box" }}>
          <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: R - 18 * s, overflow: "hidden", background: screenBackground }}>
            <div style={{ position: "absolute", left: 0, top: 0, width: 390, height: 844, transform: `scale(${(W - 37 * s) / 390})`, transformOrigin: "0 0" }}>{children}</div>
            {/* 灵动岛 */}
            <div style={{ position: "absolute", left: "50%", top: 11 * s, width: 122 * s, height: 36 * s, marginLeft: -61 * s, borderRadius: 18 * s, background: "#000" }} />
            {/* 玻璃反光 */}
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(115deg, rgba(255,255,255,.10) 0%, rgba(255,255,255,.03) 32%, rgba(255,255,255,0) 33%, rgba(255,255,255,0) 100%)", pointerEvents: "none" }} />
          </div>
        </div>
      </div>
    </div>
  );
};

/** 道具贴纸式 App 图标(照 44s Excel 图标压在窗口角上):方块图标 + 投影,可半出窗口 */
export const AppSticker: React.FC<{ src: string; size: number; x: number; y: number; rotate?: number; blur?: number }> = ({ src, size, x, y, rotate = 0, blur = 0 }) => (
  <Img
    src={src}
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: size,
      height: size,
      maxWidth: "none",
      transform: `rotate(${rotate}deg)`,
      filter: `drop-shadow(${SHADOW.disc.split(" ").slice(0, 2).join(" ")} 18px rgba(0,0,0,.40))${blur ? ` blur(${blur}px)` : ""}`,
    }}
  />
);

/**
 * 真实电脑样机:public/library/props/laptop-mockup.webp(Codex 生成的银色笔记本,屏幕已抠绿)。
 * 原图 1293×918,屏幕区 x 157–1136、y 45–610(≈979×565);children 按 1600×923 逻辑尺寸排版,自动缩放进屏幕
 */
export const LaptopMockup: React.FC<{ width: number; children?: React.ReactNode; screenBackground?: string; style?: React.CSSProperties; shadow?: boolean }> = ({
  width,
  children,
  screenBackground = "#000",
  style,
  shadow = true,
}) => {
  const s = width / 1293;
  const sw = 979 * s;
  return (
    <div style={{ position: "relative", width, height: 918 * s, filter: shadow ? "drop-shadow(-24px 40px 30px rgba(0,0,0,.34))" : undefined, ...style }}>
      <div style={{ position: "absolute", left: 157 * s, top: 45 * s, width: sw, height: 565 * s, overflow: "hidden", background: screenBackground }}>
        <div style={{ width: 1600, height: 923, transform: `scale(${sw / 1600})`, transformOrigin: "0 0" }}>{children}</div>
        {/* 屏幕玻璃反光 */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(118deg, rgba(255,255,255,.10) 0%, rgba(255,255,255,.03) 34%, rgba(255,255,255,0) 35%)" }} />
      </div>
      <Img src={staticFile("library/props/laptop-mockup.webp")} style={{ position: "absolute", left: 0, top: 0, width, maxWidth: "none" }} />
    </div>
  );
};

/** 代码 token:[文本, 颜色键];颜色键见 CODE_COLOR(One Dark) */
export type CodeToken = [string, keyof typeof CODE_COLOR];
const CODE_COLOR = { kw: "#C678DD", fn: "#61AFEF", str: "#98C379", num: "#D19A66", com: "#7F848E", var: "#E06C75", p: "#ABB2BF", ok: "#98C379" };

/**
 * 深色终端 / 代码窗口(和 Safari 白窗口区分开,同一帧里别再堆一个同款窗口):One Dark 配色 + 行号 + 按字符打出(chars = 已打出的字符数)。
 * 用在「写代码」这类要有配套画面的节拍上
 */
export const CodeTerminal: React.FC<{
  width: number;
  height: number;
  title: string;
  lines: CodeToken[][];
  chars: number;
  status?: React.ReactNode;
  fontSize?: number;
  caret?: boolean;
  /** 只露出这么多行时,写到下面代码自动往上滚(最新几行始终可见,像真的编辑器) */
  visibleLines?: number;
}> = ({ width, height, title, lines, chars, status, fontSize = 20, caret = true, visibleLines }) => {
  let left = chars;
  const total = lines.reduce((a, l) => a + l.reduce((b, t) => b + [...t[0]].length, 0), 0);
  let caretLine = -1;
  // 当前写到第几行(含结果行),超过可见行数就整体上滚
  let acc = 0;
  let cur = 0;
  lines.forEach((l, i) => {
    const len = l.reduce((b, t) => b + [...t[0]].length, 0);
    if (chars > acc) cur = i;
    acc += len;
  });
  if (status && chars >= total) cur = lines.length;
  const lh = fontSize * 1.55;
  const scroll = visibleLines ? Math.max(0, cur - visibleLines + 1) * lh : 0;
  return (
    <div style={{ width, height, borderRadius: 14, overflow: "hidden", background: "#1B1C1F", border: "1px solid rgba(255,255,255,.07)", boxShadow: SHADOW.card, fontFamily: '"JetBrains Mono", "UI Sans SC", monospace' }}>
      <div style={{ height: 44, background: "linear-gradient(180deg,#303136,#26272B)", display: "flex", alignItems: "center", padding: "0 16px", position: "relative", borderBottom: "1px solid rgba(0,0,0,.4)" }}>
        {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
          <div key={c} style={{ width: 13, height: 13, borderRadius: 7, background: c, marginRight: 9 }} />
        ))}
        <div style={{ position: "absolute", left: 0, right: 0, textAlign: "center", fontSize: 17, color: "#9DA0A6", fontFamily: '"Inter", "UI Sans SC"', fontOpticalSizing: "none" }}>{title}</div>
      </div>
      <div style={{ height: height - 44, overflow: "hidden" }}>
      <div style={{ padding: "18px 24px", fontSize, lineHeight: 1.55, whiteSpace: "pre", transform: `translateY(${-scroll}px)` }}>
        {lines.map((l, i) => {
          const len = l.reduce((b, t) => b + [...t[0]].length, 0);
          const show = Math.max(0, Math.min(len, left));
          left -= len;
          if (show > 0 && show < len) caretLine = i;
          if (show === len && left <= 0 && caretLine < 0 && chars < total) caretLine = i;
          let rem = show;
          return (
            <div key={i} style={{ display: "flex", opacity: show > 0 || len === 0 ? 1 : 0 }}>
              <span style={{ width: 34, textAlign: "right", color: "#4B4F57", marginRight: 22, flexShrink: 0 }}>{i + 1}</span>
              <span>
                {l.map(([text, c], k) => {
                  const cs = [...text];
                  const n = Math.max(0, Math.min(cs.length, rem));
                  rem -= cs.length;
                  return n > 0 ? (
                    <span key={k} style={{ color: CODE_COLOR[c] }}>
                      {cs.slice(0, n).join("")}
                    </span>
                  ) : null;
                })}
                {caret && caretLine === i ? <span style={{ display: "inline-block", width: fontSize * 0.55, height: fontSize * 1.1, background: "#ABB2BF", verticalAlign: "-3px", marginLeft: 2 }} /> : null}
              </span>
            </div>
          );
        })}
        {status && chars >= total ? <div style={{ marginTop: 8, color: CODE_COLOR.ok }}>{status}</div> : null}
      </div>
      </div>
    </div>
  );
};

// ─── 撕页台历 ────────────────────────────────────────────────────────────
/** 道具 public/library/props/desk-calendar.webp(913×1083,Codex 生成):红色页头 y 75–273,正页 x 53–886 / y 310–1053 */
const CAL = { w: 913, h: 1083, page: { x: 53, y: 316, w: 833, h: 737 } };
/** 一页日历印的字:head 英文月份(红)、big 大数字、foot 单位(月 / 日)、year 小字 */
export type CalendarPage = { head: string; big: string; foot?: string; year?: string };

const CalendarFace: React.FC<{ p: CalendarPage; s: number }> = ({ p, s }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: CAL.page.w * s, height: CAL.page.h * s, display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 58 * s, boxSizing: "border-box", mixBlendMode: "multiply" }}>
    <div style={{ fontFamily: '"Adventor"', fontSize: 58 * s, letterSpacing: "0.34em", marginLeft: "0.34em", color: "#B5302A", lineHeight: 1 }}>{p.head}</div>
    <div style={{ display: "flex", alignItems: "baseline", marginTop: 6 * s }}>
      <span style={{ fontFamily: '"Tinos"', fontWeight: 700, fontSize: 420 * s, lineHeight: 1, color: "#1D1C1A", letterSpacing: -8 * s }}>{p.big}</span>
      {p.foot ? <span style={{ fontFamily: '"Noto Serif SC"', fontWeight: 900, fontSize: 96 * s, color: "#2B2926", marginLeft: 10 * s }}>{p.foot}</span> : null}
    </div>
    {p.year ? <div style={{ fontFamily: '"Adventor"', fontSize: 46 * s, letterSpacing: "0.2em", marginLeft: "0.2em", color: "#57534C", marginTop: 4 * s }}>{p.year}</div> : null}
  </div>
);

/** 撕一页的建议时长(帧);撕开那一下在进度的 CAL_TEAR_AT 处,撕纸声的峰对准 tTear + round(CAL_TEAR_AT × CAL_TEAR_FRAMES) */
export const CAL_TEAR_FRAMES = 20;
export const CAL_TEAR_AT = 0.42;
/** 页在哪一截弯:上 40% 贴着撕口弯得少,下 60% 被手拉着弯得多(纸不是硬卡片) */
const FOLD = 0.4;

/** 撕下的那页的一截:同一张道具图裁出正页区域 + 印字,纸纹、光影和台历本身一致;shade = 这一截的明暗(弯折处偏暗) */
const PageSlice: React.FC<{ src: string; width: number; s: number; p: CalendarPage; y0: number; h: number; shade: string }> = ({ src, width, s, p, y0, h, shade }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: CAL.page.w * s, height: h, overflow: "hidden" }}>
    <div style={{ position: "absolute", left: 0, top: -y0, width: CAL.page.w * s, height: CAL.page.h * s }}>
      <Img src={src} style={{ position: "absolute", left: -CAL.page.x * s, top: -CAL.page.y * s, width, maxWidth: "none" }} />
      <CalendarFace p={p} s={s} />
    </div>
    <div style={{ position: "absolute", inset: 0, background: shade }} />
  </div>
);

/**
 * 撕页台历:page 印在正页上;tear 从 0 走到 1(建议线性走 CAL_TEAR_FRAMES 帧)时撕掉这一页,露出下一页 next(换日期用,配纸张撕下的声音)。
 * 动作照真实撕日历:
 *   ① 掀:手捏住页底往上、朝镜头掀起,页底离镜头更近(透视里变宽),纸在下半截弯;掀起的纸在下一页上投影;
 *   ② 撕:到 CAL_TEAR_AT 从顶上撕口断开;
 *   ③ 甩:顺着拉的方向往左上方加速甩出画面(带运动模糊)。整个过程纸都在台历前面,不穿进台历。
 */
export const DeskCalendar: React.FC<{ src: string; width: number; page: CalendarPage; next?: CalendarPage; tear?: number; shadow?: boolean }> = ({
  src,
  width,
  page,
  next,
  tear = 0,
  shadow = true,
}) => {
  const s = width / CAL.w;
  const t = Math.min(1, Math.max(0, tear));
  const turning = next && t > 0 && t < 1;
  const shown = next && t > 0 ? next : page;
  const pageBox: React.CSSProperties = { position: "absolute", left: CAL.page.x * s, top: CAL.page.y * s, width: CAL.page.w * s, height: CAL.page.h * s };
  const H = CAL.page.h * s;
  // ① 掀(ease-out,先快后慢,像手一把拎起)② 撕开后 ③ 甩(ease-in,越甩越快)
  const lift = Math.min(1, t / CAL_TEAR_AT);
  const p = 1 - (1 - lift) * (1 - lift);
  const q = t <= CAL_TEAR_AT ? 0 : Math.pow((t - CAL_TEAR_AT) / (1 - CAL_TEAR_AT), 2.2);
  const a1 = 22 * p + 38 * q; // 上截绕撕口的角度(页底朝镜头为正)
  const a2 = 32 * p + 18 * q; // 下截在弯折线上再多弯的角度
  const twist = -4 * p - 26 * q; // 捏着右下角拉,纸有点斜;甩出去时转起来
  const fly = { x: -1.7 * width * q, y: -1.25 * width * q, z: 0.45 * width * q };
  // 投影:页刚掀起时最深,靠撕口那头深、往下变浅;页甩走后消失
  const cast = 0.32 * p * (1 - Math.min(1, q * 1.6));
  return (
    <div style={{ position: "relative", width, height: CAL.h * s }}>
      <Img src={src} style={{ width, maxWidth: "none", display: "block", filter: shadow ? "drop-shadow(-18px 30px 22px rgba(0,0,0,.34))" : undefined }} />
      <div style={pageBox}>
        <CalendarFace p={shown} s={s} />
        {turning ? <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, rgba(0,0,0,${cast}) 0%, rgba(0,0,0,${cast * 0.45}) 45%, rgba(0,0,0,0) 85%)` }} /> : null}
      </div>
      {turning ? (
        // 透视按正常机位(约 2600 px,和台历大小无关):太强的透视会让掀起的页底往下、往外张,看着像往下甩而不是往上掀
        <div style={{ ...pageBox, perspective: 2600, perspectiveOrigin: "50% 20%", filter: q > 0.05 ? `blur(${(4 * q).toFixed(2)}px)` : undefined, opacity: 1 - Math.max(0, (q - 0.82) / 0.18) }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              transformStyle: "preserve-3d",
              transformOrigin: "50% 0%",
              transform: `translate3d(${fly.x}px, ${fly.y}px, ${fly.z}px) rotateZ(${twist}deg) rotateX(${a1}deg)`,
            }}
          >
            <PageSlice src={src} width={width} s={s} p={page} y0={0} h={H * FOLD} shade={`linear-gradient(180deg, rgba(255,255,255,${0.05 * p}) 0%, rgba(0,0,0,${0.06 * p}) 100%)`} />
            <div style={{ position: "absolute", left: 0, top: H * FOLD, width: CAL.page.w * s, height: H * (1 - FOLD), transformStyle: "preserve-3d", transformOrigin: "50% 0%", transform: `rotateX(${a2}deg)` }}>
              <PageSlice src={src} width={width} s={s} p={page} y0={H * FOLD} h={H * (1 - FOLD)} shade={`linear-gradient(180deg, rgba(0,0,0,${0.16 * p}) 0%, rgba(255,255,255,${0.07 * p}) 60%, rgba(255,255,255,0) 100%)`} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

// =====================================================================
// 真实手机道具 + 实拍放松节点
// =====================================================================

/** 真实手机道具 smartphone-alt(803×1600):白屏 x 44–753 / y 38–1557,屏幕圆角约 96;刘海区域 x 251–549 / y 28–97 */
export const PHONE = { w: 803, h: 1600, sx: 44, sy: 38, sw: 710, sh: 1520, r: 96 };

/**
 * 真实手机样机(比代码画的 PhoneMockup 更像实物, 全片和封面用的这个):
 * 界面按 PHONE.sw × PHONE.sh(710×1520)排版盖在屏幕上,再用同一张图裁出刘海盖回去;自带往左下的投影
 */
export const PhoneShell: React.FC<{ width: number; children: React.ReactNode; screenBg?: string }> = ({ width, children, screenBg = "#FFFFFF" }) => {
  const s = width / PHONE.w;
  const src = staticFile("library/props/smartphone-alt.webp");
  return (
    <div style={{ position: "relative", width, height: PHONE.h * s }}>
      <Img src={src} style={{ width, maxWidth: "none", display: "block", filter: "drop-shadow(-26px 44px 32px rgba(0,0,0,.34))" }} />
      <div style={{ position: "absolute", left: PHONE.sx * s, top: PHONE.sy * s, width: PHONE.sw * s, height: PHONE.sh * s, borderRadius: PHONE.r * s, overflow: "hidden", background: screenBg }}>
        <div style={{ width: PHONE.sw, height: PHONE.sh, transform: `scale(${s})`, transformOrigin: "0 0" }}>{children}</div>
      </div>
      <Img
        src={src}
        style={{ position: "absolute", left: 0, top: 0, width, maxWidth: "none", clipPath: `inset(${28 * s}px ${(PHONE.w - 549) * s}px ${(PHONE.h - 97) * s}px ${251 * s}px round 0 0 ${28 * s}px ${28 * s}px)` }}
      />
    </div>
  );
};

/** 手机状态栏(PhoneShell 的 710 宽界面用):9:41 + 电池,没有运营商和品牌信息 */
export const StatusBar: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <div style={{ height: 100, display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "0 60px 14px", fontFamily: '"Inter"', fontWeight: 600, fontSize: 30, color: dark ? "#fff" : "#111" }}>
    <span>9:41</span>
    <span style={{ display: "flex", gap: 10, alignItems: "center" }}>
      <span style={{ width: 34, height: 18, border: `2px solid ${dark ? "#fff" : "#111"}`, borderRadius: 5, position: "relative" }}>
        <span style={{ position: "absolute", left: 2, top: 2, width: 22, height: 10, borderRadius: 2, background: dark ? "#fff" : "#111" }} />
      </span>
    </span>
  </div>
);

/**
 * 实拍视频放松节点:
 * 全屏,轻微调色压到片子的灰度气质 + 暗角 + 底部压暗(字幕可读)+ 慢推 push。
 * 不加「示意画面」角标、不放出处小字。进出用软转场:进 = 暗角切换、出 = 叠化(ShotTrack + layoutCuts)。
 * src = staticFile 路径;素材先转 1080p30 CFR H.264(-g 60)、无音轨;start = 从素材第几帧开始;still = 用一张图代替视频
 */
export const BRoll: React.FC<{ len: number; src: string; still?: boolean; start?: number; push?: [number, number] }> = ({ len, src, still, start = 0, push = [1.02, 1.08] }) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, len], push, clamp);
  const grade = "saturate(.78) contrast(1.06) brightness(.94)";
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${z})` }}>
        {still ? (
          <Img src={src} style={{ width: 1920, height: 1080, objectFit: "cover", maxWidth: "none", filter: grade }} />
        ) : (
          <OffthreadVideo src={src} trimBefore={start} muted style={{ width: 1920, height: 1080, objectFit: "cover", filter: grade }} />
        )}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 70% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,.42) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(0,0,0,.36) 0%, rgba(0,0,0,0) 30%)" }} />
    </AbsoluteFill>
  );
};
