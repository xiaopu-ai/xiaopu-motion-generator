import React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { AppWindow, BoxedSubtitles, CalloutTag, Cursor, CutTag, DesktopStage, dockSlot, GridFloorBg, PopOut, RecorderWindow, SelectLabel } from ".";

// FX-DesktopUiKit:三段,三种底
//   0–96    flat 纯平屏幕底:录像窗自顶揭开 19f,窗里放实拍,模糊关窗 12f
//   96–200  paper 纸桌窗影·桌面版:窗口从 Dock 长出 16f + 选中高亮标签 + 抠图出框(干笔刷两段)+ 光标胶囊 + 掉出画面 14f
//   200–340 grid 平面系网格底:左上切角标签 + 产品引线标签逐个点出
// 素材:public/library/textures/concrete042a.jpg + public/library/props(desk-phone、cpu-chip)
export const DESKTOP_UI_KIT_DEMO_DURATION = 340;

const lib = (p: string) => staticFile(`library/${p}`);

const Notes: React.FC = () => (
  <div style={{ padding: "150px 70px 0", fontFamily: '"Inter", "UI Sans SC", sans-serif', fontOpticalSizing: "none", color: "#1C1C1E" }}>
    {["拨号盘、听筒、卷曲电话线", "黑色胶木机身,1950 年代款式", "拿它讲「专属号码」最直观"].map((t) => (
      <div key={t} style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 36, marginTop: 30 }}>
        <span style={{ width: 12, height: 12, borderRadius: 6, background: "#3B94F7" }} />
        {t}
      </div>
    ))}
  </div>
);

const Street: React.FC = () => {
  const f = useCurrentFrame();
  return <Img src={lib("textures/concrete042a.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", maxWidth: "none", transform: `scale(${interpolate(f, [0, 96], [1, 1.06])})` }} />;
};

export const DesktopUiKitDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Sequence durationInFrames={96}>
      <DesktopStage surface="flat" dock={{ active: ["notes", "photos"] }} front={<RecorderWindow at={4} open="drop" closeAt={82} close="blur"><Street /></RecorderWindow>} />
    </Sequence>
    <Sequence from={96} durationInFrames={104}>
      <DesktopStage surface="paper" dock={{ active: ["notes"] }}>
        <AppWindow x={300} y={120} w={1160} h={680} title="备忘录" at={2} open="dock" closeAt={88} close="minimize" minimizeTo={dockSlot(5)}>
          <Notes />
          <SelectLabel at={20} x={70} y={50} text="复古座机" size={64} />
        </AppWindow>
        <Sequence from={0} durationInFrames={88} layout="none">
          <PopOut src={lib("props/desk-phone.webp")} x={1180} y={260} w={480} h={380} at={28} inner={[0, 0.3, 0.55, 0.7]} />
          <Cursor path={[{ at: 46, x: 1720, y: 900 }, { at: 66, x: 1420, y: 520 }]} clicks={[70]} label="复古座机" />
        </Sequence>
      </DesktopStage>
    </Sequence>
    <Sequence from={200} durationInFrames={140}>
      <AbsoluteFill>
        <GridFloorBg />
        <CutTag at={4} x={80} y={110} text="影像旗舰" />
        <Img src={lib("props/cpu-chip.webp")} style={{ position: "absolute", left: 560, top: 230, width: 760, maxWidth: "none", filter: "drop-shadow(-16px 31px 18px rgba(0,0,0,.30))" }} />
        <CalloutTag at={16} target={[930, 490]} tag={[1390, 330]} text="金属顶盖" />
        <CalloutTag at={44} target={[1170, 660]} tag={[1390, 590]} text="封装基板" />
        <CalloutTag at={72} target={[700, 610]} tag={[520, 790]} text="触点" side="left" />
      </AbsoluteFill>
    </Sequence>
    <BoxedSubtitles
      cues={[
        { from: 8, to: 50, text: "实拍装进录像窗 窗框不动只换画面" },
        { from: 50, to: 90, text: "原声引用 宋体无底框", variant: "quote" },
        { from: 100, to: 196, text: "窗口从 Dock 长出 抠图出框" },
        { from: 204, to: 340, text: "产品引线标签 逐个点出" },
      ]}
    />
  </AbsoluteFill>
);
