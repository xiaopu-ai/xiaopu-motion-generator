// prop-actions · Crack 裂开掉落
// 要观众记住「这个没了」时的重否定:牌子从中间亮一道折线裂缝,裂成两半转着往下掉,碎屑往外崩,最后淡出。
// 不用划线否定;轻的否定用 negate-gray 置灰
import React from "react";

/** 一张牌子从中间裂开、碎成几块、往下掉。p = 0..1 按帧算,做动画时直接用:
 *  0–.2 先出一道发亮的折线裂缝;.18 起左右两半分开、各自转着往下掉,碎屑往外崩,最后一段淡出 */
/** shards = 裂缝上崩出来的暗色碎屑块数(默认 7;卡片叠在一起时少放,不然中间堆黑、看着脏);
 *  fall = 掉落距离的倍数(默认 1;卡片离字幕近时调小,碎片在掉到字幕那一行之前就淡没了) */
export const Crack: React.FC<{ x: number; y: number; w: number; h: number; p: number; rot?: number; seed?: number; shards?: number; fall?: number; children: React.ReactNode }> = ({ x, y, w, h, p, rot = 0, seed = 1, shards = 7, fall = 1, children }) => {
  const r = (i: number) => (((Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453) % 1) + 1) % 1;
  const cx = w * (0.46 + r(0) * 0.08);
  const pts: [number, number][] = [[cx, -6], [cx - w * 0.08 + r(1) * w * 0.04, h * 0.26], [cx + w * 0.05 + r(2) * w * 0.04, h * 0.5], [cx - w * 0.07 + r(3) * w * 0.04, h * 0.76], [cx + w * 0.02, h + 6]];
  const P = (a: [number, number][]) => `polygon(${a.map(([u, v]) => `${u.toFixed(1)}px ${v.toFixed(1)}px`).join(",")})`;
  const leftClip = P([[-30, -30], ...pts, [-30, h + 30]]);
  const rightClip = P([...pts, [w + 30, h + 30], [w + 30, -30]]);
  const q = Math.min(1, Math.max(0, (p - 0.18) / 0.82));
  const fade = 1 - Math.max(0, (q - 0.72) / 0.28);
  const glow = p > 0 && p < 0.34 ? Math.sin((p / 0.34) * Math.PI) : 0;
  const half = (clip: string, dx: number, dy: number, deg: number, origin: string) => (
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, clipPath: clip, WebkitClipPath: clip, transformOrigin: origin, transform: `translate(${dx}px, ${dy}px) rotate(${deg}deg)`, opacity: fade }}>{children}</div>
  );
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `rotate(${rot}deg)` }}>
      {q <= 0 ? children : null}
      {q > 0 ? half(leftClip, -54 * q, q * q * 520 * fall, -26 * q, "0% 100%") : null}
      {q > 0 ? half(rightClip, 64 * q, (q * q * 600 + 10 * q) * fall, 32 * q, "100% 100%") : null}
      {/* 碎屑:从裂缝上崩出来的几小块,和牌子同一个颜色 */}
      {q > 0
        ? [0, 1, 2, 3, 4, 5, 6].slice(0, shards).map((i) => {
            const [u, v] = pts[1 + (i % 3)];
            const sz = 10 + r(10 + i) * 18;
            return <div key={i} style={{ position: "absolute", left: u - sz / 2, top: v - sz / 2, width: sz, height: sz * (0.7 + r(20 + i) * 0.6), background: "linear-gradient(180deg,#3A3836,#151414)", clipPath: "polygon(0 0,100% 30%,40% 100%)", transform: `translate(${(r(30 + i) - 0.5) * 220 * q}px, ${(q * q * (380 + r(40 + i) * 360) - 60 * q) * fall}px) rotate(${(r(50 + i) - 0.5) * 520 * q}deg)`, opacity: fade, boxShadow: "-3px 5px 6px rgba(0,0,0,.3)" }} />;
          })
        : null}
      {/* 裂缝先亮一下 */}
      {glow > 0 ? (
        <svg width={w} height={h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <polyline points={pts.map(([u, v]) => `${u},${v}`).join(" ")} fill="none" stroke="#FFF6DC" strokeWidth={4} strokeLinejoin="miter" opacity={glow} style={{ filter: "drop-shadow(0 0 6px rgba(255,236,190,.9))" }} />
        </svg>
      ) : null}
    </div>
  );
};
