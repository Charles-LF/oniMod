// oni-art 共享工具：路径、canvas 依赖、kanimal-cli 调用
//
// 路径解析（与 skills/oni-modding/scripts/_env.sh 保持一致）：
//   ONI_ROOT       仓库/工作区根（默认：本 skill 所在仓库根，否则当前目录）
//   ONI_TOOLS_DIR  外部工具目录（默认：<ONI_ROOT>/.tools，否则 ~/.oni-modding/tools）
//   ONI_CACHE_DIR  缓存目录（默认：<ONI_ROOT>/.cache，否则 ~/.oni-modding/cache）
//   ONI_KANIMAL    直接指定 kanimal-cli 可执行文件
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const SKILL_DIR = path.resolve(__dirname, '..');
function looksLikeRepo(dir) {
  return (
    fs.existsSync(path.join(dir, 'mods')) ||
    fs.existsSync(path.join(dir, 'AGENTS.md')) ||
    fs.existsSync(path.join(dir, 'Directory.Build.props')) ||
    fs.existsSync(path.join(dir, 'docs', 'DEVELOPMENT.md'))
  );
}
function findRoot(startDir) {
  // 1) 向上找仓库标记
  let cur = startDir;
  for (let i = 0; i < 6; i++) {
    if (looksLikeRepo(cur)) return cur;
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  // 2) 按 <root>/skills/<skill>/ 或 <root>/.zcode/skills/<skill>/ 推断
  cur = startDir;
  while (parentOf(cur) !== cur) {
    if (path.basename(cur) === 'skills') {
      const parent = path.dirname(cur);
      return ['.zcode', '.claude', '.cursor', '.codex'].includes(path.basename(parent))
        ? path.dirname(parent)
        : parent;
    }
    cur = path.dirname(cur);
  }
  return process.cwd();
}
function parentOf(p) {
  return path.dirname(p);
}
export const ROOT = process.env.ONI_ROOT || findRoot(SKILL_DIR);
export const TOOLS_DIR =
  process.env.ONI_TOOLS_DIR ||
  (fs.existsSync(path.join(ROOT, '.tools'))
    ? path.join(ROOT, '.tools')
    : path.join(os.homedir(), '.oni-modding', 'tools'));
export const CACHE_DIR =
  process.env.ONI_CACHE_DIR ||
  (fs.existsSync(path.join(ROOT, '.cache'))
    ? path.join(ROOT, '.cache')
    : path.join(os.homedir(), '.oni-modding', 'cache'));
export const ART_TOOLS_DIR = path.join(TOOLS_DIR, 'art');
export const KANIMAL_EXE =
  process.env.ONI_KANIMAL || path.join(TOOLS_DIR, 'kanimal', 'dep', 'kanimal-cli.exe');
export const WORK_ROOT = path.join(CACHE_DIR, 'art');
export const DIST_ART = path.join(ROOT, 'dist', 'art');

let canvas = null;
let canvasError = null;
try {
  const require = createRequire(path.join(ART_TOOLS_DIR, 'package.json'));
  canvas = require('@napi-rs/canvas');
} catch (e) {
  canvasError = e;
}
export const { createCanvas, loadImage, Image } = canvas || {};

export function die(msg) {
  console.error('错误: ' + msg);
  process.exit(1);
}

export function ensureTools() {
  let missing = false;
  if (!fs.existsSync(KANIMAL_EXE)) {
    console.error(`找不到 kanimal-cli: ${KANIMAL_EXE}`);
    missing = true;
  }
  if (!canvas) {
    console.error(`缺少 @napi-rs/canvas（在 ${ART_TOOLS_DIR} 下未找到 node_modules）`);
    missing = true;
  }
  if (missing) {
    console.error('请先安装工具：在仓库根运行 `bash scripts/bootstrap.sh`，或设置 ONI_TOOLS_DIR / ONI_KANIMAL。');
    console.error('环境自检可运行 `bash scripts/doctor.sh`。');
    process.exit(1);
  }
}

function findDotnetRoot() {
  const home = os.homedir();
  const candidates = [
    process.env.DOTNET_ROOT,
    path.join(home, '.dotnet'),
    path.join(process.env.USERPROFILE || home, '.dotnet'),
    'C:/Program Files/dotnet',
  ].filter(Boolean);
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'shared')) || fs.existsSync(path.join(dir, 'dotnet.exe'))) {
      return dir;
    }
  }
  return null;
}

// 调用 kanimal-cli（依赖 .NET 运行时；DOTNET_ROOT 自动探测）
export function runKanimal(args, opts = {}) {
  ensureTools();
  const env = { ...process.env, DOTNET_ROLL_FORWARD: 'Major' };
  if (!env.DOTNET_ROOT) {
    const root = findDotnetRoot();
    if (root) env.DOTNET_ROOT = root;
  }
  try {
    return execFileSync(KANIMAL_EXE, args, {
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      ...opts,
    });
  } catch (e) {
    const out = `${e.stdout || ''}\n${e.stderr || ''}`.trim();
    throw new Error(`kanimal-cli ${args.join(' ')} 失败: ${out || e.message}`);
  }
}

export function readPngSize(file) {
  const b = fs.readFileSync(file);
  if (b.length < 24 || b.readUInt32BE(0) !== 0x89504e47) {
    throw new Error(`不是有效的 PNG: ${file}`);
  }
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

export function isPowerOfTwo(n) {
  return n > 0 && (n & (n - 1)) === 0;
}
