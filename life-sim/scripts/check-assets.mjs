// 检查真实素材是否齐全：node scripts/check-assets.mjs
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = [
  'locations/map.jpg', 'locations/home.jpg', 'locations/school.jpg',
  'locations/factory.jpg', 'locations/office.jpg', 'locations/temple.jpg',
  'locations/hospital.jpg', 'locations/road.jpg', 'locations/park.jpg',
  'characters/avatar.png'
];
let missing = 0, total = 0;
for (const f of files) {
  const abs = path.join(root, 'game/assets', f);
  try {
    const s = await stat(abs);
    total += s.size;
    console.log(`OK      ${f}  ${(s.size / 1024).toFixed(0)} KB`);
  } catch {
    missing++;
    console.log(`MISSING ${f}`);
  }
}
console.log(`\n${files.length - missing}/${files.length} present, ${(total / 1024 / 1024).toFixed(1)} MB total`);
if (missing) {
  console.log('Missing files fall back to procedural art. See docs/art-assets.md for prompts.');
  process.exitCode = 0; // 缺失不是错误，原型仍可运行
}
