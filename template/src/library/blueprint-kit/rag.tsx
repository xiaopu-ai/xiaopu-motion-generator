import React from "react";
// rag.tsx · RAG / 知识库讲解部件:九步流程条、知识库柜子、切块纸条、向量点图、油墨表格、推荐清单
import { useCurrentFrame } from "remotion";
import { BP_FONT, INK, alpha, useBP } from "./theme";
import { printIn } from "./ink";

// =====================================================================
// (RAG)新部件:流水线九格、知识库柜、资料纸条(块)、向量点阵、推荐清单
// 坐标都是所在区域的 1920×1080;印在纸上的(paper 层)不带投影
// =====================================================================

export type CellState = "now" | "done" | "todo";
export type Cell = { num: string; zh: string; state: CellState; inserted?: boolean };

/** 原生 RAG 九格 */
export const NINE: { num: string; zh: string }[] = [
  { num: "①", zh: "知识结构" },
  { num: "②", zh: "解析清洗" },
  { num: "③", zh: "切块" },
  { num: "④", zh: "向量化" },
  { num: "⑤", zh: "入库" },
  { num: "⑥", zh: "提问" },
  { num: "⑦", zh: "检索" },
  { num: "⑧", zh: "拼接" },
  { num: "⑨", zh: "生成" },
];

/** 流水线:一排墨线方框,离线 / 在线中间一道竖线;now = 实心油墨反白,done = 墨线,todo = 虚线 40%;inserted = 演进插入的蓝格 */
export const Pipeline: React.FC<{ x: number; y: number; cells: Cell[]; cw?: number; ch?: number; gap?: number; split?: number; size?: number; labels?: boolean }> = ({ x, y, cells, cw = 168, ch = 112, gap = 34, split = 5, size = 34, labels = true }) => {
  const c = useBP();
  let cx = 0;
  const pos = cells.map((_, i) => {
    const left = cx;
    cx += cw + gap + (i === split - 1 ? gap * 1.6 : 0);
    return left;
  });
  const splitX = pos[split - 1] + cw + gap * 1.3;
  return (
    <div style={{ position: "absolute", left: x, top: y }}>
      {labels ? (
        <>
          <div style={{ position: "absolute", left: 0, top: -64, fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: 36, transform: "scaleX(.86)", transformOrigin: "0 50%", color: c.ink, mixBlendMode: "multiply", filter: INK.edge, whiteSpace: "nowrap" }}>离线 · 建库</div>
          <div style={{ position: "absolute", left: splitX + gap * 0.9, top: -64, fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: 36, transform: "scaleX(.86)", transformOrigin: "0 50%", color: c.ink, mixBlendMode: "multiply", filter: INK.edge, whiteSpace: "nowrap" }}>在线 · 作答</div>
          <div style={{ position: "absolute", left: splitX, top: -70, width: 0, height: ch + 100, borderLeft: `4px solid ${c.ink}`, mixBlendMode: "multiply", filter: INK.edge }} />
        </>
      ) : null}
      {cells.map((cell, i) => {
        const blue = cell.inserted;
        const col = blue ? c.accent : c.ink;
        const now = cell.state === "now";
        const todo = cell.state === "todo";
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: pos[i], top: 0, width: cw, height: ch, opacity: todo ? 0.4 : 1, mixBlendMode: "multiply" }}>
              <div style={{ position: "absolute", inset: 0, borderRadius: 10, border: now ? "none" : `${blue ? 5 : 5}px ${todo ? "dashed" : "solid"} ${col}`, background: now ? col : "transparent", filter: now ? INK.solid : INK.edge }} />
              <div style={{ position: "absolute", left: 14, top: 10, fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: size * 0.62, color: now ? c.paper : c.accent }}>{cell.num}</div>
              <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", paddingTop: 18, fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: size, transform: "scaleX(.86)", color: now ? c.paper : col, whiteSpace: "nowrap" }}>{cell.zh}</div>
            </div>
            {i < cells.length - 1 && i !== split - 1 ? (
              <svg style={{ position: "absolute", left: pos[i] + cw + 4, top: ch / 2 - 10, overflow: "visible", mixBlendMode: "multiply" }} width={gap - 8} height={20}>
                <path d={`M0 10 L${gap - 12} 10 M${gap - 20} 3 L${gap - 12} 10 L${gap - 20} 17`} stroke={alpha(c.ink, todo || cells[i + 1].state === "todo" ? 0.4 : 1)} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" filter={INK.line} />
              </svg>
            ) : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** 档案柜(油墨印的正视图):三层抽屉线 + 柜门标签 */
export const Cabinet: React.FC<{ x: number; y: number; w?: number; h?: number; label: string; sub?: string; dim?: number; lit?: boolean }> = ({ x, y, w = 300, h = 380, label, sub, dim = 1, lit }) => {
  const c = useBP();
  const col = lit ? c.accent : c.ink;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: dim, mixBlendMode: "multiply" }}>
      <div style={{ position: "absolute", inset: 0, border: `7px solid ${col}`, borderRadius: 10, filter: INK.edge }} />
      {[1, 2].map((k) => (
        <div key={k} style={{ position: "absolute", left: 0, right: 0, top: (h * k) / 3, borderTop: `5px solid ${col}`, filter: INK.edge }} />
      ))}
      {[1, 2].map((k) => (
        <div key={k} style={{ position: "absolute", left: w / 2 - 30, top: (h * k) / 3 + h / 6 - 6, width: 60, height: 12, borderRadius: 6, background: col, filter: INK.solid }} />
      ))}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: h / 3, display: "grid", placeItems: "center", fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: Math.min(52, w * 0.24), color: col, transform: "scaleX(.86)", whiteSpace: "nowrap" }}>{label}</div>
      {sub ? <div style={{ position: "absolute", left: 0, right: 0, top: h + 18, textAlign: "center", fontFamily: BP_FONT.ui, fontWeight: 500, fontSize: 26, color: alpha(c.ink, 0.62) }}>{sub}</div> : null}
    </div>
  );
};

/** 一块资料(纸条,印在纸上,无投影);no = 右下角块编号;cut = 左 / 右边是被剪开的锯齿边 */
export const Chunk: React.FC<{ x: number; y: number; w: number; lines: string[]; no?: string; size?: number; dim?: number; lit?: boolean; bad?: boolean; rotate?: number; at?: number }> = ({ x, y, w, lines, no, size = 30, dim = 1, lit, bad, rotate = 0, at }) => {
  const c = useBP();
  const f = useCurrentFrame();
  const p = at == null ? null : printIn(f, at);
  if (p && !p.visible) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: dim * (p ? Number(p.style.opacity ?? 1) : 1), transform: `rotate(${rotate}deg)${p && p.style.transform ? " " + p.style.transform : ""}`, filter: "drop-shadow(-5px 9px 8px rgba(0,0,0,.18))" }}>
      <div style={{ background: c.slip, padding: `${size * 0.6}px ${size * 0.8}px ${size * 1.2}px`, outline: lit ? `5px solid ${c.accent}` : undefined, outlineOffset: -2 }}>
        {lines.map((l, i) => (
          <div key={i} style={{ fontFamily: BP_FONT.ui, fontWeight: 500, fontSize: size, lineHeight: 1.45, color: bad && i === lines.length - 1 ? c.accent : c.ink, whiteSpace: "nowrap" }}>{l}</div>
        ))}
        {no ? <div style={{ position: "absolute", right: size * 0.5, bottom: size * 0.3, fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: size * 0.6, color: lit ? c.accent : alpha(c.ink, 0.5) }}>{no}</div> : null}
      </div>
    </div>
  );
};

/** 向量点阵:几团墨点 + 一个蓝色问题点,最近的 k 个点连细墨线 */
export type Dot = { x: number; y: number; group?: number; near?: boolean; label?: string };
export const DotCloud: React.FC<{ dots: Dot[]; q?: { x: number; y: number; label?: string }; ring?: number; r?: number }> = ({ dots, q, ring, r = 13 }) => {
  const c = useBP();
  return (
    <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible", mixBlendMode: "multiply" }} width={1920} height={1080}>
      {q && ring ? <circle cx={q.x} cy={q.y} r={ring} fill="none" stroke={c.accent} strokeWidth={3} strokeDasharray="10 12" opacity={0.75} /> : null}
      {q
        ? dots.filter((d) => d.near).map((d, i) => <line key={`l${i}`} x1={q.x} y1={q.y} x2={d.x} y2={d.y} stroke={c.accent} strokeWidth={3} filter={INK.line} />)
        : null}
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.near ? r * 1.25 : r} fill={d.near ? c.accent : c.ink} opacity={d.near ? 1 : 0.82} filter={INK.solid} />
      ))}
      {q ? <circle cx={q.x} cy={q.y} r={r * 1.7} fill={c.accent} filter={INK.solid} /> : null}
      {q ? <circle cx={q.x} cy={q.y} r={r * 0.7} fill={c.paper} /> : null}
    </svg>
  );
};

/** 点阵旁的标注(UI Sans SC 500;印在纸上) */
export const Note: React.FC<{ x: number; y: number; text: string; size?: number; color?: string; align?: "left" | "right" | "center"; weight?: number }> = ({ x, y, text, size = 30, color, align = "left", weight = 500 }) => {
  const c = useBP();
  const tx = align === "right" ? "-100%" : align === "center" ? "-50%" : "0";
  return <div style={{ position: "absolute", left: x, top: y, transform: `translateX(${tx})`, fontFamily: BP_FONT.ui, fontWeight: weight, fontSize: size, color: color ?? c.ink, whiteSpace: "nowrap", mixBlendMode: "multiply" }}>{text}</div>;
};

/** 推荐清单:印在纸上的几行,左边蓝对号;skip 行 = 灰、标「了解即可」 */
export const PickList: React.FC<{ x: number; y: number; title?: string; rows: { k: string; v: string; skip?: boolean }[]; size?: number; kw?: number }> = ({ x, y, title, rows, size = 40, kw = 300 }) => {
  const c = useBP();
  return (
    <div style={{ position: "absolute", left: x, top: y, mixBlendMode: "multiply" }}>
      {title ? <div style={{ fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: size * 1.2, transform: "scaleX(.86)", transformOrigin: "0 50%", color: c.ink, filter: INK.edge, marginBottom: size * 0.7 }}>{title}</div> : null}
      {rows.map((r, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: size * 0.5, height: size * 2, opacity: r.skip ? 0.42 : 1 }}>
          <svg width={size} height={size} style={{ overflow: "visible" }}>
            {r.skip ? (
              <path d={`M${size * 0.15} ${size / 2} L${size * 0.85} ${size / 2}`} stroke={c.ink} strokeWidth={5} strokeLinecap="round" />
            ) : (
              <path d={`M${size * 0.1} ${size * 0.55} L${size * 0.4} ${size * 0.85} L${size * 0.95} ${size * 0.12}`} stroke={c.accent} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" filter={INK.line} />
            )}
          </svg>
          <div style={{ width: kw, fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: size, transform: "scaleX(.86)", transformOrigin: "0 50%", color: c.ink, whiteSpace: "nowrap" }}>{r.k}</div>
          <div style={{ fontFamily: BP_FONT.ui, fontWeight: 500, fontSize: size * 0.82, color: r.skip ? c.ink : c.ink, whiteSpace: "nowrap" }}>{r.v}</div>
        </div>
      ))}
    </div>
  );
};

/** 一张墨线表(知识结构表):表头 + 行;只画横线,不画竖线 */
export const InkTable: React.FC<{ x: number; y: number; cols: number[]; head: string[]; rows: string[][]; rh?: number; size?: number; lit?: number }> = ({ x, y, cols, head, rows, rh = 84, size = 30, lit }) => {
  const c = useBP();
  const W = cols[cols.length - 1];
  return (
    <div style={{ position: "absolute", left: x, top: y, width: W, mixBlendMode: "multiply" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, borderTop: `6px solid ${c.ink}`, filter: INK.edge }} />
      {head.map((h, i) => (
        <div key={i} style={{ position: "absolute", left: cols[i] + 16, top: 18, fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: size * 1.05, transform: "scaleX(.86)", transformOrigin: "0 50%", color: c.ink, whiteSpace: "nowrap" }}>{h}</div>
      ))}
      {rows.map((r, k) => (
        <React.Fragment key={k}>
          <div style={{ position: "absolute", left: 0, top: rh * (k + 1), width: W, borderTop: `${k === 0 ? 4 : 2.5}px solid ${alpha(c.ink, k === 0 ? 1 : 0.55)}`, filter: INK.edge }} />
          {lit === k ? <div style={{ position: "absolute", left: 0, top: rh * (k + 1) + 4, width: W, height: rh - 6, background: alpha(c.accent, 0.13) }} /> : null}
          {r.map((cell, i) => (
            <div key={i} style={{ position: "absolute", left: cols[i] + 16, top: rh * (k + 1) + rh / 2 - size * 0.72, fontFamily: i === 0 ? BP_FONT.serif : BP_FONT.ui, fontWeight: i === 0 ? 900 : 500, fontSize: i === 0 ? size * 1.05 : size, transform: i === 0 ? "scaleX(.86)" : undefined, transformOrigin: "0 50%", color: i === 0 && lit === k ? c.accent : c.ink, whiteSpace: "nowrap" }}>{cell}</div>
          ))}
        </React.Fragment>
      ))}
      <div style={{ position: "absolute", left: 0, top: rh * (rows.length + 1), width: W, borderTop: `6px solid ${c.ink}`, filter: INK.edge }} />
    </div>
  );
};

