#!/usr/bin/env node
// 批量静帧：项目只打包一次，逐帧渲染 PNG；自动经 queue.sh 排队，Chrome 使用 --gl=angle。
// 用法：node "$SK/scripts/stills.mjs" <合成id> <输出目录> <帧…> [--scale=0.5]
// 或：node "$SK/scripts/stills.mjs" --project <proj> --composition <id> --frames 0,30,90 --out-dir out/stills
// 项目默认当前目录，相对输出/入口/props 路径都相对项目；SK 默认为本脚本上一级。
// --entry src/index.ts、--props <JSON文件或JSON对象>、--browser-executable <Chrome路径>、--timeout 1800000。
// BUNDLE_CACHE=0 禁用 webpack 缓存；BROWSER_LOG=1 显示页面日志；--help 无需安装项目依赖。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const help = `批量静帧（单次打包、逐帧渲染，自动排队）
用法：node "$SK/scripts/stills.mjs" <合成id> <输出目录> <帧…> [选项]
  或：node "$SK/scripts/stills.mjs" --project <proj> --composition <id> --frames 0,30,90 --out-dir out/stills
选项：
  --project <proj>              项目目录，默认当前目录
  --composition <id>            合成 id（也可用 --comp）
  --frames <0,30,90>            非负整数帧号，可重复；也可放在位置参数中
  --out-dir <目录>              PNG 输出目录，文件名 f0000.png、f0030.png…
  --entry <文件>                默认 src/index.ts，其次 src/index.tsx
  --scale <数值>                默认 0.5，必须大于 0
  --props <JSON文件或JSON对象>   传给合成的 inputProps
  --timeout <毫秒>              默认 1800000（Remotion 页面等待上限）
  --browser-executable <文件>   已安装的 Chrome；也可用 CHROME_EXECUTABLE
  --gl=angle                   固定使用 angle
  -h, --help                   查看帮助
相对路径以项目为基准；项目须先 npm install。SK 可覆盖 skill 目录。
BUNDLE_CACHE=0 禁用打包缓存；BROWSER_LOG=1 显示页面日志。`;

const args = process.argv.slice(2);
if (args.some((a) => a === '--help' || a === '-h')) {
  console.log(help);
  process.exit(0);
}

function parseArgs() {
  const opt = {project: process.cwd(), scale: 0.5, timeout: 1800000, frames: []};
  const positional = [];
  const names = new Set(['project', 'composition', 'comp', 'frames', 'out-dir', 'entry', 'scale', 'props', 'timeout', 'browser-executable', 'gl']);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith('--')) {positional.push(arg); continue;}
    const eq = arg.indexOf('=');
    const name = arg.slice(2, eq === -1 ? undefined : eq);
    if (!names.has(name)) throw new Error(`未知选项 --${name}；用 --help 查看用法`);
    const value = eq === -1 ? args[++i] : arg.slice(eq + 1);
    if (value === undefined || value === '' || value.startsWith('--')) throw new Error(`--${name} 缺少值`);
    if (name === 'frames') opt.frames.push(...value.split(','));
    else opt[name === 'comp' ? 'composition' : name] = value;
  }
  if (!opt.composition) opt.composition = positional.shift();
  if (!opt['out-dir']) opt['out-dir'] = positional.shift();
  opt.frames.push(...positional.flatMap((f) => f.split(',')));
  if (!opt.composition || !opt['out-dir'] || opt.frames.length === 0) throw new Error('需要合成 id、输出目录和至少一个帧号；用 --help 查看用法');
  if (opt.frames.some((f) => !/^\d+$/.test(f) || !Number.isSafeInteger(Number(f)))) throw new Error('帧号必须是非负整数');
  opt.frames = [...new Set(opt.frames.map(Number))];
  opt.scale = Number(opt.scale);
  opt.timeout = Number(opt.timeout);
  if (!Number.isFinite(opt.scale) || opt.scale <= 0) throw new Error('--scale 必须大于 0');
  if (!Number.isSafeInteger(opt.timeout) || opt.timeout <= 0) throw new Error('--timeout 必须是正整数毫秒');
  if (opt.gl && opt.gl !== 'angle') throw new Error('本脚本固定使用 --gl=angle');
  opt.project = path.resolve(opt.project);
  if (!fs.statSync(opt.project).isDirectory()) throw new Error('项目目录不存在');
  opt['out-dir'] = path.resolve(opt.project, opt['out-dir']);
  opt.entry = opt.entry ? path.resolve(opt.project, opt.entry) : ['src/index.ts', 'src/index.tsx'].map((p) => path.join(opt.project, p)).find((p) => fs.existsSync(p));
  if (!opt.entry || !fs.existsSync(opt.entry)) throw new Error('找不到 Remotion 入口；用 --entry 指定文件');
  return opt;
}

try {
  const opt = parseArgs();
  const skill = path.resolve(process.env.SK || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
  if (process.env.XMG_QUEUE_ACTIVE !== '1' && process.env.XMG_QUEUE_HELD !== '1') {
    const queue = path.join(skill, 'scripts', 'queue.sh');
    if (!fs.existsSync(queue)) throw new Error('找不到 scripts/queue.sh；请正确设置 SK');
    const child = spawnSync('bash', [queue, process.execPath, fileURLToPath(import.meta.url), ...args], {stdio: 'inherit', env: process.env});
    if (child.error) throw child.error;
    process.exit(child.status ?? (child.signal ? 130 : 1));
  }
  process.chdir(opt.project);
  const require = createRequire(path.join(opt.project, 'package.json'));
  let bundle, renderStill, selectComposition, openBrowser;
  try {
    ({bundle} = require('@remotion/bundler'));
    ({renderStill, selectComposition, openBrowser} = require('@remotion/renderer'));
  } catch {
    throw new Error('项目缺少 @remotion/bundler / @remotion/renderer；请先在项目中 npm install');
  }
  let webpackOverride;
  try {
    const {enableTailwind} = require('@remotion/tailwind-v4');
    webpackOverride = (config) => enableTailwind(config);
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
  }
  let inputProps = {};
  if (opt.props) {
    try {
      inputProps = JSON.parse(opt.props.trim().startsWith('{') ? opt.props : fs.readFileSync(path.resolve(opt.project, opt.props), 'utf8'));
    } catch {throw new Error('--props 必须是可读的 JSON 文件或 JSON 对象');}
    if (!inputProps || Array.isArray(inputProps) || typeof inputProps !== 'object') throw new Error('--props 必须是 JSON 对象');
  }
  fs.mkdirSync(opt['out-dir'], {recursive: true});
  const bundleDir = fs.mkdtempSync(path.join(os.tmpdir(), 'xmg-stills-'));
  let browser;
  try {
    const serveUrl = await bundle({
      entryPoint: opt.entry, rootDir: opt.project, outDir: bundleDir,
      publicDir: fs.existsSync(path.join(opt.project, 'public')) ? path.join(opt.project, 'public') : null,
      enableCaching: process.env.BUNDLE_CACHE !== '0',
      ...(webpackOverride ? {webpackOverride} : {}),
    });
    const browserExecutable = opt['browser-executable'] || process.env.CHROME_EXECUTABLE || undefined;
    browser = await openBrowser('chrome', {browserExecutable, chromiumOptions: {gl: 'angle'}, logLevel: 'error'});
    const shared = {
      serveUrl, inputProps, puppeteerInstance: browser, chromiumOptions: {gl: 'angle'},
      timeoutInMilliseconds: opt.timeout,
      ...(process.env.BROWSER_LOG === '1' ? {onBrowserLog: (log) => console.log('[browser]', log.text)} : {}),
    };
    const composition = await selectComposition({...shared, id: opt.composition});
    if (opt.frames.some((f) => f >= composition.durationInFrames)) throw new Error(`帧号超出范围：此合成共 ${composition.durationInFrames} 帧（从 0 开始）`);
    for (const frame of opt.frames) {
      const output = path.join(opt['out-dir'], `f${String(frame).padStart(4, '0')}.png`);
      await renderStill({...shared, composition, frame, output, imageFormat: 'png', scale: opt.scale});
      console.log('✓', output);
    }
  } finally {
    try {if (browser) await browser.close({silent: true});}
    finally {fs.rmSync(bundleDir, {recursive: true, force: true});}
  }
} catch (error) {
  console.error(`[stills] ${error.message}`);
  process.exitCode = 1;
}
