import React from "react";
import { AbsoluteFill } from "remotion";
import { AppWindow, DesktopStage, IconSticker, MonthCalendar, PhoneMirror, stickerCorner, phoneMirrorH, type MonthEvent } from ".";
import { RankListScreen } from "../rank-list";
import { DEMO_KEYS, DEMO_ROWS } from "../rank-list/RankListDemo";

// FX-DesktopUiApps:纸桌桌面上两个 Mac 窗口,同一种容器。
//   左:macOS 日历月视图,三个事件按帧「盖」进各自那一天(全天事件样式,文字收在格子里)
//   右:只有手机界面的 App 装进「iPhone 镜像」窗口(这里放的是 rank-list 的榜单页),右上角压一张 App 图标贴纸
// 全部代码绘制,无外部素材。
export const DESKTOP_UI_APPS_DEMO_DURATION = 130;

const Dot: React.FC<{ c: string }> = ({ c }) => <span style={{ width: 14, height: 14, borderRadius: 7, background: c, display: "block" }} />;
const EVENTS: MonthEvent[] = [
  { month: 9, day: 3, name: "新模型发布", icon: <Dot c="#3B94F7" />, at: 24 },
  { month: 9, day: 21, name: "开发者大会", icon: <Dot c="#2F9384" />, at: 36 },
  { month: 9, day: 22, name: "旗舰模型 5.5 上线(名字太长会省略)", icon: <Dot c="#6C7683" />, at: 48 },
];

const MIRROR = { x: 1380, y: 130, w: 400 };
const S = 76;

export const DesktopUiAppsDemo: React.FC = () => {
  const [sx, sy] = stickerCorner(MIRROR.w, S);
  const mh = phoneMirrorH(MIRROR.w, 710, 1520);
  return (
    <AbsoluteFill>
      <DesktopStage surface="paper" menu={{ appName: "日历", menus: ["文件", "编辑", "显示", "窗口", "帮助"], date: "10月10日 周六", time: "00:30" }} dock={false}>
        <AppWindow x={110} y={110} w={1180} h={760} titlebar={false} at={0} open="fade">
          <MonthCalendar w={1180} h={760} year={2026} month={9} today={{ month: 10, day: 10 }} events={EVENTS} />
        </AppWindow>
        <PhoneMirror x={MIRROR.x} y={MIRROR.y} w={MIRROR.w} size={[710, 1520]} at={6} open="fade">
          <RankListScreen rows={DEMO_ROWS} mover={{ key: "focus", keys: DEMO_KEYS.map((k) => ({ ...k, at: k.at + 20 })) }} />
        </PhoneMirror>
        <IconSticker size={S} x={MIRROR.x + sx} y={MIRROR.y + sy} rot={6}>
          <svg width={S * 0.6} height={S * 0.6} viewBox="0 0 24 24">
            <circle cx={12} cy={12} r={9} fill="none" stroke="#2F9384" strokeWidth={3.2} />
            <path d="M12 6.5V12l3.5 2.2" fill="none" stroke="#2F9384" strokeWidth={2.4} strokeLinecap="round" />
          </svg>
        </IconSticker>
        <div style={{ position: "absolute", left: MIRROR.x, top: MIRROR.y + mh + 20, width: MIRROR.w, textAlign: "center", fontFamily: '"UI Sans SC"', fontSize: 22, color: "rgba(30,30,34,.55)" }}>只有手机界面 → iPhone 镜像窗口</div>
      </DesktopStage>
    </AbsoluteFill>
  );
};
