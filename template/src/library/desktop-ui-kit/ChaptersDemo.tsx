import React from "react";
import { AbsoluteFill, Img, Sequence, staticFile } from "remotion";
import { BadgeDrop, CalendarCard, DesktopStage, NodeBoard, NotifTag, PopOut, TimelinePage } from ".";

// FX-DesktopUiChapters:章节 / 人物 / 结构组件
//   0–130    纸桌桌面:日历章节卡逐件搭建 → 人物出框 → 工牌落下 → 名牌
//   130–230  纯平借光底:节点图(人物卡 → 连线 → 产品方块逐个落位)
//   230–340  社交时间轴:惯性滚到某一年
// 素材:public/library/props(道具当人物和照片)、demo/cover-kit 的头像
export const CHAPTERS_DEMO_DURATION = 340;
const lib = (p: string) => staticFile(`library/${p}`);

export const ChaptersDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Sequence durationInFrames={130}>
      <DesktopStage surface="paper" menu={{ date: "Tue May 3" }}>
        <CalendarCard
          at={0}
          month="May"
          year="2005"
          event={{ from: 12, to: 16, title: "加入设计团队", en: "Joined the Design Team", lines: ["时间:入职第四年", "职责:负责核心产品线"] }}
          bodyAt={44}
        />
        <PopOut src={lib("props/tin-robot.webp")} x={1030} y={330} w={380} h={380} at={56} inner={[0, 0.3, 1, 0.7]} />
        <BadgeDrop at={84} x={1330} y={520} w={300}>
          <Img src={lib("props/golden-ticket.webp")} style={{ width: 300, maxWidth: "none" }} />
        </BadgeDrop>
        <NotifTag at={100} x={1180} y={140} avatar={lib("demo/cover-kit/grokbot-avatar-dev.png")} name="小蓝" en="Blue" title="产品设计负责人" />
      </DesktopStage>
    </Sequence>
    <Sequence from={130} durationInFrames={100}>
      <DesktopStage surface="flat-light" dock={false}>
        <NodeBoard
          at={4}
          root={{ label: "2024", img: lib("props/tin-robot.webp"), name: "小红" }}
          nodes={[
            { label: "笔记本", img: lib("props/laptop-open.webp") },
            { label: "手机", img: lib("props/smartphone.webp") },
            { label: "座机", img: lib("props/desk-phone.webp") },
            { label: "芯片", img: lib("props/cpu-chip.webp") },
            { label: "键盘", img: lib("props/keyboard.webp") },
            { label: "钱包", img: lib("props/wallet.webp") },
          ]}
        />
      </DesktopStage>
    </Sequence>
    <Sequence from={230} durationInFrames={110}>
      <TimelinePage
        name="小普"
        entries={[
          { year: "1971年", day: "28", month: "6月", photo: lib("props/airliner-side.webp"), caption: "第一次坐飞机", place: "东京" },
          { year: "1995年", day: "3", month: "9月", photo: lib("props/laptop-open.webp"), caption: "买了第一台电脑", place: "上海" },
          { year: "2002年", day: "14", month: "2月", photo: lib("props/desk-phone.webp"), caption: "开了第一家公司", place: "深圳" },
          { year: "2008年", day: "8", month: "8月", photo: lib("props/golden-ticket.webp"), caption: "拿到第一张入场券", place: "北京" },
        ]}
        stops={[
          { at: 0, index: 0 },
          { at: 30, index: 1 },
          { at: 64, index: 3 },
        ]}
      />
    </Sequence>
  </AbsoluteFill>
);
