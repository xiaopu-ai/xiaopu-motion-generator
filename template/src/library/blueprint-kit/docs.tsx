import React from "react";
import { BP_FONT, alpha, useBP } from "./theme";

// =====================================================================
// docs.tsx · 真实文件缩略页。真实素材组件。
// 不用任何品牌 Logo(不生成品牌 Logo),画成系统预览缩略图的样子:
// 文件类型色条 + 扩展名角标 + 有内容的页面(标题、段落、表格、图、幻灯片版式)。都是浮在纸上的实物,带投影。
// =====================================================================

export const SHADOW = {
  /** 浮在纸上的普通实物 */
  float: "-10px 16px 22px rgba(0,0,0,.24), 0 0 0 1px rgba(0,0,0,.05)",
  /** 叠放时的前景(更强、更远) */
  front: "-18px 30px 44px rgba(0,0,0,.34), 0 0 0 1px rgba(0,0,0,.06)",
};

export type DocKind = "docx" | "pdf" | "pptx" | "xlsx" | "scan" | "png" | "chat" | "md";
const KIND: Record<DocKind, { label: string; color: string }> = {
  docx: { label: "DOCX", color: "#2B579A" },
  pdf: { label: "PDF", color: "#C8322E" },
  pptx: { label: "PPTX", color: "#C9502A" },
  xlsx: { label: "XLSX", color: "#1F7A4C" },
  scan: { label: "扫描件", color: "#6B5E4A" },
  png: { label: "截图", color: "#5C6B7A" },
  chat: { label: "群聊", color: "#3C8C5A" },
  md: { label: "MD", color: "#3B3F46" },
};

const Lines: React.FC<{ n: number; w?: number[]; h?: number; gap?: number; color?: string }> = ({ n, w = [100, 92, 96, 70], h = 8, gap = 10, color }) => (
  <div style={{ display: "flex", flexDirection: "column", gap }}>
    {Array.from({ length: n }, (_, i) => (
      <div key={i} style={{ width: `${w[i % w.length]}%`, height: h, borderRadius: h / 2, background: color ?? "rgba(30,32,36,.18)" }} />
    ))}
  </div>
);

/** 一个文件的缩略页(系统预览样子) */
export const DocThumb: React.FC<{ kind: DocKind; name: string; w?: number; title?: string; rot?: number; shadow?: string; children?: React.ReactNode }> = ({ kind, name, w = 300, title, rot = 0, shadow = SHADOW.float, children }) => {
  const k = KIND[kind];
  const h = kind === "pptx" ? w * 0.62 : kind === "chat" || kind === "png" ? w * 0.9 : w * 1.3;
  const pad = w * 0.08;
  return (
    <div style={{ width: w, transform: `rotate(${rot}deg)` }}>
      <div style={{ position: "relative", width: w, height: h, background: kind === "scan" ? "#EDE8DC" : "#FFFFFF", borderRadius: kind === "pptx" ? 6 : 4, boxShadow: shadow, overflow: "hidden" }}>
        <div style={{ height: w * 0.045, background: k.color }} />
        <div style={{ position: "absolute", left: pad, top: pad + w * 0.05, right: pad, bottom: pad }}>
          {children ?? <DefaultBody kind={kind} w={w} title={title} />}
        </div>
        {kind === "scan" ? <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 70% 20%, rgba(255,255,255,.18), rgba(0,0,0,.08))", mixBlendMode: "multiply" }} /> : null}
        <div style={{ position: "absolute", right: w * 0.04, bottom: w * 0.04, padding: `${w * 0.012}px ${w * 0.03}px`, borderRadius: 4, background: k.color, color: "#fff", fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: w * 0.05 }}>{k.label}</div>
      </div>
      <div style={{ marginTop: w * 0.05, fontFamily: BP_FONT.ui, fontWeight: 700, fontSize: Math.max(18, w * 0.07), color: "#16171A", textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</div>
    </div>
  );
};

const DefaultBody: React.FC<{ kind: DocKind; w: number; title?: string }> = ({ kind, w, title }) => {
  const t = (s: number) => ({ fontFamily: BP_FONT.ui, fontWeight: 700, fontSize: w * s, color: "#16171A", whiteSpace: "nowrap" as const, overflow: "hidden" as const });
  if (kind === "xlsx") {
    return (
      <div>
        <div style={t(0.055)}>{title ?? "差旅标准"}</div>
        <div style={{ marginTop: w * 0.04, display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr", border: "1px solid rgba(0,0,0,.18)" }}>
          {["城市", "普通", "经理", "一类", "450", "600", "二类", "350", "450", "三类", "280", "350"].map((s, i) => (
            <div key={i} style={{ padding: `${w * 0.012}px ${w * 0.02}px`, fontFamily: BP_FONT.ui, fontSize: w * 0.04, fontWeight: i < 3 ? 700 : 500, background: i < 3 ? "rgba(31,122,76,.12)" : "transparent", borderRight: "1px solid rgba(0,0,0,.1)", borderBottom: "1px solid rgba(0,0,0,.1)", color: "#16171A" }}>{s}</div>
          ))}
        </div>
      </div>
    );
  }
  if (kind === "pptx") {
    return (
      <div style={{ display: "flex", gap: w * 0.04, height: "100%" }}>
        <div style={{ flex: 1.2 }}>
          <div style={t(0.06)}>{title ?? "新员工入职培训"}</div>
          <div style={{ marginTop: w * 0.03 }}><Lines n={3} h={w * 0.022} gap={w * 0.02} /></div>
        </div>
        <div style={{ flex: 1, borderRadius: 4, background: "linear-gradient(135deg, rgba(201,80,42,.28), rgba(201,80,42,.08))" }} />
      </div>
    );
  }
  if (kind === "chat") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: w * 0.03 }}>
        {[["l", "这个应该能报吧?"], ["r", "我问问财务"], ["l", "上次小王就报了"], ["r", "那应该能报"]].map(([s, txt], i) => (
          <div key={i} style={{ alignSelf: s === "l" ? "flex-start" : "flex-end", maxWidth: "78%", padding: `${w * 0.018}px ${w * 0.03}px`, borderRadius: w * 0.03, background: s === "l" ? "#F0F0F2" : "#95EC69", fontFamily: BP_FONT.ui, fontSize: w * 0.045, color: "#16171A", whiteSpace: "nowrap" }}>{txt}</div>
        ))}
      </div>
    );
  }
  if (kind === "png") {
    return (
      <div style={{ height: "100%", display: "flex", flexDirection: "column", gap: w * 0.03 }}>
        <div style={{ height: w * 0.06, borderRadius: 4, background: "rgba(0,0,0,.08)" }} />
        <div style={{ flex: 1, display: "flex", gap: w * 0.03 }}>
          <div style={{ width: "28%", borderRadius: 4, background: "rgba(0,0,0,.06)" }} />
          <div style={{ flex: 1 }}><Lines n={5} h={w * 0.022} gap={w * 0.025} /></div>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div style={t(0.062)}>{title ?? "示例公司员工手册"}</div>
      <div style={{ marginTop: w * 0.04 }}><Lines n={4} h={w * 0.022} gap={w * 0.024} color={kind === "scan" ? "rgba(60,50,30,.28)" : undefined} /></div>
      <div style={{ marginTop: w * 0.05, height: w * 0.22, borderRadius: 3, background: kind === "pdf" ? "rgba(200,50,46,.10)" : "rgba(43,87,154,.08)" }} />
      <div style={{ marginTop: w * 0.05 }}><Lines n={3} h={w * 0.022} gap={w * 0.024} color={kind === "scan" ? "rgba(60,50,30,.28)" : undefined} /></div>
      {kind === "scan" ? <div style={{ position: "absolute", right: w * 0.04, bottom: w * 0.2, width: w * 0.24, height: w * 0.24, borderRadius: "50%", border: `${w * 0.012}px solid rgba(190,40,40,.55)`, transform: "rotate(-14deg)" }} /> : null}
    </div>
  );
};

/** 一份真实的长文档页(员工手册 / 制度):左边目录、右边正文,当证据用 */
export const ManualPage: React.FC<{ w?: number; title: string; sub?: string; toc: string[]; lit?: number; shadow?: string }> = ({ w = 560, title, sub, toc, lit, shadow = SHADOW.float }) => {
  const c = useBP();
  return (
    <div style={{ width: w, background: "#fff", borderRadius: 4, boxShadow: shadow, padding: w * 0.07, boxSizing: "border-box", fontFamily: BP_FONT.ui }}>
      <div style={{ height: 6, background: "#2B579A", margin: `${-w * 0.07}px ${-w * 0.07}px ${w * 0.05}px` }} />
      <div style={{ fontWeight: 800, fontSize: w * 0.058, color: c.ink }}>{title}</div>
      {sub ? <div style={{ fontWeight: 500, fontSize: w * 0.034, color: alpha(c.ink, 0.5), marginTop: 4 }}>{sub}</div> : null}
      <div style={{ marginTop: w * 0.04 }}>
        {toc.map((t, i) => (
          <div key={t} style={{ display: "flex", justifyContent: "space-between", padding: `${w * 0.016}px ${w * 0.02}px`, margin: `0 ${-w * 0.02}px`, borderRadius: 4, fontSize: w * 0.04, fontWeight: i === lit ? 800 : 500, color: i === lit ? c.accent : alpha(c.ink, 0.78), background: i === lit ? alpha(c.accent, 0.1) : "transparent", borderBottom: `1px dashed ${alpha(c.ink, 0.12)}` }}>
            <span style={{ whiteSpace: "nowrap" }}>{t}</span>
            <span style={{ fontFamily: BP_FONT.mono, color: alpha(c.ink, 0.4) }}>{12 + i * 7}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
