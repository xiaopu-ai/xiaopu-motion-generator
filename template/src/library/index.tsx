import React from "react";
import { Composition, Folder, Still } from "remotion";
import { PaperDeskKitDemo, PAPER_DESK_KIT_DEMO_DURATION } from "./paper-desk-kit/PaperDeskKitDemo";
import { PaperDeskTrackDemo, PAPER_DESK_TRACK_DEMO_DURATION } from "./paper-desk-kit/PaperDeskTrackDemo";
import { DesktopUiKitDemo, DESKTOP_UI_KIT_DEMO_DURATION } from "./desktop-ui-kit/DesktopUiKitDemo";
import { ChaptersDemo, CHAPTERS_DEMO_DURATION } from "./desktop-ui-kit/ChaptersDemo";
import { PaperDeskKitAB } from "./paper-desk-kit/PaperDeskKitAB";
import { SoundKitDemo, SOUND_KIT_DEMO_DURATION } from "./sound-kit/SoundKitDemo";
import { RedactDemo, REDACT_DEMO_DURATION } from "./redact/RedactDemo";
import { NegateGrayDemo, NEGATE_GRAY_DEMO_DURATION } from "./negate-gray/NegateGrayDemo";
import { HalftoneWordDemo, HALFTONE_WORD_DEMO_DURATION } from "./halftone-word/HalftoneWordDemo";
import { CoverKitDemo34, CoverKitDemo43 } from "./cover-kit/CoverKitDemo";
import { CoverKitDemo235x1, CoverKitDemo5x2 } from "./cover-kit/CoverKitBannerDemo";
import { ChatWindowDemo, CHAT_WINDOW_DEMO_DURATION } from "./chat-window/ChatWindowDemo";
import { RankListDemo, RANK_LIST_DEMO_DURATION } from "./rank-list/RankListDemo";
import { DesktopUiAppsDemo, DESKTOP_UI_APPS_DEMO_DURATION } from "./desktop-ui-kit/AppsDemo";
import { AppWallDemo, APP_WALL_DEMO_DURATION } from "./app-wall/AppWallDemo";
import { PropActionsDemo, PROP_ACTIONS_DEMO_DURATION } from "./prop-actions/PropActionsDemo";
import { PaperDeskNightDemo, PAPER_DESK_NIGHT_DEMO_DURATION } from "./paper-desk-kit/PaperDeskNightDemo";
import { InkGridChapterDemo, INK_GRID_CHAPTER_DEMO_DURATION } from "./chapter-card/InkGridChapter";
import { SweepRailDemo, SWEEP_RAIL_DEMO_DURATION } from "./block-sweep/SweepRail";
import { BlueprintKitDemo, BLUEPRINT_KIT_DEMO_DURATION } from "./blueprint-kit/BlueprintKitDemo";
import { BlueprintMapDemo, BLUEPRINT_MAP_DEMO_DURATION, BlueprintMiniMapDemo } from "./blueprint-kit/BlueprintMapDemo";
import { BlueprintRagDemo } from "./blueprint-kit/BlueprintRagDemo";
import { LensPaperDemo, LENS_PAPER_DEMO_DURATION } from "./lens-paper-kit/LensPaperDemo";
import { EditorialTypekitDemo, EDITORIAL_TYPEKIT_DEMO_DURATION } from "./editorial-typekit/EditorialTypekitDemo";
import { LayerStackDemo, LAYER_STACK_DEMO_DURATION } from "./layer-stack/LayerStackDemo";
import { BlueprintWorld3DDemo, BLUEPRINT_WORLD3D_DEMO_DURATION } from "./blueprint-kit/BlueprintWorld3DDemo";
import { BlueprintPartsDemo, BLUEPRINT_PARTS_DEMO_DURATION, BlueprintTableDemo, BLUEPRINT_TABLE_DEMO_DURATION, BlueprintStairCoverDemo } from "./blueprint-kit/BlueprintPartsDemo";
import {
  AnchorShot,
  anchorFlashDuration,
  NewsAnchorFlash,
} from "./news-anchor-flash/NewsAnchorFlash";
import {
  KineticTextStack,
  kineticStackDuration,
  StackLine,
} from "./kinetic-text-stack/KineticTextStack";
import {
  ChapterTitle3D,
  chapterTitle3DDuration,
} from "./chapter-title-3d/ChapterTitle3D";
import {
  FlowShot,
  ScreenshotFlow,
  screenshotFlowDuration,
} from "./screenshot-flow/ScreenshotFlow";
import { NewsCard, newsCardDuration } from "./news-card/NewsCard";
import {
  PortraitReveal,
  portraitRevealDuration,
} from "./portrait-reveal/PortraitReveal";
import { ArticleZoom, articleZoomDuration } from "./article-zoom/ArticleZoom";
import { LoopRingOutro, loopRingOutroDuration } from "./loop-ring-outro/LoopRingOutro";
import {
  FlythroughShot,
  UiFlythrough3D,
  uiFlythrough3DDuration,
} from "./ui-flythrough-3d/UiFlythrough3D";
import { LollipopDemoUI } from "./ui-flythrough-3d/LollipopDemoUI";
import {
  ChartDrawGlow,
  chartDrawGlowDuration,
} from "./chart-draw-glow/ChartDrawGlow";
import {
  Donut3DAssemble,
  donut3DAssembleDuration,
  DonutSegment,
} from "./donut-3d-assemble/Donut3DAssemble";
import {
  LogoAssembleOutro,
  logoAssembleOutroDuration,
} from "./logo-assemble-outro/LogoAssembleOutro";
import {
  SplitChars,
  GlitchText,
  ShinyText,
  DecryptedText,
  CountUp,
} from "./text-fx/TextFX";
import { Typewriter, typewriterDuration } from "./typewriter/Typewriter";
import {
  TerminalWindow,
  terminalWindowEnterDuration,
} from "./terminal-window/TerminalWindow";
import {
  FaultyTerminalBg,
  LetterGlitchBg,
} from "./glitch-backdrops/GlitchBackdrops";
import {
  WoodPlankImpact,
  KraftPaperBackground,
  DarkAmberBackground,
  woodPlankImpactDuration,
} from "./wood-plank-impact/WoodPlankImpact";
import { CornerLabel } from "./corner-label/CornerLabel";
import { ChapterCard, chapterCardDuration } from "./chapter-card/ChapterCard";
import { AbsoluteFill } from "remotion";
import { RippleGridBg } from "./ripple-grid-bg/RippleGridBg";
import { PipelineFlow, pipelineFlowDuration } from "./pipeline-flow/PipelineFlow";
import { ChatCard } from "./chat-card/ChatCard";
import { FineLightDemo, FINE_LIGHT_DEMO_DURATION } from "./fine-light/FineLight";
import { VirtualCameraDemo, VIRTUAL_CAMERA_DEMO_DURATION } from "./virtual-camera/VirtualCamera";
import { ChapterTagDemo, CHAPTER_TAG_DEMO_DURATION } from "./chapter-tag/ChapterTag";
import { FaceStickerDemo, FACE_STICKER_DEMO_DURATION } from "./face-sticker/FaceSticker";
import { FloatingCaptionDemo, FLOATING_CAPTION_DEMO_DURATION } from "./floating-caption/FloatingCaption";
import { SegTimerDemo, SEG_TIMER_DEMO_DURATION } from "./seg-timer/SegTimer";
import { ScreenStageDemo, SCREEN_STAGE_DEMO_DURATION } from "./screen-stage/ScreenStage";
import { PipDemoDemo, PIP_DEMO_DEMO_DURATION } from "./pip-demo/PipDemo";
import { MagnifierLensDemo, MAGNIFIER_LENS_DEMO_DURATION } from "./magnifier-lens/MagnifierLens";
import { BlockSweepDemo, BLOCK_SWEEP_DEMO_DURATION } from "./block-sweep/BlockSweep";
import { InkPrintTitleDemo, INK_PRINT_TITLE_DEMO_DURATION } from "./ink-print-title/InkPrintTitle";
import { ConcreteGalleryDemo, CONCRETE_GALLERY_DEMO_DURATION } from "./concrete-gallery/ConcreteGallery";
import { PowerOnMarkDemo, POWER_ON_MARK_DEMO_DURATION, PowerOnMarkImageDemo, POWER_ON_MARK_IMAGE_DEMO_DURATION } from "./power-on-mark/PowerOnMark";

// ============================================================
// 效果库 demo 注册入口(src/Root.tsx 引用,Studio 里在 Library 文件夹)
// 每个组件配一个最小 demo(FX- 前缀)。素材都在 public/library/:demo/、props/、sfx/、fonts/、textures/。
// ============================================================

const CS = "library/props/_contact-sheet.jpg"; // 道具库联系表,2400×1530
const DEMO_SHOTS: AnchorShot[] = [
  { id: "demo_ticket", src: CS, imgW: 2400, imgH: 1530, box: { x: 1220, y: 1310, w: 300, h: 170 }, source: "道具库 · 电影票" },
  { id: "demo_lens", src: CS, imgW: 2400, imgH: 1530, box: { x: 640, y: 790, w: 180, h: 400 }, source: "道具库 · 放大镜" },
  { id: "demo_robot", src: CS, imgW: 2400, imgH: 1530, box: { x: 1580, y: 1250, w: 120, h: 230 }, source: "道具库 · 铁皮机器人" },
  { id: "demo_gold", src: CS, imgW: 2400, imgH: 1530, box: { x: 620, y: 720, w: 250, h: 120 }, source: "道具库 · 金色门票" },
];

const DEMO_LINES: StackLine[] = [
  { text: "一波人说他心眼小", emphasis: "心眼小", ghost: "petty grudge" },
  { text: "自家产品没干过对手", emphasis: "没干过", ghost: "losing the race" },
  { text: "另一波说他没事找事", emphasis: "没事找事", ghost: "drama king" },
];

const DEMO_CHAPTERS = ["第一层", "第二层", "第三层", "第四层"];
const DEMO_GHOSTS = [
  "the first layer",
  "the second layer",
  "the third layer",
  "the final loop",
];

const DEMO_FLOW: FlowShot[] = [
  { src: CS, imgW: 2400, imgH: 1530, highlight: { x: 1220, y: 1310, w: 300, h: 170 }, label: "道具库 · 联系表" },
  { src: "library/props/exam-sheet.webp", imgW: 1068, imgH: 1205, label: "道具 · 试卷" },
];

const DEMO_CARD = {
  source: "示例新闻",
  date: "2026-05-11",
  title: "某公司成立部署团队，专门派工程师驻场",
  highlight: "驻场",
  excerpt: "这是一段示例摘要：一句话交代事件的规模、时间和关键人物，用来演示卡片的排版和高亮。",
};

// 巡游路线：KPI 特写起手 → 业绩大数字 → logo/侧边栏 → 订单表低掠 → 摆正大定格
const DEMO_FLY: FlythroughShot[] = [
  {
    pose: { u: 0.5, v: 0.08, zoom: 2.8, rotX: 14, rotY: -22, rotZ: -6 },
    travelFrames: 0,
    holdFrames: 26,
  },
  {
    pose: { u: 0.2, v: 0.42, zoom: 2.3, rotX: 6, rotY: 16, rotZ: 3 },
    travelFrames: 38,
    holdFrames: 16,
  },
  {
    pose: { u: 0.05, v: 0.1, zoom: 2.5, rotX: 10, rotY: -26, rotZ: -8 },
    travelFrames: 34,
    holdFrames: 14,
  },
  {
    pose: { u: 0.74, v: 0.84, zoom: 1.9, rotX: 16, rotY: -10, rotZ: 2 },
    travelFrames: 36,
    holdFrames: 12,
  },
  {
    pose: { u: 0.5, v: 0.5, zoom: 0.95, rotX: 0, rotY: 0, rotZ: 0 },
    travelFrames: 46,
    holdFrames: 56,
  },
];

// 注意：ui 是 React 节点，不能走 defaultProps（CLI 渲染会 JSON 序列化），必须包一层组件
const UiFlythroughDemo: React.FC = () => (
  <UiFlythrough3D ui={<LollipopDemoUI />} shots={DEMO_FLY} />
);

const DEMO_CHART = {
  values: [12, 14, 13.2, 18, 16.5, 22, 21, 27, 25.5, 33, 31, 38, 45, 48.3],
  title: "Performance over time",
  tabs: ["Revenue", "Orders", "AOV"],
  value: 48290,
  prefix: "$",
  decimals: 2,
  pill: "+$1,840.20 (+3.96%)",
  pillUp: true,
  caption: "Last 30D",
  xLabels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
  yLabels: ["$60k", "$45k", "$30k", "$15k", "0"],
  accent: "#FF4F9A",
};

const DEMO_DONUT: DonutSegment[] = [
  { label: "Strawberry Swirl", value: 18420, display: "$18,420", pct: "38.1%", color: "#FFE9F3" },
  { label: "Cola Pop", value: 12080, display: "$12,080", pct: "25.0%", color: "#FF8FBE" },
  { label: "Mango Burst", value: 9640, display: "$9,640", pct: "20.0%", color: "#FF4F9A" },
  { label: "Blue Razz", value: 8150, display: "$8,150", pct: "16.9%", color: "#B12E68" },
];

// Lollipop 标志拆成 5 片：棒签 → 糖球 → 大小糖纹 → 高光点（240×280 盒内归位姿态）
const LOLLI_PIECES: React.ReactNode[] = [
  <div
    key="stick"
    style={{ position: "absolute", left: 112, top: 162, width: 16, height: 108, borderRadius: 8, background: "#E8E8EE" }}
  />,
  <div
    key="candy"
    style={{ position: "absolute", left: 35, top: 0, width: 170, height: 170, borderRadius: "50%", background: "#FF4F9A" }}
  />,
  <svg key="swirl1" width={240} height={280} style={{ position: "absolute", inset: 0 }}>
    <path d="M120,85 a35,35 0 0 1 35,-35" stroke="#FFD2E5" strokeWidth={16} fill="none" strokeLinecap="round" />
  </svg>,
  <svg key="swirl2" width={240} height={280} style={{ position: "absolute", inset: 0 }}>
    <path d="M120,85 a20,20 0 0 0 -20,20" stroke="#FFD2E5" strokeWidth={14} fill="none" strokeLinecap="round" />
  </svg>,
  <div
    key="spark"
    style={{ position: "absolute", left: 178, top: 18, width: 22, height: 22, borderRadius: "50%", background: "#FFE9F3" }}
  />,
];

const LogoOutroDemo: React.FC = () => (
  <LogoAssembleOutro
    pieces={LOLLI_PIECES}
    wordmark="Lollipop"
    bg={<LollipopDemoUI />}
  />
);

// ── text-fx demo：纵向五行依次展示五个字效（每行错开 28 帧开始） ──
const TEXT_FX_ROW_STAGGER = 28;
const TEXT_FX_TAIL = 40;
const TextFXDemo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#07090F", justifyContent: "center", alignItems: "center", gap: 36 }}>
    <SplitChars text="SplitChars 逐字砸入" startAt={0} fontSize={64} growTo={1.1} />
    <GlitchText text="GlitchText" startAt={TEXT_FX_ROW_STAGGER} fontSize={64} glitchFor={28} />
    <ShinyText text="$ shiny_text() 高光扫过" startAt={TEXT_FX_ROW_STAGGER * 2} sweepFrames={40} fontSize={56} />
    <DecryptedText text="DECRYPTED_OK_42" startAt={TEXT_FX_ROW_STAGGER * 3} fontSize={56} lockEvery={3} />
    <CountUp to={48290} startAt={TEXT_FX_ROW_STAGGER * 4} fontSize={80} suffix=" 次" durationFrames={45} />
  </AbsoluteFill>
);
const TEXT_FX_DURATION = TEXT_FX_ROW_STAGGER * 4 + 45 + 10 + TEXT_FX_TAIL;

// ── typewriter demo：暗底中央铺一段命令行 ──
const TYPE_DEMO_TEXT = "$ claude --help\n$ npx remotion render Main out/film.mp4";
const TypewriterDemo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#07090F", justifyContent: "center", alignItems: "center" }}>
    <div style={{ maxWidth: 1400 }}>
      <Typewriter text={TYPE_DEMO_TEXT} fontSize={56} speed={2.5} />
    </div>
  </AbsoluteFill>
);

// ── terminal-window demo：终端框 + 内嵌 typewriter ──
const TERM_DEMO_TEXT = "$ npm run build\n$ remotion render --concurrency=4";
const TerminalWindowDemo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#07090F", justifyContent: "center", alignItems: "center" }}>
    <TerminalWindow title="zsh — claude" width={1400} enterAt={0}>
      <Typewriter text={TERM_DEMO_TEXT} fontSize={46} speed={2.5} />
    </TerminalWindow>
  </AbsoluteFill>
);

// ── glitch-backdrops demo：两个独立 demo，前景叠一句标签字便于辨认 ──
const FaultyTerminalDemo: React.FC = () => (
  <AbsoluteFill>
    <FaultyTerminalBg />
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SplitChars text="FaultyTerminalBg" fontSize={88} color="#F2F4F8" />
    </AbsoluteFill>
  </AbsoluteFill>
);
const LetterGlitchDemo: React.FC = () => (
  <AbsoluteFill>
    <LetterGlitchBg />
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SplitChars text="LetterGlitchBg" fontSize={88} color="#F2F4F8" />
    </AbsoluteFill>
  </AbsoluteFill>
);

// ── wood-plank-impact demo:三块木牌"3.7 万 亿" + 旁注 + 承接 ──
const WoodPlankImpactDemo: React.FC = () => (
  <AbsoluteFill>
    <KraftPaperBackground />
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <WoodPlankImpact
        planks={[{ text: "3.7" }, { text: "万" }, { text: "亿" }]}
        englishQuote='" 3.7 trillion "'
        caption="是苹果最高的市值"
        stagger={6}
      />
    </AbsoluteFill>
    <CornerLabel zh="钩子" en="Hook" corner="tl" />
  </AbsoluteFill>
);

// ── wood-plank-impact dark-amber 变体 demo(v3 暗黑暖橙调) ──
const WoodPlankImpactDarkAmberDemo: React.FC = () => (
  <AbsoluteFill>
    <DarkAmberBackground />
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <WoodPlankImpact
        theme="dark-amber"
        planks={[{ text: "$699" }]}
        englishQuote='" Six Hundred Ninety-Nine Dollars "'
        caption="二零二四 · 最贵的别针"
        plankFontSize={240}
        englishFontSize={56}
        captionFontSize={48}
        stagger={6}
      />
    </AbsoluteFill>
    <CornerLabel zh="数字砸字" en="Digit Impact" corner="tl" theme="dark-amber" />
  </AbsoluteFill>
);

// ── corner-label demo:四个角各放一张展示位置 ──
const CornerLabelDemo: React.FC = () => (
  <AbsoluteFill>
    <KraftPaperBackground />
    <CornerLabel zh="钩子" en="Hook" corner="tl" />
    <CornerLabel zh="MVP 阶段" en="MVP Stage" corner="tr" rotate={2} />
    <CornerLabel zh="发布 & 规模化" en="Launch & Scale" corner="bl" rotate={-1.5} />
    <CornerLabel zh="收尾" en="Wrap-up" corner="br" rotate={1.5} />
  </AbsoluteFill>
);

// ── corner-label dark-amber 变体 demo(v3 暗黑暖橙调) ──
const CornerLabelDarkAmberDemo: React.FC = () => (
  <AbsoluteFill>
    <DarkAmberBackground />
    <CornerLabel zh="手册 · 第二章" en="Chapter 2 MVP" corner="tl" theme="dark-amber" />
    <CornerLabel zh="MVP 阶段" en="MVP Stage" corner="tr" rotate={2} theme="dark-amber" />
    <CornerLabel zh="发布 & 规模化" en="Launch & Scale" corner="bl" rotate={-1.5} theme="dark-amber" />
    <CornerLabel zh="收尾" en="Wrap-up" corner="br" rotate={1.5} theme="dark-amber" />
  </AbsoluteFill>
);

// ── chapter-card demo:单张全屏章节卡 ──
const ChapterCardDemo: React.FC = () => (
  <ChapterCard zh="第1章 创意阶段" en="Idea Stage" badge="01 / 04" holdFrames={60} />
);

// ── pipeline-flow demo:四节点流程图 + 光点扫过 + 末节点高亮 ──
const PipelineFlowDemo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#0A0A0B", justifyContent: "center", alignItems: "center" }}>
    <PipelineFlow nodes={["分析", "构建", "测试", "发布"]} highlight={3} caption="pipeline · demo" />
  </AbsoluteFill>
);

// ── chat-card demo:上=正在输入 / 下=已发出+离线收灯,两种模式并排验证 ──
const ChatCardDemo: React.FC = () => (
  <AbsoluteFill
    style={{ backgroundColor: "#0A0A0B", justifyContent: "center", alignItems: "center", gap: 40 }}
  >
    <ChatCard mode="typing" senderName="杰西" time="23:47" />
    <ChatCard
      mode="sent"
      dimmed
      durationInFrames={120}
      senderName="杰西"
      time="23:52"
      message="试试把两个审核环节合并成一个"
    />
  </AbsoluteFill>
);

// ── ripple-grid-bg demo:暗底涟漪网格 + 居中文字点缀,验证可读性 ──
const RippleGridBgDemo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#1A1410" }}>
    <RippleGridBg />
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ color: "#F2F4F8", fontSize: 72, fontWeight: 800, fontFamily: "sans-serif", textShadow: "0 4px 24px rgba(0,0,0,0.6)" }}>
        RippleGridBg
      </div>
    </AbsoluteFill>
  </AbsoluteFill>
);

// ── chapter-card dark-amber 变体 demo(v3 暗黑暖橙调) ──
const ChapterCardDarkAmberDemo: React.FC = () => (
  <ChapterCard
    theme="dark-amber"
    zh="现身说法"
    en="Eat My Own Dog Food"
    badge="Chapter 2 · Founder's Confessional"
    holdFrames={60}
    zhFontSize={140}
    enFontSize={56}
    badgeFontSize={32}
    plankWidthRatio={0.8}
  />
);

export const EffectsLibrary: React.FC = () => (
  <Folder name="Library">
    <Composition id="FX-PaperDeskKit-AB" component={PaperDeskKitAB} durationInFrames={2} fps={30} width={1920} height={1080} />
    <Composition id="FX-PaperDeskKit" component={PaperDeskKitDemo} durationInFrames={PAPER_DESK_KIT_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-PaperDeskKit-Night" component={PaperDeskNightDemo} durationInFrames={PAPER_DESK_NIGHT_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-PaperDeskKit-Track" component={PaperDeskTrackDemo} durationInFrames={PAPER_DESK_TRACK_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-DesktopUiKit" component={DesktopUiKitDemo} durationInFrames={DESKTOP_UI_KIT_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-DesktopUiChapters" component={ChaptersDemo} durationInFrames={CHAPTERS_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-SoundKit" component={SoundKitDemo} durationInFrames={SOUND_KIT_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-Redact" component={RedactDemo} durationInFrames={REDACT_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-NegateGray" component={NegateGrayDemo} durationInFrames={NEGATE_GRAY_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-HalftoneWord" component={HalftoneWordDemo} durationInFrames={HALFTONE_WORD_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-RankList" component={RankListDemo} durationInFrames={RANK_LIST_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-DesktopUiApps" component={DesktopUiAppsDemo} durationInFrames={DESKTOP_UI_APPS_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-AppWall" component={AppWallDemo} durationInFrames={APP_WALL_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-PropActions" component={PropActionsDemo} durationInFrames={PROP_ACTIONS_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-ChapterCard-InkGrid" component={InkGridChapterDemo} durationInFrames={INK_GRID_CHAPTER_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-ChatWindow" component={ChatWindowDemo} durationInFrames={CHAT_WINDOW_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Still id="FX-CoverKit-3x4" component={CoverKitDemo34} width={1080} height={1440} />
    <Still id="FX-CoverKit-4x3" component={CoverKitDemo43} width={1440} height={1080} />
    <Still id="FX-CoverKit-5x2" component={CoverKitDemo5x2} width={1500} height={600} />
    <Still id="FX-CoverKit-235x1" component={CoverKitDemo235x1} width={1410} height={600} />
    <Composition
      id="FX-AnchorFlash"
      component={NewsAnchorFlash}
      durationInFrames={anchorFlashDuration(DEMO_SHOTS.length)}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ shots: DEMO_SHOTS }}
    />
    <Composition
      id="FX-KineticStack"
      component={KineticTextStack}
      durationInFrames={kineticStackDuration(DEMO_LINES)}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ lines: DEMO_LINES }}
    />
    <Composition
      id="FX-Chapter3D"
      component={ChapterTitle3D}
      durationInFrames={chapterTitle3DDuration(DEMO_CHAPTERS.length)}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ items: DEMO_CHAPTERS, ghosts: DEMO_GHOSTS }}
    />
    <Composition
      id="FX-ScreenshotFlow"
      component={ScreenshotFlow}
      durationInFrames={screenshotFlowDuration(DEMO_FLOW.length, 36)}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ shots: DEMO_FLOW, framesPerShot: 36, counterLabel: "岗位 " }}
    />
    <Composition
      id="FX-NewsCard"
      component={NewsCard}
      durationInFrames={newsCardDuration()}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ card: DEMO_CARD }}
    />
    <Composition
      id="FX-PortraitReveal"
      component={PortraitReveal}
      durationInFrames={portraitRevealDuration()}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ name: "示例人物", title: "某公司 CEO · 示例头衔" }}
    />
    <Composition
      id="FX-UiFlythrough3D"
      component={UiFlythroughDemo}
      durationInFrames={uiFlythrough3DDuration(DEMO_FLY)}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-ChartDrawGlow"
      component={ChartDrawGlow}
      durationInFrames={chartDrawGlowDuration()}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={DEMO_CHART}
    />
    <Composition
      id="FX-Donut3DAssemble"
      component={Donut3DAssemble}
      durationInFrames={donut3DAssembleDuration(DEMO_DONUT.length)}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{
        segments: DEMO_DONUT,
        title: "Revenue Mix",
        tabs: ["Flavors", "Channels"],
        footerLeft: "$48,290.00",
        footerRight: "38.1%",
      }}
    />
    <Composition
      id="FX-LogoAssembleOutro"
      component={LogoOutroDemo}
      durationInFrames={logoAssembleOutroDuration(LOLLI_PIECES.length)}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-ArticleZoom"
      component={ArticleZoom}
      durationInFrames={articleZoomDuration()}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{
        src: CS,
        imgW: 2400,
        imgH: 1530,
        focus: { x: 560, y: 1240, w: 1300, h: 280 },
        highlight: { x: 1220, y: 1310, w: 300, h: 170 },
      }}
    />
    <Composition
      id="FX-LoopRingOutro"
      component={LoopRingOutro}
      durationInFrames={loopRingOutroDuration()}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{
        title: "我是小普",
        subtitle: "我们下期见",
        ringText: "KEEP LEARNING · KEEP LEARNING · ",
        cornerText: "$ while (true) keep_learning()",
      }}
    />
    <Composition
      id="FX-TextFX"
      component={TextFXDemo}
      durationInFrames={TEXT_FX_DURATION}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-Typewriter"
      component={TypewriterDemo}
      durationInFrames={typewriterDuration(TYPE_DEMO_TEXT, 2.5, 30)}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-TerminalWindow"
      component={TerminalWindowDemo}
      durationInFrames={terminalWindowEnterDuration + typewriterDuration(TERM_DEMO_TEXT, 2.5, 30)}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-FaultyTerminal"
      component={FaultyTerminalDemo}
      durationInFrames={120}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-LetterGlitch"
      component={LetterGlitchDemo}
      durationInFrames={120}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-WoodPlankImpact"
      component={WoodPlankImpactDemo}
      durationInFrames={woodPlankImpactDuration(3, 6, 90)}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="FX-WoodPlankImpact-DarkAmber"
      component={WoodPlankImpactDarkAmberDemo}
      durationInFrames={woodPlankImpactDuration(1, 6, 90)}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-CornerLabel"
      component={CornerLabelDemo}
      durationInFrames={90}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="FX-CornerLabel-DarkAmber"
      component={CornerLabelDarkAmberDemo}
      durationInFrames={90}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-ChapterCard"
      component={ChapterCardDemo}
      durationInFrames={chapterCardDuration(60)}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="FX-ChapterCard-DarkAmber"
      component={ChapterCardDarkAmberDemo}
      durationInFrames={chapterCardDuration(60)}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-RippleGridBg"
      component={RippleGridBgDemo}
      durationInFrames={240}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-PipelineFlow"
      component={PipelineFlowDemo}
      durationInFrames={pipelineFlowDuration(4, 40)}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-ChatCard"
      component={ChatCardDemo}
      durationInFrames={120}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-FineLight"
      component={FineLightDemo}
      durationInFrames={FINE_LIGHT_DEMO_DURATION}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-VirtualCamera"
      component={VirtualCameraDemo}
      durationInFrames={VIRTUAL_CAMERA_DEMO_DURATION}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-FaceSticker"
      component={FaceStickerDemo}
      durationInFrames={FACE_STICKER_DEMO_DURATION}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-ChapterTag"
      component={ChapterTagDemo}
      durationInFrames={CHAPTER_TAG_DEMO_DURATION}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-FloatingCaption"
      component={FloatingCaptionDemo}
      durationInFrames={FLOATING_CAPTION_DEMO_DURATION}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-SegTimer"
      component={SegTimerDemo}
      durationInFrames={SEG_TIMER_DEMO_DURATION}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-ScreenStage"
      component={ScreenStageDemo}
      durationInFrames={SCREEN_STAGE_DEMO_DURATION}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="FX-PipDemo"
      component={PipDemoDemo}
      durationInFrames={PIP_DEMO_DEMO_DURATION}
      fps={30}
      width={1920}
      height={1080}
    />
 {/* —— 放大镜、扫过、印刷标题 —— */}
    <Composition id="FX-MagnifierLens" component={MagnifierLensDemo} durationInFrames={MAGNIFIER_LENS_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-SweepRail" component={SweepRailDemo} durationInFrames={SWEEP_RAIL_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-BlockSweep" component={BlockSweepDemo} durationInFrames={BLOCK_SWEEP_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-InkPrintTitle" component={InkPrintTitleDemo} durationInFrames={INK_PRINT_TITLE_DEMO_DURATION} fps={30} width={1920} height={1080} />
 {/* —— 水泥展厅、开机标 —— */}
    <Composition id="FX-ConcreteGallery" component={ConcreteGalleryDemo} durationInFrames={CONCRETE_GALLERY_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-PowerOnMark" component={PowerOnMarkDemo} durationInFrames={POWER_ON_MARK_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-PowerOnMark-Image" component={PowerOnMarkImageDemo} durationInFrames={POWER_ON_MARK_IMAGE_DEMO_DURATION} fps={30} width={1920} height={1080} />
 {/* —— 图纸世界 —— */}
    <Composition id="FX-BlueprintKit" component={BlueprintKitDemo} durationInFrames={BLUEPRINT_KIT_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-BlueprintMap" component={BlueprintMapDemo} durationInFrames={BLUEPRINT_MAP_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Still id="FX-BlueprintMiniMap" component={BlueprintMiniMapDemo} width={1440} height={1080} />
    <Composition id="FX-BlueprintParts" component={BlueprintPartsDemo} durationInFrames={BLUEPRINT_PARTS_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Composition id="FX-BlueprintTable" component={BlueprintTableDemo} durationInFrames={BLUEPRINT_TABLE_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Still id="FX-BlueprintStairCover" component={BlueprintStairCoverDemo} width={1080} height={1440} />
    <Still id="FX-BlueprintRag" component={BlueprintRagDemo} width={1920} height={1080} />
    <Composition id="FX-BlueprintWorld3D" component={BlueprintWorld3DDemo} durationInFrames={BLUEPRINT_WORLD3D_DEMO_DURATION} fps={30} width={1920} height={1080} />
 {/* —— 镜头层、多层字效、纵深分层 —— */}
    <Composition id="FX-LensPaper" component={LensPaperDemo} durationInFrames={LENS_PAPER_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Still id="FX-LensPaper-Still" component={LensPaperDemo} width={1920} height={1080} defaultProps={{ still: true }} />
    <Composition id="FX-EditorialTypekit" component={EditorialTypekitDemo} durationInFrames={EDITORIAL_TYPEKIT_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Still id="FX-EditorialTypekit-Still" component={EditorialTypekitDemo} width={1920} height={1080} defaultProps={{ still: true }} />
    <Composition id="FX-LayerStack" component={LayerStackDemo} durationInFrames={LAYER_STACK_DEMO_DURATION} fps={30} width={1920} height={1080} />
    <Still id="FX-LayerStack-Still" component={LayerStackDemo} width={1920} height={1080} defaultProps={{ still: true }} />
  </Folder>
);
