// 游戏数值配置（与网页版一致）
'use strict';

const GAME_TIME = 300;

const ENEMY_TYPES = [
  { emoji: '👻', hp: 10,  spd: 55, dmg: 8,  exp: 1, size: 26, at: 0   },
  { emoji: '🦇', hp: 6,   spd: 95, dmg: 6,  exp: 1, size: 24, at: 40  },
  { emoji: '🧟', hp: 32,  spd: 40, dmg: 12, exp: 2, size: 30, at: 80  },
  { emoji: '👺', hp: 20,  spd: 72, dmg: 10, exp: 2, size: 26, at: 140 },
  { emoji: '👾', hp: 55,  spd: 62, dmg: 14, exp: 3, size: 30, at: 200 },
];
const BOSS = { emoji: '👹', hp: 1600, spd: 48, dmg: 25, exp: 50, size: 64 };

const WEAPONS = {
  bolt: {
    name: '魔法飞弹', icon: '🔮',
    desc: lv => `向最近敌人发射 ${1 + Math.floor(lv / 2)} 枚飞弹，伤害 ${12 + lv * 4}`,
    cd: lv => Math.max(0.35, 0.9 - lv * 0.09),
    evo: { name: '湮灭法弹', icon: '💥', need: 'power', desc: () => '进化！5 枚穿透爆裂弹，命中时范围爆炸' },
  },
  orbit: {
    name: '环绕飞剑', icon: '⚔️',
    desc: lv => `${2 + lv} 把飞剑环绕自身，接触伤害 ${10 + lv * 5}`,
    cd: () => 0,
    evo: { name: '风暴剑轮', icon: '🌀', need: 'speed', desc: () => '进化！剑数翻倍、范围扩大、转速暴增' },
  },
  storm: {
    name: '落雷术', icon: '⚡',
    desc: lv => `每 ${(Math.max(1.2, 3 - lv * 0.3)).toFixed(1)} 秒雷击 ${1 + Math.ceil(lv / 2)} 个敌人，伤害 ${25 + lv * 8}`,
    cd: lv => Math.max(1.2, 3 - lv * 0.3),
    evo: { name: '雷霆炼狱', icon: '🌩️', need: 'magnet', desc: () => '进化！雷狱覆盖周身，所有敌人无处遁形' },
  },
  boomerang: {
    name: '回旋镖', icon: '🪃',
    desc: lv => `掷出 ${1 + Math.floor(lv / 2)} 支回旋镖，穿透往返，伤害 ${14 + lv * 5}`,
    cd: lv => Math.max(0.8, 2.2 - lv * 0.25),
    evo: { name: '风暴回旋', icon: '☄️', need: 'speed', desc: () => '进化！回旋镖更大更快，永不返回' },
  },
  poison: {
    name: '毒雾瓶', icon: '🧪',
    desc: lv => `每 ${(Math.max(1.5, 3.5 - lv * 0.35)).toFixed(1)} 秒掷出毒瓶，毒潭持续伤害 ${8 + lv * 4}/跳`,
    cd: lv => Math.max(1.5, 3.5 - lv * 0.35),
    evo: { name: '剧毒之地', icon: '🌫️', need: 'hp', desc: () => '进化！毒潭更大更持久，一次掷出三瓶' },
  },
};

const PASSIVES = {
  hp:     { name: '生命上限', icon: '❤️', max: 5, desc: lv => `最大生命 +20，并恢复 20（当前 +${lv * 20}）` },
  speed:  { name: '疾风之靴', icon: '👟', max: 5, desc: lv => `移速 +12%（当前 +${lv * 12}%）` },
  magnet: { name: '磁石',     icon: '🧲', max: 5, desc: lv => `拾取范围 +30%（当前 +${lv * 30}%）` },
  power:  { name: '力量符文', icon: '💪', max: 5, desc: lv => `全部伤害 +15%（当前 +${lv * 15}%）` },
  crit:   { name: '鹰眼',     icon: '🎯', max: 5, desc: lv => `暴击率 +8%，暴击双倍伤害（当前 ${lv * 8}%）` },
  haste:  { name: '时之沙',   icon: '⏱️', max: 5, desc: lv => `全部武器冷却 -7%（当前 -${lv * 7}%）` },
};

const SHOP = {
  atk: { name: '攻击强化', icon: '⚔️', max: 5, cost: lv => 60 * (lv + 1) },
  hp:  { name: '体魄强化', icon: '❤️', max: 5, cost: lv => 60 * (lv + 1) },
  spd: { name: '迅捷强化', icon: '👟', max: 5, cost: lv => 50 * (lv + 1) },
  mag: { name: '引力强化', icon: '🧲', max: 5, cost: lv => 50 * (lv + 1) },
};

const META_KEY = 'mozhao.meta.v1';

module.exports = { GAME_TIME, ENEMY_TYPES, BOSS, WEAPONS, PASSIVES, SHOP, META_KEY };
