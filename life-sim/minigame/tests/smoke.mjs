// 在 Node 中模拟 wx 环境，验证小游戏主流程无运行时错误。
const noop = () => {};
const ctxMock = new Proxy({}, {
  get(target, prop) {
    if (prop === 'measureText') return (str) => ({ width: String(str).length * 12 });
    if (prop in target) return target[prop];
    return noop;
  },
  set(target, prop, value) { target[prop] = value; return true; }
});
globalThis.__raf = null;
globalThis.__touch = null;
globalThis.requestAnimationFrame = (fn) => { globalThis.__raf = fn; };
globalThis.wx = {
  getWindowInfo: () => ({ windowWidth: 375, windowHeight: 667, pixelRatio: 2 }),
  createCanvas: () => ({ width: 750, height: 1334, getContext: () => ctxMock, toTempFilePathSync: () => 'mock-temp-path' }),
  onTouchStart: (fn) => { globalThis.__touch = fn; },
  onTouchMove: noop, onTouchEnd: noop,
  getStorageSync: (k) => globalThis.__store && globalThis.__store[k] !== undefined ? globalThis.__store[k] : '',
  setStorageSync: (k, v) => { globalThis.__store = globalThis.__store || {}; globalThis.__store[k] = v; },
  showToast: noop, vibrateShort: noop,
  createRewardedVideoAd: () => ({ load: () => Promise.resolve(), show: () => { globalThis.__adShown = true; return Promise.resolve(); }, onClose: (fn) => { globalThis.__adClose = fn; } }),
  createInnerAudioContext: () => ({ src: '', stop: noop, play: () => { globalThis.__sfx = (globalThis.__sfx || 0) + 1; } }),
  showModal: (o) => { globalThis.__modal = o; o.success && o.success({ confirm: true, content: '123456' }); },
  shareAppMessage: (o) => { globalThis.__shared = (globalThis.__shared || 0) + 1; globalThis.__shareOpts = o; return true; },
  showShareMenu: noop, onShareAppMessage: noop
};
// 触摸坐标是 CSS 像素（375x667），需乘 dpr=2 得到物理像素
function tap(x, y) {
  globalThis.__touch({ changedTouches: [{ clientX: x / 2, clientY: y / 2 }] });
}
function tick(n = 1, dt = 40) {
  for (let i = 0; i < n; i++) {
    const fn = globalThis.__raf;
    if (!fn) throw new Error('no frame scheduled');
    globalThis.__time = (globalThis.__time || 0) + dt;
    fn(globalThis.__time);
  }
}

globalThis.__LifeOddsAdUnit = 'adunit-test'; // 测试用广告位
await import('../game.js');
tick(2);
console.log('first screen:', globalThis.__LifeOddsDebug().screen);
tap(136, 935); tick(2); // 跳过新手引导
console.log('start screen rendered');

tap(595, 1182); tick(2); // 最佳记录
console.log('records screen:', globalThis.__LifeOddsDebug().screen);
tap(100, 165); tick(2); // back
tap(654, 358); // 输种子
await Promise.resolve(); // 等待 modal 回调的 seed 赋值
console.log('seed input modal:', !!globalThis.__modal);
tap(375, 1030); // 开始抽签
tick(2);
console.log('play screen rendered', globalThis.__LifeOddsDebug());

// 手动推进测试：不开启自动，点「推进一年」
tap(140, 1004); tick(2); tap(140, 1004); tick(2);
console.log('manual next age:', globalThis.__LifeOddsDebug().age);
tap(660, 1004); tick(2);
console.log('scene screen:', globalThis.__LifeOddsDebug().screen);
tap(225, 706); tick(2); // 点场景热点
console.log('hotspot selected:', !!globalThis.__LifeOddsDebug().screen);
tap(375, 1222); tick(2);
console.log('back from scene:', globalThis.__LifeOddsDebug().screen);

// 自动推进直到结算（最多 900 帧）
tap(540, 158); // auto（顶部暂停/自动按钮）
tap(536, 1004); tick(2); tap(536, 1004); tick(2); // 切到 4× 加速测试
for (let i = 0; i < 900; i++) {
  tick(1, 200);
  // 若有待选事件，自动模式会在下一帧自动确认
}
console.log('after auto', globalThis.__LifeOddsDebug());
tap(375, 955); // report: 切换分享模板
tick(2);
console.log('share template:', globalThis.wx.getStorageSync('lifeodds.shareTemplate'));
tap(375, 1040); // report: share
tick(2);
console.log('share called:', globalThis.__shared > 0, 'imageUrl:', globalThis.__shareOpts && globalThis.__shareOpts.imageUrl);
if (!globalThis.__shared) console.warn('WARN: report screen may not have been reached');
tap(376, 1280); // report: codex (middle button)
tick(2);
console.log('codex screen:', globalThis.__LifeOddsDebug().screen, 'unlocked:', (globalThis.wx.getStorageSync('lifeodds.codex') || []).length);
tap(100, 165); // codex: back
tick(2);
console.log('buttons before ad:', globalThis.__LifeOddsDebug().buttons, 'ad shown:', globalThis.__adShown);
// 激励视频钩子：平行人生详报 + 复活
tap(605, 1280); tick(2);
if (globalThis.__adClose) globalThis.__adClose({ isEnded: true });
tick(2);
console.log('parallel screen:', globalThis.__LifeOddsDebug().screen);
tap(100, 165); tick(2); // back to report
tap(375, 1210); tick(2);
if (globalThis.__adClose) globalThis.__adClose({ isEnded: true });
tick(2);
console.log('after revive:', globalThis.__LifeOddsDebug().screen, 'age', globalThis.__LifeOddsDebug().age);
tap(146, 1280); // report: lab (left button)
tick(2);
tap(375, 742);  // lab: run
tick(2);
console.log('sfx played:', globalThis.__sfx || 0);
console.log('OK: no runtime errors');
