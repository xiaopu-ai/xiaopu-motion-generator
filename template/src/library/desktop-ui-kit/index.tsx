import React, { createContext, useContext, useId, useState } from "react";
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame } from "remotion";
import { hNoiseUrl, paperDeskFontsReady, noiseUrl, PaperDeskBg, SHADOW, WindowLight } from "../paper-desk-kit";

paperDeskFontsReady();

// =====================================================================
// desktop-ui-kit · 讲解片的「桌面设备皮肤」组件
// 参数都是逐像素 / 逐帧实测:
//   (颜色、圆角、投影、三种底)(开合帧数和缓动,@30fps)(字体)。
// 🔴 参考片原片是 25fps,从拆解抄帧数要 ×1.2;这里的帧数都已是 30fps。
// 底和装饰可以和 paper-desk-kit 的纸桌窗影互通,搭配规则:
//   窗影只压壁纸 / 桌上实物,不压窗口和字;全片一个光源(右上),投影朝左下;界面柔投影,实物重投影。
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outCubic = Easing.out(Easing.cubic);
const outQuad = Easing.out(Easing.quad);
/** 缓动对照 */
export const EASE_DUI = {
  cssEase: Easing.bezier(0.25, 0.1, 0.25, 1),
  slide: (t: number) => 1 - Math.pow(1 - t, 2.5),
  material: Easing.bezier(0.4, 0, 0.2, 1),
  outCubic,
  /** 时间轴 / 长页惯性滚动 */
  momentum: Easing.bezier(0.2, 0.1, 0, 1),
  cursor: Easing.bezier(0.45, 0, 0.25, 1),
};

/** 实测色(P = 屏幕系,F = 平面系) */
export const DUI = {
  wallpaper: "#E9E9E9",
  menubar: "#CDCDCD",
  menuText: "#31374C",
  dock: "#D7D7D9",
  window: "#FBFBFB",
  titlebar: "#F0F2F0",
  titleText: "#817C71",
  /** 选中高亮(半透明叠在白底 / 壁纸上 ≈ #97C4F2) */
  select: "rgba(61,151,247,.47)",
  /** 变换框 / 手柄:青蓝,不是系统蓝 */
  frame: "#09BBFA",
  cursor: "#3893F7",
  blue: "#3B94F7",
  /** 平面系:引线、单选圆点、角括号 */
  leader: "#4D8CF4",
  radio: "#589DF3",
  tagFill: "#FCF4EB",
  tagInk: "#23222C",
  flatRim: "#202133",
  flatTitle: "#FCF9F2",
  gridShade: "#D3DAE4",
  traffic: ["#F8514C", "#F9BB01", "#2FBE52"],
  ink: "#1C1C1E",
} as const;

/** 界面字:西文 Inter(≈ SF),中文落到 UI Sans SC(≈ 苹方);Inter 必须关光学尺寸 */
const SANS = '"Inter", "UI Sans SC", "Noto Sans SC", sans-serif';
const UI: React.CSSProperties = { fontFamily: SANS, fontOpticalSizing: "none" };
const SERIF = '"Noto Serif SC", serif';

// ─── 底 ─────────────────────────────────────────────────────────────────

/**
 * 三种底(一个段落用一种):
 * - paper:纸桌窗影·桌面版(推荐默认,讲解段 / 要摆实物道具)
 * - flat:参考片原样纯平 #E9E9E9 + 横向细纹 + 灰尘(「这是一台电脑」、整段 App 演示)
 * - flat-light:纯平 + 中性窗影 ×0.7 + 轻压四角(纯平但要层次)
 * - grid:平面系蓝灰网格底(品牌 / 数据 / 报告页;不叠窗影)
 */
export type Surface = "paper" | "flat" | "flat-light" | "grid";
const SurfaceCtx = createContext<Surface>("flat");
/** 当前底:窗口 / 抠图按它挑投影,菜单栏 / Dock 按它挑实色还是毛玻璃 */
export const useSurface = () => useContext(SurfaceCtx);
const glassy = (s: Surface) => s === "paper" || s === "flat-light";

/** 纯平壁纸:底色按 multiply 均值补偿(238 × 细纹 = #E9E9E9)+ 横向细纹(静态)+ 灰尘(≤150,只在壁纸层) */
export const FlatWallpaper: React.FC<{ dust?: number | false; seed?: number }> = ({ dust = 150, seed = 9 }) => {
  const [url] = useState(() => hNoiseUrl(1920, 1080));
  const [specks] = useState(() => {
    let s = seed;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: dust || 0 }, () => ({ x: r() * 1920, y: r() * 1080, r: 0.9 + r() * 0.9, o: 0.16 + r() * 0.17 }));
  });
  return (
    <AbsoluteFill style={{ background: "rgb(238,238,238)", isolation: "isolate" }}>
      <Img src={url} style={{ position: "absolute", inset: 0, width: 1920, height: 1080, maxWidth: "none", mixBlendMode: "multiply" }} />
      {dust ? (
        <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
          {specks.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="rgb(105,105,105)" fillOpacity={p.o} />
          ))}
        </svg>
      ) : null}
    </AbsoluteFill>
  );
};

/** 平面系网格底:蓝灰阴影色 + 6 个白色光斑(高光中性、阴影偏蓝)+ 透视网格 + 1.25% 静态颗粒;无暗角,不叠窗影 */
const GRID_LIGHT: [number, number, number, number, number, number][] = [
  [-29, -12, 273, 640, 49, 1.0],
  [1834, 1244, 2500, 307, -34, 0.89],
  [1070, 599, 571, 232, -121, 0.2],
  [1439, -47, 862, 117, -11, 0.5],
  [743, 899, 131, 516, -30, 0.2],
  [11, 1037, 1531, 115, 15, 0.48],
];
const gauss = (a: number) =>
  `radial-gradient(closest-side, ${Array.from({ length: 13 }, (_, i) => {
    const r = i * 0.25;
    return `rgba(251,251,250,${(a * Math.exp((-r * r) / 2)).toFixed(4)}) ${((r / 3) * 100).toFixed(1)}%`;
  }).join(", ")})`;
export const GridFloorBg: React.FC<{ grain?: boolean }> = ({ grain = true }) => {
  const [url] = useState(() => (grain ? noiseUrl(1920, 1080, 21, 0.0125, 0.5, 0.04) : ""));
  return (
    <AbsoluteFill style={{ background: DUI.gridShade, overflow: "hidden", isolation: "isolate" }}>
      {GRID_LIGHT.map(([cx, cy, sx, sy, rot, a], i) => (
        <div key={i} style={{ position: "absolute", left: cx - 3 * sx, top: cy - 3 * sy, width: 6 * sx, height: 6 * sy, transform: `rotate(${rot}deg)`, background: gauss(a) }} />
      ))}
      <div style={{ position: "absolute", inset: -900, perspective: 1200 }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            transform: "rotateX(55deg) rotateZ(22deg)",
            background:
              "repeating-linear-gradient(0deg, rgba(40,60,90,.09) 0 2px, transparent 2px 340px), repeating-linear-gradient(90deg, rgba(40,60,90,.09) 0 2px, transparent 2px 340px)",
          }}
        />
      </div>
      {grain ? <Img src={url} style={{ position: "absolute", inset: 0, width: 1920, height: 1080, maxWidth: "none", mixBlendMode: "multiply", filter: "brightness(1.0375)" }} /> : null}
    </AbsoluteFill>
  );
};

const SurfaceBg: React.FC<{ surface: Surface; dust?: number | false }> = ({ surface, dust }) => {
  if (surface === "paper") return <PaperDeskBg variant="desk" />;
  if (surface === "grid") return <GridFloorBg />;
  return (
    <>
      <FlatWallpaper dust={dust} />
      {surface === "flat-light" ? <WindowLight /> : null}
    </>
  );
};

// ─── 桌面 ───────────────────────────────────────────────────────────────

const Icon = {
  battery: (
    <svg width="30" height="16" viewBox="0 0 30 16">
      <rect x="1" y="1" width="25" height="14" rx="4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <rect x="4" y="4" width="17" height="8" rx="2" fill="currentColor" />
      <rect x="27.5" y="5.5" width="2" height="5" rx="1" fill="currentColor" />
    </svg>
  ),
  wifi: (
    <svg width="22" height="16" viewBox="0 0 22 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M2 6a13 13 0 0 1 18 0" />
      <path d="M5.5 9.5a8 8 0 0 1 11 0" />
      <path d="M9 13a3 3 0 0 1 4 0" />
    </svg>
  ),
  search: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="7.5" cy="7.5" r="5.5" />
      <path d="M12 12l4.5 4.5" />
    </svg>
  ),
};

/** 菜单栏(高 47):左边写我们的频道名当「当前 App」,右边状态图标 + 日期 + 时间(日期可跟故事年代)。纯平底实色 #CDCDCD,纸桌 / 借光底毛玻璃 */
export const MenuBar: React.FC<{ appName?: string; menus?: string[]; date?: string; time?: string; logo?: React.ReactNode; glass?: boolean }> = ({
  appName = "小普",
  menus = ["File", "Edit", "View", "Go", "Window", "Help"],
  date = "Wed Oct 1",
  time = "9:41 AM",
  logo,
  glass,
}) => {
  const g = glass ?? glassy(useSurface());
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        height: 47,
        background: g ? "rgba(246,244,240,.62)" : DUI.menubar,
        backdropFilter: g ? "blur(24px) saturate(1.2)" : undefined,
        borderBottom: g ? "1px solid rgba(0,0,0,.06)" : undefined,
        display: "flex",
        alignItems: "center",
        padding: "0 34px",
        gap: 30,
        ...UI,
        fontSize: 20.5,
        fontWeight: 500,
        color: DUI.menuText,
      }}
    >
      {logo ?? <span style={{ width: 18, height: 18, borderRadius: 5, background: DUI.menuText, display: "inline-block" }} />}
      <span style={{ fontWeight: 600 }}>{appName}</span>
      {menus.map((m) => (
        <span key={m}>{m}</span>
      ))}
      <span style={{ flex: 1 }} />
      <span style={{ display: "flex", alignItems: "center", gap: 26, fontWeight: 400 }}>
        {Icon.battery}
        {Icon.wifi}
        {Icon.search}
        <span>{date}</span>
        <span>{time}</span>
      </span>
    </div>
  );
};

export type DockApp = { key: string; glyph: React.ReactNode; tint?: string };
const glyph = (d: string, color = "#4A4D57") => (
  <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
/** 默认 Dock:扁平浅色方块 + 单线图标(不仿任何品牌的 App 图标,不用光泽渐变) */
export const DEFAULT_DOCK: DockApp[] = [
  { key: "folder", glyph: glyph("M3 7h6l2 2h10v10H3z") },
  { key: "browser", glyph: glyph("M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18") },
  { key: "chat", glyph: glyph("M4 5h16v11H9l-5 4z") },
  { key: "mail", glyph: glyph("M3 6h18v12H3zM3 6l9 7 9-7") },
  { key: "calendar", glyph: glyph("M4 6h16v14H4zM4 10h16M8 3v5M16 3v5") },
  { key: "notes", glyph: glyph("M6 3h12v18H6zM9 8h6M9 12h6M9 16h4") },
  { key: "photos", glyph: glyph("M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4") },
  { key: "settings", glyph: glyph("M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2") },
];
/** Dock 几何(实测 x 432–1488、y 888–1020,圆角 32.6) */
export const DOCK = { y: 888, h: 132, icon: 100, gap: 18, pad: 22, radius: 32 };
/** 第 i 个 Dock 图标的中心 */
export const dockSlot = (i: number, n = DEFAULT_DOCK.length + 1) => {
  const w = n * DOCK.icon + (n - 1) * DOCK.gap + DOCK.pad * 2 + 30;
  const x0 = (1920 - w) / 2 + DOCK.pad;
  return { x: x0 + i * (DOCK.icon + DOCK.gap) + DOCK.icon / 2 + (i >= n - 1 ? 30 : 0), y: DOCK.y + DOCK.h / 2 };
};

/** Dock:纯平底实色 #D7D7D9(实测不透明),纸桌 / 借光底毛玻璃;投影只往下 */
export const Dock: React.FC<{ apps?: DockApp[]; active?: string[]; glass?: boolean; style?: React.CSSProperties }> = ({ apps = DEFAULT_DOCK, active = [], glass, style }) => {
  const g = glass ?? glassy(useSurface());
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: DOCK.y,
        transform: "translateX(-50%)",
        height: DOCK.h,
        padding: `0 ${DOCK.pad}px`,
        display: "flex",
        alignItems: "center",
        gap: DOCK.gap,
        background: g ? "rgba(248,246,242,.50)" : DUI.dock,
        backdropFilter: g ? "blur(28px) saturate(1.3)" : undefined,
        borderRadius: DOCK.radius,
        boxShadow: `${g ? "inset 0 1px 0 rgba(255,255,255,.75), " : ""}${SHADOW.dock}`,
        ...style,
      }}
    >
      {apps.map((a) => (
        <div key={a.key} style={{ position: "relative", width: DOCK.icon, height: DOCK.icon, borderRadius: 24, background: a.tint ?? "#F7F7F6", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "inset 0 0 0 1px rgba(0,0,0,.06)" }}>
          {a.glyph}
          {active.includes(a.key) ? <span style={{ position: "absolute", bottom: -12, width: 7, height: 7, borderRadius: 4, background: "#5E6068" }} /> : null}
        </div>
      ))}
      <span style={{ width: 2, height: 88, background: "rgba(0,0,0,.14)", margin: "0 6px" }} />
      <div style={{ width: DOCK.icon, height: DOCK.icon, borderRadius: 24, background: "rgba(255,255,255,.45)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        {glyph("M5 7h14l-1.5 13h-11zM9 7V4h6v3M3 7h18")}
      </div>
    </div>
  );
};

/**
 * 桌面舞台:底(surface)+ 菜单栏 + Dock。children 是窗口(画在 Dock 下面一层);front 是撑满全屏的录像窗(盖住菜单栏和 Dock)。
 * introAt:全片第一个桌面镜头用,Dock 从画底升起 22f、菜单栏下滑 20f(晚 3f)
 */
export const DesktopStage: React.FC<{
  children?: React.ReactNode;
  front?: React.ReactNode;
  surface?: Surface;
  menu?: React.ComponentProps<typeof MenuBar> | false;
  dock?: React.ComponentProps<typeof Dock> | false;
  dust?: number | false;
  introAt?: number;
}> = ({ children, front, surface = "paper", menu = {}, dock = {}, dust, introAt }) => {
  const f = useCurrentFrame();
  const dockY = introAt == null ? 0 : interpolate(f - introAt, [0, 22], [DOCK.h + 60, 0], { ...clamp, easing: outQuad });
  const menuY = introAt == null ? 0 : interpolate(f - introAt - 3, [0, 20], [-47, 0], { ...clamp, easing: outCubic });
  return (
    <SurfaceCtx.Provider value={surface}>
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <SurfaceBg surface={surface} dust={surface === "paper" ? false : dust} />
        {children}
        {dock === false ? null : (
          <div style={{ position: "absolute", inset: 0, transform: `translateY(${dockY}px)` }}>
            <Dock {...dock} />
          </div>
        )}
        {menu === false ? null : (
          <div style={{ position: "absolute", inset: 0, transform: `translateY(${menuY}px)` }}>
            <MenuBar {...menu} />
          </div>
        )}
        {front}
      </AbsoluteFill>
    </SurfaceCtx.Provider>
  );
};

// ─── 窗口 ───────────────────────────────────────────────────────────────

export type OpenKind = "dock" | "drop" | "fade" | "none";
export type CloseKind = "blur" | "minimize" | "none";
/** 开合帧数 @30(实测换算):从 Dock 长出 16 / 录像窗自顶揭开 19 / 淡入 10 / 模糊关窗 12 / 掉出画面 14 */
export const WINDOW_FRAMES = { dock: 16, drop: 19, fade: 10, blur: 12, minimize: 14 } as const;

/** 窗口开 / 关(AppWindow、RecorderWindow 共用)。reveal = 自顶往下揭开的进度(drop 用 clip,不缩放) */
const useWindowMotion = (o: { at: number; open: OpenKind; closeAt?: number; close: CloseKind; rect: { x: number; y: number; w: number; h: number }; minimizeTo?: { x: number; y: number } }) => {
  const f = useCurrentFrame();
  const t = f - o.at;
  let sx = 1;
  let sy = 1;
  let origin = "50% 50%";
  let opacity = 1;
  let blur = 0;
  let dx = 0;
  let dy = 0;
  let reveal = 1;
  if (o.open === "dock") {
    // 宽 0.72→1 css-ease,高 0.08→1 slide,锚点底边中点,不回弹(他有 +2% 回弹,我们不学)
    sx = interpolate(t, [0, WINDOW_FRAMES.dock], [0.72, 1], { ...clamp, easing: EASE_DUI.cssEase });
    sy = interpolate(t, [0, WINDOW_FRAMES.dock], [0.08, 1], { ...clamp, easing: EASE_DUI.slide });
    origin = "50% 100%";
    opacity = interpolate(t, [0, 3], [0, 1], clamp);
  } else if (o.open === "drop") {
    // 标题栏 2f 淡入全宽就位;内容区自顶往下揭开(css-ease),内容不缩放
    opacity = interpolate(t, [0, 2], [0, 1], clamp);
    reveal = interpolate(t, [0, WINDOW_FRAMES.drop], [0, 1], { ...clamp, easing: EASE_DUI.cssEase });
  } else if (o.open === "fade") {
    opacity = interpolate(t, [0, WINDOW_FRAMES.fade], [0, 1], clamp);
    sx = sy = interpolate(t, [0, WINDOW_FRAMES.fade], [0.97, 1], { ...clamp, easing: outCubic });
  } else if (t < 0) {
    opacity = 0;
  }
  if (o.closeAt != null && o.close !== "none" && f >= o.closeAt) {
    const c = f - o.closeAt;
    if (o.close === "blur") {
      // 往上收着缩、糊、淡:σ 5f 到 20 后保持;缩到 0.82;锚点上方 9%
      const p = Math.min(1, c / WINDOW_FRAMES.blur);
      blur = 20 * outCubic(Math.min(1, c / 5));
      opacity *= 1 - outQuad(p);
      sx *= 1 - 0.18 * p;
      sy *= 1 - 0.18 * p;
      origin = "50% 9%";
      if (c >= WINDOW_FRAMES.blur) opacity = 0;
    } else {
      // 掉出画面(实测的「最小化」):整窗往下掉出画面,边掉边缩到 0.57,略往 Dock 一侧偏,不淡
      const p = interpolate(c, [0, WINDOW_FRAMES.minimize], [0, 1], { ...clamp, easing: EASE_DUI.material });
      const cx = o.rect.x + o.rect.w / 2;
      const toward = Math.sign((o.minimizeTo?.x ?? 960) - cx) || 1;
      dx = toward * 0.2 * o.rect.w * p;
      dy = (1080 + 40 - o.rect.y) * p;
      sx *= 1 - 0.43 * p;
      sy *= 1 - 0.43 * p;
      origin = "50% 0%";
      if (c >= WINDOW_FRAMES.minimize) opacity = 0;
    }
  }
  return { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, transformOrigin: origin, opacity, filter: blur > 0.2 ? `blur(${blur.toFixed(2)}px)` : undefined, reveal, visible: t >= 0 && opacity > 0.001 };
};

const TrafficLights: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <div style={{ display: "flex", gap: size * 0.62 }}>
    {DUI.traffic.map((c) => (
      <span key={c} style={{ width: size, height: size, borderRadius: size / 2, background: c, boxShadow: "inset 0 0 0 1px rgba(0,0,0,.12)" }} />
    ))}
  </div>
);

/** 窗口投影:纸桌底用 winPaper,其余用 screen(全片光从右上,投影朝左下) */
const windowShadow = (s: Surface) => (s === "paper" ? SHADOW.winPaper : SHADOW.screen);

/** App 窗口:#FBFBFB,圆角 28(宽 ≥1500 用 35),不描边,柔投影;开合按实测的软件行为 */
export const AppWindow: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  title?: string;
  at?: number;
  open?: OpenKind;
  closeAt?: number;
  close?: CloseKind;
  minimizeTo?: { x: number; y: number };
  titlebar?: boolean;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ x, y, w, h, title, at = 0, open = "dock", closeAt, close = "blur", minimizeTo, titlebar = true, children, style }) => {
  const surface = useSurface();
  const mo = useWindowMotion({ at, open, closeAt, close, rect: { x, y, w, h }, minimizeTo });
  if (!mo.visible) return null;
  const radius = w >= 1500 ? 35 : 28;
  const bar = titlebar ? 56 : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: mo.transform, transformOrigin: mo.transformOrigin, opacity: mo.opacity, filter: mo.filter, ...style }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: radius, background: DUI.window, boxShadow: windowShadow(surface), overflow: "hidden", clipPath: mo.reveal < 1 ? `inset(0 0 ${((1 - mo.reveal) * (h - bar)).toFixed(1)}px 0 round ${radius}px)` : undefined }}>
        {titlebar ? (
          <div style={{ height: bar, display: "flex", alignItems: "center", padding: "0 24px", gap: 24, borderBottom: "1px solid rgba(0,0,0,.06)", background: DUI.titlebar }}>
            <TrafficLights size={20} />
            <span style={{ ...UI, fontSize: 24, color: DUI.titleText, fontWeight: 500 }}>{title}</span>
          </div>
        ) : null}
        <div style={{ position: "absolute", left: 0, right: 0, top: bar, bottom: 0 }}>{children}</div>
      </div>
    </div>
  );
};

/** 录像窗(相机 App 式):外框全程不动、里面只硬切。默认几何 = 实测(视频区约 1862×962) */
export const RECORDER = { x: 28, y: 17, w: 1863, h: 1043, bar: 43, foot: 39 };
export const RecorderWindow: React.FC<{
  title?: string;
  at?: number;
  open?: OpenKind;
  closeAt?: number;
  close?: CloseKind;
  minimizeTo?: { x: number; y: number };
  rect?: { x: number; y: number; w: number; h: number };
  children?: React.ReactNode;
}> = ({ title = "小普", at = 0, open = "drop", closeAt, close = "blur", minimizeTo, rect, children }) => {
  const surface = useSurface();
  const r = rect ?? { x: RECORDER.x, y: RECORDER.y, w: RECORDER.w, h: RECORDER.h };
  const full = r.w >= 1800;
  const mo = useWindowMotion({ at, open, closeAt, close, rect: r, minimizeTo });
  const f = useCurrentFrame();
  // 底栏 + 快门在揭开开始后 +17f 出现;快门 scale 0.6→1 用 6f outCubic(他 4–5f 弹出,我们不回弹)
  const footIn = open === "drop" ? interpolate(f - at, [17, 23], [0, 1], { ...clamp, easing: outCubic }) : 1;
  if (!mo.visible) return null;
  const videoH = r.h - RECORDER.bar - RECORDER.foot;
  return (
    <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, transform: mo.transform, transformOrigin: mo.transformOrigin, opacity: mo.opacity, filter: mo.filter }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: "#F0F0F0", boxShadow: full ? "0 0 0 1px rgba(0,0,0,.18)" : `${windowShadow(surface)}, 0 0 0 1px rgba(0,0,0,.12)`, overflow: "hidden" }}>
        <div style={{ height: RECORDER.bar, display: "flex", alignItems: "center", padding: "0 52px", gap: 26, background: "#F0F2F0" }}>
          <TrafficLights size={22} />
          <span style={{ flex: 1, textAlign: "center", ...UI, fontSize: 24, fontWeight: 400, color: DUI.titleText, marginRight: 120 }}>{title}</span>
        </div>
        <div style={{ position: "absolute", left: 1, right: 1, top: RECORDER.bar, height: videoH, background: "#000", overflow: "hidden", clipPath: mo.reveal < 1 ? `inset(0 0 ${((1 - mo.reveal) * videoH).toFixed(1)}px 0)` : undefined }}>{children}</div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: RECORDER.foot, opacity: footIn, display: "flex", alignItems: "center", padding: "0 30px" }}>
          <div style={{ display: "flex", gap: 2, background: "#DADBDA", borderRadius: 7, padding: 2 }}>
            {[0, 1, 2].map((i) => (
              <span key={i} style={{ width: 40, height: 24, borderRadius: 5, background: i === 1 ? "#0672F3" : "transparent" }} />
            ))}
          </div>
          <span style={{ flex: 1 }} />
          <span style={{ padding: "4px 16px", borderRadius: 6, background: "#DADBDA", ...UI, fontSize: 20, fontWeight: 500, color: "#555" }}>Effects</span>
        </div>
      </div>
      {/* 红色快门骑在视频区下沿 */}
      <div style={{ position: "absolute", left: r.w / 2 - 35, bottom: RECORDER.foot / 2 - 35 + 6, width: 70, height: 70, borderRadius: 35, background: "#F40000", border: "4px solid #F0F0F0", boxShadow: "0 4px 10px rgba(0,0,0,.25)", opacity: footIn, transform: `scale(${0.6 + 0.4 * footIn})` }} />
    </div>
  );
};

/** 平面系窗口:2px #202133 描边 + 2px 硬投影,圆角 20,标题栏 56 #FCF9F2 + 三个圆点(实心蓝 + 两个空心) */
export const FlatWindow: React.FC<{ x: number; y: number; w: number; h: number; title?: string; bg?: string; children?: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, w, h, title, bg = DUI.flatTitle, children, style }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, border: `2px solid ${DUI.flatRim}`, borderRadius: 20, boxShadow: `2px 2px 0 ${DUI.flatRim}`, background: bg, overflow: "hidden", boxSizing: "border-box", ...style }}>
    <div style={{ height: 56, display: "flex", alignItems: "center", gap: 14, padding: "0 22px", background: DUI.flatTitle, borderBottom: `2px solid ${DUI.flatRim}` }}>
      {[0, 1, 2].map((i) => (
        <span key={i} style={{ width: 18, height: 18, borderRadius: 9, boxSizing: "border-box", border: `2px solid ${DUI.flatRim}`, background: i === 0 ? DUI.radio : "transparent" }} />
      ))}
      {title ? <span style={{ fontFamily: SERIF, fontWeight: 800, fontSize: 26, color: DUI.tagInk, marginLeft: 10, display: "inline-block", transform: "scaleX(.776)", transformOrigin: "0 50%" }}>{title}</span> : null}
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 56, bottom: 0 }}>{children}</div>
  </div>
);

/**
 * 胶片框:只当「档案 / 老资料 / 第三方实拍」的容器,不做全片皮肤。圆角 55、内缘压暗、通道平移 R −2 / B +3(只包框里的实拍,字幕和标签保持锐利)
 */
export const FilmFrame: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const id = useId().replace(/:/g, "");
  return (
    <AbsoluteFill style={{ background: "#020202" }}>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id={`ca${id}`} colorInterpolationFilters="sRGB">
          <feColorMatrix in="SourceGraphic" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r" />
          <feOffset in="r" dx="-2" result="r2" />
          <feColorMatrix in="SourceGraphic" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="g" />
          <feColorMatrix in="SourceGraphic" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="b" />
          <feOffset in="b" dx="3" result="b2" />
          <feBlend in="r2" in2="g" mode="screen" result="rg" />
          <feBlend in="rg" in2="b2" mode="screen" />
        </filter>
      </svg>
      <div style={{ position: "absolute", left: 54, top: 46, width: 1812, height: 988, borderRadius: 55, overflow: "hidden", filter: `url(#ca${id})` }}>
        {children}
        <div style={{ position: "absolute", inset: 0, borderRadius: 55, boxShadow: "inset 0 0 6.6px .5px #000, inset 0 0 160px -10px rgba(0,0,0,.14)" }} />
      </div>
    </AbsoluteFill>
  );
};

// ─── 出框抠图 + 变换框 + 光标 ────────────────────────────────────────────

/**
 * 抠图出框:干笔刷沿约 45° 斜向一道道刷出,分两段 —— 先卡内部分(12f),再伸出窗口的部分(8f,晚 8f);
 * 刷过的地方先留深色笔触,约 8f 淡掉。变换框在揭示完成 +2f 淡入 4f,带固定倾角(boxTilt,默认 7°),不做「落正」。
 * inner = 卡内部分(相对图片的比例 [x, y, w, h]),默认下面 65%。投影:屏幕底硬边无影(实测),纸桌底用参考片 disc。在世人物保持原色。
 */
export const PopOut: React.FC<{
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  at?: number;
  reveal?: "brush" | "fade";
  inner?: [number, number, number, number];
  box?: boolean;
  boxTilt?: number;
  boxUntil?: number;
  shadow?: string;
}> = ({ src, x, y, w, h, at = 0, reveal = "brush", inner = [0, 0.35, 1, 0.65], box = true, boxTilt = 7, boxUntil, shadow }) => {
  const surface = useSurface();
  const f = useCurrentFrame();
  const t = f - at;
  const id = useId().replace(/:/g, "");
  if (t < 0) return null;
  const sh = shadow ?? (surface === "paper" ? "drop-shadow(-16px 31px 18px rgba(0,0,0,.46))" : undefined);
  const p1 = interpolate(t, [0, 12], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const p2 = interpolate(t, [8, 16], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  // 笔触残留只在刷的过程中淡淡露出,刷完 6f 内收掉(原片的黑笔痕很快就淡;压太重会成一块灰斑)
  const residue = interpolate(t, [0, 24], [0.45, 0], clamp);
  const done = reveal === "fade" ? t >= 10 : t >= 24;
  const boxOp = interpolate(t, [(reveal === "fade" ? 10 : 16) + 2, (reveal === "fade" ? 10 : 16) + 6], [0, 1], clamp);
  const showBox = box && (boxUntil == null || f < boxUntil);
  // 45° 斜笔:在旋转 −45° 的局部坐标里画 N 道水平笔(干笔纹理也跟着斜),依次从左往右刷
  const N = 6;
  const D = (w + h) / Math.SQRT2;
  const cx = w / 2;
  const cy = h / 2;
  const sw = (D / N) * 1.15;
  const [ix, iy, iw, ih] = inner;
  const pass = (p: number, i: number) => Math.max(0, Math.min(1, p * 1.6 - (i / N) * 0.6));
  const strokes = (p: number, color: string) => (
    <g transform={`rotate(-45 ${cx} ${cy})`} filter={`url(#dry${id})`}>
      {Array.from({ length: N }, (_, i) => {
        const yy = cy - D / 2 + (i + 0.5) * (D / N);
        return <path key={i} d={`M ${cx - D / 2} ${yy} L ${cx + D / 2} ${yy}`} stroke={color} strokeWidth={sw} fill="none" strokeLinecap="round" strokeDasharray={D} strokeDashoffset={D * (1 - pass(p, i))} />;
      })}
    </g>
  );
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h }}>
      {reveal === "brush" && !done ? (
        <svg width={w} height={h} style={{ position: "absolute", inset: 0, overflow: "visible", filter: sh }}>
          <defs>
            <filter id={`dry${id}`} x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence type="fractalNoise" baseFrequency="0.035 0.6" numOctaves={2} seed={4} result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale={sw * 0.35} xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <clipPath id={`in${id}`}>
              <rect x={ix * w} y={iy * h} width={iw * w} height={ih * h} />
            </clipPath>
            <mask id={`m${id}`} maskUnits="userSpaceOnUse" x={-w} y={-h} width={3 * w} height={3 * h}>
              <g clipPath={`url(#in${id})`}>{strokes(p1, "#fff")}</g>
              {strokes(p2, "#fff")}
            </mask>
          </defs>
          {/* 笔触残留:深色干笔痕先铺在图下面(抠图透明处露出来),刷完后 8f 淡掉 */}
          <image href={src} width={w} height={h} preserveAspectRatio="xMidYMid meet" mask={`url(#m${id})`} />
          {/* 笔触残留:只落在人物 / 物体的轮廓里(透明处不显),刚刷出来的部分先发暗,8f 内褪成原色 */}
          <image href={src} width={w} height={h} preserveAspectRatio="xMidYMid meet" mask={`url(#m${id})`} opacity={residue} style={{ filter: "brightness(0)" }} />
        </svg>
      ) : (
        <Img src={src} style={{ position: "absolute", inset: 0, width: w, height: h, objectFit: "contain", maxWidth: "none", filter: sh, opacity: reveal === "fade" ? interpolate(t, [0, 10], [0, 1], clamp) : 1 }} />
      )}
      {showBox ? (
        <div style={{ position: "absolute", inset: 0, transform: `rotate(${boxTilt}deg)`, opacity: boxOp }}>
          <TransformBox w={w} h={h} />
        </div>
      ) : null}
    </div>
  );
};

/** 变换框:1px 青蓝 #09BBFA + 8 个实心手柄 16px(实测;不是系统蓝、不是白底手柄) */
export const TransformBox: React.FC<{ w: number; h: number; color?: string }> = ({ w, h, color = DUI.frame }) => {
  const pts = [
    [0, 0],
    [w / 2, 0],
    [w, 0],
    [w, h / 2],
    [w, h],
    [w / 2, h],
    [0, h],
    [0, h / 2],
  ];
  return (
    <div style={{ position: "absolute", inset: 0, border: `1px solid ${color}` }}>
      {pts.map(([px, py], i) => (
        <span key={i} style={{ position: "absolute", left: px - 8, top: py - 8, width: 16, height: 16, background: color }} />
      ))}
    </div>
  );
};

/**
 * 光标:关键帧之间先加速后急停(bezier .45,0,.25,1);点击 scale 1→0.9(2f 按下、4f 回),默认不要涟漪。
 * label = 光标胶囊:和光标同帧出现,从中心向两侧长 10f,+12f 由半透到实色;Inter 300 26px、高 40、圆角 20。
 * variant="collab" = 多人协作光标(约 30px 小蓝三角,他用的这种)
 */
export const Cursor: React.FC<{ path: { at: number; x: number; y: number }[]; clicks?: number[]; label?: string; color?: string; ripple?: boolean; variant?: "arrow" | "collab" }> = ({
  path,
  clicks = [],
  label,
  color = DUI.cursor,
  ripple = false,
  variant = "arrow",
}) => {
  const f = useCurrentFrame();
  const t0 = path[0].at;
  if (f < t0) return null;
  let x = path[path.length - 1].x;
  let y = path[path.length - 1].y;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    if (f >= a.at && f < b.at) {
      const p = interpolate(f, [a.at, b.at], [0, 1], { ...clamp, easing: EASE_DUI.cursor });
      x = a.x + (b.x - a.x) * p;
      y = a.y + (b.y - a.y) * p;
    }
  }
  const appear = interpolate(f, [t0, t0 + 4], [0, 1], clamp);
  const press = clicks.reduce((acc, c) => (f >= c && f < c + 6 ? Math.min(acc, interpolate(f, [c, c + 2, c + 6], [1, 0.9, 1], clamp)) : acc), 1);
  const rip = ripple ? clicks.map((c) => f - c).find((d) => d >= 0 && d < 14) : undefined;
  const grow = interpolate(f, [t0, t0 + 10], [0, 1], { ...clamp, easing: outCubic });
  const solid = interpolate(f, [t0 + 10, t0 + 12], [0.6, 1], clamp);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: appear, pointerEvents: "none" }}>
      {rip != null ? (
        <span style={{ position: "absolute", left: -6 - rip * 2.4, top: -6 - rip * 2.4, width: 12 + rip * 4.8, height: 12 + rip * 4.8, borderRadius: "50%", border: `2px solid ${color}`, opacity: 1 - rip / 14 }} />
      ) : null}
      {variant === "collab" ? (
        <svg width="30" height="30" viewBox="0 0 30 30" style={{ transform: `scale(${press})`, transformOrigin: "0 0", filter: "drop-shadow(0 2px 3px rgba(0,0,0,.2))" }}>
          <path d="M2 2 L28 12 L15 15 L12 28 Z" fill={color} stroke="#FFF" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg width="34" height="40" viewBox="0 0 34 40" style={{ transform: `scale(${press})`, transformOrigin: "0 0", filter: "drop-shadow(0 3px 4px rgba(0,0,0,.25))" }}>
          <path d="M2 2 L2 32 L10 25 L16 38 L22 35 L16 23 L27 23 Z" fill={color} stroke="#FFF" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      )}
      {label ? (
        <span
          style={{
            position: "absolute",
            left: 30,
            top: 32,
            height: 40,
            display: "flex",
            alignItems: "center",
            whiteSpace: "nowrap",
            padding: "0 14px",
            borderRadius: 20,
            background: color,
            opacity: solid,
            transform: `scaleX(${grow})`,
            transformOrigin: "50% 50%",
            color: "#FFF",
            ...UI,
            fontSize: 26,
            fontWeight: 300,
          }}
        >
          {label}
        </span>
      ) : null}
    </div>
  );
};

// ─── 切角标签 / 产品引线标签 ──────────────────────────────────────────────

/** 切角米色标签入场:窄框横向展开 5f → 空心圆 +3f → 填色 +2f → 宽字距逐字(1.7f / 字)→ 最后 3f 收字距 */
export const cutTagDuration = (text: string) => 10 + Math.ceil([...text].length * 1.7) + 3;

/**
 * 切角米色标签(平面系左上标签,也是引线标签的标签体):
 * 填充 #FCF4EB、2px #23222C 描边 + 2px 硬投影、切角 15;单选圈 27 / 圆点 14;思源宋 800 横压 .776,字号 = 牌高 × 0.6
 */
export const CutTag: React.FC<{ at?: number; x: number; y: number; text: string; size?: number; anchor?: "left" | "right" }> = ({ at = 0, x, y, text, size = 57, anchor = "left" }) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < 0) return null;
  const h = size / 0.6;
  const cut = 15;
  const open = interpolate(t, [0, 5], [0.15, 1], { ...clamp, easing: outCubic });
  const ring = interpolate(t, [5, 8], [0, 1], { ...clamp, easing: outCubic });
  const fill = interpolate(t, [8, 10], [0, 1], clamp);
  const chars = [...text];
  const typeStart = 10;
  const shown = Math.max(0, Math.min(chars.length, Math.floor((t - typeStart) / 1.7) + 1));
  const typedAt = typeStart + chars.length * 1.7;
  const tighten = interpolate(t, [typedAt, typedAt + 3], [0, 1], { ...clamp, easing: outCubic });
  const spacing = size * 0.3 * (1 - tighten) + 0.5 * tighten;
  const poly = (c: number) => `polygon(${c}px 0, calc(100% - ${c}px) 0, 100% ${c}px, 100% calc(100% - ${c}px), calc(100% - ${c}px) 100%, ${c}px 100%, 0 calc(100% - ${c}px), 0 ${c}px)`;
  return (
    <div style={{ position: "absolute", left: anchor === "left" ? x : undefined, right: anchor === "right" ? 1920 - x : undefined, top: y - h / 2, height: h, transform: `scaleX(${open})`, transformOrigin: anchor === "left" ? "0 50%" : "100% 50%", filter: `drop-shadow(0 2px 0 ${DUI.tagInk})` }}>
      <div style={{ position: "relative", height: "100%", background: DUI.tagInk, clipPath: poly(cut) }}>
        <div style={{ position: "relative", margin: 2, height: h - 4, display: "flex", alignItems: "center", gap: size * 0.3, padding: `0 ${size * 0.55}px 0 ${size * 0.42}px`, background: DUI.tagFill, clipPath: poly(cut - 0.8) }}>
          <span style={{ flex: "none", width: 27, height: 27, boxSizing: "border-box", borderRadius: "50%", border: `1.5px solid ${DUI.tagInk}`, opacity: ring, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ width: 14, height: 14, borderRadius: "50%", background: DUI.radio, transform: `scale(${fill})` }} />
          </span>
          <span style={{ fontFamily: SERIF, fontWeight: 800, fontSize: size, lineHeight: 1, letterSpacing: spacing, color: "#22202F", whiteSpace: "nowrap", display: "inline-block", transform: "scaleX(.776)", transformOrigin: "0 50%", marginRight: -0.224 * chars.length * (size + spacing) }}>
            {chars.slice(0, shown).join("")}
            <span style={{ visibility: "hidden" }}>{chars.slice(shown).join("")}</span>
          </span>
        </div>
      </div>
    </div>
  );
};

/** 引线标签时长:斜段 11f + 水平 4f,标签体在拐点展开 */
export const calloutTagDuration = (text: string) => 13 + cutTagDuration(text);

/**
 * 产品引线标签(照外国人买影像设备 120s):部件点 → 斜段 11f → 水平段 4f(outCubic,3.5px #4D8CF4)→
 * 标签体从拐点展开(CutTag 入场)。扁平、硬投影,不发光。第一个字 = 部件名首字 −4f
 */
export const CalloutTag: React.FC<{ at?: number; target: [number, number]; tag: [number, number]; text: string; size?: number; side?: "right" | "left" }> = ({
  at = 0,
  target,
  tag,
  text,
  size = 57,
  side = "right",
}) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < 0) return null;
  const [tx, ty] = target;
  const [gx, gy] = tag;
  const elbowX = side === "right" ? gx - 60 : gx + 60;
  const p1 = interpolate(t, [0, 11], [0, 1], { ...clamp, easing: outCubic });
  const p2 = interpolate(t, [11, 15], [0, 1], { ...clamp, easing: outCubic });
  const dot = interpolate(t, [0, 4], [0, 1], { ...clamp, easing: outCubic });
  const ex = tx + (elbowX - tx) * p1;
  const ey = ty + (gy - ty) * p1;
  return (
    <>
      <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
        <polyline points={`${tx},${ty} ${ex},${ey}${p2 > 0 ? ` ${elbowX + (gx - elbowX) * p2},${gy}` : ""}`} fill="none" stroke={DUI.leader} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={tx} cy={ty} r={11 * dot} fill="none" stroke={DUI.leader} strokeWidth="3" />
        <circle cx={tx} cy={ty} r={4.5 * dot} fill={DUI.leader} />
      </svg>
      <CutTag at={at + 13} x={gx} y={gy} text={text} size={size} anchor={side === "right" ? "left" : "right"} />
    </>
  );
};

// ─── 选中高亮标签(屏幕系左上标题)───────────────────────────────────────

/**
 * 选中高亮标签(屏幕系的 CornerTitle 皮肤):UI Sans SC 500,半透明蓝高亮条高 0.96em、左右 16px,
 * 首尾蓝点手柄;逐字显示进度 outCubic,T = 14 + 0.5×字数;前 7f 字距 0.3em→0;exitAt 起倒删 12f
 */
export const SelectLabel: React.FC<{ at?: number; x: number; y: number; text: string; size?: number; color?: string; exitAt?: number }> = ({ at = 0, x, y, text, size = 64, color = DUI.ink, exitAt }) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < 0) return null;
  const chars = [...text];
  const T = 14 + 0.5 * chars.length;
  let n = Math.ceil(outCubic(Math.min(1, t / T)) * chars.length);
  if (exitAt != null && f >= exitAt) n = Math.ceil(chars.length * (1 - outCubic(Math.min(1, (f - exitAt) / 12))));
  if (n <= 0) return null;
  const ls = interpolate(t, [0, 7], [0.3, 0], { ...clamp, easing: outCubic });
  const handle = (side: "l" | "r") => <span style={{ position: "absolute", [side === "l" ? "left" : "right"]: -6, top: -6, width: 12, height: 12, borderRadius: 6, background: DUI.blue } as React.CSSProperties} />;
  return (
    <div style={{ position: "absolute", left: x, top: y, display: "inline-flex", alignItems: "center" }}>
      <span style={{ position: "relative", padding: "0 16px", background: DUI.select, height: size * 0.96, display: "inline-flex", alignItems: "center", ...UI, fontWeight: 500, fontSize: size, letterSpacing: `${ls}em`, color, whiteSpace: "nowrap", lineHeight: 1 }}>
        {chars.slice(0, n).join("")}
        {handle("l")}
        {handle("r")}
      </span>
    </div>
  );
};

// ─── 底框字幕 ────────────────────────────────────────────────────────────

/** 旁白字幕字体( 实测拟合):换字体只改这里 */
export const SUBTITLE_FONT: React.CSSProperties = { fontFamily: '"UI Sans SC", "Noto Sans SC", sans-serif', fontWeight: 700, fontSize: 55.5, letterSpacing: 1.5, WebkitTextStroke: "1.5px #FFF" };
/** 偏细一档:UI Sans SC Medium、去掉白描边(描边会让字再粗一圈) */
export const SUBTITLE_MEDIUM: React.CSSProperties = { fontWeight: 500, WebkitTextStroke: "0px transparent", letterSpacing: 2 };

/**
 * 底框字幕:旁白 = 白色粗黑体单行居中,黑 α0.5 圆角 12 底框,框高 90,底边离画面底 58px;
 * quote = 原声引用:思源宋 700 56.6px 横压 .79、无底框、轻投影,字中心 y≈930;
 * quote-sans = 屏幕系常规黑体版。不折行:nowrap 兜底,稿子里自己断短
 */
export const BoxedSubtitle: React.FC<{ text: string; variant?: "box" | "quote" | "quote-sans"; bottom?: number; weight?: 500 | 700 }> = ({ text, variant = "box", bottom = 58, weight = 700 }) => {
  if (!text) return null;
  if (variant !== "box") {
    const serif = variant === "quote";
    return (
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 122, height: 56, display: "flex", justifyContent: "center", alignItems: "center" }}>
        <span
          style={{
            fontFamily: serif ? SERIF : '"UI Sans SC", sans-serif',
            fontWeight: serif ? 700 : 400,
            fontSize: serif ? 56.6 : 57,
            letterSpacing: serif ? 0.4 : 0,
            lineHeight: 1,
            color: "#FFFFFF",
            whiteSpace: "nowrap",
            display: "inline-block",
            transform: serif ? "scaleX(.79)" : undefined,
            textShadow: "0 2px 6px rgba(0,0,0,.55)",
          }}
        >
          {text}
        </span>
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom, display: "flex", justifyContent: "center" }}>
      <span style={{ height: 90, display: "flex", alignItems: "center", padding: "0 21px", borderRadius: 12, background: "rgba(0,0,0,.5)", ...SUBTITLE_FONT, ...(weight === 500 ? SUBTITLE_MEDIUM : null), lineHeight: 1, color: "#FFFFFF", whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
};

export type SubCue = { from: number; to: number; text: string; variant?: "box" | "quote" | "quote-sans" };
/** 按当前帧挑一条字幕(一条一个分句);hide = 画面上已有同义大字的区间,字幕隐藏 */
export const BoxedSubtitles: React.FC<{ cues: SubCue[]; bottom?: number; hide?: [number, number][]; weight?: 500 | 700 }> = ({ cues, bottom, hide = [], weight }) => {
  const f = useCurrentFrame();
  if (hide.some(([a, b]) => f >= a && f < b)) return null;
  const c = cues.find((x) => f >= x.from && f < x.to);
  return c ? <BoxedSubtitle text={c.text} variant={c.variant} bottom={bottom} weight={weight} /> : null;
};

// 章节 / 人物 / 结构组件:名牌、日历章节卡、工牌落下、社交时间轴、节点图
export * from "./chapters";
// 真实 App 的容器和系统界面:月历、iPhone 镜像窗口、官方 Mac 窗口截图、App 图标贴纸
export * from "./apps";
