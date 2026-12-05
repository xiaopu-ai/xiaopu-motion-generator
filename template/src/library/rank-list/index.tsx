import React from "react";
import { Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { PhoneShell, StatusBar } from "../paper-desk-kit";

// =====================================================================
// rank-list · 手机榜单页
// 排名要画成看得懂的榜单界面,名次变化在页面里发生
// 。照 iOS 商店榜单的组件:大标题 + 分段控件 + 每行 = 名次 + 圆角图标 + 名字 + 一行小字。
// 名次数字固定在左列(名次 = 位置),行在动:mover 那一行被「拿起来」往上超车,经过的行各往下让一格;落定后染一层蓝。
// 只有 clear 的行是清楚的;其余行景深虚化当上下文(不写真实 App,否则就是编排名)。
// 🔴 合规(投不了 DOU+ 的根因之一):不画「获取 / 下载 / 打开」按钮,不画地区标签(「美国」)。
// 屏幕坐标 = paper-desk-kit PhoneShell 的 710×1520。
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const inOut = Easing.inOut(Easing.cubic);
const UIF = '"Inter", "UI Sans SC", "Noto Sans SC", sans-serif';
const sstep = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

/** 一行:icon = staticFile 路径 / 节点(清楚的行用);tile + glyph = 代码画的通用图标(上下文行默认用这个,低饱和) */
export type RankRow = { key: string; name: string; sub?: string; icon?: string | React.ReactNode; tile?: [string, string]; glyph?: "ring" | "dot" | "bar"; clear?: boolean };
/** mover 的位置关键帧(名次,1 = 第一);相邻两帧之间 inOut 缓动,只往上走 */
export type RankKey = { at: number; pos: number };

export const RANK_ROW_H = 160;
const ROW0 = 372;
const LIT_FRAMES = 10;

/** 排期用:mover 最后一个关键帧 + 落定染色 + hold */
export const rankListDuration = (keys: RankKey[], hold = 30) => Math.max(0, ...keys.map((k) => k.at)) + LIT_FRAMES + hold;

/** mover 在 f 帧的名次(小数) */
export const rankPos = (f: number, keys: RankKey[]) => {
  if (!keys.length) return 0;
  if (f <= keys[0].at) return keys[0].pos;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (f <= b.at) return a.pos + (b.pos - a.pos) * inOut(interpolate(f, [a.at, b.at], [0, 1], clamp));
  }
  return keys[keys.length - 1].pos;
};

const DEFAULT_TILES: [string, string][] = [
  ["#7FB2E6", "#3F78C8"],
  ["#7CCBB9", "#2F9384"],
  ["#AEB6C1", "#6C7683"],
  ["#9DD08F", "#4E9A5B"],
  ["#86C9EE", "#3B94F7"],
  ["#C9D3DE", "#8D99A8"],
];
const GLYPHS: RankRow["glyph"][] = ["ring", "dot", "bar"];

const Glyph: React.FC<{ kind: RankRow["glyph"] }> = ({ kind }) => {
  if (kind === "ring") return <div style={{ width: 52, height: 52, borderRadius: "50%", border: "9px solid rgba(255,255,255,.85)", boxSizing: "border-box" }} />;
  if (kind === "dot") return <div style={{ width: 46, height: 46, borderRadius: 14, background: "rgba(255,255,255,.85)", transform: "rotate(45deg)" }} />;
  return <div style={{ width: 60, height: 16, borderRadius: 8, background: "rgba(255,255,255,.85)", boxShadow: "0 -22px 0 rgba(255,255,255,.6)" }} />;
};

const RowIcon: React.FC<{ r: RankRow; i: number }> = ({ r, i }) => {
  const box: React.CSSProperties = { position: "absolute", left: 96, top: 21, width: 118, height: 118, borderRadius: 27, overflow: "hidden", display: "grid", placeItems: "center" };
  if (r.icon != null)
    return (
      <div style={{ ...box, background: "#fff", boxShadow: "inset 0 0 0 1.5px rgba(0,0,0,.08)" }}>
        {typeof r.icon === "string" ? <Img src={staticFile(r.icon)} style={{ width: "100%", height: "100%", maxWidth: "none" }} /> : r.icon}
      </div>
    );
  const g = r.tile ?? DEFAULT_TILES[i % DEFAULT_TILES.length];
  return (
    <div style={{ ...box, background: `linear-gradient(145deg, ${g[0]}, ${g[1]})` }}>
      <Glyph kind={r.glyph ?? GLYPHS[i % GLYPHS.length]} />
    </div>
  );
};

const RowBody: React.FC<{ r: RankRow; i: number }> = ({ r, i }) => (
  <>
    <RowIcon r={r} i={i} />
    <div style={{ position: "absolute", left: 238, top: r.sub ? 38 : 58, right: 30, fontFamily: UIF, fontWeight: 600, fontSize: 44, lineHeight: 1, color: "#0B0B0D", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.name}</div>
    {r.sub ? <div style={{ position: "absolute", left: 238, top: 94, fontFamily: UIF, fontWeight: 400, fontSize: 29, lineHeight: 1, color: "#8A8A8F", whiteSpace: "nowrap" }}>{r.sub}</div> : null}
  </>
);
const Sep: React.FC = () => <div style={{ position: "absolute", left: 230, right: 0, bottom: 0, height: 1.5, background: "#E4E4E9" }} />;

/**
 * 榜单页面(710×1520)。rows 按「开场名次」排好(rows[0] = 第 1);mover = 被拿起来超车的那一行的 key + 名次关键帧。
 * 经过的行往下让一格(sstep),mover 起点以下的行不动。显示 visible 行(默认 8)。
 */
export const RankListScreen: React.FC<{
  rows: RankRow[];
  mover?: { key: string; keys: RankKey[] };
  title?: string;
  /** 分段控件;null = 不画 */
  tabs?: [string, string] | null;
  activeTab?: 0 | 1;
  back?: string;
  visible?: number;
  /** 导航 / 返回的蓝 */
  accent?: string;
  /** 落定后那一行染的颜色 r,g,b */
  litRgb?: string;
}> = ({ rows, mover, title = "排行榜", tabs = ["付费 App", "免费 App"], activeTab = 1, back = "App", visible = 8, accent = "#0A7AFF", litRgb = "59,148,247" }) => {
  const f = useCurrentFrame();
  const rowY = (pos: number) => ROW0 + (pos - 1) * RANK_ROW_H;
  const mIdx = mover ? rows.findIndex((r) => r.key === mover.key) : -1;
  const mStart = mIdx + 1;
  const mP = mover ? rankPos(f, mover.keys) : 0;
  const posOf = (i: number) => {
    if (i === mIdx) return mP;
    const b = i + 1;
    return mover && b < mStart ? b + sstep(b + 1 - mP) : b;
  };
  const k0 = mover?.keys[0]?.at ?? 0;
  const k1 = mover?.keys[mover.keys.length - 1]?.at ?? 0;
  const lift = mover ? interpolate(f, [k0 - 4, k0 + 2, k1, k1 + 8], [0, 1, 1, 0], clamp) : 0;
  const lit = mover ? interpolate(f, [k1 - 2, k1 + 8], [0, 1], { ...clamp, easing: inOut }) : 0;
  const baseBlur = (pos: number) => 6 + Math.max(0, pos - 2) * 0.9;
  const clearPos = rows.map((r, i) => (r.clear || i === mIdx ? posOf(i) : null)).filter((p): p is number => p != null);
  const rankBlur = (n: number) => {
    const near = clearPos.length ? Math.min(...clearPos.map((p) => Math.abs(n - p))) : 9;
    return baseBlur(n) * Math.min(1, near / 0.6);
  };
  return (
    <div style={{ position: "absolute", inset: 0, background: "#FFFFFF", fontFamily: UIF, fontOpticalSizing: "none" }}>
      <StatusBar />
      <div style={{ position: "absolute", left: 22, top: 118, display: "flex", alignItems: "center", gap: 4, color: accent, fontSize: 34, fontWeight: 400 }}>
        <svg width={22} height={36} viewBox="0 0 22 36">
          <path d="M18 3 L4 18 L18 33" fill="none" stroke={accent} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>{back}</span>
      </div>
      <div style={{ position: "absolute", left: 36, top: 178, fontWeight: 700, fontSize: 74, lineHeight: 1, color: "#0B0B0D", letterSpacing: 1 }}>{title}</div>
      {tabs ? (
        <div style={{ position: "absolute", left: 36, right: 36, top: 282, height: 64, borderRadius: 18, background: "#EEEEF2" }}>
          <div style={{ position: "absolute", left: activeTab ? "50%" : 4, right: activeTab ? 4 : "50%", top: 4, bottom: 4, borderRadius: 14, background: "#FFFFFF", boxShadow: "0 3px 8px rgba(0,0,0,.12), 0 0 0 .5px rgba(0,0,0,.04)" }} />
          {tabs.map((t, i) => (
            <div key={t} style={{ position: "absolute", left: i ? "50%" : 0, width: "50%", top: 0, bottom: 0, display: "grid", placeItems: "center", fontSize: 30, fontWeight: i === activeTab ? 700 : 500, color: i === activeTab ? "#0B0B0D" : "#3C3C43" }}>
              {t}
            </div>
          ))}
        </div>
      ) : null}
      <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
        {/* 名次:固定在左列;那一格上有清楚的行就对焦,否则跟着景深虚掉 */}
        {Array.from({ length: visible }, (_, j) => j + 1).map((n) => {
          const b = rankBlur(n);
          return (
            <div key={n} style={{ position: "absolute", left: 18, width: 70, top: rowY(n), height: RANK_ROW_H, display: "grid", placeItems: "center", fontWeight: 700, fontSize: 44, color: "#0B0B0D", filter: b > 0.2 ? `blur(${b.toFixed(2)}px)` : undefined }}>
              {n}
            </div>
          );
        })}
        {rows.map((r, i) => {
          if (i === mIdx || r.clear) return null;
          const p = posOf(i);
          if (p > visible + 0.5) return null;
          return (
            <div key={r.key} style={{ position: "absolute", left: 0, top: rowY(p), width: 710, height: RANK_ROW_H, filter: `blur(${Math.max(4.5, baseBlur(p)).toFixed(2)}px)` }}>
              <RowBody r={r} i={i} />
              <Sep />
            </div>
          );
        })}
        {rows.map((r, i) => {
          if (!(r.clear || i === mIdx)) return null;
          const isM = i === mIdx;
          const p = posOf(i);
          const lf = isM ? lift : 0;
          const lt = isM ? lit : 0;
          return (
            <div key={r.key} style={{ position: "absolute", left: 0, top: rowY(p), width: 710, height: RANK_ROW_H, zIndex: isM ? 6 : 5, transform: lf > 0 ? `scale(${(1 + 0.03 * lf).toFixed(4)})` : undefined, transformOrigin: "50% 50%" }}>
              <div
                style={{
                  position: "absolute",
                  inset: "4px 10px",
                  borderRadius: 26,
                  background: lt > 0 ? `rgba(${litRgb},${(0.11 * lt).toFixed(3)})` : lf > 0 ? "#FFFFFF" : "transparent",
                  boxShadow: lf > 0 ? `0 ${(18 * lf).toFixed(1)}px ${(36 * lf).toFixed(1)}px rgba(20,30,50,${(0.18 * lf).toFixed(3)})` : undefined,
                }}
              />
              <RowBody r={r} i={i} />
              {lf < 0.5 && lt < 0.5 ? <Sep /> : null}
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 220, right: 220, bottom: 18, height: 10, borderRadius: 5, background: "#111" }} />
    </div>
  );
};

/** 装进真实手机样机(paper-desk-kit PhoneShell)的榜单;x / y = 样机左上角,width = 样机宽 */
export const RankList: React.FC<React.ComponentProps<typeof RankListScreen> & { x: number; y: number; width: number; rotate?: number }> = ({ x, y, width, rotate = 0, ...screen }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: rotate ? `rotate(${rotate}deg)` : undefined }}>
    <PhoneShell width={width}>
      <RankListScreen {...screen} />
    </PhoneShell>
  </div>
);
