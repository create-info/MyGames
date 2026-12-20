// 魔潮幸存者 · 微信小游戏主逻辑
'use strict';
const { W, H, DPR, ctx, onTouch, storage, tone, sfx, showRewarded, initShare, shareNow } = require('./platform.js');
const { GAME_TIME, ENEMY_TYPES, BOSS, WEAPONS, PASSIVES, SHOP, META_KEY } = require('./config.js');
const ui = require('./ui.js');

const rand = (a, b) => a + Math.random() * (b - a);
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const S = W / 375; // 设计基准缩放

// ---------- 局外数据 ----------
let meta = storage.get(META_KEY, null);
if (!meta || !meta.shop) meta = { coins: 0, best: { time: 0, kills: 0 }, shop: { atk: 0, hp: 0, spd: 0, mag: 0 } };
function saveMeta() { storage.set(META_KEY, meta); }

// ---------- 状态 ----------
let G = null;
let appScreen = 'home'; // home | game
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
    boomerangs: [], poisonPools: [],
    spawnT: 0, boltT: 0.4, stormT: 2, boomT: 1, poisonT: 2,
    eliteT: 45, revivesUsed: 0, autoPick: false,
    bossSpawned: false, nextBossT: 0,
    camX: 0, camY: 0, shake: 0, frame: 0,
    cards: [], cardsTitle: '', finalized: false, shareOk: false,
  };
}

// ---------- 输入：虚拟摇杆 ----------
let touch = null;
onTouch('start', t => {
  if (appScreen !== 'game' || G.phase !== 'playing') return;
  if (ui.hitTest(t.clientX, t.clientY)) return; // 命中 HUD 按钮（暂停）
  touch = { sx: t.clientX, sy: t.clientY, dx: 0, dy: 0 };
});
onTouch('move', t => {
  if (!touch) return;
  const dx = t.clientX - touch.sx, dy = t.clientY - touch.sy;
  const len = Math.hypot(dx, dy) || 1;
  const cl = Math.min(len, 60);
  touch.dx = dx / len * (cl / 60); touch.dy = dy / len * (cl / 60);
});
onTouch('end', t => {
  if (touch) { touch = null; return; }
  if (appScreen === 'game' && G.phase === 'playing') return;
  ui.hitTest(t.clientX ?? -1, t.clientY ?? -1);
});

// ---------- 生成 ----------
function hpScale() { return 1 + G.t / 180 + (G.endless ? (G.t - GAME_TIME) / 90 : 0); }

function spawnOne(type, scaleHp = 1) {
  const ang = Math.random() * Math.PI * 2;
  const d = Math.hypot(W, H) / 2 + rand(40, 120);
  const hp = type.hp * hpScale() * scaleHp;
  G.enemies.push({ ...type, x: G.player.x + Math.cos(ang) * d, y: G.player.y + Math.sin(ang) * d,
    hp, maxHp: hp, hitT: 0, touchT: 0 });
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
  G.eliteT -= dt;
  if (G.eliteT <= 0 && G.t > 50) {
    G.eliteT = 45;
    const pool = ENEMY_TYPES.filter(e => G.t >= e.at || G.endless);
    const base = pool[pool.length - 1];
    spawnOne({ ...base, hp: base.hp * 8, size: base.size * 1.7, exp: 10,
      dmg: Math.round(base.dmg * 1.5), elite: true });
    addNumber(G.player.x, G.player.y - 50, '精英出现！', '#fbbf24', 18);
  }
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
  if (p.weapons.orbit) {
    const lv = p.weapons.orbit, evo = p.evolved.orbit;
    const n = evo ? (2 + lv) * 2 : 2 + lv;
    const R = evo ? 70 + lv * 4 + 30 : 70 + lv * 4;
    const dmg = (evo ? (10 + lv * 5) * 1.5 : 10 + lv * 5) * dmgMul();
    const base = G.t * (evo ? 4.2 : 2.6);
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
    p.expNeed = Math.floor(4 + p.level * 3.2 + p.level * p.level * 0.35);
    p.pendingUps++;
  }
  if (p.pendingUps > 0 && G.phase === 'playing') {
    if (G.autoPick) autoPickUpgrade();
    else openLevelUp();
  }
}

function upgradePool() {
  const p = G.player, pool = [];
  for (const [k, w] of Object.entries(WEAPONS)) {
    const lv = p.weapons[k] || 0;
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

function buildCard(u) {
  if (u.kind === 'weapon') {
    const m = WEAPONS[u.key];
    return { icon: m.icon, name: m.name, tag: u.isNew ? '新!' : 'Lv.' + (u.lv + 1), desc: m.desc(u.lv), u };
  }
  if (u.kind === 'passive') {
    const m = PASSIVES[u.key];
    return { icon: m.icon, name: m.name, tag: u.isNew ? '新!' : 'Lv.' + (u.lv + 1), desc: m.desc(u.lv), u };
  }
  if (u.kind === 'evolve') {
    const m = WEAPONS[u.key].evo;
    return { icon: m.icon, name: m.name, tag: '进化', desc: m.desc(), evo: true, u };
  }
  if (u.kind === 'coins') return { icon: '🪙', name: '金币', tag: '奖励', desc: `获得 ${u.val} 金币（局外强化用）`, u };
  return { icon: '💖', name: '治愈之心', tag: '恢复', desc: '恢复 40 点生命', u };
}

function openLevelUp(title) {
  G.phase = 'levelup';
  sfx.levelup();
  const pool = upgradePool();
  const picks = [];
  const evo = pool.filter(u => u.prio);
  while (picks.length < 3 && evo.length) picks.push(evo.splice(Math.floor(Math.random() * evo.length), 1)[0]);
  const rest = pool.filter(u => !u.prio);
  while (picks.length < 3 && rest.length) picks.push(rest.splice(Math.floor(Math.random() * rest.length), 1)[0]);
  if (picks.length < 3) picks.push({ kind: 'heal' });
  if (picks.length < 3) picks.push({ kind: 'coins', val: 25 });
  G.cards = picks.map(buildCard);
  G.cardsTitle = title || '升级！选一个';
}

function openChest() {
  G.phase = 'levelup';
  sfx.chest();
  const pool = upgradePool();
  const pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : { kind: 'heal' };
  G.cards = [pick, { kind: 'coins', val: 40 }].map(buildCard);
  G.cardsTitle = '🎁 宝箱！';
}

function autoPickUpgrade() {
  const pool = upgradePool();
  const u = pool.length ? pool[Math.floor(Math.random() * pool.length)] : { kind: 'heal' };
  applyUpgrade(u, true);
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
  G.phase = 'playing';
  p.pendingUps = Math.max(0, p.pendingUps - 1);
  if (silent) {
    const m = u.kind === 'evolve' ? WEAPONS[u.key].evo
      : u.kind === 'weapon' ? WEAPONS[u.key]
      : u.kind === 'passive' ? PASSIVES[u.key] : null;
    if (m) addNumber(p.x, p.y - 46, '⬆️ ' + m.name, '#ffd98a', 16);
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

  if (touch) { p.x += touch.dx * p.speed * dt; p.y += touch.dy * p.speed * dt; }
  p.hurtT = Math.max(0, p.hurtT - dt);
  p.invT = Math.max(0, p.invT - dt);
  G.shake = Math.max(0, G.shake - dt * 30);

  spawnEnemy(dt);
  updateWeapons(dt);

  for (const s of G.shots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    for (const e of G.enemies) {
      if (e.dead) continue;
      if ((e.x - s.x) ** 2 + (e.y - s.y) ** 2 < (e.size / 2 + s.r) ** 2) {
        hitEnemy(e, s.dmg, false);
        if (s.boom) explode(s.x, s.y, 60, s.dmg * 0.5);
        if (s.pierce > 0) s.pierce--; else { s.life = 0; break; }
      }
    }
  }
  G.shots = G.shots.filter(s => s.life > 0);

  for (const b of G.boomerangs) {
    b.t += dt;
    b.spin += dt * 12;
    const spd = 340, out = 0.55;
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

// ---------- 世界绘制 ----------
function drawWorld() {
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

  for (const pool of G.poisonPools) {
    const a = Math.min(0.35, pool.t / 3.2 * 0.35);
    ctx.fillStyle = `rgba(74,222,128,${a})`;
    ctx.beginPath(); ctx.arc(sx(pool.x), sy(pool.y), pool.r, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(74,222,128,${a + 0.2})`;
    ctx.beginPath(); ctx.arc(sx(pool.x), sy(pool.y), pool.r, 0, 7); ctx.stroke();
  }

  for (const b of G.boomerangs) {
    ctx.font = `${b.size}px serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save();
    ctx.translate(sx(b.x), sy(b.y));
    ctx.rotate(b.spin);
    ctx.fillText('🪃', 0, 0);
    ctx.restore();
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

  for (const s of G.shots) {
    if (s.boom) {
      ctx.fillStyle = '#f0abfc';
      ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), s.r, 0, 7); ctx.fill();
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

function drawHud() {
  const p = G.player;
  // 经验条
  ctx.fillStyle = 'rgba(0,0,0,.5)';
  ctx.fillRect(0, 0, W, 6);
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(0, 0, W * Math.min(1, p.exp / p.expNeed), 6);
  ui.text(fmtTime(G.t), 14, 26, 20, '#fff', 'left');
  ui.text(`🪙${G.coins}  ☠️${G.kills}  Lv.${p.level}`, W - 60, 26, 14, '#fff', 'right');
  // 暂停按钮
  ui.button(W - 32, 26, 40, 34, '⏸', 'ghost', () => { G.phase = 'pause'; });
  // 血条
  const bw = Math.min(W * 0.6, 320);
  ctx.fillStyle = 'rgba(0,0,0,.5)';
  ui.roundRect(W / 2 - bw / 2, H - 30, bw, 14, 7); ctx.fill();
  ctx.fillStyle = '#ef4444';
  const hpw = bw * Math.max(0, p.hp / p.maxHp);
  if (hpw > 0.5) { ui.roundRect(W / 2 - bw / 2, H - 30, hpw, 14, 7); ctx.fill(); }
}

// ---------- 界面绘制 ----------
function drawHome() {
  ctx.fillStyle = '#1a1d2e';
  ctx.fillRect(0, 0, W, H);
  ui.text('🧙', W / 2, H * 0.13, 56 * S, '#fff');
  ui.text('魔潮幸存者', W / 2, H * 0.13 + 52 * S, 34 * S, '#fff');
  ui.text('移动走位，武器自动开火', W / 2, H * 0.13 + 86 * S, 13 * S, 'rgba(255,255,255,.8)', 'center', false);
  ui.text('活过 5 分钟，然后挑战无尽魔潮', W / 2, H * 0.13 + 106 * S, 13 * S, 'rgba(255,255,255,.8)', 'center', false);
  ui.button(W / 2, H * 0.33, 180 * S, 48 * S, '开始求生', 'primary', () => {
    newGame(); appScreen = 'game';
  });
  ui.text(`🪙 ${meta.coins}     🏆 ${meta.best.time ? fmtTime(meta.best.time) + ' · 击杀 ' + meta.best.kills : '尚无战绩'}`,
    W / 2, H * 0.4, 13 * S, '#ffd98a', 'center', false);
  ui.text('— 永久强化 —', W / 2, H * 0.45, 12 * S, 'rgba(255,255,255,.5)', 'center', false);
  const keys = Object.keys(SHOP);
  const iw = W * 0.43, ih = 50 * S, gap = W * 0.035;
  keys.forEach((k, i) => {
    const item = SHOP[k], lv = meta.shop[k];
    const maxed = lv >= item.max;
    const cost = maxed ? 0 : item.cost(lv);
    const cx = W / 2 + (i % 2 === 0 ? -(iw / 2 + gap / 2) : iw / 2 + gap / 2);
    const cy = H * 0.45 + 24 * S + Math.floor(i / 2) * (ih + 10) + ih / 2 + 8;
    const x = cx - iw / 2, y = cy - ih / 2;
    ui.roundRect(x, y, iw, ih, 10);
    ctx.fillStyle = maxed ? 'rgba(38,43,69,.5)' : '#262b45'; ctx.fill();
    ui.text(item.icon, x + 22 * S, cy, 19 * S, '#fff');
    ui.text(item.name, x + 40 * S, cy - 10 * S, 13 * S, '#fff', 'left');
    ui.text('●'.repeat(lv) + '○'.repeat(item.max - lv), x + 40 * S, cy + 11 * S, 9 * S, '#ffd98a', 'left', false);
    ui.text(maxed ? 'MAX' : '🪙' + cost, x + iw - 10 * S, cy, 12 * S,
      maxed ? '#667' : meta.coins >= cost ? '#9fd8ff' : '#667', 'right');
    if (!maxed) ui.addZone(x, y, iw, ih, () => {
      if (meta.coins < cost) return;
      meta.coins -= cost;
      meta.shop[k]++;
      saveMeta();
      sfx.coin();
    });
  });
  ui.text('拖动屏幕移动 · 靠近宝石自动拾取', W / 2, H * 0.9, 11 * S, 'rgba(255,255,255,.4)', 'center', false);
}

function drawCards(title, showAuto) {
  ui.dim(0.84);
  ui.text(title, W / 2, H * 0.28, 24 * S, '#fff');
  const n = G.cards.length;
  const cw = Math.min(W * 0.3, 140 * S), ch = 170 * S, gap = W * 0.03;
  const totalW = n * cw + (n - 1) * gap;
  G.cards.forEach((card, i) => {
    const cx = W / 2 - totalW / 2 + cw / 2 + i * (cw + gap);
    const cy = H * 0.3 + ch / 2 + 16;
    const x = cx - cw / 2, y = cy - ch / 2;
    ui.roundRect(x, y, cw, ch, 12);
    ctx.fillStyle = card.evo ? '#2d1f45' : '#262b45'; ctx.fill();
    ctx.strokeStyle = card.evo ? '#c026d3' : '#3d4468';
    ctx.lineWidth = 2; ui.roundRect(x, y, cw, ch, 12); ctx.stroke();
    ui.text(card.icon, cx, y + 30 * S, 30 * S, '#fff');
    ui.text(card.name, cx, y + 58 * S, 14 * S, '#ffd98a');
    // 标签
    const tagW = 44 * S, tagH = 16 * S;
    ui.roundRect(cx - tagW / 2, y + 72 * S, tagW, tagH, tagH / 2);
    ctx.fillStyle = card.evo ? '#7e22ce' : card.tag === '新!' ? '#166534' : '#3d4468'; ctx.fill();
    ui.text(card.tag, cx, y + 72 * S + tagH / 2, 10 * S, card.tag === '新!' ? '#bbf7d0' : '#cdd3f5', 'center', false);
    ui.wrapText(card.desc, cx, y + 104 * S, cw - 16 * S, 11 * S, '#aab', 15 * S);
    ui.addZone(x, y, cw, ch, () => applyUpgrade(card.u));
  });
  if (showAuto) {
    const by = H * 0.3 + ch + 46;
    const bx = W / 2 - 90 * S;
    ui.roundRect(bx, by - 8, 16, 16, 4);
    ctx.fillStyle = G.autoPick ? '#ffb02e' : 'rgba(255,255,255,.15)'; ctx.fill();
    if (G.autoPick) ui.text('✓', bx + 8, by, 12, '#5b3600');
    ui.text('🤖 之后自动选择，不再打断', bx + 26, by, 12 * S, '#aab', 'left', false);
    ui.addZone(bx - 10, by - 16, 240 * S, 32, () => { G.autoPick = !G.autoPick; });
  }
}

function drawPause() {
  ui.dim(0.84);
  ui.text('⏸️ 已暂停', W / 2, H * 0.36, 26 * S, '#fff');
  ui.button(W / 2, H * 0.46, 200 * S, 44 * S, '▶️ 继续', 'primary', () => { G.phase = 'playing'; });
  ui.button(W / 2, H * 0.54, 200 * S, 44 * S, '🔄 重新开始', 'ghost', () => { newGame(); });
  ui.button(W / 2, H * 0.62, 200 * S, 44 * S, '🏠 回到主页', 'ghost', goHome);
}

function drawRevive() {
  ui.dim(0.84);
  ui.text('💀', W / 2, H * 0.32, 52 * S, '#fff');
  ui.text('你倒下了', W / 2, H * 0.32 + 48 * S, 26 * S, '#fff');
  ui.text('魔潮还在涌动……要站起来继续吗？', W / 2, H * 0.32 + 82 * S, 13 * S, 'rgba(255,255,255,.8)', 'center', false);
  ui.button(W / 2, H * 0.52, 240 * S, 46 * S, '📺 看广告复活（恢复 50% 生命）', 'primary', async () => {
    const ok = await showRewarded();
    if (!ok || !G || G.phase !== 'revive') return;
    const p = G.player;
    G.revivesUsed++;
    p.hp = Math.round(p.maxHp * 0.5);
    p.invT = 2.5;
    for (const e of G.enemies) {
      if (dist2(e, p) < 240 ** 2) hitEnemy(e, 99999, true);
    }
    G.fx.push({ type: 'boom', x: p.x, y: p.y, r: 240, t: 0.4, max: 0.4 });
    G.shake = 10;
    sfx.evolve();
    G.phase = 'playing';
    addNumber(p.x, p.y - 50, '💪 复活！', '#4ade80', 24);
  });
  ui.button(W / 2, H * 0.6, 240 * S, 46 * S, '接受命运', 'ghost', () => reallyLose());
}

function drawOver() {
  ui.dim(0.84);
  const win = G.phase === 'win';
  ui.text(win ? '🏆' : '💀', W / 2, H * 0.26, 52 * S, '#fff');
  ui.text(win ? '你活下来了！' : G.endless ? `无尽模式：撑了 ${fmtTime(G.t)}` : '你倒下了',
    W / 2, H * 0.26 + 48 * S, 26 * S, '#fff');
  const evoCount = Object.keys(G.player.evolved).length;
  ui.text(`存活 ${fmtTime(G.t)} · 击杀 ${G.kills} · 等级 Lv.${G.player.level}` +
    (evoCount ? ` · 进化 x${evoCount}` : ''), W / 2, H * 0.26 + 82 * S, 13 * S, 'rgba(255,255,255,.8)', 'center', false);
  ui.text(`🪙 金币 +${G.coins}`, W / 2, H * 0.26 + 104 * S, 13 * S, '#ffd98a', 'center', false);

  let by = H * 0.44;
  if (win) {
    ui.button(W / 2, by, 240 * S, 44 * S, '🌊 继续无尽模式', 'primary', () => {
      G.endless = true;
      G.nextBossT = G.t + 90;
      G.phase = 'playing';
      addNumber(G.player.x, G.player.y - 60, '🌊 无尽魔潮开启', '#7dd3fc', 22);
    });
    by += 58 * S;
  }
  ui.button(W / 2, by, 240 * S, 44 * S, G.shareOk ? '✅ 已拉起分享' : '📤 分享战绩', 'share', () => {
    shareNow(shareText());
    G.shareOk = true;
  });
  by += 58 * S;
  ui.button(W / 2, by, 240 * S, 44 * S, win ? '见好就收' : '再来一局', 'primary', () => {
    if (win) { finalize(); goHome(); } else newGame();
  });
  by += 58 * S;
  ui.button(W / 2, by, 240 * S, 44 * S, '回到主页', 'ghost', () => {
    if (win) finalize();
    goHome();
  });
}

// ---------- 流程 ----------
function shareText() {
  const evoCount = G ? Object.keys(G.player.evolved).length : 0;
  return `我在《魔潮幸存者》${G && G.endless ? '无尽模式' : ''}存活 ${fmtTime(G ? G.t : 0)}，` +
    `击杀 ${G ? G.kills : 0} 只魔物，升到 Lv.${G ? G.player.level : 1}` +
    (evoCount ? `，完成 ${evoCount} 次武器进化` : '') + '！你能活得更久吗？';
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
  if (G.revivesUsed < 1) {
    G.phase = 'revive';
    return;
  }
  reallyLose();
}

function reallyLose() {
  G.phase = 'over';
  finalize();
}

function winGame() {
  G.phase = 'win';
  sfx.win();
}

function goHome() {
  appScreen = 'home';
}

// ---------- 渲染与主循环 ----------
function render() {
  ui.clearZones();
  if (appScreen === 'home') { drawHome(); return; }
  drawWorld();
  if (G.phase === 'playing') { drawHud(); return; }
  if (G.phase === 'levelup') drawCards(G.cardsTitle, G.cardsTitle === '升级！选一个');
  else if (G.phase === 'pause') drawPause();
  else if (G.phase === 'revive') drawRevive();
  else drawOver(); // over / win
}

function loop(ts) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0);
  lastTime = ts;
  if (appScreen === 'game' && G && G.phase === 'playing') {
    G.frame++;
    update(dt);
  }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  render();
}

function startApp() {
  initShare(shareText);
  requestAnimationFrame(loop);
}

module.exports = { startApp };
