import React from "react";

// ============================================================
// Lollipop demo UI —— FX-UiFlythrough3D 的演示用假产品界面（纯代码绘制）
// 虚构的糖果电商 SaaS 仪表盘，1920×1080 设计稿坐标。
// 自包含、零素材依赖；正片使用母版时换成目标产品的 ui/src。
// 同组模块行数一致（内容铁律）：KPI 三枚各两行 / 商品四行 / 订单三行。
// ============================================================

const ACCENT = "#FF4F9A";
const GREEN = "#2BD58A";
const RED = "#FF5C5C";
const BG = "#0B0B0E";
const PANEL = "#131318";
const BORDER = "#232330";
const TXT = "#F2F2F5";
const MUTED = "#7C7C8A";
const FONT =
  '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC", Arial, sans-serif';

const num: React.CSSProperties = { fontVariantNumeric: "tabular-nums" };

const LollipopLogo: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <line
      x1="24"
      y1="28"
      x2="24"
      y2="45"
      stroke="#E8E8EE"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <circle cx="24" cy="17" r="13" fill={ACCENT} />
    <path
      d="M24 17a7 7 0 0 1 7-7"
      stroke="#FFD2E5"
      strokeWidth="3.5"
      fill="none"
      strokeLinecap="round"
    />
    <path
      d="M24 17a4 4 0 0 0-4 4"
      stroke="#FFD2E5"
      strokeWidth="3"
      fill="none"
      strokeLinecap="round"
    />
  </svg>
);

const NavIcon: React.FC<{ d: string; active?: boolean }> = ({ d, active }) => (
  <div
    style={{
      width: 52,
      height: 52,
      borderRadius: 13,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: active ? "#1D1D26" : "transparent",
      border: active ? `1px solid ${BORDER}` : "1px solid transparent",
    }}
  >
    <svg width="24" height="24" viewBox="0 0 24 24">
      <path
        d={d}
        stroke={active ? TXT : "#55555f"}
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </div>
);

const Kpi: React.FC<{ label: string; value: string; delta: string; up?: boolean }> = ({
  label,
  value,
  delta,
  up = true,
}) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <div style={{ fontSize: 17, color: MUTED, whiteSpace: "nowrap" }}>{label}</div>
    <div style={{ display: "flex", alignItems: "baseline", gap: 12, whiteSpace: "nowrap" }}>
      <span style={{ fontSize: 30, fontWeight: 700, color: TXT, ...num }}>{value}</span>
      <span style={{ fontSize: 17, fontWeight: 600, color: up ? GREEN : RED, ...num }}>
        {delta}
      </span>
    </div>
  </div>
);

const products = [
  { name: "Strawberry Swirl", value: "$18,420", delta: "+6.2%", up: true, dot: ACCENT },
  { name: "Cola Pop", value: "$12,080", delta: "+3.1%", up: true, dot: "#FF8FBE" },
  { name: "Mango Burst", value: "$9,640", delta: "-1.2%", up: false, dot: "#C7C7D2" },
  { name: "Blue Razz", value: "$8,150", delta: "+0.8%", up: true, dot: "#8A8A98" },
];

const orders = [
  { id: "#LP-10482", item: "Strawberry Swirl", qty: "×24", amt: "$312.00", st: "Paid" },
  { id: "#LP-10481", item: "Blue Razz", qty: "×12", amt: "$156.00", st: "Shipped" },
  { id: "#LP-10480", item: "Cola Pop", qty: "×36", amt: "$432.00", st: "Paid" },
];

export const LollipopDemoUI: React.FC = () => (
  <div
    style={{
      width: 1920,
      height: 1080,
      background: BG,
      fontFamily: FONT,
      color: TXT,
      display: "flex",
      position: "relative",
    }}
  >
    {/* 侧边栏 */}
    <div
      style={{
        width: 96,
        borderRight: `1px solid ${BORDER}`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        paddingTop: 26,
        gap: 26,
        flexShrink: 0,
      }}
    >
      <LollipopLogo />
      <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 10 }}>
        <NavIcon d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />
        <NavIcon d="M3 17l5-6 4 3 6-8" active />
        <NavIcon d="M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 12l7-7" />
        <NavIcon d="M6 7h12l-1.5 13h-9zM9 7a3 3 0 0 1 6 0" />
      </div>
    </div>

    <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
      {/* 顶栏：品牌 + 店铺选择 + KPI 组 + 操作区 */}
      <div
        style={{
          height: 118,
          borderBottom: `1px solid ${BORDER}`,
          display: "flex",
          alignItems: "center",
          padding: "0 44px",
          gap: 56,
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <span style={{ fontSize: 30, fontWeight: 800, letterSpacing: 0.5 }}>
            Lollipop
          </span>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 20px",
              borderRadius: 999,
              border: `1px solid ${BORDER}`,
              background: PANEL,
              fontSize: 18,
              color: "#C9C9D4",
              whiteSpace: "nowrap",
            }}
          >
            Primary Store <span style={{ fontSize: 13, color: MUTED }}>▾</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 58, flex: 1 }}>
          <Kpi label="Monthly Revenue" value="$48,290.00" delta="+$1,840.20 (+3.96%)" />
          <Kpi label="Orders" value="1,284" delta="+212" />
          <Kpi label="Conversion" value="4.82%" delta="+0.31%" />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              padding: "12px 26px",
              borderRadius: 999,
              background: ACCENT,
              color: "#16060D",
              fontSize: 18,
              fontWeight: 700,
              whiteSpace: "nowrap",
            }}
          >
            New Campaign
          </div>
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: "50%",
              background: "#1D1D26",
              border: `1px solid ${BORDER}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
              fontWeight: 700,
              color: ACCENT,
            }}
          >
            L
          </div>
        </div>
      </div>

      {/* 主体 */}
      <div style={{ flex: 1, display: "flex", gap: 28, padding: 28, minHeight: 0 }}>
        {/* 业绩面板 */}
        <div
          style={{
            flex: 1.55,
            background: PANEL,
            border: `1px solid ${BORDER}`,
            borderRadius: 18,
            padding: "30px 34px",
            display: "flex",
            flexDirection: "column",
            minWidth: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 24, fontWeight: 700 }}>Performance over time</span>
            <div style={{ display: "flex", gap: 28, fontSize: 18, color: MUTED }}>
              <span
                style={{
                  color: TXT,
                  fontWeight: 600,
                  borderBottom: `2px solid ${ACCENT}`,
                  paddingBottom: 4,
                }}
              >
                Revenue
              </span>
              <span>Orders</span>
              <span>AOV</span>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 22 }}>
            <span style={{ fontSize: 52, fontWeight: 800, ...num }}>$48,290.00</span>
            <span
              style={{
                padding: "8px 16px",
                borderRadius: 999,
                background: "rgba(43,213,138,0.14)",
                color: GREEN,
                fontSize: 18,
                fontWeight: 700,
                whiteSpace: "nowrap",
                ...num,
              }}
            >
              +$1,840.20 (+3.96%)
            </span>
            <span style={{ fontSize: 18, color: MUTED, whiteSpace: "nowrap" }}>Last 30D</span>
          </div>
          {/* 面积图 */}
          <div style={{ flex: 1, position: "relative", marginTop: 18, minHeight: 0 }}>
            <svg
              width="100%"
              height="100%"
              viewBox="0 0 1000 340"
              preserveAspectRatio="none"
              style={{ position: "absolute", left: 0, top: 0, right: 56, bottom: 26, width: "auto", height: "auto" }}
            >
              <defs>
                <linearGradient id="lp-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={ACCENT} stopOpacity="0.34" />
                  <stop offset="100%" stopColor={ACCENT} stopOpacity="0" />
                </linearGradient>
              </defs>
              {[60, 130, 200, 270].map((y) => (
                <line key={y} x1="0" x2="1000" y1={y} y2={y} stroke="#1D1D26" strokeWidth="1" />
              ))}
              <path
                d="M0,300 C60,288 90,294 140,284 C200,272 230,288 290,268 C350,248 380,224 440,232 C500,240 530,206 590,196 C650,186 680,212 740,184 C790,160 820,146 870,126 C900,114 918,102 932,94 L932,340 L0,340 Z"
                fill="url(#lp-area)"
              />
              <path
                d="M0,300 C60,288 90,294 140,284 C200,272 230,288 290,268 C350,248 380,224 440,232 C500,240 530,206 590,196 C650,186 680,212 740,184 C790,160 820,146 870,126 C900,114 918,102 932,94"
                fill="none"
                stroke="#FF7AB5"
                strokeWidth="3.5"
              />
              <circle cx="932" cy="94" r="7" fill={ACCENT} />
              <circle cx="932" cy="94" r="14" fill={ACCENT} opacity="0.25" />
            </svg>
            {/* y 轴 */}
            <div
              style={{
                position: "absolute",
                right: -6,
                top: 0,
                bottom: 26,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                fontSize: 14,
                color: MUTED,
                textAlign: "right",
                ...num,
              }}
            >
              <span>$60k</span>
              <span>$45k</span>
              <span>$30k</span>
              <span>$15k</span>
              <span>0</span>
            </div>
            {/* x 轴 */}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 60,
                bottom: 0,
                display: "flex",
                justifyContent: "space-between",
                fontSize: 14,
                color: MUTED,
              }}
            >
              {["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
          </div>
        </div>

        {/* 右列：商品榜 + 订单 */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: 28,
            minWidth: 0,
          }}
        >
          <div
            style={{
              flex: 1.15,
              background: PANEL,
              border: `1px solid ${BORDER}`,
              borderRadius: 18,
              padding: "28px 32px",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <span style={{ fontSize: 24, fontWeight: 700 }}>Top Flavors</span>
              <span
                style={{
                  fontSize: 16,
                  color: MUTED,
                  border: `1px solid ${BORDER}`,
                  borderRadius: 999,
                  padding: "7px 16px",
                }}
              >
                Filter ≡
              </span>
            </div>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-around" }}>
              {products.map((pr) => (
                <div
                  key={pr.name}
                  style={{ display: "flex", alignItems: "center", gap: 14, whiteSpace: "nowrap" }}
                >
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: "50%",
                      background: pr.dot,
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontSize: 20, flex: 1 }}>{pr.name}</span>
                  <span style={{ fontSize: 20, fontWeight: 700, ...num }}>{pr.value}</span>
                  <span
                    style={{
                      fontSize: 17,
                      fontWeight: 600,
                      width: 74,
                      textAlign: "right",
                      color: pr.up ? GREEN : RED,
                      ...num,
                    }}
                  >
                    {pr.delta}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              flex: 1,
              background: PANEL,
              border: `1px solid ${BORDER}`,
              borderRadius: 18,
              padding: "28px 32px",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>
              Recent Orders
            </span>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-around" }}>
              {orders.map((o) => (
                <div
                  key={o.id}
                  style={{ display: "flex", alignItems: "center", gap: 18, whiteSpace: "nowrap" }}
                >
                  <span style={{ fontSize: 18, color: MUTED, width: 110, ...num }}>{o.id}</span>
                  <span style={{ fontSize: 19, flex: 1 }}>{o.item}</span>
                  <span style={{ fontSize: 18, color: MUTED, ...num }}>{o.qty}</span>
                  <span style={{ fontSize: 19, fontWeight: 700, width: 96, textAlign: "right", ...num }}>
                    {o.amt}
                  </span>
                  <span
                    style={{
                      fontSize: 15,
                      fontWeight: 700,
                      padding: "5px 14px",
                      borderRadius: 999,
                      width: 64,
                      textAlign: "center",
                      background: o.st === "Paid" ? "rgba(43,213,138,0.14)" : "#1D1D26",
                      color: o.st === "Paid" ? GREEN : "#A8A8B4",
                    }}
                  >
                    {o.st}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);
