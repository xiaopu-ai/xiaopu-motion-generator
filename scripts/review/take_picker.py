#!/usr/bin/env python3
"""生成人声 / 配乐候选试听页，并把选择和意见写入本地 feedback.json。

用法：python3 scripts/review/take_picker.py <输出目录> <候选.json> [<候选目录1> <候选目录2> ...] [--kind voice|music]
目录模式：候选.json 为 [{"id":"s01","display":"示例句子","word":"示例"}]；
  第 N 个目录内放 <id>~kN.mp3 / .wav 等文件，也接受 <id>.wav（目录可有空格）。
显式模式：{"rows":[{"id":"m01","display":"开场配乐","takes":[
  {"id":"k1","label":"轻快","src":"music/one.wav"},{"id":"k2","label":"沉静","src":"music/two.wav"}]}]}
  src 相对于候选.json 所在目录，也可传绝对路径；音频复制到输出目录 a/，页面无外部依赖。
--serve 直接起本地服务；或 python3 scripts/review/serve_local.py <输出目录> --port 8766。
产物：index.html、takes.json（id 与候选对应表）、a/；用户选择写同目录 feedback.json：
  {"s01":{"shot":"s01","status":"k1"或"none","note":"意见","updatedAt":"..."}}。
键盘：↑/↓ 换行，1–9 播候选，回车选正在播放的候选，0 = 都不合适；每次只播放一个音频。
"""
import argparse
import html
import json
import os
from pathlib import Path
import re
import shutil
import sys

EXTENSIONS = (".mp3", ".wav", ".m4a", ".aac", ".ogg", ".opus", ".flac")


def valid_id(value, context):
    value = str(value)
    if not re.fullmatch(r"[\w.-]{1,64}", value) or value in ("none", "_all") or value.startswith("__"):
        raise ValueError(f"{context} id 无效：{value!r}")
    return value


def prepare(source, directories, out):
    source = Path(source).resolve()
    doc = json.loads(source.read_text(encoding="utf-8"))
    cfg = doc if isinstance(doc, dict) else {}
    lines = cfg.get("rows", cfg.get("lines")) if isinstance(doc, dict) else doc
    if not isinstance(lines, list) or not lines:
        raise ValueError("候选 JSON 需要非空 rows 数组")
    rows, seen = [], set()
    for line in lines:
        if not isinstance(line, dict):
            raise ValueError("每一行候选必须是对象")
        sid = valid_id(line.get("id", ""), "行")
        if sid in seen:
            raise ValueError(f"行 id 重复：{sid}")
        seen.add(sid)
        display = str(line.get("display", line.get("text", sid)))
        escaped = html.escape(display)
        if line.get("word"):
            escaped = escaped.replace(html.escape(str(line["word"])), "<b>" + html.escape(str(line["word"])) + "</b>")
        candidates = line.get("takes")
        if candidates is None:
            candidates = []
            for number, directory in enumerate(directories, 1):
                directory = Path(directory).resolve()
                match = next((directory / name for stem in (f"{sid}~k{number}", sid)
                              for extension in EXTENSIONS for name in (stem + extension,)
                              if (directory / name).is_file()), None)
                if match:
                    candidates.append({"id": f"k{number}", "label": f"候选 {number}", "src": str(match)})
                else:
                    print(f"⚠ {sid} 在第 {number} 个候选目录中没有音频", file=sys.stderr)
        if not isinstance(candidates, list) or not candidates:
            raise ValueError(f"{sid} 没有可试听的候选；提供 takes 或候选目录")
        takes, take_ids = [], set()
        for number, candidate in enumerate(candidates, 1):
            if not isinstance(candidate, dict):
                raise ValueError(f"{sid} 的候选必须是对象")
            key = valid_id(candidate.get("id", candidate.get("k", f"k{number}")), "候选")
            if key in take_ids:
                raise ValueError(f"{sid} 的候选 id 重复：{key}")
            take_ids.add(key)
            src = Path(str(candidate.get("src", "")))
            src = (source.parent / src).resolve() if not src.is_absolute() else src.resolve()
            if src.suffix.lower() not in EXTENSIONS or not src.is_file():
                raise ValueError(f"{sid}/{key} 音频不存在或扩展名不支持：{src.name}")
            target = out / "a" / f"{sid}--{key}{src.suffix.lower()}"
            takes.append({"id": key, "k": key, "label": str(candidate.get("label", key)),
                          "src": "a/" + target.name, "file": src.name, "_source": src, "_target": target})
        rows.append({"id": sid, "display": display, "html": escaped, "takes": takes})
    # 先完整验证输入，再复制文件，避免错误输入留下半个候选页。
    (out / "a").mkdir(parents=True, exist_ok=True)
    for row in rows:
        for take in row["takes"]:
            src, target = take.pop("_source"), take.pop("_target")
            if src != target.resolve():
                shutil.copyfile(src, target)
    return cfg, rows


PAGE = r'''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>__TITLE__</title><style>
:root{color-scheme:light dark;--bg:#f4f4f6;--card:#fff;--ink:#202124;--sub:#666;--line:#ddd;--accent:#1673df;--ok:#19854a}
@media(prefers-color-scheme:dark){:root{--bg:#101012;--card:#202024;--ink:#eee;--sub:#aaa;--line:#444;--accent:#5ca9ff;--ok:#54bd80}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,sans-serif}
header{position:sticky;top:0;z-index:2;display:flex;gap:20px;align-items:center;padding:16px 24px;background:var(--card);border-bottom:1px solid var(--line)}h1{font-size:20px;margin:0}#progress{color:var(--sub)}
main,.help{max-width:1200px;margin:auto;padding:18px 24px}.help{color:var(--sub);font-size:14px;padding-bottom:0}.row{background:var(--card);border:2px solid transparent;border-radius:16px;padding:20px;margin-bottom:20px}.row.current{border-color:var(--accent)}.heading{display:flex;gap:14px;align-items:baseline}.id{font:13px ui-monospace,monospace;color:var(--sub)}.line{font-size:20px;overflow-wrap:anywhere}.line b{color:var(--accent)}
.takes{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin:16px 0}.take{padding:14px;border:1px solid var(--line);border-radius:12px}.take.selected{border:2px solid var(--ok);padding:13px}.take h2{font-size:15px;margin:0 0 10px;overflow-wrap:anywhere}audio{width:100%;max-width:100%}button{cursor:pointer;border:1px solid var(--line);border-radius:8px;padding:8px 14px;background:var(--card);color:var(--ink);font:inherit}button.selected{background:var(--ok);color:#fff;border-color:var(--ok)}.pick{margin-top:10px}textarea{display:block;width:100%;min-height:70px;padding:10px;border:1px solid var(--line);border-radius:8px;font:inherit;background:var(--bg);color:var(--ink);resize:vertical;margin-top:12px}.saved{font-size:13px;color:var(--sub);margin-left:12px}.error{color:#c43d33}#toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:10px 18px;border-radius:12px;display:none}button:focus-visible,audio:focus-visible,textarea:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
</style></head><body><header><h1>__TITLE__</h1><span id="progress" aria-live="polite"></span></header>
<p class="help">并排试听候选，点「选这条」保存；↑/↓ 换行，1–9 播放，回车选当前播放的候选，0 都不合适。选择和意见由本地服务写入 feedback.json。</p>
<main id="rows"></main><div id="toast" role="status" aria-live="polite"></div><script>
const ROWS=__ROWS__;
let current=0,playing=null,feedback={};
const nodes=[],audios=[],timers=new Map(),revisions=new Map(),writes=new Map();
const byId=id=>document.getElementById(id);
function toast(message){const t=byId('toast');t.textContent=message;t.style.display='block';clearTimeout(t._timer);t._timer=setTimeout(()=>t.style.display='none',2200);}
function focusRow(i,scroll=false){current=Math.max(0,Math.min(ROWS.length-1,i));nodes.forEach((n,k)=>n.classList.toggle('current',k===current));if(scroll)nodes[current].scrollIntoView({block:'center',behavior:'smooth'});}
function paint(){ROWS.forEach((row,i)=>{const status=feedback[row.id]?.status||'';nodes[i].querySelectorAll('[data-take]').forEach(b=>{const selected=b.dataset.take===status;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));if(b.closest('.take'))b.closest('.take').classList.toggle('selected',selected);});});byId('progress').textContent=ROWS.filter(r=>feedback[r.id]?.status).length+' / '+ROWS.length+' 已选';}
async function save(i,status){
  const row=ROWS[i],note=nodes[i].querySelector('textarea').value,old=feedback[row.id]||{};
  const body={status:status??old.status??'',note,updatedAt:new Date().toISOString()};
  const revision=(revisions.get(row.id)||0)+1;revisions.set(row.id,revision);
  feedback[row.id]=body;paint();
  const saved=nodes[i].querySelector('.saved');saved.textContent='保存中…';saved.classList.remove('error');
  const request=(writes.get(row.id)||Promise.resolve()).catch(()=>{}).then(async()=>{
    const response=await fetch('/api/feedback/'+encodeURIComponent(row.id),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(!response.ok)throw new Error('HTTP '+response.status);
  });
  writes.set(row.id,request);
  try{await request;if(revisions.get(row.id)!==revision)return;saved.textContent='已保存';}
  catch(e){if(revisions.get(row.id)!==revision)return;saved.textContent='保存失败，请确认本地服务已启动';saved.classList.add('error');toast('未保存：'+e.message);}
  finally{if(writes.get(row.id)===request)writes.delete(row.id);}
}
function choose(i,key){clearTimeout(timers.get(i));focusRow(i);audios.flat().forEach(a=>a.pause());save(i,key);}
function play(i,j){focusRow(i,true);const audio=audios[i][j];if(!audio)return;audio.currentTime=0;audio.play().catch(e=>toast('音频无法播放：'+e.message));}
ROWS.forEach((row,i)=>{const section=document.createElement('section');section.className='row';section.id='row-'+i;const heading=document.createElement('div');heading.className='heading';const id=document.createElement('span');id.className='id';id.textContent=row.id;const line=document.createElement('div');line.className='line';line.innerHTML=row.html;heading.append(id,line);section.append(heading);const takes=document.createElement('div');takes.className='takes';audios[i]=[];row.takes.forEach((take,j)=>{const box=document.createElement('div');box.className='take';const title=document.createElement('h2');title.textContent=(j+1)+'. '+take.label;const audio=document.createElement('audio');audio.controls=true;audio.preload='metadata';audio.src=take.src;audio.setAttribute('aria-label',row.id+' '+take.label);audios[i].push(audio);audio.addEventListener('play',()=>{audios.flat().forEach(other=>{if(other!==audio)other.pause();});playing={i,j};focusRow(i);});audio.addEventListener('error',()=>toast(row.id+' '+take.label+' 无法播放'));const button=document.createElement('button');button.type='button';button.className='pick';button.dataset.take=take.id;button.textContent='选这条';button.onclick=()=>choose(i,take.id);box.append(title,audio,button);takes.append(box);});section.append(takes);const none=document.createElement('button');none.type='button';none.dataset.take='none';none.textContent='都不合适';none.onclick=()=>choose(i,'none');const saved=document.createElement('span');saved.className='saved';saved.setAttribute('aria-live','polite');const note=document.createElement('textarea');note.placeholder='意见（自动保存）';note.maxLength=32000;note.setAttribute('aria-label',row.id+' 意见');note.addEventListener('input',()=>{clearTimeout(timers.get(i));timers.set(i,setTimeout(()=>save(i),500));});note.addEventListener('blur',()=>{clearTimeout(timers.get(i));save(i);});section.append(none,saved,note);section.addEventListener('pointerdown',()=>focusRow(i));nodes.push(section);byId('rows').append(section);});
document.addEventListener('keydown',event=>{if(['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName))return;if(event.key==='ArrowDown'){event.preventDefault();focusRow(current+1,true);}else if(event.key==='ArrowUp'){event.preventDefault();focusRow(current-1,true);}else if(/^[1-9]$/.test(event.key)){event.preventDefault();play(current,Number(event.key)-1);}else if(event.key==='Enter'&&playing&&event.target.tagName!=='BUTTON'){event.preventDefault();choose(playing.i,ROWS[playing.i].takes[playing.j].id);}else if(event.key==='0'){event.preventDefault();choose(current,'none');}});
async function init(){try{const response=await fetch('/api/feedback',{cache:'no-store'});if(!response.ok)throw new Error('HTTP '+response.status);const loaded=await response.json();ROWS.forEach((row,i)=>{if(!revisions.has(row.id)){feedback[row.id]=loaded[row.id]||{};nodes[i].querySelector('textarea').value=feedback[row.id]?.note||'';}});}catch(e){toast('请用 serve_local.py 启动页面，选择才能写入文件');}paint();focusRow(0);}init();
</script></body></html>'''


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("out", help="试听页输出目录")
    ap.add_argument("manifest", help="句子 / 曲目候选 JSON")
    ap.add_argument("directories", nargs="*", help="按顺序提供候选音频目录")
    ap.add_argument("--title", help="页面标题")
    ap.add_argument("--kind", choices=("voice", "music"), default="voice", help="候选类型，只影响默认标题")
    ap.add_argument("--serve", action="store_true", help="生成后前台启动本地服务")
    ap.add_argument("--port", type=int, default=8766, help="本地端口")
    args = ap.parse_args()
    try:
        out = Path(args.out).resolve()
        cfg, rows = prepare(args.manifest, args.directories, out)
        title = args.title or cfg.get("title") or ("配乐候选试听" if args.kind == "music" else "人声候选试听")
        page = PAGE.replace("__TITLE__", html.escape(str(title)))
        page = page.replace("__ROWS__", json.dumps(rows, ensure_ascii=False).replace("</", "<\\/"))
        (out / "index.html").write_text(page, encoding="utf-8")
        (out / "takes.json").write_text(json.dumps({"kind": args.kind, "title": title, "rows": rows}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"✓ {out / 'index.html'}：{len(rows)} 行，{sum(len(row['takes']) for row in rows)} 条候选")
        print(f"候选对应表：{out / 'takes.json'}；选择：{out / 'feedback.json'}")
        command = [sys.executable, str(Path(__file__).with_name("serve_local.py")), str(out), "--port", str(args.port)]
        print("服务：" + " ".join(command))
        if args.serve:
            os.execv(sys.executable, command)
    except (ValueError, OSError) as exc:
        ap.exit(1, f"错误：{exc}\n")


if __name__ == "__main__":
    main()
