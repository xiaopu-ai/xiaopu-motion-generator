# 动效词汇表

> 同一个效果全片只有一个名字:拆解参考片(`breakdown.md`)、分镜里每镜的动效字段、代码注释,三处都用这里的词条名,写成「词条名(参数)」,比如 `Stagger(4 帧 / 项)`、`Reveal(blur 12→0)`。不写「弹一下」「扫过去」这类说不清的话。
>
> 🔴 词条只管叫法;讲解片的参数以 `motion.md` 为准(入场 18–24 帧、outCubic、不回弹;只有 `pop` 小物件带一点过冲)。下面配方里的数字是起点,不是规定。
>
> 来源:英文词条基于 [emilkowalski/skills](https://github.com/emilkowalski/skills) 的 animation-vocabulary(MIT License);中文释义和 Remotion 帧驱动配方是本 skill 改写的。

## 模板里已经做好的

| 词条 | 模板里的写法 |
|---|---|
| Scale in + Reveal(砸入) | `kit/motion` 的 `G enter="slam"`、`kit/faceType` 的 `slamIn` |
| Mask / Clip-path wipe(墨迹扫出) | `G enter="wipe"`、`wipeIn` |
| Slide in + Reveal(信息单元上浮) | `G enter="info"`、`infoIn` |
| Pop in(小物件) | `G enter="pop"`、`popIn` |
| Stepped animation(硬换) | `G enter="hard"` |
| Float / Idle(落定后慢漂) | `slowDrift`(水平慢漂,不用缩放慢长) |
| 3D tilt + Perspective(纵深分层) | `kit/layers` 的 `IsoStack` |
| Shared element / Continuity(钻进窗口) | `kit/akit` 的 `diveCam` + `ScreenWin` |
| Blur / 颗粒 / 暗角(镜头层) | `kit/lens2` 的 `LensFx2`、`FilmGrain` |
| Number ticker(数字滚动 + 条长满) | 演示合成 `src/demo/MetricsShot.tsx` |

## 1. Entrances & Exits · 入场与退场

| 词条 | 中文名 | 定义 | Remotion 帧驱动配方 |
|---|---|---|---|
| **Fade in / Fade out** | 渐显 / 渐隐 | 靠透明度变化出现或消失,最基础的进出方式 | `interpolate(frame,[0,8],[0,1],{extrapolateRight:'clamp'})` 驱动 opacity;退场反向 |
| **Slide in** | 滑入 | 从画外某一侧滑到定位点,常叠一层渐显 | translateX/Y 用 interpolate 从 ±120~200px→0,配 `Easing.out(Easing.cubic)` |
| **Scale in** | 缩放入场 | 从小长到实际尺寸地出现,通常配合渐显 | scale interpolate 0.8→1 + opacity 同步,Easing.out |
| **Pop in** | 弹入 | 带轻微过冲地蹦出来,落点回弹一下 | `spring({frame,fps,config:{damping:12}})` 驱动 scale 0.6→1 带过冲 |
| **Reveal** | 揭示 | 内容被逐渐"揭开"而非整体淡入,靠裁切 / 遮罩 / 模糊推进 | `filter:blur(${interpolate(frame,[0,15],[12,0])}px)` 或 clip-path inset 归零 |
| **Enter / Exit** | 进 / 出 | 元素上场、下场各播的那段动画,排镜时两头都要指定 | 入场绑 Sequence 局部 frame,退场绑 `durationInFrames - frame` 倒数帧 |

## 2. Sequencing & Timing · 排序与时间

| 词条 | 中文名 | 定义 | Remotion 帧驱动配方 |
|---|---|---|---|
| **Keyframes** | 关键帧 | 动画路径上的几个锚点值,中间自动补齐 | `interpolate(frame,[0,15,40,52],[v0,v1,v2,v3])` 多断点即关键帧 |
| **Interpolation / Tween** | 插值 / 补间 | 起止值之间逐帧算出中间值,让运动连续 | Remotion 核心 API `interpolate()`;范围外记得 `extrapolate:'clamp'` |
| **Stagger** | 逐项错峰 | 多个元素依次延迟启动,形成梯次 / 瀑布感 | 每项 `delay = index * 3~5帧`(传 spring 的 delay 或做 frame 偏移) |
| **Orchestration** | 编排 | 多个动画统一排时间表,看起来是一次协调的运动 | 顶层定时刻表常量 `T={a:0,b:12,…}`,各元素从 T 取自己的起点帧 |
| **Delay** | 延迟 | 动画开始前先等一段 | spring 传 `delay` 参数,或 `frame - startFrame` 后再进 interpolate |
| **Duration** | 时长 | 一段动画从头到尾占多少帧 | 全部以帧计:`秒 × fps`;排期按口播的字算(`at()`),不手写秒数 |
| **Fill mode** | 结束保持 | 播完停在末帧值(或开播前先摆出首帧值),不跳回 | `extrapolateLeft/Right:'clamp'` 即 forwards/backwards 的帧驱动等价物 |
| **Stepped animation** | 步进动画 | 不插值、按离散档位跳变,如倒计时、硬切 | `Math.floor(frame/step)` 取档;截图流按帧窗口直接换 src |

## 3. Movement & Transforms · 位移与变换

| 词条 | 中文名 | 定义 | Remotion 帧驱动配方 |
|---|---|---|---|
| **Translate** | 平移 | 沿 X / Y 轴挪动位置 | `transform:translateX(${interpolate(...)}px)`;超画布大图必加 `maxWidth:'none'` |
| **Scale** | 缩放 | 变大变小 | `scale(${interpolate(frame,[a,b],[1,1.15])})`;定格微推 1→1.03 防死帧 |
| **Rotate** | 旋转 | 绕某个点转动 | `rotate(${interpolate(...)}deg)`;匀速转不加缓动(linear) |
| **Skew** | 斜切 | 沿轴向剪切变形,矩形拉成平行四边形 | `skewX(${...}deg)`;速度感 / 惯性可用 2~6° 随速度衰减 |
| **3D tilt / Flip** | 3D 倾斜 / 翻转 | 绕 X / Y 轴在三维里转,产生厚度和翻面 | `rotateX/rotateY` + 父层 perspective;翻到 90° 时换内容 |
| **Perspective** | 透视强度 | 3D 效果的夸张程度,值越小镜头越贴脸 | 父容器 `perspective:600~1200px`;冲击特写压到 500 以下 |
| **Transform origin** | 变换锚点 | 缩放 / 旋转围绕的支点 | `transformOrigin:'left bottom'` 等;砸入类常用底边或来源侧锚点 |
| **Origin-aware animation** | 源点感入场 | 元素从"它来的地方"长出来,而不是从自身中心 | transformOrigin 设为来源方向 + 从该点位移进场,与上一镜元素位置对齐 |

## 4. Transitions Between States · 状态间转场

| 词条 | 中文名 | 定义 | Remotion 帧驱动配方 |
|---|---|---|---|
| **Crossfade** | 交叉淡化 | 一个淡出、另一个原位淡入 | 两层 opacity 用 interpolate 交叉:A `[t,t+12]→0`,B 同窗 `→1` |
| **Continuity transition** | 连续性转场 | 前后两镜靠视觉元素连着变,观众不迷失 | 共用元素跨 Sequence 续接:位置 / 形状参数走同一条 interpolate 时间轴 |
| **Morph** | 形变 | 一个形状平滑长成另一个形状 | SVG path 插值(锚点数对齐)或几何参数(圆角 / 宽高 / 弧度)interpolate |
| **Shared element transition** | 共享元素转场 | 同一元素从 A 镜位置飞到 B 镜位置并顺带变形 | 首尾两套 layout 数值,position/size 全走同一组 interpolate,中途可加放大 |
| **Layout animation** | 布局动画 | 尺寸或位置变了,动画着挪过去而不是瞬移 | 手工 FLIP:记录前后两组坐标,差值走 spring |
| **Accordion / Collapse** | 折叠展开 | 区块高度平滑展开 / 收起 | height 或 `clipPath:inset(bottom)` 走 interpolate,内容 opacity 跟随 |
| **Direction-aware transition** | 方向感转场 | 前进向一边滑、回退向另一边滑,叙事有方向 | 按叙事方向给 translateX 正负号;回顾 / 倒叙时反向 |

## 5. Easing · 缓动

> 全部落在 `interpolate(frame, range, output, {easing: Easing.xxx})` 的第四参;不传 = linear。

| 词条 | 中文名 | 定义 | Remotion 帧驱动配方 |
|---|---|---|---|
| **Easing** | 缓动 | 速度随时间的变化曲线,决定动效"手感" | interpolate 第四参 `{easing}`;全表配方的隐含参数 |
| **Ease-out** | 缓出 | 快起步慢收尾,入场类的默认选择 | `Easing.out(Easing.cubic)`;入场位移 / 透明度默认用它 |
| **Ease-in** | 缓入 | 慢起步快收尾,容易显得迟钝,基本只给退场 | `Easing.in(Easing.cubic)`;仅退场 / 甩出画外用 |
| **Ease-in-out** | 缓入缓出 | 两头慢中间快,适合已在画面内的 A→B 移动 | `Easing.inOut(Easing.ease)`;镜头 pan / 推拉常用 |
| **Linear** | 线性 | 匀速;只留给匀速循环,其他场景避免 | 不传 easing;marquee / 匀速旋转 / 扫描线专用 |
| **Cubic-bezier** | 自定义贝塞尔 | 自己定义的四点曲线,精确控制加减速 | `Easing.bezier(0.25,0.1,0.25,1)`;CSS 曲线参数可直接搬 |
| **Asymmetric easing** | 非对称缓动 | 加速段和减速段速率不同,比对称曲线更有生命力 | `Easing.bezier(0.22,1,0.36,1)`(快出长缓收)一类不对称参数 |

## 6. Spring Animations · 弹簧

> 全部围绕 `spring({frame, fps, config:{damping, stiffness, mass}, durationInFrames, delay})`。Remotion 弹簧是解析解、逐帧求值,天然可 seek——移植 anime.js 弹簧参考时同理:**anime.js 用 seek 驱动即得同款帧驱动弹簧(spring 缓动解析解)**。默认值:damping 10 / stiffness 100 / mass 1。

| 词条 | 中文名 | 定义 | Remotion 帧驱动配方 |
|---|---|---|---|
| **Spring** | 弹簧动画 | 用物理参数(劲度 / 阻尼 / 质量)驱动,而非固定时长 | `spring({frame,fps,config:{damping:12}})`;或 anime.js seek 驱动(spring 缓动解析解) |
| **Stiffness / Tension** | 劲度 | 拉向目标的力度,越高越"脆"越快到位 | `config.stiffness`(默认 100):快速卡点 150~200,慵懒 50 |
| **Damping** | 阻尼 | 收敛快慢,越低越弹、震荡越多 | `config.damping`(默认 10):轻过冲 10~14;无过冲 ≥100 或 `overshootClamping:true` |
| **Mass** | 质量 | 元素显得多"重",越大越拖越迟钝 | `config.mass`(默认 1):大标题 1.2~1.5 更有分量,小元素 0.6 |
| **Bounce** | 回弹 | 冲过头再弹回落定,带俏皮感 | 低 damping(8~10)自然过冲;或 interpolate 多断点手写 1.06→0.98→1 |
| **Perceptual duration** | 体感时长 | 弹簧"看起来结束"的时间,比数学收敛早 | `measureSpring()` 量收敛帧;排期按视觉落定点,忽略尾巴微震 |
| **Momentum** | 动量 | 运动带着惯性继续,动作衔接不断劲 | 帧驱动模拟:下一段起始斜率对齐上一段末速(interpolate 断点斜率连续) |
| **Velocity** | 速度 | 每帧位移量与方向,衔接动画时要连续 | 相邻帧差分即速度;交接帧两段曲线值相等、斜率相近即无顿挫 |
| **Interruptible animation** | 可打断动画 | 动画中途被新动作平滑接管而非播完 | 成片语境 = 中途改道:改道帧起新 interpolate,起点取旧曲线当前值 |

## 7. Looping & Ambient Motion · 循环与氛围

| 词条 | 中文名 | 定义 | Remotion 帧驱动配方 |
|---|---|---|---|
| **Marquee** | 跑马灯 | 内容匀速循环滚动的条带 | `x = -(frame*speed) % contentW`,内容渲染两份首尾相接;linear |
| **Loop** | 循环 | 动画重复播放,有限次或无限 | `<Loop durationInFrames={n}>` 组件,或 `frame % n` 归一化 |
| **Alternate (yoyo)** | 往返循环 | 循环时正放再倒放,不跳回起点 | 三角波:`interpolate(frame%(2n),[0,n,2n],[0,1,0])` |
| **Orbit** | 环绕 | 元素绕另一元素连续转圈 | `x=R*cos(ωf), y=R*sin(ωf)`,ω=2π/周期帧数 |
| **Pulse** | 脉动 | 轻微的缩放 / 透明度呼吸,反复提示注意 | `1 + 0.04*Math.sin(frame/fps*2π*0.8)` 驱动 scale 或辉光透明度 |
| **Float** | 漂浮 | 缓慢上下漂移,让静止元素显得活着 | `y = 6*Math.sin(frame/fps*2π/3)` 慢周期正弦;多元素错相位 |
| **Idle animation** | 待机动画 | 元素"闲着"时的微动,防止画面死掉 | 定格 / hold 段叠半幅 Float 或 Pulse;hold 绝不完全静止 |

## 8. Polish & Effects · 质感与细节

| 词条 | 中文名 | 定义 | Remotion 帧驱动配方 |
|---|---|---|---|
| **Blur** | 模糊 | 用模糊柔化元素、做焦点切换或压后景 | `filter:blur(${interpolate(...)}px)`;渲染开销大,大面积慎用长时段 |
| **Clip-path** | 裁切路径 | 把元素裁成某形状,做硬边揭示 / 擦除 | `clipPath:inset(0 ${interpolate(frame,[a,b],[100,0])}% 0 0)` 硬边 wipe |
| **Mask** | 遮罩 | 用形状或渐变控制显隐,比 clip-path 多了软边 | `maskImage:linear-gradient(...)`,渐变端点位置走 interpolate |
| **Before / after slider** | 前后对比擦除 | 分界线扫过、两图对比(成片里自动播不可拖) | 上层图 clip-path inset 右缘 100%→0,分界线加竖条高光 |
| **Line drawing** | 线条自绘 | 路径像被笔描出来一样逐段画出 | SVG `strokeDasharray=L` + `strokeDashoffset=interpolate(frame,[a,b],[L,0])` |
| **Text morph** | 文字变形 | 文案变化时逐字符动画,突出新值 | 逐字符 diff:变化字符旧出新进(位移+fade),错峰 1~2 帧 |
| **Skeleton / Shimmer** | 扫光 | 一道高光掠过表面的光泽感(成片里当强调用) | 45° 渐变条 translateX 从 -100%→200%,linear;单次或循环 |
| **Number ticker** | 数字滚动 | 数字滚着涨到目标值 | `interpolate + Math.round + tabular-nums`;末 8~10 帧 Easing.out 减速落定 |
| **Tabular numbers** | 等宽数字 | 每个数字等宽,跳动时整体不抖 | `fontVariantNumeric:'tabular-nums'`;一切计数 / 计时文本必加 |
| **Typewriter** | 打字机 | 文字一个个字符敲出来 | 显示字符数 = `Math.floor(frame/每字帧数)`;光标闪烁 `frame%30<15` |

## 9. Principles to Know · 通用原则

| 词条 | 中文名 | 定义 | Remotion 帧驱动配方 |
|---|---|---|---|
| **Purposeful animation** | 目的性动效 | 每个动效都要有功能——引导视线、交代关系、给节奏,不为动而动 | 写分镜时,每镜动效字段须能回答"这一下引导观众看哪" |
| **Anticipation** | 预备动作 | 出发前先朝反方向缩一下,预告即将发生的动作 | interpolate 多断点 `[0,4,14]→[0,-8,目标]`:先反向 3~8px 再冲出 |
| **Follow-through** | 跟随缓冲 | 主体停住后,附属部分再多晃两下才落定 | 子元素 spring delay 2~4 帧、damping 更低,比主体晚收敛 |
| **Squash & stretch** | 挤压拉伸 | 用变形传达重量与弹性:落地压扁、高速拉长 | 落点帧 `scaleY 0.92 / scaleX 1.06`,3~4 帧回 1;沿运动轴拉伸 |
| **Perceived performance** | 体感节奏 | 对的动效让内容显得来得更快、更利落 | 关键信息先落定、装饰后到;入场 6~10 帧,退场更短 |
| **Frequency of use** | 高频降调 | 越常出现的动效越要短、越收敛,防观众疲劳 | 正片反复出现的转场 / 字幕入场逐次减帧减幅;一次性大场面才给足 |
| **Spatial consistency** | 空间一致性 | 同一元素跨镜保持身份和位置,观众不丢定位 | 常驻元素(角标 / 进度)坐标全片锁死;跨镜移动要有轨迹不瞬移 |
| **Hardware acceleration** | 硬件加速 | 只动 transform 和 opacity,合成器代价最低 | 动效只写 transform / opacity / filter,不动 width / top;渲染也更快 |
| **Reduced motion** | 减弱动效 | 尊重"减少动态"偏好的无障碍原则 | 成片无此开关;只有做成网页交付时才考虑 |

---

## Out of scope(浏览器交互概念,成片不适用)

以下 3 类共 20 个词条依赖用户输入(滚动 / 悬停 / 拖拽)或浏览器运行时,Remotion 逐帧渲染的成片用不上,只列名备查:

- **Scroll**:Scroll reveal · Scroll-driven animation · Parallax · Page transition · View transition
- **Feedback & Interaction**:Hover effect · Press / Tap feedback · Hold to confirm · Drag · Drag to reorder · Swipe to dismiss · Rubber-banding · Shake / Wiggle · Ripple
- **Performance**:Frame rate (FPS) · Jank · Dropped frame · Compositing · will-change · Layout thrashing

> 成片里若需要类似观感,用主表词条表达:多层景深移动(类 Parallax)写 `Translate(多层差速)`;错误感抖动(类 Shake)写 `Translate(高频小幅正弦,3~5 帧)`。
