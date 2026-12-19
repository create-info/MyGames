// Life Odds — 数据层
// 所有数值为公开统计的简化样本，用于教学模拟，不用于精确预测。
// 来源见 design/knowledge.json 与 README.md。

export const COUNTRIES = [
  { id: 'IN', zh: '印度', en: 'India', flag: '🇮🇳', weight: 17.5, life: 72.0, edu: 6.5, gini: 35.7, uhc: 61, gdp: 2500, protect: 20 },
  { id: 'CN', zh: '中国', en: 'China', flag: '🇨🇳', weight: 11.0, life: 78.6, edu: 8.1, gini: 38.5, uhc: 78, gdp: 12700, protect: 65 },
  { id: 'NG', zh: '尼日利亚', en: 'Nigeria', flag: '🇳🇬', weight: 7.4, life: 52.7, edu: 6.5, gini: 35.1, uhc: 35, gdp: 2200, protect: 15 },
  { id: 'PK', zh: '巴基斯坦', en: 'Pakistan', flag: '🇵🇰', weight: 5.6, life: 67.0, edu: 4.3, gini: 29.6, uhc: 45, gdp: 1500, protect: 12 },
  { id: 'ID', zh: '印度尼西亚', en: 'Indonesia', flag: '🇮🇩', weight: 4.2, life: 71.5, edu: 7.4, gini: 37.9, uhc: 68, gdp: 4300, protect: 40 },
  { id: 'ET', zh: '埃塞俄比亚', en: 'Ethiopia', flag: '🇪🇹', weight: 3.3, life: 67.0, edu: 3.0, gini: 35.0, uhc: 40, gdp: 1000, protect: 15 },
  { id: 'BD', zh: '孟加拉国', en: 'Bangladesh', flag: '🇧🇩', weight: 3.0, life: 72.6, edu: 6.4, gini: 33.4, uhc: 55, gdp: 2600, protect: 25 },
  { id: 'CD', zh: '刚果（金）', en: 'DR Congo', flag: '🇨🇩', weight: 2.7, life: 60.0, edu: 4.0, gini: 44.0, uhc: 32, gdp: 700, protect: 10 },
  { id: 'BR', zh: '巴西', en: 'Brazil', flag: '🇧🇷', weight: 2.5, life: 75.9, edu: 8.0, gini: 52.0, uhc: 76, gdp: 8200, protect: 55 },
  { id: 'EG', zh: '埃及', en: 'Egypt', flag: '🇪🇬', weight: 2.2, life: 72.0, edu: 6.7, gini: 31.5, uhc: 62, gdp: 3600, protect: 25 },
  { id: 'MX', zh: '墨西哥', en: 'Mexico', flag: '🇲🇽', weight: 1.9, life: 75.1, edu: 8.5, gini: 45.0, uhc: 70, gdp: 10000, protect: 40 },
  { id: 'RU', zh: '俄罗斯', en: 'Russia', flag: '🇷🇺', weight: 1.8, life: 73.4, edu: 8.8, gini: 36.0, uhc: 78, gdp: 12000, protect: 55 },
  { id: 'TR', zh: '土耳其', en: 'Türkiye', flag: '🇹🇷', weight: 1.3, life: 75.5, edu: 8.0, gini: 41.0, uhc: 75, gdp: 10500, protect: 45 },
  { id: 'IR', zh: '伊朗', en: 'Iran', flag: '🇮🇷', weight: 1.2, life: 74.0, edu: 8.0, gini: 40.0, uhc: 72, gdp: 4500, protect: 35 },
  { id: 'ZA', zh: '南非', en: 'South Africa', flag: '🇿🇦', weight: 1.1, life: 65.3, edu: 7.0, gini: 63.0, uhc: 62, gdp: 6200, protect: 30 },
  { id: 'US', zh: '美国', en: 'United States', flag: '🇺🇸', weight: 0.9, life: 77.5, edu: 9.1, gini: 41.3, uhc: 88, gdp: 65000, protect: 50 },
  { id: 'JP', zh: '日本', en: 'Japan', flag: '🇯🇵', weight: 0.7, life: 84.6, edu: 9.2, gini: 32.9, uhc: 92, gdp: 34000, protect: 70 },
  { id: 'DE', zh: '德国', en: 'Germany', flag: '🇩🇪', weight: 0.7, life: 81.2, edu: 9.3, gini: 31.7, uhc: 92, gdp: 48000, protect: 80 },
  { id: 'GB', zh: '英国', en: 'United Kingdom', flag: '🇬🇧', weight: 0.7, life: 80.4, edu: 9.1, gini: 35.0, uhc: 90, gdp: 42000, protect: 75 },
  { id: 'FR', zh: '法国', en: 'France', flag: '🇫🇷', weight: 0.6, life: 82.2, edu: 9.0, gini: 31.5, uhc: 91, gdp: 40000, protect: 78 },
  { id: 'OT', zh: '其他地区', en: 'Rest of world', flag: '🌍', weight: 29.7, life: 70.0, edu: 6.5, gini: 40.0, uhc: 58, gdp: 5000, protect: 30 }
];

// 允许在运行时替换为 scripts/fetch-data.mjs 生成的真实 API 快照。
export function setCountries(list) {
  if (!Array.isArray(list) || !list.length) return;
  COUNTRIES.splice(0, COUNTRIES.length, ...list);
}

// 每个事件：age 触发年龄；options 的 delta 是确定性效果，p 是好的结果概率修正。
export { EVENTS } from './events-final.js';

export const KNOWLEDGE_CARDS = [
  {
    id: 'K1',
    zh: { title: '出生地是抽签', body: '全球每年新生儿中，约七分之一出生在印度。你无法选择出生地，但你的国家的预期寿命、教育年限和医疗覆盖，会持续影响你一生。', data: '印度约占全球年出生人口的 17%' },
    en: { title: 'Birthplace is a lottery', body: 'About one in seven births happens in India. You cannot choose where you are born, but your country’s life expectancy, schooling and health coverage shape every later year.', data: 'India ≈ 17% of annual births globally' }
  },
  {
    id: 'K2',
    zh: { title: '早夭风险并不均匀', body: '预期寿命是国家层面的平均数。婴儿死亡率和慢性病风险随年龄非线性上升，因此「活到 80 岁」对不同人不是同一件事。', data: '各国预期寿命跨度约 52–85 岁' },
    en: { title: 'Early death is not evenly distributed', body: 'Life expectancy is a population average. Infant mortality and chronic disease rise non-linearly with age, so “living to 80” is not the same event for everyone.', data: 'National life expectancy spans roughly 52–85 years' }
  },
  {
    id: 'K3',
    zh: { title: '教育的复利', body: '教育年限受家庭资源与公共教育投入影响，并继续影响成年后的收入和健康。这是一条跨越几十年的因果链，而不是只在学校里生效。', data: '全球平均受教育年限约 6–7 年，高收入国家约 9 年以上' },
    en: { title: 'The compound interest of education', body: 'Years of schooling depend on family resources and public investment, then keep affecting adult income and health. It is a decades-long causal chain.', data: 'Global mean schooling ≈ 6–7 years; high-income countries 9+' }
  },
  {
    id: 'K4',
    zh: { title: '平均数会骗人', body: '每个国家内部收入都不平等。基尼系数越高，平均数越不能代表你的位置。同一国家里，收入可以相差一个数量级。', data: '基尼系数：0 为完全平等，100 为完全不平等' },
    en: { title: 'The average lies', body: 'Income is unequal within every country. The higher the Gini index, the less the mean tells you about your own position.', data: 'Gini: 0 = perfect equality, 100 = maximum inequality' }
  },
  {
    id: 'K5',
    zh: { title: '同一种病，不同结局', body: '医疗可及性决定了疾病是否被及时发现、是否负担得起治疗。它把抽象的概率改写为具体的结果。', data: 'WHO 全民健康覆盖服务指数：约 32–92' },
    en: { title: 'Same illness, different outcome', body: 'Healthcare access decides whether a disease is caught early and whether treatment is affordable. It turns abstract probabilities into concrete outcomes.', data: 'WHO UHC service coverage index ≈ 32–92' }
  },
  {
    id: 'K6',
    zh: { title: '制度是隐形的状态栏', body: '全民医疗、义务教育和社会保障不改变你的努力，却改变努力的回报和坏运气的代价。在政策实验室里，你可以亲手验证这一点。', data: '反事实实验：同一批 seed，切换制度变量后看分布变化' },
    en: { title: 'Institutions are a hidden status bar', body: 'Universal healthcare, schooling and social insurance do not change your effort, but they change its return and the cost of bad luck. Test it in the policy lab.', data: 'Counterfactual: same seeds, switch one policy, compare distributions' }
  },
  {
    id: 'K7',
    zh: { title: '好决策也可能坏结果', body: '选择改变的是概率分布，不是结果本身。用结果反推决策质量，是最常见的推理错误之一。', data: '决策质量 ≠ 结果质量' },
    en: { title: 'Good decisions can end badly', body: 'A choice shifts a probability distribution, not the outcome. Judging decision quality by the result is one of the most common reasoning errors.', data: 'Decision quality ≠ outcome quality' }
  },
  {
    id: 'K8',
    zh: { title: '幸存者偏差', body: '我们只能看到活到某个年龄的人。用幸存者的平均去描述整个人群，会系统性高估「正常人生」。', data: '只看幸存者，会低估风险' },
    en: { title: 'Survivorship bias', body: 'We only observe those who reached a given age. Averaging over survivors systematically overstates the “normal life”.', data: 'Looking only at survivors understates risk' }
  }
];

export const POLICY_DEFS = [
  { id: 'healthcare', zh: '全民医疗', en: 'Universal healthcare', descZh: '降低疾病导致的死亡与收入冲击', descEn: 'Lower death and income shocks from illness' },
  { id: 'education', zh: '义务教育强化', en: 'Stronger compulsory education', descZh: '提高入学率与教育年限', descEn: 'Raise enrolment and years of schooling' },
  { id: 'insurance', zh: '社会保障', en: 'Social insurance', descZh: '失业、照护与养老有兜底', descEn: 'A buffer for job loss, care and old age' }
];

// 开局天赋：每一次投胎附带一个随机特性，制造 roguelite 式的重开动机。
export const TRAITS = [
  { id: 't_healthy', zh: { name: '天生体魄', desc: '健康 +12' }, en: { name: 'Strong constitution', desc: 'Health +12' }, delta: { health: 12 } },
  { id: 't_frail', zh: { name: '体弱多病', desc: '健康 -10' }, en: { name: 'Frail', desc: 'Health -10' }, delta: { health: -10 } },
  { id: 't_bright', zh: { name: '早慧', desc: '教育 +2，心理 -3' }, en: { name: 'Precocious', desc: 'Education +2, mental -3' }, delta: { edu: 2, mental: -3 } },
  { id: 't_social', zh: { name: '人缘天生好', desc: '关系 +12' }, en: { name: 'Naturally sociable', desc: 'Relations +12' }, delta: { relations: 12 } },
  { id: 't_rich', zh: { name: '家境殷实', desc: '财富 +10' }, en: { name: 'Well-off family', desc: 'Wealth +10' }, delta: { wealth: 10 } },
  { id: 't_debt', zh: { name: '一出生就负债', desc: '财富 -8，心理 -4' }, en: { name: 'Born in debt', desc: 'Wealth -8, mental -4' }, delta: { wealth: -8, mental: -4 } },
  { id: 't_optimist', zh: { name: '天生乐观', desc: '心理 +12' }, en: { name: 'Born optimistic', desc: 'Mental +12' }, delta: { mental: 12 } },
  { id: 't_anxious', zh: { name: '高度敏感', desc: '心理 -10' }, en: { name: 'Highly sensitive', desc: 'Mental -10' }, delta: { mental: -10 } },
  { id: 't_status', zh: { name: '家世显赫', desc: '地位 +10' }, en: { name: 'Prominent family', desc: 'Status +10' }, delta: { status: 10 } },
  { id: 't_sport', zh: { name: '运动天赋', desc: '健康 +8，地位 +3' }, en: { name: 'Sporting talent', desc: 'Health +8, status +3' }, delta: { health: 8, status: 3 } },
  { id: 't_chronic', zh: { name: '先天疾病', desc: '健康 -12' }, en: { name: 'Congenital illness', desc: 'Health -12' }, delta: { health: -12 } },
  { id: 't_language', zh: { name: '语言天赋', desc: '教育 +1，关系 +5' }, en: { name: 'Gifted with words', desc: 'Education +1, relations +5' }, delta: { edu: 1, relations: 5 } }
];

export const RARITY = {
  SSR: { zh: 'SSR · 万里挑一', en: 'SSR · one in a million', color: '#d98a2b' },
  SR: { zh: 'SR · 罕见开局', en: 'SR · rare start', color: '#8a5aa5' },
  R: { zh: 'R · 少见开局', en: 'R · uncommon start', color: '#3f7d63' },
  N: { zh: 'N · 寻常开局', en: 'N · common start', color: '#6b7c85' }
};

// 时代设定：同一套规则在不同年代的参数偏移，作为第一套「世界包」。
export const ERAS = [
  {
    id: 'now',
    zh: { name: '当下', desc: '当前统计基线' },
    en: { name: 'Today', desc: 'Current statistical baseline' },
    mod: { gdp: 1, life: 0, edu: 0, gini: 0, tech: 0, disaster: 0 }
  },
  {
    id: 'past',
    zh: { name: '1990s 东亚', desc: '低收入 · 高出生率 · 医疗有限' },
    en: { name: '1990s East Asia', desc: 'Lower income · higher births · limited care' },
    mod: { gdp: 0.45, life: -6, edu: -2, gini: 2, tech: -2, disaster: 0.02 }
  },
  {
    id: 'future',
    zh: { name: '2035 AI 时代', desc: '自动化 · 长寿 · 技能加速折旧' },
    en: { name: '2035 AI era', desc: 'Automation · longevity · fast skill decay' },
    mod: { gdp: 1.7, life: 5, edu: 2, gini: 3, tech: 6, disaster: 0 }
  },
  {
    id: 'rebuild',
    zh: { name: '1950s 战后', desc: '低收入 · 高疾病负担 · 机会稀缺' },
    en: { name: '1950s rebuilding', desc: 'Low income · high disease burden · scarce opportunity' },
    mod: { gdp: 0.3, life: -12, edu: -3, gini: 1, tech: -4, disaster: 0.05 }
  },
  {
    id: 'climate',
    zh: { name: '2045 气候危机', desc: '极端天气 · 粮食冲击 · 迁移增加' },
    en: { name: '2045 climate crisis', desc: 'Extreme weather · food shocks · migration' },
    mod: { gdp: 0.8, life: -4, edu: 1, gini: 2, tech: 2, disaster: 0.08 }
  },
  {
    id: 'cyber',
    zh: { name: '2077 赛博都市', desc: '高度自动化 · 极度不平等 · 长寿' },
    en: { name: '2077 cyber city', desc: 'Hyper-automation · extreme inequality · longevity' },
    mod: { gdp: 2.4, life: 3, edu: 3, gini: 8, tech: 10, disaster: 0.02 }
  }
];
