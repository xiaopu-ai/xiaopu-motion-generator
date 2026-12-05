import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

// ============================================================
// 【母版】PipelineFlow —— 横向流程图(节点错峰弹入 + 连线生长 + 光点沿线扫过)
// 讲"流程/链路/环节"的镜头通用图形语法;支持高亮某个节点(光点到达后亮环)。
// 自包含:颜色走 props 默认值(黑白灰冷调),纯代码绘制无素材依赖。
// ============================================================

export type PipelineFlowProps = {
  nodes: string[];
  /** 高亮节点索引(光点到达后亮环),-1 = 不高亮 */
  highlight?: number;
  /** 图下方小注(不要与字幕同文) */
  caption?: string;
  nodeWidth?: number;
  /** 连线长度 */
  gap?: number;
  /** 节点文字/描边/底色 */
  textColor?: string;
  lineColor?: string;
  nodeBg?: string;
  dotColor?: string;
  captionColor?: string;
  fontFamily?: string;
};

/** 全部节点入场 + 光点扫完的帧数(tailFrames = 之后停留) */
export const pipelineFlowDuration = (nodeCount: number, tailFrames = 30) =>
  Math.max(nodeCount * 6 + 22, 70) + tailFrames;

export const PipelineFlow: React.FC<PipelineFlowProps> = ({
  nodes,
  highlight = -1,
  caption,
  nodeWidth = 230,
  gap = 76,
  textColor = "#F5F6F7",
  lineColor = "#6B6E73",
  nodeBg = "rgba(21,22,26,0.72)",
  dotColor = "#FFFFFF",
  captionColor = "#B8BABD",
  fontFamily = '"PingFang SC", "Microsoft YaHei", sans-serif',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const totalW = nodes.length * nodeWidth + (nodes.length - 1) * gap;

  // 光点:frame 26 起从最左扫到最右(40 帧),之后淡出
  const sweep = interpolate(frame, [26, 66], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const dotX = sweep * totalW;
  const dotOpacity = interpolate(frame, [26, 32, 62, 70], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const hlStart =
    26 + (highlight >= 0 ? ((highlight * (nodeWidth + gap) + nodeWidth / 2) / totalW) * 40 : 0);
  const hlGlow =
    highlight >= 0
      ? interpolate(frame, [hlStart, hlStart + 10], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  const nodeStyle = (glow: number): React.CSSProperties => ({
    width: nodeWidth,
    padding: "26px 0",
    textAlign: "center",
    fontFamily,
    fontSize: 34,
    fontWeight: 600,
    color: textColor,
    border: `1.5px solid ${lineColor}`,
    borderRadius: 14,
    background: nodeBg,
    boxShadow: `0 0 ${glow * 26}px rgba(245,246,247,${glow * 0.28})`,
    whiteSpace: "nowrap",
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
      <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
        {nodes.map((label, i) => {
          const enter = spring({ frame: frame - i * 6, fps, config: { damping: 15, stiffness: 160 } });
          const lineGrow = interpolate(frame, [i * 6 + 10, i * 6 + 22], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <React.Fragment key={i}>
              <div
                style={{
                  ...nodeStyle(i === highlight ? hlGlow : 0),
                  opacity: enter,
                  transform: `translateY(${(1 - enter) * 36}px)`,
                  borderColor: i === highlight && hlGlow > 0.5 ? captionColor : lineColor,
                }}
              >
                {label}
              </div>
              {i < nodes.length - 1 && (
                <div style={{ width: gap, display: "flex", alignItems: "center" }}>
                  <div style={{ height: 2, width: `${lineGrow * 100}%`, backgroundColor: lineColor }} />
                </div>
              )}
            </React.Fragment>
          );
        })}
        <div
          style={{
            position: "absolute",
            left: dotX - 7,
            top: "50%",
            width: 14,
            height: 14,
            marginTop: -7,
            borderRadius: "50%",
            backgroundColor: dotColor,
            boxShadow: "0 0 18px 4px rgba(255,255,255,0.55)",
            opacity: dotOpacity,
          }}
        />
      </div>
      {caption ? (
        <div
          style={{
            fontFamily,
            fontSize: 28,
            color: captionColor,
            letterSpacing: "0.1em",
            opacity: interpolate(frame, [18, 32], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {caption}
        </div>
      ) : null}
    </div>
  );
};
