# prop-actions · 道具库实物的几个动作

都在纸桌（desktop-ui-kit `DesktopStage surface="paper"` 或 paper-desk-kit `PaperDeskBg`）上用。道具图都在 `public/library/props/`。代码里的几何常数（价签牌面中心、链节周期、锁梁腿位置、钥匙圈挂点）都是按那几张原图量出来的，换图要重新量。

demo：`FX-PropActions`，分三段：价签置灰掉落、新价签落定、硬币砸下 → 钢链加挂锁扣住输入框 → 钥匙悬在输入框上方。

| 导出 | 作用 | 关键参数 |
|---|---|---|
| `slamDrop(f, t0, land, {s0, r0, y0})` | 实物从镜头方向砸到桌上 | `t0` → `land` 先快后更快（ease-in），从 1.32 倍、−14°、往上 40 px 的位置落下；落定后 6 帧投影收紧。返回 `opacity` / `transform` / `shadow`：`shadow` 是 drop-shadow，写在外层 filter，`transform` 写在内层（同一层会互相覆盖） |
| `PriceTag` | 牛皮纸价签（price-tag.webp）印上马克笔价位 | `price`、`w`、`color`、`fontSize`（原图像素 210）、`font`（Permanent Marker）、`gray` 0–1 置灰；内容按原图像素排版，正片叠底。组件本身没有旋转，摆正要在外层转 `−PRICE_TAG.angle + 倾角` |
| `PriceDrop` | 价签数据镜头 | `tags: {price, x, y, rot, enter, grayAt}[]`：在 `enter` 落桌（paper-desk-kit `P.prop`，26 帧）；在 `grayAt` 置灰（3 帧，透明度 ×0.6、缩到 0.95）；+4 帧后掉下桌（12 帧 ease-in，往画面下方掉、离镜头越来越远）。`next: {price, x, y, land, color?}` 是新价签，从镜头方向落定，字用 `accent` 色。`priceDropDuration` |
| `ChainLock` | 钢链横压 + 挂锁扣住 | `x` / `y` 是挂锁套住的那一节链环（一般就是被锁物的中心），被锁物由调用方画在下面；`chainAt` 时链从右边被拉过来，9 帧停住；`lockAt` 时挂锁从镜头方向砸下扣上（提前 7 帧出发）。锁梁的左腿在链后、右腿在链前（穿过链环）。`scale` 0.55 / `links` 3 / `rot` −2.2° / `lockW` 240。`lockLanded(f, lockAt)` 返回 0–1，用来联动「框的光被压灭、桌子暗一档」 |
| `Dangle` / `dangleStop` | 挂在细绳上的实物 | 挂点在 `(x, anchorY)`（默认画外上方）；`at` 开始往下放，`fall` 18 帧先快后慢停住，挂点停在 `y`；停住后整串绕绳子挂点轻摆（`swing` 1.1°、衰减 34 帧），实物再绕自己的挂点晃一下（`jingle` 4°）。默认道具是钥匙串 `KEY_BUNCH`，换道具时传 `prop: {src, iw, ih, ring}` |
| `Crack` | 牌子从中间裂开、碎成两半转着往下掉,碎屑往外崩,最后淡出 | `p` 0–1 按帧算(0–.2 先亮一道折线裂缝,.18 起分开下落);`shards` 碎屑块数(卡片叠在一起时少放);`fall` 掉落距离倍数(离字幕近时调小);被否定的牌子作 children 传进去 |

## 对位和音效（`src/library/sound-kit/explainer.ts`）

- 旧价签落桌用 `pricetag`（三连，逐次升调）；置灰用 `gray-out`；新价签落定用 `paper` 或 `pricetag`。
- 硬币砸下用 `coins-drop`，对落定帧。
- 钢链用 `chain-drop`，对 `chainAt + CHAIN_PULL − 3`；挂锁用 `padlock`，对 `lockAt`。
- 钥匙用 `keys-jingle`，对 `dangleStop(at) − 1`。

## 坑

- 🔴 价签不用划线否定，用置灰。
- ⚠️ 境外产品的价格或订阅档位和产品同框，就构成购买链路的一环（投不了 DOU+ 的原因之一）。讲境外 AI 产品时慎用价签镜头；现钞、硬币这类金融画面，一条片子里也别叠着用。
- 挂锁砸下的过程中整个锁在链前面，扣上那一帧换成「锁在链后 + 右腿那一截 clip 出来压在链前」。换锁的图片就要重新量 `PADLOCK.legClip`。
- 链由三张图首尾各压一节拼成，前一张压在后一张上面。偏移 1380 px 时接缝对得上，换链条图片要重新量 `CHAIN.step`。
