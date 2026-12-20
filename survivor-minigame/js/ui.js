// 即时模式 Canvas UI：按钮 / 文本 / 卡片 / 命中检测
'use strict';
const { ctx, W, H } = require('./platform.js');

let zones = [];
function clearZones() { zones = []; }
function hitTest(x, y) {
  // 后注册的先命中（上层按钮优先）
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i];
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) { z.cb(); return true; }
  }
  return false;
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(str, x, y, size, color, align = 'center', bold = true) {
  ctx.font = (bold ? 'bold ' : '') + size + 'px sans-serif';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// 简单换行绘制，返回占用行数
function wrapText(str, x, y, maxW, size, color, lineH) {
  ctx.font = size + 'px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  let line = '', row = 0;
  for (const ch of str) {
    if (ctx.measureText(line + ch).width > maxW && line) {
      ctx.fillText(line, x, y + row * lineH);
      line = ch; row++;
    } else line += ch;
  }
  if (line) { ctx.fillText(line, x, y + row * lineH); row++; }
  return row;
}

function button(cx, cy, w, h, label, style, cb) {
  const x = cx - w / 2, y = cy - h / 2;
  const bg = style === 'primary' ? '#ffb02e' : style === 'share' ? '#22c55e' : 'rgba(255,255,255,.14)';
  const fg = style === 'primary' ? '#5b3600' : style === 'share' ? '#fff' : '#dde';
  roundRect(x, y, w, h, 12);
  ctx.fillStyle = bg; ctx.fill();
  if (style === 'primary') { ctx.fillStyle = '#d98f12'; roundRect(x, y + h - 4, w, 4, 2); ctx.fill(); }
  text(label, cx, cy, Math.min(17, h * 0.4), fg);
  zones.push({ x, y, w, h, cb });
}

function dim(alpha = 0.82) {
  ctx.fillStyle = `rgba(10,12,24,${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

function addZone(x, y, w, h, cb) { zones.push({ x, y, w, h, cb }); }

module.exports = { clearZones, hitTest, roundRect, text, wrapText, button, dim, addZone };
