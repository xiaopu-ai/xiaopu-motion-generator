// layer-stack · 拆层玻璃
// 把一帧画面 / 一行字 / 一套流程,在三维空间里沿纵深一层层排开:每层是一块干净的玻璃(不染色),细线边框,左上角一张深色名牌。
// 来历:
// · 
//     → 只留「分层」这件事:玻璃不染色,层和层拉开,每层露出一大半,看得清它自己贡献了什么。
// · 适合讲图层那类内容(后景 / 中景 / 前景 / 暗角 / 拉扯 / 光晕),也能做封面主视觉。
// 🔴 CSS 3D(preserve-3d):整片要 --concurrency=1 渲(skill 的 references/pitfalls.md,并发时字会抖);
//    每层的内容按 1920×1080 排好再整体缩到 w 宽,不拿机位去放大(放大超过 1 倍就糊)。
import React from "react";
import { paperDeskFontsReady } from "../paper-desk-kit/typography";
import { FONT } from "../editorial-typekit/typekit";

paperDeskFontsReady(); // 名牌用思源宋体;只 import 不调用会被打包当成无副作用删掉

export type Layer = {
  name: string;
  node: React.ReactNode; // 按 1920×1080 画
  solid?: boolean; // 这一层自己有不透明的底(后景、纸牌),带投影
  back?: string; // 这块玻璃自己的底色(不传 = 几乎透明)
};

/** 层的名字:钉在层左上角的一张深色名牌,跟着这一层走 */
const Tab: React.FC<{ text: string; size: number }> = ({ text, size }) => (
  <div style={{ position: "absolute", left: 0, bottom: "100%", marginBottom: size * 0.3, padding: `${size * 0.16}px ${size * 0.42}px ${size * 0.22}px`, background: "linear-gradient(180deg,#262524,#171716)", borderRadius: size * 0.16, boxShadow: `${size * 0.1}px ${size * 0.16}px ${size * 0.3}px rgba(0,0,0,.34)`, whiteSpace: "nowrap" }}>
    <span style={{ fontFamily: FONT.song, fontWeight: 900, fontSize: size, lineHeight: 1, color: "#F4EEDF", transform: "scaleX(.8)", transformOrigin: "0 50%", display: "inline-block", marginRight: -size * 0.2 * text.length }}>{text}</span>
  </div>
);

export type LayerStackProps = {
  x: number; // 这摞层的中心在屏幕上的位置
  y: number;
  w: number; // 每层的宽(高按 16:9)
  layers: Layer[]; // 第 0 层在最后面
  gap?: number; // 层间距(展开到头时)
  spread?: number; // 0 = 合在一起,1 = 完全展开
  rx?: number;
  ry?: number;
  persp?: number;
  radius?: number;
  tab?: number; // 名牌字号;0 = 不出名牌。缩到封面宫格那么小时 ≥ 38
  on?: number | number[]; // 亮着的是第几层 / 哪几层(其余压一档);不传 = 都亮
  axis?: string; // 穿过各层中心的那根细线的颜色;不传 = 不画
  line?: string; // 玻璃边框的颜色
  far?: number; // 越往后越虚:最后一层的虚化 px
  zs?: number[]; // 每层自己的纵深位置(给了就不按 gap 等距排;一摞牌前面留空位时用)
  rise?: number[]; // 每层「立起来」的进度 0–1:绕底边从往后躺倒转到立直;不传 = 都立着
  lv?: number[]; // 每层的亮度(透明度)0–1,亮暗来回切时给过渡用;给了就不看 on
  lines?: (string | undefined)[]; // 某几层单独描一圈颜色(带一点外发光),比如把「讲到的那几层」描金;不给的层用 line
  blurs?: number[]; // 每层额外虚化 px(和 far 叠加),比如「记不住」时那两层虚掉
};

export const LayerStack: React.FC<LayerStackProps> = ({ x, y, w, layers, gap = 150, spread = 1, rx = -11, ry = -38, persp = 3400, radius = 22, tab = 34, on, axis, line = "rgba(25,24,25,.5)", far = 0, zs, rise, lv, lines, blurs }) => {
  const h = (w * 1080) / 1920;
  const k = w / 1920;
  const n = layers.length;
  const zOf = (i: number) => (zs ? zs[i] : (i - (n - 1) / 2) * gap * spread);
  const depth = zs ? Math.max(...zs) - Math.min(...zs) : (n - 1) * gap * spread;
  const zMid = zs ? (Math.max(...zs) + Math.min(...zs)) / 2 : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, perspective: persp }}>
      <div style={{ position: "absolute", transformStyle: "preserve-3d", transform: `rotateX(${rx}deg) rotateY(${ry}deg)` }}>
        {axis && spread > 0.05 ? (
          <div style={{ position: "absolute", left: 0, top: -1.5, width: depth + gap * 0.8, height: 3, background: axis, transformOrigin: "0 50%", transform: `translateZ(${zMid - depth / 2 - gap * 0.2}px) rotateY(-90deg)` }} />
        ) : null}
        {layers.map((L, i) => {
          const z = zOf(i);
          const dim = on !== undefined && !(Array.isArray(on) ? on.includes(i) : on === i);
          const r = rise ? Math.min(1, Math.max(0, rise[i] ?? 1)) : 1;
          if (r <= 0) return null;
          const tilt = r < 1 ? ` rotateX(${Math.pow(1 - r, 2) * 84}deg)` : ""; // 立起来:先快后慢落到直立
          const op = (lv ? (lv[i] ?? 1) : dim ? 0.5 : 1) * Math.min(1, r * 3);
          return (
            <div key={L.name + i} style={{ position: "absolute", left: -w / 2, top: -h / 2, width: w, height: h, transform: `translateZ(${z}px)${tilt}`, transformOrigin: "50% 100%", transformStyle: "preserve-3d", opacity: op, filter: far || blurs?.[i] ? `blur(${((far * (n - 1 - i)) / Math.max(1, n - 1) + (blurs?.[i] ?? 0)).toFixed(2)}px)` : undefined }}>
              <div style={{ position: "absolute", inset: 0, borderRadius: radius, overflow: "hidden", background: L.solid ? undefined : (L.back ?? "rgba(255,255,255,.05)"), boxShadow: L.solid ? "0 26px 54px rgba(0,0,0,.26)" : undefined }}>
                <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${k})`, transformOrigin: "0 0" }}>{L.node}</div>
              </div>
              {/* 玻璃的边:一圈细线 + 上沿一道很淡的高光 */}
              <div style={{ position: "absolute", inset: 0, borderRadius: radius, boxShadow: lines?.[i] ? `inset 0 0 0 3px ${lines[i]}, 0 0 22px ${lines[i]}` : `inset 0 0 0 2px ${line}, inset 0 3px 0 rgba(255,255,255,${L.solid ? 0 : 0.35})` }} />
              {tab ? <Tab text={L.name} size={tab} /> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};
/** 别名 */
export const IsoStack = LayerStack;

export type LayerStackTiming = {
  stagger?: number; // 相邻两层开始立起的间隔(帧)
  riseLen?: number; // 一层从躺倒到立直用几帧
  spreadLen?: number; // 全部立起来以后,从合拢展开到头用几帧
  hold?: number; // 展开后停几帧
};
const T0 = { stagger: 8, riseLen: 16, spreadLen: 40, hold: 60 };

/** 「逐层立起来 → 整摞展开 → 停住」这一套的总时长(帧) */
export const layerStackDuration = (n: number, t: LayerStackTiming = {}) => {
  const { stagger, riseLen, spreadLen, hold } = { ...T0, ...t };
  return (n - 1) * stagger + riseLen + spreadLen + hold;
};

/** 按帧给出 rise[] 和 spread(先快后慢):逐层立起时摞在一起(spread = from),立完再展开到 1 */
export const layerStackAnim = (frame: number, n: number, t: LayerStackTiming & { from?: number } = {}) => {
  const { stagger, riseLen, spreadLen } = { ...T0, ...t };
  const from = t.from ?? 0.18;
  const ease = (v: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 3);
  const rise = Array.from({ length: n }, (_, i) => ease((frame - i * stagger) / riseLen));
  const s0 = (n - 1) * stagger + riseLen;
  const spread = from + (1 - from) * ease((frame - s0) / spreadLen);
  return { rise, spread, settled: frame >= s0 + spreadLen };
};
