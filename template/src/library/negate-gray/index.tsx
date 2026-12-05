import React, { useId } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";

// =====================================================================
// negate-gray · 否定置灰
// 🔴 划线否定已禁用:口播「不是 A 而是 B」「没有 A」时,
// 被否定的词 / 词组在 2–4 帧内透明度骤降 + 轻微缩小下沉,退到后景;不画删除线、不打叉、不涂掉。
// 两种模式:
//   fade = 保持原色,只降透明度(暗底 / 压暗的实拍上用;换深灰会和暗底混成一片,像字没加载完)
//   tint = 往指定灰色压 + 降透明度(浅纸底上用;黑字原色降透明度在浅底上显脏,压成中灰更像「打灰」)
// =====================================================================

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const outQuad = Easing.out(Easing.quad);

/** 置灰进度 0→1(outQuad,dur 帧走完) */
export const negateProgress = (f: number, at: number, dur = 3) => interpolate(f, [at, at + Math.max(1, dur)], [0, 1], { ...clamp, easing: outQuad });

/** 附带元素(发丝线、小标、局部压暗)跟着降一档:返回当前不透明度倍数,1 → to */
export const negateSupport = (f: number, at: number, to = 0.65, dur = 4) => 1 - (1 - to) * negateProgress(f, at, dur);

/** 置灰本身的帧数(2–4,默认 3);整段排期时用 */
export const negateGrayDuration = (o: { dur?: number } = {}) => Math.max(2, Math.min(4, o.dur ?? 3));

export type NegateMode = "fade" | "tint";

const hexRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/**
 * 否定置灰包装:children 可以是一个词,也可以是一组元素(标签 + 大字 + 英文小标)一起置灰。
 * 在 at 帧开始,dur 帧内:不透明度 1 → opacity,缩放 1 → scale,下沉 sink 像素;tint 模式同时把颜色压向 gray。
 */
export const NegateGray: React.FC<{
  /** 置灰起始帧(否定词最后一个字念完后 0–2 帧) */
  at: number;
  /** 2–4 帧,默认 3:要干脆,不能慢慢淡掉 */
  dur?: number;
  mode?: NegateMode;
  /** 落定不透明度(fade 默认 0.5,tint 默认 0.6);目标:置灰后和背景对比度 2.5–3:1 */
  opacity?: number;
  /** 落定缩放,默认 0.95 */
  scale?: number;
  /** 下沉像素,默认 7 */
  sink?: number;
  /** tint 模式的目标灰,默认 #8C8780 */
  gray?: string;
  /** tint 模式往灰色压的程度 0–1,默认 0.85 */
  tint?: number;
  /** transform-origin,默认 "50% 60%"(左对齐的字组用 "0% 60%") */
  origin?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ at, dur = 3, mode = "fade", opacity, scale = 0.95, sink = 7, gray = "#8C8780", tint = 0.85, origin = "50% 60%", style, children }) => {
  const f = useCurrentFrame();
  const id = `ng${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const k = negateProgress(f, at, dur);
  const target = opacity ?? (mode === "fade" ? 0.5 : 0.6);
  const t = mode === "tint" ? tint * k : 0;
  const [r, g, b] = hexRgb(gray);
  return (
    <div
      style={{
        position: "relative",
        ...style,
        opacity: 1 - (1 - target) * k,
        transform: k > 0 ? `translateY(${(sink * k).toFixed(2)}px) scale(${(1 - (1 - scale) * k).toFixed(4)})` : undefined,
        transformOrigin: origin,
        filter: t > 0.001 ? `url(#${id})` : style?.filter,
      }}
    >
      {mode === "tint" ? (
        <svg width={0} height={0} style={{ position: "absolute" }}>
          <filter id={id} colorInterpolationFilters="sRGB">
            <feColorMatrix type="saturate" values={(1 - t).toFixed(4)} />
            <feComponentTransfer>
              <feFuncR type="linear" slope={(1 - t).toFixed(4)} intercept={(t * r).toFixed(4)} />
              <feFuncG type="linear" slope={(1 - t).toFixed(4)} intercept={(t * g).toFixed(4)} />
              <feFuncB type="linear" slope={(1 - t).toFixed(4)} intercept={(t * b).toFixed(4)} />
            </feComponentTransfer>
          </filter>
        </svg>
      ) : null}
      {children}
    </div>
  );
};

/** 附带元素降一档(发丝线、英文小标):不透明度 1 → to(默认 0.65;小号字要保持可读,用 0.85) */
export const NegateDim: React.FC<{ at: number; to?: number; dur?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ at, to = 0.65, dur = 4, style, children }) => {
  const f = useCurrentFrame();
  return <div style={{ ...style, opacity: (style?.opacity == null ? 1 : Number(style.opacity)) * negateSupport(f, at, to, dur) }}>{children}</div>;
};
