import React, { useId } from "react";
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame } from "remotion";
import { SHADOW } from "../paper-desk-kit";
import { AppWindow, type CloseKind } from "./index";

// =====================================================================
// desktop-ui-kit · 章节 / 人物 / 结构组件(参数实测)
// NotifTag 名牌(通知卡):中心放大 18f,material,不回弹;人名 ≥40px
//   CalendarCard  日历章节卡:开窗 → 月份年份 +16f → 事件块擦出 +18f → 标题逐字 +20f → 正文跟分句
//   BadgeDrop     工牌 / 印章落下:2f 放大虚影 → 从右上落下 10f,由糊变清;落定 = 关键词尾字,chapter-mark 对落定前 1f
//   TimelinePage  社交时间轴页:暗底,惯性滚到某一年(momentum,≈850px 用 46–52f),峰速 > 80px/f 加纵向运动模糊
//   NodeBoard     节点图 / 产品树:人物卡 + 圆角连线 + 蓝三角箭头 + 产品方块逐个落位
// 照片(在世人物)一律保持原色,不去色。
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outCubic = Easing.out(Easing.cubic);
const material = Easing.bezier(0.4, 0, 0.2, 1);
const momentum = Easing.bezier(0.2, 0.1, 0, 1);
const SANS = '"Inter", "UI Sans SC", "Noto Sans SC", sans-serif';
const UI: React.CSSProperties = { fontFamily: SANS, fontOpticalSizing: "none" };
const HOS: React.CSSProperties = { fontFamily: '"UI Sans SC", "Noto Sans SC", sans-serif' };
const NOTO: React.CSSProperties = { fontFamily: '"Noto Sans SC", sans-serif' };

/** 逐字显示:进度 outCubic,T = 14 + 0.5×字数( 选中标签实测) */
const typed = (text: string, t: number) => {
  const chars = [...text];
  if (t < 0) return "";
  return chars.slice(0, Math.ceil(outCubic(Math.min(1, t / (14 + 0.5 * chars.length))) * chars.length)).join("");
};

// ─── 名牌(通知卡)────────────────────────────────────────────────────────

export const NotifTag: React.FC<{ at?: number; x: number; y: number; w?: number; avatar?: string; name: string; en?: string; title?: string; app?: string }> = ({
  at = 0,
  x,
  y,
  w = 640,
  avatar,
  name,
  en,
  title,
  app = "信息",
}) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < 0) return null;
  const s = interpolate(t, [0, 18], [0.12, 1], { ...clamp, easing: material });
  const o = interpolate(t, [0, 6], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, transform: `scale(${s})`, opacity: o, transformOrigin: "50% 50%" }}>
      <div style={{ borderRadius: 26, padding: "18px 24px 22px", background: "rgba(251,251,251,.96)", backdropFilter: "blur(24px)", boxShadow: SHADOW.screen }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, ...UI, fontSize: 20, color: "#8A8A8E" }}>
          <span style={{ width: 22, height: 22, borderRadius: 6, background: "#34C759" }} />
          <span>{app}</span>
          <span style={{ flex: 1 }} />
          <span>现在</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 14 }}>
          {avatar ? (
            <Img src={avatar} style={{ width: 88, height: 88, borderRadius: 44, objectFit: "cover", background: "#E9E9EC", flex: "none" }} />
          ) : (
            <span style={{ width: 88, height: 88, borderRadius: 44, background: "#C9CDD6", flex: "none" }} />
          )}
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 12, whiteSpace: "nowrap" }}>
              <span style={{ ...HOS, fontWeight: 500, fontSize: 40, color: "#0A0A0F" }}>{name}</span>
              {en ? <span style={{ ...UI, fontWeight: 300, fontSize: 26, color: "#8A8A8E" }}>{en}</span> : null}
            </div>
            {title ? <div style={{ ...NOTO, fontWeight: 400, fontSize: 30, color: "#0A0A0F", marginTop: 6, whiteSpace: "nowrap" }}>{title}</div> : null}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── 工牌 / 印章落下 ──────────────────────────────────────────────────────

/** 2f 放大虚影 → 从右上落下 10f(平移约 120px、scale 1.18→1、转角 4°→rotate、模糊 10→0);落定帧 = at + 12 */
export const BadgeDrop: React.FC<{ at?: number; x: number; y: number; w: number; rotate?: number; children: React.ReactNode; shadow?: string }> = ({
  at = 0,
  x,
  y,
  w,
  rotate = -4,
  children,
  shadow = "drop-shadow(-16px 31px 18px rgba(0,0,0,.40))",
}) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < 0) return null;
  const ghost = t < 2;
  const p = interpolate(t, [2, 12], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const s = ghost ? 1.18 : 1.18 - 0.18 * p;
  const dx = 85 * (1 - p);
  const dy = -85 * (1 - p);
  const r = rotate + 4 * (1 - p);
  const blur = ghost ? 10 : 10 * (1 - p);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: ghost ? 0.3 : 1, transform: `translate(${dx}px, ${dy}px) scale(${s}) rotate(${r}deg)`, filter: `${blur > 0.3 ? `blur(${blur.toFixed(1)}px) ` : ""}${shadow}` }}>
      {children}
    </div>
  );
};

// ─── 日历章节卡 ──────────────────────────────────────────────────────────

export type CalendarEvent = { from: number; to: number; title: string; en?: string; lines?: string[] };

/**
 * 日历章节卡(「一张章节卡的节拍」,@30):窗口从 Dock 长出 16f → 月份年份 +16f → 事件块擦出 +18f(16f outCubic)
 * → 标题逐字 +20f → 英文副题 +26f → 正文 bodyAt 起每行间隔 12f。搭完至少留 1 s 慢推再切(他搭完 0.3 s 就走,我们不学)。
 * 字:标题 UI Sans SC 500 50px #0866CD、英文副题 Inter 300 26、正文思源黑 400 28、月份 Inter 500 48。children 画在窗口内容区(放光标等)
 */
export const CalendarCard: React.FC<{
  at?: number;
  rect?: { x: number; y: number; w: number; h: number };
  month: string;
  year: string;
  days?: string[];
  today?: number;
  hours?: [number, number];
  event: CalendarEvent;
  bodyAt?: number;
  closeAt?: number;
  close?: CloseKind;
  children?: React.ReactNode;
}> = ({
  at = 0,
  rect = { x: 177, y: 91, w: 1564, h: 868 },
  month,
  year,
  days = ["Sun 1", "Mon 2", "Tue 3", "Wed 4", "Thu 5", "Fri 6", "Sat 7"],
  today = 2,
  hours = [9, 20],
  event,
  bodyAt,
  closeAt,
  close = "blur",
  children,
}) => {
  const f = useCurrentFrame();
  const t = f - at;
  const head = interpolate(t, [16, 26], [0, 1], { ...clamp, easing: outCubic });
  const wipe = interpolate(t, [18, 34], [0, 1], { ...clamp, easing: outCubic });
  const enIn = interpolate(t, [26, 34], [0, 1], clamp);
  const body0 = bodyAt ?? 40;
  const gridTop = 210;
  const rowH = (rect.h - gridTop - 30) / (hours[1] - hours[0]);
  const y = (h: number) => gridTop + (h - hours[0]) * rowH;
  const colW = (rect.w - 140) / days.length;
  return (
    <AppWindow x={rect.x} y={rect.y} w={rect.w} h={rect.h} at={at} open="dock" closeAt={closeAt} close={close} titlebar={false}>
      <div style={{ position: "absolute", inset: 0, ...UI, color: "#0A0A18" }}>
        {/* 工具栏:左三个小图标 + 中间视图切换 + 右搜索 */}
        <div style={{ position: "absolute", left: 36, top: 26, display: "flex", gap: 22 }}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ width: 26, height: 22, borderRadius: 5, border: "2px solid #8E8E93" }} />
          ))}
        </div>
        <div style={{ position: "absolute", left: "50%", top: 20, transform: "translateX(-50%)", display: "flex", gap: 4, padding: 4, borderRadius: 10, background: "#EDEDEF", fontSize: 22, fontWeight: 500 }}>
          {["Day", "Week", "Month", "Year"].map((v, i) => (
            <span key={v} style={{ padding: "4px 18px", borderRadius: 7, background: i === 0 ? "#FFFFFF" : "transparent", boxShadow: i === 0 ? "0 1px 2px rgba(0,0,0,.12)" : undefined, color: i === 0 ? "#0A0A18" : "#55575E" }}>
              {v}
            </span>
          ))}
        </div>
        <div style={{ position: "absolute", right: 36, top: 22, width: 260, height: 38, borderRadius: 10, background: "#EDEDEF", display: "flex", alignItems: "center", padding: "0 14px", gap: 10, fontSize: 20, color: "#9A9AA0" }}>
          <span style={{ width: 14, height: 14, borderRadius: 7, border: "2px solid #9A9AA0" }} />
          搜索
        </div>
        {/* 月份 + 年份 */}
        <div style={{ position: "absolute", left: 40, top: 84, fontSize: 48, fontWeight: 500, letterSpacing: -0.5, opacity: head, transform: `translateY(${(1 - head) * 14}px)` }}>
          {month} <span style={{ fontWeight: 400 }}>{year}</span>
        </div>
        {/* 星期行 */}
        <div style={{ position: "absolute", left: 140, right: 0, top: 158, display: "flex", fontSize: 22, color: "#3A3A44" }}>
          {days.map((d, i) => (
            <span key={d} style={{ width: colW, textAlign: "center", display: "flex", justifyContent: "center", alignItems: "center", gap: 6 }}>
              {i === today ? (
                <>
                  {d.split(" ")[0]}
                  <span style={{ width: 30, height: 30, borderRadius: 15, background: "#F2453D", color: "#FFF", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>{d.split(" ")[1]}</span>
                </>
              ) : (
                d
              )}
            </span>
          ))}
        </div>
        {/* 小时网格 */}
        {Array.from({ length: hours[1] - hours[0] + 1 }, (_, i) => hours[0] + i).map((h) => (
          <React.Fragment key={h}>
            <span style={{ position: "absolute", left: 40, top: y(h) - 12, fontSize: 20, fontWeight: 300, color: "#6E6E76" }}>{`${String(h).padStart(2, "0")}:00`}</span>
            <span style={{ position: "absolute", left: 130, right: 30, top: y(h), height: 1, background: "rgba(0,0,0,.08)" }} />
          </React.Fragment>
        ))}
        {/* 事件块:左 → 右擦出 */}
        <div style={{ position: "absolute", left: 140, right: 50, top: y(event.from) + 2, height: Math.max(y(event.to) - y(event.from) - 4, 18 + 64 + (event.en ? 40 : 0) + 22 + (event.lines?.length ?? 0) * 50 + 18), background: "#D2E7FA", borderRadius: 8, clipPath: `inset(0 ${((1 - wipe) * 100).toFixed(2)}% 0 0 round 8px)` }}>
          <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 6, borderRadius: 3, background: "#3B94F7" }} />
          <div style={{ position: "absolute", left: 36, top: 18 }}>
            <div style={{ ...HOS, fontWeight: 500, fontSize: 50, color: "#0866CD", whiteSpace: "nowrap", minHeight: 60 }}>{typed(event.title, t - 20)}</div>
            {event.en ? <div style={{ ...UI, fontWeight: 300, fontSize: 26, color: "#6C93C4", marginTop: 4, opacity: enIn, whiteSpace: "nowrap" }}>{event.en}</div> : null}
            <div style={{ marginTop: 22 }}>
              {(event.lines ?? []).map((l, i) => (
                <div key={l} style={{ ...NOTO, fontWeight: 400, fontSize: 28, color: "#0A0F22", marginTop: 10, whiteSpace: "nowrap", opacity: interpolate(t, [body0 + i * 12, body0 + i * 12 + 8], [0, 1], clamp), transform: `translateY(${interpolate(t, [body0 + i * 12, body0 + i * 12 + 8], [8, 0], { ...clamp, easing: outCubic })}px)` }}>
                  {l}
                </div>
              ))}
            </div>
          </div>
        </div>
        {children}
      </div>
    </AppWindow>
  );
};

// ─── 社交时间轴页 ────────────────────────────────────────────────────────

export type TimelineEntry = { year: string; day?: string; month?: string; photo?: string; caption?: string; place?: string; likes?: string };

/**
 * 社交时间轴页(实测):暗底 #171717(四角压到 #060606)、顶栏人名、每条一个年份大字 + 日月 + 照片卡 + 一句文案 + 点赞行。
 * stops = 在第 at 帧滚到第 index 条:momentum 缓动,时长按距离(850px ≈ 48f,3000px ≈ 70f),峰速 > 80px/f 加纵向运动模糊。
 * 起滚 = 年份 / 序数词开口前 6–12f,词尾前停稳。照片保持原色(在世人物不去色)
 */
export const TimelinePage: React.FC<{ name: string; entries: TimelineEntry[]; stops: { at: number; index: number }[]; entryH?: number; likesTag?: string }> = ({ name, entries, stops, entryH = 900, likesTag = "小普" }) => {
  const f = useCurrentFrame();
  const id = useId().replace(/:/g, "");
  // 当前滚动位置和速度
  let y = 0;
  let speed = 0;
  let cur = stops[0]?.index ?? 0;
  for (let i = 0; i < stops.length; i++) {
    const s = stops[i];
    const from = i === 0 ? s.index : stops[i - 1].index;
    const dist = Math.abs(s.index - from) * entryH;
    const dur = Math.round(40 + dist * 0.01);
    if (f >= s.at) {
      const p = momentum(Math.min(1, (f - s.at) / Math.max(1, dur)));
      const p1 = momentum(Math.min(1, (f + 1 - s.at) / Math.max(1, dur)));
      y = (from + (s.index - from) * p) * entryH;
      speed = Math.abs((p1 - p) * (s.index - from) * entryH);
      cur = p > 0.5 ? s.index : from;
    }
  }
  const mb = speed > 80 ? Math.min(14, (speed - 80) * 0.12) : 0;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 75% at 50% 50%, #171717 0%, #121212 70%, #0A0A0A 90%, #060606 100%)", overflow: "hidden" }}>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id={`mb${id}`}>
          <feGaussianBlur stdDeviation={`0 ${mb.toFixed(2)}`} />
        </filter>
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, transform: `translateY(${-y}px)`, filter: mb > 0.2 ? `url(#mb${id})` : undefined }}>
        {entries.map((e, i) => (
          <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 170 + i * entryH, height: entryH }}>
            <div style={{ position: "absolute", left: 470, top: 0, ...NOTO, fontWeight: 400, fontSize: 94, letterSpacing: 1.8, color: "#F2F2F2", transform: "scaleX(1.05)", transformOrigin: "0 0" }}>{e.year}</div>
            {e.day ? (
              <div style={{ position: "absolute", left: 470, top: 140, ...NOTO, color: "#E8E8E8", whiteSpace: "nowrap" }}>
                <span style={{ fontSize: 68 }}>{e.day}</span>
                <span style={{ fontSize: 42, marginLeft: 8 }}>{e.month}</span>
              </div>
            ) : null}
            {e.photo ? <Img src={e.photo} style={{ position: "absolute", left: 700, top: 150, width: 470, height: 470, objectFit: "cover", borderRadius: 6, maxWidth: "none" }} /> : null}
            {e.caption ? <div style={{ position: "absolute", left: 1200, top: 150, ...NOTO, fontSize: 38.7, color: "#D9DDD6", whiteSpace: "nowrap" }}>{e.caption}</div> : null}
            {e.place ? <div style={{ position: "absolute", left: 700, top: 640, ...NOTO, fontSize: 26, color: "#9AA19A" }}>{e.place}</div> : null}
            <div style={{ position: "absolute", left: 700, top: 690, width: 600, height: 56, borderRadius: 8, background: "rgba(255,255,255,.06)", display: "flex", alignItems: "center", gap: 12, padding: "0 18px", ...NOTO, fontSize: 28, color: "#C9CEC8" }}>
              <span style={{ fontSize: 30 }}>♡</span>
              {e.likes ?? `Dad、Mom、${likesTag}`}
            </div>
          </div>
        ))}
      </div>
      {/* 顶栏:返回 + 人名 + 当前年份小签 */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 110, background: "linear-gradient(#171717 70%, rgba(23,23,23,0))", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ position: "absolute", left: 250, top: 26, fontSize: 52, color: "#CFCFCF", fontWeight: 300 }}>‹</span>
        <span style={{ ...NOTO, fontWeight: 500, fontSize: 35, color: "#ECECEC", display: "inline-block", transform: "scaleX(1.1)" }}>{name}</span>
        <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 1, background: "rgba(255,255,255,.08)" }} />
        <span style={{ position: "absolute", left: 250, top: 104, ...NOTO, fontSize: 24, color: "#9AA19A" }}>{entries[cur]?.year}</span>
      </div>
    </AbsoluteFill>
  );
};

// ─── 节点图 / 产品树 ─────────────────────────────────────────────────────

export type NodeChild = { label: string; img: string };

/**
 * 节点图(组织树 414–440s):顶上人物卡 → 圆角连线(14f 画出)→ 蓝三角箭头 + 小圆点 → 产品方块逐个落位(错开 4f、各 12f,同一次揭示一起落定)。
 * 方块里必须有内容。cx = 树的中心 x,y = 人物卡顶,tileY = 方块顶
 */
export const NodeBoard: React.FC<{ at?: number; cx?: number; y?: number; tileY?: number; span?: number; root: { label: string; img: string; name?: string }; nodes: NodeChild[]; stagger?: number }> = ({
  at = 0,
  cx = 960,
  y = 60,
  tileY = 560,
  span = 1560,
  root,
  nodes,
  stagger = 4,
}) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < 0) return null;
  const cardW = 300;
  const cardH = 360;
  const rootIn = interpolate(t, [0, 12], [0, 1], { ...clamp, easing: outCubic });
  const line = interpolate(t, [12, 26], [0, 1], { ...clamp, easing: outCubic });
  const n = nodes.length;
  const xs = nodes.map((_, i) => cx - span / 2 + (span / n) * (i + 0.5));
  const y0 = y + cardH + 14;
  const yBus = y0 + 40;
  const yEnd = tileY - 36;
  const r = 28;
  const path = (x: number) => {
    if (Math.abs(x - cx) < 1) return `M ${cx} ${y0} L ${cx} ${yEnd}`;
    const dir = Math.sign(x - cx);
    return `M ${cx} ${y0} L ${cx} ${yBus - r} Q ${cx} ${yBus} ${cx + dir * r} ${yBus} L ${x - dir * r} ${yBus} Q ${x} ${yBus} ${x} ${yBus + r} L ${x} ${yEnd}`;
  };
  const tileW = Math.min(200, (span / n) * 0.82);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
        {xs.map((x, i) => {
          const len = Math.abs(x - cx) + (yEnd - y0) + 10;
          return <path key={i} d={path(x)} fill="none" stroke="#3A3A40" strokeWidth={2} strokeDasharray={len} strokeDashoffset={len * (1 - line)} strokeLinecap="round" />;
        })}
        <circle cx={cx} cy={y0} r={5 * rootIn} fill="#3A3A40" />
        {xs.map((x, i) => {
          const a = interpolate(t, [24 + i * stagger, 30 + i * stagger], [0, 1], { ...clamp, easing: outCubic });
          return (
            <g key={i} opacity={a}>
              <path d={`M ${x - 10} ${yEnd - 4} L ${x + 10} ${yEnd - 4} L ${x} ${yEnd + 12} Z`} fill="#3B94F7" />
              <circle cx={x} cy={yEnd + 22} r={4} fill="#3A3A40" />
            </g>
          );
        })}
      </svg>
      {/* 人物卡 */}
      <div style={{ position: "absolute", left: cx - cardW / 2, top: y, width: cardW, height: cardH, borderRadius: 20, background: "#FBFBFB", boxShadow: SHADOW.screen, overflow: "hidden", opacity: rootIn, transform: `scale(${0.9 + 0.1 * rootIn})` }}>
        <div style={{ height: 64, display: "flex", alignItems: "center", justifyContent: "center", ...UI, fontWeight: 500, fontSize: 34, color: "#0A0A18" }}>{root.label}</div>
        <Img src={root.img} style={{ width: cardW, height: cardH - 64 - (root.name ? 56 : 0), objectFit: "cover", maxWidth: "none", display: "block", background: "#EEF0F3" }} />
        {root.name ? <div style={{ height: 56, display: "flex", alignItems: "center", justifyContent: "center", ...HOS, fontWeight: 500, fontSize: 30, color: "#0A0A18", borderTop: "1px solid rgba(0,0,0,.06)" }}>{root.name}</div> : null}
      </div>
      {/* 产品方块 */}
      {nodes.map((c, i) => {
        const s0 = 26 + i * stagger;
        const p = interpolate(t, [s0, s0 + 12], [0, 1], { ...clamp, easing: outCubic });
        return (
          <div key={c.label} style={{ position: "absolute", left: xs[i] - tileW / 2, top: tileY, width: tileW, opacity: p, transform: `translateY(${(1 - p) * 18}px) scale(${0.86 + 0.14 * p})`, transformOrigin: "50% 0%" }}>
            <div style={{ borderRadius: 26, padding: 12, background: "rgba(236,236,238,.92)", boxShadow: SHADOW.screen }}>
              <div style={{ height: tileW - 24, borderRadius: 18, background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                <Img src={c.img} style={{ width: "82%", height: "82%", objectFit: "contain", maxWidth: "none" }} />
              </div>
              <div style={{ textAlign: "center", marginTop: 10, ...HOS, fontWeight: 500, fontSize: 28, color: "#1C1C1E", whiteSpace: "nowrap" }}>{c.label}</div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
