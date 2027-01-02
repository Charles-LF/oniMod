// 注意：本示例只演示 kanimal 打包流程，画风不是缺氧参考；ONI 手绘风请用 scripts/ink.mjs（见 references/art-style.md）
// 示例：用 Canvas 画一套 ONI 风格的建筑贴图（2x2 格建筑）
// 运行: node draw.mjs   （输出到同目录的 out/ 下）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '../../scripts/_lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, 'out');
fs.mkdirSync(outDir, { recursive: true });

// ---- 通用 ONI 风格绘制小工具 ----
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function metalGradient(ctx, x, y, w, h, base = [86, 98, 110]) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  const c = (k) => `rgb(${base.map((v) => Math.round(Math.min(255, v * k))).join(',')})`;
  g.addColorStop(0, c(1.35));
  g.addColorStop(0.35, c(1.05));
  g.addColorStop(0.65, c(0.9));
  g.addColorStop(1, c(0.65));
  return g;
}
function outline(ctx, width = 6, color = '#1c2228') {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

// ---- 1) body：2x2 格（200x200 占地）的贴图，留出向外溢出的边距 ----
{
  const W = 240, H = 280; // 画布 240x280，建筑主体约 210x240
  const c = createCanvas(W, H), ctx = c.getContext('2d');
  const x0 = 15, y0 = 20, bw = 210, bh = 235;

  // 底座阴影
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(W / 2, y0 + bh - 2, bw * 0.46, 16, 0, 0, Math.PI * 2); ctx.fill();

  // 主体外壳
  roundRect(ctx, x0, y0, bw, bh, 22);
  ctx.fillStyle = metalGradient(ctx, x0, y0, bw, bh, [92, 104, 116]);
  ctx.fill();
  outline(ctx, 7);

  // 高光边
  roundRect(ctx, x0 + 8, y0 + 8, bw - 16, bh - 16, 16);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 3; ctx.stroke();

  // 顶部散热格栅
  ctx.fillStyle = '#232c33';
  for (let i = 0; i < 5; i++) {
    roundRect(ctx, x0 + 32, y0 + 26 + i * 14, bw - 64, 7, 3.5); ctx.fill();
  }

  // 中央观察窗（冷光）
  roundRect(ctx, x0 + 40, y0 + 112, bw - 80, 86, 12);
  const win = ctx.createLinearGradient(0, y0 + 112, 0, y0 + 198);
  win.addColorStop(0, '#bff4ff'); win.addColorStop(0.55, '#6fd8f2'); win.addColorStop(1, '#2e8fb5');
  ctx.fillStyle = win; ctx.fill(); outline(ctx, 5);
  // 窗内反光
  ctx.save(); roundRect(ctx, x0 + 40, y0 + 112, bw - 80, 86, 12); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.moveTo(x0 + 52, y0 + 112); ctx.lineTo(x0 + 92, y0 + 112); ctx.lineTo(x0 + 60, y0 + 198); ctx.lineTo(x0 + 40, y0 + 198); ctx.closePath(); ctx.fill();
  ctx.restore();

  // 指示灯
  ctx.beginPath(); ctx.arc(x0 + 34, y0 + 106, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#7dff9d'; ctx.fill(); outline(ctx, 3.5);
  ctx.beginPath(); ctx.arc(x0 + bw - 34, y0 + 106, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#ffb347'; ctx.fill(); outline(ctx, 3.5);

  // 底部支脚
  for (const cx of [x0 + 38, x0 + bw - 38]) {
    roundRect(ctx, cx - 18, y0 + bh - 16, 36, 24, 8);
    ctx.fillStyle = '#3c464f'; ctx.fill(); outline(ctx, 5);
  }

  fs.writeFileSync(path.join(outDir, 'body_0.png'), c.toBuffer('image/png'));
}

// ---- 2) place：建造预览轮廓（蓝色半透明）----
{
  const W = 240, H = 280;
  const c = createCanvas(W, H), ctx = c.getContext('2d');
  const x0 = 15, y0 = 20, bw = 210, bh = 235;
  roundRect(ctx, x0, y0, bw, bh, 22);
  ctx.fillStyle = 'rgba(90,180,255,0.22)'; ctx.fill();
  ctx.strokeStyle = 'rgba(150,220,255,0.9)'; ctx.lineWidth = 5; ctx.setLineDash([14, 10]); ctx.stroke();
  fs.writeFileSync(path.join(outDir, 'place_0.png'), c.toBuffer('image/png'));
}

// ---- 3) ui：建造菜单图标（透明底 96x96 的小图）----
{
  const W = 96, H = 96;
  const c = createCanvas(W, H), ctx = c.getContext('2d');
  roundRect(ctx, 16, 12, 64, 72, 10);
  ctx.fillStyle = metalGradient(ctx, 16, 12, 64, 72, [96, 110, 124]); ctx.fill();
  outline(ctx, 5);
  roundRect(ctx, 28, 34, 40, 28, 6);
  const win = ctx.createLinearGradient(0, 34, 0, 62);
  win.addColorStop(0, '#bff4ff'); win.addColorStop(1, '#2e8fb5');
  ctx.fillStyle = win; ctx.fill();
  outline(ctx, 3.5);
  fs.writeFileSync(path.join(outDir, 'ui_0.png'), c.toBuffer('image/png'));
}

console.log('已生成示例贴图到', outDir);
