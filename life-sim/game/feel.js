// Game feel：trauma 震动、数字弹出、按钮回弹、闪光。
// 只影响视觉，不改模拟状态。带 reduce-motion 与 reduce-flash 开关。

const KEY = 'lifeodds.feel';
let settings = { reduceMotion: false, reduceFlash: false };
try { settings = { ...settings, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* ignore */ }
export function saveSettings(next) {
  settings = { ...settings, ...next };
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* ignore */ }
}
export function getSettings() { return { ...settings }; }

// trauma 平方衰减：轻事件几乎不晃，重事件才明显
let trauma = 0, t = 0, decay = 1.4;
export function addTrauma(amount) {
  if (settings.reduceMotion) return;
  trauma = Math.min(1, trauma + amount);
}
export function shakeOffset(dt) {
  if (trauma <= 0) return { x: 0, y: 0, r: 0 };
  t += dt * 30;
  const s = trauma * trauma;
  return {
    x: 14 * s * Math.sin(t * 1.7),
    y: 9 * s * Math.sin(t * 2.3),
    r: 0.012 * s * Math.sin(t * 1.1)
  };
}
export function decayTrauma(dt) {
  trauma = Math.max(0, trauma - decay * dt); // 用真实时间衰减
}

export function mountShake(el) {
  let last = performance.now();
  const loop = (now) => {
    if (typeof document !== 'undefined' && document.hidden) {
      last = now;
      requestAnimationFrame(loop);
      return;
    }
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    decayTrauma(dt);
    const o = shakeOffset(dt);
    if (trauma > 0) el.style.transform = `translate(${o.x}px,${o.y}px) rotate(${o.r}rad)`;
    else if (el.style.transform) el.style.transform = '';
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

export function pop(el, sx = 1.22, sy = .82, duration = 220) {
  if (!el || settings.reduceMotion || !el.animate) return;
  el.animate([
    { transform: 'scale(1,1)' },
    { transform: `scale(${sx},${sy})`, offset: .35 },
    { transform: 'scale(1,1)' }
  ], { duration, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
}

export function numberPop(host, text, color = '#e2643a') {
  if (!host) return;
  const el = document.createElement('span');
  el.className = 'number-pop';
  el.textContent = text;
  el.style.color = color;
  if (host.appendChild) host.appendChild(el);
  if (!settings.reduceMotion && el.animate) {
    el.animate([
      { transform: 'translateY(0) scale(.8)', opacity: 0 },
      { transform: 'translateY(-18px) scale(1.15)', opacity: 1, offset: .3 },
      { transform: 'translateY(-52px) scale(1)', opacity: 0 }
    ], { duration: 900, easing: 'ease-out' });
  }
  setTimeout(() => el.remove(), 950);
}

export function flash(host, color = '#ffffff') {
  if (!host || settings.reduceFlash) return;
  const el = document.createElement('div');
  el.className = 'flash-layer';
  el.style.background = color;
  host.appendChild(el);
  if (el.animate) el.animate([{ opacity: .55 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' });
  setTimeout(() => el.remove(), 280);
}
