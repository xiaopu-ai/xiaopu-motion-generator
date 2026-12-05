import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { PaperDeskBg, StaticNoise } from "./surfaces";

// =====================================================================
// 夜桌(钩子 / 片尾):同一张纸桌,窗光关掉;唯一光源是笔记本屏幕(冷白 #DCE8FF)。
// 屏幕内容自发光、不压暗;机身按屏幕光照亮(上亮下暗),房间暗到看得见纸纹。叠放顺序(由下到上):
//   NightRoom(放在机位层外面,推拉不露边)→ 机位层 { DeskPool → NightLaptop { NightDesktop { 窗口 } } } → NightVignette
// 「凌晨一点四十,屋里只有屏幕亮着」这类钩子;笔记本道具 = public/library/props/laptop-mockup.webp(同 LaptopMockup)。
// =====================================================================

export const NIGHT_SCREEN_LIGHT = "#DCE8FF";
const LAPTOP_SRC = "library/props/laptop-mockup.webp";
/** laptop-mockup.webp 原图 1293×918,屏幕区 (157, 45) 979×565 */
export const NIGHT_LAPTOP = { w: 1293, h: 918, sx: 157, sy: 45, sw: 979, sh: 565 } as const;
/** 屏幕里的虚拟分辨率(屏幕内容按这个尺寸排,再缩进屏幕) */
export const NIGHT_SCREEN = { w: 1600, h: 923 } as const;

/** 暗房间 + 暗纸桌纹理(放在机位层外面,机位推拉时不露边) */
export const NightRoom: React.FC = () => (
  <AbsoluteFill style={{ background: "#0E1013" }}>
    <AbsoluteFill style={{ filter: "brightness(.17) saturate(.55)" }}>
      <PaperDeskBg variant="desk" />
    </AbsoluteFill>
  </AbsoluteFill>
);

/** 房间暗角:四周更暗,但不死黑(放在最上层) */
export const NightVignette: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none", background: "radial-gradient(ellipse 75% 70% at 50% 46%, rgba(0,0,0,0) 50%, rgba(0,0,0,.45) 100%)" }} />
);

/** 屏幕光落在桌面上的光斑(跟着笔记本走,放在机位层里、笔记本下面) */
export const DeskPool: React.FC<{ x: number; y: number; w?: number; h?: number; glow?: number }> = ({ x, y, w = 1960, h = 600, glow = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: x - w / 2,
      top: y - h / 2,
      width: w,
      height: h,
      background: `radial-gradient(ellipse 50% 50% at 50% 50%, rgba(220,232,255,${0.16 * glow}) 0%, rgba(220,232,255,${0.06 * glow}) 45%, rgba(220,232,255,0) 100%)`,
    }}
  />
);

/** 夜里的笔记本:机身压暗 + 屏幕光从上往下照亮键盘面;屏幕内容不受影响 */
export const NightLaptop: React.FC<{ width: number; x: number; y: number; glow?: number; children: React.ReactNode }> = ({ width, x, y, glow = 1, children }) => {
  const s = width / NIGHT_LAPTOP.w;
  const sw = NIGHT_LAPTOP.sw * s;
  const sh = NIGHT_LAPTOP.sh * s;
  const src = staticFile(LAPTOP_SRC);
  return (
    <div style={{ position: "absolute", left: x, top: y, width, height: NIGHT_LAPTOP.h * s }}>
      {/* 屏幕向外的光晕 */}
      <div
        style={{
          position: "absolute",
          left: NIGHT_LAPTOP.sx * s,
          top: NIGHT_LAPTOP.sy * s,
          width: sw,
          height: sh,
          borderRadius: 6,
          boxShadow: `0 0 ${160 * s}px ${40 * s}px rgba(200,220,255,${0.1 * glow}), 0 ${60 * s}px ${220 * s}px ${30 * s}px rgba(200,220,255,${0.08 * glow})`,
        }}
      />
      {/* 屏幕内容 */}
      <div style={{ position: "absolute", left: NIGHT_LAPTOP.sx * s, top: NIGHT_LAPTOP.sy * s, width: sw, height: sh, overflow: "hidden", background: "#000" }}>
        <div style={{ width: NIGHT_SCREEN.w, height: NIGHT_SCREEN.h, transform: `scale(${sw / NIGHT_SCREEN.w})`, transformOrigin: "0 0" }}>{children}</div>
        {/* 玻璃反光(很淡,夜里几乎看不见) */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(118deg, rgba(255,255,255,.05) 0%, rgba(255,255,255,.015) 34%, rgba(255,255,255,0) 35%)" }} />
      </div>
      {/* 机身:压暗 */}
      <Img src={src} style={{ position: "absolute", left: 0, top: 0, width, maxWidth: "none", filter: "brightness(.26) saturate(.6)" }} />
      {/* 屏幕光照在机身上:用机身轮廓当蒙版,冷白从上往下衰减 */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width,
          height: NIGHT_LAPTOP.h * s,
          WebkitMaskImage: `url(${src})`,
          WebkitMaskSize: "100% 100%",
          maskImage: `url(${src})`,
          maskSize: "100% 100%",
          background: `linear-gradient(180deg, rgba(220,232,255,${0.1 * glow}) 0%, rgba(220,232,255,${0.1 * glow}) 66%, rgba(220,232,255,${0.2 * glow}) 70%, rgba(220,232,255,${0.07 * glow}) 84%, rgba(220,232,255,0) 100%)`,
          mixBlendMode: "screen",
        }}
      />
    </div>
  );
};

/** macOS 夜间桌面(NIGHT_SCREEN 1600×923 坐标):深色壁纸 + 深色菜单栏(右上角时间 = 钩子里的「凌晨一点四十」);菜单栏不放苹果 Logo */
export const NightDesktop: React.FC<{ app?: string; menus?: string[]; date: string; time: string; children: React.ReactNode }> = ({ app = "访达", menus = ["文件", "编辑", "显示", "窗口", "帮助"], date, time, children }) => (
  <div style={{ position: "relative", width: NIGHT_SCREEN.w, height: NIGHT_SCREEN.h, background: "radial-gradient(ellipse at 30% 20%, #2A2F3A 0%, #15181E 70%)", overflow: "hidden" }}>
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        right: 0,
        height: 30,
        background: "rgba(30,32,38,.82)",
        display: "flex",
        alignItems: "center",
        padding: "0 18px",
        gap: 22,
        fontFamily: '"Inter", "UI Sans SC", sans-serif',
        fontSize: 15,
        color: "rgba(255,255,255,.88)",
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ fontWeight: 600 }}>{app}</span>
      {menus.map((m) => (
        <span key={m} style={{ fontFamily: '"UI Sans SC"', fontWeight: 400 }}>
          {m}
        </span>
      ))}
      <span style={{ flex: 1 }} />
      <span style={{ fontFamily: '"UI Sans SC"' }}>{date}</span>
      <span style={{ fontWeight: 500, letterSpacing: 0.3 }}>{time}</span>
    </div>
    <StaticNoise />
    {children}
  </div>
);
