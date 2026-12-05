import React from "react";
import { Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { SHADOW } from "../paper-desk-kit/fx";
import "../paper-desk-kit/typography";

// =====================================================================
// chat-window · AI 助手 / IM 聊天窗口一组。
// - ChatWindow:浅色桌面聊天窗口:可选侧栏(会话 / 助理列表)+ 标题胶囊 + 气泡列 + 输入框;新消息把整列往上推(12 帧缓入缓出)。
// - ChatInput:单独拿出来当「那一个入口」的输入框(放大放在桌上,聚焦时亮蓝光,可逐字打字)。
// - TaskChips:输入框下面一排等宽进度胶囊(转圈 → 勾 → 「等你确认」)。
// - LockScreen:手机锁屏 + 通讯类通知(配 paper-desk-kit PhoneShell,710×1520)。
// - TodoPanel:待办面板;AI 提议的新条目先虚着「待确认」,你回 OK 后落定(人在回路)。
// 全部不带任何品牌:颜色 / 字体 / 头像 / 名字都走 props。帧号都是「这个组件所在序列」的帧。
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outCubic = Easing.out(Easing.cubic);

/** 浅色主题(照 Grok Bot 桌面端截图实测):白底、侧栏浅灰、「我」黑底白字、对方浅灰 */
export const CHAT_THEME = {
  bg: "#FFFFFF",
  side: "#F7F7F8",
  sideSel: "#E9E9EB",
  line: "#ECECEE",
  me: "#0B0B0C",
  meInk: "#FFFFFF",
  bot: "#EFEFF0",
  ink: "#111113",
  sub: "#7A7A80",
  tag: "#EDEDEF",
  /** 聚焦光 / 侧栏点亮的颜色(r,g,b),默认系统蓝 #3B94F7 */
  glow: "59,148,247",
  font: '"UI Sans SC", "Inter", sans-serif',
};
export type ChatTheme = typeof CHAT_THEME;

/** 一个说话的人 / 助理。avatar = staticFile 路径;不给就画首字圆标(tint 底色) */
export type ChatMember = { name: string; avatar?: string; color?: string; tag?: string; tint?: string };
export type ChatMembers = Record<string, ChatMember>;

export type ChatMsg =
  | { kind: "time"; text: string; at?: number }
  | { kind: "me"; text: string; at?: number }
  | { kind: "bot"; who: string; text: string; at?: number };

/** 侧栏一项:who = 单个成员;group = 群(列成员 key,头像叠放);lit 0–1 = 蓝色点亮 */
export type ChatSideItem = { who?: string; group?: string[]; name: string; tag?: string; preview: string; sel?: boolean; lit?: number };

/** 新消息把整列往上推的帧数 */
export const CHAT_PUSH = 12;
const pushEase = Easing.inOut(Easing.cubic);

/** 整段消息播完 + hold 帧(排期用):最后一条带 at 的消息出现后再推 CHAT_PUSH 帧 */
export const chatWindowDuration = (messages: ChatMsg[], hold = 30) => Math.max(0, ...messages.map((m) => m.at ?? 0)) + CHAT_PUSH + hold;

// ─── 折行测量:用浏览器真实字宽(canvas measureText;字体由 paper-desk-kit 加载)模拟折行,算出气泡高度 ─────────────
let ctx: CanvasRenderingContext2D | null = null;
const widthCache = new Map<string, number>();
const charW = (ch: string, fs: number, font: string) => {
  const key = `${font}|${fs}|${ch}`;
  let w = widthCache.get(key);
  if (w == null) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    ctx!.font = `${fs}px ${font}`;
    w = ctx!.measureText(ch).width;
    widthCache.set(key, w);
  }
  return w;
};
const countLines = (text: string, fs: number, maxW: number, font: string) => {
  let n = 1;
  let w = 0;
  for (const ch of text) {
    if (ch === "\n") {
      n++;
      w = 0;
      continue;
    }
    const cw = charW(ch, fs, font);
    if (w + cw > maxW + 0.5) {
      n++;
      w = cw;
    } else w += cw;
  }
  return n;
};

type Lay = { fs: number; colW: number; avatar: number; gap: number; font: string };
const msgHeight = (m: ChatMsg, L: Lay) => {
  if (m.kind === "time") return L.fs * 0.8 + L.gap * 1.2;
  const maxW = L.colW * (m.kind === "me" ? 0.78 : 0.82) - L.fs * 1.8;
  const body = countLines(m.text, L.fs, maxW, L.font) * Math.round(L.fs * 1.55) + L.fs * 1.2;
  return body + (m.kind === "bot" ? L.fs * 0.78 + 10 : 0) + L.gap;
};

// ─── 头像 ──────────────────────────────────────────────────────────────
const AVATAR_TINTS = ["#8FA8C8", "#A7B79A", "#C4A58C", "#9C9CC4", "#8DBDB6", "#C09AAE"];
export const Avatar: React.FC<{ m?: ChatMember; size: number; style?: React.CSSProperties; seed?: number }> = ({ m, size, style, seed = 0 }) => {
  if (m?.avatar) return <Img src={staticFile(m.avatar)} style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", maxWidth: "none", flex: "none", ...style }} />;
  const ch = [...(m?.name ?? "?")][0];
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        flex: "none",
        background: m?.tint ?? AVATAR_TINTS[seed % AVATAR_TINTS.length],
        color: "#FFFFFF",
        display: "grid",
        placeItems: "center",
        fontFamily: CHAT_THEME.font,
        fontWeight: 700,
        fontSize: size * 0.44,
        ...style,
      }}
    >
      {ch}
    </div>
  );
};

/** 群头像:前三个成员叠放 + 「+N」(照 Grok Bot 截图) */
export const GroupAvatar: React.FC<{ members: ChatMembers; keys: string[]; size: number; more?: number; font?: string }> = ({ members, keys, size, more, font = CHAT_THEME.font }) => {
  const k = keys.slice(0, 3);
  const n = more ?? Math.max(0, keys.length - k.length);
  const ring: React.CSSProperties = { position: "absolute", border: "2px solid #fff" };
  return (
    <div style={{ position: "relative", width: size, height: size, flex: "none" }}>
      {k[0] ? <Avatar m={members[k[0]]} seed={0} size={size * 0.58} style={{ ...ring, left: 0, top: 0 }} /> : null}
      {k[1] ? <Avatar m={members[k[1]]} seed={1} size={size * 0.58} style={{ ...ring, right: 0, top: size * 0.06 }} /> : null}
      {k[2] ? <Avatar m={members[k[2]]} seed={2} size={size * 0.5} style={{ ...ring, left: size * 0.02, bottom: 0 }} /> : null}
      {n > 0 ? <div style={{ position: "absolute", right: -size * 0.04, bottom: size * 0.02, fontFamily: font, fontWeight: 500, fontSize: size * 0.34, color: "#5C5C62" }}>+{n}</div> : null}
    </div>
  );
};

// ─── 气泡 ──────────────────────────────────────────────────────────────
/** 一条消息的入场:头像先到,气泡跟着整列上推淡入、上滑 10px */
const useAppear = (at: number | undefined) => {
  const f = useCurrentFrame();
  if (at == null) return { o: 1, y: 0, ao: 1 };
  const p = interpolate(f - at - 3, [0, CHAT_PUSH - 2], [0, 1], { ...clamp, easing: outCubic });
  const ap = interpolate(f - at - 2, [0, 6], [0, 1], { ...clamp, easing: outCubic });
  return { o: p, y: (1 - p) * 10, ao: ap };
};

const Bubble: React.FC<{ m: ChatMsg; L: Lay; dim: number; T: ChatTheme; members: ChatMembers }> = ({ m, L, dim, T, members }) => {
  const a = useAppear(m.at);
  if (m.kind === "time")
    return (
      <div style={{ textAlign: "center", fontFamily: T.font, fontSize: L.fs * 0.74, color: "#9A9AA0", height: msgHeight(m, L), paddingTop: L.gap * 0.4, opacity: a.o }}>
        {m.text}
      </div>
    );
  const text = (
    <div
      style={{
        fontFamily: T.font,
        fontSize: L.fs,
        lineHeight: `${Math.round(L.fs * 1.55)}px`,
        color: m.kind === "me" ? T.meInk : T.ink,
        background: m.kind === "me" ? T.me : T.bot,
        borderRadius: L.fs * 1.05,
        padding: `${L.fs * 0.6}px ${L.fs * 0.9}px`,
        maxWidth: L.colW * (m.kind === "me" ? 0.78 : 0.82),
        whiteSpace: "pre-wrap",
      }}
    >
      {m.text}
    </div>
  );
  const wrap: React.CSSProperties = { height: msgHeight(m, L), opacity: a.o * (1 - dim), transform: `translateY(${a.y}px)` };
  if (m.kind === "me") return <div style={{ ...wrap, display: "flex", justifyContent: "flex-end", alignItems: "flex-start" }}>{text}</div>;
  const who = members[m.who];
  return (
    <div style={wrap}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: L.fs * 0.6 }}>
        <div style={{ width: L.avatar, flex: "none", opacity: a.ao, marginBottom: 2 }}>
          <Avatar m={who} size={L.avatar} seed={Object.keys(members).indexOf(m.who)} />
        </div>
        <div>
          <div style={{ fontFamily: T.font, fontWeight: 500, fontSize: L.fs * 0.78, lineHeight: 1, color: who?.color ?? "#6E6E73", marginBottom: 10, marginLeft: L.fs * 0.9 }}>{who?.name ?? m.who}</div>
          {text}
        </div>
      </div>
    </div>
  );
};

const SideRow: React.FC<{ it: ChatSideItem; fs: number; T: ChatTheme; members: ChatMembers }> = ({ it, fs, T, members }) => {
  const lit = it.lit ?? 0;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: fs * 0.7,
        padding: `${fs * 0.6}px ${fs * 0.7}px`,
        borderRadius: fs * 0.7,
        background: it.sel ? T.sideSel : lit ? `rgba(${T.glow},${0.13 * lit})` : "transparent",
        boxShadow: lit ? `inset 0 0 0 ${1.5 * lit}px rgba(${T.glow},${0.55 * lit})` : undefined,
      }}
    >
      {it.group ? <GroupAvatar members={members} keys={it.group} size={fs * 2.7} font={T.font} /> : <Avatar m={it.who ? members[it.who] : undefined} size={fs * 2.7} seed={Object.keys(members).indexOf(it.who ?? "")} />}
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: fs * 0.4, fontFamily: T.font, fontWeight: 500, fontSize: fs * 1.08, color: T.ink, whiteSpace: "nowrap" }}>
          {it.name}
          {it.tag ? <span style={{ fontWeight: 400, fontSize: fs * 0.76, color: "#6E6E73", background: T.tag, borderRadius: 6, padding: `2px ${fs * 0.35}px` }}>{it.tag}</span> : null}
        </div>
        <div style={{ fontFamily: T.font, fontSize: fs * 0.88, color: "#6A6A70", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginTop: 3 }}>{it.preview}</div>
      </div>
    </div>
  );
};

const MicIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round">
    <rect x="9" y="3" width="6" height="11" rx="3" fill="#fff" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
  </svg>
);

/**
 * 桌面聊天窗口。坐标是「窗口内的像素」,按 width × height 排版;放大缩小在外面用 transform 或装进 desktop-ui-kit AppWindow(titlebar={false})。
 * 侧栏 / 标题胶囊 / 输入框的比例照 Grok Bot 截图;字号 fs 决定一切(侧栏字号 = fs × 0.62)。
 */
export const ChatWindow: React.FC<{
  width: number;
  height: number;
  /** 消息字号(窗口像素) */
  fs?: number;
  members: ChatMembers;
  title: string;
  /** 标题胶囊里的头像:单人 key,或群成员 key 列表 */
  titleWho?: string;
  titleGroup?: string[];
  messages: ChatMsg[];
  /** 每条消息压暗多少(0–1),按下标:谁在说话谁亮,其余压暗 */
  dim?: (i: number) => number;
  sidebar?: boolean;
  side?: ChatSideItem[];
  sideW?: number;
  /** 侧栏展开进度 0–1(动画用;不传 = 按 sidebar 全开 / 全关) */
  sideP?: number;
  placeholder?: string;
  /** 输入框聚焦光 0–1 */
  inputGlow?: number;
  /** 左上角红黄绿三点 */
  chrome?: boolean;
  theme?: Partial<ChatTheme>;
}> = ({ width, height, fs = 30, members, title, titleWho, titleGroup, messages, dim, sidebar = false, side = [], sideW, sideP, placeholder, inputGlow = 0, chrome = true, theme }) => {
  const T: ChatTheme = { ...CHAT_THEME, ...theme };
  const fullSw = sideW ?? Math.round(width * 0.25);
  const sw = sideP != null ? Math.round(fullSw * sideP) : sidebar ? fullSw : 0;
  const mainW = width - sw;
  const L: Lay = { fs, colW: Math.min(mainW - fs * 3, fs * 46), avatar: fs * 1.7, gap: fs * 0.9, font: T.font };
  const inputH = fs * 2.6;
  const chatTop = fs * 3.4;
  const chatBottom = height - inputH - fs * 1.6;
  const f = useCurrentFrame();
  let shown = 0;
  messages.forEach((m) => {
    const h = msgHeight(m, L);
    shown += m.at == null ? h : h * interpolate(f - m.at, [0, CHAT_PUSH], [0, 1], { ...clamp, easing: pushEase });
  });
  const colY = chatBottom - shown;
  const sfs = fs * 0.62;
  const g = T.glow;
  return (
    <div style={{ position: "relative", width, height, background: T.bg, overflow: "hidden", fontFamily: T.font }}>
      {sw > 0 ? (
        <div style={{ position: "absolute", left: sw - fullSw, top: 0, width: fullSw, height, background: T.side, borderRight: `1px solid ${T.line}`, padding: `${sfs * 5.2}px ${sfs * 0.9}px 0`, boxSizing: "border-box" }}>
          {side.map((s, i) => (
            <SideRow key={i} it={s} fs={sfs} T={T} members={members} />
          ))}
          <div style={{ position: "absolute", top: sfs * 1.5, right: sfs * 1.2, display: "flex", gap: sfs * 0.7 }}>
            {["⌕", "+"].map((c) => (
              <div key={c} style={{ width: sfs * 2.4, height: sfs * 2.4, borderRadius: "50%", background: "#fff", border: `1px solid ${T.line}`, display: "grid", placeItems: "center", fontSize: sfs * 1.3, color: "#333" }}>
                {c}
              </div>
            ))}
          </div>
        </div>
      ) : null}
      {/* 聊天列 */}
      <div style={{ position: "absolute", left: sw + (mainW - L.colW) / 2, top: 0, width: L.colW, height, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: colY }}>
          {messages.map((m, i) => (
            <Bubble key={i} m={m} L={L} dim={dim ? dim(i) : 0} T={T} members={members} />
          ))}
        </div>
        {/* 顶部淡出遮罩:上滑的消息在标题胶囊下淡出 */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: chatTop * 0.62, background: `linear-gradient(${T.bg} 45%, rgba(255,255,255,0))` }} />
      </div>
      {/* 三色点画在聊天列上面(没有侧栏时聊天列的顶部淡出遮罩会盖到它) */}
      {chrome ? (
        <div style={{ position: "absolute", left: fs * 0.8, top: fs * 0.8, display: "flex", gap: fs * 0.32 }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
            <div key={c} style={{ width: fs * 0.48, height: fs * 0.48, borderRadius: "50%", background: c }} />
          ))}
        </div>
      ) : null}
      {/* 标题胶囊 */}
      <div
        style={{
          position: "absolute",
          left: sw + mainW / 2,
          top: fs * 0.7,
          transform: "translateX(-50%)",
          display: "flex",
          alignItems: "center",
          gap: fs * 0.45,
          background: "#fff",
          borderRadius: 999,
          padding: `${fs * 0.32}px ${fs * 0.8}px ${fs * 0.32}px ${fs * 0.4}px`,
          boxShadow: "0 2px 14px rgba(0,0,0,.08), 0 0 0 1px rgba(0,0,0,.04)",
          fontWeight: 500,
          fontSize: fs * 0.92,
          color: T.ink,
          whiteSpace: "nowrap",
        }}
      >
        {titleGroup ? <GroupAvatar members={members} keys={titleGroup} size={fs * 1.45} font={T.font} /> : titleWho ? <Avatar m={members[titleWho]} size={fs * 1.45} seed={Object.keys(members).indexOf(titleWho)} /> : null}
        {title}
      </div>
      {/* 输入框 */}
      <div
        style={{
          position: "absolute",
          left: sw + (mainW - L.colW - fs * 1.2) / 2,
          width: L.colW + fs * 1.2,
          top: height - inputH - fs * 0.9,
          height: inputH,
          borderRadius: inputH / 2,
          background: "#fff",
          boxSizing: "border-box",
          border: `1px solid ${inputGlow ? `rgba(${g},${0.25 + 0.6 * inputGlow})` : "#E4E4E7"}`,
          boxShadow: inputGlow ? `0 0 0 ${4 * inputGlow}px rgba(${g},${0.16 * inputGlow}), 0 0 ${40 * inputGlow}px rgba(${g},${0.28 * inputGlow})` : "0 1px 6px rgba(0,0,0,.04)",
          display: "flex",
          alignItems: "center",
          gap: fs * 0.6,
          padding: `0 ${fs * 0.5}px`,
        }}
      >
        <div style={{ width: fs * 1.6, height: fs * 1.6, borderRadius: "50%", border: "1px solid #E4E4E7", display: "grid", placeItems: "center", fontSize: fs * 1.05, color: "#444", flex: "none" }}>+</div>
        <div style={{ flex: 1, fontSize: fs * 0.86, color: "#A3A3A8", whiteSpace: "nowrap", overflow: "hidden" }}>{placeholder ?? `给 ${title} 发消息`}</div>
        <div style={{ width: fs * 1.75, height: fs * 1.75, borderRadius: "50%", background: "#0B0B0C", display: "grid", placeItems: "center", flex: "none" }}>
          <MicIcon size={fs * 0.9} />
        </div>
      </div>
    </div>
  );
};

// ─── 输入框实物(「那一个入口」)───────────────────────────────────────────

/** 输入框逐字打完的帧数(排期用) */
export const chatInputDuration = (text: string, charFrames = 2) => [...text].length * charFrames;

/**
 * 单独的输入框:x / y = 中心;放在纸桌 / 桌面上当实物(柔投影朝左下),glow 0–1 聚焦蓝光;
 * text + typeAt:从 typeAt 起每 charFrames 帧打出一个字,带闪烁光标。
 * 🔴 当主体时从出现到出镜一直高亮,剧情上的「受挫 / 被挡」做在背景上,不压暗、不置灰。
 */
export const ChatInput: React.FC<{
  x: number;
  y: number;
  w?: number;
  h?: number;
  glow?: number;
  text?: string;
  typeAt?: number;
  charFrames?: number;
  placeholder?: string;
  /** 聚焦光颜色 r,g,b */
  glowRgb?: string;
  shadow?: string;
  font?: string;
}> = ({ x, y, w = 1180, h = 128, glow = 1, text, typeAt, charFrames = 2, placeholder = "说一句，剩下的交给它", glowRgb = CHAT_THEME.glow, shadow = SHADOW.screen, font = CHAT_THEME.font }) => {
  const f = useCurrentFrame();
  const chars = text ? [...text] : [];
  const n = text && typeAt != null ? Math.floor(interpolate(f - typeAt, [0, chars.length * charFrames], [0, chars.length], clamp)) : chars.length;
  const shown = chars.slice(0, n).join("");
  const caretOn = Math.floor(f / 15) % 2 === 0;
  const fs = h * 0.3;
  return (
    <div
      style={{
        position: "absolute",
        left: x - w / 2,
        top: y - h / 2,
        width: w,
        height: h,
        boxSizing: "border-box",
        borderRadius: h / 2,
        background: "#FFFFFF",
        border: `${1.5 + glow}px solid rgba(${glowRgb},${0.3 + 0.6 * glow})`,
        boxShadow: `0 0 0 ${8 * glow}px rgba(${glowRgb},${0.13 * glow}), 0 0 ${70 * glow}px rgba(${glowRgb},${0.32 * glow}), ${shadow}`,
        display: "flex",
        alignItems: "center",
        gap: h * 0.22,
        padding: `0 ${h * 0.2}px`,
        fontFamily: font,
      }}
    >
      <div style={{ width: h * 0.62, height: h * 0.62, borderRadius: "50%", border: "1.5px solid #E2E2E6", display: "grid", placeItems: "center", fontSize: h * 0.38, color: "#3A3A40", flex: "none" }}>+</div>
      <div style={{ flex: 1, fontSize: fs, whiteSpace: "nowrap", overflow: "hidden", color: shown ? "#141416" : "#A3A3A8" }}>
        {shown || placeholder}
        {shown ? <span style={{ display: "inline-block", width: 3, height: fs * 1.1, marginLeft: 3, verticalAlign: "middle", background: `rgb(${glowRgb})`, opacity: caretOn ? 1 : 0 }} /> : null}
      </div>
      <div style={{ width: h * 0.68, height: h * 0.68, borderRadius: "50%", background: "#0B0B0C", display: "grid", placeItems: "center", flex: "none" }}>
        <MicIcon size={h * 0.34} />
      </div>
    </div>
  );
};

// ─── 进度胶囊(输入框下面的一排任务状态)────────────────────────────────────

/** 一件派出去的事:at 出现(8 帧)→ 转圈显示 running → flip 帧翻成 done(勾);confirm = 最后停在高亮的「等你确认」 */
export type TaskChip = { label: string; running: string; done: string; at: number; flip?: number; confirm?: boolean };

const Spin: React.FC<{ f: number; color: string; track: string }> = ({ f, color, track }) => (
  <svg width={22} height={22} viewBox="0 0 22 22" style={{ transform: `rotate(${(f * 12) % 360}deg)`, flex: "none" }}>
    <circle cx={11} cy={11} r={9} fill="none" stroke={track} strokeWidth={2} />
    <path d="M11 2a9 9 0 0 1 9 9" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
  </svg>
);
const Check: React.FC<{ color: string }> = ({ color }) => (
  <svg width={22} height={22} viewBox="0 0 22 22" style={{ flex: "none" }}>
    <circle cx={11} cy={11} r={10} fill="none" stroke={color} strokeWidth={1.6} />
    <path d="M6.5 11.2l3 3 6-6.4" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Bang: React.FC<{ rgb: string }> = ({ rgb }) => (
  <svg width={22} height={22} viewBox="0 0 22 22" style={{ flex: "none" }}>
    <circle cx={11} cy={11} r={10} fill="#FFFFFF" />
    <path d="M11 6v6.2" stroke={`rgb(${rgb})`} strokeWidth={2.2} strokeLinecap="round" />
    <circle cx={11} cy={15.6} r={1.4} fill={`rgb(${rgb})`} />
  </svg>
);

/** 一排等宽胶囊(同组并列尺寸一致),整排以 cx 居中、顶边 y;tone = 放在暗底(dark)还是亮底(light)上 */
export const TaskChips: React.FC<{ chips: TaskChip[]; cx: number; y: number; w?: number; h?: number; gap?: number; tone?: "dark" | "light"; glowRgb?: string; font?: string }> = ({
  chips,
  cx,
  y,
  w = 264,
  h = 50,
  gap = 18,
  tone = "dark",
  glowRgb = CHAT_THEME.glow,
  font = CHAT_THEME.font,
}) => {
  const f = useCurrentFrame();
  const total = chips.length * w + (chips.length - 1) * gap;
  const dark = tone === "dark";
  const ink = dark ? "#EEF2F7" : "#1C1C1E";
  const sub = dark ? "rgba(238,242,247,.78)" : "#6A6A70";
  const icon = dark ? "#8FBFFF" : `rgb(${glowRgb})`;
  return (
    <>
      {chips.map((c, i) => {
        const p = interpolate(f - c.at, [0, 8], [0, 1], { ...clamp, easing: outCubic });
        if (p <= 0) return null;
        const flipped = c.flip != null && f >= c.flip;
        const k = c.confirm && c.flip != null ? interpolate(f - c.flip, [0, 5], [0, 1], clamp) : 0;
        const keyOn = c.confirm && flipped;
        return (
          <div
            key={c.label}
            style={{
              position: "absolute",
              left: cx - total / 2 + i * (w + gap),
              top: y,
              width: w,
              height: h,
              borderRadius: h / 2,
              boxSizing: "border-box",
              border: dark ? `1px solid rgba(255,255,255,${0.2 * (1 - k)})` : `1px solid rgba(0,0,0,${0.08 * (1 - k)})`,
              background: k > 0 ? `rgba(${glowRgb},${((dark ? 0.07 : 0) + (dark ? 0.93 : 1) * k).toFixed(3)})` : dark ? "rgba(255,255,255,.07)" : "#FFFFFF",
              boxShadow: k > 0 ? `0 0 ${28 * k}px rgba(${glowRgb},${0.45 * k})` : dark ? undefined : SHADOW.screen,
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "0 20px",
              whiteSpace: "nowrap",
              overflow: "hidden",
              fontFamily: font,
              fontSize: h * 0.44,
              color: keyOn ? "#FFFFFF" : ink,
              opacity: p,
              transform: `translateY(${(1 - p) * 10}px)`,
            }}
          >
            {keyOn ? <Bang rgb={glowRgb} /> : flipped ? <Check color={icon} /> : <Spin f={f} color={icon} track={dark ? "rgba(255,255,255,.18)" : "rgba(0,0,0,.1)"} />}
            <span style={{ fontWeight: 500 }}>{c.label}</span>
            <span style={{ opacity: 0.45 }}>·</span>
            <span style={{ fontWeight: keyOn ? 600 : 400, color: keyOn ? "#FFFFFF" : sub }}>{flipped ? c.done : c.running}</span>
          </div>
        );
      })}
    </>
  );
};

// ─── 手机锁屏 + 通讯类通知 ──────────────────────────────────────────────

/** 一条通知:who = 成员 key,group = 群成员 key 列表(群头像);at 弹出(9 帧,从上往下落) */
export type LockNotif = { who?: string; group?: string[]; title: string; body: string; time: string; at?: number };

const NotifCard: React.FC<{ n: LockNotif; members: ChatMembers; font: string }> = ({ n, members, font }) => {
  const f = useCurrentFrame();
  const p = n.at == null ? 1 : interpolate(f - n.at, [0, 9], [0, 1], { ...clamp, easing: outCubic });
  if (p <= 0) return null;
  return (
    <div
      style={{
        display: "flex",
        gap: 22,
        alignItems: "flex-start",
        padding: "24px 26px",
        borderRadius: 40,
        background: "rgba(245,245,247,.86)",
        boxShadow: "0 6px 24px rgba(0,0,0,.18)",
        opacity: p,
        transform: `translateY(${(1 - p) * -40}px) scale(${0.96 + 0.04 * p})`,
        marginBottom: 14,
      }}
    >
      {n.group ? <GroupAvatar members={members} keys={n.group} size={78} font={font} /> : <Avatar m={n.who ? members[n.who] : undefined} size={78} seed={Object.keys(members).indexOf(n.who ?? "")} />}
      <div style={{ flex: 1, minWidth: 0, fontFamily: font }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 30, color: "#111" }}>
          <span>{n.title}</span>
          <span style={{ fontWeight: 400, fontSize: 25, color: "#6B6B70" }}>{n.time}</span>
        </div>
        <div style={{ fontSize: 29, lineHeight: 1.42, color: "#1C1C1E", marginTop: 6, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{n.body}</div>
      </div>
    </div>
  );
};

/**
 * 手机锁屏(paper-desk-kit PhoneShell 的 710×1520 屏幕坐标):日期 + 大时间 + 通知列表(新的在上)。
 * 通知照 iOS「通讯类通知」:发送者头像 + 名字 + 一行原话;不仿任何真实 App 图标。night = 夜间壁纸。
 */
export const LockScreen: React.FC<{ time: string; date: string; notifs: LockNotif[]; members: ChatMembers; night?: boolean; font?: string }> = ({ time, date, notifs, members, night, font = CHAT_THEME.font }) => (
  <div
    style={{
      position: "relative",
      width: 710,
      height: 1520,
      background: night ? "linear-gradient(180deg, #1B2233 0%, #0E1119 70%)" : "linear-gradient(180deg, #CFD9E6 0%, #E9EEF3 55%, #DCE3EA 100%)",
      overflow: "hidden",
    }}
  >
    <div style={{ position: "absolute", top: 170, left: 0, right: 0, textAlign: "center", fontFamily: font, fontSize: 34, fontWeight: 500, color: night ? "rgba(255,255,255,.85)" : "#2B2F36" }}>{date}</div>
    <div style={{ position: "absolute", top: 205, left: 0, right: 0, textAlign: "center", fontFamily: '"Inter"', fontOpticalSizing: "none", fontWeight: 600, fontSize: 190, letterSpacing: -6, color: night ? "rgba(255,255,255,.92)" : "#20242B" }}>{time}</div>
    <div style={{ position: "absolute", left: 24, right: 24, top: 540 }}>
      {notifs.map((n, i) => (
        <NotifCard key={i} n={n} members={members} font={font} />
      ))}
    </div>
  </div>
);

// ─── 待办面板(人在回路:AI 提议 → 待确认 → 你回 OK → 落定)──────────────────────

export type TodoRow = { tag: string; title: string; due: string; done?: boolean; /** 标签实心(重点级别)还是描边 */ solid?: boolean };
/** 新提议的那一条:comeAt 从上面落进来、虚线框「待确认」;landAt 落定(变实、标签填色、due 换成 dueAfter) */
export type TodoPending = TodoRow & { comeAt: number; landAt: number; dueBefore?: string };

const TodoTag: React.FC<{ text: string; fill: number; grey?: boolean; rgb: string }> = ({ text, fill, grey, rgb }) => (
  <span
    style={{
      flex: "none",
      fontFamily: '"Inter"',
      fontOpticalSizing: "none",
      fontWeight: 600,
      fontSize: 16,
      lineHeight: "26px",
      padding: "0 9px",
      borderRadius: 7,
      color: grey ? "#8A8D93" : fill > 0.5 ? "#FFFFFF" : `rgb(${rgb})`,
      background: grey ? "#EDEEF0" : `rgba(${rgb},${fill})`,
      boxShadow: !grey && fill < 1 ? `inset 0 0 0 1.5px rgba(${rgb},${1 - fill * 0.5})` : undefined,
    }}
  >
    {text}
  </span>
);

const TodoLine: React.FC<{ r: TodoRow; due: string; tagFill: number; check: number; rgb: string; font: string }> = ({ r, due, tagFill, check, rgb, font }) => (
  <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 14, height: 72, padding: "0 10px", fontFamily: font }}>
    <span style={{ flex: "none", width: 26, height: 26, boxSizing: "border-box", borderRadius: 13, border: `2px solid ${check > 0.5 ? `rgb(${rgb})` : "#C6C8CD"}`, background: check > 0.5 ? `rgb(${rgb})` : "transparent", display: "grid", placeItems: "center" }}>
      {check > 0.5 ? (
        <svg width={14} height={14} viewBox="0 0 14 14" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          <path d="M2.5 7.5l3 3 6-7" />
        </svg>
      ) : null}
    </span>
    <TodoTag text={r.tag} fill={tagFill} grey={r.done} rgb={rgb} />
    <span style={{ flex: 1, minWidth: 0, fontSize: 23, color: r.done ? "#8A8D93" : "#1C1C1E", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.title}</span>
    <span style={{ flex: "none", fontSize: 18, color: "#8A8D93", whiteSpace: "nowrap" }}>{due}</span>
  </div>
);

/** 待办面板内容(撑满父容器,浅色,通用不带品牌);装进 desktop-ui-kit AppWindow 用。pending 那一条在最上面 */
export const TodoPanel: React.FC<{ title?: string; sub?: string; rows: TodoRow[]; pending?: TodoPending; glowRgb?: string; font?: string }> = ({
  title = "今天",
  sub,
  rows,
  pending,
  glowRgb = CHAT_THEME.glow,
  font = CHAT_THEME.font,
}) => {
  const f = useCurrentFrame();
  const come = pending ? interpolate(f - pending.comeAt, [0, 10], [0, 1], { ...clamp, easing: outCubic }) : 0;
  const land = pending ? interpolate(f - pending.landAt, [0, 10], [0, 1], { ...clamp, easing: outCubic }) : 0;
  return (
    <div style={{ position: "absolute", inset: 0, background: "#FBFBFB", paddingTop: 18 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 12, padding: "0 26px 12px", fontFamily: font }}>
        <span style={{ fontSize: 28, fontWeight: 700, color: "#1C1C1E" }}>{title}</span>
        {sub ? <span style={{ fontSize: 19, color: "#8A8D93" }}>{sub}</span> : null}
      </div>
      {pending ? (
        <div style={{ position: "relative", height: 72, margin: "0 12px" }}>
          {come > 0 ? (
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: 14,
                opacity: 0.55 + 0.45 * land,
                transform: `translateY(${-22 * (1 - come) - 8 * (1 - land)}px)`,
                boxShadow: land < 1 ? `0 ${10 * (1 - land)}px ${22 * (1 - land)}px rgba(0,0,0,${0.12 * (1 - land) * come})` : undefined,
                background: `rgba(255,255,255,${(1 - land) * come})`,
              }}
            >
              <div style={{ position: "absolute", inset: 0, borderRadius: 14, border: `2px dashed rgba(${glowRgb},.75)`, opacity: (1 - land) * come }} />
              <TodoLine r={pending} due={land > 0.5 ? pending.due : pending.dueBefore ?? "待确认"} tagFill={land} check={0} rgb={glowRgb} font={font} />
            </div>
          ) : null}
        </div>
      ) : null}
      {rows.map((r, i) => (
        <div key={i} style={{ margin: "0 12px", borderTop: i === 0 && !pending ? undefined : "1px solid #ECEDEF" }}>
          <TodoLine r={r} due={r.due} tagFill={r.solid ? 1 : 0} check={r.done ? 1 : 0} rgb={glowRgb} font={font} />
        </div>
      ))}
    </div>
  );
};
