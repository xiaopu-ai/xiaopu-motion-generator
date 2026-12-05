import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// ============================================================
// 【母版】Donut3DAssemble —— 3D 环形图聚合
// 暗场竖卡上，有厚度的环形图分段沿各自外法线方向飞入拼合（逐段卡点），
// 拼合完成后釉面高光扫过一圈，卡片由倾斜沉降到微倾定格。
// 伪 3D 实现（B 档）：每段双层 path（底层下移调暗 = 厚度），无 R3F 依赖。
// ============================================================

export type DonutSegment = {
  label: string;
  value: number; // 占比权重
  display: string; // 图例显示金额/数值
  pct: string; // 图例显示百分比
  color?: string;
};

export type Donut3DAssembleProps = {
  segments: DonutSegment[];
  title?: string;
  tabs?: string[]; // 第一个为激活态
  footerLeft?: string; // 环图下方左侧大数字
  footerRight?: string; // 右侧百分比
  beat?: number; // 分段入场间隔帧
  holdFrames?: number;
  startFrame?: number;
  sfx?: { tick: string; impact: string } | false;
};

const DEFAULT_SFX = {
  tick: "library/sfx/tick.wav",
  impact: "library/sfx/impact.wav",
};

// 参考片配色：白色领头段 + 同色系渐深
const DEFAULT_COLORS = ["#F4FFF9", "#8BE8C0", "#3FCB92", "#1E8F66", "#145C43"];

const FONT =
  '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC", Arial, sans-serif';

const INTRO = 8;
const SETTLE = 14;
const SWEEP = 26;

const arcPath = (
  cx: number,
  cy: number,
  r0: number,
  r1: number,
  a0: number,
  a1: number
) => {
  const p = (r: number, a: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const [x0, y0] = p(r1, a0);
  const [x1, y1] = p(r1, a1);
  const [x2, y2] = p(r0, a1);
  const [x3, y3] = p(r0, a0);
  const laf = a1 - a0 > Math.PI ? 1 : 0;
  return `M${x0},${y0} A${r1},${r1} 0 ${laf} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${laf} 0 ${x3},${y3} Z`;
};

export const donut3DAssembleDuration = (
  segmentCount: number,
  { beat = 9, holdFrames = 40 } = {}
) => INTRO + segmentCount * beat + SETTLE + SWEEP + holdFrames;

export const Donut3DAssemble: React.FC<Donut3DAssembleProps> = ({
  segments,
  title = "Current Holdings",
  tabs = ["Positions", "Cash"],
  footerLeft = "",
  footerRight = "",
  beat = 9,
  holdFrames = 40,
  startFrame = 0,
  sfx = DEFAULT_SFX,
}) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);
  void holdFrames;

  const k = width / 1920;
  const assembled = INTRO + segments.length * beat;
  const sweepAt = assembled + SETTLE;

  // 卡片沉降：大倾角 → 微倾（保留厚度可读性，不完全摆正）
  const settleP = interpolate(local, [0, sweepAt], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cardRotX = interpolate(settleP, [0, 1], [22, 9]);
  const cardRotY = interpolate(settleP, [0, 1], [-14, -5]);
  const cardScale = interpolate(settleP, [0, 1], [0.94, 1]);
  const cardOp = interpolate(local, [0, 10], [0, 1], { extrapolateRight: "clamp" });

  // 环图几何
  const cx = 380;
  const cy = 228; // 留出顶部 sweep 余量，环底不出 460 高的 svg 视口
  const rO = 185;
  const rI = 100;
  const total = segments.reduce((s, x) => s + x.value, 0);
  const gap = 0.05;
  let angle = -Math.PI / 2;
  const segGeo = segments.map((s) => {
    const span = (s.value / total) * (Math.PI * 2) - gap;
    const g = { a0: angle, a1: angle + span, mid: angle + span / 2 };
    angle += span + gap;
    return g;
  });

  // 釉光扫过
  const sweepAngle = interpolate(local, [sweepAt, sweepAt + SWEEP], [-130, 230], {
    easing: Easing.inOut(Easing.quad),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const sweepOp = interpolate(
    local,
    [sweepAt, sweepAt + 6, sweepAt + SWEEP - 6, sweepAt + SWEEP],
    [0, 0.55, 0.55, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const legendOp = interpolate(local, [assembled, assembled + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: "#050507", overflow: "hidden", fontFamily: FONT }}>
      {sfx &&
        segments.map((_, i) => (
          <Sequence key={`tick-${i}`} from={startFrame + INTRO + i * beat}>
            <Audio src={staticFile(sfx.tick)} volume={0.45} />
          </Sequence>
        ))}
      {sfx && (
        <Sequence from={startFrame + sweepAt}>
          <Audio src={staticFile(sfx.impact)} volume={0.7} />
        </Sequence>
      )}

      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 62% 55% at 50% -12%, rgba(255,255,255,0.07) 0%, transparent 65%)",
        }}
      />

      <AbsoluteFill style={{ perspective: 1300, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            width: 760 * k,
            height: 930 * k,
            transform: `rotateX(${cardRotX}deg) rotateY(${cardRotY}deg) scale(${cardScale})`,
            opacity: cardOp,
          }}
        >
          <div
            style={{
              width: 760,
              height: 930,
              transform: `scale(${k})`,
              transformOrigin: "0 0",
              background: "#121217",
              border: "1px solid #232330",
              borderRadius: 24,
              padding: "40px 44px",
              boxSizing: "border-box",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 40px 80px rgba(0,0,0,0.6)",
            }}
          >
            {/* 标题行 */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 32, fontWeight: 700, color: "#F2F2F5" }}>{title}</span>
              <span
                style={{
                  fontSize: 18,
                  color: "#7C7C8A",
                  border: "1px solid #232330",
                  borderRadius: 999,
                  padding: "8px 18px",
                }}
              >
                Filter ≡
              </span>
            </div>
            <div style={{ display: "flex", gap: 28, marginTop: 16, fontSize: 20, color: "#7C7C8A" }}>
              {tabs.map((t, i) => (
                <span
                  key={t}
                  style={
                    i === 0
                      ? {
                          color: "#F2F2F5",
                          fontWeight: 600,
                          borderBottom: "2.5px solid #F2F2F5",
                          paddingBottom: 5,
                        }
                      : undefined
                  }
                >
                  {t}
                </span>
              ))}
            </div>

            {/* 环形图 */}
            <svg width={760} height={460} viewBox="0 0 760 460" style={{ marginTop: 8 }}>
              {segments.map((s, i) => {
                const g = segGeo[i];
                const t = local - (INTRO + i * beat);
                if (t < 0) return null;
                const sp = spring({ frame: t, fps, config: { damping: 11, mass: 0.7 } });
                const off = (1 - sp) * 150;
                const dx = Math.cos(g.mid) * off;
                const dy = Math.sin(g.mid) * off;
                const color = s.color ?? DEFAULT_COLORS[i % DEFAULT_COLORS.length];
                const top = arcPath(cx, cy, rI, rO, g.a0, g.a1);
                const side = arcPath(cx, cy + 18, rI, rO, g.a0, g.a1);
                return (
                  <g key={i} transform={`translate(${dx},${dy})`} opacity={Math.min(1, sp * 1.6)}>
                    <path d={side} fill={color} style={{ filter: "brightness(0.38)" }} />
                    <path d={top} fill={color} />
                  </g>
                );
              })}
              {/* 釉光 */}
              <g transform={`rotate(${sweepAngle} ${cx} ${cy})`} opacity={sweepOp}>
                <path
                  d={arcPath(cx, cy, rI - 8, rO + 10, -0.5, 0.5)}
                  fill="#FFFFFF"
                  style={{ filter: "blur(14px)", mixBlendMode: "screen" }}
                />
              </g>
            </svg>

            {/* 底部大数字 */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                marginTop: 4,
                opacity: legendOp,
              }}
            >
              <span
                style={{
                  fontSize: 40,
                  fontWeight: 800,
                  color: "#F2F2F5",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {footerLeft}
              </span>
              <span style={{ fontSize: 30, fontWeight: 700, color: "#F2F2F5", fontVariantNumeric: "tabular-nums" }}>
                {footerRight}
              </span>
            </div>

            {/* 图例（行数 = 分段数，逐行等高） */}
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-around",
                marginTop: 6,
                opacity: legendOp,
              }}
            >
              {segments.map((s, i) => (
                <div
                  key={s.label}
                  style={{ display: "flex", alignItems: "center", gap: 14, whiteSpace: "nowrap" }}
                >
                  <span
                    style={{
                      width: 13,
                      height: 13,
                      borderRadius: "50%",
                      background: s.color ?? DEFAULT_COLORS[i % DEFAULT_COLORS.length],
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontSize: 21, color: "#E4E4EA", flex: 1 }}>{s.label}</span>
                  <span
                    style={{
                      fontSize: 21,
                      fontWeight: 700,
                      color: "#F2F2F5",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {s.display}
                  </span>
                  <span
                    style={{
                      fontSize: 19,
                      color: "#7C7C8A",
                      width: 86,
                      textAlign: "right",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {s.pct}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 78% 72% at 50% 50%, transparent 52%, rgba(0,0,0,0.6) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
