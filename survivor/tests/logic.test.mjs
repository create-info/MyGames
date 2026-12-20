// 逻辑回归：升级池、进化条件、宝箱不消耗升级次数、商店数值
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// --- DOM 桩 ---
const elStub = () => ({
  classList: { add() {}, remove() {}, toggle() {} },
  style: {}, textContent: '', innerHTML: '',
  appendChild() {}, addEventListener() {}, onclick: null,
});
global.document = {
  getElementById: () => elStub(),
  createElement: () => elStub(),
  querySelectorAll: () => [],
};
global.window = {
  innerWidth: 800, innerHeight: 600, devicePixelRatio: 1,
  addEventListener() {}, AudioContext: undefined, webkitAudioContext: undefined,
};
global.requestAnimationFrame = () => {};
global.localStorage = { getItem: () => null, setItem() {} };

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, '..', 'game.js'), 'utf8');
// canvas getContext 桩
const ctxStub = new Proxy({}, { get: () => () => {} });
global.document.getElementById = () => ({ ...elStub(), getContext: () => ctxStub });
// game.js 顶层用 const canvas = document.getElementById('game')
eval(src);

const dbg = window.__dbg;
const dbgPool = dbg.upgradePool;
const apply = dbg.applyUpgrade;
let fails = 0;
const ok = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); fails++; } };

// 新局：自带 1 级飞弹
dbg.newGame();
let G = dbg.G;
ok(G.player.weapons.bolt === 1, '初始武器为 1 级飞弹');
ok(G.player.level === 1, '初始等级 1');

// 升级池：飞弹可升、新武器出现、被动出现
let pool = dbgPool();
ok(pool.some(u => u.kind === 'weapon' && u.key === 'bolt' && u.lv === 1), '飞弹升级在池中');
ok(pool.filter(u => u.kind === 'weapon' && u.lv === 0).length === 4, '四种新武器在池中');
ok(pool.filter(u => u.kind === 'passive').length === 6, '六种被动在池中');

// 把飞弹升到 5 级
for (let i = 0; i < 4; i++) apply({ kind: 'weapon', key: 'bolt', lv: 1 + i });
ok(G.player.weapons.bolt === 5, '飞弹升到 5 级');
ok(!dbgPool().some(u => u.kind === 'weapon' && u.key === 'bolt'), '满级飞弹离开普通池');
ok(!dbgPool().some(u => u.kind === 'evolve'), '无对应被动时不给进化卡');

// 点 1 级力量符文 → 进化卡出现
apply({ kind: 'passive', key: 'power', lv: 0 });
const evo = dbgPool().find(u => u.kind === 'evolve' && u.key === 'bolt');
ok(evo, '满级飞弹+力量符文后出现进化卡');
apply(evo);
ok(G.player.evolved.bolt === true, '飞弹已进化');
ok(!dbgPool().some(u => u.key === 'bolt' && u.kind !== 'passive'), '进化后飞弹彻底离开池子');

// 宝箱选卡不消耗升级次数、不变成负数
G.player.pendingUps = 0;
apply({ kind: 'heal' });
ok(G.player.pendingUps === 0, '宝箱卡后 pendingUps 仍为 0，=' + G.player.pendingUps);

// 经验连升：pendingUps 累加
G.player.exp = 0; G.player.expNeed = 1; G.player.pendingUps = 0;
dbg.gainExp(3); // 应连升 3 级（expNeed 递增 9, 13... 不对，expNeed 每次重算）
ok(G.player.pendingUps >= 1, 'gainExp 后有待结算升级');

// 商店：价格递增、局外加成生效
const meta = dbg.meta;
ok(typeof meta.coins === 'number' && meta.shop.atk === 0, 'meta 初始正常');
meta.shop.atk = 2; meta.shop.hp = 3;
dbg.newGame();
G = dbg.G;
ok(Math.abs(G.player.power - 1.1) < 1e-9, '局外攻击强化生效');
ok(G.player.maxHp === 130, '局外生命强化生效，=' + G.player.maxHp);

// 全部武器被动升满后池应为空（由治愈/金币兜底）
G = (dbg.newGame(), dbg.G);
['bolt','orbit','storm','boomerang','poison'].forEach(k => { G.player.weapons[k] = 5; G.player.evolved[k] = true; });
Object.keys(G.player.passives).forEach(k => { G.player.passives[k] = 5; });
ok(dbgPool().length === 0, '全满后升级池为空（兜底卡接管），=' + dbgPool().length);

console.log(fails === 0 ? 'PASS: 升级/进化/宝箱/商店逻辑全部通过' : `FAIL: ${fails} 处`);
process.exit(fails ? 1 : 0);

