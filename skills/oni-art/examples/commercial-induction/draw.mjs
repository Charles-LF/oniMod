// 商业电磁炉（3x2 格）贴图与动画帧 —— 缺氧原版图标风 v4
// 变化：奶油色正面机身 + 砖红侧板/控制面板（燃气灶式配色）、矮铜烟囱、2 个大炉圈；
// 新增状态指示系统：
//   - 顶部信号灯 + 面板三盏指示灯 + 青绿 CRT 屏
//   - off（自动化禁用/停机）：红灯
//   - on（待机/自动化已使能）：绿灯 + 青绿灯，炉圈低亮
//   - working（工作）：信号灯与工作灯橙黄脉冲 + 屏幕数据条跳动 + 炉圈发光 + 蒸汽
// 运行: node skills/oni-art/examples/commercial-induction/draw.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  makeRng, roundRectPts, ellipsePts, polyPts, wobble, path as drawPath, inkStroke,
  brushStroke, scratches,
} from '../../scripts/ink.mjs';
import { createCanvas } from '../../scripts/_lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, 'sprites');
fs.mkdirSync(outDir, { recursive: true });

const W = 340, H = 260;
const SS = 2;

const C = {
  ink: '#17110f',
  cream: '#e9dec2',
  creamLight: '#fbf3dc',
  creamDark: '#c3b391',
  creamShade: '#a3957a',
  red: '#a63d2d',
  redLight: '#c65a41',
  redDark: '#7b2a20',
  redDeep: '#612019',
  brass: '#c19349',
  brassLight: '#f0d28b',
  brassDark: '#7c5a2c',
  copper: '#b06f3e',
  copperLight: '#e2a468',
  copperDark: '#6f4325',
  glass: '#262b33',
  glassMid: '#3a4550',
  glassLight: '#8ea3ae',
  teal: '#5f9c96',
  tealLight: '#a4d4cb',
  tealDark: '#2e5a57',
  ember: '#df7b29',
  emberLight: '#ffcf6f',
  emberPale: '#fff2c6',
  dark: '#352a23',
  darkLight: '#5a483a',
  green: '#63c57e',
  greenLight: '#b6f7c1',
  greenDark: '#2f7a45',
  redWarn: '#e04f3a',
  redWarnLight: '#ff9d85',
};

// 两个大炉圈（3x2 商用双头）
const RINGS = [
  { x: 112, y: 93, rx: 44, ry: 30, power: 1.0 },
  { x: 216, y: 93, rx: 44, ry: 30, power: 1.0 },
];
// 顶部信号灯（左前上角）
const BEACON = { x: 36, y: 40, r: 9.6 };
// 面板三盏指示灯：0=自动化 1=工作 2=电源/就绪
const LAMPS = [{ x: 200, y: 166 }, { x: 220, y: 166 }, { x: 240, y: 166 }];
const SCREEN = { x: 256, y: 156, w: 44, h: 34 };

function emit(name, drawFn, w = W, h = H, seed = 31) {
  const big = createCanvas(w * SS, h * SS);
  const bctx = big.getContext('2d');
  bctx.scale(SS, SS);
  drawFn(bctx, makeRng(seed));
  const fin = createCanvas(w, h);
  const fctx = fin.getContext('2d');
  fctx.imageSmoothingEnabled = true;
  fctx.imageSmoothingQuality = 'high';
  fctx.drawImage(big, 0, 0, w, h);
  fs.writeFileSync(path.join(outDir, name), fin.toBuffer('image/png'));
}

function ink(ctx, pts, rng, { width = 6, color = C.ink, closed = true } = {}) {
  inkStroke(ctx, pts, rng, { width, color, closed, jitter: 0.22 });
}

function shape(ctx, pts, rng, fill, { inkW = 6, amp = 0.9, inkColor = C.ink } = {}) {
  const p = wobble(pts, rng, amp);
  drawPath(ctx, p);
  ctx.fillStyle = fill; ctx.fill();
  if (inkW > 0) ink(ctx, p, rng, { width: inkW, color: inkColor });
  return p;
}

function softShadow(ctx, cx, cy, rx, ry, alpha = 0.55, rgb = '18,22,20') {
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.72, `rgba(${rgb},${alpha * 0.7})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function rivet(ctx, x, y, r, rng, fill = C.brass) {
  shape(ctx, ellipsePts(x, y, r, r, 12), rng, fill, { inkW: 2.2, amp: 0.35 });
  ctx.fillStyle = 'rgba(255,240,200,0.75)';
  ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2); ctx.fill();
}

function copperPipe(ctx, pts, rng, { width = 8 } = {}) {
  ctx.save();
  inkStroke(ctx, pts, rng, { width: width + 4.6, color: C.ink, closed: false, jitter: 0.15 });
  inkStroke(ctx, pts, rng, { width, color: C.copper, closed: false, jitter: 0.15 });
  const hi = pts.map(([x, y]) => [x - 1.6, y - 1.8]);
  ctx.globalAlpha = 0.75;
  inkStroke(ctx, hi, rng, { width: width * 0.28, color: C.copperLight, closed: false, jitter: 0.2 });
  ctx.restore();
}
function bezierPts(p0, p1, p2, p3, n = 18) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return out;
}

// 发光镜片 + 光晕（信号灯/指示灯/炉圈通用）
function lampLens(ctx, x, y, r, rng, color, { glow = 0.5, core = true } = {}) {
  if (glow > 0) {
    // 手绘光晕：两层不规则色块
    for (const [sc, a] of [[2.6, 0.16], [1.7, 0.24]]) {
      const blob = wobble(ellipsePts(x, y, r * sc, r * sc, 16), rng, 0.9);
      drawPath(ctx, blob); ctx.save(); ctx.globalAlpha = a * glow; ctx.fillStyle = color; ctx.fill(); ctx.restore();
    }
  }
  const lens = wobble(ellipsePts(x, y, r, r, 16), rng, 0.35);
  drawPath(ctx, lens); ctx.fillStyle = color; ctx.fill();
  ink(ctx, lens, rng, { width: Math.max(1.8, r * 0.34), color: C.ink });
  if (core) {
    ctx.fillStyle = 'rgba(255,250,225,0.9)';
    ctx.beginPath(); ctx.arc(x - r * 0.28, y - r * 0.3, r * 0.32, 0, Math.PI * 2); ctx.fill();
    // 下半圈暗部
    ctx.save(); drawPath(ctx, lens); ctx.clip();
    ctx.fillStyle = 'rgba(20,15,10,0.25)';
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.75, r * 0.95, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// ============ 1) body ============
function drawBody(ctx, rng) {
  // 软阴影 + 支脚
  softShadow(ctx, 170, 231, 152, 14, 0.55);
  for (const cx of [62, 170, 278]) {
    shape(ctx, roundRectPts(cx - 15, 208, 30, 25, 6, 12), rng, C.dark, { inkW: 5.2, amp: 0.8 });
    brushStroke(ctx, cx - 8, 214, cx + 4, 213, rng, { color: 'rgba(180,150,110,0.5)', width: 2.6 });
  }

  // 矮铜烟囱（顶右后）
  const flue = bezierPts([286, 74], [288, 58], [298, 50], [312, 49], 12).concat([[322, 50]]);
  copperPipe(ctx, flue, rng, { width: 8.5 });
  shape(ctx, ellipsePts(323, 50, 6.2, 7.2, 14), rng, C.brassDark, { inkW: 3.4, amp: 0.5 });
  shape(ctx, ellipsePts(323, 47.6, 4.8, 3, 12), rng, C.brassLight, { inkW: 2.2, amp: 0.4 });
  shape(ctx, roundRectPts(279, 68, 15, 9, 3, 8), rng, C.brass, { inkW: 3, amp: 0.4 });

  // 顶部信号灯：立柱 + 灯头外壳 + 未点亮的暗镜片（点亮由 indicators 叠层画）
  shape(ctx, roundRectPts(BEACON.x - 4, 44, 8, 28, 3, 8), rng, C.dark, { inkW: 4.2, amp: 0.5 });
  shape(ctx, roundRectPts(BEACON.x - 8, 48, 16, 7, 3, 8), rng, C.brassDark, { inkW: 3, amp: 0.4 });
  shape(ctx, ellipsePts(BEACON.x, BEACON.y, BEACON.r + 1.5, BEACON.r + 1.5, 18), rng, C.dark, { inkW: 4.4, amp: 0.5 });
  shape(ctx, ellipsePts(BEACON.x, BEACON.y, BEACON.r - 2.4, BEACON.r - 2.4, 16), rng, '#4a4038', { inkW: 2.2, amp: 0.4 });

  // 两侧铜把手
  for (const s of [-1, 1]) {
    const hx = s < 0 ? 6 : 318;
    const hp = shape(ctx, roundRectPts(hx, 106, 18, 34, 7, 10), rng, C.copperDark, { inkW: 5.2, amp: 0.8 });
    ctx.save(); drawPath(ctx, hp); ctx.clip();
    brushStroke(ctx, hx + 5, 112, hx + 6, 133, rng, { color: 'rgba(230,170,110,0.55)', width: 3 });
    ctx.restore();
    rivet(ctx, hx + 9, 114, 3.2, rng, C.brass);
    rivet(ctx, hx + 9, 132, 3.2, rng, C.brass);
  }

  // 机身：奶油色搪瓷主壳 + 砖红侧板/底边
  const shell = shape(ctx, roundRectPts(24, 70, 292, 146, 15, 16), rng, C.cream, { inkW: 7.4, amp: 1.1 });
  ctx.save(); drawPath(ctx, shell); ctx.clip();
  // 窄红侧板（奶油正面 + 红边）
  drawPath(ctx, polyPts([[24, 70], [44, 70], [40, 216], [24, 216]], 14)); ctx.fillStyle = C.red; ctx.fill();
  drawPath(ctx, polyPts([[24, 70], [31, 70], [28, 216], [24, 216]], 14)); ctx.fillStyle = C.redLight; ctx.fill();
  drawPath(ctx, polyPts([[296, 70], [316, 70], [316, 216], [300, 216]], 14)); ctx.fillStyle = C.redDark; ctx.fill();
  drawPath(ctx, polyPts([[296, 70], [301, 70], [305, 216], [300, 216]], 14)); ctx.fillStyle = C.red; ctx.fill();
  // 奶油受光/背光
  drawPath(ctx, polyPts([[44, 70], [296, 70], [296, 92], [40, 92]], 14)); ctx.fillStyle = C.creamLight; ctx.fill();
  drawPath(ctx, polyPts([[44, 196], [296, 188], [296, 216], [40, 216]], 14)); ctx.fillStyle = C.creamDark; ctx.fill();
  // 底部红边条
  drawPath(ctx, polyPts([[24, 199], [316, 192], [316, 216], [24, 216]], 14)); ctx.fillStyle = C.red; ctx.fill();
  drawPath(ctx, polyPts([[24, 199], [316, 192], [316, 198], [24, 205]], 14)); ctx.fillStyle = C.redLight; ctx.fill();
  drawPath(ctx, polyPts([[24, 208], [316, 204], [316, 216], [24, 216]], 14)); ctx.fillStyle = C.redDeep; ctx.fill();
  // 高光与划痕
  brushStroke(ctx, 66, 80, 128, 79, rng, { color: 'rgba(255,250,235,0.7)', width: 4.2 });
  brushStroke(ctx, 60, 88, 96, 87, rng, { color: 'rgba(255,250,235,0.4)', width: 2.8 });
  scratches(ctx, rng, { bbox: [60, 76, 286, 208], count: 10, color: '#9c8a68', alpha: 0.3, len: [4, 11], width: 1.5, angle: 0.12 });
  ctx.restore();

  // 机身铆钉（红色侧板上）
  for (const [rx, ry] of [[42, 84], [300, 84], [40, 204], [300, 202]]) rivet(ctx, rx, ry, 3.2, rng);

  // 底部深色底座
  const plinth = shape(ctx, roundRectPts(30, 196, 280, 20, 8, 14), rng, C.dark, { inkW: 5.4, amp: 0.8 });
  ctx.save(); drawPath(ctx, plinth); ctx.clip();
  drawPath(ctx, polyPts([[30, 196], [310, 196], [310, 203], [30, 203]], 14));
  ctx.fillStyle = C.darkLight; ctx.fill();
  ctx.restore();
  for (const rx of [52, 110, 230, 288]) rivet(ctx, rx, 206, 2.8, rng, C.brass);

  // 黑色微晶玻璃灶面
  const glassPts = wobble(polyPts([[52, 58], [294, 57], [309, 132], [38, 132]], 16), rng, 1.0);
  drawPath(ctx, glassPts); ctx.fillStyle = C.glass; ctx.fill();
  ctx.save(); drawPath(ctx, glassPts); ctx.clip();
  drawPath(ctx, polyPts([[52, 58], [150, 58], [112, 132], [38, 132]], 16));
  ctx.fillStyle = C.glassMid; ctx.fill();
  ctx.fillStyle = 'rgba(190,214,224,0.22)';
  ctx.save(); ctx.rotate(-0.5);
  ctx.fillRect(32, -170, 22, 380);
  ctx.fillRect(78, -170, 8, 380);
  ctx.fillRect(196, -170, 14, 380);
  ctx.restore();
  drawPath(ctx, polyPts([[38, 118], [309, 118], [309, 132], [38, 132]], 16));
  ctx.fillStyle = 'rgba(10,12,16,0.45)'; ctx.fill();
  brushStroke(ctx, 62, 63, 158, 62, rng, { color: 'rgba(230,242,248,0.5)', width: 3.6 });
  scratches(ctx, rng, { bbox: [44, 62, 304, 128], count: 8, color: '#dbe9f0', alpha: 0.2, len: [5, 14], width: 1.4, angle: -0.4 });
  ctx.restore();
  ink(ctx, glassPts, rng, { width: 6.6 });
  ctx.save(); drawPath(ctx, glassPts); ctx.clip();
  ink(ctx, wobble(polyPts([[57, 63], [290, 62], [303, 127], [43, 127]], 16), rng, 0.8), rng, { width: 2.6, color: C.brassDark });
  ctx.restore();

  // 两个大炉圈（熄灭：古铜刻线）
  for (const r of RINGS) {
    drawPath(ctx, wobble(ellipsePts(r.x, r.y, r.rx + 3, r.ry + 3, 26), rng, 0.8));
    ctx.fillStyle = 'rgba(16,18,23,0.78)'; ctx.fill();
    ink(ctx, wobble(ellipsePts(r.x, r.y, r.rx + 3, r.ry + 3, 26), rng, 0.8), rng, { width: 3.6, color: '#15181d' });
    ink(ctx, wobble(ellipsePts(r.x, r.y, r.rx, r.ry, 26), rng, 1.1), rng, { width: 3.4, color: C.copper });
    ink(ctx, wobble(ellipsePts(r.x, r.y, r.rx * 0.66, r.ry * 0.66, 22), rng, 0.9), rng, { width: 3.0, color: C.copperLight });
    ink(ctx, wobble(ellipsePts(r.x, r.y, r.rx * 0.34, r.ry * 0.34, 16), rng, 0.7), rng, { width: 2.4, color: C.copper });
    shape(ctx, ellipsePts(r.x, r.y, 4, 3.2, 10), rng, C.copperLight, { inkW: 2, amp: 0.3 });
    for (const a of [-2.4, -0.7, 0.9, 2.3, -1.6, 0.1]) {
      ink(ctx, [[r.x + Math.cos(a) * r.rx * 0.86, r.y + Math.sin(a) * r.ry * 0.86], [r.x + Math.cos(a) * r.rx * 1.0, r.y + Math.sin(a) * r.ry * 1.0]], rng, { width: 2.2, color: C.brassDark, closed: false });
    }
  }

  // 前面板：砖红搪瓷操控区
  const panel = shape(ctx, roundRectPts(34, 142, 272, 58, 10, 14), rng, C.cream, { inkW: 5.4, amp: 0.9 });
  ctx.save(); drawPath(ctx, panel); ctx.clip();
  drawPath(ctx, polyPts([[34, 142], [306, 142], [306, 151], [34, 151]], 14)); ctx.fillStyle = C.creamLight; ctx.fill();
  drawPath(ctx, polyPts([[34, 190], [306, 188], [306, 200], [34, 200]], 14)); ctx.fillStyle = C.creamDark; ctx.fill();
  brushStroke(ctx, 42, 148, 120, 147, rng, { color: 'rgba(255,252,240,0.8)', width: 3.4 });
  ink(ctx, wobble(roundRectPts(38, 146, 264, 50, 8, 14), rng, 0.6), rng, { width: 3, color: C.red });
  scratches(ctx, rng, { bbox: [40, 148, 300, 194], count: 8, color: '#9c8a68', alpha: 0.35, len: [4, 11], width: 1.4, angle: 0.1 });
  ctx.restore();

  // 左端散热槽
  for (let i = 0; i < 3; i++) {
    ink(ctx, [[42, 164 + i * 6], [64, 163.5 + i * 6]], rng, { width: 3, color: '#6f563d', closed: false });
  }

  // 两个大号黄铜旋钮
  const knobX = [86, 148];
  const knobAngles = [-0.95, -2.15];
  for (let i = 0; i < 2; i++) {
    const kx = knobX[i], ky = 174;
    for (const a of [-2.45, -1.85, -0.7, -0.1, 0.55, 2.0]) {
      ink(ctx, [[kx + Math.cos(a) * 20, ky + Math.sin(a) * 20], [kx + Math.cos(a) * 24, ky + Math.sin(a) * 24]], rng, { width: 2.3, color: C.brassDark, closed: false });
    }
    shape(ctx, ellipsePts(kx, ky, 15, 15, 20), rng, C.dark, { inkW: 4.6, amp: 0.7 });
    const face = shape(ctx, ellipsePts(kx, ky, 10.2, 10.2, 18), rng, C.brass, { inkW: 3, amp: 0.6 });
    ctx.save(); drawPath(ctx, face); ctx.clip();
    drawPath(ctx, polyPts([[kx - 11, ky - 2], [kx - 4, ky - 11], [kx + 1, ky - 10], [kx - 5, ky - 1]], 8));
    ctx.fillStyle = C.brassLight; ctx.fill();
    drawPath(ctx, polyPts([[kx + 2, ky + 4], [kx + 11, ky - 1], [kx + 11, ky + 4], [kx + 3, ky + 11]], 8));
    ctx.fillStyle = C.brassDark; ctx.fill();
    ctx.restore();
    const a = knobAngles[i];
    ink(ctx, [[kx, ky], [kx + Math.cos(a) * 8.6, ky + Math.sin(a) * 8.6]], rng, { width: 3.4, color: '#241a14', closed: false });
    // 旋钮下方小铭文
    ink(ctx, [[kx - 10, 196], [kx - 2, 195.6]], rng, { width: 2, color: C.brassDark, closed: false });
    ink(ctx, [[kx + 3, 195.6], [kx + 10, 195]], rng, { width: 2, color: C.brassDark, closed: false });
  }

  // 状态指示灯座（暗色凹槽 + 未点亮镜片；点亮在 indicators 层）
  const bezel = shape(ctx, roundRectPts(188, 152, 64, 38, 8, 10), rng, '#2b2420', { inkW: 4.2, amp: 0.7 });
  ctx.save(); drawPath(ctx, bezel); ctx.clip();
  ink(ctx, [[192, 154], [200, 153], [204, 154]], rng, { width: 2, color: 'rgba(255,240,210,0.28)', closed: false });
  ctx.restore();
  for (let i = 0; i < LAMPS.length; i++) {
    shape(ctx, ellipsePts(LAMPS[i].x, LAMPS[i].y, 5.8, 5.8, 14), rng, '#493f36', { inkW: 2.6, amp: 0.35 });
    ctx.fillStyle = 'rgba(255,240,210,0.22)';
    ctx.beginPath(); ctx.arc(LAMPS[i].x - 1.8, LAMPS[i].y - 1.8, 1.5, 0, Math.PI * 2); ctx.fill();
    ink(ctx, [[LAMPS[i].x - 5, LAMPS[i].y + 11], [LAMPS[i].x + 5, LAMPS[i].y + 11]], rng, { width: 2, color: C.brassDark, closed: false });
  }

  // 青绿 CRT 显示屏（边框 + 暗屏底；数据条在 indicators 层）
  shape(ctx, roundRectPts(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, 5, 10), rng, C.dark, { inkW: 4.2, amp: 0.7 });
  shape(ctx, roundRectPts(SCREEN.x + 4, SCREEN.y + 4, SCREEN.w - 8, SCREEN.h - 8, 3, 8), rng, C.tealDark, { inkW: 2.4, amp: 0.5 });
  ctx.save(); drawPath(ctx, roundRectPts(SCREEN.x + 4, SCREEN.y + 4, SCREEN.w - 8, SCREEN.h - 8, 3, 8)); ctx.clip();
  drawPath(ctx, polyPts([[SCREEN.x + 4, SCREEN.y + 4], [SCREEN.x + 18, SCREEN.y + 4], [SCREEN.x + 8, SCREEN.y + SCREEN.h - 4], [SCREEN.x + 4, SCREEN.y + SCREEN.h - 4]], 8));
  ctx.fillStyle = 'rgba(220,245,235,0.22)'; ctx.fill();
  ctx.restore();
}

// ============ 2) glow：暖橙炉圈发光（4 帧脉冲） ============
const GLOW_LEVELS = [0.42, 0.78, 1.0, 0.72];
function drawGlow(ctx, frame) {
  const k = GLOW_LEVELS[frame];
  const rng = makeRng(100 + frame * 13);
  for (const r of RINGS) {
    const p = Math.min(1, k * r.power);
    for (const [scale, alpha, col] of [[1.5, 0.15, C.ember], [1.18, 0.22, C.ember], [0.88, 0.22, C.emberLight]]) {
      const blob = wobble(ellipsePts(r.x, r.y, r.rx * scale, r.ry * scale, 22), rng, 1.6);
      drawPath(ctx, blob); ctx.save(); ctx.globalAlpha = alpha * p; ctx.fillStyle = col; ctx.fill(); ctx.restore();
    }
    for (const [rk, w, col] of [[1, 6.2, C.ember], [1, 3.4, C.emberLight], [0.66, 4.6, C.ember], [0.66, 2.4, C.emberLight], [0.34, 3.2, C.ember], [0.34, 1.8, C.emberPale]]) {
      const pts = wobble(ellipsePts(r.x, r.y, r.rx * rk, r.ry * rk, 24), rng, 0.9);
      ctx.save(); ctx.globalAlpha = 0.45 + 0.55 * p; ink(ctx, pts, rng, { width: w, color: col }); ctx.restore();
    }
    const core = wobble(ellipsePts(r.x, r.y, 8.5, 6.2, 14), rng, 0.8);
    drawPath(ctx, core); ctx.save(); ctx.globalAlpha = 0.9 * p; ctx.fillStyle = C.emberPale; ctx.fill(); ctx.restore();
    const n = 6 + Math.round(k * 5);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2 + frame * 0.45;
      const x1 = r.x + Math.cos(a) * r.rx * 1.14, y1 = r.y + Math.sin(a) * r.ry * 1.14;
      const x2 = r.x + Math.cos(a) * r.rx * (1.3 + 0.1 * p), y2 = r.y + Math.sin(a) * r.ry * (1.3 + 0.1 * p);
      ctx.save(); ctx.globalAlpha = 0.8 * p;
      ink(ctx, [[x1, y1], [x2, y2]], rng, { width: 3, color: C.emberLight, closed: false });
      ctx.restore();
    }
  }
}

// ============ 3) energy：卡通蒸汽卷须（2 个大炉圈各 3 条） ============
function drawEnergy(ctx, frame) {
  const rng = makeRng(300 + frame * 17);
  const phase = frame / 4;
  for (let i = 0; i < RINGS.length; i++) {
    const r = RINGS[i];
    for (let s = 0; s < 3; s++) {
      const x0 = r.x + (s - 1) * 16;
      const pts = [];
      for (let t = 0; t <= 12; t++) {
        const p = t / 12;
        const y = r.y - 6 - p * 52;
        const wave = Math.sin(p * Math.PI * 2.1 + phase * Math.PI * 2 + s * 1.6 + i * 1.3) * 7.5 * (0.3 + p);
        pts.push([x0 + wave, y]);
      }
      ctx.save();
      ctx.globalAlpha = 0.9;
      ink(ctx, pts, rng, { width: 6.6, color: C.ink, closed: false });
      ink(ctx, pts, rng, { width: 3.7, color: '#f4eed9', closed: false });
      ctx.restore();
    }
  }
  for (let j = 0; j < 8; j++) {
    const r = RINGS[(j + frame) % RINGS.length];
    const p = ((j * 0.17 + phase) % 1);
    const x = r.x + Math.sin(j * 2.3 + frame) * 24;
    const y = r.y - 10 - p * 48;
    const rad = 2.6 * (1 - p * 0.5);
    drawPath(ctx, ellipsePts(x, y, rad, rad, 8)); ctx.fillStyle = C.emberLight; ctx.fill();
    ink(ctx, ellipsePts(x, y, rad, rad, 8), rng, { width: 1.5, color: C.ink });
  }
}

// ============ 4) indicators：状态指示灯/信号灯/屏幕（5 帧对应状态） ============
// frame 0: OFF（自动化禁用/停机）→ 红
// frame 1: ON（待机/自动化已使能）→ 绿 + 青绿
// frame 2/3/4: WORKING 三种脉冲相位 → 信号灯/工作灯暖橙，屏幕数据条跳动
function drawIndicators(ctx, frame) {
  const rng = makeRng(500 + frame * 7);
  const mode = ['off', 'standby', 'workA', 'workB', 'workC'][frame];

  // ---- 顶部信号灯 ----
  if (mode === 'off') {
    lampLens(ctx, BEACON.x, BEACON.y, BEACON.r - 2.6, rng, C.redWarn, { glow: 0.75 });
    // 镜片底色偏红的暗角
  } else if (mode === 'standby') {
    lampLens(ctx, BEACON.x, BEACON.y, BEACON.r - 2.6, rng, C.green, { glow: 0.75 });
  } else {
    const k = mode === 'workB' ? 1.0 : mode === 'workA' ? 0.75 : 0.88;
    lampLens(ctx, BEACON.x, BEACON.y, BEACON.r - 2.6, rng, C.emberLight, { glow: 0.55 + 0.45 * k });
    // 工作脉冲：额外小亮环
    ctx.save(); ctx.globalAlpha = 0.5 * k;
    ink(ctx, wobble(ellipsePts(BEACON.x, BEACON.y, BEACON.r - 4, BEACON.r - 4, 14), rng, 0.4), rng, { width: 2.2, color: C.emberPale });
    ctx.restore();
  }

  // ---- 面板三盏指示灯 ----
  // 0=自动化信号（红=禁用 / 绿=使能）；1=工作（橙）；2=电源/就绪（青绿）
  const autoColor = mode === 'off' ? C.redWarn : C.green;
  lampLens(ctx, LAMPS[0].x, LAMPS[0].y, 5.4, rng, autoColor, { glow: 0.65 });
  if (mode === 'off') {
    // 工作/电源灯熄灭：保持 body 里的暗镜片（不覆盖）
  } else if (mode === 'standby') {
    lampLens(ctx, LAMPS[2].x, LAMPS[2].y, 5.4, rng, C.tealLight, { glow: 0.55 });
  } else {
    const k = mode === 'workB' ? 1.0 : mode === 'workA' ? 0.7 : 0.9;
    lampLens(ctx, LAMPS[1].x, LAMPS[1].y, 5.4, rng, C.emberLight, { glow: 0.55 + 0.45 * k });
    lampLens(ctx, LAMPS[2].x, LAMPS[2].y, 5.4, rng, C.tealLight, { glow: 0.55 });
  }

  // ---- CRT 屏幕数据条 ----
  ctx.save();
  drawPath(ctx, roundRectPts(SCREEN.x + 4, SCREEN.y + 4, SCREEN.w - 8, SCREEN.h - 8, 3, 8));
  ctx.clip();
  if (mode === 'off') {
    ctx.fillStyle = 'rgba(60,24,20,0.6)'; ctx.fillRect(SCREEN.x + 4, SCREEN.y + 4, SCREEN.w - 8, SCREEN.h - 8);
    ctx.fillStyle = C.redWarn; ctx.fillRect(SCREEN.x + 10, SCREEN.y + 17, 6, 6);
    ctx.fillStyle = 'rgba(224,79,58,0.55)';
    for (let i = 0; i < 2; i++) ctx.fillRect(SCREEN.x + 21 + i * 8, SCREEN.y + 12 + i * 4, 5, 14 - i * 4);
  } else if (mode === 'standby') {
    ctx.fillStyle = 'rgba(180,235,225,0.8)';
    for (let i = 0; i < 3; i++) ctx.fillRect(SCREEN.x + 10 + i * 8, SCREEN.y + 21 - i * 3, 5, 7 + i * 3);
    ctx.fillStyle = 'rgba(190,245,230,0.9)'; ctx.fillRect(SCREEN.x + 11, SCREEN.y + 9, 4, 2.4);
  } else {
    const k = mode === 'workB' ? 1.0 : mode === 'workA' ? 0.78 : 0.9;
    const heights = mode === 'workA' ? [9, 15, 11, 6] : mode === 'workB' ? [14, 8, 16, 12] : [11, 16, 7, 13];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i === (mode === 'workA' ? 1 : mode === 'workB' ? 2 : 1) ? C.emberPale : C.emberLight;
      ctx.globalAlpha = 0.75 + 0.25 * k;
      ctx.fillRect(SCREEN.x + 7 + i * 7.2, SCREEN.y + 25 - heights[i], 4.8, heights[i]);
    }
    ctx.globalAlpha = 1;
    // 扫描高光
    ctx.fillStyle = 'rgba(255,250,220,0.35)';
    const sx = SCREEN.x + 4 + ((frame * 9) % (SCREEN.w - 10));
    ctx.fillRect(sx, SCREEN.y + 4, 3, SCREEN.h - 8);
  }
  ctx.restore();
}

// ============ 5) place：白色手绘线稿 ============
function drawPlace(ctx, rng) {
  const line = 'rgba(246,250,244,0.84)';
  const soft = 'rgba(246,250,244,0.5)';
  const inkd = (pts, width = 4.2, color = line) => {
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      if ((i % 7) === 6) continue;
      inkStroke(ctx, [pts[i], pts[(i + 1) % n]], rng, { width: width * (0.85 + rng() * 0.3), color, closed: false });
    }
  };
  // 机身 + 侧板分界
  inkd(wobble(roundRectPts(24, 70, 292, 146, 15, 14), rng, 1.0), 4.8);
  inkd(wobble(polyPts([[58, 70], [54, 216]], 12), rng, 0.8), 3, soft);
  inkd(wobble(polyPts([[288, 70], [286, 216]], 12), rng, 0.8), 3, soft);
  inkd(wobble(roundRectPts(30, 196, 280, 20, 8, 12), rng, 0.8), 3.4);
  for (const cx of [62, 170, 278]) inkd(wobble(roundRectPts(cx - 15, 208, 30, 25, 6, 10), rng, 0.8), 3.2);
  for (const hx of [6, 318]) inkd(wobble(roundRectPts(hx, 106, 18, 34, 7, 10), rng, 0.8), 3.2);
  // 矮烟囱
  inkd(bezierPts([286, 74], [288, 58], [298, 50], [312, 49], 12).concat([[322, 50]]), 3.8);
  // 顶部信号灯
  inkd(wobble(roundRectPts(BEACON.x - 4, 44, 8, 28, 3, 8), rng, 0.6), 3);
  inkd(wobble(ellipsePts(BEACON.x, BEACON.y, BEACON.r + 1.5, BEACON.r + 1.5, 16), rng, 0.6), 3.4);
  inkd(wobble(ellipsePts(BEACON.x, BEACON.y, BEACON.r - 2.4, BEACON.r - 2.4, 14), rng, 0.5), 2.4, soft);
  // 灶面 + 两个大炉圈
  const glassPts = wobble(polyPts([[52, 58], [294, 57], [309, 132], [38, 132]], 14), rng, 1.0);
  inkd(glassPts, 3.8);
  for (const r of RINGS) {
    inkd(wobble(ellipsePts(r.x, r.y, r.rx, r.ry, 24), rng, 1.0), 3.4);
    inkd(wobble(ellipsePts(r.x, r.y, r.rx * 0.66, r.ry * 0.66, 20), rng, 0.8), 2.8, soft);
    inkd(wobble(ellipsePts(r.x, r.y, r.rx * 0.34, r.ry * 0.34, 14), rng, 0.6), 2.4, soft);
  }
  // 红色控制面板 + 旋钮 + 灯座 + 屏幕
  inkd(wobble(roundRectPts(34, 142, 272, 58, 10, 12), rng, 0.9), 3.4);
  for (const kx of [86, 148]) {
    inkd(wobble(ellipsePts(kx, 174, 15, 15, 18), rng, 0.8), 3);
    inkd(wobble(ellipsePts(kx, 174, 10.2, 10.2, 16), rng, 0.6), 2.4, soft);
  }
  inkd(wobble(roundRectPts(188, 152, 64, 38, 8, 10), rng, 0.7), 3);
  for (const l of LAMPS) inkd(wobble(ellipsePts(l.x, l.y, 5.8, 5.8, 12), rng, 0.5), 2.4, soft);
  inkd(wobble(roundRectPts(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, 5, 10), rng, 0.7), 3);
  inkd(wobble(roundRectPts(SCREEN.x + 4, SCREEN.y + 4, SCREEN.w - 8, SCREEN.h - 8, 3, 8), rng, 0.5), 2.2, soft);
}

// ============ 6) ui：建造菜单图标（128x128，原版图标风） ============
function drawUI(ctx, rng) {
  softShadow(ctx, 64, 113, 50, 7, 0.5);
  for (const cx of [34, 94]) shape(ctx, roundRectPts(cx - 7, 101, 14, 13, 4, 8), rng, C.dark, { inkW: 3.8, amp: 0.5 });
  // 矮烟囱
  const flue = bezierPts([98, 40], [99, 29], [106, 23], [116, 22], 8).concat([[122, 22]]);
  copperPipe(ctx, flue, rng, { width: 5.2 });
  shape(ctx, ellipsePts(122.5, 22, 4.2, 4.8, 10), rng, C.brassDark, { inkW: 2.6, amp: 0.35 });
  // 顶部信号灯（橙黄工作态）
  shape(ctx, roundRectPts(26, 34, 6, 14, 2, 6), rng, C.dark, { inkW: 3, amp: 0.4 });
  shape(ctx, ellipsePts(29, 29, 8.2, 8.2, 14), rng, C.dark, { inkW: 3.6, amp: 0.45 });
  lampLens(ctx, 29, 29, 4.6, rng, C.emberLight, { glow: 0.6 });
  // 机身：奶油主壳 + 窄红侧板 + 红底边
  const shell = shape(ctx, roundRectPts(16, 37, 96, 68, 10, 10), rng, C.cream, { inkW: 5.6, amp: 0.9 });
  ctx.save(); drawPath(ctx, shell); ctx.clip();
  drawPath(ctx, polyPts([[16, 37], [25, 37], [22, 105], [16, 105]], 10)); ctx.fillStyle = C.red; ctx.fill();
  drawPath(ctx, polyPts([[16, 37], [20, 37], [18, 105], [16, 105]], 10)); ctx.fillStyle = C.redLight; ctx.fill();
  drawPath(ctx, polyPts([[104, 37], [112, 37], [112, 105], [107, 105]], 10)); ctx.fillStyle = C.redDark; ctx.fill();
  drawPath(ctx, polyPts([[24, 37], [104, 37], [104, 43], [23, 43]], 10)); ctx.fillStyle = C.creamLight; ctx.fill();
  drawPath(ctx, polyPts([[16, 94], [112, 91], [112, 105], [16, 105]], 10)); ctx.fillStyle = C.red; ctx.fill();
  drawPath(ctx, polyPts([[16, 94], [112, 91], [112, 96], [16, 99]], 10)); ctx.fillStyle = C.redLight; ctx.fill();
  drawPath(ctx, polyPts([[16, 100], [112, 98], [112, 105], [16, 105]], 10)); ctx.fillStyle = C.redDeep; ctx.fill();
  brushStroke(ctx, 30, 42, 62, 41, rng, { color: 'rgba(255,252,240,0.8)', width: 2.8 });
  ctx.restore();
  // 玻璃灶面 + 两个大炉圈
  const glassPts = wobble(polyPts([[31, 31], [99, 30], [106, 63], [23, 63]], 10), rng, 0.7);
  drawPath(ctx, glassPts); ctx.fillStyle = C.glass; ctx.fill();
  ctx.save(); drawPath(ctx, glassPts); ctx.clip();
  drawPath(ctx, polyPts([[31, 31], [60, 31], [44, 63], [23, 63]], 10)); ctx.fillStyle = C.glassMid; ctx.fill();
  ctx.fillStyle = 'rgba(190,214,224,0.25)';
  ctx.save(); ctx.rotate(-0.5); ctx.fillRect(28, -30, 8, 130); ctx.fillRect(66, -30, 4, 130); ctx.restore();
  ctx.restore();
  ink(ctx, glassPts, rng, { width: 4.8 });
  for (const [x, y] of [[46, 47], [83, 47]]) {
    drawPath(ctx, wobble(ellipsePts(x, y, 18, 12.5, 16), rng, 1.2));
    ctx.fillStyle = 'rgba(223,123,41,0.35)'; ctx.fill();
    for (const [rk, w, col] of [[1, 3.6, C.ember], [1, 1.8, C.emberLight], [0.62, 2.8, C.ember], [0.62, 1.5, C.emberPale]]) {
      ink(ctx, wobble(ellipsePts(x, y, 13 * rk, 8.6 * rk, 16), rng, 0.6), rng, { width: w, color: col });
    }
    drawPath(ctx, wobble(ellipsePts(x, y, 2.8, 2.2, 8), rng, 0.3)); ctx.fillStyle = C.emberPale; ctx.fill();
  }
  // 奶油控制面板
  const panel = shape(ctx, roundRectPts(21, 67, 86, 27, 6, 8), rng, C.cream, { inkW: 4.2, amp: 0.7 });
  ctx.save(); drawPath(ctx, panel); ctx.clip();
  drawPath(ctx, polyPts([[21, 67], [107, 67], [107, 73], [21, 73]], 8)); ctx.fillStyle = C.creamLight; ctx.fill();
  drawPath(ctx, polyPts([[21, 87], [107, 86], [107, 93], [21, 93]], 8)); ctx.fillStyle = C.creamDark; ctx.fill();
  ink(ctx, wobble(roundRectPts(24, 70, 80, 21, 5, 8), rng, 0.5), rng, { width: 2.2, color: C.red });
  ctx.restore();
  // 两个黄铜旋钮
  for (let i = 0; i < 2; i++) {
    const kx = 37 + i * 21, ky = 81;
    shape(ctx, ellipsePts(kx, ky, 7.2, 7.2, 14), rng, C.dark, { inkW: 3.1, amp: 0.4 });
    shape(ctx, ellipsePts(kx, ky, 4.6, 4.6, 12), rng, C.brass, { inkW: 2, amp: 0.35 });
    const a = i === 0 ? -0.9 : -2.2;
    ink(ctx, [[kx, ky], [kx + Math.cos(a) * 4.2, ky + Math.sin(a) * 4.2]], rng, { width: 2.1, color: '#241a14', closed: false });
  }
  // 状态灯座 + 两盏灯
  shape(ctx, roundRectPts(66, 69, 20, 13, 3, 6), rng, '#2b2420', { inkW: 2.6, amp: 0.4 });
  lampLens(ctx, 72, 75.5, 3.2, rng, C.green, { glow: 0.45 });
  lampLens(ctx, 80, 75.5, 3.2, rng, C.emberLight, { glow: 0.5 });
  // 青绿屏
  shape(ctx, roundRectPts(89, 69, 15, 17, 3, 6), rng, C.dark, { inkW: 2.6, amp: 0.4 });
  shape(ctx, roundRectPts(91.2, 71.2, 10.6, 12.6, 2, 5), rng, C.teal, { inkW: 1.6, amp: 0.3 });
  ctx.fillStyle = C.emberLight; ctx.fillRect(93, 77, 2.8, 5);
  ctx.fillStyle = C.emberPale; ctx.fillRect(96.8, 75.5, 2.8, 6.5);
  // 铆钉
  rivet(ctx, 30, 46, 2, rng, C.brass);
  rivet(ctx, 98, 46, 2, rng, C.brass);
}

emit('body_0.png', drawBody, W, H, 31);
for (let f = 0; f < 4; f++) emit(`glow_${f}.png`, (ctx) => drawGlow(ctx, f), W, H, 31);
for (let f = 0; f < 4; f++) emit(`energy_${f}.png`, (ctx) => drawEnergy(ctx, f), W, H, 31);
for (let f = 0; f < 5; f++) emit(`indicators_${f}.png`, (ctx) => drawIndicators(ctx, f), W, H, 31);
emit('place_0.png', drawPlace, W, H, 31);
emit('ui_0.png', drawUI, 128, 128, 31);

console.log('已生成 v4（原版图标风 + 状态指示灯）commercial_induction 贴图到', outDir);
