// Life Odds — 确定性模拟核心
// 同一 seed + 同一政策 => 完全相同的结局。所有概率来自 data.js 的简化统计样本。

import { COUNTRIES, EVENTS, KNOWLEDGE_CARDS, TRAITS, RARITY, ERAS } from './data.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const KEYS = ['health', 'edu', 'wealth', 'relations', 'mental', 'status'];

export function pickCountry(rng) {
  const total = COUNTRIES.reduce((s, c) => s + c.weight, 0);
  let r = rng() * total;
  for (const c of COUNTRIES) {
    r -= c.weight;
    if (r <= 0) return c;
  }
  return COUNTRIES[COUNTRIES.length - 1];
}

export const DEFAULT_POLICY = { healthcare: false, education: false, insurance: false };

export function createLife(seed, policy = DEFAULT_POLICY, legacy = null, eraId = 'now') {
  const rng = mulberry32(seed);
  const era = ERAS.find(e => e.id === eraId) || ERAS[0];
  const baseCountry = pickCountry(rng);
  const country = {
    ...baseCountry,
    gdp: Math.round(baseCountry.gdp * era.mod.gdp),
    life: clamp(baseCountry.life + era.mod.life, 35, 95),
    edu: clamp(baseCountry.edu + era.mod.edu, 0, 18),
    gini: clamp(baseCountry.gini + era.mod.gini, 10, 80)
  };
  const familyRaw = rng(); // 家庭经济位置 0-1
  // 代际传递：上一代的财富与教育部分转化为这一代的起点，但不能完全决定
  const family = legacy ? clamp(familyRaw * 0.65 + (legacy.wealthScore || 50) / 100 * 0.35, 0, 1) : familyRaw;
  const gender = rng() < 0.51 ? 'f' : 'm';
  const baseline = country.life;
  const life = {
    seed,
    country,
    family,
    gender,
    age: 0,
    alive: true,
    cause: null,
    health: clamp(58 + family * 22 - (70 - baseline) * 0.28 + (legacy ? ((legacy.health || 60) - 60) * 0.12 : 0)),
    edu: legacy ? Math.min(3, (legacy.edu || 0) * 0.18) : 0,
    wealth: family * 6,
    relations: clamp(38 + family * 18),
    mental: clamp(48 + family * 16),
    status: clamp(16 + family * 24),
    enrolled: false,
    ruleHits: {},
    flags: {},
    log: [],
    choices: [],
    policy: { ...policy },
    era: era.id,
    eraMods: era.mod,
    legacy: legacy || null,
    // 深层状态：健康资本、技能、社会资本、债务、慢性病
    conditions: [],
    skills: { general: 0, technical: 0, social: 0 },
    occupation: null,
    debt: 0,
    savingsRate: 0.18,
    socialCapital: legacy ? clamp((legacy.relations || 50) * 0.1) : 0,
    macroMemory: []
  };
  if (legacy && (legacy.conditions || []).length && rng() < 0.25) life.conditions.push('家族病史');
  // 开局天赋
  const trait = TRAITS[Math.floor(rng() * TRAITS.length)];
  for (const [k, v] of Object.entries(trait.delta)) life[k] = clamp(life[k] + v, 0, k === 'edu' ? 22 : 100);
  life.trait = trait;
  // 稀有度：出生国越少见、家庭越富裕，抽签越稀有
  let tier = country.weight < .5 ? 'SSR' : country.weight < 2 ? 'SR' : country.weight < 6 ? 'R' : 'N';
  if (family >= .9 && tier !== 'SSR') tier = tier === 'SR' ? 'SSR' : tier === 'R' ? 'SR' : 'R';
  life.rarity = tier;
  life.rarityInfo = RARITY[tier];
  life.enrolled = rng() < (0.42 + family * 0.4 + country.edu / 30) + (policy.education ? 0.18 : 0);
  life.log.push({ age: 0, text: `出生：${era.zh.name} · ${country.zh} · ${tier} · ${trait.zh.name} · 家庭 P${Math.round(family * 100)}`, rule: 'K1' });
  if (legacy) life.log.push({ age: 0, text: `继承上一代：教育 +${life.edu.toFixed(1)} 年 · 家庭起点 P${Math.round(family * 100)}`, rule: 'K3' });
  return life;
}

// Weibull 形状 k=6，中位数约等于国家预期寿命；额外加入婴儿死亡率与政策修正。
export function mortalityHazard(life) {
  const { age, country } = life;
  const k = 6;
  const scale = country.life / Math.pow(Math.log(2), 1 / k);
  let h = (k / scale) * Math.pow(Math.max(age, 0.01) / scale, k - 1);
  if (age < 1) h += 0.008 * Math.max(0, (72 - country.life) / 20);
  if (life.health < 45) h *= 1 + (45 - life.health) / 28;
  if (life.mental < 25) h *= 1.15;
  // 慢性病累积：每一种都提高死亡风险，且有医疗时衰减
  const conditionLoad = life.conditions?.length || 0;
  if (conditionLoad) h *= 1 + conditionLoad * (life.policy.healthcare ? 0.12 : 0.24);
  if (life.debt > 20) h *= 1 + Math.min(0.3, (life.debt - 20) / 120);
  if (life.policy.healthcare) h *= 0.74;
  if (life.policy.insurance) h *= 0.92;
  return clamp(h, 0, 0.85);
}

function policySuccess(life, event, baseP) {
  let p = baseP;
  if (life.policy.education && event.rule === 'K3') p += 0.12;
  if (life.policy.healthcare && event.rule === 'K5') p += 0.16;
  if (life.policy.insurance && event.rule === 'K6') p += 0.1;
  // 家庭资源与教育提高好结果的概率，但不能保证
  p += (life.family - 0.5) * 0.12 + (life.edu / 20) * 0.1;
  return clamp(p, 0.05, 0.95);
}

function applyDelta(life, delta, success, flags) {
  if (flags) {
    Object.assign(life.flags, flags);
    const CONDITION_MAP = { malnutrition: '发育迟缓', chronic: '慢性病', smoker: '呼吸系统疾病', injury: '旧伤' };
    for (const [flag, label] of Object.entries(CONDITION_MAP)) {
      if (flags[flag] && !life.conditions.includes(label)) life.conditions.push(label);
    }
    if (flags.nourished) life.conditions = life.conditions.filter(c => c !== '发育迟缓');
    if (flags.vaccinated && !life.flags._vaccinated) life.flags._vaccinated = true;
    // 人脉与技能也会随事件积累
    life.socialCapital = clamp(life.socialCapital + (flags.network ? 8 : 0));
    if (flags.skill) life.skills.technical = clamp(life.skills.technical + 2);
  }
  for (const key of KEYS) {
    if (!delta[key]) continue;
    const d = delta[key];
    let amount = success ? d : (d > 0 ? d * 0.15 : d * 1.5);
    if (key === 'edu' && d > 0) amount *= 0.32;
    if (key === 'edu' && life.policy.education && d > 0) amount *= 1.25;
    if (key === 'wealth' && life.policy.insurance && d < 0) amount *= 0.4;
    if (key === 'wealth' && life.policy.healthcare && d < 0) amount *= 0.75;
    life[key] = clamp(life[key] + amount, 0, key === 'edu' ? 22 : 100);
  }
  // 花光后进入债务，债务持续产生压力
  if (life.wealth < 0) { life.debt += -life.wealth; life.wealth = 0; }
}

// 宏观周期：同一 seed 同一年对所有人生一致，制造系统性风险与时代红利。
export function macroOf(seed, year, disasterBias = 0) {
  const r = mulberry32((seed ^ Math.imul(year, 2654435761)) >>> 0)() - disasterBias;
  if (r < 0.07) return { id: 'recession', factor: 0.68, zh: '经济衰退', en: 'Recession' };
  if (r < 0.14) return { id: 'boom', factor: 1.28, zh: '繁荣期', en: 'Boom' };
  if (r < 0.18) return { id: 'pandemic', factor: 0.78, zh: '大流行', en: 'Pandemic' };
  return { id: 'normal', factor: 1, zh: '', en: '' };
}

const OCCUPATIONS = [
  { min: 0, zh: '临时工', en: 'Casual labourer', skill: 'general' },
  { min: 8, zh: '服务业员工', en: 'Service worker', skill: 'general' },
  { min: 14, zh: '技术工人', en: 'Skilled tradesperson', skill: 'technical' },
  { min: 18, zh: '专业人士', en: 'Professional', skill: 'technical' },
  { min: 22, zh: '管理者', en: 'Manager', skill: 'social' }
];

export function occupationOf(life) {
  const score = life.edu * 0.9 + life.skills.technical * 0.8 + life.skills.social * 0.5 + life.status * 0.04;
  let result = OCCUPATIONS[0];
  for (const o of OCCUPATIONS) if (score >= o.min) result = o;
  return result;
}

export function annualIncome(life, macroFactor = 1) {
  const gdpFactor = life.country.gdp / 10000;
  const occ = occupationOf(life);
  const human = 0.5 + life.edu * 0.28 + life.skills.technical * 0.34 +
    life.skills.social * 0.16 + life.socialCapital / 350 + (life.status / 100) * 0.85 +
    (life.eraMods?.tech || 0) * 0.02;
  const healthPenalty = life.conditions.length ? 1 - Math.min(0.35, life.conditions.length * 0.07) : 1;
  return Math.max(0, gdpFactor * human * healthPenalty * macroFactor * (0.7 + life.family * 0.55));
}

export function wealthScore(life) {
  return clamp(Math.log10(1 + Math.max(0, life.wealth)) * 27);
}

export function wellbeing(life) {
  const eduScore = clamp(life.edu / 15 * 100);
  const w = wealthScore(life);
  const base = life.health * 0.15 + eduScore * 0.11 + w * 0.15 +
    life.relations * 0.13 + life.mental * 0.15 + life.status * 0.11;
  const penalty = (life.conditions?.length || 0) * 1.8 + Math.min(8, (life.debt || 0) / 12);
  return clamp(base + Math.min(6, life.age * 0.08) - penalty);
}

export function eventForAge(age, life = null) {
  const pool = EVENTS.filter(e => e.age === age && (!e.when || !life || e.when(life)));
  return pool;
}

function pickEvent(pool, rng) {
  if (!pool.length) return null;
  const weights = pool.map(e => e.weight || 1);
  let r = rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function autoChoose(life, event, rng) {
  // 简单启发式：按选项好结果概率与正向收益挑选，模拟「认真但不完美」的玩家。
  let best = 0, bestScore = -Infinity;
  event.zh.options.forEach((opt, i) => {
    const positives = KEYS.reduce((s, k) => s + Math.max(0, opt.delta[k] || 0), 0);
    const negatives = KEYS.reduce((s, k) => s + Math.max(0, -(opt.delta[k] || 0)), 0);
    const score = opt.p * positives - (1 - opt.p) * negatives * 0.6 + rng() * 3;
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return best;
}

// 推进一年。choiceIndex 为 null 时表示自动决策。返回本年的事件与日志。
export function stepYear(life, rng, choiceIndex = null, forcedEvent = null) {
  if (!life.alive) return { event: null, log: null, died: false };
  life.age += 1;
  const age = life.age;

  // 宏观周期：所有人生共享同一条经济时间线
  const macro = macroOf(life.seed, age, life.eraMods?.disaster || 0);
  life.macroMemory.push(macro.id);
  if (macro.id !== 'normal' && age % 5 === 0) {
    life.log.push({ age, text: `${macro.zh}：收入环境变化`, rule: 'K7' });
  }

  // 教育：年限 × 质量，质量由国别资源与政策决定
  const schoolYears = 6 + Math.min(14, Math.round(life.country.edu));
  if (life.enrolled && age > 6 && age <= schoolYears) {
    const rate = life.policy.education ? 1.0 : 0.8;
    const quality = 0.7 + life.country.edu / 20 + (life.policy.education ? 0.2 : 0);
    life.edu = clamp(life.edu + rate * quality, 0, 22);
    life.skills.general = clamp(life.skills.general + rate * quality * 0.35);
  }

  if (age >= 18 && age < 66) {
    const occ = occupationOf(life);
    life.occupation = occ;
    life.wealth += annualIncome(life, macro.factor);
    life.skills[occ.skill] = clamp(life.skills[occ.skill] + 0.22 + life.edu * 0.01);
    // AI 时代：通用技能加速折旧，技术技能更值钱
    if ((life.eraMods?.tech || 0) > 0) life.skills.general = clamp(life.skills.general - 0.05);
    life.socialCapital = clamp(life.socialCapital + 0.25 + life.relations * 0.01);
    // 消费随家庭、年龄、疾病上升；衰退期更贵
    const consumption = 0.35 + life.family * 0.45 + (age > 22 ? 0.25 : 0) + life.conditions.length * 0.08;
    const expense = consumption * (macro.id === 'recession' ? 1.15 : 1);
    if (life.wealth >= expense) life.wealth -= expense;
    else { life.debt += (expense - life.wealth) * 0.6; life.wealth = 0; }
    if (life.debt > 0) life.debt *= 1.03;
    life.status = clamp(life.status + 0.25 + life.edu * 0.015 + life.skills.technical * 0.01);
  } else if (age < 18) {
    life.wealth = Math.max(0, life.wealth - 0.3);
  } else {
    // 退休：养老金由制度决定
    const pension = (life.policy.insurance ? 1.5 : life.policy.healthcare ? 1.0 : 0.5) * (life.country.gdp / 30000);
    life.wealth += pension;
    life.wealth = Math.max(0, life.wealth - 0.7);
  }

  // 健康：年龄 + 慢性病累积
  life.health = clamp(life.health - (age > 55 ? 0.3 + (age - 55) * 0.022 : 0.1) - life.conditions.length * 0.13);
  life.mental = clamp(life.mental + life.relations * 0.006 - (life.debt > 10 ? 0.25 : 0) - (age > 60 ? 0.08 : 0));
  // 中年起，健康差会转化为慢性病；有医疗时变成「已管理」
  if (age >= 45 && age % 7 === 0 && life.health < 58 && life.conditions.length < 4) {
    const label = life.policy.healthcare ? '已管理的慢性病' : '未治疗的慢性病';
    if (!life.conditions.includes(label)) life.conditions.push(label);
  }

  const events = eventForAge(age, life);
  let event = null, record = null;
  if (events.length) {
    event = forcedEvent && events.includes(forcedEvent) ? forcedEvent : pickEvent(events, rng);
    const choice = choiceIndex == null ? autoChoose(life, event, rng) : choiceIndex;
    const opt = event.zh.options[choice] || event.zh.options[0];
    const p = policySuccess(life, event, opt.p);
    const success = rng() < p;
    applyDelta(life, opt.delta, success, opt.flags);
    life.ruleHits[event.rule] = (life.ruleHits[event.rule] || 0) + 2;
    life.ruleHits[event.mechanism] = (life.ruleHits[event.mechanism] || 0) + 1;
    record = {
      age,
      eventId: event.id,
      title: event.zh.title,
      option: opt.label,
      success,
      note: opt.note,
      deltas: opt.delta,
      rule: event.rule
    };
    life.choices.push(record);
    life.log.push({ age, text: `${event.zh.title}：${opt.label} → ${success ? '如愿' : '事与愿违'}`, rule: event.rule });
  }

  // 死亡判定
  const h = mortalityHazard(life);
  if (rng() < h) {
    life.alive = false;
    life.cause = age < 5 ? 'infant' : age > 70 ? 'old-age' : 'shock';
    life.log.push({ age, text: '人生结束。', rule: 'K2' });
  }
  return { event, record, log: record, died: !life.alive };
}

export function runLife(seed, policy = DEFAULT_POLICY, maxAge = 105) {
  const life = createLife(seed, policy);
  const rng = mulberry32(seed ^ 0x9e3779b9);
  while (life.alive && life.age < maxAge) stepYear(life, rng, null);
  return life;
}

export function createWorld(seed, policy = DEFAULT_POLICY, count = 5, legacy = null, eraId = 'now') {
  const rng = mulberry32(seed ^ 0x5bf03635);
  const lives = [];
  for (let i = 0; i < count; i++) {
    // 只有玩家继承上一代，四条对照人生始终从零开始，保持对照意义
    lives.push(createLife(seed + i * 7919, policy, i === 0 ? legacy : null, eraId));
  }
  return { seed, rng, lives, player: 0 };
}

// 把一局人生压缩成可继承的家族档案
export function legacyOf(life) {
  return {
    edu: life.edu,
    health: life.health,
    relations: life.relations,
    wealthScore: wealthScore(life),
    conditions: [...life.conditions],
    generations: (life.legacy?.generations || 0) + 1
  };
}

export function topRules(life, n = 3) {
  return Object.entries(life.ruleHits)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([id]) => KNOWLEDGE_CARDS.find(k => k.id === id))
    .filter(Boolean);
}

const median = (arr) => {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] || 0;
};
const mean = (arr) => arr.reduce((a, b) => a + b, 0) / (arr.length || 1);

// 政策实验室：同一批 seed，跑两次，只改变一个制度变量。
export function runPolicyExperiment(baseSeed, n, policy) {
  const base = [], changed = [];
  for (let i = 0; i < n; i++) {
    const seed = baseSeed + i * 104729;
    const a = runLife(seed, DEFAULT_POLICY);
    const b = runLife(seed, policy);
    base.push(a); changed.push(b);
  }
  const summarise = (lives) => ({
    life: +mean(lives.map(l => l.age)).toFixed(1),
    edu: +mean(lives.map(l => l.edu)).toFixed(1),
    wealth: +median(lives.map(l => wealthScore(l))).toFixed(1),
    wellbeing: +mean(lives.map(l => wellbeing(l))).toFixed(1)
  });
  return { base: summarise(base), changed: summarise(changed), n };
}

// Agent API：与 Game-Anything 的 reset/step 契约保持一致。
export function createEnv(seed = 1, policy = DEFAULT_POLICY) {
  let life = createLife(seed, policy);
  let rng = mulberry32(seed ^ 0x9e3779b9);
  return {
    reset(s = seed, p = policy) {
      life = createLife(s, p);
      rng = mulberry32(s ^ 0x9e3779b9);
      return this.observe();
    },
    observe() {
      return {
        age: life.age, country: life.country.id, health: +life.health.toFixed(2),
        education: +life.edu.toFixed(2), wealth: +life.wealth.toFixed(2),
        relations: +life.relations.toFixed(2), mental: +life.mental.toFixed(2),
        status: +life.status.toFixed(2), alive: life.alive,
        actionMask: life.alive && eventForAge(life.age + 1, life).length ? [1, 1] : [0, 0]
      };
    },
    step(action = null) {
      const result = stepYear(life, rng, action);
      return { observation: this.observe(), reward: wellbeing(life), terminated: !life.alive, info: result };
    },
    get life() { return life; }
  };
}
