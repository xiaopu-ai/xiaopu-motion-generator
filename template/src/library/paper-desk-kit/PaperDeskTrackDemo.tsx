import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import { BRoll, PHONE, PhoneShell, Prop, StatusBar } from "./rich";
import { SubtitleTrack } from "./subtitles";
import { PaperDeskBg } from "./surfaces";
import { layoutCuts, ShotTrack, type SoftCut } from "./transitions";

// FX-PaperDeskKit-Track:的口播骨架件 ——
// 0–52 白道具上色(Prop tint)+ 印上内容(Prop printSize + children)→ 暗角切换进实拍(BRoll,这里用一张图代替视频)
// → 叠化出实拍到真实手机样机(PhoneShell);字幕轨 SubtitleTrack 压在最上面。切点表 → layoutCuts → ShotTrack。
export const PAPER_DESK_TRACK_DEMO_DURATION = 160;

const P = (n: string) => staticFile(`library/props/${n}.webp`);
const INTER: React.CSSProperties = { fontFamily: '"Inter", "UI Sans SC", sans-serif', fontOpticalSizing: "none" };
const BLUE = "#2F6FDB";
const INK = "#1E2A3A";

/** 登机牌(boarding-pass 原图 1600×482)印上蓝色头带和航班栏位 */
const PassPrint: React.FC = () => {
  const label = (t: string, x: number, y: number) => <div style={{ position: "absolute", left: x, top: y, ...INTER, fontWeight: 700, fontSize: 24, letterSpacing: 4, color: BLUE }}>{t}</div>;
  const value = (t: string, x: number, y: number, size = 46) => <div style={{ position: "absolute", left: x, top: y, ...INTER, fontWeight: 800, fontSize: size, color: INK, whiteSpace: "nowrap" }}>{t}</div>;
  return (
    <>
      <div style={{ position: "absolute", left: 36, top: 31, width: 1204, height: 73, background: BLUE, borderTopLeftRadius: 30, display: "flex", alignItems: "center", paddingLeft: 52 }}>
        <span style={{ ...INTER, fontWeight: 800, fontSize: 34, letterSpacing: 10, color: "#FFFFFF" }}>BOARDING PASS</span>
      </div>
      <div style={{ position: "absolute", left: 1262, top: 22, width: 300, height: 82, background: BLUE, borderTopRightRadius: 30 }} />
      {label("FROM / TO", 78, 118)}
      {value("SFO → HND", 76, 138, 52)}
      {label("DATE", 78, 210)}
      {value("THU OCT 16", 76, 232)}
      {label("FLIGHT", 820, 118)}
      {value("CU 016", 818, 140)}
      {label("SEAT", 820, 210)}
      {value("24A", 818, 232)}
    </>
  );
};

const PropsShot: React.FC = () => (
  <AbsoluteFill>
    <PaperDeskBg />
    <Prop src={P("keycap-blank")} width={300} x={260} y={250} gray={false} tint="#7DB8F0" rotate={-6} />
    <Prop src={P("keycap-blank")} width={300} x={520} y={440} gray={false} tint="#F4A85A" rotate={5} />
    <Prop src={P("boarding-pass")} width={900} x={900} y={330} gray={false} shadow="card" rotate={-4} printSize={[1600, 482]}>
      <PassPrint />
    </Prop>
  </AbsoluteFill>
);

const PhoneShot: React.FC = () => (
  <AbsoluteFill>
    <PaperDeskBg />
    <div style={{ position: "absolute", left: 790, top: 90, transform: "rotate(4deg)" }}>
      <PhoneShell width={340}>
        <div style={{ width: PHONE.sw, height: PHONE.sh, background: "#F6F5F1", ...INTER }}>
          <StatusBar />
          <div style={{ padding: "180px 60px 0", fontSize: 92, fontWeight: 800, color: "#1C1C1E", lineHeight: 1.1 }}>PhoneShell</div>
          <div style={{ padding: "30px 60px", fontSize: 40, color: "#8A8A8E" }}>界面按 710 × 1520 排版</div>
        </div>
      </PhoneShell>
    </div>
  </AbsoluteFill>
);

const SOFT: Record<string, SoftCut> = { street: { kind: "vignette", dur: 16 }, phone: { kind: "dissolve", dur: 12 } };
const LAYOUT = layoutCuts(
  [
    ["props", 0],
    ["street", 52],
    ["phone", 108],
    ["end", PAPER_DESK_TRACK_DEMO_DURATION],
  ],
  SOFT,
);
const EL: Record<string, React.ReactNode> = {
  props: <PropsShot />,
  street: <BRoll len={LAYOUT[1].to - LAYOUT[1].from + 12} src={staticFile("library/textures/concrete042a.jpg")} still />,
  phone: <PhoneShot />,
};
const CUES = [
  { from: 4, to: 40, text: "白道具上色 票面印上内容" },
  { from: 56, to: 100, text: "进实拍用暗角切换" },
  { from: 112, to: 156, text: "出实拍叠化 真实手机样机" },
];

export const PaperDeskTrackDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#141414" }}>
    <ShotTrack shots={LAYOUT.map((s) => ({ ...s, el: EL[s.id] }))} />
    <AbsoluteFill style={{ zIndex: 200 }}>
      <SubtitleTrack cues={CUES} light={[[0, 44], [106, PAPER_DESK_TRACK_DEMO_DURATION]]} />
    </AbsoluteFill>
  </AbsoluteFill>
);
