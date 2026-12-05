import React from "react";
import { useCurrentFrame } from "remotion";
import {
  AnswerChars,
  Sticker,
  BlueprintStage,
  Candidates,
  ChapterHead,
  CropWindow,
  GreyChip,
  InkBlock,
  InkFrame,
  InkLine,
  type Layer,
  type BlueprintChapter,
  Pen,
  ParamGrid,
  Printed,
  QAFlow,
  QASlip,
  RevealX,
  Term,
  TokenTile,
  blurClose,
  blueprintStageDuration,
  BlueprintMosaic,
  mosaicCamera,
  mosaicTiles,
  outCubic,
  penPose,
  ramp,
  slotLeft,
  stickerPos,
  tokenW,
  FlyChar,
  PAPER_WINDOW_BAR,
  CAND_ROW_H,
} from ".";

// =====================================================================
// FX-BlueprintKit:图纸世界部件一览,三章三块区域,换章 = 镜头平移(带运动模糊)
//   0–170   [0,0] 01 怎么说话:章节标头 → 词元方块 → 钢笔画线 → 油墨块 → 候选条 → 胜出的字落进答案行;「词元」扫色块
//   170–330 [1,0] 02 盒子里面:推进以后的盒子(墨线框 + LLM 标签)里一整面参数 → 问答纸条 → 问答卡流进去 → 一片参数变蓝;「监督微调」扫色块
//   330–470 [1,1] 03 浮上来的证据:截图窗口浮在纸上(右上角贴纸;方形官方 App 图标用 AppIcon)→ 描框 → 虚墨线提出三个灰词条 → 模糊关窗
//   470–530 收尾:三章各冻在最后一帧拼成整张图,镜头拉远到 0.46 倍
// 素材只用 library:钢笔 library/props/fountain-pen.webp,窗口截图 / 头像 library/demo/cover-kit/grokbot-*
// =====================================================================

// ─── 01 怎么说话 ─────────────────────────────────────────────────────────────
const TOKENS = [
  { t: "帮我", id: "14820" },
  { t: "写", id: "1053" },
  { t: "新品", id: "88213" },
  { t: "文案", id: "40711" },
];
const Y = 452;
const MID = Y + 35;
const BLK = { x: 700, y: 357, w: 380, h: 260 };
const ANS = { x: 1236, chars: [..."这款耳机，轻得像"] };
const CAND_Y = 226;
const T1 = { head: 0, tokens: 26, term: 40, sweep: 48, pen: 50, draw: [60, 78] as [number, number], leave: 84, block: 58, out: 88, ans: 94, cand: 112, drop: 140 };
const rowEnd = TOKENS.reduce((x, tk) => x + tokenW(tk.t) + 14, 120) - 14;
const lineIn = { x0: rowEnd + 16, x1: BLK.x - 18 };

const Ch1: React.FC<{ layer: Layer }> = ({ layer }) => {
  const f = useCurrentFrame();
  if (layer === "float") return null;
  let x = 120;
  const pen = penPose(f, { enter: T1.pen, draw: T1.draw, leave: T1.leave, at: (t) => [lineIn.x0 + (lineIn.x1 - lineIn.x0) * t, MID] });
  const outP = ramp(f, T1.out, T1.out + 8, outCubic);
  const sl = slotLeft(ANS.x, 7);
  const chars = ANS.chars.map((_, i) => (i < 7 ? { at: T1.ans + i * 2, pop: true } : { at: T1.drop + 6, pop: false }));
  return (
    <>
      <ChapterHead num="01" title="怎么说话" at={T1.head} dimAt={T1.tokens} />
      <Printed at={T1.term} x={0} y={0} origin="200px 330px">
        <Term x={120} y={292} num="02" zh="词元" en="Token" size={68} state="new" sweepAt={T1.sweep} />
      </Printed>
      {TOKENS.map((tk, i) => {
        const el = (
          <Printed key={i} at={T1.tokens + i * 3} x={x} y={Y} origin="50% 50%">
            <TokenTile x={0} y={0} text={tk.t} i={i} id={tk.id} />
          </Printed>
        );
        x += tokenW(tk.t) + 14;
        return el;
      })}
      {pen ? <InkLine d={`M ${lineIn.x0} ${MID} L ${lineIn.x1} ${MID}`} progress={pen.progress} arrow={{ x: lineIn.x1, y: MID, angle: 0 }} /> : f > T1.leave ? <InkLine d={`M ${lineIn.x0} ${MID} L ${lineIn.x1} ${MID}`} arrow={{ x: lineIn.x1, y: MID, angle: 0 }} /> : null}
      <Printed at={T1.block} x={0} y={0} origin={`${BLK.x + BLK.w / 2}px ${BLK.y + BLK.h / 2}px`}>
        <InkBlock x={BLK.x} y={BLK.y} w={BLK.w} h={BLK.h} />
        <Term x={BLK.x} y={BLK.y + BLK.h + 30} num="01" zh="大模型" size={52} />
      </Printed>
      {outP > 0 ? <InkLine d={`M ${BLK.x + BLK.w + 18} ${MID} L ${ANS.x - 40} ${MID}`} progress={outP} arrow={{ x: ANS.x - 40, y: MID, angle: 0 }} /> : null}
      <AnswerChars x={ANS.x} mid={MID} chars={ANS.chars} ats={chars} slot={{ from: T1.ans + 14, to: 999 }} />
      <Candidates x={sl - 6} y={CAND_Y} items={[{ ch: "像", p: 0.62 }, { ch: "几", p: 0.21 }, { ch: "让", p: 0.09 }]} at={T1.cand} barLen={230} hideWinnerCharAt={T1.drop} fadeAt={T1.drop + 10} />
      <FlyChar ch="像" from={[sl + 17, CAND_Y + CAND_ROW_H / 2]} to={[sl + 17, MID]} at={T1.drop} />
      {pen ? <Pen x={pen.x} y={pen.y} width={380} lift={pen.lift} opacity={pen.opacity} /> : null}
    </>
  );
};

// ─── 02 盒子里面 ─────────────────────────────────────────────────────────────
const BOX = { x: 690, y: 214, w: 1140, h: 640 };
const PATCH = (r: number, c: number) => r >= 3 && r <= 7 && c >= 1 && c <= 6 && !(r === 3 && c === 1) && !(r === 7 && c === 6);
const T2 = { head: 172, dim: 206, frame: 186, grid: 190, roll: [196, 222] as [number, number], slip1: 230, slip2: 236, arrow: 242, flow: 246, term: 252, sweep: 262, patch: 266 };

const Ch2: React.FC<{ layer: Layer }> = ({ layer }) => {
  const f = useCurrentFrame();
  if (layer === "float") return null;
  const fr = ramp(f, T2.frame, T2.frame + 8, outCubic);
  return (
    <>
      <ChapterHead num="02" title="盒子里面" at={T2.head} dimAt={T2.dim} />
      {fr > 0 ? <InkFrame r={BOX} tab="LLM" opacity={fr} /> : null}
      <ParamGrid x={BOX.x + 34} y={BOX.y + 40} cols={8} rows={11} cw={134} printAt={T2.grid} rolls={[{ from: T2.roll[0], to: T2.roll[1] }]} patches={[{ at: T2.patch, hit: PATCH }]} />
      <Printed at={T2.term} x={0} y={0} origin={`${BOX.x + 300}px 120px`}>
        <Term x={BOX.x + 170} y={70} num="07" zh="监督微调" en="SFT" size={64} state="new" sweepAt={T2.sweep} />
      </Printed>
      <Printed at={T2.slip1} x={0} y={0} origin="300px 360px">
        <QASlip x={96} y={300} rotate={-2} q="鸡蛋怎么煮？" a="冷水下锅，水开再煮 8 分钟。" />
      </Printed>
      <Printed at={T2.slip2} x={0} y={0} origin="300px 580px">
        <QASlip x={118} y={520} rotate={1.5} q="这句英文什么意思？" a="先说意思，再拆语法。" />
      </Printed>
      <InkLine d={`M 614 470 C 640 470, 660 452, ${BOX.x - 16} 452`} progress={ramp(f, T2.arrow, T2.arrow + 8, outCubic)} arrow={{ x: BOX.x - 16, y: 452, angle: 0 }} />
      <QAFlow p={[[330, 760], [480, 760], [560, 620], [BOX.x + 120, 560]]} start={T2.flow} count={6} gap={5} dur={22} />
    </>
  );
};

// ─── 03 浮上来的证据 ─────────────────────────────────────────────────────────
const WIN = { x: 150, y: 290, w: 1040, ch: 620 };
const CROP = { x: 200, y: 360, w: 1460, h: 870 };
const K = WIN.w / CROP.w;
/** 截图里「各位，这事我拍板：按普神日报走」那句(原图像素) */
const HIT = { x: 610, y: 712, w: 270, h: 140 };
const CHIPS = [
  { text: "Tool", y: 300 },
  { text: "MCP", y: 450 },
  { text: "Skill", y: 600 },
];
const T3 = { head: 332, dim: 370, win: 356, box: 384, lift: 394, chips: 402, close: 446 };

const Ch3: React.FC<{ layer: Layer }> = ({ layer }) => {
  const f = useCurrentFrame();
  const hit: [number, number] = [WIN.x + (HIT.x + HIT.w - CROP.x) * K + 12, WIN.y + PAPER_WINDOW_BAR + (HIT.y + HIT.h / 2 - CROP.y) * K];
  if (layer === "float") {
    if (f < T3.win) return null;
    const p = ramp(f, T3.win, T3.win + 16, outCubic);
    const enter: React.CSSProperties = { opacity: Math.min(1, p * 1.4), transform: `translateY(${((1 - p) * -60).toFixed(1)}px) scale(${(0.97 + 0.03 * p).toFixed(4)})` };
    const icon = stickerPos(WIN.w, 92);
    return (
      <div style={{ position: "absolute", inset: 0, ...enter }}>
        <div style={{ position: "absolute", inset: 0, ...blurClose(f, T3.close, `${WIN.x + WIN.w / 2}px ${WIN.y + 60}px`) }}>
          <CropWindow x={WIN.x} y={WIN.y} w={WIN.w} ch={WIN.ch} title="道具库" src="library/props/_contact-sheet.jpg" img={{ w: 2400, h: 1530 }} crop={CROP} box={{ at: T3.box, r: HIT }} />
          <Sticker x={WIN.x + icon.x} y={WIN.y + icon.y} size={92} inset={0.14} src="library/demo/cover-kit/grokbot-avatar-dev.png" />
        </div>
      </div>
    );
  }
  const liftP = ramp(f, T3.lift, T3.lift + 10, outCubic);
  const liftOut = 1 - ramp(f, T3.close, T3.close + 8);
  return (
    <>
      <ChapterHead num="03" title="浮上来的证据" at={T3.head} dimAt={T3.dim} />
      {f >= T3.lift ? (
        <RevealX x={hit[0] + (1500 - hit[0] + 60) * liftP} opacity={0.6 * liftOut}>
          {CHIPS.map((c, i) => (
            <InkLine key={i} d={`M ${hit[0]} ${hit[1]} C ${hit[0] + 160} ${hit[1]}, 1360 ${c.y + 46}, 1476 ${c.y + 46}`} dash="2 10" width={2.5} />
          ))}
        </RevealX>
      ) : null}
      {CHIPS.map((c, i) => (
        <GreyChip key={c.text} x={1500} y={c.y} text={c.text} mono at={T3.chips + i * 6} />
      ))}
    </>
  );
};

const CHAPTERS: BlueprintChapter[] = [
  { id: "c1", from: 0, region: [0, 0], C: Ch1 },
  { id: "c2", from: 170, region: [1, 0], C: Ch2 },
  { id: "c3", from: 330, to: 470, region: [1, 1], C: Ch3 },
];

// ─── 收尾 470–530:三章最后一帧拼成整张图,镜头拉远 ──────────────────────────────────
const OUTRO_FROM = 470;
const Outro: React.FC<{ layer: Layer }> = ({ layer }) => {
  const f = useCurrentFrame();
  const cam = mosaicCamera(f, { from: OUTRO_FROM, dur: 32, fromRegion: [1, 1], center: [0.5, 0.5], zoom: 0.46 });
  return <BlueprintMosaic tiles={mosaicTiles(CHAPTERS, OUTRO_FROM)} layer={layer} cam={cam} />;
};
const OUTRO = { from: OUTRO_FROM, frames: 60, C: Outro };
export const BLUEPRINT_KIT_DEMO_DURATION = blueprintStageDuration(CHAPTERS, OUTRO);

export const BlueprintKitDemo: React.FC = () => <BlueprintStage chapters={CHAPTERS} outro={OUTRO} />;

