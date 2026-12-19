// 现实模拟原型：真实图片地图 + 可走动角色 + 场景内任务
import { SCENES, hotspotsFor, drawScene } from './scenes.js';

const canvas = document.getElementById('world');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const $ = (id) => document.getElementById(id);
const LOCATIONS = Object.keys(SCENES);

const TASKS = [
  { id: 't_school', title: '去学校上课', location: 'school', steps: ['building', 'kids'], reward: 20,
    desc: '走到学校，先去教学楼报到，再在操场认识一个同学。' },
  { id: 't_work', title: '去工厂上班', location: 'factory', steps: ['workshop', 'belt'], reward: 30,
    desc: '进车间看看今天的排产，再到传送带确认产量。' },
  { id: 't_office', title: '去写字楼办事', location: 'office', steps: ['tower', 'glass'], reward: 30,
    desc: '到主楼登记，再从玻璃幕墙看看楼下的城市。' },
  { id: 't_doctor', title: '去医院体检', location: 'hospital', steps: ['building', 'cross'], reward: 25,
    desc: '到门诊楼挂号，再到急救标志旁确认体检结果。' },
  { id: 't_temple', title: '去寺庙上香', location: 'temple', steps: ['pagoda', 'incense'], reward: 15,
    desc: '绕宝塔走一圈，然后到香炉前上个香。' },
  { id: 't_park', title: '去公园散步', location: 'park', steps: ['bench', 'tree'], reward: 10,
    desc: '在长椅坐一会儿，再到树荫下歇歇。' },
  { id: 't_home', title: '回家看看', location: 'home', steps: ['house', 'yard'], reward: 10,
    desc: '进屋看看，再到院子里坐坐。' },
  { id: 't_road', title: '通勤一趟', location: 'road', steps: ['cars', 'lane'], reward: 20,
    desc: '避开车流，沿着车道线走到对面。' }
];

const SAVE_KEY = 'lifeodds.world';
let save = { done: [], coins: 0, steps: {} };
try { save = { ...save, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch { /* ignore */ }
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ } }

let activeTask = TASKS.find(t => !save.done.includes(t.id)) || TASKS[0];
let mode = 'map', current = null, playerX = 160, targetX = null;
let keyLeft = false, keyRight = false, last = performance.now(), t = 0;
let pendingAction = null;

// 真实素材
const cache = new Map();
function image(path) {
  if (!cache.has(path)) { const img = new Image(); img.src = path; cache.set(path, img); }
  const img = cache.get(path);
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function taskStep(task) { return save.steps[task.id] || 0; }
function updateHud() {
  $('taskHud').textContent = `任务：${activeTask.title} (${taskStep(activeTask)}/${activeTask.steps.length})`;
  $('coinHud').textContent = `¥${save.coins}`;
}

function showBubble(msg) {
  $('bubble').textContent = msg; $('bubble').hidden = false;
  clearTimeout(showBubble.timer);
  showBubble.timer = setTimeout(() => { $('bubble').hidden = true; }, 2200);
}

function openModal(title, body, info, confirmText, callback) {
  $('modalTitle').textContent = title;
  $('modalBody').textContent = body;
  $('modalInfo').innerHTML = info.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
  $('modalConfirm').textContent = confirmText;
  pendingAction = callback;
  $('modal').hidden = false;
}
function closeModal() { $('modal').hidden = true; pendingAction = null; }

function completeTask(task) {
  if (!save.done.includes(task.id)) save.done.push(task.id);
  save.coins += task.reward;
  persist();
  const next = TASKS.find(x => !save.done.includes(x.id));
  if (next) activeTask = next;
  updateHud();
  showBubble(`任务完成！获得 ¥${task.reward}`);
}

function interact(h) {
  if (!activeTask || save.done.includes(activeTask.id)) {
    openModal(h.zh, '你看了看这里。生活还在继续。', [['地点', SCENES[current].zh]], '知道了', () => {});
    return;
  }
  const step = taskStep(activeTask);
  const expected = activeTask.steps[step];
  if (activeTask.location !== current || h.id !== expected) {
    openModal(h.zh, `${h.zh}就在眼前。不过你现在的任务是「${activeTask.title}」。`,
      [['地点', SCENES[current].zh], ['当前步骤', activeTask.steps[step] || '—']], '继续', () => {});
    return;
  }
  const labels = { building: '教学楼', kids: '同学', workshop: '车间', belt: '传送带', tower: '主楼',
    glass: '玻璃幕墙', cross: '急救标志', pagoda: '宝塔', incense: '香炉', bench: '长椅',
    tree: '树荫', house: '房子', yard: '院子', cars: '车流', lane: '车道线' };
  const isLast = step === activeTask.steps.length - 1;
  openModal(labels[h.id] || h.zh,
    `你来到${SCENES[current].zh}的${labels[h.id] || h.zh}。${activeTask.desc}`,
    [['任务', activeTask.title], ['进度', `${step + 1}/${activeTask.steps.length}`], ['预计报酬', `¥${activeTask.reward}`]],
    isLast ? '完成任务' : '完成这一步',
    () => {
      save.steps[activeTask.id] = step + 1;
      persist();
      if (isLast) completeTask(activeTask);
      else { updateHud(); showBubble('完成一步，继续前往下一个地点'); }
    });
}

function drawPerson(x, y, s, walking, time, tint = '#e2643a') {
  const portrait = image('./assets/characters/avatar.png');
  if (portrait) {
    const h = 66 * s, w = h * portrait.naturalWidth / portrait.naturalHeight;
    ctx.drawImage(portrait, x - w / 2, y - h + (walking ? Math.sin(time * 12) * 2 : 0), w, h);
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
  const mapImg = image('./assets/locations/map.jpg');
  if (mapImg) {
    ctx.drawImage(mapImg, 0, 0, W, H);
    ctx.fillStyle = 'rgba(245,239,226,.6)'; ctx.fillRect(0, 0, W, 70);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#cfe0e8'); g.addColorStop(1, '#f7f1e6');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#cabd9e'; ctx.fillRect(0, 430, W, H - 430);
    ctx.fillStyle = '#9aa8ae'; ctx.fillRect(0, 540, W, 110);
  }
  LOCATIONS.forEach((id, i) => {
    const x = 110 + i * 155, near = Math.abs(playerX - x) < 78;
    const img = image(`./assets/locations/${id}.jpg`);
    ctx.save();
    if (img) {
      ctx.save();
      ctx.beginPath(); ctx.roundRect(x - 56, 330, 112, 100, 10); ctx.clip();
      ctx.drawImage(img, x - 56, 330, 112, 100);
      ctx.restore();
      ctx.strokeStyle = near ? '#e2643a' : '#fff'; ctx.lineWidth = near ? 4 : 2;
      ctx.beginPath(); ctx.roundRect(x - 56, 330, 112, 100, 10); ctx.stroke();
    } else {
      ctx.fillStyle = near ? '#e2643a' : '#efe4cf'; ctx.fillRect(x - 42, 350, 84, 96);
      ctx.fillStyle = '#a4503f';
      ctx.beginPath(); ctx.moveTo(x - 52, 352); ctx.lineTo(x, 310); ctx.lineTo(x + 52, 352); ctx.fill();
    }
    const taskHere = activeTask && activeTask.location === id && !save.done.includes(activeTask.id);
    if (taskHere) {
      ctx.fillStyle = '#e2643a'; ctx.beginPath(); ctx.arc(x + 46, 332, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '700 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', x + 46, 337);
    }
    ctx.font = '600 16px sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(245,239,226,.85)';
    ctx.fillRect(x - 48, 452, 96, 26);
    ctx.fillStyle = near ? '#e2643a' : '#1d2b36';
    ctx.fillText(SCENES[id].zh, x, 470);
    if (save.done.includes(`visit_${id}`)) { ctx.fillStyle = '#3f7d63'; ctx.font = '700 12px sans-serif'; ctx.fillText('已到访', x, 490); }
    ctx.restore();
  });
  drawPerson(playerX, mapImg ? 605 : 550, mapImg ? 1.7 : 1.5, keyLeft || keyRight || targetX !== null, t);
  ctx.textAlign = 'left';
}

function drawSceneView() {
  const scene = SCENES[current];
  const img = image(`./assets/locations/${current}.jpg`);
  if (img) {
    ctx.drawImage(img, 0, 0, W, H);
    ctx.fillStyle = 'rgba(29,43,54,.2)'; ctx.fillRect(0, 610, W, 110);
  } else {
    drawScene(ctx, W, H, scene, t);
    ctx.fillStyle = 'rgba(29,43,54,.08)'; ctx.fillRect(0, 600, W, 120);
  }
  const step = taskStep(activeTask);
  const expected = activeTask && activeTask.location === current ? activeTask.steps[step] : null;
  hotspotsFor(current).forEach((h, i) => {
    const x = h.x * W, y = h.y * H;
    const near = Math.abs(playerX - x) < 70;
    const isTask = h.id === expected;
    ctx.beginPath(); ctx.arc(x, y, near ? 16 : 10, 0, Math.PI * 2);
    ctx.fillStyle = isTask ? '#e2643a' : 'rgba(226,100,58,.5)'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '600 15px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText((isTask ? '! ' : '') + h.zh, x, y - 22);
    // NPC：有图用图，无图用简化小人
    const npc = image(`./assets/characters/npc-${(i % 3) + 1}.png`);
    if (npc) {
      const nh = 76, nw = nh * npc.naturalWidth / npc.naturalHeight;
      ctx.drawImage(npc, x + 26 - nw / 2, y + 34 - nh, nw, nh);
    } else {
      drawPerson(x + 34, y + 36, .8, false, t, ['#4a6fa5', '#3f7d63', '#8a6fa5'][i % 3]);
    }
  });
  drawPerson(playerX, 655, 2, keyLeft || keyRight || targetX !== null, t);
  ctx.fillStyle = 'rgba(29,43,54,.85)';
  ctx.beginPath(); ctx.roundRect(20, 20, 130, 44, 10); ctx.fill();
  ctx.fillStyle = '#f5efe2'; ctx.font = '600 16px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('← 返回地图', 85, 49);
  ctx.textAlign = 'left';
}

function nearestLocation() {
  let best = null, dist = Infinity;
  LOCATIONS.forEach((id, i) => { const d = Math.abs(playerX - (110 + i * 155)); if (d < dist) { dist = d; best = id; } });
  return dist < 78 ? best : null;
}
function nearestHotspot() {
  if (!current) return null;
  let best = null, dist = Infinity;
  hotspotsFor(current).forEach(h => { const d = Math.abs(playerX - h.x * W); if (d < dist) { dist = d; best = h; } });
  return dist < 70 ? best : null;
}

function action() {
  if (!$('modal').hidden) return;
  if (mode === 'map') {
    const loc = nearestLocation();
    if (loc) {
      mode = 'scene'; current = loc; playerX = 640; targetX = null;
      if (!save.done.includes(`visit_${loc}`)) { save.done.push(`visit_${loc}`); persist(); }
      showBubble('进入 ' + SCENES[loc].zh);
    } else showBubble('走近一个地点再进入');
  } else {
    const h = nearestHotspot();
    if (h) interact(h);
    else showBubble('走近发光的对象或人物再互动');
  }
}

function renderQuests() {
  $('questList').innerHTML = TASKS.map(task => {
    const done = save.done.includes(task.id);
    const active = activeTask.id === task.id && !done;
    return `<div class="quest ${done ? 'done' : ''}" data-task="${task.id}" style="cursor:pointer">
      <span>${done ? '✓ ' : active ? '▶ ' : ''}${task.title}${active ? ` · ${taskStep(task)}/${task.steps.length}` : ''}</span>
      <b>${done ? '已完成' : '¥' + task.reward}</b></div>`;
  }).join('');
  document.querySelectorAll('[data-task]').forEach(el => el.addEventListener('click', () => {
    const task = TASKS.find(x => x.id === el.dataset.task);
    if (!save.done.includes(task.id)) { activeTask = task; updateHud(); showBubble('已接任务：' + task.title); }
  }));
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
$('modalConfirm').addEventListener('click', () => { if (pendingAction) pendingAction(); closeModal(); });
$('quests').addEventListener('click', () => { renderQuests(); $('questPanel').hidden = false; });
$('questClose').addEventListener('click', () => { $('questPanel').hidden = true; });

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width * W, y = (e.clientY - rect.top) / rect.height * H;
  if (mode === 'scene' && x < 160 && y < 80) { mode = 'map'; targetX = null; return; }
  if (!$('modal').hidden) return;
  if (mode === 'map') {
    let best = null, dist = Infinity;
    LOCATIONS.forEach((id, i) => { const d = Math.abs(x - (110 + i * 155)); if (d < dist) { dist = d; best = i; } });
    if (best !== null && dist < 90) { targetX = 110 + best * 155; setTimeout(() => { if (mode === 'map' && Math.abs(playerX - targetX) < 6) action(); }, 900); }
  } else {
    const h = nearestHotspot();
    if (h && Math.abs(x - h.x * W) < 80) { targetX = h.x * W; setTimeout(() => { if (mode === 'scene') action(); }, 900); }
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

// 调试链接：?scene=school&hotspot=0 直接进场景并互动
const query = new URLSearchParams(location.search);
if (query.has('scene') && SCENES[query.get('scene')]) {
  mode = 'scene'; current = query.get('scene');
  const hs = hotspotsFor(current);
  playerX = hs.length ? hs[0].x * W : 640;
  if (query.has('hotspot')) { const h = hs[Number(query.get('hotspot')) || 0]; if (h) interact(h); }
}
updateHud();
document.body.dataset.world = JSON.stringify({ mode, current, task: activeTask.id, coins: save.coins });
requestAnimationFrame(loop);
