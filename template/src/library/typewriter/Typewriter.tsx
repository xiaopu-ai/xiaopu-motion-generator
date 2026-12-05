import React from "react";
import { useCurrentFrame } from "remotion";

// ============================================================
// typewriter · 终端打字机 + 光标
// 自包含：颜色/字体走 props 默认值。
// 出处： 终端窗口风格。
// ============================================================

export type TypewriterProps = {
  text: string;
  startAt?: number;
  /** 帧/字，默认 2.5 */
  speed?: number;
  fontSize?: number;
  color?: string;
  fontFamily?: string;
  /** $ 提示符显示开关 */
  prompt?: boolean;
  promptColor?: string;
  /** 打完后光标继续闪的显示开关 */
  cursor?: boolean;
  cursorColor?: string;
  style?: React.CSSProperties;
};

export const typewriterDuration = (text: string, speed = 2.5, tailFrames = 0) =>
  Math.ceil(text.length * speed) + tailFrames;

export const Typewriter: React.FC<TypewriterProps> = ({
  text,
  startAt = 0,
  speed = 2.5,
  fontSize = 48,
  color = "#F2F4F8",
  fontFamily = '"SF Mono", Menlo, monospace',
  prompt = false,
  promptColor = "#3FB950",
  cursor = true,
  cursorColor = "#3FB950",
  style,
}) => {
  const frame = useCurrentFrame();
  const chars = Math.max(0, Math.min(text.length, Math.floor((frame - startAt) / speed)));
  const shown = text.slice(0, chars);
  const blink = Math.floor(frame / 16) % 2 === 0;
  // 🔴 不要固定 height + overflow:hidden，会裁切换行（踩坑记录）
  return (
    <div
      style={{
        fontFamily,
        fontSize,
        color,
        minHeight: fontSize * 1.5,
        display: "flex",
        alignItems: "flex-start",
        flexWrap: "wrap",
        lineHeight: 1.5,
        ...style,
      }}
    >
      {prompt && <span style={{ color: promptColor, marginRight: "0.6em" }}>$</span>}
      <span style={{ whiteSpace: "pre-wrap" }}>
        {shown}
        {cursor && blink && frame >= startAt && <span style={{ color: cursorColor }}>▍</span>}
      </span>
    </div>
  );
};
