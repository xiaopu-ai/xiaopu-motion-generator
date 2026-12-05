import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { arrive, beatGrid, type Bgm, BgmLayer, BREATH, breathsOf, breathUp, byPeak, envDb, placeSfx, sfx, SfxLayer } from ".";
import { EXPLAINER } from "./explainer";

// FX-SoundKit:10 秒,听 + 看 sound-kit 的三件事 ——
// ① 配乐音量曲线(env 关键帧 + ≥1.1 s 停顿里的呼吸点 +11 dB,结尾往上推);② 音效按动作挂(到位 / 按峰值 / 结构冲击);
// ③ 切点吸附拍点(字前 2–8f 窗口挑拍点)。画面是示意图:灰线 = 音量曲线,竖线 = 拍点,红点 = 音效,蓝块 = 字幕
// 素材:public/library/demo/sound-kit/bgm-demo.mp3( 配乐 F 曲前 10.4 s,110 BPM;grid.py:拍点 = 0.204 + n × 0.545 s)
export const SOUND_KIT_DEMO_DURATION = 312;

const CUES = [
  { from: 14, to: 74, text: "第一句:票落桌" },
  { from: 80, to: 140, text: "第二句:粉笔扫关键句" },
  { from: 196, to: 266, text: "第三句:冲击落在这里" },
];
const BREATHS = breathsOf(CUES);
const BGM: Bgm[] = [{ file: "library/demo/sound-kit/bgm-demo.mp3", from: 0, to: SOUND_KIT_DEMO_DURATION, env: [[0, -21], [200, -21], [262, -10], [312, -10]] }];
const GRID = beatGrid([{ from: 0, to: Number.MAX_SAFE_INTEGER, origin: 6.1, beat: 16.35 }]);
const CUTS = CUES.map((c) => GRID.snapCut(c.from));
const SFX = placeSfx([
  {
    id: "demo",
    from: 0,
    sfx: [
      sfx(arrive(CUTS[0], 18), "ticket", "硬卡入场 18 帧:声音挂在到位时刻"),
      sfx(CUTS[1] + 10, "chalk", "粉笔扫关键句"),
      sfx(byPeak(CUTS[2], EXPLAINER.swish), "swish", "按峰值挂:最响的一帧落在切点"),
      sfx(CUTS[2], "boom", "结构冲击", { db: -4 }),
      sfx(CUTS[2] + 30, "ding", "落定"),
    ],
  },
]);

const X0 = 120;
const W = 1680;
const x = (f: number) => X0 + (f / SOUND_KIT_DEMO_DURATION) * W;
const y = (dB: number) => 560 - (dB + 24) * 22; // −24 dB 在底,0 dB 在顶
const label: React.CSSProperties = { position: "absolute", fontFamily: '"Inter", "UI Sans SC", sans-serif', fontSize: 24, color: "#C9C9C9", whiteSpace: "nowrap" };

export const SoundKitDemo: React.FC = () => {
  const f = useCurrentFrame();
  // 示意图:曲线画的是 env + 呼吸点的 dB(bgmVolume 换回 dB),和实际播放的音量同源
  const curve = Array.from({ length: SOUND_KIT_DEMO_DURATION }, (_, i) => `${x(i).toFixed(1)},${y(envDb(BGM[0], i) + BREATH.db * breathUp(i, BREATHS)).toFixed(1)}`).join(" ");
  const beats = Array.from({ length: 20 }, (_, n) => 6.1 + n * 16.35).filter((b) => b < SOUND_KIT_DEMO_DURATION);
  const cue = CUES.find((c) => f >= c.from && f < c.to);
  return (
    <AbsoluteFill style={{ background: "#141414" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {beats.map((b) => (
          <line key={b} x1={x(b)} x2={x(b)} y1={150} y2={620} stroke="#2C2C2C" strokeWidth={2} />
        ))}
        <polyline points={curve} fill="none" stroke="#8C8C8C" strokeWidth={4} />
        {CUES.map((c) => (
          <rect key={c.from} x={x(c.from)} y={660} width={x(c.to) - x(c.from)} height={34} rx={6} fill="#3B6EA8" />
        ))}
        {CUTS.map((c) => (
          <line key={c} x1={x(c)} x2={x(c)} y1={640} y2={714} stroke="#F2F2F2" strokeWidth={3} />
        ))}
        {SFX.map((c) => (
          <circle key={`${c.s}-${c.frame}`} cx={x(c.frame)} cy={780} r={12} fill={f >= c.frame ? "#E0533F" : "#5A2A24"} />
        ))}
        <line x1={x(f)} x2={x(f)} y1={130} y2={820} stroke="#F3FA90" strokeWidth={3} />
      </svg>
      <div style={{ ...label, left: X0, top: 84, fontSize: 30, color: "#EDEDED" }}>配乐音量曲线(env + 呼吸点)· 竖线 = 拍点 · 白线 = 吸附到拍点的切点</div>
      {SFX.map((c, i) => (
        <div key={i} style={{ ...label, left: x(c.frame) - 12, top: 806 + (i % 2) * 34, color: f >= c.frame ? "#F2F2F2" : "#6A6A6A" }}>
          {c.s}
        </div>
      ))}
      <div style={{ ...label, left: 0, width: 1920, top: 930, textAlign: "center", fontSize: 54, color: "#FEFCFB" }}>{cue?.text ?? ""}</div>
      <BgmLayer tracks={BGM} breaths={BREATHS} />
      <SfxLayer cues={SFX} sounds={EXPLAINER} />
    </AbsoluteFill>
  );
};
