# 音效库

讲解视频常用的音效,全部是 48 kHz WAV,峰值归一到 −3 dBFS,切掉了开头的静音。代码里用 `staticFile("library/sfx/<子目录>/<文件>")` 引用。

- **来源**:根目录的 `tick` `riser` `impact` 是 ffmpeg 程序合成的;其余都是用 ElevenLabs 音效生成(sound-generation)做出来的,作者付费账号生成,随本仓库按 MIT 分发。
- 想换成真实采样:去 freesound.org、pixabay.com/sound-effects、mixkit.co 找,同名覆盖即可,调用处不用改。
- 混音器(`scripts/mix.py`)默认找的是 `public/sfx/` 那一组;这里是更大的库,挑好了拷过去,或者在 `sfx_catalog.json` 里写这里的路径。

## 通用(根目录)

| 文件 | 用途 |
|---|---|
| ding.wav | 数字落定/亮点 |
| impact.wav | 低频砸点（定格/大字入场） |
| pop.wav | 元素弹出 |
| riser.wav | 上扬铺垫，结尾压在落点帧 |
| snap.wav | 大字砸入/砸定 |
| swoosh.wav | 转场/幕间过渡 |
| tick.wav | 切换咔哒（闪切类每切一声，可调 playbackRate 升调） |
| woosh_rev.wav | 反向铺垫(登场/draw-on) |

## explainer/ · 讲解片:纸、墨、木、卡片、粉笔、章节、悬疑、环境声

| 文件 | 用途 |
|---|---|
| air-soft-2.wav | 很轻的一口气(第二版) |
| air-soft.wav | 很轻的一口气,柔和过渡 |
| amb-cafe.wav | 户外咖啡座 / 店门口环境声 |
| amb-city.wav | 实拍城市车流环境声(整镜铺底,压低) |
| amb-office.wav | 实拍会议室环境声(低语、翻纸、键盘) |
| amb-rain.wav | 雨夜街头环境声(首尾 0.4 s 等功率交叉淡化,`loop` 无缝;原生成文件末尾自带淡出,直接循环会断 0.4 s) |
| amb-subway.wav | 实拍地铁通道环境声(脚步回声、人声) |
| bills.wav | 一叠钞票甩到桌上 |
| blip.wav | 界面标签点亮(合成) |
| book-drop.wav | 小册子落桌 |
| boom.wav | 片名卡冲击(一段里最响的一下) |
| brush-fill.wav | 毛刷匀速摩擦 1.6 s,配进度条、滑块、描圈(numpy 合成) |
| bubble.wav | 评论气泡冒出来 |
| calendar.wav | 台历落到桌上(纸板闷响 + 线圈) |
| cam-whoosh-long.wav | 长呼啸 0.95 s,配大幅横移、拉远(numpy 合成) |
| cam-whoosh-mid.wav | 中呼啸 0.62 s,配切进下一个画面(numpy 合成) |
| cam-whoosh-push.wav | 推近呼啸 0.7 s,配镜头推近、钻进窗口(numpy 合成) |
| card-slide.wav | 卡片在桌上滑过(备用, 为控密度没用上) |
| card-tap-2.wav | 卡片轻敲(第二版) |
| card-tap-3.wav | 卡片轻敲(第三版) |
| card-tap.wav | 卡片轻敲桌面 |
| chain-drop.wav | 钢链拉过 / 落在东西上 |
| chalk-curve.wav | 粉笔长弧线:描大问号、画圈 |
| chalk-scribble.wav | 粉笔来回涂:涂掉 |
| chalk-short.wav | 粉笔一笔(比 chalk.wav 细):第二处关键句 / 反白色块 |
| chalk-strike.wav | 粉笔快速一划:划掉 |
| chalk-write.wav | 粉笔写字(几笔) |
| chalk.wav | 划词类:荧光笔扫词、红圈圈词、红线划掉、文字色块铺底(粉笔划过一笔,连贯无尖音) |
| chap-hit.wav | 换章:气流推上来收一声软鼓 |
| chap-page-1.wav | 换章:厚纸页快速翻过,收一声闷响 |
| chap-page-2.wav | 换章翻页(第二版) |
| chap-swell.wav | 换章:暖气流慢慢涌起 |
| chapter-mark.wav | 章节锚点:亮的短玻璃音 + 尾巴 |
| click.wav | 点击(按钮 / Tab) |
| clippings.wav | 几张剪报先后落桌 |
| coins-drop.wav | 一摞硬币砸到桌上 |
| curtain-hit.wav | 落幕重击(定音鼓 + 低频 + 长混响尾,全片一次) |
| cute-pop.wav | 卡通角色冒头 |
| darkrush.wav | 抽空:低频呼啸 + 空气声(全片最重的一次反转后,配乐停下时用) |
| data-hit.wav | 大数字砸定:低频闷击 + 数码咔哒(合成) |
| ding.wav | 数字落定/亮点 |
| dive.wav | 镜头冲进屏幕的上扬呼啸,峰在末尾(合成) |
| drop.wav | 巨字砸下(低频冲击 + 下扫尾) |
| envelope-drop.wav | 火漆信封落桌 |
| envelope-slide.wav | 厚信封在桌上滑进来 |
| erase.wav | 格子逐个消失:七个下行小音,每 2 帧一个(合成) |
| felt-tap.wav | 毛毡轻拍,配列表末项、窗口进来、整摞合上 |
| flicker.wav | 灯管闪烁 |
| glitch.wav | 短促的数字故障声 |
| globe.wav | 空心地球仪落桌 |
| gray-out.wav | 画面置灰时的一声收 |
| heartbeat.wav | 心跳,配悬念 |
| ink-press.wav | 印版压墨在厚纸上一按 |
| ink-roll.wav | 墨辊在纸上滚过一下 |
| jet.wav | 客机飞过(多普勒) |
| keycap-snap.wav | 键帽咔嗒卡上 |
| keys-jingle.wav | 一串钥匙悬空轻晃(无撞击) |
| label.wav | 纸质小签按在纸上(日期签) |
| laptop-set.wav | 笔记本放到桌上 |
| laptop.wav | 笔记本滑进来停住(峰 = 停住) |
| lid-close.wav | 合上笔记本盖(峰 = 扣上) |
| like.wav | 点赞变红(双音「噗噗」) |
| magnifier.wav | 放大镜在纸上滑进来停住 |
| metal-stamp.wav | 金属章压下 |
| notepad-drop.wav | 线圈本落桌 |
| notify.wav | 手机通知两声轻响(合成,不像任何品牌提示音) |
| padlock.wav | 挂锁落下合上(金属咔哒) |
| paper-touch-2.wav | 一小摞软纸轻放 |
| paper-touch.wav | 一张厚纸轻放在木桌上 |
| paper.wav | 纸质道具落桌(票、价签、剪报落定) |
| paperbag.wav | 牛皮纸袋放下 |
| paperfly.wav | 剪报从画外甩进来、啪地落定(峰 = 落定) |
| paperstack.wav | 一叠文稿落桌 |
| passby.wav | 整组穿出镜头的呼啸,比 swish 低、宽(合成) |
| pen-line.wav | 钢笔在纸上画一条连续的线 |
| pen-set.wav | 钢笔放到桌上 |
| pen-tick.wav | 钢笔打勾 / 画问号(两下) |
| phone-buzz.wav | 手机来电震两下 |
| phone-set.wav | 手机放到桌上 |
| phone-slide.wav | 手机在桌上滑进来停住(峰 = 停住) |
| pixel-morph.wav | 图形碎成像素再聚成新形状 |
| plate-set.wav | 瓷盘放到桌上 |
| pop.wav | 元素弹出 |
| pricetag.wav | 小纸价签落下(三连逐次升调) |
| riser.wav | 上扬铺垫，结尾压在落点帧 |
| rotary-set.wav | 复古座机放下,铃轻响一下 |
| rubber-stamp.wav | 橡皮图章盖下 |
| scan-soft.wav | 很轻的一次扫描掠过 |
| screen-tap.wav | 手指点一下屏幕 |
| server.wav | 金属机箱放到桌上 |
| sign-on.wav | 签名笔落纸 |
| slice.wav | 刀片划开纸:一刀分开 |
| slide.wav | 纸条滑入 |
| soft-thud-2.wav | 柔和闷响(第二版) |
| soft-thud.wav | 柔和的闷响落定 |
| spot-on.wav | 聚光灯打开 |
| sticker.wav | 贴纸拍上去 |
| strip-1.wav | 撕一条胶带 / 纸条 |
| strip-2.wav | 撕纸条(第二版) |
| strip-3.wav | 撕纸条(第三版) |
| sus-drone.wav | 悬疑底:低沉持续音 |
| sus-hit-2.wav | 悬疑重击(第二版) |
| sus-hit.wav | 悬疑重击 |
| sus-swell.wav | 悬疑:慢慢涌起 |
| swish.wav | 细呼啸(合成:带通噪声 1.4k→4.8k→2.4k);横移入场、整组退场、穿出镜头 |
| tear-2.wav | 撕纸(第二版) |
| tear-3.wav | 撕纸(第三版) |
| tear.wav | 撕掉一页台历(时间线翻页) |
| tick-clock.wav | 钟表滴答 |
| tick.wav | 切换咔哒（闪切类每切一声，可调 playbackRate 升调） |
| ticket.wav | 硬卡 / 烫金券弹到桌上 |
| tin.wav | 铁皮玩具落桌,咔啦一下 |
| token-split.wav | 纸条裂成几小块(切词元) |
| type-cascade.wav | 木活字一个个落桌(英文字标逐字母落下) |
| typing.wav | 打字 |
| ui-start.wav | 界面进入「开始工作」:上行两音(合成) |
| wallet-drop.wav | 皮钱包落桌 |
| whoosh.wav | 镜头横移 / 转场 |
| win-close.wav | 模糊关窗 / 掉出画面:往下收 + 轻落点 |
| win-drop.wav | 录像窗揭开 / 面板落下:下行 + 轻落定 |
| win-open.wav | 窗口从 Dock 长出 / 拉开序幕:中低频气流慢升 + 很轻的暖音 |
| wood-knock.wav | 轻敲空心木块,配字浮上来、步骤落定 |

## ui/ · 产品界面:点击、弹出、通知

| 文件 | 用途 |
|---|---|
| bounce.wav | 光球落地弹跳 |
| check.wav | 勾选完成 / 复制成功 |
| click.wav | 点击(按钮 / Tab) |
| collapse.wav | 面板收起 |
| ding.wav | 数字落定/亮点 |
| drop_hit.wav | 大炸点:低频冲击 + 玻璃余音(面板落下 / 收尾重拍) |
| hero_rise.wav | 开场上扬风声 |
| lift.wav | 长按浮起 |
| lock.wav | 锁扣合上 |
| notch_tick.wav | 清脆水晶轻响(撞回刘海、点亮) |
| orb_birth.wav | 光的蓄起(峰值在 0.46s) |
| place.wav | 拖动落定 |
| sparkle.wav | 闪光点缀 |
| spawn.wav | 元素弹出 / 卡片落下 |
| swallow.wav | 反向吸入(峰值在 0.35s,提前挂) |
| typing.wav | 打字 |
| whoosh.wav | 镜头横移 / 转场 |

## vlog/ · 实景

| 文件 | 用途 |
|---|---|
| elevator-ding.wav | 电梯到达提示音(进办公楼 / 换楼层) |
| glass-door.wav | 推开玻璃大门,门把咔哒 + 气流 |
| office-exterior.wav | 办公楼外景的环境底(风、远处车流; 片头总部外景定场用,2026-11-25 加) |
| office-lobby.wav | 办公楼大堂的环境底(空间混响、远处人声脚步; 生成过没用上) |
| paper-shuffle.wav | 两张纸对齐在桌上磕一下(签合同、翻资料) |
| sizzle.wav | 火锅翻滚沸腾(吃饭段落的环境底) |
