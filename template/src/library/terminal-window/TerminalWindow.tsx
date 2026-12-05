import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";

// ============================================================
// terminal-window · macOS 风终端窗口容器
// 左上红黄绿三圆点 + 标题栏 + 圆角面板，内容区可塞 Typewriter / 代码 / 任意 children。
// 自包含：颜色/字体/尺寸全走 props 默认值。
// ============================================================

export type TerminalWindowProps = {
  children: React.ReactNode;
  width?: number | string;
  /** 标题栏右侧 mono 小字（如进程名/路径） */
  title?: string;
  /** 入场帧（spring scale 0.96→1 + fade），缺省常驻 */
  enterAt?: number;
  /** 面板底色 */
  bg?: string;
  /** 边框/分隔线色 */
  border?: string;
  titleColor?: string;
  titleFontFamily?: string;
  /** 内容区内边距 */
  padding?: string;
  borderRadius?: number;
  style?: React.CSSProperties;
};

/** 入场动画大约用时（spring + fade 14 帧到位）；常驻不入场可忽略 */
export const terminalWindowEnterDuration = 14;

export const TerminalWindow: React.FC<TerminalWindowProps> = ({
  children,
  width = 1200,
  title,
  enterAt,
  bg = "#10141D",
  border = "#2A3140",
  titleColor = "#8A93A6",
  titleFontFamily = '"SF Mono", Menlo, monospace',
  padding = "36px 44px",
  borderRadius = 12,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  let scale = 1;
  let opacity = 1;
  if (enterAt !== undefined) {
    const p = spring({ frame: frame - enterAt, fps, config: { damping: 14 } });
    scale = 0.96 + 0.04 * p;
    opacity = Math.min(1, Math.max(0, (frame - enterAt) / 8));
  }
  return (
    <div
      style={{
        width,
        backgroundColor: bg,
        border: `1px solid ${border}`,
        borderRadius,
        transform: `scale(${scale})`,
        opacity,
        overflow: "hidden",
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "16px 20px",
          borderBottom: `1px solid ${border}`,
        }}
      >
        {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
          <div key={c} style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: c, opacity: 0.36 }} />
        ))}
        {title && (
          <span
            style={{
              marginLeft: "auto",
              fontFamily: titleFontFamily,
              fontSize: 22,
              color: titleColor,
            }}
          >
            {title}
          </span>
        )}
      </div>
      <div style={{ padding }}>{children}</div>
    </div>
  );
};
