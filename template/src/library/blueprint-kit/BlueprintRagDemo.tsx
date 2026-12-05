import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BlueprintFrame, Cabinet, Chunk, DocThumb, DotCloud, InkTable, ManualPage, NINE, Pipeline, PickList, type Cell, type DocKind } from ".";

// =====================================================================
// 讲 RAG 检索增强生成的部件 demo,一张静帧一览:
//   上排:七种真实文件缩略页 DocThumb + 员工手册目录页 ManualPage
//   中排:九步流程条 Pipeline(离线五步 / 在线四步,当前步实心)
//   下排:知识库柜子 Cabinet、切块纸条 Chunk、向量点图 DotCloud、推荐清单 PickList、油墨表格 InkTable
// =====================================================================

const KINDS: [DocKind, string][] = [
  ["docx", "员工手册"],
  ["pdf", "报销制度"],
  ["pptx", "入职培训"],
  ["xlsx", "差旅标准"],
  ["scan", "扫描件"],
  ["png", "截图"],
  ["chat", "群聊记录"],
];

export const BlueprintRagDemo: React.FC = () => {
  const f = useCurrentFrame();
  const cells: Cell[] = NINE.map((c, i) => ({ ...c, state: i === 6 ? "now" : i < 6 ? "done" : "todo" }));
  return (
    <BlueprintFrame>
      <AbsoluteFill>
        {KINDS.map(([k, n], i) => (
          <div key={k} style={{ position: "absolute", left: 80 + i * 200, top: 60 }}>
            <DocThumb kind={k} name={n} w={160} />
          </div>
        ))}
        <div style={{ position: "absolute", left: 1500, top: 50 }}>
          <ManualPage w={340} title="示例公司员工手册" sub="2026 年 3 月修订" toc={["第一章 总则", "第三章 年假", "第四章 其他假期", "第六章 报销"]} lit={2} />
        </div>
        <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: "scale(.8)", transformOrigin: "0 0" }}>
          <Pipeline x={110} y={420} cells={cells} cw={168} ch={96} gap={30} size={32} labels={false} />
        </div>
        <Cabinet x={80} y={560} w={200} h={260} label="HR" sub="员工手册 · 请假" lit={f >= 0} />
        <Cabinet x={300} y={560} w={200} h={260} label="IT" sub="电脑 · 账号" />
        <Chunk x={560} y={570} w={420} lines={["4.3 直系亲属陪护假:", "每年累计不超过 5 天"]} no="C-3" lit />
        <Chunk x={560} y={720} w={420} lines={["晚上十点以后,"]} no="C-4" bad />
        <div style={{ position: "absolute", left: 1010, top: 560, width: 380, height: 300 }}>
          <DotCloud
            dots={[
              { x: 60, y: 60, label: "年假" },
              { x: 300, y: 80, label: "报销" },
              { x: 190, y: 190, near: true, label: "陪护假" },
              { x: 250, y: 230, near: true },
              { x: 80, y: 250, label: "婚假" },
            ]}
            q={{ x: 220, y: 200, label: "孩子病了" }}
            ring={70}
          />
        </div>
        <PickList x={1400} y={560} title="我的推荐" rows={[{ k: "国内云", v: "qwen3.7 embedding" }, { k: "私有部署", v: "Qwen3-Embedding" }, { k: "BGE", v: "排名已掉出前一百", skip: true }]} size={24} kw={140} />
        <InkTable x={80} y={900} cols={[0, 200, 620, 860, 1100]} head={["库", "装什么", "负责部门", "多久更新"]} rows={[["HR 库", "员工手册、请假制度", "人力资源部", "每季度"]]} rh={60} size={26} lit={0} />
      </AbsoluteFill>
    </BlueprintFrame>
  );
};
