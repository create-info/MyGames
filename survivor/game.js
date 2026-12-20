/* 魔潮幸存者 —— 幸存者 Like
 * 纯 Canvas 无依赖。核心循环：走位 → 自动开火 → 升级三选一 → 武器进化 → 无尽魔潮。
 */
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const GAME_TIME = 300;
const META_KEY = 'mozhao.meta.v1';
const rand = (a, b) => a + Math.random() * (b - a);
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

// ---------- 音效 ----------
let AC = null;
function ac() {
  if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(freq, dur, type = 'sine', vol = 0.1, when = 0) {
  try {
    const c = ac(), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, c.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + when + dur);
    o.connect(g); g.connect(c.destination);
    o.start(c.currentTime + when); o.stop(c.currentTime + when + dur);
  } catch (e) {}
}
const sfx = {
  kill:    () => tone(300 + Math.random() * 100, .05, 'square', .03),
  hurt:    () => { tone(140, .15, 'sawtooth', .1); },
  levelup: () => { tone(523, .1, 'triangle', .12); tone(784, .14, 'triangle', .12, .09); },
  pick:    () => tone(660, .08, 'triangle', .1),
  chest:   () => { tone(523, .09, 'triangle', .12); tone(659, .09, 'triangle', .12, .08); tone(880, .15, 'triangle', .12, .16); },
  evolve:  () => { tone(392, .12, 'triangle', .13); tone(523, .12, 'triangle', .13, .1); tone(659, .12, 'triangle', .13, .2); tone(1047, .2, 'triangle', .13, .3); },
  coin:    () => tone(1200, .06, 'square', .05),
  win:     () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'triangle', .13, i * .12)),
  lose:    () => [400, 320, 240, 160].forEach((f, i) => tone(f, .2, 'sawtooth', .08, i * .14)),
};

// ---------- 广告服务（变现接口） ----------
// 微信小游戏版替换为 wx.createRewardedVideoAd：
//   const ad = wx.createRewardedVideoAd({ adUnitId: 'xxx' });
//   AdService.showRewarded = () => new Promise(res => {
//     ad.onClose(r => res(r && r.isEnded)); ad.onError(() => res(false));
//     ad.show().catch(() => ad.load().then(() => ad.show()));
//   });
const AdService = {
  // 返回 Promise<boolean>：用户完整看完为 true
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

// ---------- 分享服务 ----------
// 微信小游戏版替换为：
//   wx.showShareMenu({ withShareTicket: true });
//   wx.onShareAppMessage(() => ({ title: 分享文案, imageUrl: 截图 }));
//   主动分享直接调 wx.shareAppMessage({ title, imageUrl });
const ShareService = {
  async share(text) {
    if (navigator.share) {
      try { await navigator.share({ title: '魔潮幸存者', text }); return true; } catch (e) { return false; }
    }
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { return false; }
  },
};

// ---------- 敌人图鉴 ----------
const ENEMY_TYPES = [
  { emoji: '👻', hp: 10,  spd: 55, dmg: 8,  exp: 1, size: 26, at: 0   },
  { emoji: '🦇', hp: 6,   spd: 95, dmg: 6,  exp: 1, size: 24, at: 40  },
  { emoji: '🧟', hp: 32,  spd: 40, dmg: 12, exp: 2, size: 30, at: 80  },
  { emoji: '💀', hp: 20,  spd: 72, dmg: 10, exp: 2, size: 26, at: 140 },
  { emoji: '👾', hp: 55,  spd: 62, dmg: 14, exp: 3, size: 30, at: 200 },
];
const BOSS = { emoji: '👹', hp: 1600, spd: 48, dmg: 25, exp: 50, size: 64 };

// ---------- 武器与进化 ----------
const WEAPONS = {
  bolt: {
    name: '魔法飞弹', icon: '🔮',
    desc: lv => `向最近敌人发射 ${1 + Math.floor(lv / 2)} 枚飞弹，伤害 ${12 + lv * 4}`,
    cd: lv => Math.max(0.35, 0.9 - lv * 0.09),
    evo: { name: '湮灭法弹', icon: '💥', need: 'power',
      desc: () => '进化！5 枚穿透爆裂弹，命中时范围爆炸' },
  },
  orbit: {
    name: '环绕飞剑', icon: '⚔️',
    desc: lv => `${2 + lv} 把飞剑环绕自身，接触伤害 ${10 + lv * 5}`,
    cd: () => 0,
    evo: { name: '风暴剑轮', icon: '🌀', need: 'speed',
      desc: () => '进化！剑数翻倍、范围扩大、转速暴增' },
  },
  storm: {
    name: '落雷术', icon: '⚡',
    desc: lv => `每 ${(Math.max(1.2, 3 - lv * 0.3)).toFixed(1)} 秒雷击 ${1 + Math.ceil(lv / 2)} 个敌人，伤害 ${25 + lv * 8}`,
    cd: lv => Math.max(1.2, 3 - lv * 0.3),
    evo: { name: '雷霆炼狱', icon: '🌩️', need: 'magnet',
      desc: () => '进化！雷狱覆盖周身，所有敌人无处遁形' },
  },
  boomerang: {
    name: '回旋镖', icon: '🪃',
    desc: lv => `掷出 ${1 + Math.floor(lv / 2)} 支回旋镖，穿透往返，伤害 ${14 + lv * 5}`,
    cd: lv => Math.max(0.8, 2.2 - lv * 0.25),
    evo: { name: '风暴回旋', icon: '☄️', need: 'speed',
      desc: () => '进化！回旋镖更大更快，永不返回' },
  },
  poison: {
    name: '毒雾瓶', icon: '🧪',
    desc: lv => `每 ${(Math.max(1.5, 3.5 - lv * 0.35)).toFixed(1)} 秒掷出毒瓶，毒潭持续伤害 ${8 + lv * 4}/跳`,
    cd: lv => Math.max(1.5, 3.5 - lv * 0.35),
    evo: { name: '瘟疫之地', icon: '☠️', need: 'hp',
      desc: () => '进化！毒潭更大更持久，一次掷出三瓶' },
  },
};

const PASSIVES = {
  hp:     { name: '生命上限', icon: '❤️', max: 5, desc: lv => `最大生命 +20，并恢复 20（当前 +${lv * 20}）` },
  speed:  { name: '疾风之靴', icon: '👟', max: 5, desc: lv => `移速 +12%（当前 +${lv * 12}%）` },
  magnet: { name: '磁石',     icon: '🧲', max: 5, desc: lv => `拾取范围 +30%（当前 +${lv * 30}%）` },
  power:  { name: '力量符文', icon: '💪', max: 5, desc: lv => `全部伤害 +15%（当前 +${lv * 15}%）` },
  crit:   { name: '鹰眼',     icon: '🎯', max: 5, desc: lv => `暴击率 +8%，暴击双倍伤害（当前 ${lv * 8}%）` },
  haste:  { name: '时之沙',   icon: '⏱️', max: 5, desc: lv => `全部武器冷却 -7%（当前 -${lv * 7}%）` },
};

// ---------- 局外成长 ----------
const SHOP = {
  atk: { name: '攻击强化', icon: '⚔️', max: 5, cost: lv => 60 * (lv + 1), desc: '永久伤害 +5%/级' },
  hp:  { name: '体魄强化', icon: '❤️', max: 5, cost: lv => 60 * (lv + 1), desc: '永久生命 +10/级' },
  spd: { name: '迅捷强化', icon: '👟', max: 5, cost: lv => 50 * (lv + 1), desc: '永久移速 +3%/级' },
  mag: { name: '引力强化', icon: '🧲', max: 5, cost: lv => 50 * (lv + 1), desc: '永久拾取 +10%/级' },
};

let meta = loadMeta();
function loadMeta() {
  try {
    const m = JSON.parse(localStorage.getItem(META_KEY));
    if (m && m.shop) return m;
  } catch (e) {}
  return { coins: 0, best: { time: 0, kills: 0 }, shop: { atk: 0, hp: 0, spd: 0, mag: 0 } };
}
function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {} }

// ---------- 游戏状态 ----------
let G = null;
let lastTime = 0;

function newGame() {
  const p = {
    x: 0, y: 0, r: 16, emoji: '🧙',
    maxHp: 100 + meta.shop.hp * 10, hp: 100 + meta.shop.hp * 10,
    speed: 165 * (1 + meta.shop.spd * 0.03),
    pickupR: 75 * (1 + meta.shop.mag * 0.1),
    power: 1 + meta.shop.atk * 0.05,
    weapons: { bolt: 1 }, evolved: {},
    passives: { hp: 0, speed: 0, magnet: 0, power: 0, crit: 0, haste: 0 },
    critCh: 0, cdMul: 1,
    exp: 0, level: 1, expNeed: 8, pendingUps: 0, hurtT: 0, invT: 0,
  };
  G = {
    phase: 'playing', t: 0, kills: 0, coins: 0, endless: false,
    player: p,
    enemies: [], gems: [], shots: [], numbers: [], fx: [], chests: [],
    spawnT: 0, boltT: 0.4, stormT: 2, boomT: 1, poisonT: 2,
    boomerangs: [], poisonPools: [],
    eliteT: 45, revivesUsed: 0, autoPick: false,
    bossSpawned: false, nextBossT: 0,
    camX: 0, camY: 0, shake: 0,
  };
}

// ---------- 输入 ----------
const keys = {};
window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

let touch = null;
canvas.addEventListener('touchstart', e => {
  const t = e.touches[0];
  touch = { sx: t.clientX, sy: t.clientY, dx: 0, dy: 0 };
  e.preventDefault();
}, { passive: false });
canvas.addEventListener('touchmove', e => {
  if (!touch) return;
  const t = e.touches[0];
  const dx = t.clientX - touch.sx, dy = t.clientY - touch.sy;
  const len = Math.hypot(dx, dy) || 1;
  const cl = Math.min(len, 60);
  touch.dx = dx / len * (cl / 60); touch.dy = dy / len * (cl / 60);
  e.preventDefault();
}, { passive: false });
canvas.addEventListener('touchend', () => { touch = null; });

function inputVec() {
  let x = (keys['a'] || keys['arrowleft'] ? -1 : 0) + (keys['d'] || keys['arrowright'] ? 1 : 0);
  let y = (keys['w'] || keys['arrowup'] ? -1 : 0) + (keys['s'] || keys['arrowdown'] ? 1 : 0);
  if (touch) { x = touch.dx; y = touch.dy; }
  const len = Math.hypot(x, y);
  return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}

// ---------- 生成 ----------
function hpScale() { return 1 + G.t / 180 + (G.endless ? (G.t - GAME_TIME) / 90 : 0); }

function spawnOne(type, scaleHp = 1) {
  const ang = Math.random() * Math.PI * 2;
  const d = Math.hypot(W, H) / 2 + rand(40, 120);
  const hp = type.hp * hpScale() * scaleHp;
  G.enemies.push({
    ...type, x: G.player.x + Math.cos(ang) * d, y: G.player.y + Math.sin(ang) * d,
    hp, maxHp: hp, hitT: 0, touchT: 0,
  });
}

function spawnEnemy(dt) {
  G.spawnT -= dt;
  if (G.spawnT <= 0) {
    G.spawnT = Math.max(0.2, 1.1 - G.t / 300);
    const batch = 1 + Math.floor(G.t / 60) + (G.endless ? Math.floor((G.t - GAME_TIME) / 45) : 0);
    for (let i = 0; i < batch; i++) {
      if (G.enemies.length > 130) break;
      const pool = ENEMY_TYPES.filter(e => G.t >= e.at || G.endless);
      spawnOne(pool[Math.floor(Math.random() * pool.length)]);
    }
  }
  // 精英怪：血厚个大，掉宝箱
  G.eliteT -= dt;
  if (G.eliteT <= 0 && G.t > 50) {
    G.eliteT = 45;
    const pool = ENEMY_TYPES.filter(e => G.t >= e.at || G.endless);
    const base = pool[pool.length - 1];
    spawnOne({ ...base, hp: base.hp * 8, size: base.size * 1.7, exp: 10,
      dmg: Math.round(base.dmg * 1.5), elite: true }, 1);
    addNumber(G.player.x, G.player.y - 50, '精英出现！', '#fbbf24', 18);
  }
  // Boss：首次定时，无尽模式每 90 秒一只
  const bossDue = !G.bossSpawned ? G.t >= 265 : (G.endless && G.t >= G.nextBossT);
  if (bossDue) {
    G.bossSpawned = true;
    G.nextBossT = G.t + 90;
    spawnOne({ ...BOSS, hp: BOSS.hp * hpScale(), boss: true });
    addNumber(G.player.x, G.player.y - 60, '⚠️ 魔王现身', '#ff5555', 26);
    G.shake = 8;
  }
}

// ---------- 战斗 ----------
function dmgMul() { return G.player.power; }

function explode(x, y, r, dmg) {
  G.fx.push({ type: 'boom', x, y, r, t: 0.25, max: 0.25 });
  for (const e of G.enemies) {
    if (e.dead) continue;
    if ((e.x - x) ** 2 + (e.y - y) ** 2 < r * r) hitEnemy(e, dmg, true);
  }
}

function updateWeapons(dt) {
  const p = G.player;
  // 魔法飞弹 / 湮灭法弹
  if (p.weapons.bolt) {
    const lv = p.weapons.bolt, evo = p.evolved.bolt;
    G.boltT -= dt;
    if (G.boltT <= 0 && G.enemies.length) {
      G.boltT = (evo ? 0.8 : WEAPONS.bolt.cd(lv)) * p.cdMul;
      const n = evo ? 5 : 1 + Math.floor(lv / 2);
      const dmg = (evo ? (12 + 5 * 4) * 1.6 : 12 + lv * 4) * dmgMul();
      const sorted = [...G.enemies].sort((a, b) => dist2(a, p) - dist2(b, p));
      for (let i = 0; i < n && i < sorted.length; i++) {
        const e = sorted[i];
        const ang = Math.atan2(e.y - p.y, e.x - p.x) + rand(-0.08, 0.08);
        const spd = evo ? 480 : 420;
        G.shots.push({ x: p.x, y: p.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          dmg, r: evo ? 8 : 6, life: 1.4, pierce: evo ? 2 : 0, boom: evo });
      }
      tone(700 + Math.random() * 100, .04, 'square', .02);
    }
  }
  // 落雷 / 雷霆炼狱
  if (p.weapons.storm) {
    const lv = p.weapons.storm, evo = p.evolved.storm;
    G.stormT -= dt;
    if (G.stormT <= 0) {
      G.stormT = (evo ? 2 : WEAPONS.storm.cd(lv)) * p.cdMul;
      const range = evo ? 480 : 360;
      const inRange = G.enemies.filter(e => dist2(e, p) < range ** 2);
      const n = Math.min(evo ? 10 : 1 + Math.ceil(lv / 2), inRange.length);
      const dmg = (evo ? (25 + 5 * 8) * 1.6 : 25 + lv * 8) * dmgMul();
      for (let i = 0; i < n; i++) {
        const e = inRange[Math.floor(Math.random() * inRange.length)];
        hitEnemy(e, dmg, true);
        G.fx.push({ type: 'bolt', x: e.x, y: e.y, t: 0.18 });
      }
      if (n) tone(180, .12, 'sawtooth', .05);
    }
  }
  // 回旋镖 / 风暴回旋
  if (p.weapons.boomerang) {
    const lv = p.weapons.boomerang, evo = p.evolved.boomerang;
    G.boomT -= dt;
    if (G.boomT <= 0) {
      G.boomT = WEAPONS.boomerang.cd(lv) * p.cdMul;
      const n = evo ? 4 : 1 + Math.floor(lv / 2);
      const dmg = (evo ? (14 + lv * 5) * 1.5 : 14 + lv * 5) * dmgMul();
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2;
        G.boomerangs.push({ x: p.x, y: p.y, ang, t: 0, dmg,
          size: evo ? 30 : 20, noReturn: evo, spin: Math.random() * 7 });
      }
      tone(500, .06, 'triangle', .04);
    }
  }
  // 毒雾瓶 / 瘟疫之地
  if (p.weapons.poison) {
    const lv = p.weapons.poison, evo = p.evolved.poison;
    G.poisonT -= dt;
    if (G.poisonT <= 0 && G.enemies.length) {
      G.poisonT = WEAPONS.poison.cd(lv) * p.cdMul;
      const sorted = [...G.enemies].sort((a, b) => dist2(a, p) - dist2(b, p));
      const n = evo ? 3 : 1;
      const dps = (evo ? (8 + lv * 4) * 1.6 : 8 + lv * 4) * dmgMul();
      for (let i = 0; i < n && i < sorted.length; i++) {
        G.poisonPools.push({ x: sorted[i].x + rand(-20, 20), y: sorted[i].y + rand(-20, 20),
          r: evo ? 110 : 70, t: evo ? 5 : 3.2, dps, tick: 0 });
      }
    }
  }

  // 环绕飞剑 / 风暴剑轮
  if (p.weapons.orbit) {
    const lv = p.weapons.orbit, evo = p.evolved.orbit;
    const n = evo ? (2 + lv) * 2 : 2 + lv;
    const R = evo ? 70 + lv * 4 + 30 : 70 + lv * 4;
    const rot = evo ? 4.2 : 2.6;
    const dmg = (evo ? (10 + lv * 5) * 1.5 : 10 + lv * 5) * dmgMul();
    const base = G.t * rot;
    for (let i = 0; i < n; i++) {
      const ox = p.x + Math.cos(base + i * Math.PI * 2 / n) * R;
      const oy = p.y + Math.sin(base + i * Math.PI * 2 / n) * R;
      for (const e of G.enemies) {
        if (e.hitT > 0 || e.dead) continue;
        if ((e.x - ox) ** 2 + (e.y - oy) ** 2 < (e.size / 2 + 10) ** 2 + 12 ** 2) {
          hitEnemy(e, dmg, false);
          e.hitT = evo ? 0.25 : 0.35;
        }
      }
    }
  }
}

function hitEnemy(e, dmg, aoe) {
  if (e.dead) return;
  let crit = false;
  if (G.player.critCh > 0 && Math.random() < G.player.critCh) { dmg *= 2; crit = true; }
  e.hp -= dmg;
  e.flash = 0.08;
  addNumber(e.x, e.y - e.size / 2, Math.round(dmg),
    crit ? '#fbbf24' : aoe ? '#7dd3fc' : '#fff', crit ? 17 : aoe ? 15 : 12);
  if (e.hp <= 0) {
    e.dead = true;
    G.kills++;
    sfx.kill();
    for (let i = 0; i < 5; i++)
      G.fx.push({ type: 'puff', x: e.x + rand(-8, 8), y: e.y + rand(-8, 8), t: 0.4, max: 0.4 });
    G.gems.push({ x: e.x + rand(-6, 6), y: e.y + rand(-6, 6), exp: e.exp, kind: 'exp', vx: rand(-30, 30), vy: rand(-30, 30) });
    if (e.elite) {
      G.chests.push({ x: e.x, y: e.y });
      addNumber(e.x, e.y - 30, '掉落宝箱！', '#fbbf24', 16);
    }
    if (e.boss) {
      for (let i = 0; i < 8; i++)
        G.gems.push({ x: e.x + rand(-40, 40), y: e.y + rand(-40, 40), exp: 0, kind: 'coin', val: 5, vx: 0, vy: 0 });
      G.shake = 10;
      if (!G.endless) return winGame();
    }
    if (Math.random() < 0.04)
      G.gems.push({ x: e.x, y: e.y, exp: 0, kind: 'coin', val: 1, vx: rand(-30, 30), vy: rand(-30, 30) });
  }
}

function addNumber(x, y, txt, color, size) {
  G.numbers.push({ x, y, txt: String(txt), color, size, t: 0.7 });
}

// ---------- 升级 / 进化 / 宝箱 ----------
function gainExp(n) {
  const p = G.player;
  p.exp += n;
  while (p.exp >= p.expNeed) {
    p.exp -= p.expNeed;
    p.level++;
    // 后期经验需求陡增：等级越高升级越慢，避免无尽模式频繁打断
    p.expNeed = Math.floor(4 + p.level * 3.2 + p.level * p.level * 0.35);
    p.pendingUps++;
  }
  if (p.pendingUps > 0 && G.phase === 'playing') {
    if (G.autoPick) autoPickUpgrade();
    else openLevelUp();
  }
}

// 自动模式：不弹窗，随机选一张直接生效
function autoPickUpgrade() {
  const pool = upgradePool();
  const u = pool.length ? pool[Math.floor(Math.random() * pool.length)] : { kind: 'heal' };
  applyUpgrade(u, true);
}

function upgradePool() {
  const p = G.player, pool = [];
  for (const [k, w] of Object.entries(WEAPONS)) {
    const lv = p.weapons[k] || 0;
    // 进化卡：武器满级 + 对应被动至少 1 级
    if (lv >= 5 && !p.evolved[k] && p.passives[w.evo.need] >= 1)
      pool.push({ kind: 'evolve', key: k, lv, prio: true });
    else if (lv > 0 && lv < 5) pool.push({ kind: 'weapon', key: k, lv, isNew: false });
    else if (lv === 0) pool.push({ kind: 'weapon', key: k, lv: 0, isNew: true });
  }
  for (const [k, ps] of Object.entries(PASSIVES)) {
    const lv = p.passives[k];
    if (lv < ps.max) pool.push({ kind: 'passive', key: k, lv, isNew: lv === 0 });
  }
  return pool;
}

function openLevelUp(title) {
  G.phase = 'levelup';
  sfx.levelup();
  const pool = upgradePool();
  const picks = [];
  // 进化卡优先出现
  const evo = pool.filter(u => u.prio);
  while (picks.length < 3 && evo.length) picks.push(evo.splice(Math.floor(Math.random() * evo.length), 1)[0]);
  const rest = pool.filter(u => !u.prio);
  while (picks.length < 3 && rest.length) picks.push(rest.splice(Math.floor(Math.random() * rest.length), 1)[0]);
  // 全满级后兜底：治愈与金币各一张，不再刷屏重复
  if (picks.length < 3) picks.push({ kind: 'heal' });
  if (picks.length < 3) picks.push({ kind: 'coins', val: 25 });
  openCards(title || '升级！选一个', picks);
}

function openChest() {
  G.phase = 'levelup';
  sfx.chest();
  const pool = upgradePool();
  const pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : { kind: 'heal' };
  openCards('🎁 宝箱！', [pick, { kind: 'coins', val: 40 }]);
}

function openCards(title, picks) {
  document.getElementById('levelup-title').textContent = title;
  document.getElementById('autopick-row').classList.toggle('hidden', title !== '升级！选一个');
  document.getElementById('autopick-check').checked = !!G.autoPick;
  const wrap = document.getElementById('upgrade-cards');
  wrap.innerHTML = '';
  picks.forEach(u => {
    let icon, name, tag, tagCls, desc, evo = false;
    if (u.kind === 'weapon') {
      const m = WEAPONS[u.key];
      icon = m.icon; name = m.name; tag = u.isNew ? '新!' : 'Lv.' + (u.lv + 1); tagCls = u.isNew ? 'new' : '';
      desc = m.desc(u.lv);
    } else if (u.kind === 'passive') {
      const m = PASSIVES[u.key];
      icon = m.icon; name = m.name; tag = u.isNew ? '新!' : 'Lv.' + (u.lv + 1); tagCls = u.isNew ? 'new' : '';
      desc = m.desc(u.lv);
    } else if (u.kind === 'evolve') {
      const m = WEAPONS[u.key].evo;
      icon = m.icon; name = m.name; tag = '进化'; tagCls = 'evo'; desc = m.desc(); evo = true;
    } else if (u.kind === 'coins') {
      icon = '🪙'; name = '金币'; tag = '奖励'; tagCls = ''; desc = `获得 ${u.val} 金币（局外强化用）`;
    } else {
      icon = '💖'; name = '治愈之心'; tag = '恢复'; tagCls = ''; desc = '恢复 40 点生命';
    }
    const card = document.createElement('div');
    card.className = 'card' + (evo ? ' evolve' : '');
    card.innerHTML = `<div class="card-icon">${icon}</div><div class="card-name">${name}</div>` +
      `<div class="card-tag ${tagCls}">${tag}</div><div class="card-desc">${desc}</div>`;
    card.onclick = () => applyUpgrade(u);
    wrap.appendChild(card);
  });
  show('screen-levelup');
}

function applyUpgrade(u, silent) {
  const p = G.player;
  if (u.kind === 'weapon') p.weapons[u.key] = u.lv + 1;
  else if (u.kind === 'evolve') {
    p.evolved[u.key] = true;
    sfx.evolve();
    G.shake = 6;
    addNumber(p.x, p.y - 50, WEAPONS[u.key].evo.name + '！', '#f0abfc', 22);
  }
  else if (u.kind === 'coins') { G.coins += u.val; sfx.coin(); }
  else if (u.kind === 'heal') p.hp = Math.min(p.maxHp, p.hp + 40);
  else {
    p.passives[u.key]++;
    if (u.key === 'hp') { p.maxHp += 20; p.hp = Math.min(p.maxHp, p.hp + 20); }
    if (u.key === 'speed') p.speed *= 1.12;
    if (u.key === 'magnet') p.pickupR *= 1.3;
    if (u.key === 'power') p.power *= 1.15;
    if (u.key === 'crit') p.critCh += 0.08;
    if (u.key === 'haste') p.cdMul *= 0.93;
  }
  sfx.pick();
  hidePanels();
  G.phase = 'playing';
  p.pendingUps = Math.max(0, p.pendingUps - 1);
  if (silent) {
    const meta2 = u.kind === 'evolve' ? WEAPONS[u.key].evo
      : u.kind === 'weapon' ? WEAPONS[u.key]
      : u.kind === 'passive' ? PASSIVES[u.key] : null;
    if (meta2) addNumber(p.x, p.y - 46, '⬆️ ' + meta2.name, '#ffd98a', 16);
  }
  if (p.pendingUps > 0) {
    if (G.autoPick) autoPickUpgrade();
    else openLevelUp();
  }
}

// ---------- 主循环 ----------
function update(dt) {
  const p = G.player;
  G.t += dt;

  const v = inputVec();
  p.x += v.x * p.speed * dt;
  p.y += v.y * p.speed * dt;
  p.hurtT = Math.max(0, p.hurtT - dt);
  p.invT = Math.max(0, p.invT - dt);
  G.shake = Math.max(0, G.shake - dt * 30);

  spawnEnemy(dt);
  updateWeapons(dt);

  // 飞弹
  for (const s of G.shots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    for (const e of G.enemies) {
      if (e.dead) continue;
      if ((e.x - s.x) ** 2 + (e.y - s.y) ** 2 < (e.size / 2 + s.r) ** 2) {
        hitEnemy(e, s.dmg, false);
        if (s.boom) explode(s.x, s.y, 60, s.dmg * 0.5);
        if (s.pierce > 0) { s.pierce--; } else { s.life = 0; break; }
      }
    }
  }
  G.shots = G.shots.filter(s => s.life > 0);

  // 回旋镖飞行：飞出后折返（进化后一直飞）
  for (const b of G.boomerangs) {
    b.t += dt;
    b.spin += dt * 12;
    const spd = 340;
    const out = 0.55;
    if (b.noReturn) {
      b.x += Math.cos(b.ang) * spd * dt;
      b.y += Math.sin(b.ang) * spd * dt;
      if (b.t > 2.2) b.gone = true;
    } else if (b.t < out) {
      b.x += Math.cos(b.ang) * spd * dt;
      b.y += Math.sin(b.ang) * spd * dt;
    } else {
      const dx = p.x - b.x, dy = p.y - b.y;
      const d = Math.hypot(dx, dy) || 1;
      b.x += dx / d * spd * 1.2 * dt;
      b.y += dy / d * spd * 1.2 * dt;
      if (d < 20) b.gone = true;
    }
    for (const e of G.enemies) {
      if (e.dead || e.hitT > 0) continue;
      if ((e.x - b.x) ** 2 + (e.y - b.y) ** 2 < (e.size / 2 + b.size / 2) ** 2) {
        hitEnemy(e, b.dmg, false);
        e.hitT = 0.4;
      }
    }
  }
  G.boomerangs = G.boomerangs.filter(b => !b.gone);

  // 毒潭：每 0.5 秒一跳
  for (const pool of G.poisonPools) {
    pool.t -= dt;
    pool.tick -= dt;
    if (pool.t <= 0) continue;
    if (pool.tick <= 0) {
      pool.tick = 0.5;
      for (const e of G.enemies) {
        if (e.dead) continue;
        if ((e.x - pool.x) ** 2 + (e.y - pool.y) ** 2 < pool.r ** 2) hitEnemy(e, pool.dps, true);
      }
    }
  }
  G.poisonPools = G.poisonPools.filter(pool => pool.t > 0);

  // 敌人 AI
  for (let i = 0; i < G.enemies.length; i++) {
    const e = G.enemies[i];
    if (e.dead) continue;
    const dx = p.x - e.x, dy = p.y - e.y;
    const len = Math.hypot(dx, dy) || 1;
    e.x += dx / len * e.spd * dt;
    e.y += dy / len * e.spd * dt;
    e.flash = Math.max(0, (e.flash || 0) - dt);
    e.hitT = Math.max(0, e.hitT - dt);
    e.touchT = Math.max(0, e.touchT - dt);
    if (len < e.size / 2 + p.r && e.touchT <= 0 && p.invT <= 0) {
      e.touchT = 0.6;
      p.hp -= e.dmg;
      p.hurtT = 0.25;
      G.shake = Math.max(G.shake, 4);
      sfx.hurt();
      if (p.hp <= 0) return loseGame();
    }
    if ((G.frame & 1) === 0) {
      for (let j = i + 1; j < G.enemies.length; j++) {
        const o = G.enemies[j];
        if (o.dead) continue;
        const ddx = o.x - e.x, ddy = o.y - e.y;
        const d2 = ddx * ddx + ddy * ddy, min = (e.size + o.size) / 2 * 0.7;
        if (d2 > 0 && d2 < min * min) {
          const d = Math.sqrt(d2), push = (min - d) / 2 / d;
          e.x -= ddx * push; e.y -= ddy * push;
          o.x += ddx * push; o.y += ddy * push;
        }
      }
    }
  }
  G.enemies = G.enemies.filter(e => !e.dead);

  // 掉落物磁吸
  for (const g of G.gems) {
    g.x += (g.vx || 0) * dt; g.y += (g.vy || 0) * dt;
    g.vx *= 0.9; g.vy *= 0.9;
    const d2 = dist2(g, p);
    if (d2 < p.pickupR ** 2) {
      const d = Math.sqrt(d2) || 1;
      const pull = 500 * dt;
      g.x += (p.x - g.x) / d * pull;
      g.y += (p.y - g.y) / d * pull;
    }
    if (d2 < (p.r + 8) ** 2) {
      g.got = true;
      if (g.kind === 'coin') { G.coins += g.val; sfx.coin(); }
      else gainExp(g.exp);
    }
  }
  G.gems = G.gems.filter(g => !g.got);

  // 宝箱拾取
  for (const c of G.chests) {
    if (dist2(c, p) < (p.r + 16) ** 2) { c.got = true; openChest(); }
  }
  G.chests = G.chests.filter(c => !c.got);

  for (const n of G.numbers) { n.y -= 34 * dt; n.t -= dt; }
  G.numbers = G.numbers.filter(n => n.t > 0);
  for (const f of G.fx) f.t -= dt;
  G.fx = G.fx.filter(f => f.t > 0);

  G.camX += (p.x - G.camX) * 0.12;
  G.camY += (p.y - G.camY) * 0.12;

  if (!G.endless && G.t >= GAME_TIME) return winGame();
}

// ---------- 绘制 ----------
function draw() {
  const p = G.player;
  ctx.fillStyle = '#1a1d2e';
  ctx.fillRect(0, 0, W, H);
  const shx = G.shake ? rand(-G.shake, G.shake) : 0;
  const shy = G.shake ? rand(-G.shake, G.shake) : 0;
  const gx = -G.camX % 64, gy = -G.camY % 64;
  ctx.strokeStyle = 'rgba(255,255,255,.04)';
  ctx.lineWidth = 1;
  for (let x = gx; x < W; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = gy; y < H; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  const sx = x => x - G.camX + W / 2 + shx;
  const sy = y => y - G.camY + H / 2 + shy;

  for (const g of G.gems) {
    ctx.save();
    ctx.translate(sx(g.x), sy(g.y));
    ctx.rotate(Math.PI / 4);
    if (g.kind === 'coin') { ctx.fillStyle = '#fbbf24'; ctx.fillRect(-3.5, -3.5, 7, 7); }
    else { ctx.fillStyle = '#22d3ee'; ctx.fillRect(-4, -4, 8, 8); }
    ctx.restore();
  }

  for (const c of G.chests) {
    ctx.font = '28px serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const bob = Math.sin(G.t * 4) * 3;
    ctx.fillText('🎁', sx(c.x), sy(c.y) + bob);
    ctx.strokeStyle = 'rgba(251,191,36,.4)';
    ctx.beginPath(); ctx.arc(sx(c.x), sy(c.y) + bob, 20 + Math.sin(G.t * 4) * 3, 0, 7); ctx.stroke();
  }

  for (const e of G.enemies) {
    const x = sx(e.x), y = sy(e.y);
    if (x < -60 || x > W + 60 || y < -60 || y > H + 60) continue;
    ctx.font = `${e.size}px serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (e.flash > 0) {
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(x, y, e.size / 2, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillText(e.emoji, x, y);
    if (e.elite) {
      ctx.strokeStyle = 'rgba(251,191,36,.7)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, e.size / 2 + 4, 0, 7); ctx.stroke();
    }
    if (e.hp < e.maxHp) {
      const w = e.size;
      ctx.fillStyle = 'rgba(0,0,0,.5)';
      ctx.fillRect(x - w / 2, y - e.size / 2 - 8, w, 4);
      ctx.fillStyle = e.boss ? '#c026d3' : e.elite ? '#fbbf24' : '#ef4444';
      ctx.fillRect(x - w / 2, y - e.size / 2 - 8, w * Math.max(0, e.hp / e.maxHp), 4);
    }
  }

  if (p.weapons.orbit) {
    const lv = p.weapons.orbit, evo = p.evolved.orbit;
    const n = evo ? (2 + lv) * 2 : 2 + lv;
    const R = evo ? 70 + lv * 4 + 30 : 70 + lv * 4;
    const base = G.t * (evo ? 4.2 : 2.6);
    ctx.font = '22px serif';
    for (let i = 0; i < n; i++) {
      ctx.fillText(evo ? '🌀' : '🗡️', sx(p.x + Math.cos(base + i * Math.PI * 2 / n) * R),
        sy(p.y + Math.sin(base + i * Math.PI * 2 / n) * R));
    }
  }

  ctx.font = '30px serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if ((p.hurtT > 0 || p.invT > 0) && Math.floor(G.t * 20) % 2 === 0) ctx.globalAlpha = 0.4;
  ctx.fillText(p.emoji, sx(p.x), sy(p.y));
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(34,211,238,.12)';
  ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), p.pickupR, 0, 7); ctx.stroke();
  if (p.invT > 0) {
    ctx.strokeStyle = `rgba(74,222,128,${0.4 + Math.sin(G.t * 10) * 0.2})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 26, 0, 7); ctx.stroke();
  }

  // 毒潭
  for (const pool of G.poisonPools) {
    const a = Math.min(0.35, pool.t / 3.2 * 0.35);
    ctx.fillStyle = `rgba(74,222,128,${a})`;
    ctx.beginPath(); ctx.arc(sx(pool.x), sy(pool.y), pool.r, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(74,222,128,${a + 0.2})`;
    ctx.beginPath(); ctx.arc(sx(pool.x), sy(pool.y), pool.r, 0, 7); ctx.stroke();
  }

  // 回旋镖
  for (const b of G.boomerangs) {
    ctx.font = `${b.size}px serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(sx(b.x), sy(b.y));
    ctx.rotate(b.spin);
    ctx.fillText('🪃', 0, 0);
    ctx.restore();
  }

  for (const s of G.shots) {
    if (s.boom) {
      ctx.fillStyle = '#f0abfc';
      ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), s.r, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(240,171,252,.35)';
      ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), s.r + 5, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), s.r, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(196,181,253,.3)';
      ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), s.r + 4, 0, 7); ctx.fill();
    }
  }

  for (const f of G.fx) {
    if (f.type === 'bolt') {
      ctx.strokeStyle = `rgba(125,211,252,${f.t / 0.18})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx(f.x + rand(-6, 6)), sy(f.y - 80));
      ctx.lineTo(sx(f.x), sy(f.y));
      ctx.stroke();
    } else if (f.type === 'boom') {
      const k = 1 - f.t / f.max;
      ctx.strokeStyle = `rgba(240,171,252,${f.t / f.max})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx(f.x), sy(f.y), f.r * k, 0, 7); ctx.stroke();
    } else {
      ctx.fillStyle = `rgba(200,200,220,${f.t / f.max * 0.5})`;
      ctx.beginPath(); ctx.arc(sx(f.x), sy(f.y), 8 * (1 - f.t / f.max) + 3, 0, 7); ctx.fill();
    }
  }

  for (const n of G.numbers) {
    ctx.globalAlpha = Math.min(1, n.t / 0.3);
    ctx.font = `bold ${n.size}px sans-serif`;
    ctx.fillStyle = n.color;
    ctx.fillText(n.txt, sx(n.x), sy(n.y));
    ctx.globalAlpha = 1;
  }
}

function fmtTime(t) {
  const m = Math.floor(t / 60), s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateHud() {
  const p = G.player;
  document.getElementById('hud-timer').textContent = fmtTime(G.t);
  document.getElementById('hud-kills').textContent = '☠️ ' + G.kills;
  document.getElementById('hud-coins').textContent = '🪙 ' + G.coins;
  document.getElementById('hud-level').textContent = 'Lv.' + p.level;
  document.getElementById('exp-fill').style.width = (p.exp / p.expNeed * 100) + '%';
  document.getElementById('hp-fill').style.width = Math.max(0, p.hp / p.maxHp * 100) + '%';
}

function loop(ts) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0);
  lastTime = ts;
  if (!G || G.phase !== 'playing') return;
  G.frame = (G.frame || 0) + 1;
  update(dt);
  if (G.phase === 'playing') { draw(); updateHud(); }
}

// ---------- 流程 ----------
function show(id) {
  hidePanels();
  document.getElementById(id).classList.remove('hidden');
}
function hidePanels() {
  ['screen-start', 'screen-levelup', 'screen-over', 'screen-revive', 'screen-pause'].forEach(id =>
    document.getElementById(id).classList.add('hidden'));
}

function startGame() {
  newGame();
  hidePanels();
  document.getElementById('hud').classList.remove('hidden');
}

function endStats() {
  const evoCount = Object.keys(G.player.evolved).length;
  return `存活 ${fmtTime(G.t)} · 击杀 ${G.kills} · 等级 Lv.${G.player.level}` +
    (evoCount ? ` · 进化 x${evoCount}` : '') + `<br>🪙 金币 +${G.coins}`;
}

function finalize() {
  if (G.finalized) return;
  G.finalized = true;
  meta.coins += G.coins;
  if (G.t > meta.best.time || (G.t === meta.best.time && G.kills > meta.best.kills))
    meta.best = { time: Math.floor(G.t), kills: G.kills };
  saveMeta();
}

function loseGame() {
  sfx.lose();
  document.getElementById('btn-share').textContent = '📤 分享战绩';
  if (G.revivesUsed < 1) {
    G.phase = 'revive';
    show('screen-revive');
    return;
  }
  reallyLose();
}

function reallyLose() {
  G.phase = 'over';
  finalize();
  document.getElementById('over-emoji').textContent = '💀';
  document.getElementById('over-title').textContent = G.endless ? `无尽模式：撑了 ${fmtTime(G.t)}` : '你倒下了';
  document.getElementById('over-desc').innerHTML = endStats();
  document.getElementById('btn-endless').classList.add('hidden');
  show('screen-over');
}

function winGame() {
  G.phase = 'win';
  sfx.win();
  document.getElementById('btn-share').textContent = '📤 分享战绩';
  document.getElementById('over-emoji').textContent = '🏆';
  document.getElementById('over-title').textContent = '你活下来了！';
  document.getElementById('over-desc').innerHTML = endStats() + '<br>魔潮并未退去……敢继续吗？';
  document.getElementById('btn-endless').classList.remove('hidden');
  document.getElementById('btn-retry').textContent = '见好就收';
  show('screen-over');
}

// ---------- 主页 / 商店 ----------
function refreshHome() {
  document.getElementById('coin-line').textContent = '🪙 ' + meta.coins;
  document.getElementById('best-line').textContent =
    meta.best.time ? `最佳：${fmtTime(meta.best.time)} · 击杀 ${meta.best.kills}` : '尚无战绩';
  const grid = document.getElementById('shop-grid');
  grid.innerHTML = '';
  for (const [k, item] of Object.entries(SHOP)) {
    const lv = meta.shop[k];
    const maxed = lv >= item.max;
    const cost = maxed ? null : item.cost(lv);
    const el = document.createElement('div');
    el.className = 'shop-item' + (maxed ? ' maxed' : meta.coins < cost ? ' poor' : '');
    el.innerHTML = `<span class="shop-icon">${item.icon}</span>` +
      `<span class="shop-info"><div class="shop-name">${item.name}</div>` +
      `<div class="shop-lv">${'●'.repeat(lv)}${'○'.repeat(item.max - lv)}</div></span>` +
      `<span class="shop-cost">${maxed ? 'MAX' : '🪙' + cost}</span>`;
    if (!maxed) el.onclick = () => {
      if (meta.coins < cost) return;
      meta.coins -= cost;
      meta.shop[k]++;
      saveMeta();
      sfx.coin();
      refreshHome();
    };
    grid.appendChild(el);
  }
}

document.getElementById('btn-revive-ad').onclick = async () => {
  const okAd = await AdService.showRewarded();
  if (!okAd) return; // 广告未看完，留在复活选择界面
  const p = G.player;
  G.revivesUsed++;
  p.hp = Math.round(p.maxHp * 0.5); // 恢复 50%
  p.invT = 2.5;
  // 复活冲击波：清掉身边的怪，给喘息空间
  for (const e of G.enemies) {
    if (dist2(e, p) < 240 ** 2) hitEnemy(e, 99999, true);
  }
  G.fx.push({ type: 'boom', x: p.x, y: p.y, r: 240, t: 0.4, max: 0.4 });
  G.shake = 10;
  sfx.evolve();
  hidePanels();
  G.phase = 'playing';
  addNumber(p.x, p.y - 50, '💪 复活！', '#4ade80', 24);
};
document.getElementById('btn-revive-giveup').onclick = () => {
  hidePanels();
  reallyLose();
};

function pauseGame() {
  if (!G || G.phase !== 'playing') return;
  G.phase = 'pause';
  show('screen-pause');
}
function resumeGame() {
  if (!G || G.phase !== 'pause') return;
  hidePanels();
  G.phase = 'playing';
}
document.getElementById('btn-pause').onclick = pauseGame;
document.getElementById('btn-resume').onclick = resumeGame;
document.getElementById('btn-pause-retry').onclick = startGame;
document.getElementById('btn-pause-home').onclick = () => {
  document.getElementById('hud').classList.add('hidden');
  show('screen-start');
  refreshHome();
};
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
    if (G && G.phase === 'playing') pauseGame();
    else if (G && G.phase === 'pause') resumeGame();
  }
});

// 分享战绩
document.getElementById('btn-share').onclick = async () => {
  const evoCount = Object.keys(G.player.evolved).length;
  const text = `我在《魔潮幸存者》${G.endless ? '无尽模式' : ''}存活 ${fmtTime(G.t)}，` +
    `击杀 ${G.kills} 只魔物，升到 Lv.${G.player.level}` +
    (evoCount ? `，完成 ${evoCount} 次武器进化` : '') + '！你能活得更久吗？';
  const okShare = await ShareService.share(text);
  document.getElementById('btn-share').textContent = okShare ? '✅ 已分享/复制' : '📤 分享战绩';
};

document.getElementById('autopick-check').onchange = e => {
  G.autoPick = e.target.checked;
};
document.getElementById('btn-start').onclick = startGame;
document.getElementById('btn-retry').onclick = () => {
  if (G && G.phase === 'win') { finalize(); show('screen-start'); refreshHome(); }
  else startGame();
  document.getElementById('btn-retry').textContent = '再来一局';
};
document.getElementById('btn-endless').onclick = () => {
  G.endless = true;
  G.nextBossT = G.t + 90;
  hidePanels();
  G.phase = 'playing';
  addNumber(G.player.x, G.player.y - 60, '🌊 无尽魔潮开启', '#7dd3fc', 22);
};
document.getElementById('btn-home').onclick = () => {
  if (G && (G.phase === 'over' || G.phase === 'win')) finalize();
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('btn-retry').textContent = '再来一局';
  show('screen-start');
  refreshHome();
};

refreshHome();

// 调试钩子
window.__dbg = {
  get G() { return G; }, get meta() { return meta; },
  newGame, gainExp, winGame, loseGame, openChest, upgradePool, applyUpgrade,
};

requestAnimationFrame(loop);
