import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Slip } from "./float";
import { InkTag } from "./ink";
import { type Pt, type Rect, bez, ramp, rnd } from "./math";
import { BP_FONT, INK, alpha, clamp, useBP } from "./theme";

// =====================================================================
// blueprint-kit · 「盒子里面」和训练那一套(原 DE-common / A-common / F-common):
// 参数格、问答纸条、问答卡沿墨线流过去(SFT / 蒸馏)、文字页(预训练)、文件图标(模型文件)、
// 线描笔记本、多模态通道图标、声音条。
// =====================================================================

// ─── 参数格:一整面 mono 小数字 ──────────────────────────────────────────────
export type GridPatch = { at: number; hit: (r: number, c: number) => boolean };
const fmt = (v: number) => `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(4)}`;
/** 一片 patch 翻完的帧数(从左上那格起,每列 2 帧、每行 0.7 帧) */
export const patchDuration = (cols: number, rows: number) => Math.ceil(cols * 2 + rows * 0.7 + 3);
/**
 * rolls:这段时间数字整面闪烁变化(预训练),结束后停在新值;waves:一波从左到右扫过(一起算);
 * patches:一片数字被重新调过 → 变强调色(SFT,从左往右一格格翻);flashAt:强调色那几片闪一下;
 * theme ink = 画在油墨块上(纸色小字,被调过的格子垫强调色)
 */
export const ParamGrid: React.FC<{
  x: number;
  y: number;
  cols: number;
  rows: number;
  cw?: number;
  rh?: number;
  size?: number;
  seed?: number;
  /** 逐行印出的起始帧(每行 rowStep 帧) */
  printAt?: number;
  rowStep?: number;
  rolls?: { from: number; to: number; density?: number }[];
  waves?: { at: number; dur: number }[];
  patches?: GridPatch[];
  flashAt?: number[];
  theme?: "paper" | "ink";
  opacity?: number;
  decimals?: number;
  /** 某几列单独的透明度(盒子收窄时右边几列先淡掉) */
  colOpacity?: (c: number) => number;
}> = ({ x, y, cols, rows, cw = 128, rh = 50, size = 26, seed = 0, printAt, rowStep = 1, rolls = [], waves = [], patches = [], flashAt = [], theme = "paper", opacity = 1, decimals = 4, colOpacity }) => {
  const f = useCurrentFrame();
  const C = useBP();
  if (opacity <= 0.001) return null;
  // 每片 patch 从它最左上的那一格开始翻
  const origin = patches.map((p) => {
    let c0 = 99;
    let r0 = 99;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (p.hit(r, c)) (c0 = Math.min(c0, c)), (r0 = Math.min(r0, r));
    return [r0, c0];
  });
  const ink = theme === "ink";
  const flash = flashAt.reduce((m, a) => Math.max(m, f >= a && f < a + 16 ? Math.sin(((f - a) / 16) * Math.PI) : 0), 0);
  const val = (v: number) => {
    const s = (v * 2 - 1) * 0.6;
    return decimals === 4 ? fmt(s) : `${s < 0 ? "−" : "+"}${Math.abs(s).toFixed(decimals)}`;
  };
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity, mixBlendMode: ink ? "normal" : "multiply" }}>
      {Array.from({ length: rows }).map((_, r) => {
        const rv = printAt == null ? 1 : ramp(f, printAt + r * rowStep, printAt + r * rowStep + 3);
        return (
          <div key={r} style={{ display: "flex", height: rh, alignItems: "center", opacity: rv }}>
            {Array.from({ length: cols }).map((__, c) => {
              const idx = seed + r * 97 + c * 13;
              let version = 0;
              let v: number | null = null;
              let flick = false;
              for (const w of rolls) {
                if (f >= w.to) version++;
                else if (f >= w.from) {
                  const tick = Math.floor((f - w.from) / 2);
                  if (rnd(idx * 1.7 + tick * 31.3) < (w.density ?? 0.4)) {
                    flick = true;
                    v = rnd(idx * 3.1 + tick * 57.7 + 9);
                  }
                }
              }
              if (v == null) v = rnd(idx + version * 977.3);
              let blue = false;
              let flipT = 99;
              patches.forEach((p, pi) => {
                if (!p.hit(r, c)) return;
                const d = p.at + (c - origin[pi][1]) * 2 + (r - origin[pi][0]) * 0.7;
                if (f >= d) {
                  blue = true;
                  flipT = f - d;
                  v = rnd(idx + 5000 + pi * 311);
                }
              });
              let wave = 0;
              for (const w of waves) {
                if (f < w.at || f > w.at + w.dur + 4) continue;
                const pos = interpolate(f, [w.at, w.at + w.dur], [-1.5, cols + 1.5], clamp);
                wave = Math.max(wave, Math.exp(-((c - pos) ** 2) / 1.4));
              }
              const flipOp = flipT < 3 ? 0.3 + (0.7 * flipT) / 3 : 1;
              const fl = blue ? flash : 0;
              let color: string;
              let bg = "transparent";
              if (ink) {
                color = blue ? alpha(C.paper, 0.95) : alpha(C.paper, 0.3 + 0.55 * wave);
                if (blue) bg = alpha(C.accent, 0.92);
              } else {
                color = blue ? C.accent : alpha(C.ink, 0.6 + 0.4 * wave);
                if (wave > 0.02) bg = alpha(C.ink, 0.09 * wave);
                if (fl > 0.01) bg = alpha(C.accent, 0.2 * fl);
              }
              return (
                <span key={c} style={{ width: cw, flex: "none", fontFamily: BP_FONT.mono, fontWeight: blue ? 800 : wave > 0.5 ? 700 : 500, fontSize: size, color, opacity: flipOp * (flick ? 0.8 : 1) * (colOpacity ? colOpacity(c) : 1), fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                  <span style={{ background: bg, padding: ink ? "1px 3px" : "2px 4px", margin: ink ? "-1px -3px" : "-2px -4px", borderRadius: 2 }}>{val(v)}</span>
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

// ─── 问答纸条(SFT 范例)──────────────────────────────────────────────────────
export const QASlip: React.FC<{ x: number; y: number; rotate?: number; q: string; a: string; tag?: string; size?: number; style?: React.CSSProperties }> = ({ x, y, rotate = 0, q, a, tag, size = 30, style }) => {
  const c = useBP();
  return (
    <div style={{ position: "absolute", left: x, top: y, ...style }}>
      <div style={{ position: "relative", transform: `rotate(${rotate}deg)` }}>
        <Slip x={0} y={0}>
          <div style={{ fontFamily: BP_FONT.ui, fontWeight: 500, fontSize: size, color: c.ink, whiteSpace: "nowrap", lineHeight: `${Math.round(size * 1.66)}px` }}>
            <div>问：{q}</div>
            <div>答：{a}</div>
          </div>
        </Slip>
        {tag ? (
          <div style={{ position: "absolute", left: 30, top: -26 }}>
            <InkTag text={tag} size={22} />
          </div>
        ) : null}
      </div>
    </div>
  );
};

// ─── 问答卡沿墨线流过去(SFT / 蒸馏同一套)────────────────────────────────────────
export const QA_SAMPLES: [string, string][] = [
  ["鸡蛋怎么煮？", "冷水下锅……"],
  ["这句什么意思？", "先说意思……"],
  ["写个请假条", "尊敬的……"],
  ["7×8 等于几？", "等于 56。"],
  ["推荐一本书", "可以读……"],
  ["怎么退快递？", "先点进……"],
  ["翻译：hello", "你好。"],
  ["总结这一段", "主要讲了……"],
];
export const MiniCard: React.FC<{ q: string; a: string; scale?: number }> = ({ q, a, scale = 1 }) => {
  const c = useBP();
  return (
    <div style={{ width: 150 * scale, padding: `${8 * scale}px ${12 * scale}px`, background: c.slip, borderRadius: 2, boxShadow: "-4px 7px 8px rgba(0,0,0,.22)", fontFamily: BP_FONT.ui, fontWeight: 500, fontSize: 15 * scale, lineHeight: `${22 * scale}px`, color: c.ink, whiteSpace: "nowrap", overflow: "hidden" }}>
      <div>问：{q}</div>
      <div style={{ color: alpha(c.ink, 0.7) }}>答：{a}</div>
    </div>
  );
};
/** 排期用:count 张卡流完的帧数 */
export const qaFlowDuration = (count: number, gap = 6, dur = 24) => (count - 1) * gap + dur;
/** 一张张问答卡沿一条三次贝塞尔从 p0 流到 p3,快到终点时缩小、淡掉(被吸进去);clip = 只在这个 x 区间里可见 */
export const QAFlow: React.FC<{ p: [Pt, Pt, Pt, Pt]; start: number; count: number; gap?: number; dur?: number; scale?: number; clip?: [number, number]; items?: [string, string][] }> = ({ p, start, count, gap = 6, dur = 24, scale = 1, clip, items = QA_SAMPLES }) => {
  const f = useCurrentFrame();
  const cards = Array.from({ length: count }).map((_, i) => {
    const t = (f - start - i * gap) / dur;
    if (t < 0 || t > 1) return null;
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const [x, y] = bez(p[0], p[1], p[2], p[3], 0.04 + e * 0.96);
    const op = Math.min(1, t * 7) * (1 - ramp(t, 0.82, 1));
    const s = scale * (1 - 0.4 * ramp(t, 0.68, 1));
    const rot = (rnd(i * 7 + 3) - 0.5) * 12;
    const [q, a] = items[i % items.length];
    return (
      <div key={i} style={{ position: "absolute", left: x, top: y, opacity: op, transform: `translate(-50%, -50%) rotate(${rot.toFixed(2)}deg) scale(${s.toFixed(3)})` }}>
        <MiniCard q={q} a={a} />
      </div>
    );
  });
  return <div style={{ position: "absolute", inset: 0, clipPath: clip ? `inset(-2000px ${1920 - clip[1]}px -2000px ${clip[0]}px)` : undefined }}>{cards}</div>;
};

// ─── 文字页(海量文字,预训练流进油墨块)────────────────────────────────────────────
export const TEXT_SHEETS: string[][] = [
  ["静夜思", "床前明月光，", "疑是地上霜。", "举头望明月，", "低头思故乡。"],
  ["第一章 力与运动", "物体受到的合力", "越大，加速度越大，", "加速度的方向和", "合力方向相同……"],
  ["for i in range(10):", "    total += i", "print(total)", "# 输出 45", ""],
  ["红烧肉做法", "五花肉切块焯水，", "冰糖炒出糖色，", "下肉翻炒上色，", "加水小火炖……"],
  ["Once upon a time,", "there was a little", "fox who lived in", "the deep forest", "near a river…"],
  ["产品说明书", "1. 长按电源键开机；", "2. 打开蓝牙配对；", "3. 指示灯常亮", "即连接成功。"],
  ["新闻 · 本市消息", "今年第三季度，", "全市地铁日均客流", "再创新高，早高峰", "运力继续加密……"],
  ["会议纪要", "一、本周进度回顾", "二、下周计划", "三、需要协调的", "事项……"],
];
/** 一页印着字的纸(第一行是标题);含 #= 的页按代码排 mono */
export const TextSheet: React.FC<{ i: number; w?: number; h?: number; sheets?: string[][] }> = ({ i, w = 168, h = 214, sheets = TEXT_SHEETS }) => {
  const c = useBP();
  const [head, ...lines] = sheets[i % sheets.length];
  const code = /[()#=]/.test(lines.join(""));
  return (
    <div style={{ width: w, height: h, padding: "16px 15px", boxSizing: "border-box", background: c.slip, boxShadow: "-6px 11px 11px rgba(0,0,0,.24)", overflow: "hidden" }}>
      <div style={{ fontFamily: BP_FONT.ui, fontWeight: 700, fontSize: 15, color: c.ink, whiteSpace: "nowrap", marginBottom: 8 }}>{head}</div>
      {[...lines, ...lines].slice(0, 7).map((l, k) => (
        <div key={k} style={{ fontFamily: code ? BP_FONT.mono : BP_FONT.ui, fontWeight: 500, fontSize: code ? 11.5 : 13, lineHeight: "21px", color: alpha(c.ink, 0.72), whiteSpace: "nowrap", overflow: "hidden" }}>
          {l || " "}
        </div>
      ))}
    </div>
  );
};

// ─── 文件图标(油墨印的文件形状,右上折角)──────────────────────────────────────────
const filePath = (w: number, h: number, c: number, rr = 6) =>
  c > rr + 1
    ? `M ${rr} 0 H ${w - c} L ${w} ${c} V ${h - rr} Q ${w} ${h} ${w - rr} ${h} H ${rr} Q 0 ${h} 0 ${h - rr} V ${rr} Q 0 0 ${rr} 0 Z`
    : `M ${rr} 0 H ${w - rr} Q ${w} 0 ${w} ${rr} V ${h - rr} Q ${w} ${h} ${w - rr} ${h} H ${rr} Q 0 ${h} 0 ${h - rr} V ${rr} Q 0 0 ${rr} 0 Z`;
/** fill 1 = 实心油墨;0 = 只剩一圈墨线(打开的文件);fold = 折角大小(油墨块 → 文件:fold 0 → w×0.24)。children 画在形状里 */
export const FileShape: React.FC<{ r: Rect; fold?: number; fill?: number; stroke?: number; color?: string; opacity?: number; children?: React.ReactNode; style?: React.CSSProperties }> = ({ r, fold = 0, fill = 1, stroke = 6, color, opacity = 1, children, style }) => {
  const c = useBP();
  if (opacity <= 0.001) return null;
  const col = color ?? c.ink;
  const d = filePath(r.w, r.h, fold);
  const flap = fold > 7 ? `M ${r.w - fold} 0 V ${fold} H ${r.w}` : null;
  return (
    <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, opacity, ...style }}>
      <svg width={r.w} height={r.h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", mixBlendMode: "multiply" }}>
        {fill > 0.001 ? <path d={d} fill={col} opacity={fill} filter={INK.solid} /> : null}
        {fill < 0.999 ? <path d={d} fill="none" stroke={col} strokeWidth={stroke} strokeLinejoin="round" opacity={1 - fill} filter={INK.edge} /> : null}
        {flap ? <path d={flap} fill="none" stroke={fill > 0.5 ? c.paper : col} strokeWidth={Math.max(2.5, stroke * 0.6)} strokeLinejoin="round" filter={INK.edge} /> : null}
      </svg>
      {children ? <div style={{ position: "absolute", inset: 0 }}>{children}</div> : null}
    </div>
  );
};
/** 文件里反白的几行参数(纸色小字) */
export const FileDigits: React.FC<{ w: number; h: number; rows?: number; size?: number; top?: number; seed?: number; alpha?: number }> = ({ w, h, rows = 5, size = 14, top = 0.3, seed = 3, alpha: a = 0.55 }) => {
  const c = useBP();
  return (
    <div style={{ position: "absolute", left: w * 0.13, top: h * top, right: w * 0.1, fontFamily: BP_FONT.mono, fontWeight: 600, fontSize: size, lineHeight: `${size * 1.55}px`, color: alpha(c.paper, a), whiteSpace: "nowrap", overflow: "hidden" }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i}>
          {fmt((rnd(seed + i * 5) * 2 - 1) * 0.6).slice(0, 5)} {fmt((rnd(seed + i * 5 + 1) * 2 - 1) * 0.6).slice(0, 5)}
        </div>
      ))}
    </div>
  );
};

// ─── 线描小笔记本(图标,不是实物;children 画在屏幕里)──────────────────────────────────
export const LaptopGlyph: React.FC<{ x: number; y: number; w?: number; opacity?: number; children?: React.ReactNode }> = ({ x, y, w = 140, opacity = 1, children }) => {
  const c = useBP();
  const h = w * 0.64;
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y, width: w, height: h, opacity }}>
      <svg width={w} height={h} viewBox="0 0 140 90" style={{ position: "absolute", inset: 0, overflow: "visible", mixBlendMode: "multiply" }}>
        <g fill="none" stroke={c.ink} strokeWidth={4.5} strokeLinejoin="round" strokeLinecap="round" filter={INK.edge}>
          <rect x={20} y={4} width={100} height={64} rx={5} />
          <path d="M 4 76 H 136 L 128 86 H 12 Z" fill={c.ink} />
        </g>
      </svg>
      {children ? <div style={{ position: "absolute", left: (w * 20) / 140, top: (h * 4) / 90, width: (w * 100) / 140, height: (h * 64) / 90 }}>{children}</div> : null}
    </div>
  );
};

// ─── 通道图标(多模态:文字 / 图片 / 声音 / 视频,线描)────────────────────────────────
export type Channel = "text" | "image" | "audio" | "video";
export const ChannelGlyph: React.FC<{ kind: Channel; size?: number; color?: string }> = ({ kind, size = 60, color }) => {
  const c = useBP();
  const col = color ?? c.ink;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" style={{ overflow: "visible", flex: "none" }}>
      <g fill="none" stroke={col} strokeWidth={4.6} strokeLinecap="round" strokeLinejoin="round" filter={INK.edge}>
        {kind === "text" ? (
          <>
            <rect x={10} y={6} width={44} height={52} rx={4} />
            <path d="M20 20 H44 M20 31 H44 M20 42 H36" />
          </>
        ) : kind === "image" ? (
          <>
            <rect x={5} y={11} width={54} height={42} rx={4} />
            <circle cx={20} cy={24} r={5} />
            <path d="M9 48 L25 33 L35 42 L44 32 L56 45" />
          </>
        ) : kind === "audio" ? (
          <path d="M8 28 V36 M17 20 V44 M26 12 V52 M35 22 V42 M44 16 V48 M53 26 V38" />
        ) : (
          <>
            <rect x={5} y={13} width={54} height={38} rx={4} />
            <path d="M27 23 L41 32 L27 41 Z" fill={col} />
          </>
        )}
      </g>
    </svg>
  );
};
/** 通道标签:图标 + 部件名(思源宋 900 压 0.86),align=right 时整组右对齐到 x;y = 中线 */
export const ChannelLabel: React.FC<{ kind: Channel; word: string; x: number; y: number; align?: "left" | "right"; size?: number; style?: React.CSSProperties }> = ({ kind, word, x, y, align = "left", size = 44, style }) => {
  const c = useBP();
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(${align === "right" ? "-100%" : "0"}, -50%)`, display: "flex", alignItems: "center", gap: 14, mixBlendMode: "multiply", ...style }}>
      <ChannelGlyph kind={kind} size={size * 1.32} />
      <span style={{ display: "inline-block", fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: size, color: c.ink, transform: "scaleX(.86)", transformOrigin: align === "right" ? "100% 50%" : "0 50%", whiteSpace: "nowrap", filter: INK.edge, lineHeight: 1 }}>{word}</span>
    </div>
  );
};

// ─── 声音条(油墨底 + 纸色波形),可只显示其中一段(切成音频词元)──────────────────────────
const WAVE_N = 34;
const waveAmp = (i: number) => {
  const env = 0.35 + 0.65 * Math.pow(Math.sin(((i + 0.5) / WAVE_N) * Math.PI), 0.6);
  return Math.max(0.12, Math.min(1, env * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.7 + 0.4) * 0.7 + Math.sin(i * 0.53) * 0.4))));
};
/** 整条声音条宽 bw、高 bh;只显示从 sx 开始宽 sw 的一段 */
export const WaveBand: React.FC<{ bw: number; bh: number; sx?: number; sw?: number; scale?: number }> = ({ bw, bh, sx = 0, sw, scale = 1 }) => {
  const c = useBP();
  const w = sw ?? bw;
  const step = bw / WAVE_N;
  return (
    <div style={{ position: "relative", width: w * scale, height: bh * scale, overflow: "hidden", borderRadius: 4 * scale }}>
      <div style={{ position: "absolute", inset: 0, background: c.ink, filter: INK.solid }} />
      <svg width={bw * scale} height={bh * scale} style={{ position: "absolute", left: -sx * scale, top: 0 }}>
        {Array.from({ length: WAVE_N }).map((_, i) => {
          const a = waveAmp(i) * bh * 0.7;
          const x = (i + 0.5) * step * scale;
          return <line key={i} x1={x} x2={x} y1={(bh / 2 - a / 2) * scale} y2={(bh / 2 + a / 2) * scale} stroke={c.paper} strokeWidth={Math.max(2, step * 0.42 * scale)} strokeLinecap="round" opacity={0.92} />;
        })}
      </svg>
    </div>
  );
};
