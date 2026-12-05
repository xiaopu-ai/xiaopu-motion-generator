import React, { useId } from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, useCurrentFrame } from "remotion";
import { Glint, Motes, Point, Streak } from "../fine-light/FineLight";
import { camera, type CamKey } from "../virtual-camera/VirtualCamera";
import { CastShadow, ConcreteGallery, GalleryOverlay, Reflection, type ConcreteGalleryProps } from "../concrete-gallery/ConcreteGallery";

// =====================================================================
// power-on-mark · 通电的品牌标(;讲解类质量基准段)
// 比喻:「它是光源,别人活在它的影子里」。一个标从暗剪影 → 细光沿轮廓描边 → 通电变成光源(白芯 + 窄冷雾、±3% 电流呼吸);
// 任何品牌 SVG(路径描边,最准)或 PNG / SVG 文件(轮廓用 feMorphology 抠边,左→右描出)都能用。
// 可选的配套(PowerOnStage 一次排好,也能单独用):别家射灯熄灭 + 长影拉出、视线收拢(Sightlines)、准星(Reticle)、光尘(LightDust)。
// 参数默认值 = 基准段实测( 第 1、6 节)。
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ramp = (f: number, a: number, b: number, ease: (t: number) => number = (t) => t) => interpolate(f, [a, b], [0, 1], { ...clamp, easing: ease });
const EZ = { out: Easing.out(Easing.cubic), inOut: Easing.inOut(Easing.sin), css: Easing.bezier(0.25, 0.1, 0.25, 1) };

/** 两个 #RRGGBB 线性混色(t = 0 → a,1 → b) */
export const mixHex = (a: string, b: string, t: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const k = Math.min(1, Math.max(0, t));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(",")})`;
};

/** 标的来源:① 路径(从官方 SVG 里抄 d,viewBox = [x, y, w, h]);② 图片文件(PNG / SVG,aspect = 宽 / 高) */
export type MarkPaths = { kind: "paths"; viewBox: [number, number, number, number]; paths: { d: string; lit?: string; fillRule?: "evenodd" | "nonzero" }[] };
export type MarkImage = { kind: "image"; src: string; aspect: number; /** 点亮后:original = 原图颜色;或给一个颜色把整个标染成这个色 */ lit?: "original" | string };
export type MarkSource = MarkPaths | MarkImage;
export const markAspect = (s: MarkSource) => (s.kind === "paths" ? s.viewBox[2] / s.viewBox[3] : s.aspect);

/** 点亮后的电流呼吸:±amp,两个正弦相乘(不规则但确定) */
export const humAt = (f: number, at: number, amp = 0.03) => (f > at ? 1 + amp * Math.sin((f - at) * 0.21) * Math.sin((f - at) * 0.047) : 1);

export type PowerOnMarkProps = {
  source: MarkSource;
  width: number;
  /** 0 = 暗剪影,1 = 通电 */
  lit: number;
  /** 细光描边进度 0–1(点亮前;点亮后描边随 lit 淡出) */
  trace?: number;
  /** 暗剪影色(比墙略深) */
  dark?: string;
  /** 路径模式点亮后的默认色(每条路径可用 paths[i].lit 单独给) */
  litColor?: string;
  traceColor?: string;
  /** 白芯光晕色 / 窄雾色 "r,g,b" */
  glow?: string;
  haze?: string;
  /** 光晕强度倍率(配 humAt 做呼吸) */
  hum?: number;
  /** 关掉自带光晕(比如画倒影时) */
  bare?: boolean;
};

/** 通电的标本体:自带白芯光晕 + 窄雾(drop-shadow 跟着轮廓走,不是大团光) */
export const PowerOnMark: React.FC<PowerOnMarkProps> = ({
  source,
  width,
  lit,
  trace = 0,
  dark = "#141519",
  litColor = "#F4F8FF",
  traceColor = "#DCE8FF",
  glow = "200,220,255",
  haze = "60,140,255",
  hum = 1,
  bare = false,
}) => {
  const filter = bare
    ? undefined
    : lit > 0
      ? `drop-shadow(0 0 ${3 + 2 * lit}px rgba(${glow},${0.9 * lit * hum})) drop-shadow(0 0 ${18 * lit}px rgba(${haze},${0.42 * lit * hum}))`
      : "drop-shadow(0 1px 0 rgba(255,255,255,.05))";
  return (
    <div style={{ width, height: width / markAspect(source), filter }}>
      {source.kind === "paths" ? (
        <PathsMark source={source} width={width} lit={lit} trace={trace} dark={dark} litColor={litColor} traceColor={traceColor} />
      ) : (
        <ImageMark source={source} width={width} lit={lit} trace={trace} dark={dark} traceColor={traceColor} />
      )}
    </div>
  );
};

const PathsMark: React.FC<{ source: MarkPaths; width: number; lit: number; trace: number; dark: string; litColor: string; traceColor: string }> = ({ source, width, lit, trace, dark, litColor, traceColor }) => {
  const [vx, vy, vw, vh] = source.viewBox;
  const px = vw / width; // 屏幕 1px 对应的 viewBox 单位
  return (
    <svg width={width} height={width / (vw / vh)} viewBox={`${vx} ${vy} ${vw} ${vh}`} style={{ display: "block", overflow: "visible" }}>
      {source.paths.map((p, i) => (
        <path key={i} d={p.d} fillRule={p.fillRule} fill={mixHex(dark, p.lit ?? litColor, lit)} />
      ))}
      {trace > 0 && lit < 1
        ? source.paths.map((p, i) => (
            <path
              key={`t${i}`}
              d={p.d}
              fill="none"
              stroke={traceColor}
              strokeWidth={px * 1.6}
              strokeOpacity={0.9 * (1 - lit)}
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1 - Math.min(1, Math.max(0, trace * 1.15 - i * 0.04))}
            />
          ))
        : null}
    </svg>
  );
};

/** 图片模式:暗剪影 = 用图的 alpha 做蒙版填暗色;描边 = feMorphology 腐蚀 alpha 后相减得到 1.5px 轮廓,左→右显出;点亮 = 原图(或染色)淡入 */
const ImageMark: React.FC<{ source: MarkImage; width: number; lit: number; trace: number; dark: string; traceColor: string }> = ({ source, width, lit, trace, dark, traceColor }) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const h = width / source.aspect;
  const mask: React.CSSProperties = { WebkitMaskImage: `url(${source.src})`, WebkitMaskSize: "100% 100%", maskImage: `url(${source.src})`, maskSize: "100% 100%" };
  const litMode = source.lit ?? "original";
  return (
    <div style={{ position: "relative", width, height: h }}>
      <div style={{ position: "absolute", inset: 0, background: dark, ...mask }} />
      {lit > 0 ? (
        litMode === "original" ? (
          <Img src={source.src} style={{ position: "absolute", inset: 0, width, height: h, maxWidth: "none", opacity: lit }} />
        ) : (
          <div style={{ position: "absolute", inset: 0, background: litMode, opacity: lit, ...mask }} />
        )
      ) : null}
      {trace > 0 && lit < 1 ? (
        <svg width={width} height={h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: 1 - lit }}>
          <defs>
            <filter id={`e${uid}`} x="-2%" y="-2%" width="104%" height="104%">
              <feMorphology in="SourceAlpha" operator="erode" radius={1.6} result="er" />
              <feComposite in="SourceAlpha" in2="er" operator="out" result="edge" />
              <feFlood floodColor={traceColor} result="c" />
              <feComposite in="c" in2="edge" operator="in" />
            </filter>
            <linearGradient id={`g${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset={Math.max(0, trace * 1.08 - 0.08)} stopColor="#fff" stopOpacity={1} />
              <stop offset={Math.min(1, trace * 1.08)} stopColor="#fff" stopOpacity={0} />
            </linearGradient>
            <mask id={`m${uid}`} maskUnits="userSpaceOnUse" x={0} y={0} width={width} height={h}>
              <rect x={0} y={0} width={width} height={h} fill={`url(#g${uid})`} />
            </mask>
          </defs>
          <g mask={`url(#m${uid})`}>
            <image href={source.src} x={0} y={0} width={width} height={h} preserveAspectRatio="none" filter={`url(#e${uid})`} />
          </g>
        </svg>
      ) : null}
    </div>
  );
};

/**
 * 视线:每个起点画一条二次曲线拱到同一个目标(白芯 1.4px + 6px 窄冷光,线头跑光点),错开出发、一起落定;落定后线变淡留着。
 * from / to 是同一坐标系(通常是世界坐标);departs[i] = 第 i 条出发帧,arrive = 一起落定的帧
 */
export const Sightlines: React.FC<{
  from: { x: number; y: number }[];
  to: { x: number; y: number };
  departs: number[];
  arrive: number;
  lift?: number;
  liftStep?: number;
  color?: string;
}> = ({ from, to, departs, arrive, lift = 230, liftStep = 30, color = "200,220,255" }) => {
  const f = useCurrentFrame();
  const n = from.length;
  const arcs = from.map((s, i) => ({ s, c: { x: (s.x + to.x) / 2 - 60, y: Math.min(s.y, to.y) - lift - (n - 1 - i) * liftStep }, e: to }));
  const q = (a: (typeof arcs)[number], t: number) => ({
    x: (1 - t) * (1 - t) * a.s.x + 2 * (1 - t) * t * a.c.x + t * t * a.e.x,
    y: (1 - t) * (1 - t) * a.s.y + 2 * (1 - t) * t * a.c.y + t * t * a.e.y,
  });
  const after = ramp(f, arrive, arrive + 16);
  return (
    <>
      <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {arcs.map((a, i) => {
          const p = ramp(f, departs[i] ?? departs[departs.length - 1], arrive, EZ.css);
          if (p <= 0) return null;
          const d = `M ${a.s.x} ${a.s.y} Q ${a.c.x} ${a.c.y} ${a.e.x} ${a.e.y}`;
          return (
            <g key={i}>
              <path d={d} fill="none" stroke={`rgb(${color})`} strokeWidth={6} strokeOpacity={0.12 * (1 - 0.4 * after)} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} strokeLinecap="round" />
              <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={1.4} strokeOpacity={0.85 * (1 - 0.45 * after)} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} strokeLinecap="round" />
            </g>
          );
        })}
      </svg>
      {arcs.map((a, i) => {
        const p = ramp(f, departs[i] ?? departs[departs.length - 1], arrive, EZ.css);
        if (p <= 0 || p >= 1) return null;
        const pt = q(a, p);
        return <Point key={i} x={pt.x} y={pt.y} color={`rgb(${color})`} r={3.2} />;
      })}
    </>
  );
};

/** 准星:4 个 L 角从外面收拢到目标框四周(细线、不带手柄);box = 目标的 {x, y, w, h} */
export const Reticle: React.FC<{ box: { x: number; y: number; w: number; h: number }; at: number; dur?: number; pad?: number; travel?: number; len?: number; color?: string; stroke?: number }> = ({
  box,
  at,
  dur = 12,
  pad = 34,
  travel = 70,
  len = 52,
  color = "#DCE8FF",
  stroke = 2.4,
}) => {
  const f = useCurrentFrame();
  const p = ramp(f, at, at + dur, EZ.out);
  if (p <= 0) return null;
  const d = pad + travel * (1 - p);
  const x0 = box.x - d;
  const y0 = box.y - d;
  const w = box.w + d * 2;
  const h = box.h + d * 2;
  const c: [number, number, number, number][] = [
    [x0, y0, 1, 1],
    [x0 + w, y0, -1, 1],
    [x0, y0 + h, 1, -1],
    [x0 + w, y0 + h, -1, -1],
  ];
  return (
    <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: p }}>
      {c.map(([x, y, dx, dy], i) => (
        <path key={i} d={`M ${x} ${y + dy * len} L ${x} ${y} L ${x + dx * len} ${y}`} fill="none" stroke={color} strokeWidth={stroke} strokeOpacity={0.9} />
      ))}
    </svg>
  );
};

/** 光里的浮尘:亮起后十几粒极小亮点在光源前方慢慢上飘(确定性随机,很淡) */
export const LightDust: React.FC<{ x: number; y: number; w: number; h: number; at: number; lit: number; n?: number; color?: string; seed?: string }> = ({ x, y, w, h, at, lit, n = 16, color = "200,220,255", seed = "dust" }) => {
  const f = useCurrentFrame();
  if (lit <= 0) return null;
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const x0 = x + random(`${seed}${i}x`) * w;
        const y0 = y + random(`${seed}${i}y`) * h;
        const sp = 0.15 + random(`${seed}${i}s`) * 0.25;
        const t = f - at;
        const a = lit * (0.25 + 0.35 * random(`${seed}${i}a`)) * (0.6 + 0.4 * Math.sin(t * 0.12 + i * 1.7));
        const s = 1 + random(`${seed}${i}r`) * 1.4;
        return <div key={i} style={{ position: "absolute", left: x0 + Math.sin(t * 0.03 + i) * 10 - s, top: y0 - t * sp - s, width: s * 2, height: s * 2, borderRadius: 9, background: "#fff", opacity: a, boxShadow: `0 0 4px 1px rgba(${color},.8)` }} />;
      })}
    </>
  );
};

// =====================================================================
// PowerOnStage:G7 的整套编排(展厅 + 别家一排 + 主角标 + 光的剧情 + 机位),每一块都能用 props 关掉
// =====================================================================

/** 别家:任意节点(Logo 图、道具图…),w / h = 它在世界坐标里的尺寸(底边落在墙脚线上) */
export type StageOther = { node: React.ReactNode; w: number; h: number };
/** 节拍(镜头内帧):spots = 别家射灯逐个点亮;trace = 主角描边起止;ignite = 通电开始(14 帧亮满);sight = 视线出发;stare = 一起落定;lock = 准星收拢开始 */
export type PowerOnTimeline = { spots: number[]; trace: [number, number]; ignite: number; sight?: number[]; stare?: number; lock?: number };

export const POWER_ON_DEFAULT_T: PowerOnTimeline = { spots: [12, 18, 23, 27, 31], trace: [58, 86], ignite: 86, sight: [116, 122, 126, 130, 134], stare: 148, lock: 152 };

/** 整段时长:最后一个事件 + 12 帧动作 + hold 停留 */
export const powerOnMarkDuration = (t: PowerOnTimeline = POWER_ON_DEFAULT_T, hold = 40) => Math.max(t.lock ?? 0, t.stare ?? 0, t.ignite + 40, ...(t.sight ?? [0])) + 12 + hold;

export const PowerOnStage: React.FC<{
  hero: { source: MarkSource; width: number; cx?: number };
  others?: StageOther[];
  t?: PowerOnTimeline;
  /** 总时长(给默认机位用);不传按 powerOnMarkDuration(t) */
  len?: number;
  horizon?: number;
  othersX0?: number;
  gap?: number;
  /** 主光色 "r,g,b" */
  light?: string;
  /** 虚拟机位关键帧(世界坐标);false = 不动;不传 = 照基准段:贴近别家 → 通电前一帧拉满全景 → 慢推 4% */
  camera?: CamKey[] | false;
  spotlights?: boolean;
  shadows?: boolean;
  reflections?: boolean;
  sightlines?: boolean;
  reticle?: boolean;
  dust?: boolean;
  sparkle?: boolean;
  gallery?: Partial<ConcreteGalleryProps>;
  overlay?: boolean;
  /** 屏幕层(引用条等),画在暗角上面 */
  children?: React.ReactNode;
}> = ({
  hero,
  others = [],
  t = POWER_ON_DEFAULT_T,
  len,
  horizon = 650,
  othersX0 = 108,
  gap = 30,
  light = "200,220,255",
  camera: camKeys,
  spotlights = true,
  shadows = true,
  reflections = true,
  sightlines = true,
  reticle = true,
  dust = true,
  sparkle = true,
  gallery = {},
  overlay = true,
  children,
}) => {
  const f = useCurrentFrame();
  const HZ = horizon;
  const total = len ?? powerOnMarkDuration(t);
  // 几何
  let x = othersX0;
  const geo = others.map((o) => {
    const g = { ...o, x, cx: x + o.w / 2, top: HZ - o.h };
    x += o.w + gap;
    return g;
  });
  const heroH = hero.width / markAspect(hero.source);
  const hcx = hero.cx ?? 1424;
  const hx = hcx - hero.width / 2;
  const htop = HZ - heroH;
  // 光的剧情
  const lit = ramp(f, t.ignite, t.ignite + 14, EZ.out);
  const trace = ramp(f, t.trace[0], t.trace[1], EZ.inOut);
  const spotsOff = ramp(f, t.ignite + 4, t.ignite + 24, EZ.inOut);
  const cast = ramp(f, t.ignite + 4, t.ignite + 40, EZ.inOut);
  const hum = lit > 0.99 ? humAt(f, t.ignite) : 1;
  const target = { x: hcx + 40, y: htop - 10 };
  // 机位
  const ocx = geo.length ? (geo[0].x + geo[geo.length - 1].x + geo[geo.length - 1].w) / 2 : 520;
  const lastSpot = t.spots.length ? t.spots[t.spots.length - 1] : 30;
  const keys: CamKey[] | false =
    camKeys === undefined
      ? [
          { f: -10, fx: ocx, fy: HZ - 65, z: 1.42 },
          { f: lastSpot + 23, fx: ocx + 55, fy: HZ - 68, z: 1.37 },
          { f: t.ignite - 1, fx: 948, fy: HZ - 100, z: 1 },
          { f: total, fx: 982, fy: HZ - 98, z: 1.04 },
        ]
      : camKeys;
  const cam = keys ? camera(f, keys, { ease: Easing.inOut(Easing.sin) }) : null;
  return (
    <AbsoluteFill style={{ background: "#0B0B0D", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: cam?.transform }}>
        <ConcreteGallery
          horizon={HZ}
          ambient={{ cx: ocx, w: 1200 }}
          spots={
            spotlights
              ? geo.map((g, i) => ({ cx: g.cx, w: Math.max(120, g.w * 0.8 + 40), top: g.top - 210, on: ramp(f, t.spots[i] ?? 0, (t.spots[i] ?? 0) + 5, EZ.out) * (1 - spotsOff) }))
              : []
          }
          source={{ cx: hcx, cy: htop + heroH / 2, lit: lit * hum, color: light }}
          {...gallery}
        >
          {geo.map((g, i) => {
            const on = spotlights ? ramp(f, t.spots[i] ?? 0, (t.spots[i] ?? 0) + 5, EZ.out) * (1 - spotsOff) : 0;
            return (
              <React.Fragment key={i}>
                {reflections ? (
                  <Reflection x={g.x} floorY={HZ} opacity={0.1 + 0.12 * on}>
                    <div style={{ width: g.w, height: g.h }}>{g.node}</div>
                  </Reflection>
                ) : null}
                {shadows ? (
                  <CastShadow x={g.x} top={g.top} w={g.w} h={g.h} progress={cast}>
                    {g.node}
                  </CastShadow>
                ) : null}
                <div
                  style={{
                    position: "absolute",
                    left: g.x,
                    top: g.top,
                    width: g.w,
                    height: g.h,
                    filter: `brightness(${(0.5 + 0.5 * on) * (1 - 0.22 * lit)}) saturate(${1 - 0.15 * lit}) drop-shadow(${2.5 * lit}px 0 0 rgba(${light},${0.7 * lit})) drop-shadow(-6px 10px 10px rgba(0,0,0,.55))`,
                  }}
                >
                  {g.node}
                </div>
              </React.Fragment>
            );
          })}
          {reflections ? (
            <Reflection x={hx} floorY={HZ} gap={4} opacity={0.2 * lit} blur={2.4} fade={60}>
              <PowerOnMark source={hero.source} width={hero.width} lit={lit} bare />
            </Reflection>
          ) : null}
          <div style={{ position: "absolute", left: hx, top: htop }}>
            <PowerOnMark source={hero.source} width={hero.width} lit={lit} trace={trace} hum={hum} glow={light} />
          </div>
          {sparkle ? (
            <>
              <Glint x={hx + Math.min(62, hero.width * 0.07)} y={htop + 14} g={f} at={t.ignite + 1} color="#9FC2FF" size={1.4} life={18} />
              <Streak x={hcx} y={HZ} g={f} at={t.ignite + 2} color="#BFD6FF" w={520} grow={80} life={22} a={0.9} />
            </>
          ) : null}
          {dust ? <LightDust x={hcx - 520} y={htop - 60} w={1040} h={240} at={t.ignite} lit={lit} color={light} /> : null}
          {sightlines && t.sight && t.stare != null && geo.length ? (
            <>
              <Sightlines from={geo.map((g) => ({ x: g.cx, y: g.top - 14 }))} to={target} departs={t.sight} arrive={t.stare} color={light} />
              <Glint x={target.x} y={target.y} g={f} at={t.stare} color="#B8D2FF" size={0.9} life={16} />
              <Motes x={target.x} y={target.y} g={f} at={t.stare} color="#B8D2FF" seed="pomstare" n={8} spread={1.2} />
            </>
          ) : null}
          {reticle && t.lock != null ? <Reticle box={{ x: hx, y: htop, w: hero.width, h: heroH }} at={t.lock} color={`rgb(${light})`} /> : null}
        </ConcreteGallery>
      </div>
      {overlay ? <GalleryOverlay /> : null}
      {children}
    </AbsoluteFill>
  );
};

// =====================================================================
// demo:中性示意图形(不用真实品牌)。主角 = 一枚抽象标(圆环 + 五根竖条),别家 = 五枚几何徽章
// =====================================================================

/** 主角示意标:viewBox 1200×400;圆环(evenodd)+ 五根高低不等的竖条 */
export const DEMO_MARK: MarkPaths = {
  kind: "paths",
  viewBox: [0, 0, 1200, 400],
  paths: [
    { d: "M 30 220 a 170 170 0 1 0 340 0 a 170 170 0 1 0 -340 0 Z M 92 220 a 108 108 0 1 1 216 0 a 108 108 0 1 1 -216 0 Z", fillRule: "evenodd", lit: "#9CC0FF" },
    { d: "M 440 240 h 92 v 150 h -92 Z", lit: "#F4F8FF" },
    { d: "M 572 140 h 92 v 250 h -92 Z", lit: "#F4F8FF" },
    { d: "M 704 30 h 92 v 360 h -92 Z", lit: "#F4F8FF" },
    { d: "M 836 170 h 92 v 220 h -92 Z", lit: "#F4F8FF" },
    { d: "M 968 90 h 92 v 300 h -92 Z", lit: "#F4F8FF" },
  ],
};

/** 别家的几何徽章(中性示意,带内部结构,不是纯色块) */
const Badge: React.FC<{ kind: number; size: number }> = ({ kind, size }) => {
  const s = size;
  switch (kind) {
    case 0: // 圆形印章:双圈 + 8 道刻度 + 中心星点
      return (
        <svg width={s} height={s} viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="46" fill="none" stroke="#D9D6CF" strokeWidth="4" />
          <circle cx="50" cy="50" r="34" fill="none" stroke="#D9D6CF" strokeWidth="2" />
          {Array.from({ length: 8 }).map((_, i) => (
            <line key={i} x1="50" y1="8" x2="50" y2="16" stroke="#D9D6CF" strokeWidth="3" transform={`rotate(${i * 45} 50 50)`} />
          ))}
          <path d="M50 34 L54 46 L66 46 L56 54 L60 66 L50 58 L40 66 L44 54 L34 46 L46 46 Z" fill="#D9D6CF" />
        </svg>
      );
    case 1: // 琥珀圆角方 + 白色波纹
      return (
        <svg width={s} height={s} viewBox="0 0 100 100">
          <rect x="4" y="4" width="92" height="92" rx="22" fill="#D99A2B" />
          {[30, 48, 66].map((y) => (
            <path key={y} d={`M22 ${y} q 14 -12 28 0 t 28 0`} fill="none" stroke="#FFF8EC" strokeWidth="7" strokeLinecap="round" />
          ))}
        </svg>
      );
    case 2: // 字标:圆点 + 「orbit」
      return (
        <svg width={s * 2.6} height={s * 0.6} viewBox="0 0 260 60">
          <circle cx="26" cy="30" r="20" fill="none" stroke="#E8E6E1" strokeWidth="6" />
          <circle cx="40" cy="16" r="7" fill="#E8E6E1" />
          <text x="62" y="44" fontFamily="Inter, sans-serif" fontWeight="700" fontSize="42" fill="#E8E6E1" letterSpacing="-1">orbit</text>
        </svg>
      );
    case 3: // 六边形 + 内三角
      return (
        <svg width={s} height={s} viewBox="0 0 100 100">
          <path d="M50 4 L90 27 L90 73 L50 96 L10 73 L10 27 Z" fill="none" stroke="#C9CDD6" strokeWidth="6" strokeLinejoin="round" />
          <path d="M50 30 L70 66 L30 66 Z" fill="#C9CDD6" />
        </svg>
      );
    default: // 青绿圆角方 + 白色双折线
      return (
        <svg width={s} height={s} viewBox="0 0 100 100">
          <rect x="4" y="4" width="92" height="92" rx="22" fill="#2F8C84" />
          <path d="M26 64 L44 40 L58 56 L76 32" fill="none" stroke="#F2FFFC" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
};
const DEMO_OTHERS: StageOther[] = [
  { node: <Badge kind={0} size={86} />, w: 86, h: 86 },
  { node: <Badge kind={1} size={76} />, w: 76, h: 76 },
  { node: <Badge kind={2} size={70} />, w: 182, h: 42 },
  { node: <Badge kind={3} size={74} />, w: 74, h: 74 },
  { node: <Badge kind={4} size={76} />, w: 76, h: 76 },
];

export const POWER_ON_MARK_DEMO_DURATION = powerOnMarkDuration(POWER_ON_DEFAULT_T, 50);
export const PowerOnMarkDemo: React.FC = () => <PowerOnStage hero={{ source: DEMO_MARK, width: 640, cx: 1380 }} others={DEMO_OTHERS} len={POWER_ON_MARK_DEMO_DURATION} />;

/** 图片模式 demo:同一枚示意标做成 SVG 文件(data URL)传进去,验证 feMorphology 抠边描边 + 原色点亮;不带别家 */
const DEMO_MARK_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400">${DEMO_MARK.paths.map((p) => `<path d="${p.d}" fill="${p.lit === "#F4F8FF" ? "#E9EEF8" : "#6FA0F5"}"${p.fillRule ? ` fill-rule="${p.fillRule}"` : ""}/>`).join("")}</svg>`,
)}`;
export const POWER_ON_MARK_IMAGE_DEMO_DURATION = 110;
export const PowerOnMarkImageDemo: React.FC = () => (
  <PowerOnStage
    hero={{ source: { kind: "image", src: DEMO_MARK_SVG, aspect: 3 }, width: 720, cx: 960 }}
    t={{ spots: [], trace: [10, 40], ignite: 40 }}
    camera={[
      { f: 0, fx: 960, fy: 520, z: 1.12 },
      { f: POWER_ON_MARK_IMAGE_DEMO_DURATION, fx: 960, fy: 530, z: 1.18 },
    ]}
    len={POWER_ON_MARK_IMAGE_DEMO_DURATION}
  />
);
