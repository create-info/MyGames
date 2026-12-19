// 从 World Bank API 拉取真实统计，生成 data/countries.json。
// 运行：node scripts/fetch-data.mjs
// 只使用 Node 内置 fetch；失败时保留 bundled 数值并在输出中标注。
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COUNTRIES } from '../game/data.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const codes = [...COUNTRIES.filter(c => c.id !== 'OT').map(c => c.id), 'WLD'];

const INDICATORS = {
  births: 'SP.DYN.CBRT.IN',
  population: 'SP.POP.TOTL',
  life: 'SP.DYN.LE00.IN',
  gini: 'SI.POV.GINI',
  gdp: 'NY.GDP.PCAP.CD'
};

async function fetchIndicator(id) {
  const url = `https://api.worldbank.org/v2/country/${codes.join(';')}/indicator/${id}` +
    `?format=json&date=2015:2024&per_page=1000`;
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${id}: HTTP ${res.status}`);
  const json = await res.json();
  const rows = Array.isArray(json[1]) ? json[1] : [];
  const latest = {};
  for (const r of rows) {
    if (r.value == null) continue;
    const key = r.countryiso3code === 'WLD' ? 'WLD' : r.country?.id;
    if (!codes.includes(key)) continue;
    if (!latest[key] || Number(r.date) > Number(latest[key].year)) {
      latest[key] = { value: r.value, year: Number(r.date) };
    }
  }
  return latest;
}

console.log('Fetching World Bank indicators…');
const data = {};
for (const [key, code] of Object.entries(INDICATORS)) {
  try {
    data[key] = await fetchIndicator(code);
    console.log(`  ${key.padEnd(10)} ${Object.keys(data[key]).length} countries`);
  } catch (err) {
    console.warn(`  ${key.padEnd(10)} failed: ${err.message} (keeping bundled values)`);
    data[key] = {};
  }
}

// SP.DYN.CBRT.IN 是「每千人出生数」，需乘以人口得到出生总数。
const totalBirths = (() => {
  const pop = data.population.WLD?.value, cbr = data.births.WLD?.value;
  return pop && cbr ? pop * cbr / 1000 : null;
})();
const weightBasis = {};
for (const c of COUNTRIES) {
  const pop = data.population[c.id]?.value, cbr = data.births[c.id]?.value;
  weightBasis[c.id] = pop && cbr ? pop * cbr / 1000 : (pop ?? null);
}
const knownTotal = totalBirths || Object.values(weightBasis).reduce((s, v) => s + (v || 0), 0);

const countries = COUNTRIES.map(c => {
  const out = { ...c, sourceYear: {} };
  if (data.life[c.id]) { out.life = +data.life[c.id].value.toFixed(1); out.sourceYear.life = data.life[c.id].year; }
  if (data.gini[c.id]) { out.gini = +data.gini[c.id].value.toFixed(1); out.sourceYear.gini = data.gini[c.id].year; }
  if (data.gdp[c.id]) { out.gdp = Math.round(data.gdp[c.id].value); out.sourceYear.gdp = data.gdp[c.id].year; }
  if (weightBasis[c.id] && knownTotal) {
    out.weight = +(weightBasis[c.id] / knownTotal * 100).toFixed(2);
    out.sourceYear.weight = data.births[c.id] ? data.births[c.id].year : data.population[c.id]?.year;
  }
  return out;
});

// "其他地区" 作为残差桶，保持权重之和为 100
const other = countries.find(c => c.id === 'OT');
if (other) {
  other.weight = +(100 - countries.filter(c => c.id !== 'OT').reduce((s, c) => s + c.weight, 0)).toFixed(2);
  other.note = 'synthetic residual bucket, not a country';
}

const payload = {
  generatedAt: new Date().toISOString(),
  generator: 'scripts/fetch-data.mjs',
  sources: Object.fromEntries(Object.entries(INDICATORS).map(([k, v]) => [k, `World Bank ${v}`])),
  methodology: 'Birth weights use SP.DYN.CBRT.IN (or SP.POP.TOTL as fallback); other fields use the latest non-null annual value in 2015–2024.',
  disclaimer: 'Simplified teaching data. No country is ranked as better or worse.',
  countries
};

await mkdir(path.join(root, 'data'), { recursive: true });
await writeFile(path.join(root, 'data', 'countries.json'), JSON.stringify(payload, null, 2) + '\n');
console.log(`\nWrote data/countries.json (${countries.length} entries).`);
const sample = countries.filter(c => ['IN', 'CN', 'US', 'NG'].includes(c.id));
for (const c of sample) {
  console.log(`  ${c.id}: weight ${c.weight}%  life ${c.life}  gini ${c.gini}  gdp ${c.gdp}`);
}
