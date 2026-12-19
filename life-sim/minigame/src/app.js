// Life Odds 微信小游戏主程序（纯 Canvas，无 DOM）
import {
  PALETTE, ctx, safeShift, setupCanvas, clear, onTouch, storageGet, storageSet,
  shareApp, enableShareMenu, createShareImage, createRewardedAd, showToast, haptic, promptSeed, playSfx,
  playAmbient, stopAmbient
} from './adapter.js';
import { sceneForLife, ambientFor, hotspotsFor, panelData, drawScene } from './scenes.js';
import { button, text, wrapText, roundRect, statBar, header, divider, toggle, avatar } from './render.js';
import { STRINGS } from './i18n.js';
import {
  createWorld, stepYear, eventForAge, autoChoose, wellbeing, wealthScore,
  topRules, runPolicyExperiment, mulberry32, occupationOf, legacyOf
} from './engine.js';
import { CHALLENGES, evaluateChallenge } from './challenges.js';
import { KNOWLEDGE_CARDS, ERAS } from './data.js';

// 在微信公众平台申请后替换；未填写时广告按钮会自动隐藏。
const REWARDED_AD_UNIT_ID = globalThis.__LifeOddsAdUnit || '';

let lang = storageGet('lifeodds.lang', 'zh-CN');
let T = STRINGS[lang] || STRINGS['zh-CN'];
const s = (key) => (T[key] !== undefined ? T[key] : STRINGS['zh-CN'][key]);
const stat = (key) => (T.stats && T.stats[key]) || STRINGS['zh-CN'].stats[key];

let screen = 'start';
let buttons = [];
let lastFrame = 0, lastTick = 0, dirty = true;
let seed = Math.floor(Math.random() * 900000) + 100000;
let policy = { healthcare: false, education: false, insurance: false };
let challengeIndex = 0;
let world = null, player = null, rng = null;
let pending = null, chosen = -1, auto = false, speed = 1;
let revived = false, parallelUnlocked = false;
let tutorialPage = 0;
let selectedSceneHotspot = null, activeScene = null;
let familyLegacy = storageGet('lifeodds.legacy', null);
let eraIndex = 0;
let reduceMotion = !!storageGet('lifeodds.reduceMotion', false);
let trauma = 0, shakeT = 0;
function addTrauma(v) { if (!reduceMotion) trauma = Math.min(1, trauma + v); }
function shakeStep(dt) {
  if (trauma <= 0) return { x: 0, y: 0 };
  shakeT += dt * 30;
  const s = trauma * trauma;
  const o = { x: 12 * s * Math.sin(shakeT * 1.7), y: 8 * s * Math.sin(shakeT * 2.3) };
  trauma = Math.max(0, trauma - 1.4 * dt);
  return o;
}
let lastReport = null, lastChallenge = null;
let labResult = null;
let codex = storageGet('lifeodds.codex', []);
let shareTemplate = storageGet('lifeodds.shareTemplate', 0) || 0;
let rewardAd = createRewardedAd(REWARDED_AD_UNIT_ID);

function resetRun(nextSeed = seed) {
  seed = nextSeed;
  world = createWorld(seed, policy, 5, familyLegacy, ERAS[eraIndex].id);
  player = world.lives[0];
  rng = mulberry32(seed ^ 0x51ed270b);
  pending = null; chosen = -1; auto = false; speed = 1;
  revived = false; parallelUnlocked = false;
  lastReport = null; lastChallenge = null;
}

function dailySeed() {
  const d = new Date();
  return Number(`${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`);
}
function saveRecord() {
  if (!player || !lastReport) return;
  const list = storageGet('lifeodds.records', []);
  list.push({ score: Math.round(lastReport.score), age: player.age, challenge: CHALLENGES[challengeIndex].id,
    seed: player.seed, rarity: player.rarity, daily: player.seed === dailySeed() });
  list.sort((a, b) => b.score - a.score);
  storageSet('lifeodds.records', list.slice(0, 10));
}
function startRun(seedOverride) {
  resetRun(seedOverride ?? (Math.floor(Math.random() * 900000) + 100000));
  screen = 'play';
}

function applyStep(choice, ev) {
  if (!player || !player.alive) return;
  pending = null; chosen = -1;
  stepYear(player, rng, choice, ev);
  for (let i = 1; i < world.lives.length; i++) {
    const life = world.lives[i];
    if (life.alive && life.age < 105) stepYear(life, rng, null);
  }
  if (!player.alive || player.age >= 105) finishRun();
  dirty = true;
}

function confirmChoice() {
  if (!pending || chosen < 0 || !player || !player.alive) return;
  const ev = pending;
  if (!auto) playSfx('choice');
  addTrauma(.2);
  applyStep(chosen, ev);
}

function nextYear() {
  if (!player || !player.alive || pending) return;
  applyStep(null, null);
}

function advance() {
  if (!player || !player.alive || pending) return;
  if (player.age >= 105) { player.alive = false; finishRun(); return; }
  const events = eventForAge(player.age + 1, player);
  if (events.length) { pending = events[0]; chosen = -1; return; }
  stepYear(player, rng, null);
  for (let i = 1; i < world.lives.length; i++) {
    const life = world.lives[i];
    if (life.alive && life.age < 105) stepYear(life, rng, null);
  }
  if (!player.alive || player.age >= 105) finishRun();
}

function finishRun() {
  auto = false;
  playSfx('death');
  addTrauma(.8);
  lastReport = {
    score: wellbeing(player),
    rank: [...world.lives].sort((a, b) => wellbeing(b) - wellbeing(a)).indexOf(player) + 1
  };
  lastChallenge = evaluateChallenge(CHALLENGES[challengeIndex].id, player, lastReport.score);
  screen = 'report';
  const bests = storageGet('lifeodds.bests', {});
  const id = CHALLENGES[challengeIndex].id;
  if (bests[id] === undefined || lastReport.score > bests[id]) {
    bests[id] = Math.round(lastReport.score);
    storageSet('lifeodds.bests', bests);
  }
  topRules(player, 3).forEach(card => {
    if (!codex.includes(card.id)) codex.push(card.id);
  });
  storageSet('lifeodds.codex', codex);
  familyLegacy = legacyOf(player);
  storageSet('lifeodds.legacy', familyLegacy);
  saveRecord();
  if (lastChallenge && lastChallenge.pass) setTimeout(() => playSfx('success'), 350);
}

function endingText() {
  if (player.alive) return s('endingAlive');
  if (player.cause === 'infant') return s('endingInfant');
  if (player.cause === 'shock') return s('endingShock');
  return s('endingOld');
}

function countryName(c) { return lang === 'en' ? c.en : c.zh; }
function stageOf(age) {
  return s(age < 15 ? 'stageChild' : age < 24 ? 'stageSchool' : age < 66 ? 'stageWork' : 'stageRetire');
}
function deltaPreview(delta) {
  return Object.entries(delta).map(([k, v]) => {
    const val = k === 'edu' ? Math.round(v * 0.32 * 10) / 10 : v;
    return `${s('stats')[k] || k} ${val > 0 ? '+' : ''}${val}`;
  }).join(' · ');
}
function cardName(c) {
  const namesZh = ['邻居阿哲', '同龄的小满', '远方的莉娜', '同日的男孩'];
  const namesEn = ['Ari, the neighbour', 'Xiaoman, same age', 'Lina, far away', 'A boy, same day'];
  return lang === 'en' ? namesEn[c] : namesZh[c];
}

/* ---------------- 屏幕渲染 ---------------- */

function renderTutorial() {
  header(s('appName'), s('tutorialTitle' + (tutorialPage + 1)), '');
  const n = tutorialPage + 1;
  roundRect(36, 200, 678, 620, 20, PALETTE.surface, PALETTE.line, 2);
  text(s('tutorialTitle' + n), 70, 280, 36, PALETTE.accent, 800);
  wrapText(s('tutorialBody' + n), 70, 350, 610, 25, PALETTE.ink, 38, 8);
  for (let i = 0; i < 3; i++) {
    roundRect(70 + i * 30, 770, 18, 18, 9, i === tutorialPage ? PALETTE.accent : PALETTE.line);
  }
  button(buttons, 'tut-skip', s('tutSkip'), 36, 900, 200, 70);
  button(buttons, 'tut-next', tutorialPage === 2 ? s('tutStart') : s('tutNext'), 256, 900, 458, 70, { primary: true });
}

function renderStart() {
  header(s('appName'), s('tagline'), '');
  button(buttons, 'lang', lang === 'en' ? '中文' : 'EN', 636, 138, 78, 44, { size: 22 });

  text(s('appName'), 375, 235, 68, PALETTE.ink, 800, 'center');
  text(s('subtitle'), 375, 285, 26, PALETTE.accent, 600, 'center');
  roundRect(36, 320, 678, 76, 16, PALETTE.surface, PALETTE.line, 2);
  button(buttons, 'daily', s('dailySeed'), 44, 336, 128, 44, { size: 18 });
  text(`${s('seed')} ${seed}`, 184, 367, 27, PALETTE.ink, 700);
  button(buttons, 'reseed', lang === 'en' ? 'New' : '换', 488, 336, 96, 44, { size: 21 });
  button(buttons, 'seed-input', s('seedInput'), 594, 336, 120, 44, { size: 21 });

  if (familyLegacy) {
    text(`${lang === 'en' ? 'Legacy gen' : '家族传承'} ${familyLegacy.generations} · ${lang === 'en' ? 'education start +' : '教育起点 +'}${(familyLegacy.edu * .18).toFixed(1)}`,
      36, 412, 21, PALETTE.accent, 600);
  }
  text(s('policyTitle'), 36, 452, 26, PALETTE.ink, 700);
  toggle(buttons, 'pol-healthcare', s('healthcare'), s('healthcareDesc'), 36, 478, 678, policy.healthcare);
  toggle(buttons, 'pol-education', s('education'), s('educationDesc'), 36, 588, 678, policy.education);
  toggle(buttons, 'pol-insurance', s('insurance'), s('insuranceDesc'), 36, 698, 678, policy.insurance);

  text(s('challengeTitle'), 36, 815, 26, PALETTE.ink, 700);
  const ch = CHALLENGES[challengeIndex];
  const info = s('challenges')[ch.id] || ch.zh;
  roundRect(36, 835, 678, 100, 16, PALETTE.surface, PALETTE.line, 2);
  button(buttons, 'ch-prev', '‹', 50, 855, 60, 60, { size: 36 });
  button(buttons, 'ch-next', '›', 640, 855, 60, 60, { size: 36 });
  text(Array.isArray(info) ? info[0] : info.zh, 375, 880, 28, PALETTE.ink, 700, 'center');
  text(Array.isArray(info) ? info[1] : info.zh, 375, 915, 23, PALETTE.muted, 400, 'center');

  button(buttons, 'era', `${lang === 'en' ? 'Era' : '时代'}：${lang === 'en' ? ERAS[eraIndex].en.name : ERAS[eraIndex].zh.name} ›`, 36, 942, 678, 40, { size: 20 });
  button(buttons, 'start', s('startBtn'), 36, 990, 678, 92, { primary: true, size: 34 });
  const bests = storageGet('lifeodds.bests', {});
  const b = bests[ch.id];
  if (b !== undefined) text(`${s('best')}: ${b}`, 375, 1115, 22, PALETTE.accent, 600, 'center');
  button(buttons, 'motion', reduceMotion ? (lang === 'en' ? 'Motion off' : '动效关') : (lang === 'en' ? 'Motion on' : '动效开'), 36, 1150, 210, 64, { size: 20 });
  button(buttons, 'codex', `${codex.length}/${KNOWLEDGE_CARDS.length}`, 256, 1150, 210, 64, { size: 21 });
  button(buttons, 'records', s('recordsTitle'), 476, 1150, 238, 64, { size: 21 });
  wrapText(s('sourceNote'), 56, 1260, 638, 21, PALETTE.muted, 24, 2);
}

function renderPlay() {
  if (!player) return;
  header(s('appName'), s('tagline'), String(seed));
  button(buttons, 'lang', lang === 'en' ? '中' : 'EN', 614, 138, 54, 40, { size: 20 });
  button(buttons, 'auto', auto ? '⏸ ' + s('pause') : '▶ ' + s('auto'), 480, 134, 126, 48,
    { primary: auto, size: 21 });
  const goalInfo = s('challenges')[CHALLENGES[challengeIndex].id];
  const preview = evaluateChallenge(CHALLENGES[challengeIndex].id, player, wellbeing(player));
  text(`${s('challengeTitle')}: ${Array.isArray(goalInfo) ? goalInfo[0] : goalInfo.zh}` +
       (preview.target ? ` · ${preview.target.zh || preview.target}` : ''),
    36, 166, 21, PALETTE.accent, 600);
  if (player.age === 0 && player.rarityInfo) {
    text(`${player.rarity} · ${lang === 'en' ? player.trait.en.name : player.trait.zh.name}`,
      714, 166, 21, PALETTE.accent, 700, 'right');
  }

  roundRect(36, 195, 678, 84, 14, PALETTE.surface, PALETTE.line, 2);
  avatar(ctx, player.seed, 70, 230, 22, true);
  text(countryName(player.country), 106, 239, 26, PALETTE.ink, 700);
  text(`${player.age} ${s('age')}`, 430, 239, 26, PALETTE.accent, 700);
  text(player.alive ? s('alive') : s('dead'), 694, 239, 22,
    player.alive ? PALETTE.good : PALETTE.bad, 600, 'right');
  text(`${stageOf(player.age)} · ${s('family')} P${Math.round(player.family * 100)} · ${player.rarity || ''}`,
    106, 266, 17, PALETTE.muted);

  const keys = ['health', 'edu', 'wealth', 'relations', 'mental', 'status'];
  keys.forEach((k, i) => {
    const v = k === 'edu' ? Math.min(100, player.edu / 15 * 100) : k === 'wealth' ? wealthScore(player) : player[k];
    statBar(stat(k), v, 56, 290 + i * 36, 640, i === 0 ? PALETTE.accent : PALETTE.ink);
  });
  divider(525);

  text(s('eventTitle'), 36, 570, 28, PALETTE.ink, 700);
  if (pending) {
    text(pending.zh.title, 40, 625, 30, PALETTE.accent, 700);
    wrapText(pending.zh.body, 40, 668, 670, 23, PALETTE.muted, 32, 3);
    pending.zh.options.forEach((opt, i) => {
      const y = 770 + i * 94;
      button(buttons, 'option-' + i, `${i + 1}. ${opt.label}`, 36, y, 678, 80,
        { data: i, primary: chosen === i, size: 24 });
      text(`${s('deltaPreview')} ${deltaPreview(opt.delta).slice(0, 38)}`, 50, y + 66, 14, PALETTE.ink);
      text(`${Math.round(opt.p * 100)}%`, 680, y + 66, 21, PALETTE.accent, 700, 'right');
    });
  } else {
    wrapText(s('hint'), 40, 640, 660, 24, PALETTE.muted, 34, 2);
    const last = player.log[player.log.length - 1];
    if (last) wrapText(`${last.age} ${last.text}`, 40, 730, 660, 22, PALETTE.ink, 30, 2);
  }

  // 控制栏位置固定，三个按钮始终在同一行，只用颜色/禁用状态区分
  button(buttons, 'next', s('nextYear'), 36, 965, 210, 78, { primary: !pending, disabled: !!pending || !player.alive });
  button(buttons, 'confirm', s('confirm'), 256, 965, 210, 78, { primary: !!pending, disabled: !pending || chosen < 0 });
  button(buttons, 'speed', `${speed}×`, 476, 965, 120, 78, { size: 24 });
  button(buttons, 'scene', s('sceneTitle'), 606, 965, 108, 78, { size: 21 });
  text(auto ? (lang === 'en' ? 'Auto playing · tap pause above' : '自动推进中 · 点上方按钮暂停')
             : (lang === 'en' ? 'Manual mode · tap Next year' : '手动模式 · 点「推进一年」继续'),
    36, 1070, 20, auto ? PALETTE.accent : PALETTE.muted, 600);
  text(s('fiveLives'), 36, 1155, 21, PALETTE.muted, 600);
  world.lives.slice(1).forEach((life, i) => {
    const x = 36 + (i % 2) * 344;
    const y = 1170 + Math.floor(i / 2) * 72;
    roundRect(x, y, 330, 64, 10, PALETTE.surface, PALETTE.line, 1);
    avatar(ctx, life.seed, x + 28, y + 32, 16);
    text(cardName(i), x + 56, y + 28, 23, PALETTE.ink, 600);
    text(`${life.age} ${s('age')} · ${life.alive ? s('alive') : s('dead')}`, x + 56, y + 52, 17, PALETTE.muted);
  });
}

function renderReport() {
  if (!player || !lastReport) return;
  header(s('appName'), s('reportTitle'), String(seed));
  button(buttons, 'lang', lang === 'en' ? '中' : 'EN', 660, 138, 54, 40, { size: 20 });

  text(String(Math.round(lastReport.score)), 56, 300, 120, PALETTE.accent, 800);
  text(s('wellbeing'), 60, 340, 24, PALETTE.muted);
  text(`${s('lifespan')} ${player.age} · ${s('rank')} ${lastReport.rank}/5`, 714, 285, 24, PALETTE.ink, 600, 'right');
  text(`${s('country')} ${countryName(player.country)}`, 714, 320, 22, PALETTE.muted, 400, 'right');
  text(`${s('ending')} ${endingText()}`, 714, 350, 22, PALETTE.muted, 400, 'right');
  text(`${lang === 'en' ? occupationOf(player).en : occupationOf(player).zh} · ` +
       `${player.conditions.length ? player.conditions.join('/') : (lang === 'en' ? 'no conditions' : '无慢性病')} · ` +
       `${lang === 'en' ? 'debt' : '债'} ${player.debt.toFixed(0)} · ${lang === 'en' ? 'gen' : '传承'} ${familyLegacy?.generations || 0} · ${lang === 'en' ? ERAS.find(e => e.id === player.era)?.en.name : ERAS.find(e => e.id === player.era)?.zh.name}`,
    48, 376, 17, PALETTE.muted);
  divider(392);

  if (lastChallenge && lastChallenge.pass !== null) {
    roundRect(36, 400, 678, 70, 12,
      lastChallenge.pass ? '#e7f0e9' : '#f4e6e3',
      lastChallenge.pass ? PALETTE.good : PALETTE.bad, 2);
    const name = s('challenges')[CHALLENGES[challengeIndex].id];
    text(`${lastChallenge.pass ? s('challengePass') : s('challengeFail')} · ${Array.isArray(name) ? name[0] : name.zh}`,
      375, 445, 25, lastChallenge.pass ? PALETTE.good : PALETTE.bad, 700, 'center');
  }

  text(s('knowledgeTitle'), 36, 525, 26, PALETTE.ink, 700);
  topRules(player, 3).forEach((card, i) => {
    const y = 545 + i * 125;
    roundRect(36, y, 678, 114, 14, PALETTE.surface, PALETTE.line, 2);
    text(`${card.id} · ${lang === 'en' ? card.en.title : card.zh.title}`, 56, y + 36, 23, PALETTE.accent, 700);
    wrapText(lang === 'en' ? card.en.body : card.zh.body, 56, y + 68, 632, 21, PALETTE.muted, 24, 2);
  });

  button(buttons, 'template', `${s('shareTemplate')} ${shareTemplate + 1}/3`, 36, 930, 678, 50, { size: 22 });
  button(buttons, 'share', s('shareBtn'), 36, 1000, 678, 78, { primary: true });
  button(buttons, 'replay', s('replay'), 36, 1085, 330, 64);
  button(buttons, 'newlife', s('newLife'), 384, 1085, 330, 64);
  if (rewardAd) {
    text(!revived ? s('reviveDesc') : s('redrawDesc'), 42, 1172, 20, PALETTE.muted);
    button(buttons, 'ad', !revived ? s('revive') : s('redraw'), 36, 1182, 678, 56, { size: 22 });
  }
}

function renderCodex() {
  header(s('appName'), s('codexTitle'), '');
  button(buttons, 'back', '‹ ' + s('back'), 36, 140, 140, 50, { size: 22 });
  text(`${codex.length} / ${KNOWLEDGE_CARDS.length}`, 714, 172, 24, PALETTE.accent, 700, 'right');
  KNOWLEDGE_CARDS.forEach((card, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 36 + col * 344, y = 205 + row * 272;
    const unlocked = codex.includes(card.id);
    roundRect(x, y, 330, 252, 14, unlocked ? PALETTE.surface : '#eee9de', PALETTE.line, 2);
    text(card.id, x + 18, y + 34, 20, PALETTE.accent, 800);
    text(unlocked ? (lang === 'en' ? card.en.title : card.zh.title) : s('codexLocked'),
      x + 18, y + 72, 24, unlocked ? PALETTE.ink : PALETTE.muted, 700);
    const body = unlocked ? (lang === 'en' ? card.en.body : card.zh.body) : s('codexHint');
    wrapText(body, x + 18, y + 110, 294, 21, PALETTE.muted, 25, 4);
    if (unlocked) text(lang === 'en' ? card.en.data : card.zh.data, x + 18, y + 230, 19, PALETTE.accent, 600);
  });
}

function renderParallel() {
  header(s('appName'), s('parallelTitle'), '');
  button(buttons, 'back', '‹ ' + s('back'), 36, 140, 140, 50, { size: 22 });
  wrapText(s('parallelDesc'), 36, 220, 678, 22, PALETTE.muted, 30, 1);
  text(s('parallelDesc2'), 36, 252, 20, PALETTE.accent, 600);
  world.lives.slice(1).forEach((life, i) => {
    const y = 270 + i * 250;
    roundRect(36, y, 678, 232, 16, PALETTE.surface, PALETTE.line, 2);
    avatar(ctx, life.seed, 82, y + 46, 24);
    text(`${countryName(life.country)} · ${cardName(i)}`, 120, y + 52, 24, PALETTE.ink, 700);
    text(`${life.age} ${s('age')} · ${life.alive ? s('alive') : s('dead')}`, 690, y + 52, 22,
      life.alive ? PALETTE.good : PALETTE.bad, 600, 'right');
    statBar(stat('health'), life.health, 60, y + 82, 630);
    statBar(stat('edu'), Math.min(100, life.edu / 15 * 100), 60, y + 118, 630);
    statBar(stat('wealth'), wealthScore(life), 60, y + 154, 630);
    text(`${s('wellbeing')} ${wellbeing(life).toFixed(0)}`, 60, y + 210, 22, PALETTE.accent, 700);
  });
}

function renderRecords() {
  header(s('appName'), s('recordsTitle'), '');
  button(buttons, 'back', '‹ ' + s('back'), 36, 140, 140, 50, { size: 22 });
  const list = storageGet('lifeodds.records', []);
  if (!list.length) {
    text(s('recordsEmpty'), 375, 600, 26, PALETTE.muted, 400, 'center');
    return;
  }
  list.forEach((r, i) => {
    const y = 220 + i * 105;
    if (y > 1270) return;
    roundRect(36, y, 678, 92, 12, PALETTE.surface, PALETTE.line, 2);
    text(`${i + 1}. ${r.rarity || ''} ${r.challenge || ''}${r.daily ? ' · ' + s('dailyBadge') : ''}`, 56, y + 34, 22, PALETTE.ink, 700);
    text(`${s('wellbeing')} ${r.score} · ${s('lifespan')} ${r.age} · ${s('seed')} ${r.seed}`, 56, y + 68, 19, PALETTE.muted);
  });
}

function renderScene() {
  if (!player) return;
  const scene = sceneForLife(player, pending);
  activeScene = scene;
  header(s('appName'), lang === 'en' ? scene.en : scene.zh, '');
  button(buttons, 'back', '‹ ' + s('back'), 36, 140, 140, 50, { size: 22 });
  ctx.save();
  roundRect(36, 210, 678, 800, 18, PALETTE.paper, PALETTE.line, 2);
  ctx.clip();
  ctx.translate(0, 210);
  drawScene(ctx, 750, 800, scene, Date.now() / 1000);
  const pulse = .5 + .5 * Math.sin(Date.now() / 260);
  hotspotsFor(scene.id).forEach(h => {
    const x = h.x * 750, y = h.y * 800;
    ctx.beginPath(); ctx.arc(x, y, selectedSceneHotspot === h.id ? 15 : 10 + pulse * 3, 0, Math.PI * 2);
    ctx.fillStyle = selectedSceneHotspot === h.id ? PALETTE.accent : 'rgba(226,100,58,.45)';
    ctx.fill(); ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke();
  });
  ctx.restore();
  text(s('sceneHint'), 375, 1040, 21, PALETTE.muted, 400, 'center');
  // 实时数据面板
  roundRect(36, 1060, 678, 120, 12, PALETTE.surface, PALETTE.line, 2);
  if (selectedSceneHotspot) {
    const h = hotspotsFor(scene.id).find(x => x.id === selectedSceneHotspot);
    text(lang === 'en' ? h.en : h.zh, 56, 1092, 21, PALETTE.accent, 700);
    const rows = panelData(scene.id, h.id, player, lang);
    rows.slice(0, 3).forEach(([k, v], i) => {
      text(`${k}  ${v}`, 56, 1120 + i * 24, 22, PALETTE.ink);
    });
  } else {
    text(lang === 'en' ? 'Tap a glowing dot' : '点击场景中发光的圆点查看实时数据', 375, 1132, 22, PALETTE.muted, 400, 'center');
  }
  button(buttons, 'back', s('back'), 266, 1195, 218, 60, { size: 22 });
}

function renderLab() {
  header(s('appName'), s('labTitle'), '');
  button(buttons, 'back', '‹ ' + s('back'), 36, 140, 140, 50, { size: 22 });
  text(s('labTitle'), 375, 235, 44, PALETTE.ink, 800, 'center');
  wrapText(s('labDesc'), 80, 285, 590, 22, PALETTE.muted, 30, 2);

  toggle(buttons, 'lab-healthcare', s('healthcare'), s('healthcareDesc'), 36, 350, 678, policy.healthcare);
  toggle(buttons, 'lab-education', s('education'), s('educationDesc'), 36, 460, 678, policy.education);
  toggle(buttons, 'lab-insurance', s('insurance'), s('insuranceDesc'), 36, 570, 678, policy.insurance);
  button(buttons, 'lab-run', s('runLab'), 36, 700, 678, 84, { primary: true });

  if (!labResult) {
    wrapText(s('noLab'), 375, 840, 600, 24, PALETTE.muted, 30, 1);
  } else {
    const rows = [
      [s('colLife'), labResult.base.life, labResult.changed.life],
      [s('colEdu'), labResult.base.edu, labResult.changed.edu],
      [s('colWellbeing'), labResult.base.wellbeing, labResult.changed.wellbeing]
    ];
    text('', 36, 830, 20);
    text(s('baseline'), 275, 865, 23, PALETTE.muted, 600, 'center');
    text(s('changed'), 540, 865, 20, PALETTE.accent, 700, 'center');
    divider(880);
    rows.forEach((r, i) => {
      const y = 930 + i * 88;
      text(r[0], 50, y, 24, PALETTE.ink, 600);
      text(String(r[1]), 275, y, 28, PALETTE.muted, 600, 'center');
      text(String(r[2]), 540, y, 30, PALETTE.accent, 800, 'center');
      const d = r[2] - r[1];
      text(`${d > 0 ? '+' : ''}${d.toFixed(1)}`, 690, y, 22, d > 0 ? PALETTE.good : PALETTE.bad, 700, 'right');
      divider(y + 24);
    });
  }
  wrapText(s('sourceNote'), 56, 1270, 638, 21, PALETTE.muted, 24, 1);
}

/* ---------------- 交互 ---------------- */

function runLab() {
  const active = Object.values(policy).some(Boolean);
  if (!active) { showToast(s('noLab')); return; }
  labResult = runPolicyExperiment(20261208, 1000, policy);
}

function drawShareThumbnail(cx, w, h) {
  cx.fillStyle = PALETTE.paper; cx.fillRect(0, 0, w, h);
  cx.fillStyle = PALETTE.accent; cx.fillRect(0, 0, w, 10);
  cx.fillStyle = PALETTE.ink; cx.font = '700 20px sans-serif';
  cx.fillText('LIFE ODDS / 人生概率', 28, 52);
  cx.font = '700 36px sans-serif';
  cx.fillText(countryName(player.country), 28, 118);
  cx.fillStyle = PALETTE.muted; cx.font = '400 19px sans-serif';
  cx.fillText(`${s('lifespan')} ${player.age} ${s('age')} · ${s('wellbeing')} ${Math.round(lastReport.score)}`, 28, 156);
  cx.fillText(`SEED ${seed}`, 28, 186);

  const stats = [
    [stat('health'), player.health], [stat('wealth'), wealthScore(player)],
    [stat('relations'), player.relations]
  ];
  stats.forEach(([label, value], i) => {
    const y = 225 + i * 42;
    cx.fillStyle = PALETTE.muted; cx.font = '400 16px sans-serif'; cx.fillText(label, 28, y);
    cx.fillStyle = PALETTE.line; cx.fillRect(130, y - 15, 260, 14);
    cx.fillStyle = PALETTE.ink; cx.fillRect(130, y - 15, 260 * Math.max(0, Math.min(100, value)) / 100, 14);
  });

  if (lastChallenge && lastChallenge.pass !== null) {
    const name = s('challenges')[CHALLENGES[challengeIndex].id];
    cx.fillStyle = lastChallenge.pass ? PALETTE.good : PALETTE.bad;
    cx.font = '700 17px sans-serif';
    cx.fillText(`${lastChallenge.pass ? s('challengePass') : s('challengeFail')} · ${Array.isArray(name) ? name[0] : name.zh}`, 28, 370);
  }
  cx.fillStyle = PALETTE.muted; cx.font = '400 14px sans-serif';
  cx.fillText(s('sourceNote').slice(0, 34), 28, 392);
}

function drawShareVersus(cx, w, h) {
  cx.fillStyle = PALETTE.paper; cx.fillRect(0, 0, w, h);
  cx.fillStyle = PALETTE.accent; cx.fillRect(0, 0, w, 10);
  cx.fillStyle = PALETTE.ink; cx.font = '700 22px sans-serif';
  cx.fillText(lang === 'en' ? 'FIVE LIVES, ONE MOMENT' : '五条并行命运', 28, 54);
  cx.fillStyle = PALETTE.muted; cx.font = '400 16px sans-serif';
  cx.fillText(`SEED ${seed}`, 28, 84);

  world.lives.slice(0, 5).forEach((life, i) => {
    const y = 125 + i * 50;
    const isPlayer = i === 0;
    cx.fillStyle = isPlayer ? PALETTE.ink : PALETTE.muted;
    cx.font = `${isPlayer ? 700 : 400} 17px sans-serif`;
    cx.fillText(`${isPlayer ? (lang === 'en' ? 'YOU' : '你') : cardName(i - 1)}`, 28, y);
    cx.fillStyle = '#d9cdb8'; cx.fillRect(150, y - 14, 230, 16);
    cx.fillStyle = isPlayer ? PALETTE.accent : '#9aa8ae';
    cx.fillRect(150, y - 14, 230 * Math.min(100, life.age) / 100, 16);
    cx.fillStyle = PALETTE.ink; cx.font = '700 17px sans-serif';
    cx.fillText(String(life.age), 396, y);
  });

  cx.fillStyle = PALETTE.muted; cx.font = '400 15px sans-serif';
  cx.fillText(s('tagline').slice(0, 30), 28, 392);
}

function drawShareChallenge(cx, w, h) {
  cx.fillStyle = PALETTE.ink; cx.fillRect(0, 0, w, h);
  cx.fillStyle = PALETTE.accent; cx.fillRect(0, 0, w, 10);
  cx.fillStyle = PALETTE.paper; cx.font = '700 20px sans-serif';
  cx.fillText('LIFE ODDS / 人生概率', 28, 54);
  const ch = CHALLENGES[challengeIndex];
  const name = s('challenges')[ch.id];
  const label = Array.isArray(name) ? name[0] : name.zh;
  const pass = lastChallenge && lastChallenge.pass;
  cx.fillStyle = pass ? '#8fd3ae' : '#f0a99e';
  cx.font = '800 44px sans-serif';
  cx.fillText(pass ? s('challengePass') : s('challengeFail'), 28, 140);
  cx.fillStyle = PALETTE.paper; cx.font = '700 30px sans-serif';
  cx.fillText(label, 28, 200);
  cx.fillStyle = '#b9c4ca'; cx.font = '400 19px sans-serif';
  cx.fillText(`${s('lifespan')} ${player.age} ${s('age')}  ·  ${s('wellbeing')} ${Math.round(lastReport.score)}`, 28, 250);
  if (lastChallenge && lastChallenge.target) {
    cx.fillText(`${lang === 'en' ? 'Goal' : '目标'}：${lastChallenge.target.zh || lastChallenge.target}`, 28, 290);
  }
  cx.fillStyle = PALETTE.accent; cx.font = '700 18px sans-serif';
  cx.fillText(`SEED ${seed}`, 28, 350);
  cx.fillStyle = '#b9c4ca'; cx.font = '400 14px sans-serif';
  cx.fillText(s('tagline').slice(0, 30), 28, 388);
}

const SHARE_TEMPLATES = [drawShareThumbnail, drawShareVersus, drawShareChallenge];

function handleButton(id, data) {
  dirty = true;
  if (id === 'lang') { lang = lang === 'en' ? 'zh-CN' : 'en'; T = STRINGS[lang]; storageSet('lifeodds.lang', lang); return; }
  if (id === 'reseed') { seed = Math.floor(Math.random() * 900000) + 100000; return; }
  if (id === 'seed-input') {
    promptSeed(seed).then(v => { if (v) seed = v; });
    return;
  }
  if (id === 'template') {
    shareTemplate = (shareTemplate + 1) % SHARE_TEMPLATES.length;
    storageSet('lifeodds.shareTemplate', shareTemplate);
    return;
  }
  if (id === 'ch-prev') { challengeIndex = (challengeIndex + CHALLENGES.length - 1) % CHALLENGES.length; return; }
  if (id === 'ch-next') { challengeIndex = (challengeIndex + 1) % CHALLENGES.length; return; }
  if (id === 'start') { startRun(); return; }
  if (id === 'tut-next') {
    if (tutorialPage < 2) tutorialPage++;
    else { storageSet('lifeodds.tutorial', true); screen = 'start'; }
    return;
  }
  if (id === 'tut-skip') { storageSet('lifeodds.tutorial', true); screen = 'start'; return; }
  if (id === 'pol-healthcare') { policy.healthcare = !policy.healthcare; return; }
  if (id === 'pol-education') { policy.education = !policy.education; return; }
  if (id === 'pol-insurance') { policy.insurance = !policy.insurance; return; }
  if (id === 'lab-healthcare') { policy.healthcare = !policy.healthcare; labResult = null; return; }
  if (id === 'lab-education') { policy.education = !policy.education; labResult = null; return; }
  if (id === 'lab-insurance') { policy.insurance = !policy.insurance; labResult = null; return; }
  if (id === 'lab-run') { runLab(); return; }
  if (id === 'back') {
    if (screen === 'scene') { stopAmbient(); screen = 'play'; }
    else if (screen === 'records') screen = 'start';
    else screen = player ? 'report' : 'start';
    return;
  }
  if (id === 'scene') {
    if (!player) return;
    screen = 'scene';
    selectedSceneHotspot = null;
    playAmbient(ambientFor(sceneForLife(player, pending)));
    return;
  }
  if (id === 'codex' || id === 'open-codex') { screen = 'codex'; return; }
  if (id === 'motion') { reduceMotion = !reduceMotion; storageSet('lifeodds.reduceMotion', reduceMotion); return; }
  if (id === 'daily') { startRun(dailySeed()); return; }
  if (id === 'era') { eraIndex = (eraIndex + 1) % ERAS.length; return; }
  if (id === 'records') { screen = 'records'; return; }
  if (id && id.indexOf('option-') === 0) { chosen = data; return; }
  if (id === 'next') { nextYear(); return; }
  if (id === 'confirm') { confirmChoice(); return; }
  if (id === 'auto') { auto = !auto; return; }
  if (id === 'speed') { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; return; }
  if (id === 'share') {
    const ch = CHALLENGES[challengeIndex];
    const name = s('challenges')[ch.id];
    shareApp({
      title: `${s('appName')}｜${s('lifespan')} ${player.age} ${s('age')} · ${s('wellbeing')} ${Math.round(lastReport.score)} · ${Array.isArray(name) ? name[0] : name.zh}`,
      imageUrl: createShareImage(SHARE_TEMPLATES[shareTemplate]),
      query: `seed=${seed}`
    });
    return;
  }
  if (id === 'replay') { resetRun(seed); screen = 'play'; return; }
  if (id === 'newlife') { screen = 'start'; return; }
  if (id === 'ad' || id === 'parallel') {
    if (!rewardAd) { showToast(s('adFail')); return; }
    rewardAd.show().catch(() => rewardAd.load().then(() => rewardAd.show())).catch(() => showToast(s('adFail')));
    rewardAd.onClose(res => {
      if (!res || !res.isEnded) return;
      if (id === 'parallel') {
        parallelUnlocked = true;
        screen = 'parallel';
      } else if (!revived && player) {
        // 复活：回到死亡前一年，恢复部分健康，每局仅一次
        revived = true;
        player.alive = true;
        player.cause = null;
        player.age = Math.max(0, player.age - 1);
        player.health = Math.min(100, player.health + 25);
        lastReport = null; lastChallenge = null; pending = null; chosen = -1;
        screen = 'play';
      } else {
        screen = 'start';
        seed = Math.floor(Math.random() * 900000) + 100000;
      }
      dirty = true;
    });
    return;
  }
  if (id === 'open-lab') { screen = 'lab'; return; }
}

function frame(now) {
  if (!lastFrame) lastFrame = now;
  if (now - lastFrame < 33) { schedule(frame); return; }
  lastFrame = now;

  if (auto && screen === 'play' && player && player.alive) {
    if (!lastTick) lastTick = now;
    // 1× 放慢到 1.2 秒/年，留出看清与暂停的时间
    if (now - lastTick > 1200 / speed) {
      lastTick = now;
      if (pending) { chosen = autoChoose(player, pending, rng); confirmChoice(); }
      else advance();
      dirty = true;
    }
  } else if (!auto) lastTick = 0;

  // 只在状态变化时重绘，避免自动推进时画面反复刷新造成闪烁
  if (dirty) {
    dirty = false;
    buttons = [];
    const nowShake = now || Date.now();
    const o = shakeStep(Math.min(.05, (nowShake - (globalThis.__lastShake || nowShake)) / 1000));
    globalThis.__lastShake = nowShake;
    clear();
    ctx.save();
    ctx.translate(o.x, o.y - safeShift);
    if (screen === 'tutorial') renderTutorial();
    else if (screen === 'start') renderStart();
    else if (screen === 'play') renderPlay();
    else if (screen === 'report') {
      renderReport();
      button(buttons, 'open-lab', s('labTitle'), 36, 1250, 220, 60, { size: 20 });
      button(buttons, 'open-codex', s('codexTitle'), 266, 1250, 220, 60, { size: 20 });
      if (rewardAd) button(buttons, 'parallel', s('parallelTitle'), 496, 1250, 218, 60, { size: 20 });
    }
    else if (screen === 'lab') renderLab();
    else if (screen === 'codex') renderCodex();
    else if (screen === 'parallel') renderParallel();
    else if (screen === 'scene') renderScene();
    else if (screen === 'records') renderRecords();
    ctx.restore();
  }
  if (screen === 'scene') dirty = true;
  schedule(frame);
}

function schedule(fn) {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(fn);
  else setTimeout(() => fn(Date.now()), 33);
}

// 调试钩子：仅用于自动化冒烟测试，不影响玩家。
globalThis.__LifeOddsDebug = () => ({
  screen, auto, speed,
  age: player ? player.age : null,
  alive: player ? player.alive : null,
  pending: !!pending,
  buttons: buttons.map(b => b.id)
});

function init() {
  setupCanvas();
  if (!storageGet('lifeodds.tutorial', false)) screen = 'tutorial';
  enableShareMenu(() => ({
    title: player
      ? `${s('appName')}｜${s('lifespan')} ${player.age} ${s('age')} · ${s('wellbeing')} ${wellbeing(player).toFixed(0)}`
      : `${s('appName')}｜${s('tagline')}`,
    imageUrl: player && lastReport ? createShareImage(SHARE_TEMPLATES[shareTemplate]) : '',
    query: `seed=${seed}`
  }));
  onTouch({
    start(p) {
      if (screen === 'scene' && activeScene) {
        const sx = p.x, sy = p.y - 210;
        const hit = hotspotsFor(activeScene.id).find(h =>
          Math.hypot(h.x * 750 - sx, h.y * 800 - sy) < 42);
        if (hit) {
          selectedSceneHotspot = hit.id;
          haptic(); playSfx('choice');
          dirty = true;
          return;
        }
      }
      for (let i = buttons.length - 1; i >= 0; i--) {
        const b = buttons[i];
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
          haptic();
          playSfx('click');
          handleButton(b.id, b.data);
          break;
        }
      }
    }
  });
  schedule(frame);
}

init();
