// 双语完整性检查：事件卡、知识卡、挑战、时代、天赋与 UI 文案。
import { readFileSync } from 'node:fs';
import { EVENTS } from '../game/events-final.js';
import { KNOWLEDGE_CARDS, TRAITS, ERAS, POLICY_DEFS } from '../game/data.js';
import { CHALLENGES } from '../game/challenges.js';
import { STRINGS } from '../minigame/src/i18n.js';

const problems = [];
const zh = JSON.parse(readFileSync(new URL('../game/i18n/zh-CN.json', import.meta.url), 'utf8'));
const en = JSON.parse(readFileSync(new URL('../game/i18n/en.json', import.meta.url), 'utf8'));
const cjk = /[\u4e00-\u9fff]/;
const has = (v) => typeof v === 'string' && v.trim().length > 0 && !/\b(undefined|null|NaN)\b/i.test(v);

// 事件卡
for (const e of EVENTS) {
  if (!has(e.zh.title) || !has(e.zh.body) || !has(e.en.title) || !has(e.en.body)) problems.push(`${e.id}: missing text`);
  if (!e.zh.options?.length || e.zh.options.length !== e.en.options?.length) problems.push(`${e.id}: option count mismatch`);
  e.zh.options?.forEach((o, i) => {
    const oe = e.en.options[i];
    if (!has(o.label) || !has(o.note) || !has(oe?.label) || !has(oe?.note)) problems.push(`${e.id}[${i}]: empty option`);
    if (cjk.test(oe?.label || '') || cjk.test(oe?.note || '')) problems.push(`${e.id}[${i}]: CJK in English option`);
  });
  if (cjk.test(e.en.title) || cjk.test(e.en.body)) problems.push(`${e.id}: CJK in English body`);
}

// 其他数据
for (const [name, arr] of [['knowledge', KNOWLEDGE_CARDS], ['traits', TRAITS], ['eras', ERAS], ['policies', POLICY_DEFS], ['challenges', CHALLENGES]]) {
  for (const x of arr) {
    const zhName = x.zh?.name || x.zh?.title || x.zh;
    const enName = x.en?.name || x.en?.title || x.en;
    if (!has(zhName) || !has(enName)) problems.push(`${name}: ${x.id} missing name`);
  }
}

// UI key 对齐
const zhKeys = Object.keys(zh), enKeys = Object.keys(en);
for (const k of zhKeys) if (!enKeys.includes(k)) problems.push(`en UI missing key: ${k}`);
for (const k of enKeys) if (!zhKeys.includes(k)) problems.push(`zh UI missing key: ${k}`);

// 小游戏内置字典
for (const lang of ['zh-CN', 'en']) {
  if (!STRINGS[lang]) problems.push(`mini i18n missing ${lang}`);
}

console.log(`i18n-check: ${EVENTS.length} events, ${zhKeys.length} UI keys, ${KNOWLEDGE_CARDS.length} knowledge cards`);
if (problems.length) {
  console.error(`FAIL ${problems.length} problems:`);
  console.error(problems.slice(0, 30).join('\n'));
  process.exit(1);
}
console.log('PASS: no missing text, no CJK leak into English, UI keys aligned');
