import React from "react";
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

// ============================================================
// 【母版】ChatCard —— 深色 IM 群聊卡模拟(正在输入… / 已发出 / 离线收灯)
// "某人在群里说了一句"的叙事镜头通用界面模拟;三种模式:
//   typing = 三点跳动(内容不剧透) / sent = 气泡显示消息 / sent+dimmed = 已发出并收灯(离线)
// 自包含:头像可选(缺省渲染首字母圆标),颜色走 props 默认值(黑白灰冷调)。
// ============================================================

export type ChatCardProps = {
  groupName?: string;
  groupMeta?: string; // 如 "· 3 人"
  time?: string;
  senderName?: string;
  /** 头像图路径(staticFile 结果);缺省渲染首字母圆标 */
  avatarSrc?: string;
  mode?: "typing" | "sent";
  /** mode=sent 时显示的消息文本 */
  message?: string;
  /** sent 模式:整卡随时间渐暗 + 头像状态点转灰(「说完就去睡了」收灯) */
  dimmed?: boolean;
  /** dimmed 渐暗的总窗口(帧),配合所在 seg 时长传入 */
  durationInFrames?: number;
  offlineLabel?: string; // 如 "· 已离线"
  width?: number;
  bg?: string;
  border?: string;
  textColor?: string;
  mutedColor?: string;
  fontFamily?: string;
};

export const chatCardDuration = (tailFrames = 60) => 20 + tailFrames;

export const ChatCard: React.FC<ChatCardProps> = ({
  groupName = "内部工作群",
  groupMeta = "· 3 人",
  time = "23:47",
  senderName = "TA",
  avatarSrc,
  mode = "typing",
  message = "",
  dimmed = false,
  durationInFrames = 90,
  offlineLabel = "· 已离线",
  width = 820,
  bg = "rgba(21,22,26,0.9)",
  border = "#6B6E73",
  textColor = "#F5F6F7",
  mutedColor = "#B8BABD",
  fontFamily = '"PingFang SC", "Microsoft YaHei", sans-serif',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });
  const dim = dimmed
    ? interpolate(frame, [14, Math.max(15, durationInFrames - 8)], [1, 0.42], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 1;
  const statusOffline = dimmed && frame > 20;

  return (
    <div
      style={{
        width,
        borderRadius: 20,
        border: `1px solid ${border}`,
        background: bg,
        boxShadow: "0 30px 80px rgba(0,0,0,0.6)",
        overflow: "hidden",
        opacity: enter,
        transform: `translateY(${(1 - enter) * 40}px)`,
        filter: `brightness(${dim})`,
        fontFamily,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "18px 26px",
          borderBottom: `1px solid rgba(107,110,115,0.4)`,
        }}
      >
        <div style={{ fontSize: 28, fontWeight: 700, color: textColor }}>{groupName}</div>
        <div style={{ fontSize: 22, color: mutedColor }}>{groupMeta}</div>
        <div style={{ marginLeft: "auto", fontFamily: '"SF Mono", Menlo, monospace', fontSize: 22, color: mutedColor }}>
          {time}
        </div>
      </div>
      <div style={{ padding: "26px 26px 30px", display: "flex", gap: 16, alignItems: "flex-start" }}>
        <div style={{ position: "relative", width: 56, height: 56, flexShrink: 0 }}>
          {avatarSrc ? (
            <Img
              src={avatarSrc}
              style={{ width: 56, height: 56, borderRadius: 14, objectFit: "cover", maxWidth: "none" }}
            />
          ) : (
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 14,
                background: "rgba(107,110,115,0.4)",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                fontSize: 26,
                fontWeight: 700,
                color: textColor,
              }}
            >
              {senderName.slice(0, 1)}
            </div>
          )}
          <div
            style={{
              position: "absolute",
              right: -3,
              bottom: -3,
              width: 16,
              height: 16,
              borderRadius: "50%",
              border: `3px solid #15161A`,
              backgroundColor: statusOffline ? border : textColor,
            }}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: 22, color: mutedColor }}>
            {senderName} {statusOffline ? offlineLabel : ""}
          </div>
          {mode === "typing" ? (
            <div
              style={{
                padding: "20px 30px",
                borderRadius: "4px 18px 18px 18px",
                background: "rgba(107,110,115,0.28)",
                display: "flex",
                gap: 10,
                alignItems: "center",
              }}
            >
              {[0, 1, 2].map((i) => {
                const bounce = Math.sin((frame - i * 5) / 5) * 0.5 + 0.5;
                return (
                  <div
                    key={i}
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: "50%",
                      backgroundColor: mutedColor,
                      opacity: 0.35 + bounce * 0.65,
                      transform: `translateY(${-bounce * 6}px)`,
                    }}
                  />
                );
              })}
            </div>
          ) : (
            <div
              style={{
                padding: "18px 26px",
                borderRadius: "4px 18px 18px 18px",
                background: "rgba(107,110,115,0.28)",
                fontSize: 28,
                color: textColor,
                lineHeight: 1.5,
              }}
            >
              {message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
