#!/usr/bin/env bash
# 整片/片段渲染封装：自动经 queue.sh 排队，默认 concurrency=1、timeout=1800000、gl=angle。
# 用法：bash "$SK/scripts/render.sh" <合成id> [out/render.mp4] [--project <proj>] [Remotion选项…]
# 或：bash "$SK/scripts/render.sh" --project <proj> --composition <id> --output out/final.mp4 --frames=0-449
# 项目默认当前目录；输出、入口、props 等相对路径以项目为基准；SK 默认为本脚本上一级。
# 只使用项目已安装的 Remotion CLI，不通过 npx 自动安装。--dry-run 打印实际命令，不执行。
# --concurrency、--timeout、--gl 可显式覆盖；其余选项原样传给 Remotion CLI。--help 查看全部封装选项。
set -e
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL="${SK:-$(dirname "${HERE}")}"
PROJECT="${PWD}"
COMPOSITION=""
OUTPUT="out/render.mp4"
OUTPUT_SET=0
ENTRY=""
CONCURRENCY=1
TIMEOUT=1800000
GL=angle
DRY_RUN=0
EXTRA=()
help() {
  cat <<'EOF'
整片/片段渲染（自动排队）
用法：bash "$SK/scripts/render.sh" <合成id> [输出文件] [选项]
  或：bash "$SK/scripts/render.sh" --project <proj> --composition <id> --output out/final.mp4
选项：
  --project <proj>          项目目录，默认当前目录
  --composition <id>       合成 id（也可用 --comp）
  --output <文件>          默认 out/render.mp4（也可用 --out）
  --entry <文件>           默认 src/index.ts，其次 src/index.tsx
  --concurrency <整数>     默认 1
  --timeout <毫秒>         默认 1800000
  --gl <模式>              默认 angle
  --dry-run                打印命令，不渲染
  -h, --help               查看帮助
其他选项原样交给 Remotion，例如 --frames=0-449、--scale=0.5、--props=work/props.json。
项目须先 npm install；NODE 可指定 Node 可执行文件，SK 可指定 skill 目录。
EOF
}
need_value() { [ "${#}" -ge 2 ] && [ -n "${2}" ] || { echo "[render] ${1} 缺少值" >&2; exit 2; }; }
while [ "${#}" -gt 0 ]; do
  case "${1}" in
    -h|--help) help; exit 0;;
    --project|--composition|--comp|--output|--out|--entry|--concurrency|--timeout|--gl)
      need_value "${@}"
      key="${1}"; val="${2}"; shift 2
      case "${key}" in
        --project) PROJECT="${val}";; --composition|--comp) COMPOSITION="${val}";;
        --output|--out) OUTPUT="${val}"; OUTPUT_SET=1;; --entry) ENTRY="${val}";;
        --concurrency) CONCURRENCY="${val}";; --timeout) TIMEOUT="${val}";; --gl) GL="${val}";;
      esac;;
    --project=*|--composition=*|--comp=*|--output=*|--out=*|--entry=*|--concurrency=*|--timeout=*|--gl=*)
      key="${1%%=*}"; val="${1#*=}"; shift
      [ -n "${val}" ] || { echo "[render] ${key} 缺少值" >&2; exit 2; }
      case "${key}" in
        --project) PROJECT="${val}";; --composition|--comp) COMPOSITION="${val}";;
        --output|--out) OUTPUT="${val}"; OUTPUT_SET=1;; --entry) ENTRY="${val}";;
        --concurrency) CONCURRENCY="${val}";; --timeout) TIMEOUT="${val}";; --gl) GL="${val}";;
      esac;;
    --dry-run) DRY_RUN=1; shift;;
    --) shift; EXTRA+=("${@}"); break;;
    -*)
      EXTRA+=("${1}")
      # 未知 Remotion 选项也保留空格形式的值；位置参数应放在这些选项之前。
      case "${1}" in *=*) shift;;
        *)
          shift
          if [ "${#}" -gt 0 ]; then
            case "${1}" in -*) :;; *) EXTRA+=("${1}"); shift;; esac
          fi;;
      esac;;
    *)
      if [ -z "${COMPOSITION}" ]; then COMPOSITION="${1}"
      elif [ "${OUTPUT_SET}" = 0 ]; then OUTPUT="${1}"; OUTPUT_SET=1
      else EXTRA+=("${1}"); fi
      shift;;
  esac
done
[ -n "${COMPOSITION}" ] || { echo '[render] 缺合成 id；用 --help 查看用法' >&2; exit 2; }
case "${CONCURRENCY}" in ''|*[!0-9]*|0) echo '[render] --concurrency 必须是正整数' >&2; exit 2;; esac
case "${TIMEOUT}" in ''|*[!0-9]*|0) echo '[render] --timeout 必须是正整数毫秒' >&2; exit 2;; esac
[ -d "${PROJECT}" ] || { echo '[render] 项目目录不存在' >&2; exit 2; }
PROJECT="$(cd "${PROJECT}" && pwd)"
SKILL="$(cd "${SKILL}" && pwd)"
cd "${PROJECT}"
if [ -z "${ENTRY}" ]; then
  if [ -f src/index.ts ]; then ENTRY=src/index.ts; elif [ -f src/index.tsx ]; then ENTRY=src/index.tsx; fi
fi
[ -n "${ENTRY}" ] && [ -f "${ENTRY}" ] || { echo '[render] 找不到入口；用 --entry 指定文件' >&2; exit 2; }
NODE_BIN="${NODE:-node}"
command -v "${NODE_BIN}" >/dev/null 2>&1 || { echo '[render] 找不到 Node ≥ 18' >&2; exit 1; }
CLI="$("${NODE_BIN}" - "${PROJECT}" <<'JS'
const path = require('node:path');
const {createRequire} = require('node:module');
try {
  if (Number(process.versions.node.split('.')[0]) < 18) throw new Error('node');
  const req = createRequire(path.join(process.argv[2], 'package.json'));
  const pkgPath = req.resolve('@remotion/cli/package.json');
  const pkg = req(pkgPath);
  console.log(path.resolve(path.dirname(pkgPath), typeof pkg.bin === 'string' ? pkg.bin : pkg.bin.remotion));
} catch {console.error('[render] 需要 Node ≥ 18 和项目内的 @remotion/cli；请先 npm install'); process.exit(1);}
JS
)"
CMD=("${NODE_BIN}" "${CLI}" render "${ENTRY}" "${COMPOSITION}" "${OUTPUT}" "--concurrency=${CONCURRENCY}" "--timeout=${TIMEOUT}" "--gl=${GL}" "${EXTRA[@]}")
if [ "${DRY_RUN}" = 1 ]; then printf '%q ' bash "${SKILL}/scripts/queue.sh" "${CMD[@]}"; printf '\n'; exit 0; fi
[ -f "${SKILL}/scripts/queue.sh" ] || { echo '[render] 找不到 queue.sh；请正确设置 SK' >&2; exit 1; }
mkdir -p "$(dirname "${OUTPUT}")"
exec bash "${SKILL}/scripts/queue.sh" "${CMD[@]}"
