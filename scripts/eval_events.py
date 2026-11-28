#!/usr/bin/env python3
"""把音效事件里的 TypeScript 帧号表达式换算成 peak_f / peaks_f。

用法（Python 3.9+ 标准库；Node >=18；esbuild 优先使用项目本地安装）：
  python3 "$SK/scripts/eval_events.py" --proj <proj> work/events.json work/events-eval.json
  python3 "$SK/scripts/eval_events.py" <proj> work/events.json --strict

读取 <proj>/src/data.ts 的 FPS、TOTAL_FRAMES、SEGMENTS，以及
<proj>/src/shots.ts 导出的 SHOTS: {id, from, to}[]。镜头边界可以是表达式，
事件的 start / peak / dur 以及 repeat.every / repeat.count 可以是数字或表达式。
表达式可用 data.ts 的全部命名导出、wordAt（at 的别名）和 Math。
输入为 {"events": [...]} 或事件数组；原字段会保留，新增 start_f、peak_f、
dur_f、peaks_f、shot_ranges 和 evaluation 报告。单条求值失败保留 ERR / NaN；
默认镜头容差为 20 帧，--strict 可令存在问题的结果以退出码 1 结束。
没有输出路径时向 stdout 写 JSON；诊断写 stderr。相对文件路径按项目解析。

供其他脚本导入：evaluate_expressions(project, expressions) 返回
{total, segs, fps, r}，r 保持表达式序列或映射的形状；无需 shots.ts。
evaluate_events(project, source, tolerance=20) 返回上述事件结果，不修改输入。
表达式和项目模块会交由 Node 执行，只处理自己信任的项目文件。
没有本地 esbuild 时使用 npx --yes esbuild，可能首次下载；不会调用付费接口。
"""

import argparse
import copy
import json
import math
import os
import shutil
import subprocess
import sys
import tempfile
from collections.abc import Mapping, Sequence
from pathlib import Path


class EvaluationError(ValueError):
    """项目、输入或 TypeScript 执行不满足求值约定。"""


def _expression(value, label):
    if isinstance(value, bool) or not isinstance(value, (str, int, float)):
        raise EvaluationError(f"{label} 必须是数字或非空 TypeScript 表达式")
    if isinstance(value, (int, float)):
        try:
            finite = math.isfinite(value)
        except OverflowError:
            finite = False
        if not finite:
            raise EvaluationError(f"{label} 必须是有限数字")
    result = str(value).strip()
    if not result:
        raise EvaluationError(f"{label} 不可为空表达式")
    return result


def _expressions(expressions):
    if isinstance(expressions, Mapping):
        if not all(isinstance(key, str) for key in expressions):
            raise EvaluationError("expressions 映射的键必须是字符串")
        keys = list(expressions)
        return [_expression(expressions[key], f"expressions[{key!r}]") for key in keys], keys
    if isinstance(expressions, Sequence) and not isinstance(expressions, (str, bytes, bytearray)):
        return [_expression(value, f"expressions[{i}]") for i, value in enumerate(expressions)], None
    raise EvaluationError("expressions 必须是表达式序列或 {名称: 表达式} 映射，不能为 None")


def _run(command, project, timeout, label):
    try:
        process = subprocess.run(command, cwd=str(project), capture_output=True,
                                 text=True, encoding="utf-8", errors="replace", timeout=timeout)
    except FileNotFoundError as exc:
        raise EvaluationError(f"{label} 不可用：找不到 {command[0]}。请安装 Node >=18 和 esbuild") from exc
    except subprocess.TimeoutExpired as exc:
        raise EvaluationError(f"{label} 超过 {timeout} 秒；请检查表达式或先安装项目本地 esbuild") from exc
    except OSError as exc:
        raise EvaluationError(f"无法运行 {label}：{exc}") from exc
    if process.returncode:
        detail = (process.stderr or process.stdout).strip()[-6000:]
        raise EvaluationError(f"{label} 失败（退出码 {process.returncode}）：\n{detail}")
    return process.stdout


def _evaluate(project, expressions, include_shots=False):
    if project is None:
        raise EvaluationError("project 不可为 None；请传入含 src/data.ts 的项目目录")
    try:
        project = Path(project).expanduser().resolve()
    except (TypeError, ValueError, OSError) as exc:
        raise EvaluationError("project 必须是有效的项目目录路径") from exc
    data_path = project / "src" / "data.ts"
    shots_path = project / "src" / "shots.ts"
    if not data_path.is_file():
        raise EvaluationError(f"项目缺少 src/data.ts：{project}")
    if include_shots and not shots_path.is_file():
        raise EvaluationError(f"项目缺少 src/shots.ts；请导出 SHOTS: {{id, from, to}}[]：{project}")
    values, keys = _expressions(expressions)
    node = shutil.which("node")
    if not node:
        raise EvaluationError("找不到 Node；请安装 Node >=18 后再运行")
    local_esbuild = project / "node_modules" / ".bin" / ("esbuild.cmd" if os.name == "nt" else "esbuild")
    if local_esbuild.is_file():
        compiler = [str(local_esbuild)]
    else:
        npx = shutil.which("npx")
        if not npx:
            raise EvaluationError("项目 node_modules/.bin/esbuild 不存在且找不到 npx；请先安装 esbuild")
        compiler = [npx, "--yes", "esbuild"]

    # --inject 让 data.ts 的全部导出可直接出现在表达式中，也让 esbuild 处理 TS 语法。
    # 命名统一使用专用前缀，避免遮蔽项目中常用的帧号常量。
    lines = [
        f"import * as __eeData from {json.dumps(str(data_path))};",
        "const wordAt = (__eeData as any).wordAt ?? (__eeData as any).at;",
        "const __eeNumber = (__eeFn: () => unknown): number | string => {",
        "  try { const __eeValue = __eeFn(); return typeof __eeValue === 'number' && Number.isFinite(__eeValue)",
        "    ? Math.round(__eeValue) : 'NaN'; }",
        "  catch (__eeError) { return 'ERR ' + (__eeError instanceof Error ? __eeError.message : String(__eeError)); }",
        "};",
        "const __eeResults = [",
    ]
    lines.extend(f"  __eeNumber(() => ({value}))," for value in values)
    lines.extend([
        "];",
        "const __eeResult: any = {",
        "  total: (__eeData as any).TOTAL_FRAMES, fps: (__eeData as any).FPS,",
        "  segs: (__eeData as any).SEGMENTS, r: __eeResults,",
        "};",
    ])
    if include_shots:
        lines.insert(1, f"import {{ SHOTS as __eeShots }} from {json.dumps(str(shots_path))};")
        lines.append("if (!Array.isArray(__eeShots)) throw new Error('shots.ts 的 SHOTS 必须是 {id, from, to}[] 数组');")
        lines.append("__eeResult.shots = __eeShots.map((__eeShot: any) => ({id: __eeShot.id, from: __eeShot.from, to: __eeShot.to}));")
    lines.append("console.log('__MOTION_EVENTS_RESULT__' + JSON.stringify(__eeResult));")
    with tempfile.TemporaryDirectory(prefix="motion-events-") as temporary:
        entry = Path(temporary) / "evaluate.ts"
        output = Path(temporary) / "evaluate.cjs"
        entry.write_text("\n".join(lines) + "\n", encoding="utf-8")
        _run(compiler + [str(entry), "--bundle", "--platform=node", "--format=cjs",
                         f"--inject:{data_path}", f"--outfile={output}", "--log-level=error"],
             project, 120, "esbuild 编译（请检查表达式语法）")
        stdout = _run([node, str(output)], project, 30, "Node 求值")
    marker = "__MOTION_EVENTS_RESULT__"
    payloads = [line[len(marker):] for line in stdout.splitlines() if line.startswith(marker)]
    if not payloads:
        raise EvaluationError("Node 没有返回求值 JSON；请检查项目模块是否提前退出")
    try:
        result = json.loads(payloads[-1])
    except json.JSONDecodeError as exc:
        raise EvaluationError("Node 返回的求值结果不是有效 JSON") from exc
    _validate_timeline(result)
    if keys is not None:
        result["r"] = dict(zip(keys, result["r"]))
    return result


def _integer(value):
    return isinstance(value, int) and not isinstance(value, bool)


def _validate_timeline(result):
    if not _integer(result.get("total")) or result["total"] < 0:
        raise EvaluationError("data.ts 的 TOTAL_FRAMES 必须是非负整数")
    fps = result.get("fps")
    if isinstance(fps, bool) or not isinstance(fps, (int, float)) or not math.isfinite(fps) or fps <= 0:
        raise EvaluationError("data.ts 的 FPS 必须是大于 0 的有限数字")
    if not isinstance(result.get("segs"), list):
        raise EvaluationError("data.ts 必须导出 SEGMENTS: {id, from, frames}[]")
    seen = set()
    for i, segment in enumerate(result["segs"]):
        if not isinstance(segment, dict) or not isinstance(segment.get("id"), str) or not segment["id"]:
            raise EvaluationError(f"SEGMENTS[{i}] 缺少非空字符串 id")
        if segment["id"] in seen:
            raise EvaluationError(f"SEGMENTS id 重复：{segment['id']}")
        seen.add(segment["id"])
        if not _integer(segment.get("from")) or segment["from"] < 0:
            raise EvaluationError(f"SEGMENTS[{i}].from 必须是非负整数")
        if not _integer(segment.get("frames")) or segment["frames"] < 0:
            raise EvaluationError(f"SEGMENTS[{i}].frames 必须是非负整数")


def evaluate_expressions(project, expressions):
    """计算帧号表达式，返回 {total, segs, fps, r}；r 保持输入容器形状。"""
    return _evaluate(project, expressions)


def evaluate_events(project, source, tolerance=20):
    """复制并求值事件源；错误写 evaluation.issues，结构/编译问题抛 EvaluationError。"""
    if not _integer(tolerance) or tolerance < 0:
        raise EvaluationError("tolerance 必须是非负整数帧数")
    if isinstance(source, list):
        result = {"events": copy.deepcopy(source)}
    elif isinstance(source, Mapping):
        result = copy.deepcopy(dict(source))
    else:
        raise EvaluationError("source 必须是 {events: [...]} 或事件数组，不能为 None")
    events = result.get("events")
    if not isinstance(events, list):
        raise EvaluationError("source.events 必须是事件数组")
    expressions, slots = [], []
    for i, event in enumerate(events):
        if not isinstance(event, dict):
            raise EvaluationError(f"events[{i}] 必须是对象")
        for name in ("start", "peak", "dur"):
            value = event.get(name, event.get(f"{name}_f", 0))
            expressions.append(_expression(value, f"events[{i}].{name}"))
            slots.append((i, name))
        repeat = event.get("repeat")
        if repeat is not None:
            if not isinstance(repeat, Mapping) or "every" not in repeat or "count" not in repeat:
                raise EvaluationError(f"events[{i}].repeat 必须包含 every 和 count")
            for name in ("every", "count"):
                expressions.append(_expression(repeat[name], f"events[{i}].repeat.{name}"))
                slots.append((i, f"repeat_{name}"))
    evaluated = _evaluate(project, expressions, include_shots=True)
    shot_ranges = {}
    for i, shot in enumerate(evaluated["shots"]):
        ident = shot.get("id")
        if not isinstance(ident, str) or not ident:
            raise EvaluationError(f"SHOTS[{i}] 缺少非空字符串 id")
        if ident in shot_ranges:
            raise EvaluationError(f"SHOTS id 重复：{ident}")
        if not _integer(shot.get("from")) or not _integer(shot.get("to")) or shot["to"] <= shot["from"]:
            raise EvaluationError(f"SHOTS[{i}] 的 from/to 必须是整数且 to > from")
        shot_ranges[ident] = [shot["from"], shot["to"]]
    for (i, name), value in zip(slots, evaluated["r"]):
        events[i][f"{name}_f"] = value
    issues, flagged = [], set()
    for i, event in enumerate(events):
        errors = []
        for name in ("start", "peak", "dur"):
            if not _integer(event[f"{name}_f"]):
                errors.append(f"{name}: {event[f'{name}_f']}")
        if _integer(event["dur_f"]) and event["dur_f"] < 0:
            errors.append("dur 不可为负数")
        peaks = [event["peak_f"]]
        if event.get("repeat") is not None:
            every, count = event["repeat_every_f"], event["repeat_count_f"]
            if not _integer(every) or every <= 0:
                errors.append(f"repeat.every 必须大于 0：{every}")
            if not _integer(count) or not 1 <= count <= 100000:
                errors.append(f"repeat.count 必须在 1..100000 之间：{count}")
            if _integer(event["peak_f"]) and _integer(every) and every > 0 and _integer(count) and 1 <= count <= 100000:
                peaks = [event["peak_f"] + k * every for k in range(count)]
        event["peaks_f"] = peaks
        shot = event.get("shot")
        shot_range = shot_ranges.get(shot) if isinstance(shot, str) else None
        if shot_range is None:
            errors.append(f"SHOTS 中找不到镜头：{shot!r}")
        elif any(not _integer(peak) or not shot_range[0] - tolerance <= peak < shot_range[1] + tolerance for peak in peaks):
            errors.append(f"peak 超出镜头 [{shot_range[0]}, {shot_range[1]}) 的 ±{tolerance} 帧范围")
        if errors:
            flagged.add(i)
            issues.append({"index": i, "shot": shot, "errors": errors})
    result["shot_ranges"] = shot_ranges
    result["fps"] = evaluated["fps"]
    result["total_frames"] = evaluated["total"]
    result["evaluation"] = {"flagged": len(flagged), "tolerance": tolerance, "issues": issues}
    return result


def _project_file(project, value):
    path = Path(value).expanduser()
    return path if path.is_absolute() else project / path


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("paths", nargs="+", metavar="PATH", help="[项目目录] 事件 JSON [输出 JSON]")
    parser.add_argument("--proj", "--project", dest="project", help="项目目录；省略时可用第一个位置参数或当前目录")
    parser.add_argument("--tolerance", type=int, default=20, help="镜头边界容差帧数（默认 20）")
    parser.add_argument("--strict", action="store_true", help="存在 ERR / NaN / 镜头越界时返回退出码 1")
    parser.add_argument("--quiet", action="store_true", help="省略 stderr 的逐事件诊断")
    args = parser.parse_args(argv)
    paths = list(args.paths)
    if args.project is None and len(paths) >= 2 and Path(paths[0]).expanduser().is_dir():
        project = Path(paths.pop(0)).expanduser().resolve()
    else:
        project = Path(args.project or ".").expanduser().resolve()
    if not 1 <= len(paths) <= 2:
        parser.error("请传入事件 JSON，以及可选的输出 JSON；项目目录也可通过 --proj 指定")
    try:
        source = json.loads(_project_file(project, paths[0]).read_text(encoding="utf-8"))
        result = evaluate_events(project, source, tolerance=args.tolerance)
        payload = json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
        if len(paths) == 2:
            output = _project_file(project, paths[1])
            output.parent.mkdir(parents=True, exist_ok=True)
            output.write_text(payload, encoding="utf-8")
        else:
            sys.stdout.write(payload)
        if not args.quiet:
            flagged = {issue["index"] for issue in result["evaluation"]["issues"]}
            for i, event in enumerate(result["events"]):
                peak = event["peak_f"]
                stamp = f"{peak / result['fps']:.3f}s" if _integer(peak) else "无有效时间"
                print(f"{'!!' if i in flagged else 'OK'} {event.get('shot', '?')} "
                      f"start={event['start_f']} peaks={event['peaks_f']} ({stamp})", file=sys.stderr)
            for issue in result["evaluation"]["issues"]:
                print(f"events[{issue['index']}]: {'; '.join(issue['errors'])}", file=sys.stderr)
            print(f"{len(result['events'])} events, {result['evaluation']['flagged']} flagged", file=sys.stderr)
        return 1 if args.strict and result["evaluation"]["flagged"] else 0
    except (EvaluationError, OSError, json.JSONDecodeError, TypeError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    sys.exit(main())
