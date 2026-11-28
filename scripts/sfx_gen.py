#!/usr/bin/env python3
"""ElevenLabs 音效生成：按任务表逐个请求，每条可出 n 个版本，已有文件跳过。

用法：
  python3 scripts/sfx_gen.py work/sfx-jobs.json public/sfx --project <项目目录>
  ELEVENLABS_API_KEY 需预先设为环境变量；不打印、不保存密钥。
任务表格式：
  [{"name":"calendar", "text":"A heavy desk calendar set down on a wooden desk. Dry, close-miked.",
    "sec":0.6, "influence":0.6, "n":2}]

提示词写「材质 + 动作 + 结果」，可加 "Dry, close-miked."。生成后用
sfx_probe.py 检查；裁剪、切头部静音并统一峰值后，按人声校准电平。
相对路径以 --project 为基准，默认当前目录。
"""
import argparse
import json
import math
import os
from pathlib import Path
import sys
import time
import urllib.error
import urllib.request


URL = "https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_192"


def validate_jobs(jobs):
    """先检查整个任务表，避免请求到一半才发现本地格式错误。"""
    if not isinstance(jobs, list):
        raise ValueError("任务表必须是 JSON 数组")
    for index, job in enumerate(jobs, 1):
        if not isinstance(job, dict):
            raise ValueError(f"第 {index} 条任务必须是对象")
        name = job.get("name")
        if not isinstance(name, str) or not name or name in (".", "..") or "/" in name or "\\" in name:
            raise ValueError(f"第 {index} 条任务的 name 必须是不含目录分隔符的文件名")
        if not isinstance(job.get("text"), str) or not job["text"].strip():
            raise ValueError(f"第 {index} 条任务缺少非空 text")
        sec = job.get("sec")
        influence = job.get("influence", 0.6)
        versions = job.get("n", 1)
        if isinstance(sec, bool) or not isinstance(sec, (int, float)) or not math.isfinite(sec) or sec <= 0:
            raise ValueError(f"第 {index} 条任务的 sec 必须是大于 0 的有限数")
        if isinstance(influence, bool) or not isinstance(influence, (int, float)) or not math.isfinite(influence) or not 0 <= influence <= 1:
            raise ValueError(f"第 {index} 条任务的 influence 必须在 0 到 1 之间")
        if isinstance(versions, bool) or not isinstance(versions, int) or versions < 1:
            raise ValueError(f"第 {index} 条任务的 n 必须是正整数")
    return jobs


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("jobs", help="音效任务表 JSON")
    ap.add_argument("output", help="输出目录，文件命名为 name_v1.mp3 等")
    ap.add_argument("--project", "--proj", type=Path, default=Path.cwd(), help="相对路径的项目目录，默认当前目录")
    a = ap.parse_args()
    key = os.environ.get("ELEVENLABS_API_KEY")
    if not key:
        ap.error("缺少环境变量 ELEVENLABS_API_KEY；请先设置密钥后重试")
    root = a.project.expanduser().resolve()
    try:
        with (root / Path(a.jobs).expanduser()).open(encoding="utf-8") as src:
            jobs = validate_jobs(json.load(src))
        out = root / Path(a.output).expanduser()
        out.mkdir(parents=True, exist_ok=True)
    except (OSError, ValueError) as exc:
        # JSON 字段可能包含任意用户文本，仅输出受控的校验提示。
        message = str(exc) if type(exc) is ValueError else type(exc).__name__
        ap.error(f"无法读取任务表或创建输出目录：{message}")
    failures = 0
    for job in jobs:
        for version in range(1, job.get("n", 1) + 1):
            filename = f"{job['name']}_v{version}.mp3"
            path = out / filename
            if path.exists():
                print("skip", path)
                continue
            body = json.dumps({"text": job["text"], "duration_seconds": job["sec"], "prompt_influence": job.get("influence", 0.6)}).encode()
            success = False
            for attempt in range(5):
                req = urllib.request.Request(URL, data=body, headers={"xi-api-key": key, "Content-Type": "application/json"})
                try:
                    with urllib.request.urlopen(req, timeout=120) as response:
                        data = response.read()
                    path.write_bytes(data)
                    print(f"✓ {filename}  {len(data)} bytes", flush=True)
                    success = True
                    break
                except urllib.error.HTTPError as exc:
                    print(f"  {filename} HTTP {exc.code}（第 {attempt + 1}/5 次）", file=sys.stderr, flush=True)
                    if exc.code in (429, 500, 502, 503) and attempt < 4:
                        time.sleep(6 * (attempt + 1))
                        continue
                    break
                except Exception as exc:  # 与源脚本一致：网络抖动等异常逐版本重试
                    print(f"  {filename} {type(exc).__name__}", file=sys.stderr, flush=True)
                    if attempt < 4:
                        time.sleep(5)
            if not success:
                failures += 1
            time.sleep(1.5)
    if failures:
        print(f"{failures} 个版本生成失败；再次运行会跳过已有文件。", file=sys.stderr)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
