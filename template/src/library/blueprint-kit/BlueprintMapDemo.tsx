import React from "react";
import { AbsoluteFill } from "remotion";
import { CoverPaper } from "../cover-kit";
import { BlueprintFrame, GridSheet, InkDefs, IssueStamp, MiniMap, type MapGroupSpec, type MapItem, Pen, SummaryMap, summaryMapDuration } from ".";

// =====================================================================
// FX-BlueprintMap:片尾速查图(= SF5 / 收尾 G2)——中心油墨块先印,五组词条一行行印出、虚墨线连过去;
// 按口播一组组亮起(其余压到 38%),念完全亮;最后一句说完期号章盖下(= 落幕重击那一帧)。
// FX-BlueprintMiniMap:封面上那张斜放的小速查图(MiniMap,左右两列对称夹住中心块)+ 钢笔压角。
// =====================================================================

const MAP_AT = 8;
export const DEMO_MAP_GROUPS: MapGroupSpec[] = [
  {
    id: "give",
    title: "你递给它的",
    x: 110,
    y: 318,
    link: [560, 420],
    litAt: 96,
    items: [
      { num: "03", zh: "提示词", en: "Prompt", glyph: "slip" },
      { num: "02", zh: "词元", en: "Token", glyph: "tiles" },
    ],
  },
  {
    id: "think",
    title: "它怎么想、为什么会错",
    x: 110,
    y: 610,
    link: [560, 700],
    litAt: 116,
    items: [
      { num: "04", zh: "思维链", en: "CoT", glyph: "draft" },
      { num: "05", zh: "幻觉", glyph: "bars" },
    ],
  },
  {
    id: "train",
    title: "这个盒子怎么练出来",
    x: 430,
    y: 70,
    row: true,
    link: [960, 230],
    litAt: 136,
    items: [
      { num: "06", zh: "参数", glyph: "grid" },
      { num: "07", zh: "监督微调", en: "SFT", glyph: "gridBlue" },
      { num: "10", zh: "满血 / 蒸馏", glyph: "blocks" },
    ],
  },
  {
    id: "make",
    title: "它能交出来的",
    x: 1380,
    y: 318,
    link: [1360, 420],
    litAt: 156,
    items: [
      { num: "11", zh: "多模态", glyph: "channels" },
      { num: "12", zh: "许愿式编程", glyph: "app" },
    ],
  },
  {
    id: "own",
    title: "它归谁、放在哪里",
    x: 1380,
    y: 610,
    link: [1360, 700],
    litAt: 176,
    items: [
      { num: "08", zh: "闭源 / 开源", glyph: "file" },
      { num: "09", zh: "本地部署", glyph: "laptop" },
    ],
  },
];
const LIT_ALL = 200;
const STAMP_LAND = 222;
export const BLUEPRINT_MAP_DEMO_DURATION = Math.max(MAP_AT + summaryMapDuration(DEMO_MAP_GROUPS), STAMP_LAND) + 40;

export const BlueprintMapDemo: React.FC = () => (
  <BlueprintFrame>
    <SummaryMap groups={DEMO_MAP_GROUPS} center={{ x: 960, y: 533, num: "01", zh: "大模型" }} at={MAP_AT} litAll={LIT_ALL} />
    <IssueStamp land={STAMP_LAND} series="AI 扫盲" num="01" />
  </BlueprintFrame>
);

// ─── 封面小图(4:3 横版 1440×1080 的右半)────────────────────────────────────────
const TERMS: MapItem[] = [
  { num: "01", zh: "大模型" },
  { num: "02", zh: "词元", en: "Token" },
  { num: "03", zh: "提示词", en: "Prompt" },
  { num: "04", zh: "思维链", en: "CoT" },
  { num: "05", zh: "幻觉" },
  { num: "06", zh: "参数" },
  { num: "07", zh: "监督微调", en: "SFT" },
  { num: "08", zh: "闭源 / 开源" },
  { num: "09", zh: "本地部署" },
  { num: "10", zh: "满血 / 蒸馏" },
  { num: "11", zh: "多模态" },
  { num: "12", zh: "许愿式编程" },
];
export const BlueprintMiniMapDemo: React.FC = () => (
  <AbsoluteFill>
    <CoverPaper ratio="4:3" tone="warm" />
    <InkDefs />
    <GridSheet w={760} h={700} style={{ left: 340, top: 190, transform: "rotate(-2.5deg)" }}>
      <MiniMap terms={TERMS} w={760} h={700} s={0.9} />
    </GridSheet>
 {/* 钢笔压角(= 4:3 封面):笔尖对准纸右下角,斜放 150° */}
    <Pen x={924} y={858} width={330} flip={false} rotate={150} lift={0.4} />
  </AbsoluteFill>
);
