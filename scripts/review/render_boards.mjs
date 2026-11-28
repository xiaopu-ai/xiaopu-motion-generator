#!/usr/bin/env node
// 分镜审核台的 Node 入口；实际渲图由 boards.py 委托 ../stills.mjs，再经 queue.sh 串行执行。
// 用法：node scripts/review/render_boards.mjs <项目目录> <镜头.json> [--composition Main] [--out <审核台目录>]
// 镜头格式、--no-render、--source-dir、--only、--plan 等选项与 boards.py 完全一致；--help 查看详情。
// 仅依赖 Node >=18 与 Python >=3.9 / Pillow；PYTHON 可指定 Python 可执行文件，不安装或调用付费服务。
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const result = spawnSync(process.env.PYTHON || 'python3', [path.join(here, 'boards.py'), ...process.argv.slice(2)], {stdio: 'inherit'});
if (result.error) {
  console.error(`无法运行 Python：${result.error.message}；可用 PYTHON 指定 Python 3.9+。`);
  process.exit(1);
}
process.exit(result.status ?? 1);
