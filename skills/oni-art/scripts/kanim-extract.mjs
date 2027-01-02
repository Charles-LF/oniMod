// oni-art: 把已有 kanim 拆成 SCML + 每个 symbol 每帧的 PNG（用于查看/参考/改图）
//
// 用法:
//   node kanim-extract.mjs <kanim目录> [输出目录]
//   node kanim-extract.mjs <png> <anim.bytes> <build.bytes> [-o <输出目录>]
//
// 缺省输出到 .cache/art/extract/<目录名>/ 。输出里的 <entity>.scml 可直接给
// kanimal-cli kanim 重新打包（改完拆出的 PNG 后）。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, WORK_ROOT, ensureTools, runKanimal, die } from './_lib.mjs';

function main() {
  ensureTools();
  const argv = process.argv.slice(2);
  let outDir = null;
  const files = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-o' || a === '--output') {
      outDir = argv[++i];
      if (!outDir) die('-o 需要目录参数');
    } else if (a.startsWith('-')) {
      die('未知参数: ' + a);
    } else {
      files.push(a);
    }
  }
  // 支持 `kanim-extract.mjs <kanim目录> [输出目录]` 的位置参数形式
  if (files.length === 2 && fs.existsSync(files[0]) && fs.statSync(files[0]).isDirectory()) {
    if (!outDir) outDir = files[1];
    files.length = 1;
  }
  if (files.length === 0) die('用法: node kanim-extract.mjs <kanim目录> [输出目录]  或  <png> <anim> <build> [-o dir]');

  let png, anim, build;
  if (files.length === 1 && fs.existsSync(files[0]) && fs.statSync(files[0]).isDirectory()) {
    const dir = path.resolve(files[0]);
    const entries = fs.readdirSync(dir);
    const pngName = entries.find((f) => f.toLowerCase().endsWith('.png') && !f.startsWith('._'));
    const animName = entries.find((f) => f.toLowerCase().endsWith('_anim.bytes'));
    const buildName = entries.find((f) => f.toLowerCase().endsWith('_build.bytes'));
    if (!pngName || !animName || !buildName) {
      die(`目录里找不到完整的 kanim 三件套（*.png / *_anim.bytes / *_build.bytes）: ${dir}`);
    }
    png = path.join(dir, pngName);
    anim = path.join(dir, animName);
    build = path.join(dir, buildName);
    if (!outDir) outDir = path.join(WORK_ROOT, 'extract', path.basename(dir));
  } else if (files.length === 3) {
    const pick = (pred) => {
      const f = files.find((x) => pred(x.toLowerCase()));
      if (!f) die('三个文件参数里缺少: ' + pred.toString());
      return path.resolve(f);
    };
    png = pick((s) => s.endsWith('.png'));
    anim = pick((s) => s.endsWith('_anim.bytes'));
    build = pick((s) => s.endsWith('_build.bytes'));
    if (!outDir) outDir = path.join(WORK_ROOT, 'extract', path.basename(path.dirname(png)));
  } else {
    die('参数形式不对：传一个 kanim 目录，或按任意顺序传 png / _anim.bytes / _build.bytes 三个文件');
  }
  for (const f of [png, anim, build]) if (!fs.existsSync(f)) die('找不到文件: ' + f);

  const outAbs = path.resolve(outDir);
  fs.mkdirSync(outAbs, { recursive: true });
  runKanimal(['scml', png, anim, build, '-o', outAbs]);
  const made = fs.readdirSync(outAbs);
  const scml = made.find((f) => f.endsWith('.scml'));
  console.log(`已拆出到: ${outAbs}`);
  if (scml) console.log(`  scml: ${path.join(outAbs, scml)}`);
  console.log(`  贴图: ${made.filter((f) => f.endsWith('.png')).join(', ')}`);
}

try {
  main();
} catch (e) {
  console.error('错误: ' + (e && e.message ? e.message : e));
  process.exit(1);
}
