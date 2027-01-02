// oni-art: 把 project.json + 贴图 打包成 ONI 可用的 kanim（<name>.png / <name>_anim.bytes / <name>_build.bytes）
//
// 用法:
//   node kanim-pack.mjs <project.json> [--preview] [--no-verify] [--keep-work]
//
// project.json 结构（相对 project.json 所在目录）:
// {
//   "name": "mybuilding",            // kanim 名称（输出 mybuilding.png / _anim.bytes / _build.bytes）
//   "outDir": "../../anim/assets/mybuilding",  // 可选；缺省输出到 dist/art/<name>/
//   "defaultPivot": [0.5, 0.5],      // 可选；贴图锚点（0,0=左上，1,1=右下），缺省中心
//   "symbols": {
//     "body": ["sprites/body.png"],
//     "glow": [{"file": "sprites/glow_0.png", "pivot": [0.5, 0.5]}, "sprites/glow_1.png"]
//   },
//   "animations": {
//     "off":  { "frames": 4, "fps": 30, "layers": [ {"symbol": "body", "x": 0, "y": 150, "z": 1} ] },
//     "working": {
//       "frames": 6, "fps": 30,
//       "layers": [
//         {"symbol": "body", "x": 0, "y": 150, "z": 1},
//         {"symbol": "glow", "x": 0, "y": 150, "z": 2, "seq": [0,1,0,1,0,1], "alpha": [1,0.6,1,0.6,1,0.6]}
//       ]
//     }
//   }
// }
import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT, WORK_ROOT, DIST_ART, ensureTools, runKanimal, readPngSize, isPowerOfTwo, die,
  createCanvas, loadImage,
} from './_lib.mjs';

function parseArgs(argv) {
  const args = { project: null, preview: false, verify: true, keepWork: false };
  for (const a of argv) {
    if (a === '--preview') args.preview = true;
    else if (a === '--no-verify') args.verify = false;
    else if (a === '--keep-work') args.keepWork = true;
    else if (a.startsWith('-')) die('未知参数: ' + a);
    else if (!args.project) args.project = a;
    else die('只能指定一个 project.json');
  }
  if (!args.project) die('用法: node kanim-pack.mjs <project.json> [--preview] [--no-verify]');
  return args;
}

const xmlEscape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => {
  const v = Number(n);
  if (!Number.isFinite(v)) throw new Error('数值非法: ' + n);
  return String(Math.round(v * 10000) / 10000);
};

function asArray(v, n, def) {
  if (v === undefined || v === null) return Array.from({ length: n }, () => def);
  if (Array.isArray(v)) {
    if (v.length !== n) throw new Error(`数组长度 ${v.length} 与 frames=${n} 不一致`);
    return v;
  }
  return Array.from({ length: n }, () => v);
}

function layerLength(l) {
  let len = 0;
  for (const k of ['x', 'y', 'angle', 'scale', 'scale_x', 'scale_y', 'alpha', 'seq']) {
    if (Array.isArray(l[k])) len = Math.max(len, l[k].length);
  }
  return len;
}

async function renderPreview(animations, sprites, outPng) {
  const TILE = 220;
  const PAD = 10;
  const LABEL_H = 18;
  const animNames = Object.keys(animations);
  const maxFrames = Math.max(...animNames.map((a) => animations[a].frames));
  const W = 110 + maxFrames * TILE + PAD;
  const H = animNames.length * (TILE + LABEL_H) + PAD;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2b2f33';
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'top';

  for (let row = 0; row < animNames.length; row++) {
    const anim = animations[animNames[row]];
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px "Microsoft YaHei", "Segoe UI", sans-serif';
    ctx.fillText(animNames[row], 8, PAD + row * (TILE + LABEL_H) + 4);
    ctx.fillStyle = '#aab2ba';
    ctx.font = '12px "Microsoft YaHei", "Segoe UI", sans-serif';
    ctx.fillText(`${anim.frames}f @${anim.interval}ms`, 8, PAD + row * (TILE + LABEL_H) + 26);

    // 动画整体包围盒（保证同一动画各帧缩放一致）
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const f of anim.frameEls) {
      for (const el of f) {
        const [sx, sy] = el.scaleXArr ? [el.scaleXArr[el.fi], el.scaleYArr[el.fi]] : [el.scaleX, el.scaleY];
        const w = Math.abs(el.w * sx), h = Math.abs(el.h * sy);
        minX = Math.min(minX, el.x - el.pivotX * w);
        maxX = Math.max(maxX, el.x + (1 - el.pivotX) * w);
        minY = Math.min(minY, el.y - el.pivotY * h);
        maxY = Math.max(maxY, el.y + (1 - el.pivotY) * h);
      }
    }
    if (!Number.isFinite(minX)) { minX = -100; minY = 0; maxX = 100; maxY = 200; }
    const bw = Math.max(1, maxX - minX), bh = Math.max(1, maxY - minY);
    const fit = Math.min((TILE - PAD * 2) / bw, (TILE - PAD * 2) / bh);
    const ox = PAD + (TILE - PAD * 2 - bw * fit) / 2 - minX * fit;
    const oy = PAD + (TILE - PAD * 2 - bh * fit) / 2 - minY * fit;

    for (let fi = 0; fi < anim.frames; fi++) {
      const tx = 110 + fi * TILE, ty = PAD + row * (TILE + LABEL_H);
      // 棋盘背景
      for (let cy = 0; cy < TILE; cy += 20) {
        for (let cx = 0; cx < TILE; cx += 20) {
          ctx.fillStyle = ((cx / 20 + cy / 20 + row + fi) % 2 === 0) ? '#3b4045' : '#34383c';
          ctx.fillRect(tx + cx, ty + cy, 20, 20);
        }
      }
      // 建筑占地参考框（原点 = 占地区域顶部中心，x 向右、y 向下，1 格 = 100px；ui 图标不画）
      if (anim.grid && animNames[row] !== 'ui') {
        const [gw, gh] = anim.grid;
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.rect(tx + ox - gw * 50 * fit, ty + oy, gw * 100 * fit, gh * 100 * fit);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // 低 z 先画（高 z 在上）
      const els = [...anim.frameEls[fi]].sort((a, b) => a.z - b.z);
      for (const el of els) {
        const img = sprites.get(el.symbol).imgs[el.frame];
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, el.alphaArr[fi]));
        ctx.translate(tx + ox + el.xArr[fi] * fit, ty + oy + el.yArr[fi] * fit);
        ctx.rotate((el.angleArr[fi] * Math.PI) / 180);
        ctx.scale(el.scaleXArr[fi] * fit, el.scaleYArr[fi] * fit);
        ctx.drawImage(img, -el.pivotX * el.w, -el.pivotY * el.h);
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '11px "Segoe UI", sans-serif';
      ctx.fillText(String(fi), tx + 4, ty + 2);
    }
  }
  const buf = canvas.toBuffer('image/png');
  fs.writeFileSync(outPng, buf);
  return outPng;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  ensureTools();

  const cfgPath = path.resolve(args.project);
  if (!fs.existsSync(cfgPath)) die('找不到 project 文件: ' + cfgPath);
  const cfgDir = path.dirname(cfgPath);
  const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  const name = cfg.name;
  if (!name || !/^[A-Za-z0-9_]+$/.test(name)) die('project.name 必须是字母/数字/下划线组合');
  if (!cfg.symbols || !cfg.animations) die('project 需要 symbols 与 animations');

  // 1) 读取符号与贴图
  const sprites = new Map(); // symbol -> { frames:[{src,pivot,w,h}], imgs:[Image] }
  for (const [sym, framesRaw] of Object.entries(cfg.symbols)) {
    if (!/^[A-Za-z0-9_]+$/.test(sym)) die(`symbol 名称非法: ${sym}`);
    const frames = Array.isArray(framesRaw) ? framesRaw : [framesRaw];
    if (frames.length === 0) die(`symbol ${sym} 没有贴图`);
    const list = [];
    const imgs = [];
    for (const fr of frames) {
      const file = typeof fr === 'string' ? fr : fr.file;
      const pivot = typeof fr === 'string' ? (cfg.defaultPivot || [0.5, 0.5]) : (fr.pivot || cfg.defaultPivot || [0.5, 0.5]);
      const src = path.resolve(cfgDir, file);
      if (!fs.existsSync(src)) die(`找不到贴图: ${src}（symbol ${sym}）`);
      const { width, height } = readPngSize(src);
      list.push({ src, pivot: [Number(pivot[0]), Number(pivot[1])], w: width, h: height });
      imgs.push(await loadImage(src));
    }
    sprites.set(sym, { frames: list, imgs });
  }

  // 2) 解析动画帧（展开每个 layer 的逐帧参数）
  const animations = {};
  for (const [animName, aRaw] of Object.entries(cfg.animations)) {
    const fps = aRaw.fps || 30;
    const interval = Math.round(1000 / fps);
    const layersRaw = aRaw.layers || [];
    if (!layersRaw.length) die(`动画 ${animName} 没有 layers`);
    let n = aRaw.frames || Math.max(...layersRaw.map(layerLength));
    if (!n) n = 4; // 静态动画默认 4 帧 @30fps（与常见建筑 kanim 一致）
    const layers = [];
    for (const l of layersRaw) {
      if (!sprites.has(l.symbol)) die(`动画 ${animName} 引用了未定义的 symbol: ${l.symbol}`);
      const sym = sprites.get(l.symbol);
      const seq = l.seq ? l.seq.slice() : Array.from({ length: n }, () => l.frame || 0);
      if (seq.length !== n) die(`动画 ${animName} 的 layer ${l.symbol} seq 长度应为 ${n}`);
      for (const s of seq) if (s < 0 || s >= sym.frames.length) die(`动画 ${animName} layer ${l.symbol} 帧索引越界: ${s}`);
      const sc = l.scale !== undefined ? l.scale : 1;
      layers.push({
        symbol: l.symbol, z: l.z ?? 1,
        xArr: asArray(l.x, n, 0), yArr: asArray(l.y, n, 0),
        angleArr: asArray(l.angle, n, 0),
        scaleXArr: asArray(l.scale_x !== undefined ? l.scale_x : sc, n, 1),
        scaleYArr: asArray(l.scale_y !== undefined ? l.scale_y : sc, n, 1),
        alphaArr: asArray(l.alpha, n, 1),
        seq,
      });
    }
    // 预展开成每帧元素表（给预览用）
    const frameEls = [];
    for (let fi = 0; fi < n; fi++) {
      frameEls.push(layers.map((l) => {
        const fr = sprites.get(l.symbol).frames[l.seq[fi]];
        return {
          symbol: l.symbol, frame: l.seq[fi], z: l.z,
          x: l.xArr[fi], y: l.yArr[fi], angle: l.angleArr[fi],
          scaleX: l.scaleXArr[fi], scaleY: l.scaleYArr[fi], alpha: l.alphaArr[fi],
          xArr: l.xArr, yArr: l.yArr, angleArr: l.angleArr,
          scaleXArr: l.scaleXArr, scaleYArr: l.scaleYArr, alphaArr: l.alphaArr, fi,
          pivotX: fr.pivot[0], pivotY: fr.pivot[1], w: fr.w, h: fr.h,
        };
      }));
    }
    animations[animName] = { fps, interval, frames: n, layers, frameEls, grid: aRaw.grid || cfg.grid || null };
  }

  // 3) 准备临时目录与贴图文件（文件名必须是 <symbol>_<frame>.png）
  const workDir = path.join(WORK_ROOT, name);
  fs.rmSync(workDir, { recursive: true, force: true });
  fs.mkdirSync(workDir, { recursive: true });

  const fileEntries = []; // {id, name, w, h, pivot}
  let fileId = 0;
  const fileIdOf = new Map(); // `${sym}_${i}` -> id
  for (const [sym, sp] of sprites) {
    for (let i = 0; i < sp.frames.length; i++) {
      const destName = `${sym}_${i}.png`;
      const dest = path.join(workDir, destName);
      fs.copyFileSync(sp.frames[i].src, dest);
      fileEntries.push({ id: fileId, name: destName, w: sp.frames[i].w, h: sp.frames[i].h, pivot: sp.frames[i].pivot });
      fileIdOf.set(`${sym}_${i}`, fileId);
      fileId++;
    }
  }

  // 4) 生成 SCML
  const lines = [];
  lines.push('<spriter_data scml_version="1.0" generator="oni-art" generator_version="1">');
  lines.push('  <folder id="0">');
  for (const f of fileEntries) {
    lines.push(`    <file id="${f.id}" name="${xmlEscape(f.name)}" width="${f.w}" height="${f.h}" pivot_x="${fmt(f.pivot[0])}" pivot_y="${fmt(f.pivot[1])}" />`);
  }
  lines.push('  </folder>');
  lines.push(`  <entity id="0" name="${xmlEscape(name)}">`);
  const animNames = Object.keys(animations);
  for (let ai = 0; ai < animNames.length; ai++) {
    const animName = animNames[ai];
    const anim = animations[animName];
    lines.push(`    <animation id="${ai}" name="${xmlEscape(animName)}" length="${anim.frames * anim.interval}" interval="${anim.interval}">`);
    lines.push('      <mainline>');
    for (let fi = 0; fi < anim.frames; fi++) {
      lines.push(`        <key id="${fi}" time="${fi * anim.interval}">`);
      for (let li = 0; li < anim.layers.length; li++) {
        // z_index：大 = 在上（与 Spriter / IceBox 一致）
        lines.push(`          <object_ref id="${li}" timeline="${li}" key="${fi}" z_index="${anim.layers[li].z}" a="${fmt(anim.layers[li].alphaArr[fi])}" />`);
      }
      lines.push('        </key>');
    }
    lines.push('      </mainline>');
    for (let li = 0; li < anim.layers.length; li++) {
      const l = anim.layers[li];
      lines.push(`      <timeline id="${li}" name="${xmlEscape(l.symbol)}">`);
      for (let fi = 0; fi < anim.frames; fi++) {
        const fid = fileIdOf.get(`${l.symbol}_${l.seq[fi]}`);
        lines.push(`        <key id="${fi}" time="${fi * anim.interval}">`);
        lines.push(`          <object folder="0" file="${fid}" x="${fmt(l.xArr[fi])}" y="${fmt(l.yArr[fi])}" angle="${fmt(l.angleArr[fi])}" scale_x="${fmt(l.scaleXArr[fi])}" scale_y="${fmt(l.scaleYArr[fi])}" a="${fmt(l.alphaArr[fi])}" />`);
        lines.push('        </key>');
      }
      lines.push('      </timeline>');
    }
    lines.push('    </animation>');
  }
  lines.push('  </entity>');
  lines.push('</spriter_data>');
  const scmlPath = path.join(workDir, `${name}.scml`);
  fs.writeFileSync(scmlPath, lines.join('\n') + '\n', 'utf8');

  // 5) 调 kanimal-cli 生成 kanim
  runKanimal(['kanim', scmlPath, '-o', path.join(workDir, 'out')]);
  const outWork = path.join(workDir, 'out');
  const pngOut = path.join(outWork, `${name}.png`);
  const animOut = path.join(outWork, `${name}_anim.bytes`);
  const buildOut = path.join(outWork, `${name}_build.bytes`);
  for (const f of [pngOut, animOut, buildOut]) {
    if (!fs.existsSync(f) || fs.statSync(f).size === 0) die('kanimal-cli 未生成预期文件: ' + f);
  }
  if (fs.readFileSync(animOut).subarray(0, 4).toString('ascii') !== 'ANIM') die(`${animOut} 文件头不是 ANIM`);
  if (fs.readFileSync(buildOut).subarray(0, 4).toString('ascii') !== 'BILD') die(`${buildOut} 文件头不是 BILD`);
  const atlas = readPngSize(pngOut);
  if (!isPowerOfTwo(atlas.width) || !isPowerOfTwo(atlas.height)) {
    console.warn(`提示: 图集尺寸 ${atlas.width}x${atlas.height} 不是 2 的幂，游戏可能仍能加载，但建议控制在 2048/4096 内`);
  }

  // 6) 校验：反向转换应能解析出相同动画
  if (args.verify) {
    const vDir = path.join(workDir, 'verify');
    runKanimal(['scml', pngOut, animOut, buildOut, '-o', vDir]);
    const backScml = path.join(vDir, `${name}.scml`);
    if (!fs.existsSync(backScml)) die('反向校验失败: 未能从生成的 kanim 解析回 SCML');
    const text = fs.readFileSync(backScml, 'utf8');
    for (const an of animNames) {
      if (!text.includes(`name="${an}"`)) die(`反向校验失败: 动画 ${an} 丢失`);
    }
  }

  // 7) 输出到目标目录
  const outDir = cfg.outDir ? path.resolve(cfgDir, cfg.outDir) : path.join(DIST_ART, name);
  fs.mkdirSync(outDir, { recursive: true });
  for (const [src, base] of [[pngOut, `${name}.png`], [animOut, `${name}_anim.bytes`], [buildOut, `${name}_build.bytes`]]) {
    fs.copyFileSync(src, path.join(outDir, base));
  }

  // 8) 预览图
  let previewPath = null;
  if (args.preview) {
    fs.mkdirSync(DIST_ART, { recursive: true });
    previewPath = path.join(DIST_ART, `${name}-preview.png`);
    await renderPreview(animations, sprites, previewPath);
  }

  // 汇总
  const symSummary = [...sprites.entries()].map(([s, v]) => `${s}(${v.frames.length}f)`).join(', ');
  console.log(`kanim: ${name}`);
  console.log(`  symbols: ${symSummary}`);
  console.log(`  animations: ${animNames.map((a) => `${a}(${animations[a].frames}f)`).join(', ')}`);
  console.log(`  atlas: ${atlas.width}x${atlas.height}`);
  console.log(`  out: ${outDir}`);
  if (previewPath) console.log(`  preview: ${previewPath}`);
  if (!args.keepWork) fs.rmSync(workDir, { recursive: true, force: true });
}

main().catch((e) => {
  console.error('错误: ' + (e && e.stack ? e.stack : e));
  process.exit(1);
});
