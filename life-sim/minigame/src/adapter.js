// 微信小游戏适配层：Canvas、触摸、存储、分享、激励视频。
// 所有坐标统一换算到 750 × 1334 的虚拟画布。

export const VW = 750;
export const VH = 1334;

export const PALETTE = {
  paper: '#f5efe2', ink: '#1d2b36', muted: '#53646d',
  accent: '#e2643a', line: '#d9cdb8', surface: '#fffaf0',
  good: '#3f7d63', bad: '#a4463a'
};

function windowInfo() {
  if (typeof wx === 'undefined') {
    return { windowWidth: 375, windowHeight: 667, pixelRatio: 2, safeArea: { top: 20, bottom: 647 } };
  }
  if (wx.getWindowInfo) return wx.getWindowInfo();
  return wx.getSystemInfoSync();
}

export const info = windowInfo();
export const canvas = (typeof wx !== 'undefined' && wx.createCanvas) ? wx.createCanvas() : null;
export const ctx = canvas ? canvas.getContext('2d') : null;

export const view = { scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };

// 安全区：把底部手势条区域内的 UI 上移，顶部状态栏已隐藏
export const safeShift = (() => {
  try {
    const sa = info.safeArea;
    if (!sa || typeof sa.bottom !== 'number') return 0;
    const px = Math.max(0, (info.windowHeight || 0) - sa.bottom);
    return Math.min(44, px * (info.pixelRatio || 2) * 0.5);
  } catch { return 0; }
})();

export function setupCanvas() {
  if (!canvas) return;
  const dpr = Math.min(info.pixelRatio || 2, 3);
  canvas.width = Math.round(info.windowWidth * dpr);
  canvas.height = Math.round(info.windowHeight * dpr);
  const scale = Math.min(canvas.width / VW, canvas.height / VH);
  view.scale = scale;
  view.offsetX = (canvas.width - VW * scale) / 2;
  view.offsetY = (canvas.height - VH * scale) / 2;
  view.dpr = dpr;
  ctx.setTransform(scale, 0, 0, scale, view.offsetX, view.offsetY);
}

export function clear() {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
  ctx.setTransform(view.scale, 0, 0, view.scale, view.offsetX, view.offsetY);
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, VW, VH);
}

export function toVirtual(x, y) {
  // 微信触摸坐标是 CSS 像素，画布使用物理像素，需乘 dpr。
  return {
    x: (x * view.dpr - view.offsetX) / view.scale,
    y: (y * view.dpr - view.offsetY) / view.scale + safeShift
  };
}

export function onTouch(handlers) {
  if (typeof wx === 'undefined') return;
  wx.onTouchStart(e => {
    const t = e.changedTouches[0];
    if (!t) return;
    const p = toVirtual(t.clientX, t.clientY);
    handlers.start && handlers.start(p);
  });
  wx.onTouchMove(e => {
    const t = e.changedTouches[0];
    if (!t) return;
    const p = toVirtual(t.clientX, t.clientY);
    handlers.move && handlers.move(p);
  });
  wx.onTouchEnd(e => {
    const t = e.changedTouches[0];
    if (!t) return;
    const p = toVirtual(t.clientX, t.clientY);
    handlers.end && handlers.end(p);
  });
}

export function storageGet(key, fallback) {
  try {
    if (typeof wx !== 'undefined' && wx.getStorageSync) {
      const v = wx.getStorageSync(key);
      return v === '' || v === undefined || v === null ? fallback : v;
    }
    const v = globalThis.localStorage?.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
}

export function storageSet(key, value) {
  try {
    if (typeof wx !== 'undefined' && wx.setStorageSync) wx.setStorageSync(key, value);
    else globalThis.localStorage?.setItem(key, JSON.stringify(value));
  } catch { /* ignore */ }
}

// 小游戏主动分享。imageUrl 留空时用默认截图。
export function shareApp(options) {
  if (typeof wx === 'undefined' || !wx.shareAppMessage) return false;
  try {
    wx.shareAppMessage({
      title: options.title || '人生概率：看看你有多幸运',
      imageUrl: options.imageUrl || '',
      query: options.query || ''
    });
    // 分享成功后给激励（由调用方传入）
    if (wx.showShareMenu) wx.showShareMenu({ withShareTicket: false });
    options.onSuccess && options.onSuccess();
    return true;
  } catch { return false; }
}

const audioCache = {};
export function playSfx(name) {
  if (typeof wx === 'undefined' || !wx.createInnerAudioContext) return;
  try {
    let a = audioCache[name];
    if (!a) {
      a = wx.createInnerAudioContext();
      a.src = `sfx/${name}.wav`;
      audioCache[name] = a;
    }
    a.stop();
    a.play();
  } catch { /* 静默降级 */ }
}

let ambientAudio = null;
export function playAmbient(name) {
  if (typeof wx === 'undefined' || !wx.createInnerAudioContext) return;
  try {
    stopAmbient();
    ambientAudio = wx.createInnerAudioContext();
    ambientAudio.src = `sfx/${name}.wav`;
    ambientAudio.loop = true;
    ambientAudio.volume = 0.3;
    ambientAudio.play();
  } catch { /* ignore */ }
}
export function stopAmbient() {
  if (!ambientAudio) return;
  try { ambientAudio.stop(); ambientAudio.destroy(); } catch { /* ignore */ }
  ambientAudio = null;
}

export function haptic() {
  if (typeof wx !== 'undefined' && wx.vibrateShort) {
    try { wx.vibrateShort({ type: 'light' }); } catch { /* ignore */ }
  }
}

// 让用户输入好友的 seed，用于复现同一条人生。
export function promptSeed(current) {
  return new Promise(resolve => {
    if (typeof wx === 'undefined' || !wx.showModal) return resolve(null);
    wx.showModal({
      title: 'Seed',
      editable: true,
      placeholderText: '输入 6 位数字',
      content: String(current),
      success(res) {
        if (!res.confirm || !res.content) return resolve(null);
        const n = Number(res.content.trim());
        resolve(Number.isFinite(n) && n > 0 ? Math.floor(n) : null);
      },
      fail() { resolve(null); }
    });
  });
}

// 生成 5:4 转发图。drawFn(cx, w, h) 在离屏 canvas 上绘制。
export function createShareImage(drawFn) {
  if (typeof wx === 'undefined' || !wx.createCanvas) return '';
  try {
    const c = wx.createCanvas();
    c.width = 500; c.height = 400;
    const cx = c.getContext('2d');
    drawFn(cx, 500, 400);
    if (c.toTempFilePathSync) return c.toTempFilePathSync({ destWidth: 500, destHeight: 400 });
    return '';
  } catch { return ''; }
}

// 打开右上角转发菜单，并设置被动转发的默认文案。
export function enableShareMenu(getOptions) {
  if (typeof wx === 'undefined') return;
  try {
    if (wx.showShareMenu) wx.showShareMenu({ menus: ['shareAppMessage', 'shareTimeline'] });
    if (wx.onShareAppMessage) wx.onShareAppMessage(() => getOptions());
  } catch { /* ignore */ }
}

export function showToast(title, icon = 'none') {
  if (typeof wx !== 'undefined' && wx.showToast) wx.showToast({ title, icon, duration: 1500 });
}

// 激励视频：失败后可看广告重开一次。adUnitId 需在微信后台申请后替换。
export function createRewardedAd(adUnitId) {
  if (typeof wx === 'undefined' || !wx.createRewardedVideoAd || !adUnitId || adUnitId.indexOf('adunit-') !== 0) {
    return null;
  }
  try {
    const ad = wx.createRewardedVideoAd({ adUnitId });
    ad.load().catch(() => {});
    return ad;
  } catch { return null; }
}
