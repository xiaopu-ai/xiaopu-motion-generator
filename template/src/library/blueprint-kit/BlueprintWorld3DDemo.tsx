import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Area, EnItalic, FocusIn, InkDefs, PaperLight, PaperWorld, ScreenFinish, Stand, Term, BP_FONT, alpha, camAt, front, oblique, recede, useBP, type Region } from ".";

// =====================================================================
// world3d.tsx demo(240 帧):
//   0–40    A 区正面:词条对焦入场(FocusIn)
//   40–80   过渡:正面 → 斜切,滑到 B 区
//   80–170  B 区斜切:四级台阶上的短字依次从纸面立起来(Stand),镜头沿台阶慢漂;A 区词条留场后退(recede)
//   170–205 过渡:斜切 → 正面,滑到 C 区
//   205–240 C 区正面:词条印上
// 整片渲染记得 --concurrency=1。
// =====================================================================

export const BLUEPRINT_WORLD3D_DEMO_DURATION = 240;

const A: Region = { u: 4000, v: 5000 };
const B: Region = { u: 6600, v: 3900 };
const C: Region = { u: 9200, v: 5000 };

const KEYS = [
  { f: 0, cam: front(A) },
  { f: 40, cam: front(A) },
  { f: 80, cam: oblique(B, { dx: -420 }) },
  { f: 170, cam: oblique(B, { dx: 480, spin: -5, dist: -160 }) },
  { f: 205, cam: front(C) },
];

const Step: React.FC<{ zh: string; en: string; n: string }> = ({ zh, en, n }) => {
  const c = useBP();
  // 小字按 2 倍排版再缩回(3D 里防 1 px 跳)
  return (
    <div style={{ transform: "scale(.5)", transformOrigin: "50% 100%", textAlign: "center", whiteSpace: "nowrap" }}>
      <div style={{ fontFamily: BP_FONT.mono, fontWeight: 800, fontSize: 52, color: c.accent }}>{n}</div>
      <div style={{ fontFamily: BP_FONT.serif, fontWeight: 900, fontSize: 132, color: c.ink, lineHeight: 1.1 }}>{zh}</div>
      <EnItalic text={en} size={64} color={alpha(c.ink, 0.6)} />
    </div>
  );
};

export const BlueprintWorld3DDemo: React.FC = () => {
  const f = useCurrentFrame();
  const cam = camAt(KEYS, f);
  return (
    <AbsoluteFill style={{ background: "#E7E6E2" }}>
      <InkDefs />
      <PaperWorld cam={cam}>
        <Area r={A}>
          <div style={{ position: "absolute", inset: 0, ...recede(f, 60) }}>
            <FocusIn at={6} x={960} y={540} style={{ transform: "translate(-50%,-50%)" }}>
              <Term x={0} y={0} num="01" zh="正面视角" en="Front" size={96} state="new" />
            </FocusIn>
          </div>
        </Area>
        <Area r={B}>
          {[
            { zh: "聊天", en: "Chatbot", n: "L1" },
            { zh: "推理", en: "Reasoner", n: "L2" },
            { zh: "行动", en: "Agent", n: "L3" },
            { zh: "创新", en: "Innovator", n: "L4" },
          ].map((s, i) => (
            <React.Fragment key={s.n}>
              <div style={{ position: "absolute", left: 160 + i * 420, top: 760 - i * 110, width: 380, height: 8 + i * 110, borderTop: `4px solid #16171A` }} />
              <Stand x={350 + i * 420} y={750 - i * 110} at={88 + i * 18}>
                <Step {...s} />
              </Stand>
            </React.Fragment>
          ))}
        </Area>
        <Area r={C}>
          {f >= 208 ? <Term x={760} y={480} num="02" zh="回到正面" en="Front" size={96} state="new" /> : null}
        </Area>
      </PaperWorld>
      <PaperLight />
      <ScreenFinish />
    </AbsoluteFill>
  );
};
