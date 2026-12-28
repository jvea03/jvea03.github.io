/* Shared namespace and small helpers. Every file hangs its work off LL. */
window.LL = window.LL || {};

LL.TAU = Math.PI * 2;
LL.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
LL.rand = (a, b) => a + Math.random() * (b - a);
LL.pick = list => list[Math.floor(Math.random() * list.length)];
LL.dist2 = (a, b) => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
LL.time = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

LL.store = {
  get(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode: play without saving */ }
  },
};
