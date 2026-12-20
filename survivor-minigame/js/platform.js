// 平台适配层：屏幕 / 触摸 / 存储 / 音频 / 激励广告 / 分享
// 网页调试时 wx 不存在，全部降级为内存实现
'use strict';
const _wx = typeof wx !== 'undefined' ? wx : null;

// ---------- 屏幕 ----------
const info = _wx
  ? (_wx.getWindowInfo ? _wx.getWindowInfo() : _wx.getSystemInfoSync())
  : { windowWidth: 375, windowHeight: 667, pixelRatio: 2 };
const W = info.windowWidth, H = info.windowHeight;
const DPR = Math.min(info.pixelRatio || 1, 2);

const canvas = _wx ? _wx.createCanvas() : null;
if (canvas) { canvas.width = W * DPR; canvas.height = H * DPR; }
const ctx = canvas ? canvas.getContext('2d') : null;

// ---------- 触摸 ----------
const touchCbs = { start: [], move: [], end: [] };
if (_wx) {
  _wx.onTouchStart(e => touchCbs.start.forEach(f => f(e.touches[0])));
  _wx.onTouchMove(e => touchCbs.move.forEach(f => f(e.touches[0])));
  _wx.onTouchEnd(e => touchCbs.end.forEach(f => f(e.changedTouches[0] || {})));
}
function onTouch(phase, cb) { touchCbs[phase].push(cb); }

// ---------- 存储 ----------
const _mem = {};
const storage = {
  get(k, def) {
    try {
      if (_wx) { const v = _wx.getStorageSync(k); return v === '' ? def : JSON.parse(v); }
      return k in _mem ? _mem[k] : def;
    } catch (e) { return def; }
  },
  set(k, v) {
    try {
      if (_wx) _wx.setStorageSync(k, JSON.stringify(v));
      else _mem[k] = v;
    } catch (e) {}
  },
};

// ---------- 音频（WebAudio 合成） ----------
const AC = _wx && _wx.createWebAudioContext ? _wx.createWebAudioContext() : null;
function tone(freq, dur, type = 'sine', vol = 0.1, when = 0) {
  if (!AC) return;
  try {
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, AC.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + when + dur);
    o.connect(g); g.connect(AC.destination);
    o.start(AC.currentTime + when); o.stop(AC.currentTime + when + dur);
  } catch (e) {}
}
const sfx = {
  kill:    () => tone(300 + Math.random() * 100, .05, 'square', .03),
  hurt:    () => tone(140, .15, 'sawtooth', .1),
  levelup: () => { tone(523, .1, 'triangle', .12); tone(784, .14, 'triangle', .12, .09); },
  pick:    () => tone(660, .08, 'triangle', .1),
  chest:   () => { [523, 659, 880].forEach((f, i) => tone(f, .1, 'triangle', .12, i * .08)); },
  evolve:  () => { [392, 523, 659, 1047].forEach((f, i) => tone(f, .12, 'triangle', .13, i * .1)); },
  coin:    () => tone(1200, .06, 'square', .05),
  win:     () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'triangle', .13, i * .12)),
  lose:    () => [400, 320, 240, 160].forEach((f, i) => tone(f, .2, 'sawtooth', .08, i * .14)),
};

// ---------- 激励广告 ----------
// TODO: 上线前替换为流量主后台创建的广告位 ID
const AD_UNIT_ID = 'adunit-xxxxxxxxxxxxxxxx';
const DEV_FREE_ADS = true; // 开发/审核阶段：免广告直接发奖励；上线前改为 false
let rewardedAd = null;
function showRewarded() {
  if (DEV_FREE_ADS || !_wx || !_wx.createRewardedVideoAd)
    return Promise.resolve(true);
  return new Promise(resolve => {
    if (!rewardedAd) rewardedAd = _wx.createRewardedVideoAd({ adUnitId: AD_UNIT_ID });
    const cleanup = () => { rewardedAd.offClose(onClose); rewardedAd.offError(onErr); };
    const onClose = r => { cleanup(); resolve(!!(r && r.isEnded)); };
    const onErr = () => { cleanup(); resolve(false); };
    rewardedAd.onClose(onClose);
    rewardedAd.onError(onErr);
    rewardedAd.show().catch(() => rewardedAd.load().then(() => rewardedAd.show()).catch(onErr));
  });
}

// ---------- 分享 ----------
function initShare(getText) {
  if (!_wx) return;
  if (_wx.showShareMenu) _wx.showShareMenu({ withShareTicket: true });
  _wx.onShareAppMessage(() => ({ title: getText() }));
}
function shareNow(text) {
  if (_wx && _wx.shareAppMessage) _wx.shareAppMessage({ title: text });
}

module.exports = { W, H, DPR, canvas, ctx, onTouch, storage, tone, sfx, showRewarded, initShare, shareNow };
