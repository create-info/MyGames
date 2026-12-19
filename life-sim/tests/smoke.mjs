import { createEnv, runLife, runPolicyExperiment, wealthScore, wellbeing, createWorld, stepYear, mulberry32 } from '../game/engine.js';

const a = runLife(12345);
const b = runLife(12345);
console.log('determinism:', a.age === b.age && a.country.id === b.country.id && a.edu === b.edu);
console.log('sample:', a.country.en, 'age', a.age, 'edu', a.edu.toFixed(1), 'wealth', wealthScore(a).toFixed(1), 'score', wellbeing(a).toFixed(1));

const env = createEnv(777);
let obs = env.reset(777), steps = 0;
while (!obs.alive === false && steps < 120) {
  const r = env.step(obs.actionMask[0] ? 0 : null);
  obs = r.observation; steps++;
  if (r.terminated) break;
}
console.log('env steps:', steps, 'final age:', obs.age, 'alive:', obs.alive);

const worlds = Array.from({ length: 2000 }, (_, i) => runLife(1000 + i * 7919));
const avg = worlds.reduce((s, l) => s + l.age, 0) / worlds.length;
console.log('mean lifespan over 2000:', avg.toFixed(1));

const lab = runPolicyExperiment(20261208, 1000, { healthcare: true, education: true, insurance: true });
console.log('policy lab:', JSON.stringify(lab));

const w = createWorld(42);
const rng = mulberry32(99);
stepYear(w.lives[0], rng, 0);
console.log('world lives:', w.lives.length, 'player age:', w.lives[0].age);

const { CHALLENGES, evaluateChallenge } = await import('../game/challenges.js');
const life = runLife(999);
const results = CHALLENGES.map(c => evaluateChallenge(c.id, life, wellbeing(life)));
console.log('challenges:', CHALLENGES.length, 'evaluated:', results.length, 'bilingual targets:', results.filter(r => r.target && r.target.zh && r.target.en).length);

const { createLife, legacyOf } = await import('../game/engine.js');
const l1 = runLife(424242);
const legacy = legacyOf(l1);
const plain = createLife(987654);
const inherited = createLife(987654, undefined, legacy);
console.log('legacy effect: family', plain.family.toFixed(2), '->',inherited.family.toFixed(2), 'edu', plain.edu, '->', inherited.edu.toFixed(1));

const { createLife: cl } = await import('../game/engine.js');
const nowEra = cl(111, undefined, null, 'now');
const pastEra = cl(111, undefined, null, 'past');
const futureEra = cl(111, undefined, null, 'future');
console.log('era gdp:', nowEra.country.gdp, pastEra.country.gdp, futureEra.country.gdp);
