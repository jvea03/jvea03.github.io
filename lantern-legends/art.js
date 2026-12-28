// Lantern Legends art: every sprite and backdrop is drawn here from shapes, shaded and outlined as pixels.
const Art = (() => {
const INK = [33, 22, 54];
const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
const ramps = {};
const ramp = h => ramps[h] || (ramps[h] = { d: mix(hex(h), [44, 18, 84], .42), m: hex(h), l: mix(hex(h), [255, 250, 220], .45) });

function inside(s, x, y) {
  const k = s[0];
  if (k === 'e') return ((x - s[1]) / s[3]) ** 2 + ((y - s[2]) / s[4]) ** 2 <= 1;
  if (k === 'r') return x >= s[1] && y >= s[2] && x < s[1] + s[3] && y < s[2] + s[4];
  let on = false;
  for (let i = 1, j = s.length - 2; i < s.length; j = i, i += 2)
    if ((s[i + 1] > y) !== (s[j + 1] > y) && x < (s[j] - s[i]) * (y - s[i + 1]) / (s[j + 1] - s[i + 1]) + s[i]) on = !on;
  return on;
}

class Pix {
  constructor(w, h, ox = 0, oy = 0) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.c = new Array(w * h).fill(null); }
  // Paint one part. at: [x, y, angle] places shapes drawn around their own origin.
  part(color, shapes, o = {}) {
    const { w, h } = this, r = ramp(color), m = new Uint8Array(w * h), [ax, ay, an] = o.at || [0, 0, 0], cs = Math.cos(an), sn = Math.sin(an);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = x + .5 - this.ox - ax, dy = y + .5 - this.oy - ay, lx = cs * dx + sn * dy, ly = -sn * dx + cs * dy;
      let on = false;
      for (const s of shapes) if (s[0] === '-') { if (on && inside(s[1], lx, ly)) on = false; } else if (!on && inside(s, lx, ly)) on = true;
      if (on) m[y * w + x] = 1;
    }
    const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!m[i]) { if (this.c[i] && !o.flat && (at(x, y - 1) || at(x - 1, y))) this.c[i] = mix(this.c[i], INK, .45); continue; }
      let c = r.m;
      if (!o.flat) {
        if (!at(x, y + 1) || !at(x + 1, y + 1)) c = r.d;
        else if (!at(x, y - 1) || !at(x - 1, y)) c = r.l;
        if (o.shine) { const px = x - this.ox - o.shine[0], py = y - this.oy - o.shine[1], d = Math.hypot(px, py * 1.1); if (py < -1 && d > o.shine[2] - 1 && d < o.shine[2] + .7 && px < 5) c = r.l; }
      }
      this.c[i] = c;
    }
    return this;
  }
  dot(color, ...pts) { const c = color === 'ink' ? INK : hex(color); for (let i = 0; i < pts.length; i += 2) { const x = pts[i] + this.ox, y = pts[i + 1] + this.oy; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.c[y * this.w + x] = c; } return this; }
  canvas(rim) {
    const { w, h, c } = this, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'), im = g.createImageData(w, h), put = (i, k) => { im.data[i * 4] = k[0]; im.data[i * 4 + 1] = k[1]; im.data[i * 4 + 2] = k[2]; im.data[i * 4 + 3] = 255; };
    const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && c[y * w + x];
    const edge = (x, y) => on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (c[i]) put(i, c[i]); else if (edge(x, y)) put(i, INK);
      else if (rim && (edge(x - 1, y) || edge(x + 1, y) || edge(x, y - 1) || edge(x, y + 1))) put(i, hex(rim));
    }
    g.putImageData(im, 0, 0); return cv;
  }
}

/* ---------- heroes ---------- */
const HAIR = {
  spiky: { b: [['p', 13, 13, 4, 9, 15, 6], ['p', 12, 19, 2, 18, 12, 11], ['p', 12, 24, 4, 27, 13, 18], ['p', 13, 9, 13, 0, 22, 7], ['p', 20, 8, 25, -1, 28, 8], ['p', 26, 8, 35, 4, 32, 13]], f: [['p', 11, 14, 20, 6, 32, 11, 33, 18, 30, 16, 28, 20, 25, 16, 21, 21, 18, 17, 15, 24, 11, 21]] },
  flame: { b: [['p', 11, 16, 9, 3, 16, 8, 17, -5, 24, 5, 29, -3, 33, 14]], f: [['p', 11, 14, 20, 6, 32, 11, 33, 17, 27, 14, 23, 18, 18, 15, 15, 24, 11, 22]] },
  bob: { b: [['e', 21, 18, 11, 10], ['r', 10, 17, 9, 11]], f: [['p', 11, 14, 20, 7, 32, 12, 33, 19, 28, 18, 23, 18, 16, 19, 16, 28, 11, 28], ['p', 31, 14, 33, 17, 33, 25, 31, 25]] },
  long: { b: [['p', 11, 14, 7, 38, 13, 41, 19, 39, 24, 20]], f: [['p', 11, 14, 20, 6, 32, 11, 33, 20, 29, 15, 23, 18, 16, 19, 15, 29, 11, 28]] },
  pony: { b: [['p', 14, 9, 4, 9, 0, 20, 3, 32, 7, 24, 14, 17]], f: [['p', 11, 14, 20, 6, 32, 11, 33, 19, 28, 15, 24, 19, 20, 16, 15, 24, 11, 20]] },
  twin: { b: [['p', 13, 11, 4, 10, -1, 26, 3, 34, 9, 24, 14, 17], ['p', 30, 11, 38, 10, 43, 24, 40, 31, 35, 22, 31, 17]], f: [['p', 11, 14, 20, 7, 32, 12, 33, 19, 29, 17, 26, 19, 23, 17, 19, 19, 15, 23, 11, 20]] },
  bun: { b: [['e', 15, 6, 6, 5.5]], f: [['p', 11, 14, 20, 7, 32, 12, 33, 21, 30, 16, 22, 15, 16, 19, 14, 26, 11, 22]] },
  short: { b: [], f: [['p', 11, 14, 20, 7, 32, 11, 33, 17, 28, 15, 25, 17, 20, 15, 15, 21, 11, 21]] },
  wave: { b: [['e', 11, 22, 5, 6], ['e', 9, 30, 5, 5.5], ['e', 12, 37, 5, 4.5], ['e', 33, 24, 3, 6]], f: [['p', 11, 14, 20, 6, 32, 11, 34, 21, 30, 16, 25, 14, 17, 20, 15, 28, 11, 26]] },
  braid: { b: [['e', 11, 22, 4, 4], ['e', 9, 28, 3.6, 3.6], ['e', 8, 34, 3.2, 3.4], ['e', 8, 40, 2.4, 3]], f: [['p', 11, 14, 20, 7, 32, 12, 33, 20, 28, 15, 21, 18, 15, 19, 14, 24, 11, 22]] },
};
// Weapons lie along +x from the grip. [color, shapes] pairs, back to front.
const WEAPON = {
  sword: c => [['#6b4a3a', [['r', -4, -1, 6, 2]]], [c, [['p', 3, -2, 17, -2, 21, 0, 17, 2, 3, 2]]], ['#f2b632', [['r', 2, -4, 2, 8]]]],
  dagger: c => [['#4a3a55', [['r', -3, -1, 5, 2]]], [c, [['p', 2, -2, 9, -2, 13, 1, 2, 2]]]],
  sticks: c => [[c, [['r', -4, -1, 13, 2], ['e', 10, 0, 2.6, 2.4]]]],
  bell: c => [['#8a5a3a', [['r', -8, -1, 19, 2]]], [c, [['p', 10, -3, 13, -4, 17, -6, 17, 6, 13, 4, 10, 3]]]],
  rake: c => [['#8a5a3a', [['r', -10, -1, 24, 2]]], [c, [['r', 13, -6, 2, 12], ['r', 15, -6, 4, 2], ['r', 15, -1, 4, 2], ['r', 15, 4, 4, 2]]]],
  umbrella: c => [['#8a5a3a', [['r', -4, -1, 20, 2]]], [c, [['p', 6, -11, 12, -8, 17, 0, 12, 8, 6, 11, 8, 5, 6, 0, 8, -5]]]],
  hammer: c => [['#8a5a3a', [['r', -6, -1, 19, 2]]], [c, [['r', 11, -7, 8, 14]]], ['#ffffff', [['r', 14, -7, 2, 14]]]],
  tube: c => [['#8a5a3a', [['r', -4, -1, 8, 2]]], [c, [['r', 3, -4, 13, 8]]], ['#ffd84d', [['r', 6, -4, 3, 8], ['p', 16, -4, 21, 0, 16, 4]]]],
  pan: c => [['#8a5a3a', [['r', -4, -1, 10, 2]]], [c, [['e', 13, 0, 8, 7.5]]], ['#77809a', [['e', 13, 0, 5, 4.6]]]],
  anchor: c => [[c, [['r', -6, -1, 22, 3], ['r', 0, -5, 3, 10], ['p', 9, -10, 13, -9, 16, -3, 20, 0, 16, 3, 13, 9, 9, 10, 13, 3, 13, -3]]]],
  staff: c => [['#8a5a3a', [['r', -10, -1, 23, 2]]], ['#f2b632', [['e', 16, 0, 5.5, 5.5]]], [c, [['e', 16, 0, 3.4, 3.4]]]],
  bow: c => [[c, [['p', -2, -13, 3, -10, 6, -3, 6, 3, 3, 10, -2, 13, 2, 3, 2, -3]]], ['#ffffff', [['r', -2, -12, 1, 24]]]],
  gun: c => [['#8a5a3a', [['p', -2, -1, 3, -1, 2, 6, -3, 6]]], [c, [['r', -2, -3, 14, 5], ['r', 11, -4, 4, 7]]], ['#62f0e0', [['r', 3, -5, 5, 2]]]],
  crescent: c => [['#4a3a55', [['r', -3, -1, 7, 2]]], [c, [['e', 7, 0, 11, 11], ['-', ['e', 2, 0, 10.5, 9.5]]]]],
  fists: c => [[c, [['e', 2, 0, 5.5, 5]]]],
  cards: c => [[c, [['p', 1, 1, 4, -10, 9, -9, 5, 2]]], ['#ffffff', [['p', 1, 2, 9, -7, 13, -3, 5, 5]]], [c, [['p', 1, 3, 12, 0, 13, 5, 2, 8]]]],
  cup: c => [[c, [['p', 1, -3, 11, -3, 9, 5, 3, 5]]], ['#ffffff', [['r', 1, -4, 10, 2]]]],
  trident: c => [['#3a6a9a', [['r', -11, -1, 25, 2]]], [c, [['r', 12, -5, 2, 10], ['p', 13, -6, 21, -5, 13, -3], ['p', 13, -1.5, 24, 0, 13, 1.5], ['p', 13, 3, 21, 5, 13, 6]]]],
  fan: c => [[c, [['p', 0, 0, 10, -11, 15, -6, 17, 0, 15, 6, 10, 11]]], ['#ffd84d', [['p', 0, 0, 8, -3, 9, 0, 8, 3]]]],
  kite: c => [['#8a5a3a', [['r', -2, 0, 9, 1]]], [c, [['p', 5, 0, 12, -9, 23, 0, 12, 9]]], ['#ffffff', [['r', 11, -8, 2, 16], ['r', 6, -1, 16, 2]]]],
  root: c => [[c, [['p', -11, -1, 12, -2, 14, -8, 17, -3, 23, -4, 18, 1, 21, 6, 13, 2, -11, 2]]], ['#7fd14a', [['e', 15, -8, 3, 2.4], ['e', 22, 5, 3, 2.4]]]],
};
// Frames: 0 and 1 idle, 2 wind-up, 3 strike, 4 cast.
function hero(s, f = 0, aw = false) {
  const P = new Pix(78, 62, 14, 10), W = WEAPON[s.wp](s.wc || '#dfe8f2');
  const by = f === 1 ? 1 : 0, bx = f === 3 ? 3 : f === 2 ? -2 : 0, cl = s.cloth, tr = s.trim, skin = s.skin || '#ffd3ae';
  const put = (c, sh, o) => { P.ox += bx; P.oy += by; P.part(c, sh, o); P.ox -= bx; P.oy -= by; };
  const dot = (c, ...p) => { P.ox += bx; P.oy += by; P.dot(c, ...p); P.ox -= bx; P.oy -= by; };
  const hair = aw ? s.hair2 || s.hair : s.hair, shine = { shine: [21, 17, 7.5] }, H = HAIR[s.style];
  // behind the body
  if (s.wings) { put(s.wings, [['p', 16, 31, 2, 17, -8, 21, -4, 25, -7, 30, 0, 32, 2, 37, 9, 35, 16, 37]]); put(s.wings, [['p', 27, 31, 38, 18, 46, 23, 42, 27, 44, 32, 37, 34, 28, 37]]); }
  if (s.cape || aw) put(s.cape || tr, [['p', 16, 28, 26, 28, 21, 43, 14, 45, f === 3 ? 2 : 7, 42, f === 3 ? 6 : 10, 34]]);
  if (s.tail) put(s.tail, [['p', 17, 37, 8, 41, 1, 37, -2, 29, 4, 33, 9, 35, 17, 32]]);
  if (H.b.length) put(hair, H.b, shine);
  // far arm, legs, body
  put(cl, [['e', f === 3 ? 15 : 27, 32, 3, 4]]);
  const st = f === 3 ? 4 : f === 2 ? 2 : 0;
  if (s.robe) put(cl, [['p', 17, 34, 27, 34, 31 + st, 44, 13 - st, 44]]);
  else { P.part(s.pants || '#3b3560', [['r', 17 - st, 36, 5, 8], ['r', 23 + st, 36, 5, 8]]); }
  P.part(s.boots || tr, [['r', 16 - st, 42, 7, 3], ['r', 23 + st, 42, 7, 3]]);
  put(cl, [['p', 18, 27, 27, 27, 29, 37, 28, 39, 16, 39, 16, 36]]);
  put(tr, [['r', 16, 35, 13, 2]], { flat: 1 });
  put(tr, [['p', 20, 27, 27, 27, 24, 32]], { flat: 1 });
  if (s.apron) put(s.apron, [['r', 20, 31, 8, 9]]);
  if (s.armor) { put(s.armor, [['e', 16, 30, 5, 4], ['r', 19, 29, 9, 5]]); }
  // head
  put(hair, [['e', 21.5, 17, 10.8, 10]], shine);
  put(skin, [['e', 23, 20.5, 8.8, 7.8]]);
  if (s.beard) put(s.beard, [['p', 17, 23, 31, 23, 30, 29, 25, 33, 19, 29]]);
  const ey = s.eye || '#3f6fd8';
  if (s.old) dot('ink', 21, 21, 22, 20, 23, 20, 24, 21, 28, 21, 29, 20, 30, 20);
  else dot('ink', 20, 19, 21, 18, 22, 18, 23, 18, 28, 18, 29, 18, 30, 18, 21, 19, 21, 20, 21, 21, 28, 19, 28, 20, 28, 21), dot('#ffffff', 22, 19, 29, 19), dot(ey, 22, 20, 22, 21, 29, 20, 29, 21, 22, 22, 21, 22, 29, 22, 28, 22);
  dot('#f28f86', 19, 23, 20, 23, 30, 23);
  if (!s.beard) f === 3 || f === 4 ? dot('#8c2436', 25, 24, 26, 24, 25, 25, 26, 25) : dot('#a8444c', 25, 25, 26, 25);
  put(hair, H.f, shine);
  for (const g of [].concat(s.gear || [])) GEAR[g] && GEAR[g](put, dot, s, aw);
  if (s.scarf) { put(s.scarf, [['p', 15, 26, 29, 26, 30, 30, 15, 30]]); put(s.scarf, [['p', 17, 28, 5, f === 1 ? 31 : 29, 1, f === 1 ? 36 : 33, 8, 34, 17, 31]]); }
  if (aw) { put('#ffd84d', [['p', 24, 9, 26, 6, 28, 9, 26, 12]]); }
  // weapon and near arm
  const A = [[32, 36, -.62], [32, 37, -.56], [12, 29, -2.5], [34, 32, .12], [36, 27, -1.2]][f];
  for (const [c, sh] of W) put(c, sh, { at: A });
  put(cl, [['p', 17, 29, 21, 28, A[0] + 1, A[1] - 2, A[0] - 1, A[1] + 2, 18, 34]]);
  put(s.armor || skin, [['e', A[0], A[1], 2.6, 2.6]]);
  if (s.shield) { put(s.shield, [['p', 26, 27, 38, 27, 38, 37, 32, 43, 26, 37]]); put(tr, [['p', 32, 30, 35, 34, 32, 38, 29, 34]], { flat: 1 }); }
  return P;
}
const GEAR = {
  band: (p, d, s) => { p(s.trim, [['p', 11, 14, 21, 11, 33, 13, 33, 16, 21, 14, 11, 17]]); p(s.trim, [['p', 12, 14, 3, 12, 5, 17, 12, 17]]); },
  leaf: p => { p('#5bb83f', [['p', 4, 13, 14, 2, 28, 1, 40, 11, 30, 12, 20, 10]]); p('#8a5a3a', [['p', 20, 2, 19, -4, 22, -4, 23, 2]]); },
  hood: (p, d, s) => p(s.cloth, [['e', 20, 16, 12, 11.5], ['p', 9, 14, 3, 6, 14, 6], ['-', ['e', 24, 19.5, 8, 7.5]]]),
  helm: (p, d, s) => { p(s.armor || '#9aa6bd', [['p', 10, 18, 11, 8, 20, 4, 31, 8, 34, 17, 26, 15, 17, 16, 16, 25, 11, 24]]); p(s.trim, [['p', 14, 7, 6, -3, 20, -1, 24, 6]]); },
  goggles: p => { p('#5a4636', [['r', 11, 11, 22, 3]]); p('#5ff0dc', [['e', 21, 12, 3.6, 3.2]]); p('#5ff0dc', [['e', 29, 12, 3.2, 3.2]]); },
  horns: (p, d, s) => { p(s.trim, [['p', 14, 10, 7, 5, 6, -4, 12, 2, 19, 7]]); p(s.trim, [['p', 28, 8, 34, 3, 36, -5, 38, 4, 33, 12]]); },
  crown: p => p('#ffd23e', [['p', 13, 10, 11, 1, 16, 5, 20, -2, 24, 5, 30, 0, 30, 9, 22, 7]]),
  halo: p => p('#ffe27a', [['e', 21, 2, 11, 3.4], ['-', ['e', 21, 2, 8, 1.6]]]),
  straw: p => { p('#e8b95a', [['e', 21, 11, 16, 4]]); p('#e8b95a', [['p', 12, 10, 16, 1, 27, 1, 31, 10]]); p('#e5412d', [['p', 13, 8, 30, 8, 31, 11, 12, 11]]); },
  fins: (p, d, s) => { p(s.trim, [['p', 12, 17, 2, 11, 5, 18, 2, 23, 12, 22]]); p(s.trim, [['p', 19, 8, 17, -2, 25, 2, 27, 8]]); },
  flower: p => { p('#ff7fae', [['e', 13, 11, 4.4, 4.4]]); p('#ffe27a', [['e', 13, 11, 1.7, 1.7]], { flat: 1 }); },
  chef: p => { p('#ffffff', [['e', 15, 3, 6, 5.5], ['e', 26, 3, 6, 5.5], ['e', 21, 1, 6, 5.5], ['r', 13, 4, 17, 6]]); },
  beanie: (p, d, s) => { p(s.trim, [['p', 10, 14, 13, 5, 21, 2, 30, 5, 33, 13]]); p('#ffffff', [['e', 20, 1, 3.2, 3.2]]); },
  glasses: (p, d) => { d('ink', 19, 18, 19, 19, 19, 20, 19, 21, 20, 22, 23, 22, 24, 21, 24, 20, 24, 19, 25, 19, 26, 19, 27, 19, 27, 20, 27, 21, 31, 19, 31, 20, 31, 21); },
  ears: (p, d, s) => { p(s.hair, [['p', 12, 10, 9, -3, 20, 6]]); p(s.hair, [['p', 25, 6, 34, -3, 32, 10]]); },
  star: p => p('#ffd23e', [['p', 13, 4, 15, 9, 20, 9, 16, 12, 18, 17, 13, 14, 8, 17, 10, 12, 6, 9, 11, 9]]),
  tophat: (p, d, s) => { p('#3b2a55', [['e', 20, 9, 14, 3]]); p('#3b2a55', [['p', 11, 8, 10, -6, 29, -7, 29, 8]]); p(s.trim, [['p', 11, 4, 29, 4, 29, 7, 11, 7]]); },
  twigs: p => { p('#8a5a3a', [['p', 14, 9, 9, 2, 3, 1, 9, -1, 8, -6, 13, -1, 18, 7]]); p('#8a5a3a', [['p', 27, 8, 31, 1, 30, -5, 34, -1, 39, -2, 35, 3, 31, 9]]); p('#7fd14a', [['e', 4, 1, 3, 2.5], ['e', 39, -2, 3, 2.5]]); },
};

/* ---------- monsters, drawn facing left ---------- */
const eyes = (P, x, y, gap, c = '#fff27a') => { for (const e of [x, x + gap]) P.dot('ink', e - 1, y - 1, e, y - 1, e + 1, y - 1, e + 2, y - 1).dot(c, e, y, e + 1, y, e, y + 1, e + 1, y + 1, e, y + 2).dot('ink', e, y + 1); };
const MOB = {
  blot(P, c, f) { const q = f === 1 ? 1 : 0; P.part(c, [['e', 22, 30 + q, 13 + q, 11 - q], ['p', 14, 24, 11, 11 + q, 21, 20], ['p', 23, 20, 32, 12 + q, 31, 26]]); P.part(c, [['e', f === 3 ? 6 : 10, 38, 5, 3]]); eyes(P, 14, 26 + q, 8); P.dot('#ffffff', 14, 33 + q, 16, 34 + q, 18, 34 + q, 20, 34 + q, 22, 33 + q); },
  wisp(P, c, f) { const q = f === 1 ? 2 : 0; P.part(c, [['e', 21, 25 - q, 10, 9], ['p', 13, 19 - q, 16, 4 + q, 21, 12, 27, 2 + q, 31, 20 - q], ['p', 13, 28 - q, 29, 28 - q, 33, 40, 25, 35, 22, 41, 18, 35]]); P.part('#ffffff', [['e', 20, 27 - q, 6, 5.5]]); eyes(P, 16, 25 - q, 6, '#ff5a4a'); },
  moth(P, c, f) { const q = f === 1 ? 5 : 0; P.part(c, [['p', 22, 22, 40, 6 + q, 42, 20, 34, 26, 38, 35 - q, 25, 30]]); P.part(c, [['p', 20, 22, 4, 7 + q, 1, 20, 9, 26, 6, 34 - q, 19, 30]]); P.part('#ffd84d', [['e', 34, 17 + q / 2, 3, 3], ['e', 8, 17 + q / 2, 3, 3]]); P.part('#f3e3d0', [['e', 21, 26, 5, 10], ['e', 20, 17, 6, 5]]); eyes(P, 16, 16, 6, '#ff5a4a'); P.dot('ink', 17, 11, 16, 10, 15, 9, 23, 11, 24, 10, 25, 9); },
  brolly(P, c, f) { const q = f === 1 ? 1 : 0; P.part('#d99a6a', [['r', 20, 32, 4, 11], ['r', 14, 41, 10, 3]]); P.part(c, [['p', 22, 3 + q, 38, 33, 32, 31, 27, 35, 22, 32, 16, 35, 11, 31, 5, 33]]); P.part('#ffffff', [['e', 19, 22 + q, 6, 5.5]]); P.dot('ink', 16, 21 + q, 17, 21 + q, 16, 22 + q, 17, 22 + q, 16, 23 + q, 17, 23 + q); P.part('#ff6a7a', [['p', 15, 30, 22, 30, 20, f === 3 ? 42 : 37, 14, f === 3 ? 42 : 37]]); },
  mask(P, c, f) { const q = f === 1 ? 2 : 0; P.part('#fff0d8', [['p', 10, 12 - q, 6, -1, 16, 8 - q]]); P.part('#fff0d8', [['p', 28, 8 - q, 37, -1, 34, 13 - q]]); P.part(c, [['p', 8, 11 - q, 22, 6 - q, 35, 11 - q, 34, 27 - q, 27, 36 - q, 15, 36 - q, 8, 27 - q]]); eyes(P, 14, 17 - q, 11); P.part('#ffffff', [['r', 13, 27 - q, 16, 4]]); P.dot('ink', 13, 29 - q, 16, 29 - q, 19, 29 - q, 22, 29 - q, 25, 29 - q, 28, 29 - q); P.part(c, [['e', 20, 23 - q, 3.4, 2.6]]); },
  crab(P, c, f) { const q = f === 1 ? 1 : 0, o = f === 3 ? -4 : 0; P.part(c, [['r', 11, 36, 3, 7], ['r', 17, 38, 3, 6], ['r', 25, 38, 3, 6], ['r', 31, 36, 3, 7]]); P.part(c, [['e', 34, 21 - q, 6, 6], ['-', ['p', 34, 20 - q, 32, 10, 38, 10]]]); P.part(c, [['e', 22, 33 + q, 15, 8]]); P.part(c, [['e', 8 + o, 22 - q, 7, 6.5], ['-', ['p', 7 + o, 21 - q, 1 + o, 11, 9 + o, 11]]]); P.part(c, [['r', 15, 22 + q, 3, 7], ['r', 24, 22 + q, 3, 7]]); eyes(P, 15, 21 + q, 9, '#ffffff'); },
  yeti(P, c, f) { const q = f === 1 ? 1 : 0; P.part(c, [['e', 14, 40, 6, 4], ['e', 29, 40, 6, 4]]); P.part(c, [['e', 22, 27 + q, 14, 14], ['p', 10, 20, 6, 8 + q, 18, 14], ['p', 26, 14, 37, 8 + q, 34, 22]]); P.part('#8fb8e8', [['e', 18, 25 + q, 9, 7]]); eyes(P, 13, 22 + q, 8, '#ffffff'); P.dot('#ffffff', 14, 28 + q, 22, 28 + q).dot('ink', 15, 28 + q, 16, 28 + q, 17, 28 + q, 18, 28 + q, 19, 28 + q, 20, 28 + q, 21, 28 + q); P.part(c, [['e', f === 3 ? 3 : 8, f === 3 ? 25 : 32, 4.5, 5]]); },
  crow(P, c, f) { const q = f === 1 ? -4 : 2; P.part('#f2a23a', [['r', 19, 37, 2, 7], ['r', 25, 37, 2, 7]]); P.part(c, [['p', 26, 28, 43, 34, 41, 39, 26, 37]]); P.part(c, [['e', 23, 28, 11, 10], ['e', 17, 17, 8.5, 8], ['p', 18, 10, 27, 3, 24, 13]]); P.part('#f2a23a', [['p', 11, 15, 0, 19, 11, 22]]); P.part(c, [['p', 20, 24, 40, 15 + q, 36, 29, 24, 34]]); eyes(P, 13, 15, 6); },
};
function mob(t, c, f = 0) { const P = new Pix(54, 56, 6, 8); MOB[t](P, c, f); return P; }

const BOSS = {
  tiger(P, f) { const q = f === 1 ? 1 : 0, o = f === 3 ? -6 : 0;
    P.part('#ffffff', [['p', 58, 52, 74, 44, 72, 24, 78, 26, 80, 48, 62, 62]]);
    P.part('#f08a24', [['p', 30, 40, 66, 38, 72, 62, 64, 62, 60, 72, 36, 72, 30, 62]]); P.part('#e5412d', [['p', 36, 38, 62, 37, 60, 54, 38, 54]]); P.part('#ffd23e', [['p', 42, 40, 56, 40, 49, 51]], { flat: 1 });
    P.part('#f08a24', [['r', 32 + o, 62, 9, 14], ['r', 56, 62, 9, 14]]); P.part('#ffffff', [['r', 30 + o, 72, 12, 5], ['r', 54, 72, 12, 5]]);
    P.part('#f08a24', [['e', 13 + o, 13 + q, 8, 8], ['e', 45 + o, 13 + q, 8, 8]]);
    P.part('#ffa63a', [['e', 29 + o, 31 + q, 25, 22]]); P.part('#fff6e4', [['e', 25 + o, 42 + q, 16, 11]]);
    for (const [x, y, w, d] of [[26, 12, 3, 9], [18, 14, 3, 6], [34, 14, 3, 6], [46, 28, 7, 3], [46, 35, 6, 3], [6, 29, 6, 3]]) P.part('#3b2447', [['r', x + o, y + q, w, d]], { flat: 1 });
    for (const x of [15, 34]) { P.part('#ffffff', [['e', x + o, 28 + q, 6.5, 6]]); P.part('#1f8a6a', [['e', x - 2 + o, 29 + q, 3.4, 4]]); P.dot('ink', x - 3 + o, 29 + q, x - 3 + o, 30 + q); P.part('#3b2447', [['p', x - 8 + o, 22 + q, x + 8 + o, (x < 20 ? 25 : 19) + q, x + 8 + o, (x < 20 ? 28 : 22) + q, x - 8 + o, 25 + q]], { flat: 1 }); }
    P.part('#e5412d', [['p', 20 + o, 37 + q, 28 + o, 37 + q, 24 + o, 41 + q]]); P.part('#7a1f35', [['p', 13 + o, 45 + q, 37 + o, 44 + q, 33 + o, 52 + q, 17 + o, 52 + q]]); P.part('#ffffff', [['p', 15 + o, 45 + q, 20 + o, 45 + q, 17 + o, 50 + q], ['p', 30 + o, 45 + q, 35 + o, 45 + q, 33 + o, 50 + q]]); },
  toad(P, f) { const q = f === 1 ? 2 : 0;
    P.part('#3f8f3a', [['e', 62, 64, 14, 11], ['e', 20, 66, 13, 9]]); P.part('#59b545', [['e', 41, 48 + q, 33, 27 - q]]); P.part('#f3e6a8', [['e', 33, 58 + q, 23, 16 - q]]);
    P.part('#59b545', [['e', 24, 21 + q, 10, 10], ['e', 53, 21 + q, 10, 10]]); for (const x of [22, 51]) { P.part('#ffd23e', [['e', x, 21 + q, 6.5, 6.5]]); P.part('#2b1636', [['r', x - 5, 20 + q, 9, 3]], { flat: 1 }); }
    P.part('#2f6d30', [['e', 64, 38 + q, 4, 3], ['e', 58, 31 + q, 3, 2.4], ['e', 68, 48 + q, 4, 3]]); P.part('#2b1636', [['p', 10, 39 + q, 62, 37 + q, 58, 41 + q, 14, 43 + q]], { flat: 1 });
    P.part('#ffd23e', [['p', 28, 12 + q, 26, 0 + q, 33, 5 + q, 39, -3 + q, 45, 5 + q, 52, 0 + q, 49, 12 + q]]); P.part('#e5412d', [['e', 39, 7 + q, 2.6, 2.6]]);
    if (f === 3) P.part('#ff6a7a', [['p', 12, 40, 14, 45, -8, 58, -12, 52]]); P.part('#3f8f3a', [['e', 12, 74, 10, 4], ['e', 66, 74, 11, 4]]); },
  cat(P, f) { const q = f === 1 ? 1 : 0, u = f === 3 ? 14 : 0;
    P.part('#30c4b0', [['r', 24, 70, 13, 7], ['r', 46, 70, 13, 7]]); P.part('#f7f4ff', [['p', 20, 42, 62, 42, 68, 70, 60, 74, 22, 74, 14, 70]]); P.part('#ffd23e', [['e', 41, 58, 12, 12]]); P.part('#e08f1a', [['r', 40, 51, 3, 14], ['r', 35, 54, 13, 2], ['r', 35, 59, 13, 2]], { flat: 1 });
    P.part('#f7f4ff', [['p', 16, 20 + q, 13, -2 + q, 32, 9 + q]]); P.part('#f7f4ff', [['p', 48, 9 + q, 66, -2 + q, 64, 22 + q]]); P.part('#ff6fae', [['p', 18, 14 + q, 17, 4 + q, 26, 9 + q], ['p', 55, 9 + q, 62, 4 + q, 61, 14 + q]]);
    P.part('#f7f4ff', [['e', 40, 25 + q, 28, 19]]); P.part('#2a2350', [['p', 16, 18 + q, 60, 17 + q, 62, 29 + q, 17, 30 + q]]); P.part('#4dfbe0', [['p', 21, 22 + q, 31, 20 + q, 31, 26 + q, 21, 27 + q]]); P.part('#4dfbe0', [['p', 44, 20 + q, 55, 21 + q, 55, 26 + q, 44, 26 + q]]);
    P.part('#ff6fae', [['e', 37, 33 + q, 3, 2]]); P.dot('ink', 32, 37 + q, 33, 38 + q, 34, 38 + q, 35, 38 + q, 36, 37 + q, 37, 37 + q, 38, 38 + q, 39, 38 + q, 40, 38 + q, 41, 37 + q); P.part('#e5412d', [['r', 20, 42, 42, 5]]); P.part('#ffd23e', [['e', 38, 46, 4, 4]]);
    P.part('#30c4b0', [['e', 66, 56, 7, 9]]); P.part('#f7f4ff', [['p', 14, 52, 22, 52, 14 - u / 2, 18 + u, 4 - u, 20 + u]]); P.part('#30c4b0', [['e', 8 - u, 17 + u, 9, 8]]); },
  giant(P, f) { const q = f === 1 ? 1 : 0, o = f === 3 ? -8 : 0;
    P.part('#9cc4ee', [['e', 28, 74, 11, 6], ['e', 56, 74, 11, 6]]); P.part('#dff0ff', [['e', 42, 52 + q, 28, 24]]); P.part('#7aa6dc', [['p', 60, 34, 66, 18, 69, 34, 77, 26, 72, 46]]); P.part('#7aa6dc', [['p', 20, 6 + q, 26, -9 + q, 31, 5 + q, 38, -12 + q, 43, 5 + q, 52, -7 + q, 52, 9 + q]]);
    P.part('#dff0ff', [['e', 36, 22 + q, 21, 18]]); P.part('#5b86c8', [['p', 18, 18 + q, 48, 16 + q, 49, 26 + q, 18, 28 + q]]); P.part('#ffffff', [['e', 25, 22 + q, 3.6, 3.6], ['e', 40, 21 + q, 3.6, 3.6]]); P.dot('#e5412d', 24, 22 + q, 25, 22 + q, 24, 23 + q, 39, 21 + q, 40, 21 + q, 39, 22 + q);
    P.part('#ffffff', [['p', 16, 30 + q, 50, 29 + q, 46, 44 + q, 38, 40 + q, 33, 50 + q, 27, 41 + q, 20, 45 + q]]); P.part('#dff0ff', [['e', 68, 56, 9, 13]]); P.part('#dff0ff', [['p', 18, 40, 28, 50, 14 + o, 68, 0 + o, 60]]); P.part('#7aa6dc', [['e', 6 + o, 64, 10, 9]]); P.part('#ffffff', [['p', -2 + o, 60, -8 + o, 66, 0 + o, 67], ['p', 2 + o, 70, 0 + o, 77, 8 + o, 72]]); },
  dragon(P, f) { const q = f === 1 ? 2 : 0, o = f === 3 ? -6 : 0;
    P.part('#6a4ad0', [['e', 56, 60, 22, 16], ['-', ['e', 55, 58, 11, 6]]]); P.part('#ffd9f0', [['e', 46, 73, 17, 5]]); P.part('#6a4ad0', [['p', 70, 56, 82, 38, 76, 18, 84, 22, 88, 44, 78, 66]]); P.part('#7f5fe8', [['p', 34, 30, 54, 26, 62, 44, 56, 62, 40, 62, 44, 46]]); P.part('#ffd9f0', [['p', 34, 34, 42, 40, 41, 60, 36, 60, 38, 46]]);
    P.part('#ffd23e', [['p', 46, 14 + q, 64, -4 + q, 60, 8 + q, 70, 8 + q, 54, 22 + q]]); P.part('#4de0f0', [['p', 48, 20 + q, 70, 20 + q, 60, 27 + q, 70, 35 + q, 57, 36 + q, 60, 48 + q, 46, 38 + q]]);
    P.part('#7f5fe8', [['e', 40, 24 + q, 17, 14], ['p', 40, 16 + q, 8 + o, 21 + q, 4 + o, 28 + q, 10 + o, 33 + q, 40, 37 + q]]); P.part('#5a3cb8', [['p', 40, 34 + q, 12 + o, 34 + q + (f === 3 ? 5 : 1), 14 + o, 39 + q + (f === 3 ? 6 : 0), 38, 43 + q]]); P.part('#ffffff', [['p', 12 + o, 32 + q, 17 + o, 32 + q, 14 + o, 38 + q], ['p', 22 + o, 33 + q, 27 + o, 33 + q, 24 + o, 39 + q]]);
    P.part('#ffd23e', [['e', 35, 21 + q, 6, 4.6]]); P.dot('ink', 33, 19 + q, 33, 20 + q, 33, 21 + q, 33, 22 + q, 34, 20 + q, 34, 21 + q); P.part('#3a247a', [['p', 27, 13 + q, 44, 17 + q, 43, 20 + q, 27, 17 + q]]); P.dot('ink', 8 + o, 24 + q, 9 + o, 24 + q); P.part('#ffd23e', [['p', 10 + o, 28 + q, -6 + o, 38 + q, -8 + o, 36 + q, 8 + o, 25 + q]]); },
  queen(P, f) { const q = f === 1 ? 6 : 0;
    P.part('#8a2f8f', [['p', 44, 36, 78, 2 + q, 86, 26, 76, 40, 82, 62 - q, 62, 66, 46, 50]]); P.part('#8a2f8f', [['p', 36, 36, 4, 2 + q, -6, 26, 4, 40, -2, 62 - q, 18, 66, 34, 50]]);
    for (const [x, y, r] of [[68, 24, 8], [12, 24, 8], [66, 52, 5], [14, 52, 5]]) { P.part('#ffb13d', [['e', x, y + q / 3, r, r]]); P.part('#3a1650', [['e', x, y + q / 3, r / 2, r / 2]]); }
    P.part('#f5e6da', [['p', 34, 40, 47, 40, 52, 70, 41, 78, 29, 70]]); P.part('#c23b6e', [['p', 33, 46, 48, 46, 49, 51, 32, 51], ['p', 31, 58, 50, 58, 51, 63, 30, 63]]); P.part('#ffffff', [['e', 40, 42, 13, 6]]);
    P.part('#f5e6da', [['e', 39, 26, 14, 13]]); P.part('#3a1650', [['p', 25, 24, 28, 12, 41, 9, 53, 15, 53, 26, 44, 18, 37, 21, 31, 19]]); for (const x of [30, 41]) { P.part('#e5412d', [['e', x + 2, 28, 4, 4.6]]); P.dot('#ffffff', x + 1, 26, x + 2, 26); }
    P.dot('#7a1f35', 35, 35, 36, 35, 37, 35, 38, 35); P.part('#ffd23e', [['p', 30, 12, 26, 0, 34, 6, 40, -6, 46, 6, 54, 0, 50, 13]]); P.part('#3a1650', [['p', 32, 6, 20, -6, 14, -4, 20, -9, 34, 4]]); P.part('#3a1650', [['p', 47, 4, 60, -8, 67, -4, 60, -5, 49, 7]]);
    if (f === 3) P.part('#ffb13d', [['e', 24, 54, 6, 6]]); },
};
function boss(t, f = 0) { const P = new Pix(108, 98, 14, 16); BOSS[t](P, f); return P; }

// The lantern itself, lit in a rarity color.
function lantern(c, lit) {
  const P = new Pix(40, 52, 4, 3);
  P.part('#6b3a2e', [['r', 15, 0, 2, 6]]); P.part('#3b2447', [['r', 9, 5, 14, 4]]);
  P.part(c, [['e', 16, 23, 14, 16]]); for (const y of [15, 21, 27, 33]) P.part(lit ? '#fff3b0' : '#7a2c3c', [['r', 3, y, 26, 1], ['-', ['r', -9, y, 12 + Math.abs(y - 23) / 5, 2]], ['-', ['r', 29 - Math.abs(y - 23) / 5, y, 9, 2]]], { flat: 1 });
  if (lit) P.part('#fffbe0', [['p', 16, 13, 22, 25, 16, 32, 10, 25]]);
  P.part('#3b2447', [['r', 9, 37, 14, 4]]); P.part('#ffd23e', [['r', 14, 41, 4, 7]]);
  return P;
}

/* ---------- backdrops ---------- */
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function sky(g, W, H, cols) {
  const im = g.createImageData(W, H), C = cols.map(hex);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const f = Math.min(.9999, y / H) * (C.length - 1) * 2, q = Math.floor(f + (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16) / 2, i = Math.min(C.length - 2, Math.floor(q)), c = mix(C[i], C[i + 1], q - i), k = (y * W + x) * 4;
    im.data[k] = c[0]; im.data[k + 1] = c[1]; im.data[k + 2] = c[2]; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0);
}
function scene(W, H, gy, n) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), R = rng(77 + n * 131);
  const r = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const disc = (c, x, y, q) => { g.fillStyle = c; for (let j = -q; j <= q; j++) { const w = Math.round(Math.sqrt(q * q - j * j)); g.fillRect(Math.round(x - w), Math.round(y + j), w * 2, 1); } };
  const hills = (c, base, amp, len, ph) => { g.fillStyle = c; for (let x = 0; x < W; x++) { const y = Math.round(base - amp * (.5 + .32 * Math.sin(x / len + ph) + .18 * Math.sin(x / len * 2.7 + ph * 3))); g.fillRect(x, y, 1, gy - y + 1); } };
  const cloud = (c, x, y, s) => { for (const [a, b, q] of [[0, 0, 5], [7, -3, 7], [16, -1, 6], [24, 1, 4]]) disc(c, x + a * s, y + b * s, Math.round(q * s)); };
  const pine = (x, y, h, c, top) => { r('#4a3355', x - 1, y - h * .2, 3, h * .2); for (let i = 0; i < h * .9; i++) { const w = (i % Math.max(5, h * .28 | 0)) * .55 + i * .24 + 1; r(i % Math.max(5, h * .28 | 0) < 2 && top ? top : c, x - w, y - h + i, w * 2 + 1, 1); } };
  const lamp = (x, y, c = '#ff5b3a') => { r('#40264d', x, y - 3, 1, 3); r(c, x - 3, y, 7, 8); r('#ffd98a', x - 1, y + 1, 3, 6); r('#40264d', x - 2, y - 1, 5, 1); r('#40264d', x - 2, y + 8, 5, 1); };
  const string = (y, sag, step, cols) => { g.fillStyle = '#40264d'; for (let x = 0; x < W; x++) g.fillRect(x, Math.round(y + sag * Math.sin(x / W * Math.PI)), 1, 1); let i = 0; for (let x = step / 2; x < W; x += step) lamp(Math.round(x), Math.round(y + sag * Math.sin(x / W * Math.PI)) + 3, cols[i++ % cols.length]); };
  const ground = (a, b, c, d) => { r(a, 0, gy, W, H - gy); r(b, 0, gy, W, 2); for (let i = 0; i < W * (H - gy) / 90; i++) { const y = gy + 5 + R() * (H - gy - 5), w = 3 + (y - gy) / 6 + R() * 6; r(R() < .5 ? c : d, R() * W, y, w, 1 + (y - gy > 30)); } };
  const S = [
    () => { sky(g, W, gy, ['#4b3b9c', '#c2559a', '#ff8f6b', '#ffd98f']); disc('#fff0b8', W * .72, gy * .55, 17); hills('#a8508e', gy, gy * .34, 38, 1); hills('#7d3f86', gy, gy * .2, 24, 4);
      for (let x = -6; x < W; ) { const w = 34 + R() * 22, h = 24 + R() * 14, y = gy - h; r('#5b3566', x + 3, y, w - 6, h); r('#fff0c4', x + 7, y + 7, w - 14, 9); for (let i = x + 10; i < x + w - 8; i += 6) r('#5b3566', i, y + 7, 1, 9); r(R() < .5 ? '#e5412d' : '#2f56b8', x + 5, y + 3, w - 10, 4); for (let i = 0; i < 7; i++) r(i < 2 ? '#9a5a86' : '#40264d', x - 2 + (6 - i) * .9, y - 7 + i, w + 4 - (6 - i) * 1.8, 1); x += w + 5 + R() * 12; }
      string(gy * .3, 12, 30, ['#ff5b3a', '#ffb52e']); ground('#c9786a', '#f0b184', '#b5665f', '#d98d76'); },
    () => { sky(g, W, gy, ['#1f6d78', '#3fa58a', '#a9dba0']); hills('#4d9f86', gy, gy * .4, 40, 2); for (const [c, d, n2, w] of [['#3c8a70', '#57a884', .11, 3], ['#1f6455', '#3f8f63', .07, 5]]) for (let i = 0; i < W * n2; i++) { const x = R() * W; r(c, x, 0, w, gy); r(d, x, 0, 1, gy); for (let y = R() * 20; y < gy; y += 16 + w) r(d, x - 1, y, w + 2, 1); if (R() < .6) for (let k = 0; k < 4; k++) r(d, x + w + k * 2, 8 + R() * gy * .5, 6, 1); }
      const x = W * .5; r('#8d8f9a', x - 6, gy - 22, 13, 22); r('#6d6f80', x - 10, gy - 27, 21, 5); r('#ffd98a', x - 3, gy - 18, 7, 8); ground('#3f7d52', '#8fd07a', '#2f6b4a', '#5da262'); for (let i = 0; i < 5; i++) { const y = gy + 9 + R() * (H - gy) * .8; r('#8fd6d0', R() * W, y, 22, 2); } },
    () => { sky(g, W, gy, ['#123a63', '#136f86', '#36c0a8', '#d8f7b8']); for (const [c, hmin, hh, lit] of [['#1c7a8c', .35, .3, '#5fd8c4'], ['#17405f', .16, .32, '#ffe27a']]) for (let x = -5; x < W; ) { const w = 16 + R() * 22, h = gy * (hmin + R() * hh); r(c, x, gy - h, w, h); for (let y = gy - h + 5; y < gy - 4; y += 6) for (let i = x + 3; i < x + w - 3; i += 5) if (R() < .45) r(lit, i, y, 2, 3); if (R() < .4) { const k = ['#ff5f9e', '#ffb52e', '#4dfbe0'][R() * 3 | 0], q = Math.min(w - 4, 13); r('#0f2a45', x + 2, gy - h - 11, q, 11); r(k, x + 3, gy - h - 10, q - 2, 9); r('#ffffff', x + 5, gy - h - 7, q - 6, 1); r('#ffffff', x + 5, gy - h - 4, q - 8, 1); } x += w + 1; }
      ground('#345a78', '#8fe0cf', '#2b4c69', '#44708c'); r('#d8f7ee', 0, gy - 9, W, 1); for (let x = 0; x < W; x += 14) r('#8fb9c4', x, gy - 9, 1, 9); },
    () => { sky(g, W, gy, ['#6fa6e8', '#a9d0f5', '#fbe6ef']); hills('#93b6e2', gy, gy * .75, 30, 1.2); hills('#c4dcf4', gy, gy * .5, 26, 3); for (let i = 0; i < W / 13; i++) pine(R() * W, gy + 1, 24 + R() * 34, '#4f7fae', '#ffffff');
      const x = W * .5 | 0; for (const o of [-24, 20]) r('#e5412d', x + o, gy - 46, 5, 46); r('#e5412d', x - 30, gy - 40, 61, 4); r('#b52a28', x - 34, gy - 51, 69, 5); r('#ffffff', x - 34, gy - 53, 69, 3); ground('#e9f3fc', '#ffffff', '#cfe1f3', '#ffffff'); },
    () => { sky(g, W, gy, ['#3f7fd8', '#8cc4f0', '#ffe6b0', '#ffc78a']); disc('#fffbe0', W * .3, gy * .62, 13); cloud('#fff4da', W * .04, gy * .3, 1.1); cloud('#fff4da', W * .66, gy * .2, 1.4); const x = W * .5; for (const [o, w, h] of [[-46, 22, .4], [24, 22, .44], [-21, 42, .62]]) { const y = gy - gy * h; r('#fff7e6', x + o, y, w, gy * h); r('#e6c9a4', x + o + w - 4, y, 4, gy * h); for (let k = 0; k < 3; k++) { const yy = y + k * gy * .15; for (let i = 0; i < 6; i++) r(i < 1 ? '#6fd0c8' : '#2f7d96', x + o - 6 + (5 - i), yy + i, w + 12 - (5 - i) * 2, 1); r('#40446a', x + o + w / 2 - 3, yy + 10, 6, 6); } }
      for (let i = -10; i < W; i += 26) cloud('#ffffff', i, gy - 1 + R() * 5, 1.2); ground('#f4ead8', '#ffffff', '#e0cfb8', '#fffaf0'); },
    () => { sky(g, W, gy, ['#120f33', '#2c1d5c', '#6a3486', '#d86a8e']); for (let i = 0; i < W * gy / 260; i++) r(R() < .2 ? '#ffe9a8' : '#c9b8f2', R() * W, R() * gy * .8, 1, 1); disc('#4f9fd8', W * .24, gy * .34, 15); disc('#8fe0b0', W * .24 - 4, gy * .34 - 4, 5); disc('#8fe0b0', W * .24 + 6, gy * .34 + 5, 4);
      hills('#7c5aa0', gy, gy * .3, 34, 5); hills('#9f80bd', gy, gy * .15, 22, 2); ground('#c9b4d8', '#f2e4f4', '#a890c2', '#dccbe6'); for (let i = 0; i < W / 22; i++) { const y = gy + 8 + R() * (H - gy), x = R() * W, w = 9 + (y - gy) / 4; r('#a890c2', x, y, w, 3); r('#f2e4f4', x + 1, y + 3, w - 2, 1); } },
  ];
  S[n](); return cv;
}
return { Pix, hero, mob, boss, lantern, scene, rng, hex, mix, css, ramp };
})();
