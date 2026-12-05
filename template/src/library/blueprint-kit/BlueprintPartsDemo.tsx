import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CoverCorners, CoverLine, CoverPaper } from "../cover-kit";
import {
  ApiPipe,
  BlueprintFrame,
  CompareTable,
  FocusWindow,
  GridSheet,
  InkBlock,
  InkDefs,
  IssueStamp,
  LoopArrow,
  MonoSlip,
  PartLabel,
  PlugHub,
  ProgramBox,
  ServerBox,
  SkillFolder,
  SkillPage,
  StairTimeline,
  TerminalFrame,
  ToolTag,
  YearHead,
  YearTimeline,
  compareTableDuration,
  compareTableTimes,
  ramp,
  type TableRow,
} from ".";

// =====================================================================
// 讲 API / Tool / MCP / Skill / CLI 的部件 demo:
// FX-BlueprintParts:部件一览(年份章砸下、API 管子画出、一团线理顺成插口、循环箭头画一圈)
// FX-BlueprintTable:年份时间轴 + 对比表一行行印出、行间短箭头、最后一行回指
// FX-BlueprintStairCover: 竖版封面(五个词按年份走台阶)
// =====================================================================

export const BLUEPRINT_PARTS_DEMO_DURATION = 190;

export const BlueprintPartsDemo: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <BlueprintFrame>
      <YearHead year="2024" zh="协议" en="MCP" at={10} x={60} y={40} />
      <PartLabel x={520} y={410} num="14" zh="工具调用" year="2023" align="right" />
      <InkBlock x={640} y={60} w={300} h={170} label="LLM" />
      <ApiPipe cx={790} y0={230} y1={390} w={64} progress={ramp(f, 24, 44)} />
      <ProgramBox r={{ x: 620, y: 390, w: 340, h: 160 }} label="程序" sub="Agent" />
      <LoopArrow cx={790} cy={470} rx={250} ry={118} progress={ramp(f, 130, 170)} width={6} />
      <MonoSlip
        x={1080}
        y={60}
        rotate={-2}
        size={24}
        title="工具清单"
        num="01"
        lines={[
          { t: "name: get_weather" },
          { t: "什么时候用: 问天气", c: "key" },
          { t: "参数: city", c: "accent" },
        ]}
      />
      <ToolTag x={1090} y={300} text="查天气" glyph="ƒ" />
      <ToolTag x={1090} y={400} text="读文件" glyph="ƒ" lit />
      <PlugHub cx={1660} y0={120} n={5} gap={64} spread={190} t={ramp(f, 60, 110)} />
      <ServerBox x={1490} y={470} text="外部服务" w={300} />
      <SkillFolder x={60} y={650} w={380} name="周报" desc="按团队格式写周报" tokens="≈100" />
      <SkillPage
        x={480}
        y={610}
        w={440}
        rotate={2}
        lines={[
          { t: "name: weekly-report" },
          { t: "description: 写周报", c: "key" },
          { t: "1. 先列本周完成", c: "dim" },
          { t: "2. 再写下周计划", c: "dim" },
        ]}
      />
      <TerminalFrame
        x={970}
        y={620}
        w={480}
        h={300}
        size={24}
        lines={[
          { k: "you", t: "看看我明天的日程" },
          { k: "tool", t: "lark-cli", arg: "calendar +agenda" },
          { k: "out", t: "明天 3 个日程" },
        ]}
      />
      <FocusWindow
        x={1490}
        y={640}
        w={380}
        title="截图对焦"
        src="library/props/_contact-sheet.jpg"
        img={{ w: 2400, h: 1530 }}
        crop={{ x: 400, y: 200, w: 1960, h: 1320 }}
        focus={[{ x: 600, y: 700, w: 1600, h: 170 }]}
        box={{ x: 600, y: 700, w: 1600, h: 170 }}
      />
    </BlueprintFrame>
  );
};

// ─── 对比表 ────────────────────────────────────────────────────────────────
const ROWS: TableRow[] = [
  { num: "13", en: "API", year: "2020", solved: "程序能调用服务、调用模型", short: "模型只会说话" },
  { num: "14", zh: "工具调用", year: "2023", solved: "模型能点单，程序替它动手", short: "清单和钥匙，每个程序配一遍" },
  { num: "15", en: "MCP", year: "2024", solved: "接一个地址，拿到一整套工具", short: "只给工具，不给做法" },
  { num: "16", en: "Skill", year: "2025", solved: "做法写成说明书，用到才翻开", short: "说明书自己不动手" },
  { num: "17", en: "CLI", year: "2026", solved: "软件递来命令，Agent 拿来就用", short: "用不了命令行的地方，还走 MCP" },
];
const TT = compareTableTimes(10, ROWS.length);
export const BLUEPRINT_TABLE_DEMO_DURATION = 10 + compareTableDuration(ROWS.length);

export const BlueprintTableDemo: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <BlueprintFrame>
      <YearTimeline x0={150} x1={1770} y={150} items={ROWS.map((r) => ({ year: r.year, word: r.en ?? "Tool" }))} />
      <div style={{ position: "absolute", left: 150, top: 340 }}>
        <CompareTable f={f} rows={ROWS} tt={TT} back={{ from: 4, to: 2 }} />
      </div>
    </BlueprintFrame>
  );
};

// ─── 封面:五个词按年份走台阶(= 竖版封面)────────────────────────
const ACCENT = "#B8322A";
const STEPS = [
  { year: "2020", en: "API" },
  { year: "2023", en: "Tool" },
  { year: "2024", en: "MCP" },
  { year: "2025", en: "Skill" },
  { year: "2026", en: "CLI" },
];
export const BlueprintStairCoverDemo: React.FC = () => (
  <AbsoluteFill>
    <CoverPaper ratio="3:4" tone="warm" />
    <InkDefs />
    <div style={{ position: "absolute", left: 64, top: 128 }}>
      <CoverLine size={176}>AI 黑话</CoverLine>
    </div>
    <GridSheet w={960} h={860} style={{ left: 60, top: 404, transform: "rotate(-2deg)" }}>
      {/* 蓝图主题的强调色是蓝:封面系列要红,年份颜色单独传 */}
      <StairTimeline items={STEPS} end={930} yearColor={ACCENT} />
    </GridSheet>
    <IssueStamp land={-999} series="AI 扫盲" num="02" cx={850} cy={590} size={170} rot={-8} />
    <CoverCorners ratio="3:4" tag="AI 扫盲 · 02" accent={ACCENT} date="2026 · 10" en="AI jargon, part 2: five parts that give AI its hands." enWidth={760} />
  </AbsoluteFill>
);
