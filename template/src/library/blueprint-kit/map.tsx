import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { COVER_SHADOW } from "../cover-kit";
import { InkBlock, InkLine, PRINT_FRAMES, Term, fiberUrl, gridBackground, printIn } from "./ink";
import { BP_FONT, INK, alpha, bpText, clamp, outCubic, useBP } from "./theme";

// =====================================================================
// blueprint-kit · 速查图(原 G.tsx SummaryMap + StyleFrames SF5 + Cover.tsx MiniMap + 期号章)
// 片尾:整张图收成一页速查图——中间一块油墨块(主角),几组编号词条围着它,虚墨线连过去;
// 按口播一组组亮起(其余压到 38%)。封面用 MiniMap:左右两列对称夹住中心块。
// =====================================================================

// ─── 词条前面的小图(线描 / 色块,每个部件一个)──────────────────────────────────────
export type MapGlyphKind = "tiles" | "slip" | "draft" | "bars" | "grid" | "gridBlue" | "blocks" | "file" | "laptop" | "channels" | "app";
export const MapGlyph: React.FC<{ kind: MapGlyphKind }> = ({ kind }) => {
  const c = useBP();
  switch (kind) {
    case "tiles":
      return (
        <div style={{ display: "flex", gap: 4 }}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ width: 20, height: 30, background: i % 2 ? c.accent : c.ink, borderRadius: 2 }} />
          ))}
        </div>
      );
    case "slip":
      return (
        <div style={{ width: 70, height: 34, background: c.slip, boxShadow: "-3px 5px 6px rgba(0,0,0,.22)", transform: "rotate(-3deg)", padding: "8px 8px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ height: 5, width: 46, background: c.ink, opacity: 0.7 }} />
          <span style={{ height: 5, width: 32, background: c.ink, opacity: 0.7 }} />
        </div>
      );
    case "draft":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
          {[66, 50, 60].map((w, i) => (
            <span key={i} style={{ width: w, height: 6, background: c.draft, borderRadius: 3 }} />
          ))}
        </div>
      );
    case "bars":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {[30, 64, 12].map((w, i) => (
            <span key={i} style={{ width: w, height: 8, background: i === 1 ? c.ink : alpha(c.ink, 0.35) }} />
          ))}
        </div>
      );
    case "grid":
      return (
        <div style={{ fontFamily: BP_FONT.mono, fontSize: 12, lineHeight: "14px", color: alpha(c.ink, 0.75), whiteSpace: "nowrap" }}>
          +.21 −.44
          <br />
          −.07 +.38
          <br />
          +.15 −.29
        </div>
      );
    case "gridBlue":
      return (
        <div style={{ fontFamily: BP_FONT.mono, fontSize: 12, lineHeight: "14px", color: alpha(c.ink, 0.75), whiteSpace: "nowrap" }}>
          +.21 <b style={{ color: c.accent }}>−.40</b>
          <br />
          <b style={{ color: c.accent }}>+.09 +.33</b>
          <br />
          +.15 −.29
        </div>
      );
    case "blocks":
      return (
        <div style={{ display: "flex", alignItems: "flex-end", gap: 6 }}>
          <span style={{ width: 46, height: 36, background: c.ink, borderRadius: 2 }} />
          <span style={{ width: 18, height: 14, background: c.ink, borderRadius: 2 }} />
        </div>
      );
    case "file":
      return (
        <svg width={40} height={46} viewBox="0 0 40 46">
          <path d="M3 2 H26 L37 13 V44 H3 Z" fill={c.ink} />
          <path d="M26 2 V13 H37" fill="none" stroke={c.paper} strokeWidth={2.5} />
        </svg>
      );
    case "laptop":
      return (
        <svg width={72} height={46} viewBox="0 0 72 46">
          <rect x={10} y={2} width={52} height={34} rx={3} fill={c.ink} />
          <rect x={14} y={6} width={44} height={26} fill={c.slip} />
          <path d="M30 10 H40 L45 15 V28 H30 Z" fill={c.ink} />
          <path d="M2 38 H70 L66 44 H6 Z" fill={c.ink} />
        </svg>
      );
    case "channels":
      return (
        <svg width={76} height={34} viewBox="0 0 76 34" fill="none" stroke={c.ink} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <rect x={2} y={6} width={20} height={20} rx={2} />
          <circle cx={9} cy={13} r={2.4} />
          <path d="M4 24 l6 -6 l5 4 l5 -5" />
          <path d="M31 11 v12 M36 6 v22 M41 13 v8" />
          <rect x={52} y={6} width={22} height={20} rx={2} />
          <path d="M60 11 l7 5 l-7 5 z" fill={c.ink} />
        </svg>
      );
    case "app":
      return (
        <div style={{ width: 68, height: 46, background: "#FFF", borderRadius: 6, boxShadow: "-3px 5px 6px rgba(0,0,0,.22)", overflow: "hidden" }}>
          <div style={{ height: 11, background: "#F2F2F2", display: "flex", gap: 3, padding: "3.5px 5px" }}>
            {["#FF5F57", "#FEBC2E", "#28C840"].map((k) => (
              <span key={k} style={{ width: 4, height: 4, borderRadius: 2, background: k }} />
            ))}
          </div>
          <div style={{ margin: "6px 7px 0", display: "flex", gap: 4 }}>
            <span style={{ width: 22, height: 22, background: c.accent, borderRadius: 3 }} />
            <span style={{ flex: 1, height: 22, background: alpha(c.ink, 0.15), borderRadius: 3 }} />
          </div>
        </div>
      );
  }
};

// ─── 一组 / 一行 ─────────────────────────────────────────────────────────────
export type MapItem = { num: string; zh: string; en?: string; glyph?: MapGlyphKind | React.ReactNode };
/** 一行:小图 + 编号 + 中文(思源宋 900 压 .86)+ 英文缩写 */
export const MapRow: React.FC<MapItem & { style?: React.CSSProperties }> = ({ num, zh, en, glyph, style }) => {
  const c = useBP();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, mixBlendMode: "multiply", ...style }}>
      <div style={{ width: 76, height: 50, position: "relative", flex: "none", display: "flex", alignItems: "center" }}>{typeof glyph === "string" ? <MapGlyph kind={glyph as MapGlyphKind} /> : glyph}</div>
      <span style={{ fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: 21, color: c.accent, width: 30 }}>{num}</span>
      <span style={{ fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: 42, color: c.ink, transform: "scaleX(.86)", transformOrigin: "0 50%", whiteSpace: "nowrap", filter: INK.edge }}>{zh}</span>
      {en ? <span style={{ fontFamily: BP_FONT.mono, fontWeight: 700, fontSize: 20, color: c.ink, marginLeft: -14 }}>{en}</span> : null}
    </div>
  );
};
/** 一组:灰色小标题 + 若干行(row = 横排) */
export const MapGroup: React.FC<{ x: number; y: number; title: string; children: React.ReactNode; row?: boolean; style?: React.CSSProperties }> = ({ x, y, title, children, row, style }) => {
  const c = useBP();
  return (
    <div style={{ position: "absolute", left: x, top: y, ...style }}>
      <div style={{ ...bpText(26, 500, alpha(c.ink, 0.55)), letterSpacing: 2, marginBottom: 16, mixBlendMode: "multiply" }}>{title}</div>
      <div style={{ display: "flex", flexDirection: row ? "row" : "column", gap: row ? 56 : 22 }}>{children}</div>
    </div>
  );
};

// ─── 速查图 ──────────────────────────────────────────────────────────────────
export type MapGroupSpec = {
  id: string;
  title: string;
  /** 组的左上角(屏幕坐标) */
  x: number;
  y: number;
  row?: boolean;
  items: MapItem[];
  /** 虚墨线从中心块连到这一点(一般是组标题旁边);不给 = 不连 */
  link?: [number, number];
  /** 口播念到这组的帧:这组亮,其余压到 dim */
  litAt?: number;
};
export type MapCenter = { x: number; y: number; w?: number; h?: number; label?: string; num?: string; zh: string; size?: number };

/** 每印一行的间隔帧 */
export const MAP_STEP = 4;
/** 排期用:从 at 起到最后一行印完的帧数 */
export const summaryMapDuration = (groups: MapGroupSpec[], step = MAP_STEP) => groups.reduce((n, g) => n + g.items.length, 0) * step + PRINT_FRAMES + 1;

/**
 * 速查图:at 起中心块先印(at − 2),然后按 groups 的顺序一行行印出(每行 step 帧),第 i 组的连线跟第 i 行一起画出;
 * 念到某组(litAt)时这组亮、其余压到 dim;litAll 之后全部亮回来(不给 = 最后一组念完一直按组亮)。
 * at 不给 = 静态全图(风格帧 / 封面 / 拉远后的定格)。
 */
export const SummaryMap: React.FC<{ groups: MapGroupSpec[]; center: MapCenter; at?: number; step?: number; litAll?: number; dim?: number; style?: React.CSSProperties }> = ({ groups, center, at, step = MAP_STEP, litAll, dim = 0.38, style }) => {
  const f = useCurrentFrame();
  const still = at == null;
  const base = at ?? -999;
  const bw = center.w ?? 350;
  const bh = center.h ?? 220;
  const bx = center.x - bw / 2;
  const by = center.y - bh / 2;
  // 组亮 / 暗
  const lits = groups.filter((g) => g.litAt != null).sort((a, b) => a.litAt! - b.litAt!);
  const first = lits[0]?.litAt;
  const litOf = (g: MapGroupSpec) => {
    if (first == null || f < first || (litAll != null && f >= litAll)) return 1;
    let cur = lits[0].id;
    for (const l of lits) if (f >= l.litAt!) cur = l.id;
    return cur === g.id ? 1 : dim;
  };
  const rowStyle = (k: number): React.CSSProperties => {
    if (still) return {};
    const s = printIn(f, base + k * step);
    return s.visible ? { ...s.style, transformOrigin: "0 50%" } : { opacity: 0 };
  };
  const link = (p: [number, number], k: number, key: string) => {
    const cx = center.x;
    const cy = center.y;
    const dx = p[0] - cx;
    const dy = p[1] - cy;
    const s = Math.min(Math.abs((bw / 2 + 10) / (dx || 1e-6)), Math.abs((bh / 2 + 10) / (dy || 1e-6)));
    const pr = still ? 1 : interpolate(f, [base + k * step, base + k * step + 10], [0, 1], { ...clamp, easing: outCubic });
    return <InkLine key={key} d={`M ${cx + dx * s} ${cy + dy * s} L ${p[0]} ${p[1]}`} width={2.4} opacity={0.32 * pr} dash="2 9" />;
  };
  let k = 0;
  const blk = still ? { visible: true, style: {} as React.CSSProperties } : printIn(f, base - 2);
  return (
    <AbsoluteFill style={style}>
      {groups.map((g, i) => (g.link ? link(g.link, i + 1, `l${g.id}`) : null))}
      {groups.map((g) => (
        <MapGroup key={g.id} x={g.x} y={g.y} title={g.title} row={g.row} style={{ opacity: litOf(g) }}>
          {g.items.map((it) => (
            <MapRow key={it.num} {...it} style={rowStyle(++k)} />
          ))}
        </MapGroup>
      ))}
      {blk.visible ? (
        <div style={{ position: "absolute", inset: 0, transformOrigin: `${center.x}px ${center.y}px`, ...blk.style }}>
          <InkBlock x={bx} y={by} w={bw} h={bh} label={center.label} />
          <Term x={center.x} y={by + bh + 17} num={center.num} zh={center.zh} size={center.size ?? 42} align="center" />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ─── 封面用:小速查图(中心块 + 左右两列对称)───────────────────────────────────────
/** 一个编号词条(印在纸上,封面 / 小图用) */
export const MapChip: React.FC<{ num: string; zh: string; en?: string; size: number; dim?: boolean }> = ({ num, zh, en, size, dim }) => {
  const c = useBP();
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: size * 0.22, mixBlendMode: "multiply", opacity: dim ? 0.55 : 1, whiteSpace: "nowrap" }}>
      <span style={{ fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: size * 0.48, color: c.accent }}>{num}</span>
      <span style={{ fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: size, color: c.ink, transform: "scaleX(.88)", transformOrigin: "0 50%", display: "inline-block", filter: INK.edge }}>{zh}</span>
      {en ? <span style={{ fontFamily: BP_FONT.mono, fontWeight: 700, fontSize: size * 0.46, color: c.ink, marginLeft: -size * 0.12 }}>{en}</span> : null}
    </div>
  );
};

/**
 * 小速查图:terms[0] = 中心块下面的词(主角),其余平分成左右两列(左列右对齐、右列左对齐)对称夹住中心块,
 * 墨线从块的左右两边(出发点按行均匀分布)连到每个词条。
 * w × h = 所在那张纸的尺寸;s = 整体缩放
 */
export const MiniMap: React.FC<{ terms: MapItem[]; w: number; h: number; s?: number; label?: string }> = ({ terms, w, h, s = 1, label }) => {
  const rest = terms.slice(1);
  const half = Math.ceil(rest.length / 2);
  const left = rest.slice(0, half);
  const right = rest.slice(half);
  const n = Math.max(2, half);
  const cx = w / 2;
  const cy = h * 0.47;
  const bw = 210 * s;
  const bh = 136 * s;
  const gap = 0.15 * w;
  const xL = cx - bw / 2 - gap;
  const xR = cx + bw / 2 + gap;
  const rowH = (h * 0.8) / (n - 1);
  const colY = (i: number) => h * 0.07 + i * rowH;
  const portY = (i: number) => cy - bh * 0.36 + (i * bh * 0.72) / (n - 1);
  const size = 30 * s;
  const line = (x0: number, y0: number, x1: number, y1: number, key: string) => (
    <React.Fragment key={key}>
      <InkLine d={`M ${x0} ${y0} C ${(x0 + x1) / 2} ${y0}, ${(x0 + x1) / 2} ${y1}, ${x1} ${y1}`} width={2.6} opacity={0.72} />
      <MiniDot x={x1} y={y1} />
    </React.Fragment>
  );
  return (
    <>
      {left.map((_, i) => line(cx - bw / 2 - 4, portY(i), xL + 46, colY(i), `l${i}`))}
      {right.map((_, i) => line(cx + bw / 2 + 4, portY(i), xR - 46, colY(i), `r${i}`))}
      {left.map((t, i) => (
        <div key={t.num} style={{ position: "absolute", left: xL + 26, top: colY(i), transform: "translate(-100%, -50%)" }}>
          <MapChip num={t.num} zh={t.zh} en={t.en} size={size} />
        </div>
      ))}
      {right.map((t, i) => (
        <div key={t.num} style={{ position: "absolute", left: xR - 26, top: colY(i), transform: "translateY(-50%)" }}>
          <MapChip num={t.num} zh={t.zh} en={t.en} size={size} />
        </div>
      ))}
      <InkBlock x={cx - bw / 2} y={cy - bh / 2} w={bw} h={bh} label={label} />
      <div style={{ position: "absolute", left: cx, top: cy + bh / 2 + 12 * s, transform: "translateX(-50%)" }}>
        <MapChip num={terms[0].num} zh={terms[0].zh} en={terms[0].en} size={26 * s} />
      </div>
    </>
  );
};
const MiniDot: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const c = useBP();
  return <div style={{ position: "absolute", left: x - 5, top: y - 5, width: 10, height: 10, borderRadius: 5, background: c.ink, mixBlendMode: "multiply" }} />;
};

/** 一张网格纸(封面上斜放的那张,带纸纤维和投影);children 画在纸上 */
export const GridSheet: React.FC<{ w: number; h: number; cell?: number; shadow?: string; children?: React.ReactNode; style?: React.CSSProperties }> = ({ w, h, cell = 48, shadow = COVER_SHADOW, children, style }) => {
  const c = useBP();
  return (
    <div style={{ position: "absolute", width: w, height: h, filter: shadow, ...style }}>
      <div style={{ position: "absolute", inset: 0, background: `${gridBackground(cell)}, ${c.paper}` }} />
      <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${fiberUrl()})`, backgroundSize: "1920px 1080px", mixBlendMode: "multiply", opacity: 0.9 }} />
      <div style={{ position: "absolute", inset: 0 }}>{children}</div>
    </div>
  );
};

// ─── 期号章:结束语说完,和落幕重击同一帧盖下 ──────────────────────────────────────
/** 盖章用的帧数(land − 5 起,land 落定) */
export const ISSUE_STAMP_FRAMES = 5;
export const issueStampDuration = () => ISSUE_STAMP_FRAMES;
/** 系列期号章(强调色双框 + 系列名 + 期号);land = 落定帧(= 落幕重击 / 配乐截停那一帧) */
export const IssueStamp: React.FC<{ land: number; series: string; num: string; cx?: number; cy?: number; size?: number; rot?: number; color?: string }> = ({ land, series, num, cx = 1676, cy = 868, size = 176, rot = -7, color }) => {
  const f = useCurrentFrame();
  const c = useBP();
  if (f < land - ISSUE_STAMP_FRAMES) return null;
  const p = interpolate(f, [land - ISSUE_STAMP_FRAMES, land], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const ink = color ?? c.accent;
  const k = size / 176;
  return (
    <div style={{ position: "absolute", left: cx - size / 2, top: cy - size / 2, width: size, height: size, transform: `rotate(${rot}deg) scale(${(1 + (1 - p) * 0.35).toFixed(3)})`, opacity: Math.min(1, p * 1.6), mixBlendMode: "multiply", filter: INK.edge }}>
      <div style={{ position: "absolute", inset: 0, border: `${6 * k}px solid ${ink}`, borderRadius: 10 * k }} />
      <div style={{ position: "absolute", inset: 11 * k, border: `${2 * k}px solid ${ink}`, borderRadius: 6 * k }} />
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4 * k, color: ink }}>
        <span style={{ fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: 40 * k, transform: "scaleX(.9)", whiteSpace: "nowrap", letterSpacing: 1 }}>{series}</span>
        <span style={{ fontFamily: '"Bebas Neue"', fontSize: 66 * k, lineHeight: 0.9, letterSpacing: 2 }}>{num}</span>
      </div>
    </div>
  );
};
