#!/usr/bin/env bash
# queue.sh · 可移植的重任务锁：全机同一时间只跑一个重任务（转码、切片段、批量抽帧、整片渲染），后来的排队等。
# 起因：两个 ffmpeg 同时跑，笔记本 CPU 到 100°C；两个渲染同时跑会双双超时。
#
# 用法：
#   scripts/queue.sh <命令> [参数…]
#   例：scripts/queue.sh python3 scripts/mix.py --proj <proj>
#       scripts/queue.sh npx remotion render src/index.ts Main out/film.mp4 --gl=angle --concurrency=1
# 产物：无（只是排队执行命令，退出码 = 命令的退出码）。
#
# 锁的实现（按顺序找）：macOS /usr/bin/lockf → Linux flock → 都没有就退化成 mkdir 锁（记 pid，进程没了自动清掉）。
# 防休眠：拿到锁之后，macOS 用 `caffeinate -i` 包住命令，Linux 有可用的 systemd-inhibit 就用它（--what=idle:sleep）。
#   起因：用户离开时系统休眠，ffmpeg 被挂起，单条片段从约 10 秒拖到约 15 分钟（DeepSeek 实测 3 条各空转 900+ 秒）。
#   caffeinate -i 只防「闲置休眠」，合上笔记本盖子照样会睡。
# 环境变量：
#   XMG_LOCK       锁文件，默认 /tmp/xiaopu-motion-generator.lock。想和机器上已有的队列共用一把锁，就设成那个队列的锁文件。
#   XMG_HELD_ENV   已有队列用来标记「已经拿到锁」的环境变量名（比如它的 ffmpeg 包装认 RENDER_QUEUE_HELD）。
#                  设了以后：①这个变量非空时视为已持锁，不再抢锁（防止自己等自己）；②拿到锁后也把它设成 1 传给子进程。
#   XMG_NO_QUEUE=1       不排队直接跑（照样防休眠）。
#   XMG_NO_CAFFEINATE=1  不防休眠。
#   XMG_LOCK_MODE  强制用 lockf / flock / mkdir（测试用；默认自动选）。
#   XMG_FULL_SPEED=1 / FFMPEG_FULL_SPEED=1 跳过直接 ffmpeg 调用的默认 4 线程限制。
# 直接执行 ffmpeg 时，缺省补 -filter_threads 4 / 最后一个输出前 -threads 4；已有线程参数优先。
# Python 等子命令内部的 ffmpeg 由各脚本控制线程；本脚本不修改宿主 PATH。
# 拿到锁的子进程里 XMG_QUEUE_ACTIVE=1、XMG_QUEUE_HELD=1：里面再调 queue.sh（或 Python 脚本自动排队）不会重复抢锁，也不会再套一层防休眠。
# 例（和本机另一套队列共用一把锁）：
#   XMG_LOCK=/tmp/remotion-render-queue.lock XMG_HELD_ENV=RENDER_QUEUE_HELD scripts/queue.sh python3 scripts/tts.py --proj <proj> --voice <音色id>
# 写法约定：变量一律 ${var}（bash 3.2 + UTF-8 下 `$var（` 会报 unbound variable）；不用数组（bash 3.2 下 set -u 空数组也会报错）。
set -u
if [ "${#}" -eq 0 ]; then
  sed -n '2,/^set -u/{ /^#/p; }' "${0}"; exit 2
fi
case "${1}" in -h|--help) sed -n '2,/^set -u/{ /^#/p; }' "${0}"; exit 0;; esac
# 只调整直接调用的 ffmpeg，不重写音视频质量选项；保留输入/输出及带空格参数。
case "${1##*/}" in
  ffmpeg|ffmpeg.real)
    if [ "${XMG_FULL_SPEED:-}" != 1 ] && [ "${FFMPEG_FULL_SPEED:-}" != 1 ] && [ "${#}" -ge 3 ]; then
      has_threads=0; has_filter_threads=0; probe=0
      for arg in "${@}"; do
        case "${arg}" in
          -threads|-threads:*|-threads=*|-threads:*=*) has_threads=1;;
          -filter_threads|-filter_threads=*) has_filter_threads=1;;
          -version|-h|-help|--help|-buildconf|-formats|-codecs|-filters|-encoders|-decoders|-pix_fmts) probe=1;;
        esac
      done
      last="${!#}"
      # -i <文件> 只查看信息时没有输出；末尾是选项也不猜它的含义。
      prev_index=$((${#}-1)); prev="${!prev_index}"
      case "${last}" in -) :;; -*) probe=1;; esac
      [ "${prev}" = -i ] && probe=1
      if [ "${probe}" = 0 ]; then
        [ "${has_threads}" = 1 ] || set -- "${@:1:$((${#}-1))}" -threads 4 "${last}"
        [ "${has_filter_threads}" = 1 ] || set -- "${1}" -filter_threads 4 "${@:2}"
      fi
    fi;;
esac
LOCK="${XMG_LOCK:-/tmp/xiaopu-motion-generator.lock}"
HELD_ENV="${XMG_HELD_ENV:-}"
if [ -n "${HELD_ENV}" ] && ! printf '%s' "${HELD_ENV}" | grep -Eq '^[A-Za-z_][A-Za-z0-9_]*$'; then
  echo "[queue] XMG_HELD_ENV 不是合法的变量名：${HELD_ENV}" >&2; exit 2
fi

held=0
[ "${XMG_QUEUE_HELD:-}" = "1" ] && held=1
[ "${XMG_QUEUE_ACTIVE:-}" = "1" ] && held=1
if [ -n "${HELD_ENV}" ] && [ -n "$(eval "printf '%s' \"\${${HELD_ENV}:-}\"")" ]; then held=1; fi
if [ "${held}" = 1 ]; then
  export XMG_QUEUE_HELD=1 XMG_QUEUE_ACTIVE=1
  exec "${@}"   # 外层已经持锁、也已经防休眠
fi

# 防休眠：把命令改写成「caffeinate -i 命令…」/「systemd-inhibit … 命令…」。只在最外层套一次。
AWAKE=""
if [ "${XMG_NO_CAFFEINATE:-}" != "1" ]; then
  if [ "$(uname)" = Darwin ] && command -v caffeinate >/dev/null 2>&1; then
    AWAKE="caffeinate -i"
    set -- caffeinate -i "${@}"
  elif command -v systemd-inhibit >/dev/null 2>&1 \
       && systemd-inhibit --what=idle:sleep --who=xiaopu-motion-generator --why=probe true >/dev/null 2>&1; then
    # 先试一次：容器里没有 logind 时 systemd-inhibit 会直接失败，那样就不套，免得命令根本不跑
    AWAKE="systemd-inhibit"
    set -- systemd-inhibit --what=idle:sleep --who=xiaopu-motion-generator "--why=xiaopu-motion-generator 重任务" "${@}"
  fi
fi
AWAKE_NOTE=""
[ -n "${AWAKE}" ] && AWAKE_NOTE="（${AWAKE} 防休眠）"

if [ "${XMG_NO_QUEUE:-}" = "1" ]; then
  export XMG_QUEUE_HELD=1 XMG_QUEUE_ACTIVE=1
  exec "${@}"
fi

export XMG_QUEUE_HELD=1 XMG_QUEUE_ACTIVE=1
[ -n "${HELD_ENV}" ] && export "${HELD_ENV}=1"
say() { echo "[queue] $(date +%H:%M:%S) ${*}" >&2; }
# 拿到锁之后才打印「开始」
START='echo "[queue] $(date +%H:%M:%S) 开始${AWAKE_NOTE}：${*}" >&2; exec "${@}"'
export AWAKE_NOTE

MODE="${XMG_LOCK_MODE:-}"
if [ -z "${MODE}" ]; then
  if [ -x /usr/bin/lockf ]; then MODE=lockf; elif command -v flock >/dev/null 2>&1; then MODE=flock; else MODE=mkdir; fi
fi

case "${MODE}" in lockf|flock|mkdir) :;; *) echo "[queue] XMG_LOCK_MODE 只能是 lockf / flock / mkdir" >&2; exit 2;; esac
if [ "${MODE}" = lockf ] && [ ! -x /usr/bin/lockf ]; then echo "[queue] 找不到 lockf" >&2; exit 2; fi
if [ "${MODE}" = flock ] && ! command -v flock >/dev/null 2>&1; then echo "[queue] 找不到 flock" >&2; exit 2; fi
if [ ! -d "$(dirname "${LOCK}")" ]; then echo "[queue] 锁目录不存在：$(dirname "${LOCK}")" >&2; exit 2; fi

if [ "${MODE}" = lockf ]; then
  if ! /usr/bin/lockf -k -t 0 "${LOCK}" true 2>/dev/null; then say "另一个重任务在跑，排队等待…（锁 ${LOCK}）"; fi
  /usr/bin/lockf -k "${LOCK}" bash -c "${START}" _ "${@}"; rc="${?}"
  say "结束（退出码 ${rc}）"; exit "${rc}"
fi

if [ "${MODE}" = flock ]; then
  if ! flock -n "${LOCK}" true 2>/dev/null; then say "另一个重任务在跑，排队等待…（锁 ${LOCK}）"; fi
  flock "${LOCK}" bash -c "${START}" _ "${@}"; rc="${?}"
  say "结束（退出码 ${rc}）"; exit "${rc}"
fi

# 兜底：mkdir 是原子操作。锁目录里记持锁进程的 pid，那个进程不在了就当作残留锁清掉。
DIR="${LOCK}.d"
waited=0
while ! mkdir "${DIR}" 2>/dev/null; do
  pid="$(cat "${DIR}/pid" 2>/dev/null || true)"
  if [ -n "${pid}" ] && ! kill -0 "${pid}" 2>/dev/null; then
    say "清掉残留锁（pid ${pid} 已不在）"; rm -rf "${DIR}"; continue
  fi
  [ "${waited}" = 0 ] && say "另一个重任务在跑，排队等待…（锁 ${DIR}）"
  waited=1; sleep 2
done
echo "${$}" > "${DIR}/pid"
trap 'rm -rf "${DIR}"' EXIT
trap 'exit 130' INT TERM
say "开始${AWAKE_NOTE}：${*}"
"${@}"; rc="${?}"
say "结束（退出码 ${rc}）"
exit "${rc}"
