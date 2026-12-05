import React from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";
import { InkPrintTitle } from "../ink-print-title/InkPrintTitle";
import { BP_FONT, INK, alpha, outCubic, useBP } from "./theme";
import { bez, ramp, type Pt, type Rect } from "./math";
import { BlueBox, DinText, GreyChip, InkLine, InkTag, printIn } from "./ink";
import { PaperWindow, Slip } from "./float";

// =====================================================================
// blueprint-kit · 讲「AI 接上手脚」那一层的部件:
// 年份章、零件号标签、程序框、API 管子、等宽纸条、工具标签、一团线 → 一排插口、终端外框、Skill 文件夹 / SKILL.md、
// 外部服务框、截图对焦窗、年份时间轴、循环箭头、对比表(一行行印出)、封面用的年份台阶。
// 版图常量都是 props;颜色走 BlueprintTheme(强调色默认蓝)。
// =====================================================================

// ─── 年份章:年份(油墨黑版 + 强调色网点套印,砸下)+ 8 帧后印上本章的词 ─────────────────────
/** 年份砸下到词印上的间隔(帧) */
export const YEAR_HEAD_WORD_DELAY = 8;
export const YearHead: React.FC<{ year: string; zh?: string; en?: string; at?: number; x?: number; y?: number; dim?: number }> = ({ year, zh, en, at = -999, x = 96, y = 50, dim = 1 }) => {
  const c = useBP();
  const f = useCurrentFrame();
  const yw = year.length * 92;
  // at 不给 = 直接落定(风格帧 / 静帧)
  const word = printIn(f, at + YEAR_HEAD_WORD_DELAY);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: dim }}>
      <div style={{ position: "relative", width: yw + 40, height: 200 }}>
        <InkPrintTitle text={year} at={at} ink={c.ink} plate={c.accent} fontFamily='"Bebas Neue"' fontSize={236} lineHeight={0.86} letterSpacing={-4} offset={[9, 7]} offsetFrom={[34, 22]} transformOrigin="20% 70%" />
      </div>
      {/* 词排在年份下面(排在右边容易撞上图中间的部件) */}
      <div style={{ position: "absolute", left: 10, top: 206, display: word.visible ? "flex" : "none", alignItems: "baseline", gap: 22, whiteSpace: "nowrap", mixBlendMode: "multiply", transformOrigin: "0 50%", ...word.style }}>
        {zh ? <span style={{ display: "inline-block", fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: 78, color: c.ink, transform: "scaleX(.86)", transformOrigin: "0 50%", filter: INK.edge }}>{zh}</span> : null}
        {en ? <span style={{ fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: 64, color: c.ink, marginLeft: zh ? -14 : 0, filter: INK.edge }}>{en}</span> : null}
      </div>
    </div>
  );
};

// ─── 零件号 + 部件名(小号,贴在部件旁边)────────────────────────────────────────
export const PartLabel: React.FC<{ x: number; y: number; num: string; zh?: string; en?: string; year?: string; size?: number; dim?: number; align?: "left" | "right" }> = ({ x, y, num, zh, en, year, size = 40, dim = 1, align = "left" }) => {
  const c = useBP();
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: align === "right" ? "translateX(-100%)" : undefined, opacity: dim, mixBlendMode: "multiply", whiteSpace: "nowrap" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, justifyContent: align === "right" ? "flex-end" : "flex-start", marginBottom: 4 }}>
        <span style={{ fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: size * 0.5, color: c.accent }}>{num}</span>
        {year ? <span style={{ fontFamily: BP_FONT.mono, fontWeight: 700, fontSize: size * 0.4, color: alpha(c.ink, 0.5) }}>{year}</span> : null}
        <span style={{ width: size * 0.7, height: 2.5, background: c.ink, opacity: 0.8 }} />
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: size * 0.25, justifyContent: align === "right" ? "flex-end" : "flex-start" }}>
        {zh ? <span style={{ display: "inline-block", fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: size, color: c.ink, transform: "scaleX(.86)", transformOrigin: align === "right" ? "100% 50%" : "0 50%", filter: INK.edge }}>{zh}</span> : null}
        {en ? <span style={{ fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: size * 0.62, color: c.ink, filter: INK.edge }}>{en}</span> : null}
      </div>
    </div>
  );
};

// ─── 程序框:墨线方框(不实心,和实心的 LLM 油墨块区分)+ 框里的字 ─────────────────────────
export const ProgramBox: React.FC<{ r: Rect; label?: string; sub?: string; dim?: number; size?: number }> = ({ r, label = "程序", sub, dim = 1, size = 64 }) => {
  const c = useBP();
  return (
    <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, opacity: dim }}>
      <div style={{ position: "absolute", inset: 0, border: `6px solid ${c.ink}`, borderRadius: 12, mixBlendMode: "multiply", filter: INK.edge }} />
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, mixBlendMode: "multiply" }}>
        <span style={{ display: "inline-block", fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: size, color: c.ink, transform: "scaleX(.86)", filter: INK.edge }}>{label}</span>
        {sub ? <span style={{ fontFamily: BP_FONT.ui, fontWeight: 500, fontSize: size * 0.4, color: alpha(c.ink, 0.6) }}>{sub}</span> : null}
      </div>
    </div>
  );
};

// ─── API 管子:两根平行墨线,连接 LLM 底边和程序顶边(progress 跟钢笔走)─────────────────────
export const ApiPipe: React.FC<{ cx: number; y0: number; y1: number; w?: number; progress?: number; dim?: number; width?: number }> = ({ cx, y0, y1, w = 84, progress = 1, dim = 1, width = 4 }) => {
  const l = cx - w / 2;
  const r = cx + w / 2;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: dim }}>
      <InkLine d={`M ${l} ${y0} L ${l} ${y1}`} progress={progress} width={width} />
      <InkLine d={`M ${r} ${y0} L ${r} ${y1}`} progress={progress} width={width} />
    </div>
  );
};

// ─── 纸条里的等宽字(请求 / 回复 / 工具清单 / 工具调用)────────────────────────────────
export type SlipLine = { t: string; c?: "ink" | "dim" | "accent" | "key"; indent?: number };
export const MonoLines: React.FC<{ lines: SlipLine[]; size?: number; title?: string; num?: string }> = ({ lines, size = 26, title, num }) => {
  const c = useBP();
  const col = (k?: SlipLine["c"]) => (k === "dim" ? alpha(c.ink, 0.45) : k === "accent" ? c.accent : k === "key" ? alpha(c.ink, 0.62) : c.ink);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: size * 0.32 }}>
      {title ? (
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
          {num ? <span style={{ fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: size * 0.8, color: c.accent }}>{num}</span> : null}
          <span style={{ fontFamily: BP_FONT.ui, fontWeight: 700, fontSize: size * 0.9, color: c.ink, whiteSpace: "nowrap" }}>{title}</span>
        </div>
      ) : null}
      {lines.map((l, i) => (
        <div key={i} style={{ fontFamily: `${BP_FONT.mono}, ${BP_FONT.ui}`, fontWeight: 600, fontSize: size, color: col(l.c), whiteSpace: "nowrap", paddingLeft: (l.indent ?? 0) * size * 1.2 }}>{l.t}</div>
      ))}
    </div>
  );
};
export const MonoSlip: React.FC<{ x: number; y: number; rotate?: number; lines: SlipLine[]; size?: number; title?: string; num?: string; style?: React.CSSProperties }> = ({ x, y, rotate = 0, lines, size, title, num, style }) => (
  <Slip x={x} y={y} rotate={rotate} style={style}>
    <MonoLines lines={lines} size={size} title={title} num={num} />
  </Slip>
);

// ─── 工具标签(墨线框 + 名字):查天气 / 读文件 / 跑命令 ……────────────────────────────
export const ToolTag: React.FC<{ x: number; y: number; text: string; glyph?: string; size?: number; dim?: number; lit?: boolean }> = ({ x, y, text, glyph, size = 34, dim = 1, lit }) => {
  const c = useBP();
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: dim, mixBlendMode: "multiply", display: "inline-flex", alignItems: "center", gap: 12, height: size * 1.9, padding: `0 ${size * 0.6}px`, border: `4px solid ${c.ink}`, borderRadius: 10, background: lit ? alpha(c.accent, 0.12) : undefined, filter: INK.edge, whiteSpace: "nowrap" }}>
      {glyph ? <span style={{ fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: size * 0.8, color: c.accent }}>{glyph}</span> : null}
      <span style={{ fontFamily: BP_FONT.ui, fontWeight: 700, fontSize: size, color: c.ink }}>{text}</span>
    </div>
  );
};

// ─── 一团线 → 一排插口(n 个程序接 n 个工具 n² 根线 → 走一条总线 2n 根)───────────────────
/** 确定性伪随机 [0,1) */
const hash = (k: number) => {
  const x = Math.sin(k * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
/** 一根「乱」线:两个控制点按线号随机偏开(横 ±260、纵 ±240);一百根叠起来才像缠成一团,规则的偏移会像编织纹 */
export const tangleD = (x0: number, y0: number, x1: number, y1: number, cx: number, k: number) => {
  const r = (m: number) => hash(k * 7 + m) * 2 - 1;
  return `M ${x0} ${y0} C ${(cx - 140 + r(1) * 260).toFixed(1)} ${(y0 + r(2) * 240).toFixed(1)}, ${(cx + 140 + r(3) * 260).toFixed(1)} ${(y1 + r(4) * 240).toFixed(1)}, ${x1} ${y1}`;
};
/** t = 0 一团线;t = 1 理顺成中间一根总线 + 两边一排插口(一团线留 tangleGhost 的影子) */
export const PlugHub: React.FC<{ cx: number; y0: number; gap?: number; n?: number; spread?: number; t: number; tangleGhost?: number; busLabel?: string | null }> = ({ cx, y0, gap = 60, n = 10, spread = 560, t, tangleGhost = 0.1, busLabel = "MCP" }) => {
  const c = useBP();
  const ys = Array.from({ length: n }, (_, i) => y0 + i * gap);
  const lx = cx - spread;
  const rx = cx + spread;
  const sq = 30;
  const tangleA = (1 - t) * 0.55 + t * tangleGhost * 0.55;
  const bus = { top: y0 - 30, bot: y0 + (n - 1) * gap + 30 };
  const tangle: string[] = [];
  ys.forEach((a, i) => ys.forEach((b, j) => tangle.push(tangleD(lx + sq, a, rx - sq, b, cx, i * n + j))));
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", mixBlendMode: "multiply" }}>
        <g filter={INK.line} opacity={tangleA}>
          {tangle.map((d, i) => (
            <path key={i} d={d} fill="none" stroke={c.ink} strokeWidth={1.6} />
          ))}
        </g>
        <g filter={INK.line} opacity={t}>
          {ys.map((y, i) => (
            <React.Fragment key={i}>
              <path d={`M ${lx + sq} ${y} L ${cx - 34} ${y}`} stroke={c.ink} strokeWidth={3} />
              <path d={`M ${cx + 34} ${y} L ${rx - sq} ${y}`} stroke={c.ink} strokeWidth={3} />
            </React.Fragment>
          ))}
        </g>
      </svg>
      {/* 中间的总线:一根竖墨条,两边每行一个插口 */}
      <div style={{ position: "absolute", left: cx - 18, top: bus.top, width: 36, height: bus.bot - bus.top, background: c.ink, borderRadius: 8, opacity: t, mixBlendMode: "multiply", filter: INK.solid }} />
      {ys.map((y, i) => (
        <React.Fragment key={i}>
          <div style={{ position: "absolute", left: cx - 40, top: y - 9, width: 14, height: 18, borderRadius: 3, background: c.accent, opacity: t, mixBlendMode: "multiply" }} />
          <div style={{ position: "absolute", left: cx + 26, top: y - 9, width: 14, height: 18, borderRadius: 3, background: c.accent, opacity: t, mixBlendMode: "multiply" }} />
          <div style={{ position: "absolute", left: lx - sq, top: y - sq / 2, width: sq * 2, height: sq, borderRadius: 6, background: c.ink, mixBlendMode: "multiply", filter: INK.solid }} />
          <div style={{ position: "absolute", left: rx - sq, top: y - sq / 2, width: sq * 2, height: sq, borderRadius: 6, border: `4px solid ${c.ink}`, boxSizing: "border-box", mixBlendMode: "multiply", filter: INK.edge }} />
        </React.Fragment>
      ))}
      {busLabel ? <div style={{ position: "absolute", left: cx, top: bus.top - 62, transform: "translateX(-50%)", fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: 44, color: c.ink, opacity: t, mixBlendMode: "multiply", filter: INK.edge }}>{busLabel}</div> : null}
    </div>
  );
};

// ─── 终端外框:黑底、三个灰点、等宽浅字、界面蓝光标 ───────────────────────────────────
/** you = 你说的话(› 开头)/ tool = 工具调用(圆点 + 名字 + 参数)/ ask = 权限确认(允许 / 拒绝)/ out = 输出(灰)/ blank = 空行 */
export type TermLine = { k: "you" | "tool" | "ask" | "out" | "blank"; t?: string; arg?: string };
export const TerminalFrame: React.FC<{ x: number; y: number; w: number; h: number; lines: TermLine[]; size?: number; cursor?: boolean; title?: string }> = ({ x, y, w, h, lines, size = 30, cursor = true, title = "终端" }) => {
  const c = useBP();
  const fg = "#D9D8D2";
  const dimFg = "#8C8B86";
  const mono = `${BP_FONT.mono}, ${BP_FONT.ui}`;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 16, background: "#1A1B1E", boxShadow: "-14px 22px 34px rgba(0,0,0,.30), 0 0 0 1px rgba(0,0,0,.4)", overflow: "hidden" }}>
      <div style={{ height: 48, display: "flex", alignItems: "center", gap: 12, padding: "0 20px", borderBottom: "1px solid rgba(255,255,255,.06)" }}>
        {[0, 1, 2].map((i) => (
          <span key={i} style={{ width: 14, height: 14, borderRadius: 7, background: "#3A3B3F" }} />
        ))}
        <span style={{ flex: 1, textAlign: "center", fontFamily: BP_FONT.ui, fontWeight: 500, fontSize: 20, color: dimFg, marginRight: 70 }}>{title}</span>
      </div>
      <div style={{ padding: `${size * 0.8}px ${size * 1.1}px`, display: "flex", flexDirection: "column", gap: size * 0.62 }}>
        {lines.map((l, i) => {
          if (l.k === "blank") return <div key={i} style={{ height: size * 0.3 }} />;
          if (l.k === "you")
            return (
              <div key={i} style={{ fontFamily: mono, fontWeight: 600, fontSize: size, color: fg, whiteSpace: "nowrap" }}>
                <span style={{ color: c.ui, marginRight: size * 0.5 }}>›</span>
                {l.t}
              </div>
            );
          if (l.k === "tool")
            return (
              <div key={i} style={{ fontFamily: mono, fontWeight: 600, fontSize: size * 0.92, color: fg, whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: size * 0.45 }}>
                <span style={{ width: size * 0.36, height: size * 0.36, borderRadius: size, background: c.ui }} />
                <span style={{ fontWeight: 800 }}>{l.t}</span>
                <span style={{ color: dimFg }}>{l.arg}</span>
              </div>
            );
          if (l.k === "ask")
            return (
              <div key={i} style={{ marginLeft: size * 0.8, padding: `${size * 0.4}px ${size * 0.6}px`, border: `2px solid ${alpha(c.ui, 0.7)}`, borderRadius: 10, display: "flex", alignItems: "center", gap: size * 0.7, alignSelf: "flex-start" }}>
                <span style={{ fontFamily: BP_FONT.ui, fontWeight: 600, fontSize: size * 0.88, color: fg, whiteSpace: "nowrap" }}>{l.t}</span>
                <span style={{ fontFamily: BP_FONT.ui, fontWeight: 800, fontSize: size * 0.82, color: "#FFFFFF", background: c.ui, borderRadius: 6, padding: `${size * 0.1}px ${size * 0.5}px` }}>允许</span>
                <span style={{ fontFamily: BP_FONT.ui, fontWeight: 600, fontSize: size * 0.82, color: dimFg }}>拒绝</span>
              </div>
            );
          return (
            <div key={i} style={{ fontFamily: mono, fontWeight: 500, fontSize: size * 0.9, color: dimFg, whiteSpace: "nowrap", paddingLeft: size * 0.8 }}>
              {l.t}
            </div>
          );
        })}
        {cursor ? <span style={{ width: size * 0.55, height: size * 1.05, background: c.ui, borderRadius: 2 }} /> : null}
      </div>
    </div>
  );
};

// ─── Skill 文件夹:油墨印的文件夹轮廓 + 标签条(名字 + 一句描述 + 可选 token 数)─────────
/** 按 w = 420 设计;w < 250 时标签条会从文件夹底边漏出来(字号固定),封面上要小就整体 scale */
export const SkillFolder: React.FC<{ x: number; y: number; w?: number; name: string; desc: string; dim?: number; lit?: boolean; rotate?: number; tokens?: string }> = ({ x, y, w = 420, name, desc, dim = 1, lit, rotate = 0, tokens }) => {
  const c = useBP();
  const h = w * 0.62;
  const tab = { w: w * 0.36, h: 34 };
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: dim, transform: rotate ? `rotate(${rotate}deg)` : undefined }}>
      <svg width={w} height={h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", mixBlendMode: "multiply" }}>
        <path d={`M 6 ${tab.h} L 6 ${h - 6} L ${w - 6} ${h - 6} L ${w - 6} ${tab.h} L ${tab.w + 26} ${tab.h} L ${tab.w} 6 L 18 6 Q 6 6 6 18 Z`} fill={lit ? alpha(c.accent, 0.1) : "none"} stroke={c.ink} strokeWidth={5} strokeLinejoin="round" filter={INK.line} />
      </svg>
      {/* 标签条:贴在文件夹正面的一张小纸 */}
      <div style={{ position: "absolute", left: 26, top: tab.h + 26, right: 26, padding: "16px 20px", background: "#F6F4EE", boxShadow: "-4px 8px 10px rgba(0,0,0,.16)", borderRadius: 4 }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
          <span style={{ fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: 30, color: lit ? c.accent : c.ink, whiteSpace: "nowrap" }}>{name}</span>
          {tokens ? <span style={{ fontFamily: BP_FONT.mono, fontWeight: 700, fontSize: 20, color: alpha(c.ink, 0.5), whiteSpace: "nowrap" }}>{tokens}</span> : null}
        </div>
        <div style={{ marginTop: 8, fontFamily: BP_FONT.ui, fontWeight: 500, fontSize: 24, color: alpha(c.ink, 0.7), whiteSpace: "nowrap" }}>{desc}</div>
      </div>
    </div>
  );
};

/** 从文件夹里抽出来的 SKILL.md(一张纸,有投影) */
export const SkillPage: React.FC<{ x: number; y: number; w?: number; rotate?: number; lines: SlipLine[]; size?: number }> = ({ x, y, w = 560, rotate = 0, lines, size = 25 }) => {
  const c = useBP();
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, transform: `rotate(${rotate}deg)`, filter: "drop-shadow(-10px 16px 14px rgba(0,0,0,.24))" }}>
      <div style={{ background: c.slip, padding: "26px 34px 30px", borderRadius: 3 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
          <InkTag text="SKILL.md" size={22} style={{ fontFamily: BP_FONT.mono }} />
        </div>
        <MonoLines lines={lines} size={size} />
      </div>
    </div>
  );
};

// ─── 外面的服务(MCP 服务器 / 第三方服务):墨线小框 + 左侧墨条 + 名字 ─────────────────────
export const ServerBox: React.FC<{ x: number; y: number; text: string; w?: number; dim?: number }> = ({ x, y, text, w = 230, dim = 1 }) => {
  const c = useBP();
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: 76, opacity: dim, mixBlendMode: "multiply" }}>
      <div style={{ position: "absolute", inset: 0, border: `4px solid ${c.ink}`, borderRadius: 10, filter: INK.edge }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 20, height: "100%", background: c.ink, borderRadius: "10px 0 0 10px", filter: INK.solid }} />
      <div style={{ position: "absolute", inset: 0, paddingLeft: 20, display: "grid", placeItems: "center", fontFamily: BP_FONT.ui, fontWeight: 700, fontSize: 30, color: c.ink, whiteSpace: "nowrap" }}>{text}</div>
    </div>
  );
};

// ─── 截图对焦窗:窗口里只露 crop 那块;focus 以外压暗 + 糊到读不出(价格、绝对化用词、安装命令就靠它)──────────
export const FocusWindow: React.FC<{ x: number; y: number; w: number; title: string; src: string; img: { w: number; h: number }; crop: Rect; focus: Rect[]; box?: Rect; dimTo?: number; logo?: React.ReactNode }> = ({ x, y, w, title, src, img, crop, focus, box, dimTo = 0.78, logo }) => {
  const k = w / crop.w;
  const ch = crop.h * k;
  const image = (style?: React.CSSProperties) => <Img src={staticFile(src)} style={{ position: "absolute", left: -crop.x * k, top: -crop.y * k, width: img.w * k, maxWidth: "none", ...style }} />;
  const clip = (r: Rect) => `inset(${(r.y - crop.y) * k}px ${(crop.x + crop.w - r.x - r.w) * k}px ${(crop.y + crop.h - r.y - r.h) * k}px ${(r.x - crop.x) * k}px round 4px)`;
  return (
    <PaperWindow x={x} y={y} w={w} h={ch + 54} title={title} logo={logo}>
      {image({ filter: "blur(3.5px)" })}
      <div style={{ position: "absolute", inset: 0, background: `rgba(246,246,244,${dimTo})` }} />
      {focus.map((r, i) => (
        <div key={i} style={{ position: "absolute", inset: 0, clipPath: clip(r) }}>
          {image()}
        </div>
      ))}
      {box ? <BlueBox at={-999} x={(box.x - crop.x) * k} y={(box.y - crop.y) * k} w={box.w * k} h={box.h * k} /> : null}
    </PaperWindow>
  );
};

// ─── 年份时间轴(横):一条墨线 + 年份刻度 + 还没讲到的灰词条 ───────────────────────────
export const YearTimeline: React.FC<{ x0: number; x1: number; y: number; items: { year: string; word: string }[] }> = ({ x0, x1, y, items }) => {
  const c = useBP();
  return (
    <>
      <InkLine d={`M ${x0} ${y} L ${x1} ${y}`} width={4} arrow={{ x: x1, y, angle: 0 }} />
      {items.map((it, i) => {
        const x = x0 + ((i + 0.5) / items.length) * (x1 - x0 - 30);
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: x - 2, top: y - 16, width: 4, height: 32, background: c.ink, mixBlendMode: "multiply" }} />
            <div style={{ position: "absolute", left: x, top: y - 92, transform: "translateX(-50%)", mixBlendMode: "multiply" }}>
              <DinText text={it.year} size={58} />
            </div>
            <GreyChip x={x - it.word.length * 19} y={y + 36} text={it.word} mono size={56} />
          </React.Fragment>
        );
      })}
    </>
  );
};

// ─── 年份台阶(封面用):几个词按年份往右下走台阶,只有词 + 年份 + 末端箭头 ─────────────────
/** 封面:词 108 / 年份 44,dx 150、dy 146 放 5 个词,所在纸 960×860。台阶往右下走,左下自然空出来给抖音的播放量叠层 */
export const StairTimeline: React.FC<{ items: { year: string; en: string }[]; x0?: number; y0?: number; dx?: number; dy?: number; size?: number; yearSize?: number; end: number; yearColor?: string }> = ({ items, x0 = 70, y0 = 210, dx = 150, dy = 146, size = 108, yearSize = 44, end, yearColor }) => {
  const c = useBP();
  const L = (i: number) => y0 + i * dy;
  const X = (i: number) => x0 + i * dx;
  let d = `M ${X(0) - 34} ${L(0)}`;
  items.forEach((_, i) => {
    d += i < items.length - 1 ? ` H ${X(i + 1) - 22} V ${L(i + 1)}` : ` H ${end}`;
  });
  return (
    <>
      <InkLine d={d} width={5} arrow={{ x: end, y: L(items.length - 1), angle: 0 }} />
      {items.map((t, i) => (
        <React.Fragment key={t.en}>
          <div style={{ position: "absolute", left: X(i) - 8, top: L(i) - size * 1.02, fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: size, lineHeight: 1, letterSpacing: -3, color: c.ink, whiteSpace: "nowrap", mixBlendMode: "multiply", filter: INK.edge }}>{t.en}</div>
          <div style={{ position: "absolute", left: X(i) - 2, top: L(i) + 12, fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: yearSize, lineHeight: 1, color: yearColor ?? c.accent, mixBlendMode: "multiply" }}>{t.year}</div>
          <div style={{ position: "absolute", left: X(i) - 43, top: L(i) - 9, width: 18, height: 18, borderRadius: 9, background: c.ink }} />
        </React.Fragment>
      ))}
    </>
  );
};

// ─── 循环箭头(收尾:这一整圈就是智能体)──────────────────────────────────────────────
export const LoopArrow: React.FC<{ cx: number; cy: number; rx: number; ry: number; progress?: number; width?: number }> = ({ cx, cy, rx, ry, progress = 1, width = 7 }) => {
  const c = useBP();
  // progress = 0 时路径缩成一个点,圆头线帽会留下一个强调色圆点:直接不画
  if (progress <= 0) return null;
  // 顺时针一圈,留一个口给箭头
  const a0 = -Math.PI / 2 + 0.25;
  const a1 = a0 + Math.PI * 2 * 0.93 * progress;
  const pt = (a: number) => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  const n = 64;
  const d = Array.from({ length: n + 1 }, (_, i) => {
    const [x, y] = pt(a0 + ((a1 - a0) * i) / n);
    return `${i ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(" ");
  const [ex, ey] = pt(a1);
  const [px, py] = pt(a1 - 0.02);
  const ang = (Math.atan2(ey - py, ex - px) * 180) / Math.PI;
  return <InkLine d={d} width={width} color={c.accent} arrow={progress > 0.97 ? { x: ex, y: ey, angle: ang } : undefined} />;
};

// ─── 对比表:印在网格纸上(表格线是墨线,字是油墨,不是白卡片),一行行印出 ─────────────────────
// 四列:零件(编号 + 英文缩写或中文名)/ 年份 / 解决了什么 / 留下的短板(灰);第 k 行印上时,一根强调色短箭头从上一行的短板指到这一行
export type TableRow = { num: string; en?: string; zh?: string; year: string; solved: string; short: string };
export type TableSpec = { w: number; head: number; row: number; cols: number[]; fs: number; pad: number; heads: string[] };
export const TABLE_SPEC: TableSpec = { w: 1620, head: 84, row: 110, cols: [0, 300, 460, 1060, 1620], fs: 32, pad: 24, heads: ["零件", "年份", "解决了什么", "留下的短板"] };
export type TableTimes = {
  /** 表头和外框印上 */
  head: number;
  /** 每行:零件 + 年份印上(行线同时画出)、「解决了什么」印上、「留下的短板」印上 */
  rows: { part: number; solved: number; short: number }[];
  /** 行间短箭头开始画(第 1 行没有,长度 = 行数 − 1) */
  arrows: number[];
  /** 回指箭头 [起, 止](可选,配 CompareTable 的 back) */
  back?: [number, number];
};
/** 格子里一行字的宽(UI Sans SC 粗体近似:汉字 / 全角标点 1 字,字母 .6,空格 .28) */
export const tableTextW = (s: string, size: number) => [...s].reduce((a, ch) => a + (/[ -~]/.test(ch) ? (ch === " " ? 0.28 : 0.6) : 1), 0) * size;
/** 按固定节奏排出 TableTimes(demo / 没有口播对位时用);正片按口播 cue 自己写 */
export const compareTableTimes = (start: number, n: number, step = 36, back = true): TableTimes => {
  const rows = Array.from({ length: n }, (_, k) => {
    const part = start + 14 + k * step;
    return { part, solved: part + 8, short: part + 18 };
  });
  const last = rows[n - 1].short;
  return { head: start, rows, arrows: rows.slice(1).map((r) => r.part + 4), back: back ? [last + 14, last + 34] : undefined };
};
export const compareTableDuration = (n: number, step = 36) => 14 + (n - 1) * step + 18 + 34 + 30;

const bezPts = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, n = 16): Pt[] => Array.from({ length: n + 1 }, (_, i) => bez(p0, p1, p2, p3, i / n));
export const ptsD = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
const angleAt = (pts: Pt[]) => {
  const a = pts[pts.length - 2];
  const b = pts[pts.length - 1];
  return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
};

const Cell: React.FC<{ f: number; at: number; x: number; y: number; ox: number; children: React.ReactNode }> = ({ f, at, x, y, ox, children }) => {
  const p = printIn(f, at);
  if (!p.visible) return null;
  // 两层:外层负责竖直居中(translateY),里层负责印上(printIn 的 scale 会整条盖掉同一层的 transform)
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: "translateY(-50%)", whiteSpace: "nowrap", mixBlendMode: "multiply" }}>
      <div style={{ ...p.style, transformOrigin: `${ox}px 50%` }}>{children}</div>
    </div>
  );
};

/** back = 最后一行的短板绕到表外,回指第 to 行(:「用不了命令行的地方,还走 MCP」指回 MCP 那一行) */
export const CompareTable: React.FC<{ f: number; rows: TableRow[]; tt: TableTimes; spec?: TableSpec; back?: { from: number; to: number } }> = ({ f, rows, tt, spec = TABLE_SPEC, back }) => {
  const c = useBP();
  const { w: W, head: H, row: RH, cols, fs: FS, pad: PAD } = spec;
  const rowTop = (k: number) => H + k * RH;
  const rowMid = (k: number) => rowTop(k) + RH / 2;
  const lineP = (at: number, d = 8) => ramp(f, at, at + d, outCubic);
  const vBottom = H + tt.rows.reduce((a, r) => a + RH * ramp(f, r.part, r.part + 8, outCubic), 0);
  const head = printIn(f, tt.head);
  const rowArrow = (k: number): Pt[] => {
    const s: Pt = [cols[3] + 16, rowTop(k - 1) + RH * 0.73];
    const e: Pt = [cols[2] + PAD + tableTextW(rows[k].solved, FS) + 22, rowMid(k) - 2];
    return bezPts(s, [s[0] - 14, s[1] + 44], [e[0] + 80, e[1] - 4], e);
  };
  const backPts = (b: { from: number; to: number }): Pt[] => {
    const ya = rowMid(b.from);
    const yb = rowMid(b.to);
    const x0 = cols[3] + PAD + tableTextW(rows[b.from].short, FS) + 18;
    const x1 = cols[3] + PAD + tableTextW(rows[b.to].short, FS) + 24;
    const R = W + 60;
    return [...bezPts([x0, ya], [x0 + 90, ya], [R, ya], [R, ya - 56], 10), ...bezPts([R, yb + 56], [R, yb], [R - 60, yb], [x1, yb], 12)];
  };
  const serifHead = (t: string): React.ReactNode => <span style={{ display: "inline-block", fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: 30, color: alpha(c.ink, 0.72), transform: "scaleX(.86)", transformOrigin: "0 50%", filter: INK.edge }}>{t}</span>;
  const bp = back && tt.back ? backPts(back) : null;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H + RH * rows.length }}>
      {/* 外框上沿 + 表头下沿 */}
      <InkLine d={`M 0 0 L ${W} 0`} width={5} progress={lineP(tt.head, 10)} />
      <InkLine d={`M 0 ${H} L ${W} ${H}`} width={3} progress={lineP(tt.head + 4, 10)} />
      {/* 竖线(列分隔,淡,跟着行往下长) */}
      {f >= tt.head + 4 ? cols.slice(1, -1).map((x) => <InkLine key={x} d={`M ${x} 10 L ${x} ${vBottom.toFixed(1)}`} width={2} opacity={0.32 * ramp(f, tt.head + 4, tt.head + 10)} />) : null}
      {head.visible ? (
        <div style={{ position: "absolute", inset: 0, ...head.style, transformOrigin: `${W / 2}px ${H / 2}px` }}>
          {spec.heads.map((t, i) => (
            <div key={t} style={{ position: "absolute", left: cols[i] + PAD, top: H / 2, transform: "translateY(-50%)", whiteSpace: "nowrap", mixBlendMode: "multiply" }}>
              {serifHead(t)}
            </div>
          ))}
        </div>
      ) : null}
      {rows.map((r, k) => {
        const t = tt.rows[k];
        if (!t || f < t.part) return null;
        const y = rowMid(k);
        const last = k === rows.length - 1;
        return (
          <React.Fragment key={r.num}>
            <InkLine d={`M 0 ${rowTop(k + 1)} L ${W} ${rowTop(k + 1)}`} width={last ? 5 : 2} opacity={last ? 1 : 0.42} progress={lineP(t.part, last ? 10 : 8)} />
            <Cell f={f} at={t.part} x={PAD} y={y} ox={120}>
              <span style={{ display: "inline-flex", alignItems: "baseline", gap: 14 }}>
                <span style={{ fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: 24, color: c.accent }}>{r.num}</span>
                {r.en ? (
                  <span style={{ fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: 42, color: c.ink, filter: INK.edge }}>{r.en}</span>
                ) : (
                  <span style={{ display: "inline-block", fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: 44, color: c.ink, transform: "scaleX(.86)", transformOrigin: "0 50%", filter: INK.edge }}>{r.zh}</span>
                )}
              </span>
            </Cell>
            <Cell f={f} at={t.part + 2} x={cols[1] + PAD} y={y + 2} ox={60}>
              <span style={{ fontFamily: BP_FONT.num, fontWeight: 700, fontSize: 42, color: alpha(c.ink, 0.72), filter: INK.edge }}>{r.year}</span>
            </Cell>
            <Cell f={f} at={t.solved} x={cols[2] + PAD} y={y} ox={tableTextW(r.solved, FS) / 2}>
              <span style={{ fontFamily: BP_FONT.ui, fontWeight: 700, fontSize: FS, color: c.ink }}>{r.solved}</span>
            </Cell>
            <Cell f={f} at={t.short} x={cols[3] + PAD} y={y} ox={tableTextW(r.short, FS) / 2}>
              <span style={{ fontFamily: BP_FONT.ui, fontWeight: 700, fontSize: FS, color: alpha(c.ink, 0.5) }}>{r.short}</span>
            </Cell>
          </React.Fragment>
        );
      })}
      {/* 行间短箭头(强调色,10 帧画出) */}
      {tt.arrows.map((a, i) => {
        const k = i + 1;
        const p = ramp(f, a, a + 10, outCubic);
        if (p <= 0 || k >= rows.length) return null;
        const pts = rowArrow(k);
        const e = pts[pts.length - 1];
        return <InkLine key={k} d={ptsD(pts)} width={4} color={c.accent} progress={p} arrow={{ x: e[0], y: e[1], angle: angleAt(pts) }} />;
      })}
      {bp && tt.back && f >= tt.back[0] ? <InkLine d={ptsD(bp)} width={4} color={c.accent} progress={ramp(f, tt.back[0], tt.back[1])} arrow={{ x: bp[bp.length - 1][0], y: bp[bp.length - 1][1], angle: angleAt(bp) }} /> : null}
    </div>
  );
};
