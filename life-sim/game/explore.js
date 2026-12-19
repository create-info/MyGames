// 人生旅行团 · 可探索场景原型
// 角色可在地图上走动、进入场景、与对象互动、收集足迹。
import { SCENES, hotspotsFor, panelData, drawScene } from './scenes.js';

const canvas = document.getElementById('world');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const $ = (id) => document.getElementById(id);

const LOCATIONS = Object.keys(SCENES);
const STAMP_KEY = 'lifeodds.stamps';
let stamps = [];
try { stamps = JSON.parse(localStorage.getItem(STAMP_KEY) || '[]'); } catch { stamps = []; }

let mode = 'map';
let playerX = 160;
let current = null;
let selectedHotspot = null;
let targetX = null;
let keyLeft = false, keyRight = false;
let last = performance.now();
let t = 0;

const colors = { skin: '#e3ad86', hair: '#33271f', shirt: '#e2643a', pants: '#1d2b36' };

// 真实素材：有图片就用图片，没有则回退到程序化美术
const imageCache = new Map();
function getImage(path) {
  if (!imageCache.has(path)) {
    const img = new Image();
    img.src = path;
    imageCache.set(path, img);
  }
  return imageCache.get(path);
}
function readyImage(path) {
  const img = getImage(path);
  return img.complete && img.naturalWidth > 0 ? img : null;
}


function updateStamps() {
  $('stampCount').textContent = `足迹 ${stamps.length}/${LOCATIONS.length}`;
}
function addStamp(id) {
  if (!stamps.includes(id)) stamps.push(id);
  try { localStorage.setItem(STAMP_KEY, JSON.stringify(stamps)); } catch { /* ignore */ }
  updateStamps();
}

function drawPerson(x, y, s, walking, time) {
  const bob = walking ? Math.sin(time * 12) * 2 * s : 0;
  const portrait = readyImage('./assets/characters/avatar.png');
  if (portrait) {
    const h = 62 * s;
    const w = h * (portrait.naturalWidth / portrait.naturalHeight);
    ctx.drawImage(portrait, x - w / 2, y - h + bob / 2, w, h);
    return;
  }
  const leg = walking ? Math.sin(time * 12) * 5 * s : 0;
  ctx.save(); ctx.translate(x, y + bob);
  // 影子
  ctx.beginPath(); ctx.ellipse(0, 2 * s, 16 * s, 4 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(29,43,54,.18)'; ctx.fill();
  // 腿
  ctx.strokeStyle = colors.pants; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-3 * s, -18 * s); ctx.lineTo(-3 * s + leg, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(3 * s, -18 * s); ctx.lineTo(3 * s - leg, 0); ctx.stroke();
  // 身体
  ctx.fillStyle = colors.shirt;
  ctx.beginPath();
  ctx.moveTo(-9 * s, -18 * s); ctx.lineTo(9 * s, -18 * s);
  ctx.lineTo(7 * s, -42 * s); ctx.quadraticCurveTo(0, -47 * s, -7 * s, -42 * s);
  ctx.closePath(); ctx.fill();
  // 手臂
  ctx.strokeStyle = colors.shirt; ctx.lineWidth = 4 * s;
  ctx.beginPath(); ctx.moveTo(-7 * s, -40 * s); ctx.lineTo(-11 * s - leg * .5, -22 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7 * s, -40 * s); ctx.lineTo(11 * s + leg * .5, -22 * s); ctx.stroke();
  // 脖子与头
  ctx.fillStyle = colors.skin; ctx.fillRect(-3 * s, -50 * s, 6 * s, 7 * s);
  ctx.beginPath(); ctx.ellipse(0, -58 * s, 10 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = colors.skin; ctx.fill();
  // 头发
  ctx.beginPath(); ctx.ellipse(0, -64 * s, 10 * s, 6 * s, 0, Math.PI, 0);
  ctx.fillStyle = colors.hair; ctx.fill();
  // 五官
  ctx.fillStyle = '#1d2b36';
  ctx.beginPath(); ctx.arc(-3.5 * s, -58 * s, 1.1 * s, 0, Math.PI * 2);
  ctx.arc(3.5 * s, -58 * s, 1.1 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawMap() {
  const mapImg = readyImage('./assets/locations/map.jpg');
  if (mapImg) {
    ctx.drawImage(mapImg, 0, 0, W, H);
    ctx.fillStyle = 'rgba(245,239,226,.55)';
    ctx.fillRect(0, 0, W, 90);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#cfe0e8'); sky.addColorStop(1, '#f7f1e6');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#b7c9bd';
    ctx.beginPath(); ctx.moveTo(0, 340);
    for (let x = 0; x <= W; x += 120) ctx.lineTo(x, 260 + Math.sin(x / 190) * 40);
    ctx.lineTo(W, 470); ctx.lineTo(0, 470); ctx.fill();
    ctx.fillStyle = '#cabd9e'; ctx.fillRect(0, 430, W, H - 430);
    ctx.fillStyle = '#9aa8ae'; ctx.fillRect(0, 540, W, 110);
    ctx.strokeStyle = '#f0e3b4'; ctx.lineWidth = 5; ctx.setLineDash([40, 36]);
    ctx.beginPath(); ctx.moveTo(0, 595); ctx.lineTo(W, 595); ctx.stroke(); ctx.setLineDash([]);
  }

  LOCATIONS.forEach((id, i) => {
    const x = 110 + i * 155, near = Math.abs(playerX - x) < 78;
    ctx.save();
    if (!mapImg) {
      ctx.fillStyle = 'rgba(29,43,54,.12)';
      ctx.beginPath(); ctx.ellipse(x, 450, 58, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = near ? '#e2643a' : '#efe4cf';
      ctx.fillRect(x - 42, 350, 84, 96);
      ctx.fillStyle = near ? '#b54b2a' : '#a4503f';
      ctx.beginPath(); ctx.moveTo(x - 52, 352); ctx.lineTo(x, 310); ctx.lineTo(x + 52, 352); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff4d8'; ctx.fillRect(x - 24, 380, 20, 22); ctx.fillRect(x + 6, 380, 20, 22);
      ctx.fillStyle = '#6b7c85'; ctx.fillRect(x - 10, 410, 20, 36);
    } else {
      ctx.fillStyle = near ? 'rgba(226,100,58,.9)' : 'rgba(29,43,54,.75)';
      ctx.beginPath(); ctx.arc(x, 420, 16, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 6, 420); ctx.lineTo(x + 6, 420); ctx.moveTo(x, 414); ctx.lineTo(x, 426); ctx.stroke();
    }
    ctx.font = '600 17px sans-serif'; ctx.textAlign = 'center';
    const labelY = mapImg ? 465 : 280;
    ctx.fillStyle = near ? '#e2643a' : '#1d2b36';
    const labelBg = 'rgba(245,239,226,.82)';
    const tw = ctx.measureText(SCENES[id].zh).width;
    ctx.fillStyle = labelBg;
    ctx.beginPath(); ctx.roundRect(x - tw / 2 - 8, labelY - 20, tw + 16, 28, 8); ctx.fill();
    ctx.fillStyle = near ? '#e2643a' : '#1d2b36';
    ctx.fillText(SCENES[id].zh, x, labelY);
    if (stamps.includes(id)) { ctx.fillStyle = '#3f7d63'; ctx.font = '700 13px sans-serif'; ctx.fillText('✓ 已到访', x, labelY + 20); }
    ctx.restore();
  });
  drawPerson(playerX, mapImg ? 610 : 550, mapImg ? 1.7 : 1.5, keyLeft || keyRight || targetX !== null, t);
  ctx.textAlign = 'left';
}

function drawSceneView() {
  const scene = SCENES[current];
  const sceneImg = readyImage('./assets/locations/' + current + '.jpg');
  if (sceneImg) {
    ctx.drawImage(sceneImg, 0, 0, W, H);
    ctx.fillStyle = 'rgba(29,43,54,.18)'; ctx.fillRect(0, 620, W, 100);
  } else {
    drawScene(ctx, W, H, scene, t);
    ctx.fillStyle = 'rgba(29,43,54,.08)'; ctx.fillRect(0, 600, W, 120);
  }
  hotspotsFor(current).forEach((h, i) => {
    const x = h.x * W, y = h.y * H;
    const near = Math.abs(playerX - x) < 70;
    ctx.beginPath(); ctx.arc(x, y, near ? 15 : 9, 0, Math.PI * 2);
    ctx.fillStyle = near ? '#e2643a' : 'rgba(226,100,58,.55)'; ctx.fill();
    ctx.strokeStyle = '#1d2b36'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#1d2b36'; ctx.font = '600 15px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(h.zh, x, y - 22);
  });
  drawPerson(playerX, 655, 2.1, keyLeft || keyRight || targetX !== null, t);
  // 返回地图按钮
  ctx.fillStyle = 'rgba(29,43,54,.85)';
  ctx.beginPath(); ctx.roundRect(20, 20, 130, 44, 10); ctx.fill();
  ctx.fillStyle = '#f5efe2'; ctx.font = '600 16px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('← 返回地图', 85, 49);
  ctx.textAlign = 'left';
}

function nearestLocation() {
  let best = null, dist = Infinity;
  LOCATIONS.forEach((id, i) => {
    const d = Math.abs(playerX - (110 + i * 155));
    if (d < dist) { dist = d; best = id; }
  });
  return dist < 78 ? best : null;
}
function nearestHotspot() {
  let best = null, dist = Infinity;
  hotspotsFor(current).forEach(h => {
    const d = Math.abs(playerX - h.x * W);
    if (d < dist) { dist = d; best = h; }
  });
  return dist < 70 ? best : null;
}

function showBubble(msg) {
  $('bubble').textContent = msg;
  $('bubble').hidden = false;
  clearTimeout(showBubble.timer);
  showBubble.timer = setTimeout(() => { $('bubble').hidden = true; }, 2200);
}

function openPanel(h) {
  selectedHotspot = h;
  const rows = panelData(current, h.id, { country: { zh: SCENES[current].zh, en: SCENES[current].en, weight: 12, life: 75, edu: 8, gdp: 8000, gini: 35, uhc: 70 }, health: 62, edu: 8, wealth: 40, relations: 60, mental: 58, status: 45, conditions: [], policy: { healthcare: false, education: false, insurance: false }, skills: { general: 4, technical: 3, social: 3 }, socialCapital: 20, debt: 0, age: 30, era: 'now', eraMods: { tech: 0 }, occupation: { zh: '技术工人' } }, 'zh-CN');
  $('panelTitle').textContent = h.zh;
  $('panelBody').textContent = SCENES[current].zh + '里，你停下来看了看' + h.zh + '。这里的一切都来自真实统计的简化模拟。';
  $('panelFacts').innerHTML = rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
  $('panel').hidden = false;
}

function action() {
  if (!$('panel').hidden) return;
  if (mode === 'map') {
    const loc = nearestLocation();
    if (loc) { mode = 'scene'; current = loc; playerX = 640; targetX = null; showBubble('进入 ' + SCENES[loc].zh); }
    else showBubble('走近一个地点再进入');
  } else {
    const h = nearestHotspot();
    if (h) openPanel(h);
    else showBubble('走近发光的对象再互动');
  }
}

function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000);
  last = now; t += dt;
  let moving = false;
  if (keyLeft) { playerX -= 260 * dt; moving = true; }
  if (keyRight) { playerX += 260 * dt; moving = true; }
  if (targetX !== null) {
    const d = targetX - playerX;
    if (Math.abs(d) < 5) { playerX = targetX; targetX = null; }
    else { playerX += Math.sign(d) * Math.min(Math.abs(d), 260 * dt); moving = true; }
  }
  playerX = Math.max(60, Math.min(W - 60, playerX));
  if (mode === 'map') drawMap(); else drawSceneView();
  requestAnimationFrame(loop);
}

// 输入
$('left').addEventListener('pointerdown', () => { keyLeft = true; targetX = null; });
$('right').addEventListener('pointerdown', () => { keyRight = true; targetX = null; });
window.addEventListener('pointerup', () => { keyLeft = false; keyRight = false; });
$('action').addEventListener('click', action);
canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width * W, y = (e.clientY - rect.top) / rect.height * H;
  if (mode === 'scene' && x < 160 && y < 80) { mode = 'map'; targetX = null; return; }
  if (!$('panel').hidden) return;
  if (mode === 'map') {
    let best = null, dist = Infinity;
    LOCATIONS.forEach((id, i) => { const d = Math.abs(x - (110 + i * 155)); if (d < dist) { dist = d; best = id; } });
    if (best && dist < 90) { targetX = 110 + LOCATIONS.indexOf(best) * 155; setTimeout(() => { if (mode === 'map' && Math.abs(playerX - targetX) < 6) action(); }, 900); }
  } else {
    let best = null, dist = Infinity;
    hotspotsFor(current).forEach(h => { const d = Math.abs(x - h.x * W); if (d < dist) { dist = d; best = h; } });
    if (best && dist < 60) { targetX = best.x * W; setTimeout(() => { if (mode === 'scene') action(); }, 900); }
  }
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a') keyLeft = true;
  if (e.key === 'ArrowRight' || e.key === 'd') keyRight = true;
  if (e.key === 'Enter' || e.key === ' ') action();
  if (e.key === 'Escape' && mode === 'scene') { mode = 'map'; $('panel').hidden = true; }
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a') keyLeft = false;
  if (e.key === 'ArrowRight' || e.key === 'd') keyRight = false;
});
$('panelClose').addEventListener('click', () => { $('panel').hidden = true; });
$('panelLeave').addEventListener('click', () => { $('panel').hidden = true; });
$('panelCollect').addEventListener('click', () => {
  addStamp(current);
  $('panelCollect').textContent = '✓ 已留下足迹';
  setTimeout(() => { $('panel').hidden = true; $('panelCollect').textContent = '留下足迹'; }, 900);
});

updateStamps();
requestAnimationFrame(loop);

// 调试链接：?scene=school&hotspot=0 直接进入场景并打开互动面板
const query = new URLSearchParams(location.search);
if (query.has('scene') && SCENES[query.get('scene')]) {
  mode = 'scene';
  current = query.get('scene');
  playerX = hotspotsFor(current)[0]?.x * W || 640;
  if (query.has('hotspot')) {
    const hs = hotspotsFor(current);
    const h = hs[Number(query.get('hotspot')) || 0];
    if (h) openPanel(h);
  }
}
document.body.dataset.explore = JSON.stringify({ mode, current, stamps: stamps.length });
