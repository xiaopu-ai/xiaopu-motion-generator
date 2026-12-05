import React from "react";
import { AbsoluteFill } from "remotion";
import { DesktopStage } from "../desktop-ui-kit";
import { RankList, type RankKey, type RankRow } from ".";

// FX-RankList:纸桌上一部手机,榜单第 6 名「番茄专注」被拿起来往上超车 → 停在第 2 → 和第 1 换位,落定染蓝。
// 全部代码绘制(图标是低饱和渐变方块 + 白色几何形,名字是虚构的通用 App 名),没有「获取」按钮、没有地区标签。
export const DEMO_ROWS: RankRow[] = [
  { key: "photo", name: "照片修复大师", sub: "摄影与录像", clear: true, tile: ["#AEB6C1", "#6C7683"], glyph: "bar" },
  { key: "ledger", name: "随手记账", sub: "财务" },
  { key: "steps", name: "每日步数", sub: "健康健美" },
  { key: "trip", name: "旅行清单", sub: "旅游" },
  { key: "weather", name: "天气日历", sub: "天气" },
  { key: "focus", name: "番茄专注", sub: "效率", tile: ["#7CCBB9", "#2F9384"], glyph: "ring" },
  { key: "notes", name: "错题本", sub: "教育" },
  { key: "sleep", name: "早睡打卡", sub: "生活" },
];
export const DEMO_KEYS: RankKey[] = [
  { at: 20, pos: 6 },
  { at: 50, pos: 2 },
  { at: 66, pos: 2 },
  { at: 80, pos: 1 },
];
export const RANK_LIST_DEMO_DURATION = 130;

export const RankListDemo: React.FC = () => (
  <AbsoluteFill>
    <DesktopStage surface="paper" menu={false} dock={false}>
      <RankList x={750} y={110} width={430} rows={DEMO_ROWS} mover={{ key: "focus", keys: DEMO_KEYS }} title="排行榜" />
    </DesktopStage>
  </AbsoluteFill>
);
