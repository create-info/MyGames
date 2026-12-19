// 事件文案合并层：只覆盖标题与正文，保留原事件的所有规则、概率与数值。
// 如果某个 id 没有改写文案，自动回退到原始文本。
import { EVENTS as RAW_EVENTS } from './events.js';
import { LIT_1 } from './events-lit-1.js';
import { LIT_2 } from './events-lit-2.js';
import { LIT_3 } from './events-lit-3.js';

const LIT = new Map([...LIT_1, ...LIT_2, ...LIT_3].map(x => [x.id, x]));

export const EVENTS = RAW_EVENTS.map(event => {
  const rewrite = LIT.get(event.id);
  if (!rewrite) return event;
  return {
    ...event,
    zh: { ...event.zh, title: rewrite.zh.title, body: rewrite.zh.body },
    en: { ...event.en, title: rewrite.en.title, body: rewrite.en.body }
  };
});
