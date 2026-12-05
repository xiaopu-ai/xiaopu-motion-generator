import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";

// =====================================================================
// pip-demo · 圆形画中画演示
// 边讲边演示:左侧圆形口播画中画 + 中央手机(或窗口)里放录屏 + 背后一张虚化的环境照片
// pip / screen / background 都是插槽:口播用 <OffthreadVideo>,录屏用 <OffthreadVideo>,背景用 <Img>
// 入场:画中画轻弹(10 帧)→ 4 帧后手机淡入上浮(14 帧)
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.bezier(0.22, 1, 0.36, 1);
const easeBack = Easing.bezier(0.34, 1.4, 0.64, 1);
const EXIT = 8;

/** 入场帧数(排期用) */
export const pipDemoEnterDuration = () => 4 + 14;

export type PipDemoProps = {
  /** 圆形里放的口播画面(铺满圆,object-fit: cover) */
  pip: React.ReactNode;
  /** 设备屏幕里放的录屏 */
  screen: React.ReactNode;
  /** 背景层;会被模糊并压暗 */
  background?: React.ReactNode;
  device?: "phone" | "window";
  pipDiameter?: number;
  pipX?: number;
  pipY?: number;
  /** 手机屏幕尺寸(不含边框) */
  phoneWidth?: number;
  phoneHeight?: number;
  /** device=window 时的窗口尺寸 */
  windowWidth?: number;
  windowHeight?: number;
  bgBlur?: number;
  bgDim?: number;
  enterAt?: number;
  exitAt?: number;
};

export const PipDemo: React.FC<PipDemoProps> = ({
  pip,
  screen,
  background,
  device = "phone",
  pipDiameter = 290,
  pipX = 300,
  pipY = 500,
  phoneWidth = 372,
  phoneHeight = 806,
  windowWidth = 1100,
  windowHeight = 700,
  bgBlur = 16,
  bgDim = 0.08,
  enterAt = 0,
  exitAt,
}) => {
  const f = useCurrentFrame();
  const pp = interpolate(f, [enterAt, enterAt + 10], [0, 1], { ...clamp, easing: easeBack });
  const pa = interpolate(f, [enterAt, enterAt + 6], [0, 1], clamp);
  const dp = interpolate(f, [enterAt + 4, enterAt + 18], [0, 1], { ...clamp, easing: easeOut });
  const out = exitAt == null ? 1 : interpolate(f, [exitAt, exitAt + EXIT], [1, 0], clamp);
  const bezel = 12;
  const devW = device === "phone" ? phoneWidth + bezel * 2 : windowWidth;
  const devH = device === "phone" ? phoneHeight + bezel * 2 : windowHeight;

  return (
    <AbsoluteFill style={{ opacity: out }}>
      <AbsoluteFill style={{ filter: `blur(${bgBlur}px)`, transform: "scale(1.06)" }}>{background}</AbsoluteFill>
      <AbsoluteFill style={{ background: `rgba(0,0,0,${bgDim})` }} />

      {/* 设备 */}
      <div
        style={{
          position: "absolute",
          left: 960 - devW / 2,
          top: 540 - devH / 2,
          width: devW,
          height: devH,
          opacity: dp,
          transform: `translateY(${(1 - dp) * 24}px)`,
          borderRadius: device === "phone" ? 62 : 14,
          background: device === "phone" ? "#101012" : "#fff",
          padding: device === "phone" ? bezel : 0,
          boxShadow: "0 40px 90px rgba(0,0,0,0.35), 0 12px 30px rgba(0,0,0,0.25)",
          overflow: "hidden",
        }}
      >
        <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: device === "phone" ? 50 : 0, overflow: "hidden", background: "#fff" }}>
          {screen}
          {device === "phone" ? <div style={{ position: "absolute", left: "50%", top: 12, width: 112, height: 32, marginLeft: -56, borderRadius: 16, background: "#000" }} /> : null}
        </div>
      </div>

      {/* 圆形画中画 */}
      <div
        style={{
          position: "absolute",
          left: pipX - pipDiameter / 2,
          top: pipY - pipDiameter / 2,
          width: pipDiameter,
          height: pipDiameter,
          borderRadius: "50%",
          overflow: "hidden",
          opacity: pa,
          transform: `scale(${0.85 + 0.15 * pp})`,
          boxShadow: "0 18px 44px rgba(0,0,0,0.3)",
        }}
      >
        {pip}
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------
// demo:全部代码绘制——暖色窗光背景、口播位占位、手机里一个菜单 App 界面
// ---------------------------------------------------------------------
const DemoBackground: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(100deg, #cdb9a6 0%, #e9ddd0 45%, #f4ece3 70%, #d8c7b6 100%)" }}>
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <div key={i} style={{ position: "absolute", left: 980 + i * 150, top: -40, width: 70, height: 1200, background: "rgba(255,255,255,0.35)", transform: "skewX(-4deg)" }} />
    ))}
  </AbsoluteFill>
);

const DemoPip: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 38%, #8a7262 0%, #4a3a30 70%)", display: "grid", placeItems: "center" }}>
    <div style={{ color: "rgba(255,255,255,0.85)", fontFamily: '"PingFang SC", sans-serif', fontSize: 30, letterSpacing: "0.2em" }}>口播画面</div>
  </AbsoluteFill>
);

const DemoApp: React.FC = () => {
  const f = useCurrentFrame();
  const rows = ["三明治", "牛油果吐司", "番茄炒蛋", "照烧鸡腿饭", "麻辣香锅", "紫菜蛋花汤"];
  return (
    <AbsoluteFill style={{ background: "#FBF8F3", fontFamily: '"PingFang SC", sans-serif', padding: "70px 24px 0" }}>
      <div style={{ fontSize: 30, fontWeight: 700, color: "#2b2520" }}>今日推荐菜单</div>
      {rows.map((r, i) => {
        const a = interpolate(f, [24 + i * 5, 34 + i * 5], [0, 1], clamp);
        return (
          <div key={r} style={{ marginTop: 16, padding: "16px 18px", borderRadius: 16, background: "#fff", boxShadow: "0 2px 8px rgba(0,0,0,0.06)", display: "flex", justifyContent: "space-between", opacity: a, transform: `translateY(${(1 - a) * 10}px)`, fontSize: 22, color: "#3a322b" }}>
            <span>{r}</span>
            <span style={{ color: "#b08a5a" }}>{["早餐", "早餐", "午餐", "午餐", "晚餐", "晚餐"][i]}</span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const PipDemoDemo: React.FC = () => <PipDemo background={<DemoBackground />} pip={<DemoPip />} screen={<DemoApp />} enterAt={6} />;
export const PIP_DEMO_DEMO_DURATION = 120;
