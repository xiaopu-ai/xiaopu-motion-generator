import React, { useId } from "react";
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame } from "remotion";
import { EdgeDof, SHADOW } from "./fx";

// =====================================================================
// paper-desk-kit · 证据类组件
// 照参考片原片:出处标签(134s / 137.5s)、左上灰色信息来源(参考片 168s)、新闻截图出血 + 景深 + 荧光笔(4.5s)、
// 黑条引用(参考片 168s / 256s)、社交帖子放大出血(137.5s)。截帧对照:
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** 荧光笔 11 帧实测前缘曲线(同 fx.tsx Highlighter) */
const HL_KEY = [0, 0.06, 0.12, 0.2, 0.32, 0.48, 0.62, 0.77, 0.85, 0.93, 0.98, 1];
export const markerProgress = (f: number) => interpolate(f, HL_KEY.map((_, i) => i), HL_KEY, clamp);

/** 出处标签的深色底条:半透明深灰 + 13px 细网格纹 + 1px 亮边(照134s 放大取证) */
const BAR_BG =
  "repeating-linear-gradient(0deg, rgba(255,255,255,.06) 0 1px, transparent 1px 13px), repeating-linear-gradient(90deg, rgba(255,255,255,.06) 0 1px, transparent 1px 13px), rgba(26,26,26,.64)";

/** 出处标签里的关键短语(浅黄 #F3FA90) */
export const Key: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = "#F3FA90" }) => <span style={{ color }}>{children}</span>;

/**
 * 左上角大字标题(替代 SourceTag):写这一镜「是什么」,不写出处、不写免责。
 * 这类小字画面脏、败坏信任感,不要出现;
 * 需要标注就做成有设计感的大字标题,例:群聊界面 →「Agent 群聊」。
 * - 字:UI Sans SC Bold(sans)或思源宋体 900 压 84%(serif)
 * - 材质:ink = 亮底上的枪灰金属(底边 1.5px 亮线 = 压印感);chrome = 暗底上的银色金属。落定后一道高光从左扫到右
 * - scrim:放在实拍上时左上角加一片柔和压暗(不是底框)
 */
export const CornerTitle: React.FC<{
  text: React.ReactNode;
  at?: number;
  tone?: "ink" | "chrome";
  face?: "sans" | "serif";
  size?: number;
  x?: number;
  y?: number;
  scrim?: boolean;
 /** 落定后一道白色高光扫过。🔴 默认关 */
  glint?: boolean;
}> = ({ text, at = 4, tone = "ink", face = "serif", size = 92, x = 64, y = 46, scrim = false, glint: glintOn = false }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [at, at + 14], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const blur = interpolate(f, [at, at + 12], [10, 0], clamp);
  const glint = interpolate(f, [at + 12, at + 36], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const fill =
    tone === "ink"
      ? "linear-gradient(180deg, #74737F 0%, #34343C 30%, #141418 50%, #55545F 64%, #26262C 82%, #121215 100%)"
      : "linear-gradient(180deg, #FFFFFF 0%, #F3F1EC 34%, #B9B6AE 50%, #EAE7E0 66%, #FFFFFF 100%)";
  const lift =
    tone === "ink"
      ? "drop-shadow(0 1.5px 0 rgba(255,255,255,.85)) drop-shadow(0 12px 22px rgba(20,20,30,.20))"
      : "drop-shadow(0 -1px 0 rgba(0,0,0,.35)) drop-shadow(0 10px 26px rgba(0,0,0,.55))";
  const font: React.CSSProperties =
    face === "sans"
      ? { fontFamily: '"UI Sans SC"', fontWeight: 700, fontSize: size, letterSpacing: size * 0.01 }
      : { fontFamily: '"Noto Serif SC"', fontWeight: 900, fontSize: size * 1.06, letterSpacing: size * 0.02, transform: "scaleX(.84)", transformOrigin: "0 0" };
  const glyphs = (bg: string, extra?: React.CSSProperties) => (
    <span style={{ display: "inline-block", lineHeight: 1.12, whiteSpace: "nowrap", ...font, background: bg, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", ...extra }}>{text}</span>
  );
  const band = `linear-gradient(105deg, transparent ${glint * 140 - 40}%, rgba(255,255,255,${tone === "ink" ? 0.55 : 0.95}) ${glint * 140 - 30}%, transparent ${glint * 140 - 20}%)`;
  return (
    <>
      {scrim ? <AbsoluteFill style={{ background: `radial-gradient(ellipse 1100px 420px at 0 0, rgba(0,0,0,${0.62 * p}), transparent 72%)` }} /> : null}
      <div style={{ position: "absolute", left: x, top: y, opacity: p, transform: `translateY(${(1 - p) * 16}px)`, filter: `${lift}${blur > 0.2 ? ` blur(${blur.toFixed(2)}px)` : ""}` }}>
        <div style={{ position: "relative" }}>
          {glyphs(fill)}
          {glintOn && glint > 0 && glint < 1 ? <div style={{ position: "absolute", left: 0, top: 0 }}>{glyphs(band)}</div> : null}
        </div>
      </div>
    </>
  );
};

/**
 * ⚠️ 不再推荐(小字出处 / 免责说明败坏信任感),左上角改用 CornerTitle。留着给旧片段对照。
 * 出处标签,放左上角,不贴底部字幕。
 * - bar(照片 / 暗底 / 截图上):中文 思源宋体 800 米白 #F3EFD8,关键短语用 <Key>;下一行英文 Noto Serif 斜体;每行垫深色网格底条;整组横向压到 80.6%
 * - plain(纸底上):浅灰 UI Sans SC 小字「信息来源 XX」,前面一个小文档图标(照参考片 168s「信息来源Aistart.ai」)
 */
export const SourceTag: React.FC<{
  cn: React.ReactNode;
  en?: string;
  x?: number;
  y?: number;
  variant?: "bar" | "plain";
  size?: number;
  opacity?: number;
  style?: React.CSSProperties;
}> = ({ cn, en, x = 40, y = 44, variant = "bar", size = 48, opacity = 1, style }) => {
  if (variant === "plain") {
    return (
      <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", gap: 12, fontFamily: '"UI Sans SC"', fontSize: 30, color: "#8E8B85", whiteSpace: "nowrap", opacity, ...style }}>
        <svg width="30" height="34" viewBox="0 0 30 34" fill="none">
          <path d="M3 2.5h15l8.5 8.5v20.5H3z" stroke="#9C9891" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M18 2.5V11h8.5M8 17h14M8 22.5h14M8 28h9" stroke="#9C9891" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
        {cn}
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: "scaleX(.806)", transformOrigin: "0 0", opacity, ...style }}>
      <div style={{ display: "inline-block", background: BAR_BG, border: "1px solid rgba(255,255,255,.10)", padding: `${size * 0.08}px ${size * 0.3}px ${size * 0.14}px`, fontFamily: '"Noto Serif SC"', fontWeight: 800, fontSize: size, lineHeight: 1.22, color: "#F3EFD8", whiteSpace: "nowrap" }}>
        {cn}
      </div>
      {en ? (
        <div>
          <div style={{ display: "inline-block", marginTop: size * 0.26, background: BAR_BG, border: "1px solid rgba(255,255,255,.08)", padding: `${size * 0.05}px ${size * 0.24}px`, fontFamily: '"Noto Serif"', fontStyle: "italic", fontWeight: 700, fontSize: size * 0.44, lineHeight: 1.3, color: "#EDE9D6", whiteSpace: "nowrap" }}>
            {en}
          </div>
        </div>
      ) : null}
    </div>
  );
};

export type Mark = {
  /** 图片像素坐标 [x, y, w, h](marks.json 里量好的) */
  rect: [number, number, number, number];
  at: number;
  /** marker = 黄色荧光笔(正片叠底,字还是黑的);block = 实色块 + 反白字交给调用方 */
  color?: string;
  pad?: number;
};

/**
 * 新闻 / 官方页面截图:出血放大、3D 倾斜、左右边缘景深、荧光笔按图片像素坐标扫过关键句(照4.5s)。
 * src 是按标题区裁好的截图;scale = 屏幕像素 / 图片像素
 */
export const NewsShot: React.FC<{
  src: string;
  w: number;
  h: number;
  scale: number;
  x: number;
  y: number;
  rotateX?: number;
  rotateY?: number;
  rotateZ?: number;
  perspective?: number;
  marks?: Mark[];
  dof?: number;
  band?: [number, number];
  shadow?: string;
  filter?: string;
  /** 只露出上面这么多图片像素(裁掉下半截,比如配图) */
  cropH?: number;
  /** 从图片第几行开始露(裁掉上半截);marks 仍用整张图的坐标 */
  cropY?: number;
  /** 跟着截图一起倾斜的叠加层(手绘下划线、圈等),坐标 = 图片像素 × scale,已减去 cropY */
  children?: React.ReactNode;
}> = ({ src, w, h, scale, x, y, rotateX = 0, rotateY = 0, rotateZ = 0, perspective = 2400, marks = [], dof = 3, band = [16, 84], shadow = SHADOW.card, filter, cropH, cropY = 0, children }) => {
  const f = useCurrentFrame();
  const page = (
    <AbsoluteFill style={{ perspective }}>
      <div
        style={{
          position: "absolute",
          left: x,
          top: y,
          width: w * scale,
          height: (cropH ?? h - cropY) * scale,
          overflow: "hidden",
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg)`,
          boxShadow: shadow,
          background: "#FFFFFF",
          filter,
        }}
      >
        <Img src={src} style={{ position: "absolute", left: 0, top: -cropY * scale, width: w * scale, height: h * scale, maxWidth: "none", display: "block" }} />
        {marks.map((m, i) => {
          const p = markerProgress(f - m.at);
          if (p <= 0) return null;
          const pad = (m.pad ?? 6) * scale;
          const [mx, my, mw, mh] = m.rect;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: mx * scale - pad,
                top: (my - cropY) * scale + mh * scale * 0.06,
                width: mw * scale + pad * 2,
                height: mh * scale * 0.9,
                background: m.color ?? "#F7F704",
                mixBlendMode: "multiply",
                clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`,
              }}
            />
          );
        })}
        {children}
      </div>
    </AbsoluteFill>
  );
  return dof > 0 ? (
    <EdgeDof blur={dof} band={band}>
      {page}
    </EdgeDof>
  ) : (
    page
  );
};

/**
 * 黑条引用(照参考片 168s / 256s 双语卡):中文一行一条黑色直角条 + 白色思源宋体 900;英文用黑色胶囊 + PT Serif。
 * 关键短语用 <Key color="…"> 着色
 */
export const QuoteBar: React.FC<{
  lines: { text: React.ReactNode; en?: boolean }[];
  x: number;
  y: number;
  size?: number;
  style?: React.CSSProperties;
}> = ({ lines, x, y, size = 62, style }) => (
  <div style={{ position: "absolute", left: x, top: y, ...style }}>
    {lines.map((l, i) => (
      <div key={i} style={{ marginTop: i ? size * 0.28 : 0 }}>
        <div
          style={{
            display: "inline-block",
            background: "#121212",
            borderRadius: l.en ? 999 : 0,
            padding: l.en ? `${size * 0.12}px ${size * 0.5}px` : `${size * 0.14}px ${size * 0.34}px ${size * 0.18}px`,
            boxShadow: "-10px 18px 26px rgba(0,0,0,.32)",
            whiteSpace: "nowrap",
            ...(l.en
              ? { fontFamily: '"PT Serif"', fontWeight: 700, fontSize: size * 0.6, color: "#EDEDED" }
              : { fontFamily: '"Noto Serif SC"', fontWeight: 900, fontSize: size, color: "#F2F2F2", letterSpacing: 2, lineHeight: 1.2 }),
          }}
        >
          {l.text}
        </div>
      </div>
    ))}
  </div>
);

/** 点赞数显示:过万写成「1.3万」(和国内 App 一致) */
export const likeText = (n: number) => (n >= 10000 ? `${(n / 10000).toFixed(1)}万` : `${Math.round(n)}`);

/** likes / time 不写就不显示:没有出处的点赞数、发布时间不要编 */
export type ThreadComment = { text: string; likes?: number; at: number; time?: string };

/**
 * 模拟评论区(暗色 App 界面,不仿任何平台):上面一条帖子,下面评论逐条浮现,每条点赞数从 0 线性滚到值、心形变红。
 * 用户名 / 头像统一打码(不露网友 ID)。标题栏默认「评论」,不写「(整理)」这类小字免责
 */
export const CommentThread: React.FC<{
  post: { text: React.ReactNode; image?: string; time: string };
  comments: ThreadComment[];
  width?: number;
  header?: string;
  count?: string;
  rollFrames?: number;
  style?: React.CSSProperties;
}> = ({ post, comments, width = 1500, header = "评论", count, rollFrames = 30, style }) => {
  const f = useCurrentFrame();
  const blurName = (w: number) => <div style={{ width: w, height: 24, borderRadius: 6, background: "linear-gradient(90deg,#5A5A5E,#46464A)", filter: "blur(4px)" }} />;
  return (
    <div style={{ width, background: "#111113", borderRadius: 34, boxShadow: "-28px 48px 60px rgba(0,0,0,.5)", border: "1px solid rgba(255,255,255,.06)", fontFamily: '"UI Sans SC", "Inter", sans-serif', color: "#EDEDEF", overflow: "hidden", ...style }}>
      {/* 帖子 */}
      <div style={{ padding: "44px 56px 36px", display: "flex", gap: 30 }}>
        <div style={{ width: 92, height: 92, borderRadius: 46, background: "linear-gradient(135deg,#3C3C42,#2A2A2E)", filter: "blur(3px)", flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            {blurName(220)}
            <span style={{ fontSize: 28, color: "#8A8A90" }}>{post.time}</span>
          </div>
          <div style={{ fontSize: 46, lineHeight: 1.45, marginTop: 18, color: "#F2F2F4" }}>{post.text}</div>
          {post.image ? <Img src={post.image} style={{ marginTop: 26, width: 560, height: 315, objectFit: "cover", borderRadius: 18, maxWidth: "none", display: "block" }} /> : null}
        </div>
      </div>
      <div style={{ height: 1, background: "rgba(255,255,255,.08)", margin: "0 56px" }} />
      <div style={{ padding: "30px 56px 8px", display: "flex", alignItems: "baseline", gap: 18 }}>
        <span style={{ fontSize: 36, fontWeight: 700 }}>{header}</span>
        {count ? <span style={{ fontSize: 30, color: "#8A8A90" }}>{count}</span> : null}
      </div>
      {/* 评论:逐条出现(上浮 + 淡入 8 帧),点赞数滚动 rollFrames 帧 */}
      <div style={{ padding: "8px 56px 60px" }}>
        {comments.map((c, i) => {
          const t = f - c.at;
          // 入场「小标签」:上移 36px(outQuad 10f)+ 线性淡入 12f + 模糊 14→0(14f);计数器线性、到值即停
          const inP = interpolate(t, [0, 10], [0, 1], { ...clamp, easing: (x) => 1 - (1 - x) * (1 - x) });
          const op = interpolate(t, [0, 12], [0, 1], clamp);
          const bl = interpolate(t, [0, 14], [14, 0], clamp);
          const n = c.likes != null ? interpolate(t, [4, 4 + rollFrames], [0, c.likes], clamp) : null;
          const liked = t >= 4;
          return (
            <div key={i} style={{ display: "flex", gap: 26, padding: "26px 0", borderBottom: i < comments.length - 1 ? "1px solid rgba(255,255,255,.05)" : "none", opacity: op, transform: `translateY(${(1 - inP) * 36}px)`, filter: bl > 0.3 ? `blur(${bl.toFixed(1)}px)` : undefined }}>
              <div style={{ width: 76, height: 76, borderRadius: 38, background: `linear-gradient(135deg,${["#4A4A50", "#3E4046", "#4E4A48", "#44464C"][i % 4]},#2C2C30)`, filter: "blur(2.5px)", flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                {blurName(140 + (i % 3) * 36)}
                <div style={{ fontSize: 50, fontWeight: 700, lineHeight: 1.35, marginTop: 14, whiteSpace: "nowrap" }}>{c.text}</div>
                {c.time ? <div style={{ fontSize: 26, color: "#77777D", marginTop: 12 }}>{c.time}</div> : null}
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, paddingTop: 36, width: 130, flexShrink: 0 }}>
                <svg width="44" height="40" viewBox="0 0 24 22">
                  <path d="M12 21s-8.5-5.3-10.4-10.2C.3 7.2 2.6 3 6.6 3c2.3 0 3.8 1.3 5.4 3.2C13.6 4.3 15.1 3 17.4 3c4 0 6.3 4.2 5 7.8C20.5 15.7 12 21 12 21z" fill={liked ? "#FF4D6A" : "none"} stroke={liked ? "#FF4D6A" : "#8A8A90"} strokeWidth="1.8" />
                </svg>
                {n != null ? (
                  <span style={{ fontSize: 30, color: liked ? "#FF7A8E" : "#8A8A90", fontVariantNumeric: "tabular-nums", fontFamily: '"Inter", "UI Sans SC"', fontOpticalSizing: "none", fontWeight: 600 }}>{likeText(n)}</span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── 全屏文章:镜头跟到关键句,其余压暗 ────────────────────────────────────
/**
 * 镜头关键帧:让图片上的点 (x, y)(图片像素)落在屏幕 anchor 上,缩放 zoom(1 = 图片宽铺满 1920)。
 * 第一个关键帧是起始状态;之后每个关键帧从 at 开始移动,走 dur 帧(缓入缓出)。
 */
export type ArticleCam = { at: number; x: number; y: number; zoom: number; dur?: number };
/** 对焦:从 at 起,focus 以外的区域压暗、虚化;rects 是图片像素 [x, y, w, h],可以多段(折行) */
export type ArticleFocusSpot = { at: number; rects: [number, number, number, number][]; dur?: number };

/**
 * 全屏对焦舞台(引用一篇文章 / 一条评论里的一句话,不要截成小模块,
 * 而是整篇平铺放大到全屏,镜头跟着口播移到这句话上,整体压暗、这句亮着,前景再叠道具 / 标签)。
 * content 是 w×h 的整页内容(截图或界面组件);超出部分用 pageBg 补齐;
 * marks 是荧光笔(同 NewsShot),overlay 是跟着页面走的叠加层(手绘线等,页面坐标),focus 是压暗对焦。
 */
export const FocusStage: React.FC<{
  w: number;
  h: number;
  content: React.ReactNode;
  cams: ArticleCam[];
  marks?: Mark[];
  overlay?: React.ReactNode;
  focus?: ArticleFocusSpot[];
  /** 对焦时焦点以外压暗多少(0–1) */
  dim?: number;
  /** 对焦时焦点以外虚化多少(屏幕 px) */
  blur?: number;
  /** 从一开始就整体压暗一点(0–1),给前景让出层次 */
  baseDim?: number;
  pageBg?: string;
  anchor?: [number, number];
  /** 整页很轻的透视倾斜(度),默认平铺 */
  tilt?: number;
}> = ({ w, h, content, cams, marks = [], overlay, focus = [], dim = 0.34, blur = 1.6, baseDim = 0.06, pageBg = "#FFFFFF", anchor = [960, 470], tilt = 0 }) => {
  const f = useCurrentFrame();
  let cam = cams[0];
  for (let i = 1; i < cams.length; i++) {
    const c = cams[i];
    const d = c.dur ?? 24;
    if (f <= c.at) break;
    const t = interpolate(f, [c.at, c.at + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
    cam = { at: c.at, x: cam.x + (c.x - cam.x) * t, y: cam.y + (c.y - cam.y) * t, zoom: cam.zoom + (c.zoom - cam.zoom) * t };
  }
  const s = (1920 / w) * cam.zoom;
  const tx = anchor[0] - cam.x * s;
  const ty = anchor[1] - cam.y * s;
  const spot = [...focus].reverse().find((sp) => f >= sp.at);
  const k = spot ? interpolate(f, [spot.at, spot.at + (spot.dur ?? 12)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const pad = 14;
  const holes = spot ? spot.rects.map(([x, y, rw, rh]) => [x - pad, y - pad * 0.7, rw + pad * 2, rh + pad * 1.4] as const) : [];
  const maskId = `af-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const BIG = 6000;
  const place: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: w, height: h, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${s})` };
  const page = (extra?: React.CSSProperties) => (
    <div style={{ ...place, ...extra }}>
      <div style={{ position: "absolute", left: -BIG, top: -BIG, width: w + BIG * 2, height: h + BIG * 2, background: pageBg }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h }}>{content}</div>
      {marks.map((m, i) => {
        const p = markerProgress(f - m.at);
        if (p <= 0) return null;
        const mp = m.pad ?? 6;
        const [mx, my, mw, mh] = m.rect;
        return <div key={i} style={{ position: "absolute", left: mx - mp, top: my + mh * 0.06, width: mw + mp * 2, height: mh * 0.9, background: m.color ?? "#F7F704", mixBlendMode: "multiply", clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` }} />;
      })}
      {overlay}
    </div>
  );
  return (
    <AbsoluteFill style={{ background: pageBg, overflow: "hidden", perspective: tilt ? 2600 : undefined }}>
      <AbsoluteFill style={{ transform: tilt ? `rotateX(${tilt}deg)` : undefined }}>
        {/* 底层:整页(对焦时虚化) */}
        {page({ filter: k > 0 && blur > 0 ? `blur(${(blur * k) / s}px)` : undefined })}
        {/* 焦点:同一页清晰地再画一遍,只露焦点框 */}
        {k > 0 ? page({ clipPath: `path('${holes.map(([x, y, rw, rh]) => `M ${x} ${y} h ${rw} v ${rh} h ${-rw} Z`).join(" ")}')` }) : null}
        {/* 压暗:暗色一层,焦点框挖空(羽化),跟着页面走 */}
        <div style={{ ...place, pointerEvents: "none" }}>
          <svg style={{ position: "absolute", left: -BIG, top: -BIG, overflow: "visible" }} width={w + BIG * 2} height={h + BIG * 2}>
            <defs>
              <filter id={`${maskId}-f`} x="-10%" y="-10%" width="120%" height="120%">
                <feGaussianBlur stdDeviation={10} />
              </filter>
              <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={w + BIG * 2} height={h + BIG * 2}>
                <rect x={0} y={0} width={w + BIG * 2} height={h + BIG * 2} fill="white" />
                <g filter={`url(#${maskId}-f)`}>
                  {holes.map(([x, y, rw, rh], i) => (
                    <rect key={i} x={x + BIG} y={y + BIG} width={rw} height={rh} rx={10} fill="black" />
                  ))}
                </g>
              </mask>
            </defs>
            <rect x={0} y={0} width={w + BIG * 2} height={h + BIG * 2} fill="#000" opacity={baseDim + (dim - baseDim) * k} mask={`url(#${maskId})`} />
          </svg>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** 全屏文章:FocusStage + 一张整页截图(w×h 图片像素) */
export const ArticleFocus: React.FC<Omit<React.ComponentProps<typeof FocusStage>, "content"> & { src: string }> = ({ src, ...rest }) => (
  <FocusStage {...rest} content={<Img src={src} style={{ position: "absolute", left: 0, top: 0, width: rest.w, height: rest.h, maxWidth: "none", display: "block" }} />} />
);
