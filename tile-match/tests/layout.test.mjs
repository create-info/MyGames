// 布局生成器校验：所有关卡配置在多种子下块数必须足额（保证三倍数不变式）
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

global.window = { addEventListener() {} };
const here = dirname(fileURLToPath(import.meta.url));
eval(readFileSync(join(here, '..', 'game.js'), 'utf8'));

const { genPositions, mulberry32, LEVELS, DAILY_CFG } = window.__dbg;
let fail = 0;
[...LEVELS, DAILY_CFG].forEach((cfg, i) => {
  for (let seed = 1; seed <= 50; seed++) {
    const n = genPositions(cfg, mulberry32(seed)).length;
    if (n !== cfg.tiles) { console.error(`FAIL cfg${i} seed${seed}: ${n}/${cfg.tiles}`); fail++; }
  }
  // 同层不允许重叠坐标
  for (let seed = 1; seed <= 5; seed++) {
    const pos = genPositions(cfg, mulberry32(seed));
    const seen = new Set(pos.map(p => p.x + ',' + p.y + ',' + p.z));
    if (seen.size !== pos.length) { console.error(`FAIL cfg${i} seed${seed}: 同层坐标重复`); fail++; }
  }
});
console.log(fail === 0 ? 'PASS: 全部关卡块数足额、无同层重叠' : `FAIL: ${fail} 处问题`);
process.exit(fail ? 1 : 0);
