#!/usr/bin/env bash
# 环境自检：Node ≥18、ffmpeg/libx264、Python ≥3.9+numpy/Pillow/jieba、esbuild、Remotion/Chrome 启动。
# 用法：bash "$SK/scripts/doctor.sh" [<proj>]；或 --project <proj> [--browser-executable <Chrome文件>]
# 不给项目时优先当前目录的 package.json，否则查 skill 的 template；SK 默认为本脚本上一级。
# 产物：逐项 ✓ / ✗ / ⚠；缺必需项退出1，用法错误退出2。cv2、ffprobe和密钥为可选项。
# NODE / PYTHON / FFMPEG / FFPROBE 可指定可执行文件；CHROME_EXECUTABLE 可指定已安装的浏览器。
# 仅检查 FISH_API_KEY / ELEVENLABS_API_KEY 有/没有；绝不打印值、读写 .env 或调用付费接口。
# 浏览器仅检查本地安装，缺 Chrome 时不自动下载。--skip-browser 可暂跳启动，仍检查 Remotion 依赖。
set -u
HERE="$(cd "$(dirname "${0}")" && pwd)"
SKILL="${SK:-$(dirname "${HERE}")}"
PROJ=""
BROWSER="${CHROME_EXECUTABLE:-}"
SKIP_BROWSER=0
fail=0
help() {
  cat <<'EOF'
xiaopu-motion-generator 环境自检
用法：bash "$SK/scripts/doctor.sh" [<proj>] [选项]
  --project <proj>                检查项目，默认当前工程，否则查 skill/template
  --browser-executable <Chrome>   使用指定的本地浏览器（也可设 CHROME_EXECUTABLE）
  --skip-browser                  跳过 Chrome 启动，仍检查 Remotion 依赖
  -h, --help                     查看帮助
必需：Node ≥18、ffmpeg+libx264、Python ≥3.9+numpy/Pillow/jieba、esbuild、Remotion。
完整检查还会实际启动 Chrome（gl=angle）；不会下载浏览器、读取 .env 或调用生成接口。
可选：cv2、ffprobe、yt-dlp、FISH_API_KEY、ELEVENLABS_API_KEY、防休眠工具。
NODE / PYTHON / FFMPEG / FFPROBE 可指定可执行文件；SK 指定 skill 目录。
EOF
}
ok() { printf '  ✓ %s\n' "${*}"; }
bad() { printf '  ✗ %s\n' "${*}"; fail=1; }
note() { printf '  ⚠ %s\n' "${*}"; }
while [ "${#}" -gt 0 ]; do
  case "${1}" in
    -h|--help) help; exit 0;;
    --project|--browser-executable)
      if [ "${#}" -lt 2 ] || [ -z "${2}" ]; then echo "${1} 缺少值" >&2; exit 2; fi
      case "${1}" in --project) PROJ="${2}";; *) BROWSER="${2}";; esac; shift 2;;
    --project=*) PROJ="${1#*=}"; shift;;
    --browser-executable=*) BROWSER="${1#*=}"; shift;;
    --skip-browser) SKIP_BROWSER=1; shift;;
    -*) echo "未知选项：${1}（用 --help 查看用法）" >&2; exit 2;;
    *) if [ -n "${PROJ}" ]; then echo '只能指定一个项目目录' >&2; exit 2; fi; PROJ="${1}"; shift;;
  esac
done
if [ -z "${PROJ}" ]; then
  if [ -f package.json ]; then PROJ="${PWD}"; else PROJ="${SKILL}/template"; fi
fi
if [ ! -d "${PROJ}" ]; then echo '项目目录不存在' >&2; exit 2; fi
PROJ="$(cd "${PROJ}" && pwd)"
[ -z "${BROWSER}" ] || case "${BROWSER}" in /*) :;; *) BROWSER="${PWD}/${BROWSER}";; esac
resolve_bin() { command -v "${1}" 2>/dev/null || true; }
can_write() {
  [ -d "${1}" ] || return 1
  tmp="$(mktemp "${1}/.xmg-write-test.XXXXXX" 2>/dev/null)" || return 1
  rm -f "${tmp}"
}

echo '== 工具链'
NODE_BIN="$(resolve_bin "${NODE:-node}")"
if [ -n "${NODE_BIN}" ]; then
  nv="$("${NODE_BIN}" -p 'process.versions.node' 2>/dev/null || true)"
  major="${nv%%.*}"
  if [ "${major:-0}" -ge 18 ] 2>/dev/null; then ok "Node ${nv}"; else bad 'Node 太旧或不能启动，需要 ≥18'; fi
else bad '找不到 Node ≥18（放进 PATH 或设置 NODE）'; fi

FF="$(resolve_bin "${FFMPEG:-ffmpeg}")"
if [ -n "${FF}" ] && "${FF}" -version >/dev/null 2>&1; then
  ok 'ffmpeg 可启动'
  if "${FF}" -hide_banner -encoders 2>/dev/null | grep -q ' libx264 '; then ok 'ffmpeg 编码器 libx264'; else bad 'ffmpeg 缺少 libx264 编码器'; fi
else bad '找不到可启动的 ffmpeg（放进 PATH 或设置 FFMPEG）'; fi
FP="$(resolve_bin "${FFPROBE:-ffprobe}")"
if [ -n "${FP}" ] && "${FP}" -version >/dev/null 2>&1; then ok 'ffprobe 可启动'; else note '没有 ffprobe，部分脚本会回退到 ffmpeg'; fi
YD="$(resolve_bin "${YT_DLP:-yt-dlp}")"
if [ -n "${YD}" ] && "${YD}" --version >/dev/null 2>&1; then ok "yt-dlp $("${YD}" --version)（可选，下载参考片）"; else note '没有 yt-dlp；下载参考片要 pip install -U "yt-dlp[default]"，或请用户录屏'; fi

PY="$(resolve_bin "${PYTHON:-python3}")"
if [ -n "${PY}" ]; then
  if "${PY}" -c 'import sys;sys.exit(0 if sys.version_info>=(3,9) else 1)' >/dev/null 2>&1; then ok "Python $("${PY}" -c 'import sys;print("%d.%d" % sys.version_info[:2])')"; else bad 'Python 不能启动或版本低于3.9'; fi
  for m in numpy PIL jieba; do
    if "${PY}" -c "import ${m}" >/dev/null 2>&1; then ok "Python 模块 ${m}"; else bad "缺 Python 模块 ${m}（安装：python3 -m pip install numpy pillow jieba）"; fi
  done
  if "${PY}" -c 'import cv2' >/dev/null 2>&1; then ok 'Python 模块 cv2（可选二维码扫描）'; else note '缺可选 cv2；二维码扫描需 opencv-python-headless'; fi
else bad '找不到 Python ≥3.9（放进 PATH 或设置 PYTHON）'; fi

echo '== 生成接口（仅检查有/没有）'
if [ -n "${FISH_API_KEY:-}" ]; then ok 'FISH_API_KEY：有'; else note 'FISH_API_KEY：没有'; fi
if [ -n "${ELEVENLABS_API_KEY:-}" ]; then ok 'ELEVENLABS_API_KEY：有'; else note 'ELEVENLABS_API_KEY：没有'; fi

echo '== 排队与写入'
if [ -x /usr/bin/lockf ]; then ok '排队锁：lockf'; elif command -v flock >/dev/null 2>&1; then ok '排队锁：flock'; else note '没有 lockf/flock，queue.sh 使用 mkdir 锁'; fi
LOCK="${XMG_LOCK:-/tmp/xiaopu-motion-generator.lock}"
if can_write "$(dirname "${LOCK}")"; then ok '锁文件目录可写'; else bad '锁目录写不进；设置 XMG_LOCK=<可写目录>/queue.lock'; fi
if [ "${XMG_NO_CAFFEINATE:-}" = 1 ]; then note 'XMG_NO_CAFFEINATE=1，防休眠已关闭'
elif [ "$(uname)" = Darwin ] && command -v caffeinate >/dev/null 2>&1; then ok '防休眠：caffeinate'
elif command -v systemd-inhibit >/dev/null 2>&1 && systemd-inhibit --what=idle:sleep --who=xmg-doctor --why=check true >/dev/null 2>&1; then ok '防休眠：systemd-inhibit'
else note '没有可用的防休眠工具'; fi
if [ -f "${PROJ}/package.json" ]; then ok '项目 package.json 存在'; else bad '项目缺少 package.json；先复制 template，再 npm install'; fi
if can_write "${PROJ}"; then ok '项目目录可写'; else bad '项目目录不可写'; fi

echo '== 项目 esbuild / Remotion / Chrome'
if [ -n "${NODE_BIN}" ] && [ -f "${SKILL}/scripts/queue.sh" ]; then
  if bash "${SKILL}/scripts/queue.sh" "${NODE_BIN}" - "${PROJ}" "${BROWSER}" "${SKIP_BROWSER}" <<'JS'
const path = require('node:path');
const {createRequire} = require('node:module');
const project = process.argv[2];
const browserExecutable = process.argv[3] || undefined;
const skipBrowser = process.argv[4] === '1';
process.chdir(project);
const req = createRequire(path.join(project, 'package.json'));
let failed = false;
function ok(msg) {console.log('  ✓ ' + msg);}
function bad(msg) {console.log('  ✗ ' + msg); failed = true;}
try {
  const esbuild = req('esbuild');
  esbuild.transformSync('const frame: number = 0;', {loader: 'ts'});
  ok('esbuild 可启动并编译 TypeScript');
} catch {bad('esbuild 缺失或不能启动；请在项目中 npm install');}
let renderer;
for (const name of ['remotion', '@remotion/cli', '@remotion/bundler', '@remotion/renderer']) {
  try {req.resolve(name); if (name === '@remotion/renderer') renderer = req(name); ok(name + ' 可加载');}
  catch {bad(name + ' 缺失或不能加载；请在项目中 npm install');}
}
(async () => {
  if (skipBrowser) console.log('  ⚠ 已跳过 Chrome 启动（--skip-browser）');
  else if (renderer) {
    let browser;
    let located = false;
    const timer = setTimeout(() => {bad('Chrome 启动超过30秒；检查浏览器权限或安装'); process.exit(1);}, 30000);
    try {
      // 阻止 ensureBrowser 自动下载；doctor 只检查，不安装软件。
      const status = await renderer.ensureBrowser({browserExecutable, logLevel: 'error', onBrowserDownload: () => {throw new Error('NO_LOCAL_BROWSER');}});
      located = true;
      browser = await renderer.openBrowser('chrome', {browserExecutable: status.path, chromiumOptions: {gl: 'angle'}, logLevel: 'error'});
      ok('Chrome 可由 Remotion 启动（gl=angle）');
    } catch (error) {
      if (!located) bad('未找到匹配版本的本地 Chrome；在项目内运行 npx remotion browser ensure，或设置有效的 CHROME_EXECUTABLE');
      else if (/permission denied|EPERM|sandbox|bootstrap_check_in|MachPortRendezvous/i.test(String(error.message))) bad('已找到 Chrome，但权限或沙箱阻止启动；请在本机终端复查');
      else bad('已找到 Chrome，但 Remotion 无法启动它；检查浏览器执行权限或在本机终端复查');
    }
    finally {try {if (browser) await browser.close({silent: true});} finally {clearTimeout(timer);}}
  } else bad('缺少 renderer，无法验证 Chrome 启动');
  process.exitCode = failed ? 1 : 0;
})().catch(() => {bad('Remotion 启动检查失败'); process.exitCode = 1;});
JS
  then :; else fail=1; fi
else bad '缺少 Node 或 scripts/queue.sh，无法检查 Remotion'; fi
if [ "${fail}" = 0 ]; then echo '✓ 环境检查通过'; else echo '✗ 有必需项缺失或启动失败（见上）'; fi
exit "${fail}"
