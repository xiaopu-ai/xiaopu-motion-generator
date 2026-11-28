# 人声和时间线

> 声音一定,每个字落在第几帧就定了;后面所有的画面、字幕、音效都跟着声音走。所以人声要在画面之前定死。

## 1. TTS(Fish Audio)

```bash
export FISH_API_KEY=…  FISH_VOICE_ID=…     # 你自己的音色:在 Fish 上克隆或从公开库挑(排除名人和真人克隆)
bash "$SK/scripts/queue.sh" python3 "$SK/scripts/tts.py" --proj <proj> --voice "$FISH_VOICE_ID" --check
```

- `segments.json`:`[{"id": "s01", "text": "送 TTS 的读法", "display": "字幕写法"}, …]`;可选 `"voice"`(这段换音色,引用 AI / 角色原话时用)、`"speed"`。
- 产物在 `<proj>/public/voice/`:`<id>.mp3`(去头尾静音、压长停顿、倍速)、`TIMECODES.md`(每段秒数、帧数、语速)、`check/<id>.scribe.json`(逐字时间码)。原始返回缓存在 `raw/`,文本没改的段不重复调用、不重复扣费;改了哪段只重合成哪段(`--only s03`)。
- 倍速全片一个值。默认让模型自己说快(`--native-speed`,改速度要重新合成);`--post-speed` 改成原速合成、后期变速不变调(改速度不用重新扣费)。收尾句不要单独放慢太多,会听着像骤降。抑扬顿挫靠稿子里的语气指示(中文写在方括号里,放在要管的那几个字前面,例 `[像跟朋友聊天一样,自然地讲]`)和句前停顿。
- 合成参数的推荐值见 `scripts/tts.py --help`。

## 2. 🔴 校验(一步都不跳)

同一句话每次合出来的读音都不一样,所以靠量,不靠「这次应该对」。

1. **逐字比对**(`--check`):Scribe 转写和原文逐段比,读错的字列出来;同音字、识别器的误差可以忽略。
2. **英文词单独切出来识别**:`scripts/en_check.py`(整句识别会靠上下文把念歪的词猜对)。
3. **声调要量**(转写只出字,听不出声调):`scripts/tone_check.py` 量标题词、反复出现的专名。
4. **读错的段重抽,一次合三遍挑一遍**:`--only <id> --force`;三遍都不对就改句式。
5. **最后人耳**:最长的一段、含数字和英文的段,请用户听一遍。语气、重音机器查不出来。

## 3. 用户自己录

- 原声照用,只做降噪和响度处理。
- 按段切开,按段 id 命名并转成 `public/voice/<段id>.mp3`(模板按这个名字找);`python3 $SK/scripts/duration.py <音频…>` 量时长,写成 `TIMECODES.md` 的格式;`python3 $SK/scripts/transcribe.py <音频>` 转写拿逐字时间码(ElevenLabs Scribe),专有名词用 `--keyterms` 提前告诉它。
- 露脸段:用户照着稿子录画面。如果全片人声用 TTS、露脸只录画面,露脸那几句让用户跟着 TTS 念,嘴型再对到 TTS 上。

## 4. 字幕和时间线

```bash
python3 $SK/scripts/cues.py --proj <proj>                                # → <proj>/src/cues.json
python3 $SK/scripts/timeline.py <proj> --order "s01,s02,P,s03,P60,s04" [--gap 3] [--pause 45] [--tail 30]
```

- 字幕:一条 = 一个分句,不带句末标点,不折行;长的按词边界拆(不拆开专名,不断在「的、了」前面);太短的并进下一条。
- `--order`:段的播放顺序。`P` = 留给画面亮相的停顿(默认 `--pause` 帧),`P60` = 指定帧数;相邻两段之间是 `--gap` 帧;`--tail` = 最后一个字之后留的帧数(收尾和弦落完)。
- 停顿跟结构走:同一段里不加;段落交界 10–15 帧;转折 18–20;揭晓之后约 30;幕间 2–3 秒。≥ 1 秒的停顿就是配乐的呼吸点。
- 产物 `src/data.ts`:`SEGMENTS`、`CUES`、`segFrom(id)`、`at(seg, "某个词")`(按字幕字数插值估出这个词开始念的帧,误差约 ±3 帧);`src/words.ts`:每句逐字帧号(有逐字时间码时才有)。要卡准某个字用 `src/wordAt.ts` 的 `wordAt(seg, "某个词")`(读 words.ts,没有时退回 at())。画面代码只用这些函数取帧,不手写帧号。
- 改了人声或停顿:重跑 `cues.py` → `timeline.py`,画面跟着自动对齐。时间线中间要加长一段而画面已经做好时,不要逐个改帧号:做一张「成片帧 ↔ 原帧」的换算表,用 `<Freeze frame>` 把原帧喂给各镜。
