// 回家过年 · 真实场景与拜年任务原型
const canvas = document.getElementById('world');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const $ = (id) => document.getElementById(id);

const SCENES = {
  station: { zh: '火车站', en: 'Railway station', color: '#b9c6cf' },
  home: { zh: '老家堂屋', en: 'Family home', color: '#d9a07a' },
  market: { zh: '年货集市', en: 'New Year market', color: '#d8643a' },
  kitchen: { zh: '厨房', en: 'Kitchen', color: '#c9a76f' },
  street: { zh: '家门口街道', en: 'Neighbourhood street', color: '#a9bcc6' },
  relative: { zh: '亲戚家', en: 'Relatives’ home', color: '#c98a72' },
  temple: { zh: '庙会', en: 'Temple fair', color: '#c8352b' },
  square: { zh: '烟花广场', en: 'Fireworks square', color: '#2b3a55' }
};
const HOTSPOTS = {
  station: [['ticket', '售票口'], ['hall', '候车厅'], ['train', '列车']],
  home: [['door', '大门'], ['couplets', '春联'], ['table', '年夜饭桌']],
  market: [['snacks', '年货摊'], ['lanterns', '灯笼'], ['seller', '摊主']],
  kitchen: [['dough', '面团'], ['pot', '锅'], ['stove', '灶台']],
  street: [['lantern', '红灯笼'], ['snow', '雪'], ['neighbor', '邻居']],
  relative: [['elder', '长辈'], ['kid', '小孩'], ['door', '门口']],
  temple: [['lion', '舞狮'], ['stall', '糖画摊'], ['crowd', '人群']],
  square: [['fireworks', '烟花'], ['crowd', '人群'], ['sky', '夜空']]
};
const LOCATIONS = Object.keys(SCENES);

const TASKS = [
  { id: 't_return', title: '回家', location: 'station', steps: ['ticket', 'hall'], reward: 20, desc: '取票、进候车厅，回家过年。' },
  { id: 't_couplet', title: '贴春联', location: 'home', steps: ['door', 'couplets'], reward: 15, desc: '把大门擦干净，贴上红红的春联。' },
  { id: 't_market', title: '办年货', location: 'market', steps: ['snacks', 'lanterns'], reward: 25, desc: '买点年货，再挑几个红灯笼。' },
  { id: 't_dumpling', title: '包饺子', location: 'kitchen', steps: ['dough', 'pot'], reward: 20, desc: '和面、擀皮，把饺子下锅。' },
  { id: 't_dinner', title: '年夜饭', location: 'home', steps: ['table', 'door'], reward: 50, desc: '摆好年夜饭桌，把家人迎进门。' },
  { id: 't_visit', title: '拜年收红包', location: 'relative', steps: ['elder', 'kid'], reward: 66, desc: '给长辈拜年，再给小孩发个红包。' },
  { id: 't_fair', title: '逛庙会', location: 'temple', steps: ['lion', 'stall'], reward: 20, desc: '看舞狮，再买一个糖画。' },
  { id: 't_fireworks', title: '放烟花', location: 'square', steps: ['fireworks', 'sky'], reward: 30, desc: '点烟花，抬头看夜空。' },
  { id: 't_neighbor', title: '走亲访友', location: 'street', steps: ['neighbor', 'lantern'], reward: 15, desc: '和邻居打个招呼，看看街上的灯笼。' }
];

const SAVE_KEY = 'lifeodds.cny';
let save = { done: [], coins: 0, steps: {}, visited: [] };
try { save = { ...save, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch { /* ignore */ }
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ } }

let activeTask = TASKS.find(t => !save.done.includes(t.id)) || TASKS[0];
let mode = 'map', current = null, playerX = 160, targetX = null;
let keyLeft = false, keyRight = false, last = performance.now(), t = 0, pending = null;

const cache = new Map();
function image(path) {
  if (!cache.has(path)) { const img = new Image(); img.src = path; cache.set(path, img); }
  const img = cache.get(path);
  return img.complete && img.naturalWidth > 0 ? img : null;
}
function step(task) { return save.steps[task.id] || 0; }
function hud() {
  $('taskHud').textContent = `任务：${activeTask.title} (${step(activeTask)}/${activeTask.steps.length})`;
  $('coinHud').textContent = `红包 ¥${save.coins}`;
}
function bubble(msg) {
  $('bubble').textContent = msg; $('bubble').hidden = false;
  clearTimeout(bubble.timer); bubble.timer = setTimeout(() => { $('bubble').hidden = true; }, 2200);
}
function modal(title, body, info, confirm, cb) {
  $('modalTitle').textContent = title; $('modalBody').textContent = body;
  $('modalInfo').innerHTML = info.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
  $('modalConfirm').textContent = confirm; pending = cb; $('modal').hidden = false;
}
function closeModal() { $('modal').hidden = true; pending = null; }

function complete(task) {
  if (!save.done.includes(task.id)) save.done.push(task.id);
  save.coins += task.reward; persist();
  // 与《人生概率》打通：完成春节大事会变成下一局人生的关系与财富加成
  try {
    localStorage.setItem('lifeodds.springBonus', JSON.stringify({
      relations: save.done.length * 2,
      wealth: Math.round(save.coins / 10),
      tasks: save.done.length,
      consumed: false
    }));
  } catch { /* ignore */ }
  const next = TASKS.find(x => !save.done.includes(x.id));
  if (next) activeTask = next;
  hud(); bubble(`完成！收到红包 ¥${task.reward}`);
}

function interact(h) {
  const idx = HOTSPOTS[current].findIndex(x => x[0] === h[0]);
  const label = h[1];
  if (!activeTask || save.done.includes(activeTask.id)) {
    modal(label, '你在这里站了一会儿。年味正浓。', [['地点', SCENES[current].zh]], '知道了', () => {});
    return;
  }
  const s = step(activeTask);
  const expected = activeTask.steps[s];
  if (activeTask.location !== current || h[0] !== expected) {
    modal(label, `${label}就在眼前。不过你现在要做的是「${activeTask.title}」。`,
      [['地点', SCENES[current].zh], ['当前步骤', activeTask.steps[s] || '—']], '继续', () => {});
    return;
  }
  const last = s === activeTask.steps.length - 1;
  modal(label, `${activeTask.desc} 你走到${label}跟前。`,
    [['任务', activeTask.title], ['进度', `${s + 1}/${activeTask.steps.length}`], ['红包', `¥${activeTask.reward}`]],
    last ? '完成' : '完成这一步',
    () => {
      save.steps[activeTask.id] = s + 1; persist();
      if (last) complete(activeTask); else { hud(); bubble('完成一步，继续'); }
    });
}

function drawPerson(x, y, s, walking, time, tint = '#c8352b') {
  const portrait = image('./assets/characters/avatar.png');
  if (portrait) {
    const ph = 66 * s, pw = ph * portrait.naturalWidth / portrait.naturalHeight;
    ctx.drawImage(portrait, x - pw / 2, y - ph + (walking ? Math.sin(time * 12) * 2 : 0), pw, ph);
    return;
  }
  const bob = walking ? Math.sin(time * 12) * 2 * s : 0;
  const leg = walking ? Math.sin(time * 12) * 5 * s : 0;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.beginPath(); ctx.ellipse(0, 2 * s, 16 * s, 4 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(29,43,54,.18)'; ctx.fill();
  ctx.strokeStyle = '#1d2b36'; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-3 * s, -18 * s); ctx.lineTo(-3 * s + leg, 0);
  ctx.moveTo(3 * s, -18 * s); ctx.lineTo(3 * s - leg, 0); ctx.stroke();
  ctx.fillStyle = tint;
  ctx.beginPath(); ctx.moveTo(-9 * s, -18 * s); ctx.lineTo(9 * s, -18 * s);
  ctx.lineTo(7 * s, -42 * s); ctx.quadraticCurveTo(0, -47 * s, -7 * s, -42 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e3ad86';
  ctx.beginPath(); ctx.ellipse(0, -58 * s, 10 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#33271f';
  ctx.beginPath(); ctx.ellipse(0, -64 * s, 10 * s, 6 * s, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#1d2b36';
  ctx.beginPath(); ctx.arc(-3.5 * s, -58 * s, 1.1 * s, 0, Math.PI * 2);
  ctx.arc(3.5 * s, -58 * s, 1.1 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawMap() {
  const mapImg = image('./assets/cny/map.jpg');
  if (mapImg) { ctx.drawImage(mapImg, 0, 0, W, H); ctx.fillStyle = 'rgba(255,246,239,.65)'; ctx.fillRect(0, 0, W, 70); }
  else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#e9b29a'); g.addColorStop(1, '#fff6ef');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#d9c9ad'; ctx.fillRect(0, 430, W, H - 430);
  }
  LOCATIONS.forEach((id, i) => {
    const x = 100 + i * 152, near = Math.abs(playerX - x) < 76;
    const img = image(`./assets/cny/${id}.jpg`);
    ctx.save();
    if (img) {
      ctx.save(); ctx.beginPath(); ctx.roundRect(x - 54, 330, 108, 100, 10); ctx.clip();
      ctx.drawImage(img, x - 54, 330, 108, 100); ctx.restore();
      ctx.strokeStyle = near ? '#c8352b' : '#fff'; ctx.lineWidth = near ? 4 : 2;
      ctx.beginPath(); ctx.roundRect(x - 54, 330, 108, 100, 10); ctx.stroke();
    } else {
      ctx.fillStyle = near ? '#c8352b' : '#f0d7c3'; ctx.fillRect(x - 42, 350, 84, 96);
      ctx.fillStyle = '#a83429';
      ctx.beginPath(); ctx.moveTo(x - 52, 352); ctx.lineTo(x, 310); ctx.lineTo(x + 52, 352); ctx.fill();
    }
    const taskHere = activeTask && activeTask.location === id && !save.done.includes(activeTask.id);
    if (taskHere) {
      ctx.fillStyle = '#c8352b'; ctx.beginPath(); ctx.arc(x + 46, 332, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '700 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', x + 46, 337);
    }
    ctx.font = '600 16px sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,246,239,.88)'; ctx.fillRect(x - 50, 452, 100, 26);
    ctx.fillStyle = near ? '#c8352b' : '#1d2b36'; ctx.fillText(SCENES[id].zh, x, 470);
    if (save.visited.includes(id)) { ctx.fillStyle = '#3f7d63'; ctx.font = '700 12px sans-serif'; ctx.fillText('已到访', x, 490); }
    ctx.restore();
  });
  drawPerson(playerX, mapImg ? 605 : 550, mapImg ? 1.7 : 1.5, keyLeft || keyRight || targetX !== null, t);
  ctx.textAlign = 'left';
}

function drawSceneView() {
  const img = image(`./assets/cny/${current}.jpg`);
  if (img) {
    ctx.drawImage(img, 0, 0, W, H);
    ctx.fillStyle = 'rgba(29,43,54,.18)'; ctx.fillRect(0, 610, W, 110);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, SCENES[current].color); g.addColorStop(1, '#fff6ef');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(200,53,43,.18)'; ctx.fillRect(0, 560, W, 160);
    ctx.fillStyle = '#1d2b36'; ctx.font = '700 54px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(SCENES[current].zh, W / 2, 300);
    ctx.textAlign = 'left';
  }
  const expected = activeTask && activeTask.location === current ? activeTask.steps[step(activeTask)] : null;
  HOTSPOTS[current].forEach((h, i) => {
    const x = (.18 + i * .32) * W, y = (i % 2 ? .52 : .62) * H;
    const near = Math.abs(playerX - x) < 72;
    const isTask = h[0] === expected;
    ctx.beginPath(); ctx.arc(x, y, near ? 16 : 10, 0, Math.PI * 2);
    ctx.fillStyle = isTask ? '#c8352b' : 'rgba(200,53,43,.55)'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '600 15px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText((isTask ? '! ' : '') + h[1], x, y - 22);
    const npc = image(`./assets/characters/npc-${(i % 3) + 1}.png`);
    if (npc) {
      const nh = 76, nw = nh * npc.naturalWidth / npc.naturalHeight;
      ctx.drawImage(npc, x + 28 - nw / 2, y + 34 - nh, nw, nh);
    } else {
      drawPerson(x + 30, y + 38, .8, false, t, ['#4a6fa5', '#3f7d63', '#8a6fa5'][i % 3]);
    }
  });
  drawPerson(playerX, 655, 2, keyLeft || keyRight || targetX !== null, t);
  ctx.fillStyle = 'rgba(200,53,43,.9)';
  ctx.beginPath(); ctx.roundRect(20, 20, 130, 44, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '600 16px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('← 返回地图', 85, 49);
  ctx.textAlign = 'left';
}

function nearestLocation() {
  let best = null, dist = Infinity;
  LOCATIONS.forEach((id, i) => { const d = Math.abs(playerX - (100 + i * 152)); if (d < dist) { dist = d; best = id; } });
  return dist < 76 ? best : null;
}
function nearestHotspot() {
  if (!current) return null;
  let best = null, dist = Infinity;
  HOTSPOTS[current].forEach((h, i) => {
    const x = (.18 + i * .32) * W, d = Math.abs(playerX - x);
    if (d < dist) { dist = d; best = h; }
  });
  return dist < 72 ? best : null;
}
function action() {
  if (!$('modal').hidden) return;
  if (mode === 'map') {
    const loc = nearestLocation();
    if (loc) { mode = 'scene'; current = loc; playerX = 640; targetX = null;
      if (!save.visited.includes(loc)) { save.visited.push(loc); persist(); }
      bubble('进入 ' + SCENES[loc].zh);
    } else bubble('走近一个地点再进入');
  } else {
    const h = nearestHotspot();
    if (h) interact(h); else bubble('走近发光的对象或人物再互动');
  }
}
function renderTasks() {
  $('questList').innerHTML = TASKS.map(task => {
    const done = save.done.includes(task.id), active = activeTask.id === task.id && !done;
    return `<div class="quest ${done ? 'done' : ''}" data-task="${task.id}" style="cursor:pointer">
      <span>${done ? '✓ ' : active ? '▶ ' : ''}${task.title}${active ? ` · ${step(task)}/${task.steps.length}` : ''}</span>
      <b>${done ? '已完成' : '¥' + task.reward}</b></div>`;
  }).join('');
  document.querySelectorAll('[data-task]').forEach(el => el.addEventListener('click', () => {
    const task = TASKS.find(x => x.id === el.dataset.task);
    if (!save.done.includes(task.id)) { activeTask = task; hud(); bubble('已选：' + task.title); }
  }));
}

function share() {
  const c = $('shareCanvas'), x = c.getContext('2d');
  x.fillStyle = '#c8352b'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#fff6ef'; x.font = '700 26px sans-serif'; x.fillText('人生概率 · 春节篇', 48, 80);
  x.font = '700 24px sans-serif'; x.fillText('我的过年足迹', 48, 112);
  x.font = '800 72px sans-serif'; x.fillText(`¥${save.coins}`, 48, 190);
  x.font = '400 24px sans-serif'; x.fillText('收到的红包', 52, 225);
  const done = TASKS.filter(t => save.done.includes(t.id));
  x.font = '700 22px sans-serif'; x.fillText(`完成 ${done.length}/${TASKS.length} 件过年大事`, 48, 300);
  done.slice(0, 8).forEach((task, i) => { x.font = '400 20px sans-serif'; x.fillText(`✓ ${task.title}`, 48, 350 + i * 42); });
  x.fillStyle = '#ffd9a8'; x.font = '700 22px sans-serif'; x.fillText('回家过年 · 真实场景模拟', 48, 750);
  c.toBlob(blob => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = '过年足迹.png'; a.click();
    URL.revokeObjectURL(a.href);
  });
  bubble('分享图已下载');
}

function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000);
  last = now; t += dt;
  let moving = false;
  if (keyLeft) { playerX -= 280 * dt; moving = true; }
  if (keyRight) { playerX += 280 * dt; moving = true; }
  if (targetX !== null) {
    const d = targetX - playerX;
    if (Math.abs(d) < 5) { playerX = targetX; targetX = null; }
    else { playerX += Math.sign(d) * Math.min(Math.abs(d), 280 * dt); moving = true; }
  }
  playerX = Math.max(60, Math.min(W - 60, playerX));
  if (mode === 'map') drawMap(); else drawSceneView();
  requestAnimationFrame(loop);
}

$('left').addEventListener('pointerdown', () => { keyLeft = true; targetX = null; });
$('right').addEventListener('pointerdown', () => { keyRight = true; targetX = null; });
window.addEventListener('pointerup', () => { keyLeft = false; keyRight = false; });
$('action').addEventListener('click', action);
$('modalClose').addEventListener('click', closeModal);
$('modalCancel').addEventListener('click', closeModal);
$('modalConfirm').addEventListener('click', () => { if (pending) pending(); closeModal(); });
$('quests').addEventListener('click', () => { renderTasks(); $('questPanel').hidden = false; });
$('questClose').addEventListener('click', () => { $('questPanel').hidden = true; });
$('shareBtn').addEventListener('click', share);
canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width * W, y = (e.clientY - rect.top) / rect.height * H;
  if (mode === 'scene' && x < 160 && y < 80) { mode = 'map'; targetX = null; return; }
  if (!$('modal').hidden) return;
  if (mode === 'map') {
    let best = null, dist = Infinity;
    LOCATIONS.forEach((id, i) => { const d = Math.abs(x - (100 + i * 152)); if (d < dist) { dist = d; best = i; } });
    if (best !== null && dist < 90) { targetX = 100 + best * 152; setTimeout(() => { if (mode === 'map' && Math.abs(playerX - targetX) < 6) action(); }, 900); }
  } else {
    let best = null, dist = Infinity;
    HOTSPOTS[current].forEach((h, i) => { const d = Math.abs(x - (.18 + i * .32) * W); if (d < dist) { dist = d; best = h; } });
    if (best) { targetX = (.18 + HOTSPOTS[current].indexOf(best) * .32) * W; setTimeout(() => { if (mode === 'scene') action(); }, 900); }
  }
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a') keyLeft = true;
  if (e.key === 'ArrowRight' || e.key === 'd') keyRight = true;
  if (e.key === 'Enter' || e.key === ' ') action();
  if (e.key === 'Escape') { if (!$('modal').hidden) closeModal(); else if (mode === 'scene') mode = 'map'; }
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a') keyLeft = false;
  if (e.key === 'ArrowRight' || e.key === 'd') keyRight = false;
});

const query = new URLSearchParams(location.search);
if (query.has('scene') && SCENES[query.get('scene')]) {
  mode = 'scene'; current = query.get('scene');
  const hs = HOTSPOTS[current];
  playerX = (.18 + (Number(query.get('hotspot')) || 0) * .32) * W;
  if (query.has('hotspot')) interact(hs[Number(query.get('hotspot')) || 0]);
}
hud();
document.body.dataset.cny = JSON.stringify({ mode, current, task: activeTask.id, coins: save.coins });
requestAnimationFrame(loop);
