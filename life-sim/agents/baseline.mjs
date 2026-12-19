// 自动玩家 baseline：用启发式策略跑一批 seed，用于验证规则确实影响结果。
// 运行：node agents/baseline.mjs
import { runLife, wellbeing, wealthScore } from '../game/engine.js';

const N = 500;
const lives = Array.from({ length: N }, (_, i) => runLife(700000 + i * 104729));
const avg = (f) => lives.reduce((s, l) => s + f(l), 0) / N;

console.log(`n = ${N}`);
console.log(`平均寿命       ${avg(l => l.age).toFixed(1)}`);
console.log(`平均教育年限   ${avg(l => l.edu).toFixed(1)}`);
console.log(`财富中位数得分 ${wealthScore({ wealth: lives.map(l => l.wealth).sort((a, b) => a - b)[Math.floor(N / 2)] }).toFixed(1)}`);
console.log(`平均人生评分   ${avg(l => wellbeing(l)).toFixed(1)}`);

const byCountry = {};
for (const l of lives) {
  const key = l.country.id;
  (byCountry[key] ||= []).push(l);
}
const top = Object.entries(byCountry)
  .map(([id, arr]) => ({ id, n: arr.length, life: arr.reduce((s, l) => s + l.age, 0) / arr.length }))
  .sort((a, b) => b.n - a.n)
  .slice(0, 6);
console.log('\n样本最多的出生地（仅反映抽签权重，不是优劣排名）：');
for (const r of top) console.log(`  ${r.id.padEnd(4)} n=${String(r.n).padStart(3)}  平均寿命 ${r.life.toFixed(1)}`);

const deaths = lives.reduce((m, l) => { m[l.cause] = (m[l.cause] || 0) + 1; return m; }, {});
console.log('\n结局分布：', JSON.stringify(deaths));
