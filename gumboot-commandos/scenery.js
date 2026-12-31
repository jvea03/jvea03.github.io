'use strict';
// Gumboot Commandos: skies, far-off layers, the ground and the things standing on it.
const Scenery = (() => {
  const { INK, pixel, spr, shape, oval, slab, poly, line, limb, dot, bar, tint, rgb, seeded } = Art, { sin, cos, max, min, abs, floor, round, PI } = Math, W = 640, H = 240, PIT = 9999;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  // A sky of flat colours that melt into each other through a checker of pixels.
  function sky(stops) {
    const c = document.createElement('canvas'); c.width = 64; c.height = H; const g = c.getContext('2d'), im = g.createImageData(64, H), cols = stops.map(s => rgb(s[1]));
    for (let y = 0; y < H; y++) { let i = 0; while (i < stops.length - 2 && y >= stops[i + 1][0]) i++; const f = min(1, max(0, (y - stops[i][0]) / (stops[i + 1][0] - stops[i][0]))), steps = 5; for (let x = 0; x < 64; x++) { const q = f * steps, up = (q % 1) * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0, k = min(1, (floor(q) + up) / steps), o = (y * 64 + x) * 4; for (let n = 0; n < 3; n++) im.data[o + n] = cols[i][n] + (cols[i + 1][n] - cols[i][n]) * k; im.data[o + 3] = 255; } }
    g.putImageData(im, 0, 0); return c;
  }
  // A strip that repeats every 640 pixels: anything over the edge is drawn again on the other side.
  const strip = draw => pixel(W, H, c => { for (const x of [-W, 0, W]) { c.save(); c.translate(x, 0); draw(c, seeded(5)); c.restore(); } });
  const O = { ink: 0, flat: 1 }, blob = (c, col, x, y, rx, ry) => shape(c, col, oval(x, y, rx, ry), O), tri = (c, col, ...p) => shape(c, col, poly(...p), O);
  function ridge(c, col, y, amp, step, r, base = H) { c.fillStyle = col; c.beginPath(); c.moveTo(0, base); const first = r() * amp; let x = 0; c.lineTo(0, y - first); while (x < W - step) { x += step * (.6 + r() * .8); if (x > W - step * .5) break; c.lineTo(x, y - r() * amp); } c.lineTo(W, y - first); c.lineTo(W, base); c.fill(); }
  const cloud = (c, x, y, s, a = '#ffffff', b = '#d5ecf7') => { for (const [col, d] of [[b, 3 * s], [a, 0]]) for (const [dx, dy, r] of [[-20, 2, 9], [-7, -4, 13], [10, -1, 11], [23, 3, 7]]) blob(c, col, x + dx * s, y + dy * s + d, r * s * 1.2, r * s * .8); };
  function palmTree(c, x, y, h, a, b, trunk) { limb2(c, trunk, 4, x, y, x + 3, y - h * .5, x + 9, y - h); for (const [i, k] of [-2.7, -2.1, -1.2, -.5, .2, 3.1].entries()) { const ex = x + 9 + cos(k) * 24, ey = y - h + sin(k) * 11 + 9; c.fillStyle = i % 2 ? a : b; c.beginPath(); c.moveTo(x + 9, y - h); c.quadraticCurveTo(x + 9 + cos(k) * 14, y - h + sin(k) * 16 - 4, ex, ey); c.quadraticCurveTo(x + 9 + cos(k) * 12, y - h + sin(k) * 8 + 2, x + 9, y - h + 2); c.fill(); } }
  const limb2 = (c, col, w, ...p) => line(c, col, w, ...p);
  const pine = (c, x, y, s, a, b) => { for (let i = 0; i < 3; i++) { tri(c, a, x - (15 - i * 4) * s, y - i * 11 * s, x + (15 - i * 4) * s, y - i * 11 * s, x, y - (22 + i * 11) * s); tri(c, b, x - (15 - i * 4) * s * .55, y - (8 + i * 11) * s, x + 1, y - (8 + i * 11) * s, x, y - (22 + i * 11) * s); } };
  const THEMES = {
    beach: { sky: [[0, '#3fa7e0'], [90, '#8fd8ee'], [150, '#fff0c9']], water: ['#2f8fd0', '#8fe0f0'],
      layers: [[.08, 0, c => { blob(c, '#fff6cf', 470, 50, 20, 20); cloud(c, 90, 45, 1); cloud(c, 300, 70, .7); cloud(c, 560, 86, .9); }],
        [.18, 0, (c, r) => { bar(c, '#2f8fd0', 0, 146, W, 94); for (let i = 0; i < 60; i++) bar(c, i % 3 ? '#57b4e2' : '#bff0fa', r() * W, 148 + r() * r() * 50, 6 + r() * 18, 1); tri(c, '#5f9f8f', 130, 147, 175, 118, 205, 128, 262, 147); tri(c, '#7fbf9a', 130, 147, 175, 118, 180, 147); bar(c, '#e8d29a', 126, 146, 142, 2); shape(c, '#dfe8f7', poly(396, 140, 452, 140, 444, 148, 402, 148), O); bar(c, '#7a5a34', 424, 112, 2, 28); tri(c, '#ffffff', 427, 112, 427, 137, 447, 137); }],
        [.45, 0, (c, r) => { ridge(c, '#e2c27c', 180, 9, 60, r); for (let i = 0; i < 8; i++) palmTree(c, 30 + i * 80 + r() * 30, 182, 40 + r() * 26, '#4f9f62', '#3a8456', '#a87a4a'); for (let i = 0; i < 12; i++) blob(c, '#6fb56a', r() * W, 180, 9 + r() * 9, 6); }]] },
    swamp: { sky: [[0, '#2f6b64'], [110, '#8fb56a'], [170, '#e6dc8a']], water: ['#4f7a34', '#9ac04a'],
      layers: [[.1, 0, (c, r) => { blob(c, '#f4efb0', 330, 84, 26, 26); for (let i = 0; i < 22; i++) { const x = i * 29 + r() * 14, w = 4 + r() * 5; bar(c, '#5f9468', x, 40, w, 200); blob(c, '#5f9468', x, 38 + r() * 20, 26, 16); } }],
        [.25, 0, (c, r) => { for (let i = 0; i < 12; i++) { const x = i * 53 + r() * 24; tri(c, '#3f7355', x - 14, 196, x - 5, 100, x - 3, 20, x + 6, 20, x + 8, 100, x + 18, 196); blob(c, '#3f7355', x, 22 + r() * 16, 40, 20); for (let k = 0; k < 3; k++) bar(c, '#4f8a5a', x - 24 + k * 22 + r() * 8, 34, 2, 26 + r() * 34); } bar(c, '#4f7a4a', 0, 186, W, 60); }],
        [.5, 0, (c, r) => { for (let i = 0; i < 5; i++) { const x = i * 128 + 20 + r() * 50; tri(c, '#2a5748', x - 26, 210, x - 9, 150, x - 8, 0, x + 9, 0, x + 12, 150, x + 30, 210); blob(c, '#2a5748', x, -2, 62, 26); for (let k = 0; k < 5; k++) bar(c, '#35694f', x - 46 + k * 22, 10, 2, 24 + r() * 60); dot(c, '#e6dc8a', x - 2, 90, 0); } for (let i = 0; i < 70; i++) tri(c, i % 2 ? '#35694f' : '#2a5748', i * 9.2, 210, i * 9.2 + 4, 176 + r() * 14, i * 9.2 + 8, 210); }]] },
    train: { sky: [[0, '#4a4f9a'], [90, '#d98aa8'], [160, '#ffd9a8']], water: ['#2b2a4a', '#4a4a6e'], speed: 3.2,
      layers: [[.04, .02, c => { blob(c, '#fff0d0', 200, 108, 18, 18); cloud(c, 420, 50, 1, '#f3b8c4', '#d98aa8'); cloud(c, 60, 78, .7, '#f3b8c4', '#d98aa8'); }],
        [.1, .05, (c, r) => { for (let i = 0; i < 7; i++) { const x = i * 92 + r() * 30, h = 66 + r() * 46, w = 74; tri(c, '#7a78b8', x - w, 190, x, 190 - h, x + w, 190); tri(c, '#6664a4', x, 190 - h, x + w, 190, x + 12, 190); tri(c, '#fff3ee', x, 190 - h, x - 22, 190 - h * .7, x - 8, 190 - h * .74, x, 190 - h * .66, x + 10, 190 - h * .75, x + 22, 190 - h * .7); } bar(c, '#a9a6d6', 0, 184, W, 60); }],
        [.3, .32, (c, r) => { ridge(c, '#dfe4f7', 190, 14, 70, r); for (let i = 0; i < 26; i++) pine(c, i * 25 + r() * 12, 196 + r() * 6, .8 + r() * .5, '#4a5f8f', '#dfe4f7'); }],
        [.5, 1, (c, r) => { ridge(c, '#f6f8ff', 218, 6, 40, r); for (let i = 0; i < 5; i++) { const x = i * 128 + 30; bar(c, '#5a4a5e', x, 128, 4, 100); bar(c, '#5a4a5e', x - 9, 136, 22, 3); } for (let i = 0; i < 9; i++) pine(c, i * 71 + r() * 30, 226, 1.1, '#34457a', '#f6f8ff'); }]] },
    canyon: { sky: [[0, '#e8743a'], [80, '#ffb45c'], [160, '#ffe6a0']], water: ['#a8421f', '#ffb45c'],
      layers: [[.08, 0, c => { blob(c, '#fff3cf', 180, 66, 24, 24); cloud(c, 420, 46, .8, '#ffd9a0', '#ffb45c'); }],
        [.18, 0, (c, r) => { for (let i = 0; i < 7; i++) { const x = i * 94 + r() * 20, w = 26 + r() * 24, h = 50 + r() * 40; tri(c, '#d9743f', x - w - 12, 200, x - w, 190 - h, x + w, 190 - h, x + w + 14, 200); tri(c, '#c25f34', x + w * .4, 190 - h, x + w, 190 - h, x + w + 14, 200, x + w * .6, 200); for (let k = 0; k < 3; k++) bar(c, '#e8925a', x - w, 198 - h + k * 14, w * 1.4, 3); } bar(c, '#d9743f', 0, 188, W, 60); }],
        [.42, 0, (c, r) => { ridge(c, '#b04f2c', 184, 26, 50, r); ridge(c, '#96402a', 204, 16, 38, r); for (let i = 0; i < 6; i++) { const x = i * 105 + r() * 50; bar(c, '#6a2f2a', x, 116, 4, 90); bar(c, '#6a2f2a', x + 34, 116, 4, 90); bar(c, '#6a2f2a', x - 6, 112, 50, 5); line(c, '#6a2f2a', 2, x, 206, x + 36, 118); line(c, '#6a2f2a', 2, x + 36, 206, x, 118); } }]] },
    docks: { sky: [[0, '#2a2a6a'], [90, '#8a4a9a'], [150, '#ff9a7a']], water: ['#23407a', '#6fa0d8'],
      layers: [[.06, 0, (c, r) => { for (let i = 0; i < 40; i++) bar(c, '#ffe6f0', r() * W, r() * 80, 1, 1); blob(c, '#ffd9a8', 420, 132, 28, 28); cloud(c, 160, 66, .8, '#c46aa8', '#9a509a'); }],
        [.14, 0, (c, r) => { for (let i = 0; i < 30; i++) { const x = i * 22, h = 20 + r() * 46; bar(c, '#5a3a86', x, 156 - h, 20, h + 10); for (let k = 0; k < 4; k++) if (r() > .4) bar(c, '#ffc97a', x + 4 + (k % 2) * 7, 162 - h + (k >> 1) * 9, 3, 4); } bar(c, '#3a3f8a', 0, 156, W, 90); for (let i = 0; i < 60; i++) bar(c, i % 4 ? '#5a5fae' : '#ff9a7a', 330 * (i % 4 ? r() * 2 : 1) + r() * 180, 158 + r() * 40, 8 + r() * 16, 1); }],
        [.4, 0, (c, r) => { for (let i = 0; i < 3; i++) { const x = 60 + i * 214; line(c, '#33255e', 6, x, 210, x + 8, 60); line(c, '#33255e', 6, x + 40, 210, x + 30, 60); line(c, '#33255e', 5, x - 46, 74, x + 120, 40); line(c, '#33255e', 2, x + 20, 40, x + 114, 42); bar(c, '#33255e', x + 6, 46, 26, 20); line(c, '#33255e', 1.4, x + 104, 44, x + 104, 104); bar(c, '#4a357e', x + 94, 104, 20, 13); } const cs = ['#8a3a5e', '#3a5a8a', '#6a4a8a', '#a8603a']; for (let i = 0; i < 16; i++) for (let k = 0; k < 1 + r() * 3; k++) { bar(c, cs[floor(r() * 4)], i * 41, 184 - k * 18, 39, 17); for (let n = 0; n < 6; n++) bar(c, '#2a2050', i * 41 + 4 + n * 6, 187 - k * 18, 1, 11); } bar(c, '#2a2050', 0, 201, W, 50); }]] },
    fort: { sky: [[0, '#1c1642'], [100, '#5a2a6a'], [170, '#d0504a']], water: ['#d8481f', '#ffc24a'],
      layers: [[.05, 0, (c, r) => { for (let i = 0; i < 60; i++) bar(c, '#d8c8ff', r() * W, r() * 120, 1, 1); blob(c, '#fff0c9', 150, 52, 22, 22); blob(c, '#e2cfa0', 144, 46, 5, 4); blob(c, '#e2cfa0', 157, 58, 4, 3); cloud(c, 420, 70, .9, '#4a2a66', '#3a2058'); }],
        [.15, 0, (c, r) => { for (let i = 0; i < 9; i++) { const x = i * 72 + r() * 16, h = 60 + r() * 60, w = 20 + r() * 12; bar(c, '#432457', x, 196 - h, w, h); for (let k = 0; k < 4; k++) bar(c, '#432457', x - 3 + k * (w + 2) / 3.6, 190 - h, 4, 7); if (i % 2) { tri(c, '#5e2f66', x - 5, 192 - h, x + w / 2, 160 - h, x + w + 5, 192 - h); } for (let k = 0; k < 2; k++) bar(c, '#ffb45c', x + w / 2 - 1, 208 - h + k * 22, 3, 6); } bar(c, '#432457', 0, 170, W, 80); }],
        [.4, 0, (c, r) => { bar(c, '#2c1a48', 0, 120, W, 130); for (let i = 0; i < 27; i++) bar(c, '#2c1a48', i * 24, 110, 13, 12); for (let y = 0; y < 10; y++) for (let i = 0; i < 22; i++) if (r() > .55) bar(c, '#38225a', i * 30 + (y % 2) * 15, 126 + y * 9, 12 + r() * 12, 1); for (let i = 0; i < 5; i++) { const x = 50 + i * 128; shape(c, '#120d2c', c2 => { c2.moveTo(x, 190); c2.lineTo(x, 156); c2.quadraticCurveTo(x + 11, 142, x + 22, 156); c2.lineTo(x + 22, 190); }, O); bar(c, '#ff9a3a', x + 60, 150, 4, 8); blob(c, '#ffd23f', x + 62, 148, 3, 5); bar(c, '#1b1434', x + 59, 157, 6, 9); } }]] },
  };

  // ---------- the ground, painted one pixel at a time ----------
  const noise = (x, y) => { let n = x * 374761393 + y * 668265263 | 0; n = (n ^ n >>> 13) * 1274126177 | 0; return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const smooth = (x, y, s) => { const a = floor(x / s), b = floor(y / s), u = x / s - a, v = y / s - b; return (noise(a, b) * (1 - u) + noise(a + 1, b) * u) * (1 - v) + (noise(a, b + 1) * (1 - u) + noise(a + 1, b + 1) * u) * v; };
  const PAINT = {   // d: depth under the surface, e: pixels to the nearest edge of a hole
    beach: (x, y, d, e) => d < 1 ? '#fff6d8' : d < 4 ? '#ffe29a' : d + smooth(x, 0, 9) * 9 < 14 ? '#f2c878' : smooth(x, y * 2, 13) > .62 ? '#c98f52' : noise(x >> 1, y >> 1) > .965 ? '#fff0c9' : d > 30 ? '#c98f52' : '#dca763',
    swamp: (x, y, d) => d < 2 ? '#a6d34f' : d < 5 + noise(x >> 1, 3) * 6 ? '#6da33a' : smooth(x, y, 8) > .66 ? '#4a3a2c' : noise(x >> 1, y >> 2) > .95 ? '#8a6a44' : d > 28 ? '#4a3a2c' : '#66503a',
    canyon: (x, y, d) => d < 2 ? '#ffd08a' : d < 5 ? '#ee9a54' : (y + floor(smooth(x, 0, 22) * 8)) % 13 < 3 ? '#a8482a' : smooth(x, y, 9) > .7 ? '#8f3a26' : '#c9653a',
    docks: (x, y, d) => { if (d < 2) return '#e0b27a'; if (d < 7) return x % 26 < 1 ? '#5a3a34' : noise(x >> 3, d) > .8 ? '#94623e' : '#b5794a'; if (d < 9) return '#4a2f34'; const p = x % 52; if (p < 9) return p < 2 ? '#8a5a44' : p > 7 ? '#3a2838' : '#6a4440'; return (d > 24 && (y + floor(x / 6)) % 9 < 1) ? '#4a5fae' : d > 22 ? '#2a3a78' : '#241d44'; },
    fort: (x, y, d) => { if (d < 2) return '#b9a6d8'; if (d < 6) return '#8a78b0'; if (d < 7) return '#2a1c44'; const r = floor(d / 10), u = (x + (r % 2) * 11) % 22; return d % 10 === 0 || u === 0 ? '#2f2250' : u === 1 || d % 10 === 1 ? '#7a68a4' : noise(floor((x + (r % 2) * 11) / 22), r) > .75 ? '#54447e' : '#63528e'; },
    train: (x, y, d, e) => { if (d < 2) return '#f6f8ff'; if (d < 4 + noise(x >> 2, 1) * 4) return '#dfe4f7'; if (d < 9) return '#8a3440'; if (e < 3 && d < 31) return '#5a2434'; if (d < 27) { const u = x % 48; return u > 10 && u < 30 && d > 12 && d < 22 ? (u === 11 || u === 29 || d === 13 || d === 21 ? '#3a1c30' : d < 16 && u < 20 ? '#fff0b0' : '#ffd06a') : u === 40 ? '#8a3440' : '#b8464a'; } if (d < 30) return '#3b3350'; const c = (x + 14) % 58, dx = c - 14, dy = d - 36, q = dx * dx + dy * dy; if (e > 6 && c < 29 && q < 50) return q < 8 ? '#c7d2dd' : q < 34 ? '#5f6a80' : INK; return d < 32 && e > 3 ? INK : null; },
  };
  const chunks = new Map(), CW = 256, TOP = 70, CH = 260; let owner = null;
  function chunk(L, theme, i) {
    if (owner !== L) { chunks.clear(); owner = L; } let c = chunks.get(i); if (c) return c; c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d'), im = g.createImageData(CW, CH), D = im.data, paint = PAINT[theme];
    for (let q = 0; q < CW; q++) { const x = i * CW + q, gy = x < 0 ? L.gy[0] : L.gy[min(x, L.len - 1)]; if (gy === PIT) continue; let e = 40; for (let k = 1; k < 40; k++) if (L.gy[x - k] === PIT || L.gy[x + k] === PIT) { e = k; break; } const step = (L.gy[x - 1] ?? gy) > gy + 5 || (L.gy[x + 1] ?? gy) > gy + 5;
      for (let y = max(0, gy - TOP); y < CH; y++) { const d = y + TOP - gy; let col = paint(x, y + TOP, d, e); if (!col) continue; if (e === 1 || step) col = tint(col, -.45); const v = rgb(col), o = (y * CW + q) * 4; D[o] = v[0]; D[o + 1] = v[1]; D[o + 2] = v[2]; D[o + 3] = 255; } }
    g.putImageData(im, 0, 0); chunks.set(i, c); if (chunks.size > 9) { const far = [...chunks.keys()].sort((a, b) => abs(b - i) - abs(a - i))[0]; chunks.delete(far); } return c;
  }
  function plat(p, theme) { const m = { train: ['#8792a8', '#5f6a80'], fort: ['#8a78b0', '#54447e'], docks: ['#c2482f', '#7a2f34'], canyon: ['#b5794a', '#7a4a34'], beach: ['#d9a45f', '#9a6a3a'], swamp: ['#8a7a4a', '#5a4a34'] }[theme]; return spr('plat' + theme + p.w, p.w + 8, 16, 4, 2, c => { shape(c, m[0], slab(0, 1, p.w, 7)); for (let x = 12; x < p.w - 4; x += 14) line(c, m[1], 1.2, x, 2, x, 8); }); }
  const post = { train: '#4a4f7a', fort: '#3b2d5e', docks: '#5a2a3a', canyon: '#7a3f2c', beach: '#8a6238', swamp: '#4a4230' };

  // ---------- things standing about ----------
  const DECO = {
    palm: c => { limb(c, '#a87a4a', 5, 0, 2, 3, -28, 11, -58); for (const y of [-10, -22, -34, -46]) line(c, INK, 1.1, y / -9 - 1, y, y / -9 + 5, y - 1); for (const [i, k] of [3.3, -.15, -2.3, -.85].entries()) shape(c, i % 2 ? '#5fbf5a' : '#3f9f52', c2 => { const ex = 11 + cos(k) * 34, ey = -58 + sin(k) * 18 + 13; c2.moveTo(11, -60); c2.quadraticCurveTo(11 + cos(k) * 20, -60 + sin(k) * 24 - 8, ex, ey); c2.quadraticCurveTo(11 + cos(k) * 16, -58 + sin(k) * 10 + 5, 11, -56); c2.closePath(); }); shape(c, '#7a4e2e', oval(8, -54, 3.5, 3.5)); shape(c, '#7a4e2e', oval(14, -53, 3.5, 3.5)); },
    tree: c => { shape(c, '#5a4a3a', poly(-15, 2, -7, -20, -6, -66, 7, -66, 8, -20, 17, 2), { d: 3 }); for (const [x, y, r] of [[-20, -68, 17], [18, -70, 18], [0, -82, 21]]) shape(c, '#4f8f3f', oval(x, y, r, r * .72), { d: 4 }); for (const x of [-28, -14, 24]) line(c, '#7fb54a', 1.6, x, -58, x + 1, -34); shape(c, INK, oval(0, -38, 4, 5), { flat: 1 }); },
    reeds: c => { for (const [x, h] of [[-9, 24], [-4, 32], [1, 27], [6, 35], [11, 22]]) { line(c, INK, 3, x, 1, x + 1, -h); line(c, '#8fb54a', 1.4, x, 1, x + 1, -h); if (h > 25) shape(c, '#7a4e2e', slab(x - 1, -h - 6, 4, 9, 2)); } },
    cactus: c => { limb(c, '#5f9f4a', 9, 0, 0, 0, -36); limb(c, '#5f9f4a', 6, -1, -15, -12, -17, -12, -29); limb(c, '#5f9f4a', 6, 1, -21, 12, -22, 12, -35); for (const y of [-8, -16, -24, -32]) line(c, '#3f7a3a', 1.2, -1, y, -1, y - 4); shape(c, '#ff6f9a', oval(0, -42, 3.5, 2.6)); },
    stack: c => { shape(c, '#6b3a48', slab(-7, -30, 15, 31)); shape(c, '#8792a8', slab(-10, -34, 21, 6)); },
    crane: c => { limb(c, '#e0922a', 4, -12, 0, -4, -84); limb(c, '#e0922a', 4, 14, 0, 6, -84); for (let i = 0; i < 4; i++) line(c, INK, 1.6, -11 + i * 2, -8 - i * 20, 12 - i * 2, -24 - i * 20); limb(c, '#e0922a', 4, -28, -86, 50, -96); line(c, INK, 1.4, 44, -94, 44, -64); shape(c, '#c7d2dd', poly(40, -64, 48, -64, 46, -56, 42, -56)); shape(c, '#bfe9f5', slab(-9, -98, 17, 13)); },
    banner: c => { limb(c, '#8792a8', 2, 0, 0, 0, -62); shape(c, '#c2304a', poly(-13, -60, 14, -60, 14, -24, 0, -32, -13, -24), { d: 3 }); shape(c, '#ffd23f', c2 => { c2.moveTo(0, -48); c2.quadraticCurveTo(-8, -50, -10, -42); c2.quadraticCurveTo(-4, -40, 0, -44); c2.quadraticCurveTo(4, -40, 11, -42); c2.quadraticCurveTo(9, -50, 0, -48); }, { d: 1 }); dot(c, '#ffd23f', 0, -64, 3); },
    sign: c => { limb(c, '#8a5a34', 3, 0, 0, 0, -18); shape(c, '#d9a45f', poly(-15, -32, 12, -32, 19, -25, 12, -18, -15, -18)); shape(c, '#e8343f', poly(-9, -26.5, 3, -26.5, 3, -30, 9, -25, 3, -20.5, 3, -23.5, -9, -23.5), { d: .6 }); },
    fishfire: c => { limb(c, '#7a4e2e', 3, -9, 0, 8, -5); limb(c, '#7a4e2e', 3, 9, 0, -8, -5); shape(c, '#ff8c2e', poly(-7, -5, -4, -17, 0, -10, 4, -20, 7, -5), { ink: '#e8343f' }); shape(c, '#ffe45c', poly(-3, -5, 0, -12, 3, -5), O); line(c, INK, 1.4, -14, -23, 14, -23); Art.FISH2(c, 0, -24); },
  };
  const deco = k => spr('deco' + k, 110, 120, 50, 112, DECO[k]);
  const made = {}; function theme(k) { return made[k] ||= { ...THEMES[k], pic: sky(THEMES[k].sky), strips: THEMES[k].layers.map(l => [l[0], l[1], strip(l[2])]) }; }
  function back(g, k, cam, vw, t) {
    const T = theme(k); for (let x = 0; x < vw; x += 64) g.drawImage(T.pic, x, 0);
    T.strips.forEach(([f, rush, c], i) => { const x = -(((cam.x * f + t * rush * (T.speed || 0)) % W + W) % W), y = i ? Math.round(max(-6, -cam.y * f * .8)) : 0; for (let q = round(x); q < vw; q += W) g.drawImage(c, q, y); if (y > 0) { g.drawImage(c, 0, H - 1, W, 1, 0, H - 1, vw, 1); } });
  }
  function land(g, L, k, cam, vw, t) {   // drawn in world space
    const T = theme(k), x0 = floor(cam.x), x1 = x0 + vw;
    for (let x = max(0, x0 - 2); x < min(x1 + 2, L.len); x++) if (L.gy[x] === PIT && (x === max(0, x0 - 2) || L.gy[x - 1] !== PIT)) {
      let e = x; while (e < L.len && L.gy[e] === PIT) e++; let a = x; while (a > 0 && L.gy[a - 1] === PIT) a--; const y = max(L.gy[a - 1] ?? 196, L.gy[e] ?? 196) + 24, low = floor(cam.y) + H + 2;
      if (k === 'train') { g.fillStyle = '#e8ebfa'; g.fillRect(a, 228, e - a, 30); g.fillStyle = '#5a4a5e'; for (let q = -((t * 3.2 | 0) % 12); q < e - a; q += 12) if (q >= 0) g.fillRect(a + q, 232, 6, 3); g.fillStyle = INK; g.fillRect(a, 229, e - a, 2); g.fillRect(a, 212, e - a, 3); continue; }
      g.fillStyle = T.water[0]; g.fillRect(a, y, e - a, low - y); g.fillStyle = T.water[1]; for (let q = a; q < e; q++) { const h = round(sin(q / 7 + t / 16) * 1.5); g.fillRect(q, y + h, 1, 2); if ((q + (t >> 3)) % 17 < 5) g.fillRect(q, y + 8 + (q % 3), 1, 1); }
    }
    if (k === 'train') { g.fillStyle = '#e8ebfa'; g.fillRect(x0, 236, vw + 2, 20); g.fillStyle = INK; g.fillRect(x0, 234, vw + 2, 2); }
    for (let i = floor(x0 / CW); i <= floor(x1 / CW); i++) if (i >= 0 && i * CW < L.len) g.drawImage(chunk(L, k, i), i * CW, TOP);
  }
  function platforms(g, L, k, cam, vw) { for (const p of L.plats) if (p.x < cam.x + vw + 10 && p.x + p.w > cam.x - 10) { g.fillStyle = post[k]; for (const x of [p.x + 5, p.x + p.w - 8]) { const y = L.gy[round(x)] === PIT ? cam.y + H : L.gy[round(x)]; g.fillRect(x, p.y + 6, 3, y - p.y - 6); } Art.put(g, plat(p, k), p.x, p.y); } }
  return { theme, back, land, platforms, deco };
})();
