/* 叠了个叠 —— 三消叠块（类羊了个羊玩法）
 * 纯原生 JS，无依赖，直接打开 index.html 可玩。
 */
'use strict';

// ---------- 素材 ----------
const EMOJIS = ['🐑','🥕','🌽','🔥','🍀','🍄','🍎','🍇','🥛','🧀','🌙','⭐','🐔','🐟','🍓','🥦'];

// 关卡配置：types=图案种数 tiles=总块数 layers=堆叠层数 spread=布局扩散
const LEVELS = [
  { types: 5,  tiles: 15,  layers: 1, spread: 3.6 },   // 教学关，必过
  { types: 9,  tiles: 96,  layers: 4, spread: 4.4 },   // 经典断崖
  { types: 11, tiles: 126, layers: 5, spread: 4.6 },
  { types: 12, tiles: 144, layers: 5, spread: 4.8 },
];
const DAILY_CFG = { types: 10, tiles: 108, layers: 4, spread: 4.4 };

const BAR_SIZE = 7;
const STORE_KEY = 'dielegedie.v1';

// ---------- 状态 ----------
let state = null;
let tilePx = 56;          // 运行时从 DOM 量取
let boardEl, fxEl, slotEls, holdSlotEls;

// ---------- 工具 ----------
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rnd) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ---------- 音效（WebAudio 合成，无素材依赖） ----------
let AC = null;
function ac() {
  if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(freq, dur, type = 'sine', vol = 0.15, when = 0) {
  try {
    const ctx = ac(), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ctx.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(ctx.currentTime + when); o.stop(ctx.currentTime + when + dur);
  } catch (e) { /* 音频不可用时静默 */ }
}
const sfx = {
  pick:  (combo) => tone(500 + Math.min(combo, 8) * 60, 0.08, 'triangle', 0.12),
  match: () => { tone(660, .09, 'triangle', .14); tone(880, .09, 'triangle', .14, .07); tone(1320, .14, 'triangle', .14, .14); },
  bad:   () => tone(150, .18, 'sawtooth', 0.1),
  tool:  () => tone(420, .1, 'square', 0.08),
  win:   () => [523,659,784,1047].forEach((f,i)=>tone(f,.18,'triangle',.14,i*.12)),
  lose:  () => [400,320,240,160].forEach((f,i)=>tone(f,.2,'sawtooth',.09,i*.14)),
};

// ---------- 广告服务 ----------
// 微信小游戏版替换为 wx.createRewardedVideoAd，接口与 survivor 项目一致：
//   AdService.showRewarded = () => new Promise(res => {
//     const ad = wx.createRewardedVideoAd({ adUnitId: 'xxx' });
//     ad.onClose(r => res(!!(r && r.isEnded))); ad.onError(() => res(false));
//     ad.show().catch(() => ad.load().then(() => ad.show()));
//   });
const AdService = {
  showRewarded() {
    return new Promise(resolve => {
      const overlay = document.getElementById('ad-overlay');
      const cd = document.getElementById('ad-countdown');
      overlay.classList.remove('hidden');
      let left = 3;
      cd.textContent = left;
      const timer = setInterval(() => {
        if (--left <= 0) {
          clearInterval(timer);
          overlay.classList.add('hidden');
          resolve(true);
        } else cd.textContent = left;
      }, 1000);
    });
  },
};

// ---------- 布局生成 ----------
// 坐标单位 = 半块。返回 positions: [{x,y,z}]
function genPositions(cfg, rnd) {
  // 单层关卡（教学关）：平铺不重叠，全部可点，保证必过
  if (cfg.layers === 1) {
    const cols = Math.ceil(Math.sqrt(cfg.tiles * 1.5));
    return Array.from({ length: cfg.tiles }, (_, i) => ({
      x: (i % cols) * 2, y: Math.floor(i / cols) * 2, z: 0,
    }));
  }
  const perLayer = [];
  let left = cfg.tiles;
  for (let z = 0; z < cfg.layers; z++) {
    // 底层最多，逐层递减
    const n = z === cfg.layers - 1 ? left : Math.max(3, Math.round(cfg.tiles / cfg.layers * (1 - z * 0.12)));
    const cnt = Math.min(n, left);
    perLayer.push(cnt); left -= cnt;
  }
  if (left > 0) perLayer[0] += left;

  const positions = [];
  perLayer.forEach((cnt, z) => {
    // 半径随本层块数开根号放大，高层更集中，制造"越挖越窄"；容量不足则扩半径
    let r = Math.max(1.6, cfg.spread * Math.sqrt(cnt / 18) * (1 - z * 0.15));
    let cells = [];
    while (cells.length < cnt) {
      cells = [];
      const R = Math.ceil(r);
      for (let x = -R; x <= R; x++)
        for (let y = -R; y <= R; y++)
          if ((x * x) / (r * r) + (y * y) / (r * 0.78 * r * 0.78) <= 1) cells.push({ x, y });
      r *= 1.2;
    }
    shuffle(cells, rnd).slice(0, cnt).forEach(c => positions.push({ x: c.x, y: c.y, z }));
  });
  return positions;
}

function centerPositions(positions) {
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  positions.forEach(p => {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  });
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  positions.forEach(p => { p.x -= cx; p.y -= cy; });
}

// 生成图案池：每种数量为 3 的倍数
function genTypes(cfg, rnd) {
  const triples = cfg.tiles / 3;
  const types = shuffle([...EMOJIS], rnd).slice(0, cfg.types);
  const pool = [];
  // 先每种至少 1 组三连，余下随机分配
  const counts = types.map(() => 1);
  for (let i = types.length; i < triples; i++) counts[Math.floor(rnd() * types.length)]++;
  types.forEach((t, i) => { for (let k = 0; k < counts[i] * 3; k++) pool.push(t); });
  return shuffle(pool, rnd);
}

// ---------- 新局 ----------
function newGame(cfg, label, seed) {
  const rnd = mulberry32(seed ?? (Date.now() % 2147483647));
  const positions = genPositions(cfg, rnd);
  centerPositions(positions);
  const pool = genTypes(cfg, rnd);

  state = {
    cfg, label, seed,
    tiles: positions.map((p, i) => ({
      id: i, type: pool[i], x: p.x, y: p.y, z: p.z,
      inBar: false, removed: false, el: null,
    })),
    bar: [],               // tile 引用，按槽位顺序
    held: [],              // 「移出」道具暂存的块，可点回槽位
    tools: { undo: 3, out: 1, shuffle: 2 },  // 次数用光可看广告补充
    history: [],
    combo: 0, lastPickAt: 0,
    moves: 0, startedAt: Date.now(),
    over: false,
  };
  render();
}

// ---------- 渲染 ----------
function unitPx() { return tilePx / 2; }

function tileXY(t) {
  const w = boardEl.clientWidth, h = boardEl.clientHeight;
  return {
    left: w / 2 + t.x * unitPx() - tilePx / 2,
    top:  h / 2 + t.y * unitPx() * 0.92 - tilePx / 2,
  };
}

function isBlocked(t) {
  for (const o of state.tiles) {
    if (o === t || o.removed || o.inBar) continue;
    // 视觉压盖即阻挡：更高层，或同层但绘制顺序靠后（id 更大）
    const covers = o.z > t.z || (o.z === t.z && o.id > t.id);
    if (covers && Math.abs(o.x - t.x) < 2 && Math.abs(o.y - t.y) < 2) return true;
  }
  return false;
}

function refreshBlocked() {
  for (const t of state.tiles) {
    if (t.removed || t.inBar || t.held || !t.el) continue;
    const b = isBlocked(t);
    t.el.classList.toggle('blocked', b);
    t.el.classList.toggle('clickable', !b);
  }
}

function render() {
  boardEl.innerHTML = '';
  for (const t of state.tiles) {
    const el = document.createElement('div');
    el.className = 'tile';
    el.textContent = t.type;
    const { left, top } = tileXY(t);
    el.style.left = left + 'px';
    el.style.top = top + 'px';
    el.style.zIndex = t.z * 10;
    el.addEventListener('pointerdown', () => t.held ? returnToBar(t) : onPick(t));
    t.el = el;
    boardEl.appendChild(el);
  }
  document.getElementById('hud-level').textContent = state.label;
  document.getElementById('hud-left-count').textContent =
    '剩余 ' + state.tiles.filter(t => !t.removed).length;
  refreshBlocked();
  updateToolButtons();
  renderBar();
}

function updateHud() {
  document.getElementById('hud-left-count').textContent =
    '剩余 ' + state.tiles.filter(t => !t.removed).length;
}

function slotPos(i) {
  const b = boardEl.getBoundingClientRect();
  const s = slotEls[i].getBoundingClientRect();
  return { left: s.left - b.left, top: s.top - b.top };
}

function holdPos(i) {
  const b = boardEl.getBoundingClientRect();
  const s = holdSlotEls[i].getBoundingClientRect();
  return { left: s.left - b.left, top: s.top - b.top };
}

function renderHold() {
  document.getElementById('hold').classList.toggle('hidden', state.held.length === 0);
  state.held.forEach((t, i) => {
    const p = holdPos(i);
    t.el.style.left = p.left + 'px';
    t.el.style.top = p.top + 'px';
    t.el.style.zIndex = 600 + i;
  });
}

function renderBar() {
  slotEls.forEach((s, i) => s.classList.toggle('danger', state.bar.length >= BAR_SIZE - 2));
  renderHold();
  state.bar.forEach((t, i) => {
    const p = slotPos(i);
    t.el.style.left = p.left + 'px';
    t.el.style.top = p.top + 'px';
    t.el.style.zIndex = 400 + i;
  });
}

// ---------- 核心操作 ----------
function onPick(t) {
  if (!state || state.over || t.removed || t.inBar) return;
  if (isBlocked(t)) {
    t.el.classList.remove('shake'); void t.el.offsetWidth;
    t.el.classList.add('shake');
    sfx.bad();
    return;
  }
  if (state.bar.length >= BAR_SIZE) return;

  // 连击
  const now = Date.now();
  state.combo = (now - state.lastPickAt < 2500) ? state.combo + 1 : 1;
  state.lastPickAt = now;
  state.moves++;

  // 找插入位置：同类最后一块之后
  let idx = state.bar.length;
  for (let i = state.bar.length - 1; i >= 0; i--) {
    if (state.bar[i].type === t.type) { idx = i + 1; break; }
  }
  t.inBar = true;
  state.bar.splice(idx, 0, t);
  state.history.push(t);

  t.el.classList.remove('clickable', 'blocked');
  t.el.classList.add('fly');
  sfx.pick(state.combo);
  if (state.combo >= 3) floatText('连击 x' + state.combo);
  renderBar();
  updateHud();
  refreshBlocked();
  updateToolButtons();

  setTimeout(() => { t.el.classList.remove('fly'); resolveMatches(); }, 240);
}

function resolveMatches() {
  if (state.over) return;
  // 找三连
  for (let i = 0; i + 2 < state.bar.length; i++) {
    const a = state.bar[i], b = state.bar[i + 1], c = state.bar[i + 2];
    if (a.type === b.type && b.type === c.type) {
      const trio = [a, b, c];
      state.history = state.history.filter(t => !trio.includes(t));
      trio.forEach(t => { t.removed = true; t.el.classList.add('pop'); });
      setTimeout(() => trio.forEach(t => t.el.remove()), 300);
      state.bar.splice(i, 3);
      sfx.match();
      setTimeout(() => { renderBar(); checkEnd(); updateToolButtons(); }, 260);
      return;
    }
  }
  checkEnd();
}

function checkEnd() {
  if (state.over) return;
  const remain = state.tiles.filter(t => !t.removed).length;
  updateHud();
  if (remain === 0) return onWin();
  if (state.bar.length >= BAR_SIZE) return onLose();
}

// ---------- 道具 ----------
const TOOL_NAMES = { undo: '撤回', out: '移出', shuffle: '洗牌' };

// 次数为 0：看广告补 1 次
async function rechargeTool(kind) {
  if (!state || state.over) return;
  const ok = await AdService.showRewarded();
  if (ok && state && !state.over) {
    state.tools[kind]++;
    sfx.tool();
    floatText(TOOL_NAMES[kind] + ' +1');
    updateToolButtons();
  }
}

function useUndo() {
  if (!state || state.over) return;
  if (state.tools.undo <= 0) return rechargeTool('undo');
  const t = state.history.pop();
  if (!t) return;
  state.tools.undo--;
  t.inBar = false;
  t.held = false;
  state.held = state.held.filter(x => x !== t);
  const { left, top } = tileXY(t);
  t.el.style.left = left + 'px';
  t.el.style.top = top + 'px';
  t.el.style.zIndex = t.z * 10;
  state.bar = state.bar.filter(x => x !== t);
  sfx.tool();
  renderBar(); refreshBlocked(); updateToolButtons();
}

function useOut() {
  if (!state || state.over) return;
  if (state.tools.out <= 0) return rechargeTool('out');
  if (state.bar.length === 0) return;
  if (state.held.length >= 3) return;
  state.tools.out--;
  const moved = state.bar.splice(0, Math.min(3, state.bar.length));
  state.history = state.history.filter(t => !moved.includes(t));
  moved.forEach(t => { t.held = true; t.el.classList.add('clickable'); });
  state.held.push(...moved);
  sfx.tool();
  renderBar(); updateToolButtons();
}

// 点暂存块回到槽位（与正常拾取相同的插入与消除逻辑）
function returnToBar(t) {
  if (!state || state.over || !t.held) return;
  if (state.bar.length >= BAR_SIZE) return;
  t.held = false;
  state.held = state.held.filter(x => x !== t);
  let idx = state.bar.length;
  for (let i = state.bar.length - 1; i >= 0; i--) {
    if (state.bar[i].type === t.type) { idx = i + 1; break; }
  }
  state.bar.splice(idx, 0, t);
  state.history.push(t);
  t.el.classList.add('fly');
  sfx.pick(1);
  renderBar();
  setTimeout(() => { t.el.classList.remove('fly'); resolveMatches(); }, 240);
}

function useShuffle() {
  if (!state || state.over) return;
  if (state.tools.shuffle <= 0) return rechargeTool('shuffle');
  state.tools.shuffle--;
  const rnd = mulberry32(Date.now() % 2147483647);
  const boardTiles = state.tiles.filter(t => !t.removed && !t.inBar);
  // 收集原有坐标，打乱后重新分配（保持层数结构，只换平面位置）
  const coords = shuffle(boardTiles.map(t => ({ x: t.x, y: t.y, z: t.z })), rnd);
  coords.sort((a, b) => a.z - b.z);
  boardTiles.sort((a, b) => a.z - b.z);
  boardTiles.forEach((t, i) => {
    t.x = coords[i].x; t.y = coords[i].y;
    const { left, top } = tileXY(t);
    t.el.style.left = left + 'px';
    t.el.style.top = top + 'px';
  });
  sfx.tool();
  refreshBlocked(); updateToolButtons();
}

function updateToolButtons() {
  const setCount = (id, n) => {
    const el = document.getElementById(id);
    el.textContent = n > 0 ? n : '📺';
    el.classList.toggle('ad', n <= 0);
  };
  setCount('count-undo', state.tools.undo);
  setCount('count-out', state.tools.out);
  setCount('count-shuffle', state.tools.shuffle);
  // 次数为 0 不再禁用（点击触发看广告补充）
  document.getElementById('tool-undo').disabled = state.history.length === 0 && state.tools.undo > 0;
  document.getElementById('tool-out').disabled =
    (state.tools.out > 0 && state.bar.length === 0) || state.held.length >= 3;
  document.getElementById('tool-shuffle').disabled = false;
}

// ---------- 结算 ----------
function floatText(txt) {
  const el = document.createElement('div');
  el.className = 'float-text';
  el.textContent = txt;
  el.style.left = '45%'; el.style.top = '38%';
  fxEl.appendChild(el);
  setTimeout(() => el.remove(), 850);
}

function showOverlay({ emoji, title, desc, mainText, onMain, subText, onSub, share }) {
  document.getElementById('overlay-emoji').textContent = emoji;
  document.getElementById('overlay-title').textContent = title;
  document.getElementById('overlay-desc').innerHTML = desc;
  const main = document.getElementById('btn-overlay-main');
  const sub = document.getElementById('btn-overlay-sub');
  main.textContent = mainText; main.onclick = onMain;
  sub.textContent = subText; sub.onclick = onSub;
  const shareBtn = document.getElementById('btn-share');
  shareBtn.classList.toggle('hidden', !share);
  if (share) shareBtn.onclick = () => {
    navigator.clipboard?.writeText(share).then(() => { shareBtn.textContent = '✅ 已复制'; });
  };
  document.getElementById('overlay').classList.remove('hidden');
}
function hideOverlay() { document.getElementById('overlay').classList.add('hidden'); }

function onWin() {
  state.over = true;
  sfx.win();
  const secs = Math.round((Date.now() - state.startedAt) / 1000);
  const store = loadStore();
  const lv = state.levelNum;
  if (lv && (!store.best || lv > store.best)) { store.best = lv; saveStore(store); }
  const share = `我在《叠了个叠》${state.label}用了 ${state.moves} 步、${secs} 秒通关！你敢来挑战第二关吗？`;
  const isLastBuiltIn = lv === LEVELS.length;
  showOverlay({
    emoji: '🎉', title: '过关！',
    desc: `${state.moves} 步 · ${secs} 秒${lv === 2 ? '<br>恭喜，你已经是前 1% 的选手了' : ''}`,
    mainText: lv ? (isLastBuiltIn ? '无尽模式' : '下一关') : '再来一局',
    onMain: () => { hideOverlay(); lv ? startLevel(lv + 1) : startDaily(); },
    subText: '再玩一次', onSub: () => { hideOverlay(); restart(); },
    share,
  });
}

function onLose() {
  state.over = true;
  sfx.lose();
  const canRevive = state.tools.out > 0;
  showOverlay({
    emoji: '😵', title: '槽满了！',
    desc: canRevive ? '还有一次「移出」道具，要续命吗？' : '就差一点！换个顺序再试试。',
    mainText: canRevive ? '📤 用道具续命' : '重新开始',
    onMain: () => {
      hideOverlay();
      if (canRevive) { state.over = false; useOut(); }
      else restart();
    },
    subText: '回到主页', onSub: () => { hideOverlay(); goHome(); },
  });
}

// ---------- 流程 ----------
function levelCfg(n) {
  if (n <= LEVELS.length) return LEVELS[n - 1];
  // 无尽模式：缓慢加难，封顶
  const k = n - LEVELS.length;
  return {
    types: Math.min(14, 12 + Math.floor(k / 2)),
    tiles: Math.min(180, 150 + k * 6 - (k * 6) % 3),
    layers: 5, spread: 3.6,
  };
}

function startLevel(n) {
  showScreen('screen-game');
  const cfg = levelCfg(n);
  newGame(cfg, '第 ' + n + '关');
  state.levelNum = n;
}

function startDaily() {
  showScreen('screen-game');
  const d = new Date();
  const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  newGame(DAILY_CFG, '每日挑战 ' + (d.getMonth() + 1) + '/' + d.getDate(), seed);
}

function restart() {
  if (state && state.levelNum) startLevel(state.levelNum);
  else startDaily();
}

function goHome() {
  showScreen('screen-start');
  refreshBestLine();
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
  document.getElementById(id).classList.remove('hidden');
}

function loadStore() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { return {}; }
}
function saveStore(s) { try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) {} }
function refreshBestLine() {
  const store = loadStore();
  document.getElementById('best-line').textContent =
    store.best ? '🏆 最好成绩：通过第 ' + store.best + ' 关' : '据说只有 0.1% 的人能过第二关';
}

// 调试钩子：验证布局数量
window.__dbg = { genPositions, mulberry32, LEVELS, DAILY_CFG };

// ---------- 启动 ----------
window.addEventListener('DOMContentLoaded', () => {
  boardEl = document.getElementById('board');
  fxEl = document.getElementById('fx-layer');
  slotEls = [...document.querySelectorAll('#bar .slot')];
  holdSlotEls = [...document.querySelectorAll('#hold .slot')];
  tilePx = slotEls[0].offsetWidth || 56;

  document.getElementById('btn-start').onclick = () => startLevel(1);
  document.getElementById('btn-daily').onclick = () => startDaily();
  document.getElementById('btn-home').onclick = () => { state = null; goHome(); };
  document.getElementById('tool-undo').onclick = useUndo;
  document.getElementById('tool-out').onclick = useOut;
  document.getElementById('tool-shuffle').onclick = useShuffle;

  window.addEventListener('resize', () => {
    tilePx = slotEls[0].offsetWidth || tilePx;
    if (state) { render(); }
  });
  refreshBestLine();
});
