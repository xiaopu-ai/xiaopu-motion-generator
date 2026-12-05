# face-sticker · 实拍遮路人脸

vlog / 实拍里出现的责编、路人、电梯里的人,用代码画的原创表情贴纸跟着脸逐帧盖住(不用网图表情包);本人用人脸比对排除。

## 流程(检测 / 跟踪脚本不随模板提供,下面是做法)

1. 素材先转 30fps 代理放 `<项目>/assets/proxy/<clip>.mp4`(检测和贴纸都按代理帧号)。
2. `face_scan.py ref` 从几段本人正脸的时间点取参考脸 → `face_scan.py scan` 逐段扫,出 `<项目>/faces/<clip>.json`。
3. `tracks.py <项目> <clip>...` 连成他人脸轨迹 → `<项目>/code/tracks/t<clip>.ts`。检测太短被滤掉、但人工看是真人的片段写进 `<项目>/faces/force.json`。
4. `review_boxes.py <项目> <clip> <起秒> <止秒>` 出联系表(绿框本人 / 红框他人 / 黄圈贴纸),把误检(本人侧脸、墙上画像、书封人像、碗碟)的轨迹编号写进项目的 `code/tracks/overrides.ts` `EXCLUDE`。🔴 重跑 tracks.py 后轨迹编号会变,EXCLUDE 要重核。
5. 成片前 `coverage.py <项目>` 查剪进成片的每个镜头还有没有没盖住的他人脸,再回第 4 步看是真漏还是误检。

## 用法

```tsx
import { FaceStickers } from "./library/face-sticker/FaceSticker";
import T05 from "./tracks/t05_meet";

// srcFrame = 当前画面对应的原片代理帧号;画面放大 / 平移时贴纸层要跟画面放在同一个变换容器里
<FaceStickers tracks={T05} srcFrame={srcFrame} exclude={EXCLUDE["05_meet"]} />
```

| Prop | 默认 | 说明 |
|---|---|---|
| `tracks` | — | `{ id: { f0, box: [cx, cy, size][] } }`,1920×1080 坐标,每帧一条 |
| `srcFrame` | — | 原片代理帧号 |
| `scale` | 1.75 | 贴纸直径 = 脸框 × scale(最小 70 px);1.75 能盖住侧脸和头发 |
| `exclude` | [] | `"o2"` 整条不贴,`"o2@150-228"` 只在原片这段帧不贴 |

单个贴纸 `<Sticker size mood rotate />`,`mood` = smile / grin / wink / shy,按轨迹序号轮换。demo:`FX-FaceSticker`。

## 经验

- 判断是不是本人要按**整条轨迹的相似度中位数**(SFace 阈值约 0.363,tracks 用 0.33),单帧侧脸常常低于阈值,逐帧判会把本人也盖上。
- 低分(< 0.72)和超大框(> 360 px)基本是碗碟、衣服褶皱之类的误检,tracks.py 已过滤。
- 检测掉帧时贴纸会闪:相邻轨迹断开 ≤ 75 帧、位置相近就合并;首尾各延长 8 帧。
- 人工审片会挑出机器判不了的(责编的手、橱窗海报人像),交片前一定逐镜看一遍联系表。
