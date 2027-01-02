// oni-art: 缺氧手绘风格绘制工具（粗黑抖动手绘描边 / 排线 / 笔刷高光 / 手绘圆）
// 用法见 references/art-style.md。所有随机抖动都由 seed 固定，重新生成结果一致。
import { createCanvas } from './_lib.mjs';

export const INK = '#111413';

export function makeRng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function path(ctx, pts, closed = true) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  if (closed) ctx.closePath();
}

// ---- 生成手绘形状点集 ----

// 圆角矩形（密集采样，顺时针）
export function roundRectPts(x, y, w, h, r, step = 12) {
  const pts = [];
  const line = (x1, y1, x2, y2) => {
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let i = 1; i <= n; i++) pts.push([x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n]);
  };
  const arc = (cx, cy, a0, a1) => {
    for (let i = 0; i <= 4; i++) {
      const a = a0 + ((a1 - a0) * i) / 4;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  };
  pts.push([x + r, y]);
  line(x + r, y, x + w - r, y);
  arc(x + w - r, y + r, -Math.PI / 2, 0);
  line(x + w, y + r, x + w, y + h - r);
  arc(x + w - r, y + h - r, 0, Math.PI / 2);
  line(x + w - r, y + h, x + r, y + h);
  arc(x + r, y + h - r, Math.PI / 2, Math.PI);
  line(x, y + h - r, x, y + r);
  arc(x + r, y + r, Math.PI, Math.PI * 1.5);
  return pts;
}

export function ellipsePts(cx, cy, rx, ry, n = 26) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return pts;
}

// 任意多边形（闭合）密集采样
export function polyPts(points, step = 14) {
  const pts = [];
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = points[i], [x2, y2] = points[(i + 1) % n];
    const seg = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let k = 0; k < seg; k++) pts.push([x1 + ((x2 - x1) * k) / seg, y1 + ((y2 - y1) * k) / seg]);
  }
  return pts;
}

// 给封闭轮廓加手抖（沿法线方向随机偏移）
export function wobble(pts, rng, amp = 1.2, closed = true) {
  const n = pts.length;
  return pts.map(([x, y], i) => {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[(i + 1) % n];
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const k = ((rng() * 2 - 1) + (rng() * 2 - 1)) * 0.5 * amp;
    return [x + nx * k + (rng() * 2 - 1) * amp * 0.25, y + ny * k + (rng() * 2 - 1) * amp * 0.25];
  });
}

// ---- 手绘描边：逐段变化线宽，模拟墨线 ----
export function inkStroke(ctx, pts, rng, { width = 6, color = INK, closed = true, jitter = 0.45 } = {}) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const n = pts.length;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    ctx.lineWidth = Math.max(1, width * (1 - jitter + rng() * jitter * 1.4));
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  ctx.restore();
}

// 填充 + 手绘描边
export function fillInk(ctx, pts, fill, rng, { ink = 6, inkColor = INK, shadow = null, shadowOffset = [3, 4], wobbleAmp = 0 } = {}) {
  const p = wobbleAmp ? wobble(pts, rng, wobbleAmp) : pts;
  path(ctx, p);
  if (shadow) {
    ctx.save();
    path(ctx, p.map(([x, y]) => [x + shadowOffset[0], y + shadowOffset[1]]));
    ctx.fillStyle = shadow; ctx.fill();
    ctx.restore();
  }
  path(ctx, p);
  ctx.fillStyle = fill; ctx.fill();
  if (ink > 0) inkStroke(ctx, p, rng, { width: ink, color: inkColor });
  return p;
}

// 在闭合区域内做手绘排线（斜线阴影）
export function hatch(ctx, clipPts, rng, { color = '#000000', alpha = 0.28, gap = 7, angle = -Math.PI / 4, width = 2.2, where = null, inset = 0 } = {}) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of clipPts) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const R = Math.hypot(maxX - minX, maxY - minY) / 2 + 4;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const nx = -dy, ny = dx;
  ctx.save();
  path(ctx, clipPts); ctx.clip();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color; ctx.lineCap = 'round';
  for (let off = -R + gap / 2; off < R; off += gap + (rng() - 0.5) * 2.4) {
    // 沿法线方向平移一条线，从 -R 到 +R
    const ox = cx + nx * off, oy = cy + ny * off;
    let t = -R + rng() * 8;
    while (t < R) {
      const segLen = 14 + rng() * 26;
      const t2 = Math.min(R, t + segLen);
      const x1 = ox + dx * t, y1 = oy + dy * t;
      const x2 = ox + dx * t2, y2 = oy + dy * t2;
      if (!where || where((x1 + x2) / 2, (y1 + y2) / 2)) {
        ctx.lineWidth = width * (0.7 + rng() * 0.6);
        ctx.beginPath();
        ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      t = t2 + 2 + rng() * 7;
    }
  }
  ctx.restore();
}

// 不规则的笔刷高光条（粗、半透明、两端圆）
export function brushStroke(ctx, x1, y1, x2, y2, rng, { color = 'rgba(255,255,255,0.35)', width = 5, layers = 2 } = {}) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineCap = 'round';
  for (let k = 0; k < layers; k++) {
    const jx = (rng() - 0.5) * 2.2, jy = (rng() - 0.5) * 2.2;
    ctx.globalAlpha = k === 0 ? 1 : 0.55;
    ctx.lineWidth = width * (k === 0 ? 1 : 0.6);
    ctx.beginPath();
    ctx.moveTo(x1 + jx, y1 + jy);
    ctx.lineTo(x2 + jx + (rng() - 0.5) * 2, y2 + jy + (rng() - 0.5) * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// 随机划痕/斑点
export function scratches(ctx, rng, { bbox: [x0, y0, x1, y1], count = 14, color = '#000', alpha = 0.18, len = [6, 18], width = 1.6, angle = 0 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = x0 + rng() * (x1 - x0), y = y0 + rng() * (y1 - y0);
    const l = len[0] + rng() * (len[1] - len[0]);
    const a = angle + (rng() - 0.5) * 0.4;
    ctx.lineWidth = width * (0.7 + rng() * 0.6);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.restore();
}

// 2x 超采样渲染后缩回，并叠加细微颗粒（可选）——ONI 手绘感主要靠 inkStroke/hatch/wobble
export function emitPng(outFile, w, h, drawFn, { ss = 2, fs = null } = {}) {
  const big = createCanvas(w * ss, h * ss);
  const bctx = big.getContext('2d');
  bctx.scale(ss, ss);
  drawFn(bctx, makeRng(1));
  const fin = createCanvas(w, h);
  const fctx = fin.getContext('2d');
  fctx.imageSmoothingEnabled = true;
  fctx.imageSmoothingQuality = 'high';
  fctx.drawImage(big, 0, 0, w, h);
  if (fs) fs.writeFileSync(outFile, fin.toBuffer('image/png'));
  return fin;
}
