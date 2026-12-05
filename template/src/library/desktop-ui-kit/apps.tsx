import React from "react";
import { Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { AppWindow, DUI, type OpenKind } from "./index";

// =====================================================================
// desktop-ui-kit · 真实 App 的容器和系统界面
// - MonthCalendar:macOS「日历」月视图,事件落成日历自己的全天事件(「盖章」8 帧)
// - PhoneMirror:只有手机界面的 App 装进 macOS「iPhone 镜像」窗口(并列几家时不和手机样机混排)
// - MacShot:厂商官方 Mac 客户端截图(本身就是窗口,四角已透明)+ 统一投影
// - IconSticker:App 图标贴纸,统一压在窗口右上角(左上会压住红黄绿,像穿模)
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outCubic = Easing.out(Easing.cubic);
const SANS = '"Inter", "UI Sans SC", "Noto Sans SC", sans-serif';

// ─── 月历 ───────────────────────────────────────────────────────────────

/** 一个全天事件:落在 month/day 那一格;icon = staticFile 路径(Logo / App 图标)或任意节点;at = 盖进去的帧(不给 = 一直在) */
export type MonthEvent = { month: number; day: number; name: string; icon?: string | React.ReactNode; at?: number };

/** 事件盖进日历的帧数(1.12 → 1 + 淡入) */
export const MONTH_EVENT_FRAMES = 8;
/** 排期用:最后一个事件盖完的帧 */
export const monthCalendarDuration = (events: MonthEvent[], hold = 30) => Math.max(0, ...events.map((e) => e.at ?? 0)) + MONTH_EVENT_FRAMES + hold;

const TOOLBAR = 76;
const TITLE = 80;
const HEAD = 38;

const Icon = {
  sidebar: (
    <svg width={26} height={22} viewBox="0 0 26 22" fill="none" stroke="#6E6E73" strokeWidth={1.7}>
      <rect x={1.5} y={1.5} width={23} height={19} rx={4} />
      <path d="M9.5 1.5v19" />
    </svg>
  ),
  inbox: (
    <svg width={24} height={22} viewBox="0 0 24 22" fill="none" stroke="#6E6E73" strokeWidth={1.7} strokeLinejoin="round">
      <path d="M2 12l3-9h14l3 9v7H2z" />
      <path d="M2 12h6l1.5 3h5L16 12h6" />
    </svg>
  ),
  plus: (
    <svg width={22} height={22} viewBox="0 0 22 22" fill="none" stroke="#6E6E73" strokeWidth={1.9} strokeLinecap="round">
      <path d="M11 3v16M3 11h16" />
    </svg>
  ),
  search: (
    <svg width={16} height={16} viewBox="0 0 16 16" fill="none" stroke="#8E8E93" strokeWidth={1.8} strokeLinecap="round">
      <circle cx={6.8} cy={6.8} r={5} />
      <path d="M10.6 10.6l4 4" />
    </svg>
  ),
};

/** 全天事件(macOS 月视图样式):左竖线 + 同色浅底 + 深一档的字,单行收在格子里(超出省略,不出格) */
const AllDayEvent: React.FC<{ e: MonthEvent; w: number; accent: string; ink: string; tint: string }> = ({ e, w, accent, ink, tint }) => {
  const f = useCurrentFrame();
  const p = e.at == null ? 1 : interpolate(f - e.at, [0, MONTH_EVENT_FRAMES], [0, 1], { ...clamp, easing: outCubic });
  if (p <= 0) return null;
  return (
    <div
      style={{
        position: "relative",
        width: w,
        height: 32,
        borderRadius: 5,
        background: tint,
        display: "flex",
        alignItems: "center",
        gap: 7,
        padding: "0 8px 0 11px",
        boxSizing: "border-box",
        overflow: "hidden",
        whiteSpace: "nowrap",
        opacity: p,
        transform: `scale(${(1.12 - 0.12 * p).toFixed(4)})`,
        transformOrigin: "50% 50%",
      }}
    >
      <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: accent }} />
      {e.icon == null ? null : typeof e.icon === "string" ? (
        <Img src={staticFile(e.icon)} style={{ width: 18, height: 18, objectFit: "contain", flex: "none", maxWidth: "none" }} />
      ) : (
        <span style={{ width: 18, height: 18, flex: "none", display: "grid", placeItems: "center" }}>{e.icon}</span>
      )}
      <span style={{ fontSize: 18, fontWeight: 600, color: ink, overflow: "hidden", textOverflow: "ellipsis", letterSpacing: -0.1 }}>{e.name}</span>
    </div>
  );
};

/**
 * macOS「日历」月视图(代码画,不带品牌):统一工具栏(红黄绿 + 日历列表 / 收件箱 / 新建 + 日周月年分段 + 搜索)→ 「2026年 9月」+ ‹ 今天 ›
 * → 右对齐星期表头 → 6 周网格(周末底色更灰,非本月日期变灰,每月 1 日写「9月1日」,今天实心圆)。
 * 撑满父容器(w × h);装进 AppWindow 时 titlebar={false}(工具栏自带红黄绿)。
 * 今天的圆 macOS 默认是系统红;片子只用一种强调色时传 accent(默认系统蓝)。
 */
export const MonthCalendar: React.FC<{
  w: number;
  h: number;
  year: number;
  /** 1–12 */
  month: number;
  events?: MonthEvent[];
  /** 今天(画实心圆);null = 不标 */
  today?: { month: number; day: number } | null;
  /** 一周从周一还是周日开始 */
  weekStart?: "mon" | "sun";
  rows?: number;
  /** 强调色:今天的圆、事件竖线 */
  accent?: string;
  /** 事件字色 / 底色 */
  eventInk?: string;
  eventTint?: string;
  title?: React.ReactNode;
  toolbar?: boolean;
}> = ({ w, h, year, month, events = [], today = null, weekStart = "mon", rows = 6, accent = DUI.blue, eventInk = "#1F5FAE", eventTint = "rgba(59,148,247,.16)", title, toolbar = true }) => {
  const top0 = toolbar ? TOOLBAR : 0;
  const cw = w / 7;
  const ch = (h - top0 - TITLE - HEAD) / rows;
  const first = new Date(Date.UTC(year, month - 1, 1));
  const startDow = weekStart === "mon" ? 1 : 0;
  const offset = (first.getUTCDay() - startDow + 7) % 7;
  const cell = (i: number) => {
    const d = new Date(Date.UTC(year, month - 1, 1 - offset + i));
    return { m: d.getUTCMonth() + 1, d: d.getUTCDate() };
  };
  const names = weekStart === "mon" ? ["周一", "周二", "周三", "周四", "周五", "周六", "周日"] : ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  const weekend = (col: number) => (weekStart === "mon" ? col >= 5 : col === 0 || col === 6);
  return (
    <div style={{ position: "absolute", inset: 0, background: "#FFFFFF", fontFamily: SANS, fontOpticalSizing: "none", color: "#1D1D1F" }}>
      {toolbar ? (
        <div style={{ position: "absolute", left: 0, top: 0, width: w, height: TOOLBAR, background: "#F6F6F7", borderBottom: "1px solid #E3E3E6", display: "flex", alignItems: "center", padding: "0 26px", boxSizing: "border-box", gap: 30 }}>
          <div style={{ display: "flex", gap: 10 }}>
            {DUI.traffic.map((c) => (
              <span key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c, boxShadow: "inset 0 0 0 1px rgba(0,0,0,.12)" }} />
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 26, marginLeft: 14 }}>
            {Icon.sidebar}
            {Icon.inbox}
            {Icon.plus}
          </div>
          <span style={{ flex: 1 }} />
          <div style={{ display: "flex", alignItems: "center", height: 36, padding: 3, borderRadius: 9, background: "rgba(0,0,0,.06)", boxSizing: "border-box" }}>
            {["日", "周", "月", "年"].map((t) => (
              <span
                key={t}
                style={{
                  width: 72,
                  height: 30,
                  lineHeight: "30px",
                  textAlign: "center",
                  fontSize: 17,
                  borderRadius: 7,
                  background: t === "月" ? "#FFFFFF" : "transparent",
                  boxShadow: t === "月" ? "0 1px 3px rgba(0,0,0,.14), 0 0 0 .5px rgba(0,0,0,.06)" : undefined,
                  fontWeight: t === "月" ? 600 : 400,
                  color: "#1D1D1F",
                }}
              >
                {t}
              </span>
            ))}
          </div>
          <span style={{ flex: 1 }} />
          <div style={{ width: 230, height: 36, borderRadius: 9, background: "rgba(0,0,0,.05)", display: "flex", alignItems: "center", gap: 8, padding: "0 12px", boxSizing: "border-box", fontSize: 17, color: "#8E8E93" }}>
            {Icon.search}
            搜索
          </div>
        </div>
      ) : null}
      {/* 标题 + 翻月 */}
      <div style={{ position: "absolute", left: 0, top: top0, width: w, height: TITLE, display: "flex", alignItems: "center", padding: "0 30px", boxSizing: "border-box" }}>
        <span style={{ fontSize: 40, letterSpacing: -0.5, whiteSpace: "nowrap" }}>
          {title ?? (
            <>
              <span style={{ fontWeight: 400 }}>{year}年 </span>
              <span style={{ fontWeight: 700 }}>{month}月</span>
            </>
          )}
        </span>
        <span style={{ flex: 1 }} />
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {["‹", "今天", "›"].map((t) => (
            <span key={t} style={{ minWidth: t === "今天" ? 70 : 36, height: 32, lineHeight: "30px", textAlign: "center", fontSize: t === "今天" ? 16 : 22, borderRadius: 7, border: "1px solid #D7D7DC", boxSizing: "border-box", color: "#3A3A3C", background: "#FFFFFF" }}>
              {t}
            </span>
          ))}
        </div>
      </div>
      {/* 星期表头(右对齐,和日期数字对齐) */}
      <div style={{ position: "absolute", left: 0, top: top0 + TITLE, width: w, height: HEAD, display: "flex" }}>
        {names.map((d) => (
          <div key={d} style={{ width: cw, textAlign: "right", padding: "6px 14px 0 0", boxSizing: "border-box", fontSize: 16, color: "#6E6E73" }}>
            {d}
          </div>
        ))}
      </div>
      {/* 网格 */}
      <div style={{ position: "absolute", left: 0, top: top0 + TITLE + HEAD, width: w, height: ch * rows, borderTop: "1px solid #E3E3E6" }}>
        {Array.from({ length: rows * 7 }, (_, i) => {
          const col = i % 7;
          const row = Math.floor(i / 7);
          const { m, d } = cell(i);
          const inMonth = m === month;
          const isToday = today != null && m === today.month && d === today.day;
          const label = d === 1 ? `${m}月${d}日` : `${d}`;
          const evs = events.filter((e) => e.month === m && e.day === d);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: col * cw,
                top: row * ch,
                width: cw,
                height: ch,
                boxSizing: "border-box",
                borderRight: col < 6 ? "1px solid #E9E9EC" : undefined,
                borderBottom: row < rows - 1 ? "1px solid #E9E9EC" : undefined,
                background: weekend(col) ? "#F5F5F7" : "#FFFFFF",
              }}
            >
              <div style={{ position: "absolute", right: 10, top: 6, height: 30, display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
                {isToday ? (
                  <span style={{ minWidth: 30, height: 30, padding: d === 1 ? "0 8px" : 0, boxSizing: "border-box", borderRadius: 15, background: accent, color: "#FFFFFF", fontSize: 18, fontWeight: 600, lineHeight: "30px", textAlign: "center" }}>{label}</span>
                ) : (
                  <span style={{ fontSize: 18, fontWeight: d === 1 ? 600 : 400, color: inMonth ? "#1D1D1F" : "#AEAEB2", paddingRight: 4 }}>{label}</span>
                )}
              </div>
              <div style={{ position: "absolute", left: 6, right: 6, top: 42, display: "flex", flexDirection: "column", gap: 4 }}>
                {evs.map((e) => (
                  <AllDayEvent key={e.name} e={e} w={cw - 12} accent={accent} ink={eventInk} tint={eventTint} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── iPhone 镜像窗口 ─────────────────────────────────────────────────────

const BAR = 56; // AppWindow 标题栏高
export const MIRROR_PAD = 14;
/** iPhone 镜像窗口的总高:标题栏 + 上下留白 + 界面按窗口宽缩放后的高(cw × ch = 界面原尺寸) */
export const phoneMirrorH = (w: number, cw: number, ch: number) => BAR + MIRROR_PAD * 2 + ((w - MIRROR_PAD * 2) * ch) / cw;

/**
 * macOS「iPhone 镜像」窗口:只有手机界面的 App 装进来(不用手机样机,和其他 Mac 窗口统一成一种容器)。
 * 两种内容:src + crop(官方 App Store 截图,只取界面那一块,原图像素 [x, y, w, h]);
 * 或 children + size(代码画的手机界面,按 size = [宽, 高] 排版,例如 PhoneShell 的 710×1520)。窗口高由 phoneMirrorH 算。
 */
export const PhoneMirror: React.FC<{
  x: number;
  y: number;
  w: number;
  src?: string;
  crop?: [number, number, number, number];
  size?: [number, number];
  title?: string;
  at?: number;
  open?: OpenKind;
  children?: React.ReactNode;
}> = ({ x, y, w, src, crop, size, title = "iPhone 镜像", at = 0, open = "none", children }) => {
  const [cx, cy, cw, ch] = crop ?? [0, 0, size?.[0] ?? 710, size?.[1] ?? 1520];
  const s = (w - MIRROR_PAD * 2) / cw;
  const h = phoneMirrorH(w, cw, ch);
  return (
    <AppWindow x={x} y={y} w={w} h={h} title={title} at={at} open={open}>
      <div style={{ position: "absolute", inset: 0, background: "#E9EBEF" }}>
        <div style={{ position: "absolute", left: MIRROR_PAD, top: MIRROR_PAD, width: cw * s, height: ch * s, borderRadius: 26, overflow: "hidden", boxShadow: "0 2px 10px rgba(0,0,0,.12)", background: "#FFFFFF" }}>
          {src ? <Img src={staticFile(src)} style={{ position: "absolute", left: -cx * s, top: -cy * s, maxWidth: "none", width: undefined, height: undefined, transform: `scale(${s})`, transformOrigin: "0 0" }} /> : null}
          {children ? <div style={{ position: "absolute", left: 0, top: 0, width: cw, height: ch, transform: `scale(${s})`, transformOrigin: "0 0" }}>{children}</div> : null}
        </div>
      </div>
    </AppWindow>
  );
};

// ─── 官方 Mac 窗口截图 / App 图标贴纸 ─────────────────────────────────────

export const MAC_SHOT_SHADOW = "-18px 30px 50px rgba(0,0,0,.16), -4px 8px 14px rgba(0,0,0,.10)";

/** 厂商官方 Mac 客户端截图(App Store 截图里裁出的窗口,四角已透明):w 决定大小,高按原图比例;children 叠在窗口上 */
export const MacShot: React.FC<{ src: string; iw: number; ih: number; x: number; y: number; w: number; radius?: number; shadow?: string; style?: React.CSSProperties; children?: React.ReactNode }> = ({
  src,
  iw,
  ih,
  x,
  y,
  w,
  radius,
  shadow = MAC_SHOT_SHADOW,
  style,
  children,
}) => {
  const h = (w * ih) / iw;
  const r = radius ?? 14 * (w / 900);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: r, boxShadow: shadow, ...style }}>
      <Img src={staticFile(src)} style={{ width: w, height: h, maxWidth: "none", display: "block", borderRadius: r }} />
      {children}
    </div>
  );
};

/** 贴纸放在窗口右上角的位置(相对窗口左上角):压出窗口边一点 */
export const stickerCorner = (winW: number, size: number): [number, number] => [winW - size * 0.55, -size * 0.4];

/**
 * App 图标贴纸:圆角 22.5% 的白底方块 + 投影,src = 方形 App 图标(撑满);
 * 只有单色 / 透明 Logo 时用 children 放进白底(Logo 占 0.62 左右)。🔴 统一放窗口右上角(stickerCorner)。
 */
export const IconSticker: React.FC<{ size: number; x: number; y: number; rot?: number; src?: string; children?: React.ReactNode; style?: React.CSSProperties }> = ({ size, x, y, rot = 0, src, children, style }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: size,
      height: size,
      borderRadius: size * 0.225,
      overflow: "hidden",
      transform: `rotate(${rot}deg)`,
      boxShadow: "-8px 14px 18px rgba(0,0,0,.26)",
      background: "#fff",
      display: "grid",
      placeItems: "center",
      ...style,
    }}
  >
    {src ? <Img src={staticFile(src)} style={{ width: "100%", height: "100%", maxWidth: "none" }} /> : children}
  </div>
);
