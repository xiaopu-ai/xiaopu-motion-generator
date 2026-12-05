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
// 【母版】ChartDrawGlow —— 发光自绘线图
// 近黑暗场中辉光头点拖尾自绘样条曲线（相机贴脸跟随头点），
// 画完瞬间面板成形：标题/tab/大数字计数滚动/涨幅票签/坐标轴/面积渐变，
// 相机拉正拉远 → 大定格（摆正即事件）。
// ============================================================

export type ChartDrawGlowProps = {
  values?: number[]; // 数据点（任意量纲，内部归一化）
  title?: string;
  tabs?: string[]; // 第一个为激活态
  value?: number; // 大数字计数目标
  prefix?: string;
  suffix?: string;
  decimals?: number;
  pill?: string; // 涨幅票签文案
  pillUp?: boolean; // true 绿 / false 红
  caption?: string; // 票签旁说明（如 Last 30D）
  xLabels?: string[];
  yLabels?: string[]; // 自上而下
  accent?: string;
  drawFrames?: number; // 暗场画线时长
  revealFrames?: number; // 面板成形时长
  holdFrames?: number; // 定格
  startFrame?: number;
  sfx?: { riser: string; impact: string } | false;
};

const DEFAULT_SFX = {
  riser: "library/sfx/riser.wav",
  impact: "library/sfx/impact.wav",
};

const FONT =
  '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC", Arial, sans-serif';
const GREEN = "#2BD58A";
const RED = "#FF5C5C";

type Pt = { x: number; y: number };

// Catmull-Rom → 等距采样点（画 path 和取头点位置共用同一套几何）
const catmullSamples = (pts: Pt[], per = 24): Pt[] => {
  if (pts.length < 2) return pts;
  const out: Pt[] = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    for (let k = 1; k <= per; k++) {
      const t = k / per;
      const mt = 1 - t;
      out.push({
        x:
          mt * mt * mt * p1.x +
          3 * mt * mt * t * c1.x +
          3 * mt * t * t * c2.x +
          t * t * t * p2.x,
        y:
          mt * mt * mt * p1.y +
          3 * mt * mt * t * c1.y +
          3 * mt * t * t * c2.y +
          t * t * t * p2.y,
      });
    }
  }
  return out;
};

const pointAtFrac = (samples: Pt[], frac: number): Pt => {
  if (samples.length < 2) return samples[0];
  const lens: number[] = [0];
  for (let i = 1; i < samples.length; i++) {
    lens.push(
      lens[i - 1] + Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y)
    );
  }
  const target = Math.max(0, Math.min(1, frac)) * lens[lens.length - 1];
  for (let i = 1; i < lens.length; i++) {
    if (lens[i] >= target) {
      const t = (target - lens[i - 1]) / Math.max(1e-6, lens[i] - lens[i - 1]);
      return {
        x: samples[i - 1].x + (samples[i].x - samples[i - 1].x) * t,
        y: samples[i - 1].y + (samples[i].y - samples[i - 1].y) * t,
      };
    }
  }
  return samples[samples.length - 1];
};

const toPath = (samples: Pt[]) =>
  samples.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

export const chartDrawGlowDuration = ({
  drawFrames = 66,
  revealFrames = 26,
  holdFrames = 50,
} = {}) => drawFrames + revealFrames + holdFrames;

export const ChartDrawGlow: React.FC<ChartDrawGlowProps> = ({
  values = [10, 13, 12, 17, 15.5, 21, 20, 26, 24, 31, 29, 37, 44, 48],
  title = "Performance over time",
  tabs = ["Revenue", "Orders", "AOV"],
  value = 48290,
  prefix = "$",
  suffix = "",
  decimals = 2,
  pill = "+$1,840.20 (+3.96%)",
  pillUp = true,
  caption = "Last 30D",
  xLabels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
  yLabels = ["$60k", "$45k", "$30k", "$15k", "0"],
  accent = "#5EE0B0",
  drawFrames = 66,
  revealFrames = 26,
  holdFrames = 50,
  startFrame = 0,
  sfx = DEFAULT_SFX,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);
  void holdFrames;

  // 布局（1920×1080 设计坐标，随画布等比缩放）
  const k = width / 1920;
  const panel = { x: 180, y: 140, w: 1560, h: 800 };
  const chart = { x: 230, y: 480, w: 1320, h: 370 };

  const minV = Math.min(...values);
  const maxV = Math.max(...values);
  const pts: Pt[] = values.map((v, i) => ({
    x: chart.x + (i / (values.length - 1)) * chart.w,
    y: chart.y + chart.h * (1 - (0.08 + ((v - minV) / Math.max(1e-6, maxV - minV)) * 0.84)),
  }));
  const samples = catmullSamples(pts);
  const linePath = toPath(samples);
  const areaPath = `${linePath} L${samples[samples.length - 1].x},${chart.y + chart.h} L${
    samples[0].x
  },${chart.y + chart.h} Z`;

  // 画线进度
  const t0 = drawFrames;
  const drawP = interpolate(local, [0, drawFrames], [0, 1], {
    easing: Easing.inOut(Easing.quad),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const head = pointAtFrac(samples, drawP);

  // 面板成形
  const revealP = interpolate(local, [t0, t0 + revealFrames], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const panelOp = interpolate(revealP, [0, 0.55], [0, 1], { extrapolateRight: "clamp" });
  const areaOp = interpolate(revealP, [0.15, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 大数字计数
  const countS = spring({ frame: Math.max(0, local - t0 - 2), fps, config: { damping: 16, mass: 0.8 } });
  const shown = value * countS;
  const numText = `${prefix}${shown.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}${suffix}`;

  // 相机：暗场贴脸跟随头点 → 成形时拉正拉远到画布中心
  const camScale = interpolate(local, [0, t0, t0 + revealFrames], [1.5, 1.38, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rotX = interpolate(local, [0, t0, t0 + revealFrames], [7, 6, 0], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rotY = interpolate(local, [0, t0, t0 + revealFrames], [-6, -5, 0], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const ox = interpolate(revealP, [0, 1], [head.x * k, width / 2]);
  const oy = interpolate(revealP, [0, 1], [head.y * k, height / 2]);

  const riserFrames = Math.round(1.8 * fps);
  const dotPulse = 1 + 0.12 * Math.sin(local / 3.2);

  return (
    <AbsoluteFill style={{ background: "#050507", overflow: "hidden", fontFamily: FONT }}>
      {sfx && t0 - riserFrames + startFrame >= 0 && (
        <Sequence from={startFrame + Math.max(0, t0 - riserFrames)}>
          <Audio src={staticFile(sfx.riser)} volume={0.4} />
        </Sequence>
      )}
      {sfx && (
        <Sequence from={startFrame + t0 + 18}>
          <Audio src={staticFile(sfx.impact)} volume={0.75} />
        </Sequence>
      )}

      {/* 顶光 */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 62% 55% at 50% -12%, rgba(255,255,255,0.07) 0%, transparent 65%)",
        }}
      />

      <AbsoluteFill style={{ perspective: 1200 }}>
        <AbsoluteFill
          style={{
            transform: `scale(${camScale}) rotateX(${rotX}deg) rotateY(${rotY}deg)`,
            transformOrigin: `${ox}px ${oy}px`,
          }}
        >
          {/* 等比缩放到实际画布 */}
          <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${k})`, transformOrigin: "0 0" }}>
            {/* 面板 chrome */}
            <div
              style={{
                position: "absolute",
                left: panel.x,
                top: panel.y,
                width: panel.w,
                height: panel.h,
                borderRadius: 22,
                background: "#121217",
                border: "1px solid #232330",
                opacity: panelOp,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: panel.x + 44,
                top: panel.y + 38,
                right: 1920 - panel.x - panel.w + 44,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                opacity: panelOp,
              }}
            >
              <span style={{ fontSize: 30, fontWeight: 700, color: "#F2F2F5" }}>{title}</span>
              <div style={{ display: "flex", gap: 32, fontSize: 21, color: "#7C7C8A" }}>
                {tabs.map((t, i) => (
                  <span
                    key={t}
                    style={
                      i === 0
                        ? {
                            color: "#F2F2F5",
                            fontWeight: 600,
                            borderBottom: `2.5px solid ${accent}`,
                            paddingBottom: 5,
                          }
                        : undefined
                    }
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
            <div
              style={{
                position: "absolute",
                left: panel.x + 44,
                top: panel.y + 122,
                display: "flex",
                alignItems: "center",
                gap: 22,
                whiteSpace: "nowrap",
                opacity: panelOp,
              }}
            >
              <span
                style={{
                  fontSize: 64,
                  fontWeight: 800,
                  color: "#F2F2F5",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {numText}
              </span>
              <span
                style={{
                  padding: "10px 20px",
                  borderRadius: 999,
                  background: pillUp ? "rgba(43,213,138,0.14)" : "rgba(255,92,92,0.14)",
                  color: pillUp ? GREEN : RED,
                  fontSize: 22,
                  fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                  opacity: interpolate(revealP, [0.35, 1], [0, 1], {
                    extrapolateLeft: "clamp",
                  }),
                }}
              >
                {pill}
              </span>
              <span
                style={{
                  fontSize: 22,
                  color: "#7C7C8A",
                  opacity: interpolate(revealP, [0.45, 1], [0, 1], { extrapolateLeft: "clamp" }),
                }}
              >
                {caption}
              </span>
            </div>

            {/* 网格 + 坐标 */}
            <svg
              width={1920}
              height={1080}
              style={{ position: "absolute", left: 0, top: 0, opacity: panelOp }}
            >
              {[0, 1, 2, 3].map((i) => (
                <line
                  key={i}
                  x1={chart.x}
                  x2={chart.x + chart.w}
                  y1={chart.y + (chart.h / 4) * i}
                  y2={chart.y + (chart.h / 4) * i}
                  stroke="#1D1D26"
                />
              ))}
            </svg>
            <div
              style={{
                position: "absolute",
                left: chart.x + chart.w + 18,
                top: chart.y - 8,
                height: chart.h + 16,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                fontSize: 17,
                color: "#7C7C8A",
                fontVariantNumeric: "tabular-nums",
                opacity: panelOp,
              }}
            >
              {yLabels.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </div>
            <div
              style={{
                position: "absolute",
                left: chart.x,
                width: chart.w,
                top: chart.y + chart.h + 18,
                display: "flex",
                justifyContent: "space-between",
                fontSize: 17,
                color: "#7C7C8A",
                opacity: panelOp,
              }}
            >
              {xLabels.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </div>

            {/* 线 + 面积 + 头点 */}
            <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
              <defs>
                <linearGradient id="cdg-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accent} stopOpacity="0.32" />
                  <stop offset="100%" stopColor={accent} stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={areaPath} fill="url(#cdg-area)" opacity={areaOp} />
              <path
                d={linePath}
                fill="none"
                stroke={accent}
                strokeWidth={4.5}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1 - drawP}
                style={{
                  filter: `drop-shadow(0 0 6px ${accent}) drop-shadow(0 0 18px ${accent}66)`,
                }}
              />
              {drawP < 1 || revealP < 1 ? (
                <>
                  <circle
                    cx={head.x}
                    cy={head.y}
                    r={26 * dotPulse}
                    fill={accent}
                    opacity={0.18}
                  />
                  <circle
                    cx={head.x}
                    cy={head.y}
                    r={11 * dotPulse}
                    fill={accent}
                    style={{ filter: `drop-shadow(0 0 14px ${accent})` }}
                  />
                </>
              ) : (
                <>
                  <circle cx={head.x} cy={head.y} r={16} fill={accent} opacity={0.25} />
                  <circle cx={head.x} cy={head.y} r={8} fill={accent} />
                </>
              )}
            </svg>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>

      {/* 暗角 */}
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
