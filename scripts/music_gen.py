#!/usr/bin/env python3
"""ElevenLabs 作曲：composition_plan JSON → MP3；密钥仅从环境变量读取。

用法：
  python3 scripts/music_gen.py work/music.plan.json public/music/main.mp3 --project <项目目录>
  ELEVENLABS_API_KEY 需预先设为环境变量；不打印、不保存密钥。

生成结果可能不遵守段落时长或节拍。拿到后先用 bands.py 看分频段结构，
再按画面切点剪拼。相对路径以 --project 为基准，默认当前目录。
"""
import argparse
import json
import os
from pathlib import Path
import sys
import time
import urllib.error
import urllib.request


URL = "https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("plan", help="作曲计划 JSON，原样传给 composition_plan 接口")
    ap.add_argument("output", help="输出 MP3 路径")
    ap.add_argument("--project", "--proj", type=Path, default=Path.cwd(), help="相对路径的项目目录，默认当前目录")
    a = ap.parse_args()
    key = os.environ.get("ELEVENLABS_API_KEY")
    if not key:
        ap.error("缺少环境变量 ELEVENLABS_API_KEY；请先设置密钥后重试")
    root = a.project.expanduser().resolve()
    plan = root / Path(a.plan).expanduser()
    output = root / Path(a.output).expanduser()
    try:
        with plan.open(encoding="utf-8") as src:
            body = json.dumps(json.load(src)).encode()
        output.parent.mkdir(parents=True, exist_ok=True)
    except (OSError, ValueError) as exc:
        ap.error(f"无法读取计划或创建输出目录：{type(exc).__name__}")
    for attempt in range(4):
        req = urllib.request.Request(URL, data=body, headers={"xi-api-key": key, "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=600) as response:
                data = response.read()
            output.write_bytes(data)
            print(f"✓ {output} {len(data)} bytes")
            return 0
        except urllib.error.HTTPError as exc:
            # 不回显服务端响应体，避免服务端将请求密钥带回错误信息。
            print(f"HTTP {exc.code}（第 {attempt + 1}/4 次）", file=sys.stderr, flush=True)
            if exc.code in (429, 500, 502, 503) and attempt < 3:
                time.sleep(15 * (attempt + 1))
                continue
            break
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            print(f"生成或写入失败：{type(exc).__name__}", file=sys.stderr)
            break
    print("作曲失败，未得到可用输出。", file=sys.stderr)
    return 1


if __name__ == "__main__":
    sys.exit(main())
