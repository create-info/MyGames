// 生成极简 8-bit 风格音效（16-bit mono WAV，22050Hz），零依赖。
// 运行：node scripts/gen-sfx.mjs
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RATE = 22050;

function wav(samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22); buf.writeUInt32LE(RATE, 24);
  buf.writeUInt32LE(RATE * 2, 28); buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34); buf.write('data', 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), 44 + i * 2));
  return buf;
}

const tone = (freq, t, dur, vol = 0.25, decay = 6) =>
  Math.sin(2 * Math.PI * freq * t) * vol * Math.exp(-decay * t / dur);

const SFX = {
  // 轻点击
  click: (t, d) => tone(880, t, d, 0.16, 8),
  // 确认：两个音
  choice: (t, d) => (t < d / 2 ? tone(523, t, d / 2, 0.18, 5) : tone(784, t - d / 2, d / 2, 0.18, 5)),
  // 达成：上行三音
  success: (t, d) => {
    const third = d / 3;
    const i = Math.min(2, Math.floor(t / third));
    return tone([523, 659, 784][i], t - i * third, third, 0.16, 4);
  },
  // 失败：低沉单音
  fail: (t, d) => tone(196, t, d, 0.20, 5),
  // 人生结束：更长的低音
  death: (t, d) => tone(146.8, t, d, 0.20, 3) + tone(220, t, d, 0.08, 4)
};

const DURATIONS = { click: 0.06, choice: 0.16, success: 0.36, fail: 0.28, death: 0.5 };

// 场景环境音：短循环，可在场景页重复播放
const AMBIENT = {
  school: (t) => {
    const phase = t % 2;
    return phase < .5 ? tone(1046, phase, .5, .12, 2) + tone(1568, phase, .5, .06, 2) : 0;
  },
  factory: (t) => (Math.sin(2 * Math.PI * 60 * t) * .09 + Math.sin(2 * Math.PI * 120 * t) * .05) * (.8 + .2 * Math.sin(2 * Math.PI * .5 * t)),
  city: (t) => {
    const n = Math.sin(t * 12.9898) * 43758.5453;
    return (n - Math.floor(n) - .5) * .06 + Math.sin(2 * Math.PI * 90 * t) * .03;
  },
  temple: (t) => {
    const phase = t % 3;
    return phase < 1.6 ? tone(196, phase, 1.6, .12, 2.5) + tone(294, phase, 1.6, .05, 3) : 0;
  },
  nature: (t) => {
    const wind = Math.sin(2 * Math.PI * .3 * t) * .025;
    const bird = Math.sin(2 * Math.PI * (1200 + Math.sin(t * 3) * 300) * t) * .03 * Math.max(0, Math.sin(t * 2));
    return wind + bird;
  }
};

for (const dir of ['game/sfx', 'minigame/sfx']) await mkdir(path.join(root, dir), { recursive: true });

for (const [name, fn] of Object.entries(SFX)) {
  const dur = DURATIONS[name];
  const n = Math.floor(RATE * dur);
  const samples = Array.from({ length: n }, (_, i) => fn(i / RATE, dur));
  const data = wav(samples);
  for (const dir of ['game/sfx', 'minigame/sfx']) {
    await writeFile(path.join(root, dir, `${name}.wav`), data);
  }
  console.log(`${name}.wav  ${(data.length / 1024).toFixed(1)} KB`);
}
for (const [name, fn] of Object.entries(AMBIENT)) {
  const dur = 2;
  const n = Math.floor(RATE * dur);
  const samples = Array.from({ length: n }, (_, i) => fn(i / RATE));
  const data = wav(samples);
  for (const dir of ['game/sfx', 'minigame/sfx']) {
    await writeFile(path.join(root, dir, `${name}.wav`), data);
  }
  console.log(`${name}.wav (ambient) ${(data.length / 1024).toFixed(1)} KB`);
}
console.log('Wrote 5 SFX + 5 ambient loops to game/sfx and minigame/sfx');
