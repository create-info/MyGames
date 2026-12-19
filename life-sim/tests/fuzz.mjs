// 模糊测试：跨 seed / 时代 / 政策 / 传承组合检查不变量与确定性。
import {
  runLife, createLife, createWorld, wellbeing, wealthScore,
  legacyOf, occupationOf, macroOf
} from '../game/engine.js';
import { ERAS } from '../game/data.js';

let checked = 0;
const problems = [];
const finite = (v, name, id) => {
  if (!Number.isFinite(v)) problems.push(`${id}: ${name} not finite (${v})`);
};
const inRange = (v, lo, hi, name, id) => {
  if (v < lo || v > hi) problems.push(`${id}: ${name}=${v} outside [${lo},${hi}]`);
};

const policies = [
  { healthcare: false, education: false, insurance: false },
  { healthcare: true, education: false, insurance: false },
  { healthcare: true, education: true, insurance: true }
];

for (let i = 0; i < 3000; i++) {
  const seed = 1000 + i * 7919;
  const era = ERAS[i % ERAS.length].id;
  const policy = policies[i % policies.length];
  const legacy = i % 3 === 0 ? legacyOf(runLife(seed + 7, policy, undefined, era)) : null;
  const life = runLife(seed, policy, undefined, era);
  checked++;

  finite(life.age, 'age', seed);
  inRange(life.age, 0, 105, 'age', seed);
  for (const k of ['health', 'relations', 'mental', 'status']) {
    finite(life[k], k, seed); inRange(life[k], 0, 100, k, seed);
  }
  finite(life.edu, 'edu', seed); inRange(life.edu, 0, 22, 'edu', seed);
  finite(life.wealth, 'wealth', seed); inRange(life.wealth, 0, Infinity, 'wealth', seed);
  finite(life.debt, 'debt', seed); inRange(life.debt, 0, Infinity, 'debt', seed);
  finite(wellbeing(life), 'wellbeing', seed); inRange(wellbeing(life), 0, 100, 'wellbeing', seed);
  finite(wealthScore(life), 'wealthScore', seed);
  if (!occupationOf(life)?.zh) problems.push(`${seed}: no occupation`);
  if (life.conditions.some(c => typeof c !== 'string')) problems.push(`${seed}: bad condition`);
}

// 确定性：同 seed 同参数两次结果必须完全一致
for (let i = 0; i < 200; i++) {
  const seed = 500000 + i * 37;
  const a = runLife(seed, policies[i % 3], undefined, ERAS[i % 3].id);
  const b = runLife(seed, policies[i % 3], undefined, ERAS[i % 3].id);
  const snap = (l) => JSON.stringify([l.age, l.health, l.edu, +l.wealth.toFixed(6), l.conditions.slice().sort(), l.rarity, l.trait.id]);
  if (snap(a) !== snap(b)) problems.push(`${seed}: non-deterministic`);
}

// 世界：四条对照人生必须从零起点，玩家才继承
const w = createWorld(4242, policies[0], 5, { edu: 15, wealthScore: 90, health: 80, relations: 80, conditions: [] }, 'future');
if (w.lives[0].edu <= 0) problems.push('world: player did not inherit education');
if (w.lives.slice(1).some(l => l.edu > 0)) problems.push('world: control lives inherited education');

console.log(`fuzz: checked ${checked} lives + 200 determinism pairs`);
if (problems.length) {
  console.error(`FAIL ${problems.length} problems:`);
  console.error(problems.slice(0, 20).join('\n'));
  process.exit(1);
}
console.log('PASS: no NaN, no range violations, deterministic, inheritance isolated');
