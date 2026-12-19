// Life Odds — 挑战 / 目标系统
import { wealthScore } from './engine.js';

export const CHALLENGES = [
  {
    id: 'free',
    zh: { name: '自由人生', desc: '没有目标，看看命运给你什么。' },
    en: { name: 'Free life', desc: 'No goal. See what fate gives you.' },
    test: () => null
  },
  {
    id: 'longevity',
    zh: { name: '长寿挑战', desc: '活到 80 岁。' },
    en: { name: 'Longevity', desc: 'Reach age 80.' },
    test: (life) => ({ pass: life.age >= 80, target: { zh: '80 岁', en: 'age 80' } })
  },
  {
    id: 'wealth',
    zh: { name: '财富挑战', desc: '财富得分达到 70。' },
    en: { name: 'Wealth', desc: 'Reach a wealth score of 70.' },
    test: (life) => ({ pass: wealthScore(life) >= 70, target: { zh: '70 分', en: '70' } })
  },
  {
    id: 'happiness',
    zh: { name: '幸福挑战', desc: '人生评分达到 80。' },
    en: { name: 'Happiness', desc: 'Reach a life score of 80.' },
    test: (life, score) => ({ pass: score >= 80, target: { zh: '80 分', en: '80' } })
  },
  {
    id: 'education',
    zh: { name: '教育挑战', desc: '受教育年限达到 12 年。' },
    en: { name: 'Education', desc: 'Complete 12 years of schooling.' },
    test: (life) => ({ pass: life.edu >= 12, target: { zh: '12 年', en: '12 years' } })
  },
  {
    id: 'adversity',
    zh: { name: '逆境挑战', desc: '出生在人均 GDP 低于 $5,000 的国家，人生评分仍达到 70。' },
    en: { name: 'Against the odds', desc: 'Born in a country under $5,000 GDP per capita, yet score 70+.' },
    test: (life, score) => ({ pass: life.country.gdp < 5000 && score >= 70, target: { zh: '评分 70', en: 'score 70' } })
  },
  {
    id: 'balance',
    zh: { name: '平衡挑战', desc: '六个维度全部达到 50 以上。' },
    en: { name: 'Balance', desc: 'Score above 50 on all six dimensions.' },
    test: (life) => {
      const vals = [life.health, Math.min(100, life.edu / 15 * 100), wealthScore(life), life.relations, life.mental, life.status];
      return { pass: vals.every(v => v >= 50), target: { zh: '六维 ≥ 50', en: 'all six ≥ 50' } };
    }
  }
];

export function getChallenge(id) {
  return CHALLENGES.find(c => c.id === id) || CHALLENGES[0];
}

export function evaluateChallenge(id, life, score) {
  const challenge = getChallenge(id);
  const result = challenge.test(life, score);
  return result ? { ...result, challenge } : { challenge, pass: null, target: null };
}

const KEY = 'lifeodds.bests';
export function loadBests() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
}
export function saveBest(id, score) {
  const bests = loadBests();
  if (bests[id] === undefined || score > bests[id]) {
    bests[id] = Math.round(score);
    try { localStorage.setItem(KEY, JSON.stringify(bests)); } catch { /* ignore */ }
  }
  return bests;
}
