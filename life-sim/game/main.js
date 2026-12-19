// Life Odds — UI 与流程控制
import { KNOWLEDGE_CARDS, POLICY_DEFS, setCountries, ERAS } from './data.js';
import { CHALLENGES, getChallenge, evaluateChallenge, loadBests, saveBest } from './challenges.js';
import { sceneForLife, ambientFor, hotspotsFor, panelData, drawScene } from './scenes.js';
import { addTrauma, mountShake, pop, numberPop, flash, getSettings, saveSettings } from './feel.js';
import {
  createWorld, stepYear, eventForAge, autoChoose, wealthScore, wellbeing,
  topRules, runPolicyExperiment, createEnv, mulberry32, occupationOf, legacyOf
} from './engine.js';

const $ = (id) => document.getElementById(id);
// 只在文本真正变化时写入，减少重绘
function setText(el, value) {
  if (el && el.textContent !== String(value)) el.textContent = String(value);
}
const params = new URLSearchParams(location.search);
let lang = params.get('lang') === 'en' ? 'en' : 'zh-CN';
let dict = {};
const t = (key, fallback = '') => key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), dict) ?? fallback ?? key;
const txt = (bilingual) => (bilingual && (bilingual[lang] || bilingual['zh-CN'] || bilingual.zh || bilingual.en)) || '';

let world = null, player = null, rng = null;
let pending = null, chosen = -1, autoTimer = null, speed = 1, lastReport = null;
let currentChallenge = 'free', lastChallengeResult = null;
let shareTemplate = Number(localStorage.getItem('lifeodds.shareTemplate') || 0) || 0;
let tutorialStep = 0;
let eraIndex = 0;
function renderEra() {
  const era = ERAS[eraIndex];
  setText($('eraName'), `${lang === 'en' ? era.en.name : era.zh.name} · ${lang === 'en' ? era.en.desc : era.zh.desc}`);
}
let familyLegacy = null;
try { familyLegacy = JSON.parse(localStorage.getItem('lifeodds.legacy') || 'null'); } catch { familyLegacy = null; }
let springBonus = null;
try {
  const b = JSON.parse(localStorage.getItem('lifeodds.springBonus') || 'null');
  if (b && !b.consumed) springBonus = b;
} catch { springBonus = null; }

function renderLegacyChip() {
  const el = $('legacyChip');
  if (!el) return;
  if (!familyLegacy) { el.textContent = ''; el.style.display = 'none'; return; }
  el.style.display = '';
  el.textContent = lang === 'en'
    ? `Legacy gen ${familyLegacy.generations} · education +${(familyLegacy.edu * .18).toFixed(1)}y · family P${Math.round(familyLegacy.wealthScore)}`
    : `家族传承 第 ${familyLegacy.generations} 代 · 教育起点 +${(familyLegacy.edu * .18).toFixed(1)} 年 · 家庭 P${Math.round(familyLegacy.wealthScore)}`;
}

function openTutorial() {
  tutorialStep = 0;
  renderTutorial();
  $('modal-tutorial').hidden = false;
}
function renderTutorial() {
  const n = tutorialStep + 1;
  $('tutorialTitle').textContent = t(`tutorialTitle${n}`);
  $('tutorialBody').textContent = t(`tutorialBody${n}`);
  $('tutorialNext').textContent = tutorialStep === 2 ? t('tutorialStart') : t('tutorialNext');
}
function closeTutorial() {
  $('modal-tutorial').hidden = true;
  localStorage.setItem('lifeodds.tutorial', '1');
}

function dailySeed() {
  const d = new Date();
  return Number(`${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`);
}

const RECORDS_KEY = 'lifeodds.records';
function loadRecords() {
  try { return JSON.parse(localStorage.getItem(RECORDS_KEY) || '[]'); } catch { return []; }
}
function saveRecord() {
  if (!player || !lastReport) return;
  const list = loadRecords();
  list.push({
    score: Math.round(lastReport.score), age: player.age, challenge: currentChallenge,
    seed: player.seed, rarity: player.rarity,
    date: new Date().toISOString().slice(0, 10),
    daily: player.seed === dailySeed()
  });
  list.sort((a, b) => b.score - a.score);
  try { localStorage.setItem(RECORDS_KEY, JSON.stringify(list.slice(0, 10))); } catch { /* ignore */ }
}
function renderRecords() {
  const list = loadRecords();
  $('recordsList').innerHTML = list.length
    ? list.map((r, i) => `<div class="row"><span>${i + 1}. ${r.date} · ${r.challenge} · ${r.rarity}${r.daily ? ' · ' + t('dailyBadge') : ''}</span><b>${r.score} / ${r.age} ${t('age')}</b></div>`).join('')
    : `<p class="muted">${t('recordsEmpty')}</p>`;
}

function stageOf(age) {
  if (age < 15) return t('stageChild');
  if (age < 24) return t('stageSchool');
  if (age < 66) return t('stageWork');
  return t('stageRetire');
}
let codex = [];
try { codex = JSON.parse(localStorage.getItem('lifeodds.codex') || '[]'); } catch { codex = []; }

async function loadI18n() {
  dict = await (await fetch(`./i18n/${lang}.json`)).json();
  document.documentElement.lang = lang;
  applyI18n();
}

function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n, el.textContent); });
  $('appName').textContent = t('appName');
  $('tagline').textContent = t('tagline');
  $('heroTitle').textContent = t('appName');
  $('heroSub').textContent = t('subtitle');
  $('introBody').textContent = t('introBody');
  $('seedInput').placeholder = t('seedPlaceholder');
  $('langBtn').textContent = lang === 'en' ? '中文' : 'EN';
  if (lastReport) renderReport();
  renderCodex();
  renderChallengeSelect();
  renderLegacyChip();
  renderEra();
}

function renderChallengeSelect() {
  const select = $('challengeSelect');
  if (!select) return;
  select.innerHTML = CHALLENGES.map(c =>
    `<option value="${c.id}">${txt(c.zh.name && { zh: c.zh.name, en: c.en.name })} — ${txt({ zh: c.zh.desc, en: c.en.desc })}</option>`
  ).join('');
  select.value = currentChallenge;
  updateBestHint();
}

function updateBestHint() {
  const bests = loadBests();
  const best = bests[currentChallenge];
  $('bestHint').textContent = best === undefined ? '' : `${t('bestResult')}: ${best}`;
}

const sfxCache = {};
function playSfx(name) {
  try {
    let a = sfxCache[name];
    if (!a) { a = new Audio(`./sfx/${name}.wav`); a.preload = 'auto'; sfxCache[name] = a; }
    a.currentTime = 0;
    a.play().catch(() => {});
  } catch { /* 静默降级 */ }
}

function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function readPolicy() {
  return {
    healthcare: $('pol-healthcare').checked,
    education: $('pol-education').checked,
    insurance: $('pol-insurance').checked
  };
}

function hashSeed(str) {
  let h = 2166136261;
  for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0) % 900000 + 100000;
}

function startGame(seedOverride = null) {
  stopAuto();
  const raw = $('seedInput').value.trim();
  const seed = seedOverride ?? (raw ? (/^\d+$/.test(raw) ? Number(raw) : hashSeed(raw)) : Math.floor(Math.random() * 900000) + 100000);
  currentChallenge = $('challengeSelect')?.value || currentChallenge;
  world = createWorld(seed, readPolicy(), 5, familyLegacy, ERAS[eraIndex].id);
  player = world.lives[0];
  // 春节篇的加成只生效一次，作为两个玩法之间的桥梁
  if (springBonus) {
    player.relations = Math.min(100, player.relations + (springBonus.relations || 0));
    player.wealth += springBonus.wealth || 0;
    player.log.push({ age: 0, text: `春节篇加成：关系 +${springBonus.relations || 0} · 财富 +${springBonus.wealth || 0}`, rule: 'K6' });
    springBonus.consumed = true;
    try { localStorage.setItem('lifeodds.springBonus', JSON.stringify(springBonus)); } catch { /* ignore */ }
    springBonus = null;
  }
  rng = mulberry32(seed ^ 0x51ed270b);
  pending = null; chosen = -1; lastReport = null;
  $('worldSeed').textContent = `${t('seed')}: ${seed}`;
  $('eventCard').innerHTML = `<p class="muted">${t('hint')}</p>`;
  $('eventOptions').innerHTML = '';
  $('confirmBtn').disabled = true;
  show('screen-play');
  renderPlay();
}

function drawAvatarCanvas(el, seed, isPlayer = false, age = 30) {
  if (!el || !el.getContext) return;
  const ctx = el.getContext('2d');
  const w = el.width, h = el.height, cx = w / 2;
  let hash = seed >>> 0;
  const pick = (n) => { hash = Math.imul(hash ^ (hash >>> 13), 1274126177) >>> 0; return hash % n; };
  const skins = [
    ['#f6d3b6', '#d9a984'], ['#eec2a0', '#c98f6c'], ['#d9a57c', '#ae7452'],
    ['#bd815e', '#8d5a3f'], ['#956344', '#6b432f']
  ];
  const hairs = ['#33271f', '#5b3b24', '#8a6642', '#2b3944', '#6e4a36'];
  const shirts = ['#d9693f', '#3f7d63', '#4a6b95', '#7a6396', '#bd8a3c', '#6b7c85'];
  const [skinLight, skinShade] = skins[pick(skins.length)];
  const hairBase = hairs[pick(hairs.length)];
  const hair = age > 65 ? '#cfcac0' : age > 52 ? mix(hairBase, '#cbc6bc', .45) : hairBase;
  const shirt = shirts[pick(shirts.length)];
  const child = age < 12;
  const r = w * (child ? 0.28 : 0.235);
  const cy = h * (child ? 0.46 : 0.42);
  const line = 'rgba(40,32,28,.28)';

  function mix(a, b, t) {
    const p = (x) => parseInt(x.slice(1), 16);
    const A = p(a), B = p(b);
    const ch = (shift) => Math.round(((A >> shift) & 255) * (1 - t) + ((B >> shift) & 255) * t);
    return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
  }
  function ellipse(x, y, rx, ry, fill, rot = 0) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill();
  }

  ctx.clearRect(0, 0, w, h);
  // 背景：柔和渐变
  const bg = ctx.createRadialGradient(cx, h * .38, 2, cx, h * .45, w * .6);
  bg.addColorStop(0, '#fffdf8'); bg.addColorStop(1, '#e9e2d6');
  ellipse(cx, h / 2, w * .49, h * .49, bg);

  // 肩与衣服（带褶皱与阴影）
  ctx.beginPath();
  ctx.moveTo(cx - r * 1.9, h);
  ctx.quadraticCurveTo(cx - r * 1.62, cy + r * 1.2, cx - r * .62, cy + r * 1.08);
  ctx.lineTo(cx + r * .62, cy + r * 1.08);
  ctx.quadraticCurveTo(cx + r * 1.62, cy + r * 1.2, cx + r * 1.9, h);
  ctx.closePath(); ctx.fillStyle = shirt; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cx - r * .62, cy + r * 1.08);
  ctx.lineTo(cx, cy + r * 1.55); ctx.lineTo(cx + r * .62, cy + r * 1.08); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.12)';
  ctx.beginPath(); ctx.moveTo(cx - r * 1.2, h); ctx.lineTo(cx - r * .8, cy + r * 1.6);
  ctx.moveTo(cx + r * 1.2, h); ctx.lineTo(cx + r * .8, cy + r * 1.6); ctx.stroke();

  // 脖子与阴影
  ellipse(cx, cy + r * 1.0, r * .3, r * .42, skinShade);
  ellipse(cx, cy + r * .92, r * .27, r * .38, skinLight);

  // 耳朵
  ellipse(cx - r * .97, cy + r * .16, r * .15, r * .23, skinShade);
  ellipse(cx + r * .97, cy + r * .16, r * .15, r * .23, skinShade);
  ellipse(cx - r * .99, cy + r * .16, r * .09, r * .16, skinLight);
  ellipse(cx + r * .99, cy + r * .16, r * .09, r * .16, skinLight);

  // 脸：渐变 + 侧面阴影
  const face = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  face.addColorStop(0, skinLight); face.addColorStop(.62, skinLight); face.addColorStop(1, skinShade);
  ellipse(cx, cy, r * .92, r * 1.06, face);
  ctx.strokeStyle = line; ctx.lineWidth = .8;
  ctx.beginPath(); ctx.ellipse(cx, cy, r * .92, r * 1.06, 0, 0, Math.PI * 2); ctx.stroke();

  // 头发：多层 + 高光
  ctx.fillStyle = hair;
  const style = pick(4);
  ctx.beginPath();
  if (style === 0) { ctx.ellipse(cx, cy - r * .42, r * .99, r * .62, 0, Math.PI, 0); ctx.rect(cx - r, cy - r * .5, r * 2, r * .22); }
  else if (style === 1) { ctx.arc(cx, cy - r * .26, r * 1.0, Math.PI * 1.02, Math.PI * 1.98); }
  else if (style === 2) { ctx.arc(cx - r * .44, cy - r * .36, r * .6, 0, Math.PI * 2); ctx.arc(cx + r * .44, cy - r * .38, r * .56, 0, Math.PI * 2); }
  else { ctx.ellipse(cx, cy - r * .52, r * 1.04, r * .46, 0, 0, Math.PI * 2); }
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = Math.max(1, w * .012);
  ctx.beginPath();
  ctx.moveTo(cx - r * .5, cy - r * .72); ctx.quadraticCurveTo(cx - r * .1, cy - r * .95, cx + r * .42, cy - r * .68);
  ctx.stroke();

  // 眉毛（细、自然）
  ctx.strokeStyle = hair; ctx.lineWidth = Math.max(1.2, w * .013); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * .58, cy - r * .2); ctx.quadraticCurveTo(cx - r * .38, cy - r * .3, cx - r * .18, cy - r * .22);
  ctx.moveTo(cx + r * .18, cy - r * .22); ctx.quadraticCurveTo(cx + r * .38, cy - r * .3, cx + r * .58, cy - r * .2);
  ctx.stroke();

  // 眼睛：杏仁形 + 虹膜 + 眼睑，避免卡通大眼
  [-1, 1].forEach(side => {
    const ex = cx + side * r * .39, ey = cy + r * .02;
    ctx.beginPath();
    ctx.moveTo(ex - r * .17, ey);
    ctx.quadraticCurveTo(ex, ey - r * .11, ex + r * .17, ey);
    ctx.quadraticCurveTo(ex, ey + r * .09, ex - r * .17, ey);
    ctx.fillStyle = '#f7f3ea'; ctx.fill();
    ellipse(ex, ey, r * .075, r * .075, '#4a5b52');
    ellipse(ex, ey, r * .033, r * .033, '#1d2b36');
    ellipse(ex - r * .02, ey - r * .025, r * .014, r * .014, '#ffffff');
    ctx.strokeStyle = line; ctx.lineWidth = .8;
    ctx.beginPath(); ctx.moveTo(ex - r * .17, ey); ctx.quadraticCurveTo(ex, ey - r * .11, ex + r * .17, ey); ctx.stroke();
  });

  // 鼻与嘴（克制）
  ctx.strokeStyle = 'rgba(90,60,45,.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cx - r * .02, cy + r * .12);
  ctx.quadraticCurveTo(cx + r * .07, cy + r * .32, cx - r * .06, cy + r * .36); ctx.stroke();
  ctx.strokeStyle = '#a4615a'; ctx.lineWidth = Math.max(1, w * .014);
  ctx.beginPath(); ctx.moveTo(cx - r * .2, cy + r * .52);
  ctx.quadraticCurveTo(cx, cy + r * .62, cx + r * .2, cy + r * .52); ctx.stroke();

  // 老年细节
  if (age > 60) {
    ctx.strokeStyle = 'rgba(60,50,45,.22)'; ctx.lineWidth = .9;
    ctx.beginPath();
    ctx.moveTo(cx - r * .62, cy - r * .5); ctx.lineTo(cx - r * .3, cy - r * .54);
    ctx.moveTo(cx + r * .3, cy - r * .54); ctx.lineTo(cx + r * .62, cy - r * .5);
    ctx.moveTo(cx - r * .55, cy + r * .42); ctx.lineTo(cx - r * .3, cy + r * .4);
    ctx.moveTo(cx + r * .3, cy + r * .4); ctx.lineTo(cx + r * .55, cy + r * .42);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40,40,40,.6)'; ctx.lineWidth = Math.max(1, w * .012);
    ctx.beginPath();
    ctx.ellipse(cx - r * .39, cy + r * .02, r * .23, r * .18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + r * .39, cy + r * .02, r * .23, r * .18, 0, 0, Math.PI * 2);
    ctx.moveTo(cx - r * .16, cy + r * .02); ctx.lineTo(cx + r * .16, cy + r * .02);
    ctx.stroke();
  }

  if (isPlayer) {
    ctx.beginPath(); ctx.arc(cx, h / 2, w * .47, 0, Math.PI * 2);
    ctx.strokeStyle = '#e2643a'; ctx.lineWidth = 2.5; ctx.stroke();
  }
}

let ambientAudio = null, sceneRaf = null, liveSceneRaf = null;
let currentScene = null, selectedHotspot = null;

function startLiveSceneLoop() {
  if (liveSceneRaf) return;
  const c = $('liveScene');
  if (!c) return;
  const cx = c.getContext('2d');
  const start = performance.now();
  const loop = (now) => {
    liveSceneRaf = requestAnimationFrame(loop);
    if (!player || !$('screen-play').classList.contains('active')) return;
    const scene = sceneForLife(player, pending);
    drawScene(cx, c.width, c.height, scene, (now - start) / 1000);
    setText($('liveSceneTag'), lang === 'en' ? scene.en : scene.zh);
    // 小热点提示，点开可看详情
    hotspotsFor(scene.id).forEach((h, i) => {
      if (i > 2) return;
      const x = h.x * c.width, y = h.y * c.height;
      cx.beginPath(); cx.arc(x, y, 4, 0, Math.PI * 2);
      cx.fillStyle = 'rgba(226,100,58,.9)'; cx.fill();
    });
  };
  liveSceneRaf = requestAnimationFrame(loop);
}
function stopAmbient() {
  if (!ambientAudio) return;
  try { ambientAudio.pause(); ambientAudio.currentTime = 0; } catch { /* ignore */ }
  ambientAudio = null;
}
function playAmbient(name) {
  stopAmbient();
  try {
    ambientAudio = new Audio(`./sfx/${name}.wav`);
    ambientAudio.loop = true;
    ambientAudio.volume = 0.25;
    ambientAudio.play().catch(() => {});
  } catch { /* 静默降级 */ }
}

function openScene() {
  if (!player) return;
  const scene = sceneForLife(player, pending);
  currentScene = scene; selectedHotspot = null;
  setText($('sceneName'), lang === 'en' ? scene.en : scene.zh);
  setText($('sceneHint'), t('sceneHint'));
  $('scenePanel').innerHTML = `<h4>${lang === 'en' ? 'Tap an object' : '点击场景中的物体查看实时数据'}</h4>`;
  $('modal-scene').hidden = false;
  playAmbient(ambientFor(scene));
  const c = $('sceneCanvas'), cx = c.getContext('2d');
  const start = performance.now();
  const loop = (now) => {
    if ($('modal-scene').hidden) return;
    drawScene(cx, c.width, c.height, scene, (now - start) / 1000);
    const pulse = .5 + .5 * Math.sin(now / 260);
    hotspotsFor(scene.id).forEach(h => {
      const x = h.x * c.width, y = h.y * c.height;
      const active = selectedHotspot === h.id;
      cx.beginPath(); cx.arc(x, y, active ? 13 : 9 + pulse * 3, 0, Math.PI * 2);
      cx.fillStyle = active ? '#e2643a' : 'rgba(226,100,58,.45)';
      cx.fill();
      cx.strokeStyle = '#1d2b36'; cx.lineWidth = 2; cx.stroke();
      cx.fillStyle = '#1d2b36'; cx.beginPath(); cx.arc(x, y, 3, 0, Math.PI * 2); cx.fill();
    });
    sceneRaf = requestAnimationFrame(loop);
  };
  loop(start);
}

function selectHotspot(h) {
  if (!currentScene || !player) return;
  selectedHotspot = h.id;
  const rows = panelData(currentScene.id, h.id, player, lang);
  $('scenePanel').innerHTML = `<h4>${lang === 'en' ? h.en : h.zh}</h4>` +
    (rows.length ? rows.map(([k, v]) => `<div class="row"><span>${k}</span><b>${v}</b></div>`).join('')
      : `<p class="muted">${lang === 'en' ? 'No data' : '暂无数据'}</p>`);
}

function closeScene() {
  $('modal-scene').hidden = true;
  if (sceneRaf) { cancelAnimationFrame(sceneRaf); sceneRaf = null; }
  stopAmbient();
}

function statRows(life) {
  const stats = [
    ['health', life.health], ['edu', Math.min(100, life.edu / 15 * 100)],
    ['wealth', wealthScore(life)], ['relations', life.relations],
    ['mental', life.mental], ['status', life.status]
  ];
  return stats.map(([key, value], i) => `
    <div class="bar-row">
      <span>${t('stats.' + key)}</span>
      <span class="bar-track"><span class="bar-fill ${i === 0 ? 'accent' : ''}" style="width:${Math.max(0, Math.min(100, value))}%"></span></span>
      <span class="bar-val">${Math.round(value)}</span>
    </div>`).join('');
}

function renderPlay() {
  if (!player) return;
  const goal = getChallenge(currentChallenge);
  const goalPreview = evaluateChallenge(currentChallenge, player, wellbeing(player));
  const goalName = txt({ zh: goal.zh.name, en: goal.en.name });
  const goalTarget = goalPreview.target ? txt(goalPreview.target) : '';
  setText($('goalChip'), `${t('challengeTitle')}: ${goalName}${goalTarget ? ' · ' + goalTarget : ''}`);
  const banner = $('birthBanner');
  if (player.age === 0) {
    banner.className = 'birth-banner show';
    const rarity = player.rarityInfo;
    banner.innerHTML = `<b>${rarity ? (lang === 'en' ? rarity.en : rarity.zh) : ''}</b> · ` +
      `${txt({ zh: player.trait?.zh.name || '', en: player.trait?.en.name || '' })} ` +
      `(${txt({ zh: player.trait?.zh.desc || '', en: player.trait?.en.desc || '' })})`;
  } else banner.className = 'birth-banner';
  drawAvatarCanvas($('playerAvatar'), player.seed, true, player.age);
  setText($('playerAge'), player.age);
  setText($('playerCountry'), `${player.country.flag} ${txt({ zh: player.country.zh, en: player.country.en })}`);
  const status = $('playerStatus');
  setText(status, player.alive ? t('alive') : t('died'));
  status.className = 'pill ' + (player.alive ? 'alive' : 'dead');
  setText($('playerFamily'), `${t('stage')}: ${stageOf(player.age)} · ${t('family')}: P${Math.round(player.family * 100)} · ${t('seed')} ${player.seed}`);
  // 控制栏位置固定，只用禁用状态区分，不隐藏/移动按钮
  $('nextBtn').disabled = !!pending || !player.alive;
  $('confirmBtn').disabled = !pending || chosen < 0;
  setText($('autoBtn'), autoTimer ? t('pause') : t('auto'));
  setText($('modeHint'), autoTimer
    ? (lang === 'en' ? 'Auto playing · press pause to stop' : '自动推进中 · 点「暂停」停止')
    : (lang === 'en' ? 'Manual mode · press Next year to continue' : '手动模式 · 点「推进一年」继续'));
  // 原地更新节点，避免 auto 推进时反复 innerHTML 重建造成闪烁
  renderStatsInPlace(player);
  renderLogInPlace(player);
  renderParallelInPlace(world);
  domCache.lang = lang;
}

const domCache = { lang: null, stats: [], log: [], parallel: [] };
const peerNames = (i) => txt({
  zh: ['邻居阿哲', '同龄的小满', '远方的莉娜', '同日的男孩'][i],
  en: ['Ari, the neighbour', 'Xiaoman, same age', 'Lina, far away', 'A boy, same day'][i]
});

function statValues(life) {
  return [
    ['health', life.health], ['edu', Math.min(100, life.edu / 15 * 100)],
    ['wealth', wealthScore(life)], ['relations', life.relations],
    ['mental', life.mental], ['status', life.status]
  ];
}

function renderStatsInPlace(life) {
  const vals = statValues(life);
  if (domCache.lang !== lang || domCache.stats.length !== vals.length) {
    $('statBars').innerHTML = vals.map(([k], i) =>
      `<div class="bar-row"><span>${t('stats.' + k)}</span><span class="bar-track"><span class="bar-fill ${i === 0 ? 'accent' : ''}"></span></span><span class="bar-val"></span></div>`
    ).join('');
    domCache.stats = [...$('statBars').querySelectorAll('.bar-row')];
  }
  domCache.stats.forEach((row, i) => {
    const v = Math.max(0, Math.min(100, vals[i][1]));
    row.querySelector('.bar-fill').style.width = v + '%';
    setText(row.querySelector('.bar-val'), Math.round(v));
  });
}

function renderLogInPlace(life) {
  const entries = life.log.slice(-14).reverse();
  if (domCache.lang !== lang || domCache.log.length !== entries.length) {
    $('lifeLog').innerHTML = entries.map(() => '<li><b></b><span></span></li>').join('');
    domCache.log = [...$('lifeLog').querySelectorAll('li')];
  }
  domCache.log.forEach((li, i) => {
    setText(li.querySelector('b'), entries[i].age);
    setText(li.querySelector('span'), entries[i].text);
  });
}

function renderParallelInPlace(currentWorld) {
  const lives = currentWorld.lives.slice(1);
  if (domCache.lang !== lang || domCache.parallel.length !== lives.length) {
    $('parallelList').innerHTML = lives.map(() =>
      '<div class="parallel-card"><div class="pc-head"><canvas class="avatar" width="36" height="36"></canvas><span class="pc-name"></span><span class="pc-meta"></span></div><div class="mini">' +
      '<i></i>'.repeat(6) + '</div></div>'
    ).join('');
    domCache.parallel = [...$('parallelList').querySelectorAll('.parallel-card')];
  }
  lives.forEach((life, i) => {
    const card = domCache.parallel[i];
    card.classList.toggle('dead', !life.alive);
    setText(card.querySelector('.pc-name'), peerNames(i));
    setText(card.querySelector('.pc-meta'), `${life.age} ${t('age')} · ${life.alive ? t('alive') : t('died')}`);
    const mini = [...card.querySelectorAll('.mini i')];
    const vals = statValues(life);
    mini.forEach((dot, j) => dot.classList.toggle('on', vals[j][1] > 45));
    drawAvatarCanvas(card.querySelector('canvas'), life.seed, false, life.age);
  });
}

function renderEvent() {
  if (!pending) return;
  $('eventAge').textContent = `${player.age + 1} ${t('age')}`;
  $('eventCard').innerHTML = `<h3>${txt({ zh: pending.zh.title, en: pending.en.title })}</h3><p>${txt({ zh: pending.zh.body, en: pending.en.body })}</p>`;
  const deltaText = (delta) => Object.entries(delta).map(([k, v]) => {
    const value = k === 'edu' ? Math.round(v * 0.32 * 10) / 10 : v;
    return `${t('stats.' + k)} ${value > 0 ? '+' : ''}${value}`;
  }).join(' · ');
  $('eventOptions').innerHTML = pending.zh.options.map((opt, i) => `
    <button class="option" data-option="${i}" type="button">
      <strong>${i + 1}. ${txt({ zh: opt.label, en: pending.en.options[i].label })}</strong>
      <small>${txt({ zh: opt.note, en: pending.en.options[i].note })}</small>
      <span class="deltas">${t('deltaPreview')}：${deltaText(opt.delta)}</span>
      <span class="odds">${Math.round(opt.p * 100)}% ${lang === 'en' ? 'chance to go your way' : '概率如愿'}</span>
    </button>`).join('');
  document.querySelectorAll('[data-option]').forEach(btn => btn.addEventListener('click', () => {
    chosen = Number(btn.dataset.option);
    document.querySelectorAll('[data-option]').forEach(b => b.classList.toggle('selected', b === btn));
    $('confirmBtn').disabled = false;
  }));
}

function clearEvent() {
  pending = null; chosen = -1;
  $('eventAge').textContent = '';
  $('eventOptions').innerHTML = '';
  $('eventCard').innerHTML = `<p class="muted">${t('hint')}</p>`;
  $('confirmBtn').disabled = true;
}

function stepAll(choice, forcedEvent = null) {
  if (!player.alive) return null;
  const result = stepYear(player, rng, choice, forcedEvent);
  for (let i = 1; i < world.lives.length; i++) {
    const life = world.lives[i];
    if (life.alive && life.age < 105) stepYear(life, rng, null);
  }
  renderPlay();
  if (!player.alive || player.age >= 105) endLife();
  return result;
}

function nextYear() {
  if (!player || !player.alive || pending) return;
  stepAll(null);
}

function advance() {
  if (!player || !player.alive || pending) return;
  if (player.age >= 105) { player.alive = false; return endLife(); }
  const events = eventForAge(player.age + 1, player);
  if (events.length) { pending = events[0]; renderEvent(); return; }
  stepAll(null);
}

function confirmChoice() {
  if (!pending || chosen < 0) return;
  if (!autoTimer) playSfx('choice');
  const event = pending;
  const opt = event.zh.options[chosen];
  clearEvent();
  const result = stepAll(chosen, event);
  if (!autoTimer) {
    addTrauma(result?.record?.success ? .18 : .34);
    pop($('confirmBtn'));
    const positives = Object.entries(opt.delta).filter(([, v]) => v > 0).map(([k, v]) => `+${v} ${t('stats.' + k)}`);
    numberPop($('statBars').parentElement, positives.slice(0, 2).join(' ') || t('hint'),
      result?.record?.success ? '#3f7d63' : '#a4463a');
  }
}

function stopAuto() {
  if (autoTimer) clearInterval(autoTimer);
  autoTimer = null;
  $('autoBtn').textContent = t('auto');
}

function toggleAuto() {
  if (autoTimer) { stopAuto(); return; }
  $('autoBtn').textContent = t('pause');
  autoTimer = setInterval(() => {
    if (!player || !player.alive) { stopAuto(); return; }
    if (pending) {
      chosen = autoChoose(player, pending, rng);
      confirmChoice();
    } else advance();
  }, 1200 / speed);
}

/* ---------------- 报告 ---------------- */

function renderReport() {
  if (!player) return;
  lastReport = player;
  const score = wellbeing(player);
  const ranked = [...world.lives].sort((a, b) => wellbeing(b) - wellbeing(a));
  const rank = ranked.indexOf(player) + 1;
  $('reportWellbeing').textContent = score.toFixed(0);
  const causeText = {
    infant: lang === 'en' ? 'Did not survive infancy' : '未能越过婴幼儿期',
    shock: lang === 'en' ? 'Died in mid-life' : '中年离世',
    'old-age': lang === 'en' ? 'Died in old age' : '高龄离世'
  };
  $('reportFacts').innerHTML = [
    [t('country'), `${player.country.flag} ${txt({ zh: player.country.zh, en: player.country.en })}`],
    [t('lifespan'), String(player.age)],
    [t('rank'), `${rank} / 5`],
    [t('seed'), String(player.seed)],
    [lang === 'en' ? 'Ending' : '结局', causeText[player.cause] || (lang === 'en' ? 'Still alive' : '在世')],
    [lang === 'en' ? 'Occupation' : '职业', txt({ zh: occupationOf(player).zh, en: occupationOf(player).en })],
    [lang === 'en' ? 'Conditions' : '慢性病', player.conditions.length ? player.conditions.join('、') : (lang === 'en' ? 'None' : '无')],
    [lang === 'en' ? 'Debt' : '债务', player.debt.toFixed(1)],
    [lang === 'en' ? 'Legacy generation' : '家族传承', `${(familyLegacy?.generations || 0)}`],
    [lang === 'en' ? 'Today' : '今日', player.seed === dailySeed() ? t('dailyBadge') : '—'],
    [lang === 'en' ? 'Era' : '时代', txt({ zh: ERAS.find(e => e.id === player.era)?.zh.name || '', en: ERAS.find(e => e.id === player.era)?.en.name || '' })]
  ].map(([k, v]) => `<div><span class="muted">${k}：</span><b>${v}</b></div>`).join('');

  lastChallengeResult = evaluateChallenge(currentChallenge, player, score);
  const box = $('challengeResult');
  if (lastChallengeResult.pass === null) {
    box.className = 'challenge-result';
    box.innerHTML = `<b>${txt({ zh: lastChallengeResult.challenge.zh.name, en: lastChallengeResult.challenge.en.name })}</b>${t('challengeTitle')}`;
  } else {
    box.className = 'challenge-result ' + (lastChallengeResult.pass ? 'pass' : 'fail');
    box.innerHTML = `<b>${lastChallengeResult.pass ? t('challengePass') : t('challengeFail')} · ${txt({ zh: lastChallengeResult.challenge.zh.name, en: lastChallengeResult.challenge.en.name })}</b>` +
      `${lang === 'en' ? 'Goal' : '目标'}：${txt(lastChallengeResult.target)}`;
  }
  saveBest(currentChallenge, score);
  updateBestHint();

  $('reportBars').innerHTML = statRows(player);

  const cards = topRules(player, 3);
  $('reportKnowledge').innerHTML = cards.map(card => `
    <div class="knowledge-card">
      <h4>${txt(card.zh.title && { zh: card.zh.title, en: card.en.title })} · ${card.id}</h4>
      <p>${txt({ zh: card.zh.body, en: card.en.body })}</p>
      <div class="data">${txt({ zh: card.zh.data, en: card.en.data })}</div>
    </div>`).join('');

  cards.forEach(c => { if (!codex.includes(c.id)) codex.push(c.id); });
  try { localStorage.setItem('lifeodds.codex', JSON.stringify(codex)); } catch { /* ignore */ }
  renderCodex();
}

function endLife() {
  stopAuto();
  clearEvent();
  familyLegacy = legacyOf(player);
  try { localStorage.setItem('lifeodds.legacy', JSON.stringify(familyLegacy)); } catch { /* ignore */ }
  saveRecord();
  renderLegacyChip();
  playSfx('death');
  addTrauma(.85);
  flash(document.body, '#f4e6e3');
  renderReport();
  pop($('reportWellbeing'), 1.35, .75, 320);
  if (lastChallengeResult && lastChallengeResult.pass) {
    setTimeout(() => playSfx('success'), 350);
    numberPop($('challengeResult').parentElement, t('challengePass'), '#3f7d63');
  }
  show('screen-report');
  if (new URLSearchParams(location.search).get('share') === '1') setTimeout(drawShareCard, 80);
}

/* ---------------- 分享卡片 ---------------- */

function shareBase(ctx, W, H) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#f5efe2'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e2643a'; ctx.fillRect(0, 0, W, 12);
}

function drawShareReport(ctx, W, H) {
  shareBase(ctx, W, H);
  ctx.fillStyle = '#1d2b36'; ctx.font = '700 20px sans-serif';
  ctx.fillText('LIFE ODDS / 人生概率', 48, 70);
  ctx.font = '700 68px sans-serif';
  ctx.fillText(player.country.flag + ' ' + (lang === 'en' ? player.country.en : player.country.zh), 48, 160);
  ctx.font = '400 24px sans-serif'; ctx.fillStyle = '#6b7c85';
  const eraName = ERAS.find(e => e.id === player.era);
  ctx.fillText(`${t('age')} ${player.age} · ${t('seed')} ${player.seed} · ${eraName ? (lang === 'en' ? eraName.en.name : eraName.zh.name) : ''}`, 48, 205);

  ctx.fillStyle = '#e2643a'; ctx.font = '800 120px system-ui, sans-serif';
  ctx.fillText(String(wellbeing(player).toFixed(0)), 48, 350);
  ctx.fillStyle = '#1d2b36'; ctx.font = '400 20px sans-serif';
  ctx.fillText(t('wellbeing'), 52, 385);
  if (lastChallengeResult && lastChallengeResult.pass !== null) {
    ctx.fillStyle = lastChallengeResult.pass ? '#3f7d63' : '#a4463a';
    ctx.font = '700 18px sans-serif';
    const label = lastChallengeResult.pass ? t('challengePass') : t('challengeFail');
    ctx.fillText(`${label} · ${txt({ zh: lastChallengeResult.challenge.zh.name, en: lastChallengeResult.challenge.en.name })}`, 48, 415);
  }

  const stats = [['health', player.health], ['edu', Math.min(100, player.edu / 15 * 100)],
    ['wealth', wealthScore(player)], ['relations', player.relations], ['mental', player.mental], ['status', player.status]];
  stats.forEach(([k, v], i) => {
    const y = 440 + i * 42;
    ctx.fillStyle = '#6b7c85'; ctx.font = '400 16px sans-serif'; ctx.fillText(t('stats.' + k), 48, y);
    ctx.fillStyle = '#d9cdb8'; ctx.fillRect(150, y - 14, 380, 14);
    ctx.fillStyle = '#1d2b36'; ctx.fillRect(150, y - 14, 380 * Math.max(0, Math.min(100, v)) / 100, 14);
  });

  ctx.fillStyle = '#1d2b36'; ctx.font = '700 18px sans-serif';
  ctx.fillText(t('knowledgeTitle'), 48, 730);
  ctx.fillStyle = '#6b7c85'; ctx.font = '400 15px sans-serif';
  const names = topRules(player, 3).map(c => txt({ zh: c.zh.title, en: c.en.title })).join(' / ');
  ctx.fillText(names.slice(0, 90), 48, 758);
}

function drawShareVersus(ctx, W, H) {
  shareBase(ctx, W, H);
  ctx.fillStyle = '#1d2b36'; ctx.font = '700 24px sans-serif';
  ctx.fillText(lang === 'en' ? 'FIVE LIVES, ONE MOMENT' : '五条并行命运', 48, 80);
  ctx.fillStyle = '#6b7c85'; ctx.font = '400 18px sans-serif';
  ctx.fillText(`SEED ${player.seed}`, 48, 115);
  world.lives.slice(0, 5).forEach((life, i) => {
    const y = 190 + i * 92;
    const isPlayer = i === 0;
    ctx.fillStyle = isPlayer ? '#1d2b36' : '#6b7c85';
    ctx.font = `${isPlayer ? 700 : 400} 22px sans-serif`;
    const name = isPlayer ? t('you') : (lang === 'en' ? ['Ari, the neighbour', 'Xiaoman, same age', 'Lina, far away', 'A boy, same day'][i - 1] : ['邻居阿哲', '同龄的小满', '远方的莉娜', '同日的男孩'][i - 1]);
    ctx.fillText(`${life.country.flag || ''} ${name}`, 48, y);
    ctx.fillStyle = '#d9cdb8'; ctx.fillRect(280, y - 22, 280, 22);
    ctx.fillStyle = isPlayer ? '#e2643a' : '#9aa8ae';
    ctx.fillRect(280, y - 22, 280 * Math.min(100, life.age) / 100, 22);
    ctx.fillStyle = '#1d2b36'; ctx.font = '700 22px sans-serif';
    ctx.fillText(String(life.age), 580, y);
  });
  ctx.fillStyle = '#6b7c85'; ctx.font = '400 17px sans-serif';
  ctx.fillText(t('tagline').slice(0, 40), 48, 740);
}

function drawShareChallenge(ctx, W, H) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#1d2b36'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e2643a'; ctx.fillRect(0, 0, W, 12);
  ctx.fillStyle = '#f5efe2'; ctx.font = '700 22px sans-serif';
  ctx.fillText('LIFE ODDS / 人生概率', 48, 80);
  const ch = lastChallengeResult && lastChallengeResult.challenge;
  if (!ch) return;
  const pass = lastChallengeResult.pass;
  const name = txt({ zh: ch.zh.name, en: ch.en.name });
  ctx.fillStyle = pass ? '#8fd3ae' : '#f0a99e';
  ctx.font = '800 52px sans-serif';
  ctx.fillText(pass ? t('challengePass') : t('challengeFail'), 48, 200);
  ctx.fillStyle = '#f5efe2'; ctx.font = '700 40px sans-serif';
  ctx.fillText(name, 48, 270);
  ctx.fillStyle = '#b9c4ca'; ctx.font = '400 24px sans-serif';
  ctx.fillText(`${t('lifespan')} ${player.age} ${t('age')} · ${t('wellbeing')} ${wellbeing(player).toFixed(0)}`, 48, 330);
  ctx.fillText(`${t('challengeTitle')}：${txt(lastChallengeResult.target) || ''}`, 48, 375);
  ctx.fillStyle = '#e2643a'; ctx.font = '700 22px sans-serif';
  ctx.fillText(`SEED ${player.seed}`, 48, 460);
  ctx.fillStyle = '#b9c4ca'; ctx.font = '400 17px sans-serif';
  ctx.fillText(t('tagline').slice(0, 40), 48, 720);
}

const SHARE_DRAWERS = [drawShareReport, drawShareVersus, drawShareChallenge];

function updateTemplateBtn() {
  const btn = $('templateBtn');
  if (btn) btn.textContent = `${t('shareStyle')} ${shareTemplate + 1}/${SHARE_DRAWERS.length}`;
}

function drawShareCard() {
  const c = $('shareCanvas');
  SHARE_DRAWERS[shareTemplate](c.getContext('2d'), c.width, c.height);
  $('modal-share').hidden = false;
  updateTemplateBtn();
}

/* ---------------- 政策实验室 ---------------- */

function labPolicy() {
  return {
    healthcare: $('lab-healthcare').checked,
    education: $('lab-education').checked,
    insurance: $('lab-insurance').checked
  };
}

function runLab() {
  $('labResult').innerHTML = `<p class="muted">${t('loading')}</p>`;
  setTimeout(() => {
    const policy = labPolicy();
    if (!policy.healthcare && !policy.education && !policy.insurance) {
      $('labResult').innerHTML = `<p class="muted">${lang === 'en' ? 'Select at least one switch.' : '请至少选择一个制度变量。'}</p>`;
      return;
    }
    const r = runPolicyExperiment(20261208, 1000, policy);
    const rows = [
      ['colLife', 'life'], ['colEdu', 'edu'], ['colWealth', 'wealth'], ['colWellbeing', 'wellbeing']
    ];
    $('labResult').innerHTML = `
      <table>
        <thead><tr><th></th><th>${t('baseline')}</th><th>${t('changed')}</th><th>Δ</th></tr></thead>
        <tbody>${rows.map(([label, key]) => {
          const d = r.changed[key] - r.base[key];
          const cls = d > 0 ? 'up' : d < 0 ? 'down' : '';
          return `<tr><td>${t(label)}</td><td>${r.base[key]}</td><td>${r.changed[key]}</td>
            <td class="delta ${cls}">${d > 0 ? '+' : ''}${d.toFixed(1)}</td></tr>`;
        }).join('')}</tbody>
      </table>
      <p class="muted small">${t('sourceNote')} · n = ${r.n}</p>`;
  }, 30);
}

/* ---------------- 图鉴 ---------------- */

function renderCodex() {
  $('codexGrid').innerHTML = KNOWLEDGE_CARDS.map(card => {
    const unlocked = codex.includes(card.id);
    return `<div class="knowledge-card ${unlocked ? '' : 'locked'}">
      <h4>${unlocked ? txt({ zh: card.zh.title, en: card.en.title }) : '???'} · ${card.id}</h4>
      <p>${unlocked ? txt({ zh: card.zh.body, en: card.en.body }) : (lang === 'en' ? 'Unlock by living a life where this mechanism matters.' : '活出一次由这个机制决定的人生即可解锁。')}</p>
      ${unlocked ? `<div class="data">${txt({ zh: card.zh.data, en: card.en.data })}</div>` : ''}
    </div>`;
  }).join('');
}

/* ---------------- 事件绑定 ---------------- */

function bind() {
  mountShake($('app'));
  const syncMotion = () => {
    const motion = getSettings();
    $('motionBtn').textContent = motion.reduceMotion
      ? (lang === 'en' ? 'Motion off' : '动效关')
      : (lang === 'en' ? '动效' : '动效');
    $('motionBtn').title = motion.reduceMotion
      ? (lang === 'en' ? 'Motion reduced, tap to enable' : '已减少动效，点击开启')
      : (lang === 'en' ? 'Tap to reduce motion' : '点击减少动效');
  };
  syncMotion();
  $('motionBtn').addEventListener('click', () => {
    saveSettings({ reduceMotion: !getSettings().reduceMotion });
    syncMotion();
  });
  const syncFlash = () => {
    const f = getSettings();
    setText($('flashBtn'), f.reduceFlash ? (lang === 'en' ? 'Flash off' : '闪光关') : (lang === 'en' ? '闪光' : '闪光'));
  };
  syncFlash();
  $('flashBtn').addEventListener('click', () => {
    saveSettings({ reduceFlash: !getSettings().reduceFlash });
    syncFlash();
  });
  document.addEventListener('click', () => playSfx('click'), true);
  $('startBtn').addEventListener('click', () => startGame());
  $('tutorialNext').addEventListener('click', () => {
    if (tutorialStep < 2) { tutorialStep++; renderTutorial(); }
    else closeTutorial();
  });
  $('tutorialSkip').addEventListener('click', closeTutorial);
  $('challengeSelect').addEventListener('change', () => {
    currentChallenge = $('challengeSelect').value;
    updateBestHint();
  });
  $('nextBtn').addEventListener('click', nextYear);
  $('confirmBtn').addEventListener('click', confirmChoice);
  $('autoBtn').addEventListener('click', toggleAuto);
  $('speedBtn').addEventListener('click', () => {
    speed = speed === 1 ? 2 : speed === 2 ? 4 : 1;
    $('speedBtn').textContent = speed + '×';
    if (autoTimer) { stopAuto(); toggleAuto(); }
  });
  $('labBtn').addEventListener('click', () => { $('modal-lab').hidden = false; });
  $('codexBtn').addEventListener('click', () => { renderCodex(); $('modal-codex').hidden = false; });
  $('sceneBtn').addEventListener('click', openScene);
  $('liveScene').addEventListener('click', () => {
    openScene();
    const hs = hotspotsFor(currentScene.id);
    if (hs.length) selectHotspot(hs[0]);
  });
  startLiveSceneLoop();
  $('eraPrev').addEventListener('click', () => { eraIndex = (eraIndex + ERAS.length - 1) % ERAS.length; renderEra(); });
  $('eraNext').addEventListener('click', () => { eraIndex = (eraIndex + 1) % ERAS.length; renderEra(); });
  $('dailyBtn').addEventListener('click', () => {
    $('seedInput').value = String(dailySeed());
    startGame(dailySeed());
  });
  $('recordsBtn').addEventListener('click', () => { renderRecords(); $('modal-records').hidden = false; });
  $('sceneCanvas').addEventListener('click', (e) => {
    if (!currentScene) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const hit = hotspotsFor(currentScene.id).find(h =>
      Math.hypot(h.x - nx, h.y - ny) < 0.06);
    if (hit) selectHotspot(hit);
  });
  $('shareBtn').addEventListener('click', drawShareCard);
  $('templateBtn').addEventListener('click', () => {
    shareTemplate = (shareTemplate + 1) % SHARE_DRAWERS.length;
    localStorage.setItem('lifeodds.shareTemplate', String(shareTemplate));
    drawShareCard();
  });
  $('replayBtn').addEventListener('click', () => startGame(player.seed));
  $('newLifeBtn').addEventListener('click', () => { show('screen-start'); $('seedInput').value = ''; });
  $('labRunBtn').addEventListener('click', runLab);
  $('downloadBtn').addEventListener('click', () => {
    $('shareCanvas').toBlob(blob => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `life-odds-${player.seed}.png`; a.click();
      URL.revokeObjectURL(url);
    });
  });
  $('langBtn').addEventListener('click', () => {
    const p = new URLSearchParams(location.search);
    p.set('lang', lang === 'en' ? 'zh-CN' : 'en');
    location.search = p.toString();
  });
  document.querySelectorAll('[data-close]').forEach(btn => btn.addEventListener('click', () => {
    if (btn.dataset.close === 'modal-scene') closeScene();
    else $(btn.dataset.close).hidden = true;
  }));
  document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', e => {
    if (e.target === m) m.hidden = true;
  }));
  document.addEventListener('keydown', e => {
    if (!$('screen-play').classList.contains('active') || !pending) return;
    if (e.key === '1' || e.key === '2') {
      const btn = document.querySelector(`[data-option="${Number(e.key) - 1}"]`);
      if (btn) btn.click();
    }
    if (e.key === 'Enter' && !$('confirmBtn').disabled) confirmChoice();
  });
}

// Agent 接口：供 ga env / 外部训练脚本使用
window.LifeOdds = { createEnv, runLife: (s, p) => import('./engine.js').then(m => m.runLife(s, p)) };

// 自动化 hooks（develop-web-game 约定）：把当前可玩状态导出为文本，并提供确定性推进。
window.render_game_to_text = () => {
  const mode = $('screen-report').classList.contains('active') ? 'report'
    : $('screen-play').classList.contains('active') ? 'play' : 'start';
  const state = {
    mode,
    seed: player ? player.seed : null,
    age: player ? player.age : null,
    country: player ? player.country.id : null,
    alive: player ? player.alive : null,
    auto: !!autoTimer,
    challenge: currentChallenge,
    era: player ? player.era : null,
    rarity: player ? player.rarity : null,
    conditionCount: player ? player.conditions.length : 0,
    pending: pending ? { id: pending.id, title: pending.zh.title,
      options: pending.zh.options.map((o, i) => ({ index: i, label: o.label, p: o.p })) } : null,
    stats: player ? Object.fromEntries(statValues(player)) : null,
    lives: world ? world.lives.map(l => ({ age: l.age, alive: l.alive, country: l.country.id })) : []
  };
  return JSON.stringify(state);
};

window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / 1200));
  for (let i = 0; i < steps; i++) {
    if (!player || !player.alive || !$('screen-play').classList.contains('active')) break;
    if (pending) { chosen = autoChoose(player, pending, rng); confirmChoice(); }
    else nextYear();
  }
  return window.render_game_to_text();
};

async function loadCountryData() {
  try {
    const res = await fetch('../data/countries.json');
    if (!res.ok) return false;
    const d = await res.json();
    if (d.countries?.length) {
      setCountries(d.countries);
      const foot = document.querySelector('.footnote span');
      if (foot) foot.textContent += ` · ${lang === 'en' ? 'World Bank snapshot' : '已加载 World Bank 数据快照'} ${d.generatedAt?.slice(0, 10) || ''}`;
      return true;
    }
  } catch { /* 离线时使用内置简化样本 */ }
  return false;
}

await loadI18n();
await loadCountryData();
bind();
renderCodex();

// 可分享的调试链接：?seed=12345&auto=1&speed=4 直接自动跑完一局
const quick = new URLSearchParams(location.search);
if (!quick.has('seed') && !localStorage.getItem('lifeodds.tutorial')) openTutorial();
if (quick.has('seed')) {
  if (quick.has('tpl')) shareTemplate = Number(quick.get('tpl')) % SHARE_DRAWERS.length;
  const raw = quick.get('seed');
  if (quick.has('challenge')) {
    $('challengeSelect').value = quick.get('challenge');
    currentChallenge = $('challengeSelect').value || 'free';
  }
  startGame(/^\d+$/.test(raw) ? Number(raw) : hashSeed(raw));
  if (quick.get('auto') === '1') {
    speed = Number(quick.get('speed')) || 4;
    $('speedBtn').textContent = speed + '×';
    toggleAuto();
  }
  if (quick.get('hooks') === '1') {
    window.advanceTime(6000);
    document.body.dataset.testState = window.render_game_to_text();
  }
  if (quick.get('scene') === '1') {
    openScene();
    const hs = hotspotsFor(currentScene.id);
    if (hs.length) selectHotspot(hs[quick.has('hotspot') ? Number(quick.get('hotspot')) : 0]);
    document.body.dataset.testScene = $('scenePanel').textContent;
  }
  if (quick.get('scenario') === 'full') {
    const checks = [];
    const check = (name, ok) => checks.push(`${name}:${ok ? 'PASS' : 'FAIL'}`);
    startGame(12345);
    check('start-play', $('screen-play').classList.contains('active'));
    nextYear(); nextYear();
    check('manual-advance', JSON.parse(window.render_game_to_text()).age === 2);
    if (pending) { chosen = 0; confirmChoice(); }
    check('choice-confirmed', !pending || JSON.parse(window.render_game_to_text()).age >= 3);
    window.advanceTime(400000);
    const after = JSON.parse(window.render_game_to_text());
    check('report-reached', after.mode === 'report' || !after.alive);
    check('codex-unlocked', codex.length > 0);
    check('legacy-saved', !!(familyLegacy && familyLegacy.generations >= 1));
    const lab = runPolicyExperiment(20261208, 200, { healthcare: true, education: true, insurance: true });
    check('policy-effect', lab.changed.life > lab.base.life && lab.changed.edu > lab.base.edu);
    check('share-templates', SHARE_DRAWERS.length === 3);
    document.body.dataset.testResult = checks.join('|');
    document.body.dataset.testState = window.render_game_to_text();
  }
}
