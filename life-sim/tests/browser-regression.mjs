// 无头 Chrome 完整交互回归：用 ?scenario=full 驱动网页版全流程。
// 运行：node tests/browser-regression.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL = process.env.GAME_URL || 'http://localhost:8080/game/?seed=12345&scenario=full';
const profile = mkdtempSync(path.join(os.tmpdir(), 'lifeodds-reg-'));

let html = '';
try {
  html = execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    `--user-data-dir=${profile}`, '--virtual-time-budget=30000',
    '--enable-logging=stderr', '--v=0', '--dump-dom', URL
  ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000 });
} finally {
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
}

const match = html.match(/data-test-result="([^"]*)"/);
if (!match) {
  console.error('FAIL: scenario did not run (no data-test-result). Start server.mjs first.');
  process.exit(1);
}
const checks = match[1].replace(/&quot;/g, '"').split('|');
let ok = true;
for (const c of checks) {
  const pass = c.endsWith(':PASS');
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${c.split(':')[0]}`);
  if (!pass) ok = false;
}
const state = html.match(/data-test-state="([^"]*)"/);
if (state) {
  try {
    const s = JSON.parse(state[1].replace(/&quot;/g, '"'));
    console.log('final state:', JSON.stringify({ mode: s.mode, age: s.age, challenge: s.challenge, rarity: s.rarity }));
  } catch { /* ignore */ }
}
process.exit(ok ? 0 : 1);
