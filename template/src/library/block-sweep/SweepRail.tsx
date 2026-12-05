import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { DesktopStage } from "../desktop-ui-kit";
import { SweepBlock } from "./BlockSweep";

// =====================================================================
// SweepRail · 「N 件事」那一排
// 一排编号短语印在画面上方:还没讲到的很淡、讲过的半灰、正在讲的那件被色块从后面扫出、字反白。
// 每件都按「点亮时」的宽度留位,换亮哪件整排都不挪;同组并列尺寸一致。
// 帧号 = 所在序列的帧;cur = 当前第几件(0 起,−1 = 都没亮),litAt = 当前这件色块开始扫的帧(11 帧扫完)。
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const SweepRail: React.FC<{
  items: readonly string[];
  cur: number;
  litAt: number;
  y?: number;
  fs?: number;
  gap?: number;
  color?: string;
  ink?: string;
  /** 画面中心 x(整排居中) */
  cx?: number;
}> = ({ items, cur, litAt, y = 96, fs = 40, gap = 46, color = "#2D5BDB", ink = "30,30,34", cx = 960 }) => {
  const f = useCurrentFrame();
  const widths = items.map((t) => ([...t].length + 1.2) * fs + 28);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
  let x = cx - total / 2;
  return (
    <>
      {items.map((t, i) => {
        const w = widths[i];
        const left = x;
        x += w + gap;
        const done = i < cur;
        const on = i === cur;
        const p = on ? interpolate(f - litAt, [0, 11], [0, 1], clamp) : 0;
        return (
          <div key={t} style={{ position: "absolute", left, top: y, width: w, height: fs * 1.6 }}>
            {on ? <SweepBlock at={litAt} x={0} y={0} w={w} h={fs * 1.6} color={color} /> : null}
            <div style={{ position: "absolute", left: 14, top: fs * 0.3, fontFamily: '"Noto Serif SC"', fontWeight: 900, fontSize: fs, lineHeight: 1, whiteSpace: "nowrap", color: on ? (p > 0.5 ? "#F7F9FF" : `rgb(${ink})`) : done ? `rgba(${ink},.62)` : `rgba(${ink},.26)` }}>
              <span style={{ fontFamily: '"Tinos"', fontWeight: 700, fontSize: fs * 0.82, marginRight: 10, opacity: 0.85 }}>{i + 1}.</span>
              {t}
            </div>
          </div>
        );
      })}
    </>
  );
};

/** 排期用:最后一件扫完 + hold */
export const sweepRailDuration = (litAts: number[], hold = 30) => Math.max(0, ...litAts) + 12 + hold;

export const SWEEP_RAIL_DEMO_DURATION = 150;
const DEMO_ITEMS = ["能替你动手", "记得你", "你不在也在跑", "该你拍板时回来找你"] as const;
const LITS = [10, 40, 70, 100];
/** FX-SweepRail:纸桌桌面上方一排四件事,每 30 帧亮下一件 */
export const SweepRailDemo: React.FC = () => {
  const f = useCurrentFrame();
  const cur = LITS.reduce((c, a, i) => (f >= a ? i : c), -1);
  return (
    <AbsoluteFill>
      <DesktopStage surface="paper" menu={false} dock={false}>
        <SweepRail items={DEMO_ITEMS} cur={cur} litAt={LITS[Math.max(0, cur)]} y={460} fs={48} />
      </DesktopStage>
    </AbsoluteFill>
  );
};
