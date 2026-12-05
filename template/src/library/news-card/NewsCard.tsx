import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// ============================================================
// 【母版】NewsCard —— 深色新闻卡片
// 媒体名+日期票签、标题滑入、重点短语红色荧光笔从左扫过、
// 摘录文字淡入、左侧红色竖条生长。卡片由代码绘制（不是截图），
// 用于"报道盖章"语法。出处：参考片 S5 新闻卡浮层。
// 多卡接力：正片里按 Sequence 排两张，前卡 slide-push 出场。
// ============================================================

export type NewsCardData = {
  source: string; // 媒体名，如「某某日报」
  date?: string; // "2026-05-11"
  title: string; // 标题（可中文转述）
  highlight?: string; // title 中要荧光笔扫亮的子串
  excerpt?: string; // 一句摘录，小字
};

export type NewsCardProps = {
  card: NewsCardData;
  startFrame?: number;
  accent?: string;
  width?: number; // 卡片宽
};

export const newsCardDuration = (tailFrames = 60) => 30 + tailFrames;

export const NewsCard: React.FC<NewsCardProps> = ({
  card,
  startFrame = 0,
  accent = "#E5392E",
  width: cardW = 1240,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);

  // 卡片入场：上滑 + 缩放
  const enter = spring({ frame: local, fps, config: { damping: 14, mass: 0.6 } });
  const cardY = interpolate(enter, [0, 1], [70, 0]);
  const cardScale = interpolate(enter, [0, 1], [0.95, 1]);
  const cardOp = interpolate(enter, [0, 0.4], [0, 1], { extrapolateRight: "clamp" });

  // 左侧红条生长
  const barH = interpolate(local, [4, 16], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // 标题滑入
  const titleOp = interpolate(local, [8, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const titleY = interpolate(local, [8, 18], [24, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // 荧光笔扫过（backgroundSize 0→100%）
  const marker = interpolate(local, [20, 34], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // 摘录淡入
  const exOp = interpolate(local, [26, 38], [0, 0.75], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const renderTitle = () => {
    const { title, highlight } = card;
    if (!highlight || !title.includes(highlight)) return title;
    const [pre, ...rest] = title.split(highlight);
    return (
      <>
        {pre}
        <span
          style={{
            backgroundImage: `linear-gradient(${accent}55, ${accent}55)`,
            backgroundRepeat: "no-repeat",
            backgroundSize: `${marker}% 78%`,
            backgroundPosition: "0 85%",
            borderRadius: 4,
          }}
        >
          {highlight}
        </span>
        {rest.join(highlight)}
      </>
    );
  };

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          width: cardW,
          background: "#15151A",
          border: "1px solid #26262E",
          borderRadius: 16,
          padding: "44px 52px 40px 56px",
          position: "relative",
          transform: `translateY(${cardY}px) scale(${cardScale})`,
          opacity: cardOp,
          boxShadow: "0 36px 90px rgba(0,0,0,0.6)",
          fontFamily:
            '-apple-system, "PingFang SC", "Hiragino Sans GB", sans-serif',
        }}
      >
        {/* 左侧红条 */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: "8%",
            width: 6,
            height: `${(barH * 0.84).toFixed(2)}%`,
            background: accent,
            borderRadius: 3,
          }}
        />
        {/* 媒体票签行 */}
        <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 22 }}>
          <span
            style={{
              fontSize: 24,
              fontWeight: 700,
              color: "#fff",
              border: `2px solid ${accent}`,
              borderRadius: 8,
              padding: "4px 16px",
              letterSpacing: 1,
            }}
          >
            {card.source}
          </span>
          {card.date && (
            <span
              style={{
                fontSize: 22,
                color: "#8A8A93",
                fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
              }}
            >
              {card.date}
            </span>
          )}
        </div>
        {/* 标题 */}
        <div
          style={{
            fontSize: 46,
            fontWeight: 800,
            lineHeight: 1.38,
            color: "#fff",
            opacity: titleOp,
            transform: `translateY(${titleY}px)`,
          }}
        >
          {renderTitle()}
        </div>
        {/* 摘录 */}
        {card.excerpt && (
          <div
            style={{
              marginTop: 24,
              fontSize: 26,
              lineHeight: 1.6,
              color: "#B9B9C2",
              opacity: exOp,
            }}
          >
            {card.excerpt}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
