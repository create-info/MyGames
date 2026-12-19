// Canvas 绘制原语
import { ctx, PALETTE } from './adapter.js';

export function roundRect(x, y, w, h, r = 16, fill = PALETTE.surface, stroke = null, lineWidth = 2) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}

export function text(str, x, y, size = 28, color = PALETTE.ink, weight = 400, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(String(str), x, y);
  ctx.textAlign = 'left';
}

export function wrapText(str, x, y, maxWidth, size = 24, color = PALETTE.muted, lineHeight = 34, maxLines = 6) {
  ctx.fillStyle = color;
  ctx.font = `400 ${size}px sans-serif`;
  ctx.textAlign = 'left';
  const chars = String(str).split('');
  let line = '', lines = [];
  for (const ch of chars) {
    if (ctx.measureText(line + ch).width > maxWidth && line) { lines.push(line); line = ch; }
    else line += ch;
    if (lines.length >= maxLines) break;
  }
  if (line && lines.length < maxLines) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
  return y + lines.length * lineHeight;
}

export function button(buttons, id, label, x, y, w, h, opts = {}) {
  const primary = !!opts.primary;
  roundRect(x, y, w, h, opts.radius ?? 18,
    opts.disabled ? '#e8e2d6' : primary ? PALETTE.ink : PALETTE.surface,
    opts.disabled ? PALETTE.line : primary ? PALETTE.ink : PALETTE.line, 2);
  text(label, x + w / 2, y + h / 2 + (opts.size || 26) / 3, opts.size || 26,
    opts.disabled ? PALETTE.muted : primary ? PALETTE.paper : PALETTE.ink,
    primary ? 700 : 500, 'center');
  buttons.push({ id, x, y, w, h, data: opts.data });
}

export function toggle(buttons, id, label, desc, x, y, w, checked) {
  roundRect(x, y, w, 96, 14, PALETTE.surface, checked ? PALETTE.accent : PALETTE.line, 2);
  text(label, x + 24, y + 42, 26, PALETTE.ink, 600);
  if (desc) text(desc, x + 24, y + 74, 19, PALETTE.muted);
  roundRect(x + w - 78, y + 30, 54, 30, 15, checked ? PALETTE.accent : PALETTE.line);
  ctx.beginPath();
  ctx.arc(x + w - (checked ? 51 : 27), y + 45, 11, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.paper; ctx.fill();
  buttons.push({ id, x, y, w, h: 96, data: { checked } });
}

export function statBar(label, value, x, y, w, color = PALETTE.ink) {
  text(label, x, y + 18, 24, PALETTE.muted);
  roundRect(x + 104, y + 4, w - 160, 14, 7, PALETTE.line);
  roundRect(x + 104, y + 4, Math.max(4, (w - 160) * Math.max(0, Math.min(100, value)) / 100), 14, 7, color);
  text(String(Math.round(value)), x + w - 28, y + 18, 24, PALETTE.muted, 400, 'right');
}

export function header(title, subtitle, seed) {
  roundRect(0, 0, 750, 120, 0, PALETTE.ink);
  text(title, 36, 62, 34, PALETTE.paper, 800);
  if (subtitle) text(subtitle, 36, 96, 20, '#b9c4ca');
  if (seed) text(`SEED ${seed}`, 714, 62, 22, PALETTE.accent, 700, 'right');
}

// 程序化角色头像：同一 seed 永远长一样，无需图片资源。
// 程序化头像：柔和渐变与克制五官，避免卡通大眼。
export function avatar(cx, seed, x, y, r = 24, isPlayer = false) {
  let h = seed >>> 0;
  const pick = (n) => { h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return h % n; };
  const skins = [['#f6d3b6', '#d9a984'], ['#eec2a0', '#c98f6c'], ['#d9a57c', '#ae7452'], ['#bd815e', '#8d5a3f'], ['#956344', '#6b432f']];
  const hairs = ['#33271f', '#5b3b24', '#8a6642', '#2b3944', '#6e4a36'];
  const shirts = ['#d9693f', '#3f7d63', '#4a6b95', '#7a6396', '#bd8a3c', '#6b7c85'];
  const [skinLight, skinShade] = skins[pick(skins.length)];
  const hair = hairs[pick(hairs.length)];
  const shirt = shirts[pick(shirts.length)];
  const style = pick(4);
  const ell = (px, py, rx, ry, fill) => {
    cx.beginPath(); cx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    cx.fillStyle = fill; cx.fill();
  };

  // 背景
  ell(x, y, r * 1.18, r * 1.18, '#f6f1e7');
  // 肩与衣服
  cx.beginPath();
  cx.moveTo(x - r * 1.5, y + r * 1.9);
  cx.quadraticCurveTo(x - r * 1.3, y + r * .9, x, y + r * .85);
  cx.quadraticCurveTo(x + r * 1.3, y + r * .9, x + r * 1.5, y + r * 1.9);
  cx.closePath(); cx.fillStyle = shirt; cx.fill();
  // 脖子
  ell(x, y + r * .82, r * .28, r * .35, skinShade);
  ell(x, y + r * .72, r * .25, r * .3, skinLight);
  // 耳
  ell(x - r * .92, y + r * .1, r * .14, r * .2, skinShade);
  ell(x + r * .92, y + r * .1, r * .14, r * .2, skinShade);
  // 脸
  let g = null;
  try {
    g = cx.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, skinLight); g.addColorStop(1, skinShade);
  } catch { g = null; }
  ell(x, y, r * .86, r * 1.0, g || skinLight);
  // 头发
  cx.fillStyle = hair; cx.beginPath();
  if (style === 0) cx.ellipse(x, y - r * .38, r * .92, r * .55, 0, Math.PI, 0);
  else if (style === 1) cx.arc(x, y - r * .22, r * .95, Math.PI * 1.02, Math.PI * 1.98);
  else if (style === 2) { cx.arc(x - r * .4, y - r * .34, r * .56, 0, Math.PI * 2); cx.arc(x + r * .4, y - r * .36, r * .52, 0, Math.PI * 2); }
  else cx.ellipse(x, y - r * .48, r * .98, r * .42, 0, 0, Math.PI * 2);
  cx.fill();
  // 眉
  cx.strokeStyle = hair; cx.lineWidth = Math.max(.8, r * .055); cx.lineCap = 'round';
  cx.beginPath();
  cx.moveTo(x - r * .52, y - r * .18); cx.lineTo(x - r * .2, y - r * .24);
  cx.moveTo(x + r * .2, y - r * .24); cx.lineTo(x + r * .52, y - r * .18);
  cx.stroke();
  // 眼（小、杏仁形）
  [-1, 1].forEach(side => {
    const ex = x + side * r * .36, ey = y + r * .02;
    ell(ex, ey, r * .13, r * .085, '#f7f3ea');
    ell(ex, ey, r * .055, r * .055, '#4a5b52');
    ell(ex, ey, r * .025, r * .025, '#1d2b36');
  });
  // 鼻嘴
  cx.strokeStyle = 'rgba(90,60,45,.35)'; cx.lineWidth = .8;
  cx.beginPath(); cx.moveTo(x, y + r * .12); cx.lineTo(x - r * .05, y + r * .32); cx.stroke();
  cx.strokeStyle = '#a4615a'; cx.lineWidth = Math.max(.8, r * .05);
  cx.beginPath(); cx.moveTo(x - r * .18, y + r * .48); cx.quadraticCurveTo(x, y + r * .58, x + r * .18, y + r * .48); cx.stroke();
  if (isPlayer) {
    cx.beginPath(); cx.arc(x, y, r * 1.12, 0, Math.PI * 2);
    cx.strokeStyle = PALETTE.accent; cx.lineWidth = 2; cx.stroke();
  }
}

export function divider(y) {
  ctx.strokeStyle = PALETTE.line; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(36, y); ctx.lineTo(714, y); ctx.stroke();
}
