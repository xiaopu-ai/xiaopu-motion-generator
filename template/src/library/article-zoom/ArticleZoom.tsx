import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// ============================================================
// 【母版】ArticleZoom —— 报道原文怼脸特写
// 高分辨率文章截图放大到指定段落区，慢速 pan + 四角暗角，
// 关键词区可加半透明红色块衬底；入场可配 2 帧白闪（硬切感）。
// 出处：参考片 S1（过曝白闪页）/S2（原文特写 pan）。
// ============================================================

export type ArticleZoomProps = {
  src: string;
  imgW: number;
  imgH: number;
  /** 要框进画面的段落区（原图像素坐标），缩放至占画布宽 ~82% */
  focus: { x: number; y: number; w: number; h: number };
  /** 关键词红色衬底区（原图像素坐标，可选） */
  highlight?: { x: number; y: number; w: number; h: number };
  startFrame?: number;
  accent?: string;
  panPx?: number; // pan 总位移（画布像素），默认 60
  whiteFlashIn?: boolean; // 入场白闪
  durationFrames?: number; // pan 的时间基准，默认 90
};

export const articleZoomDuration = (durationFrames = 90) => durationFrames;

export const ArticleZoom: React.FC<ArticleZoomProps> = ({
  src,
  imgW,
  imgH,
  focus,
  highlight,
  startFrame = 0,
  accent = "#E5392E",
  panPx = 60,
  whiteFlashIn = true,
  durationFrames = 90,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);

  const scale = (width * 0.82) / focus.w;
  // 聚焦区中心对画布中心，随时间横向缓移 panPx
  const pan = interpolate(local, [0, durationFrames], [-panPx / 2, panPx / 2], {
    extrapolateRight: "clamp",
  });
  const left = width / 2 - (focus.x + focus.w / 2) * scale - pan;
  const top = height / 2 - (focus.y + focus.h / 2) * scale;

  const flash = whiteFlashIn
    ? interpolate(local, [0, 3], [1, 0], { extrapolateRight: "clamp" })
    : 0;
  const hlOp = interpolate(local, [10, 22], [0, 0.32], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: "#101012", overflow: "hidden" }}>
      <Img
        src={staticFile(src)}
        style={{
          position: "absolute",
          left,
          top,
          width: imgW * scale,
          maxWidth: "none",
          height: "auto",
          filter: "brightness(0.98) contrast(1.02)",
        }}
      />
      {/* 关键词红色衬底（画布坐标随图同步） */}
      {highlight && (
        <div
          style={{
            position: "absolute",
            left: left + highlight.x * scale - 8,
            top: top + highlight.y * scale - 5,
            width: highlight.w * scale + 16,
            height: highlight.h * scale + 10,
            background: accent,
            opacity: hlOp,
            borderRadius: 6,
            mixBlendMode: "multiply",
          }}
        />
      )}
      {/* 四角暗角 */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 68% 62% at 50% 50%, transparent 48%, rgba(0,0,0,0.55) 100%)",
        }}
      />
      {/* 入场白闪 */}
      {whiteFlashIn && (
        <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      )}
    </AbsoluteFill>
  );
};
