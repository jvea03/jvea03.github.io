/* All the scenery, drawn by code. build() paints a course once into two pictures: `base` goes under the marbles, `top` over them. */
(function (root) {
  const MP = root.MP = root.MP || {}, TAU = Math.PI * 2, { sin, cos, abs, min, max, round, hypot, atan2 } = Math;
  const rng = s => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const shade = (c, k) => { const v = hex(c).map(n => round(k > 0 ? n + (255 - n) * k : n * (1 + k))); return `rgb(${v})`; };
  const alpha = (c, a) => `rgba(${hex(c)},${a})`;
  const rr = (g, x, y, w, h, r) => { r = min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const oval = (g, x, y, a, b, t) => { g.beginPath(); g.ellipse(x, y, a, b === undefined ? a : b, t || 0, 0, TAU); };
  const paint = (g, f, s, w) => { if (f) { g.fillStyle = f; g.fill(); } g.shadowColor = 'transparent'; if (s) { g.strokeStyle = s; g.lineWidth = w || 2.5; g.stroke(); } };
  const poly = (g, p) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
  const at = (g, x, y, a, f) => { g.save(); g.translate(x, y); g.rotate(a || 0); f(); g.restore(); };
  const line = (g, pts, c, w) => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  function blob(g, x, y, rx, ry, r, wob) {
    const n = 14, p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 + (r() - .5) * 2 * wob; p.push([x + cos(a) * rx * k, y + sin(a) * ry * k]); }
    g.beginPath(); for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (!i) { const z = p[n - 1]; g.moveTo((z[0] + a[0]) / 2, (z[1] + a[1]) / 2); } g.quadraticCurveTo(a[0], a[1], mx, my); } g.closePath();
  }

  // Colours for each place. `ink` is its outline colour.
  const PAL = {
    dirt: { out: '#8f5f3c', floor: '#d3a468', ink: '#4a2c1c', water: '#7f8f86', bg: '#8f5f3c' },
    sand: { out: '#3f9aa8', floor: '#f3d692', ink: '#6b3f22', water: '#3fa9d8', bg: '#3f9aa8' },
    yard: { out: '#2f6b3c', floor: '#86c552', ink: '#23401f', water: '#4aa7c4', bg: '#2f6b3c' },
    toys: { out: '#454a8f', floor: '#e2ad6c', ink: '#2c2550', water: '#4aa7c4', bg: '#454a8f' },
    site: { out: '#b5793a', floor: '#b4bac3', ink: '#2d3038', water: '#8b8f96', bg: '#b5793a' }
  };
  const TOY = ['#e5484d', '#f5b82e', '#3f8ae0', '#46b36b', '#f07fb0', '#8a63d2'];
  const PIPE = { red: '#e5484d', blue: '#3f7fe0', green: '#3aa564', orange: '#f0882e' };

  // Works out where the table goes on a screen (all in canvas pixels). Upright screens turn it on its side.
  function view(w, h, box, size) {
    const { w: W, h: H } = size || MP.WORLD, rot = box.h > box.w * 1.05, s = rot ? min(box.w / (H - 50), box.h / (W - 50)) : min(box.w / (W - 50), box.h / (H - 50));
    const ox = box.x + (box.w - (rot ? H : W) * s) / 2, oy = box.y + (box.h - (rot ? W : H) * s) / 2;
    return { w, h, s, ox, oy, rot, m: rot ? [0, -s, s, 0, ox, oy + W * s] : [s, 0, 0, s, ox, oy], light: rot ? [-.83, .55] : [.55, .83],
      to: rot ? (x, y) => [ox + y * s, oy + (W - x) * s] : (x, y) => [ox + x * s, oy + y * s], from: rot ? (X, Y) => [W - (Y - oy) / s, (X - ox) / s] : (X, Y) => [(X - ox) / s, (Y - oy) / s],
      dir: rot ? (x, y) => [y, -x] : (x, y) => [x, y], undir: rot ? (X, Y) => [-Y, X] : (X, Y) => [X, Y] };
  }
  const lift = (g, v, h, a) => { g.shadowColor = `rgba(20,10,30,${a || .42})`; g.shadowBlur = h * .7 * v.s; g.shadowOffsetX = h * .5 * v.s; g.shadowOffsetY = h * .8 * v.s; };
  const flat = g => { g.shadowColor = 'transparent'; };

  function specks(g, r, b, n, cols, lo, hi, a) { for (let i = 0; i < n; i++) { g.fillStyle = alpha(cols[r() * cols.length | 0], a * (.4 + r() * .6)); const s = lo + r() * (hi - lo); oval(g, b.x + r() * b.w, b.y + r() * b.h, s, s * (.6 + r() * .4), r() * 3); g.fill(); } }
  function blades(g, r, x, y, n, len, cols) { for (let i = 0; i < n; i++) { const a = r() * TAU, l = len * (.6 + r() * .6), d = (r() - .5) * .8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cos(a) * l * .5, y + sin(a) * l * .5, x + cos(a + d) * l, y + sin(a + d) * l); g.strokeStyle = cols[i % cols.length]; g.lineWidth = len * .16; g.lineCap = 'round'; g.stroke(); } }

  // ---------- Ground outside the course, and what is lying about on it ----------
  function outside(g, v, env, r, b) {
    const p = PAL[env]; g.fillStyle = p.out; g.fillRect(b.x, b.y, b.w, b.h); const area = b.w * b.h / 921600;
    if (env === 'dirt') { for (let i = 0; i < 40 * area; i++) { blob(g, b.x + r() * b.w, b.y + r() * b.h, 40 + r() * 90, 26 + r() * 60, r, .2); paint(g, r() > .5 ? 'rgba(122,78,46,.35)' : 'rgba(176,122,76,.25)'); } specks(g, r, b, 700 * area, ['#5e3b22', '#c08a56', '#e0b482'], 1, 4, .7); }
    if (env === 'sand') { specks(g, r, b, 2600 * area, ['#2b7686', '#6fc3cc', '#fff3cf', '#ff9b6b'], 1.2, 3.4, .6); }
    if (env === 'yard') { for (let i = 0; i < 700 * area; i++) blades(g, r, b.x + r() * b.w, b.y + r() * b.h, 4, 16, ['#24572f', '#3f8446', '#2a6236']); }
    if (env === 'toys') { for (let y = b.y - b.y % 90 - 90, k = 0; y < b.y + b.h; y += 90, k++) for (let x = b.x - b.x % 90 - 90; x < b.x + b.w; x += 90) { star(g, x + (k % 2 ? 45 : 0), y + 45, 13, 5.5, .2); g.fillStyle = 'rgba(255,220,130,.35)'; g.fill(); } specks(g, r, b, 1800 * area, ['#32366f', '#6a70bd'], 1, 2.6, .55); }
    if (env === 'site') { for (let i = 0; i < 5; i++) at(g, b.x + r() * b.w, b.y + r() * b.h, r() * 3, () => { for (let k = -14; k < 14; k++) for (const o of [-26, 26]) { g.fillStyle = 'rgba(90,54,22,.28)'; rr(g, k * 24, o - 13, 13, 26, 4); g.fill(); } }); specks(g, r, b, 1500 * area, ['#7d4f22', '#dba766', '#e9c795', '#8c8c90'], 1.5, 6, .6); }
  }
  const star = (g, x, y, R, q, a) => { g.beginPath(); for (let i = 0; i < 10; i++) { const k = i % 2 ? q : R, t = a + i * Math.PI / 5; g.lineTo(x + cos(t) * k, y + sin(t) * k); } g.closePath(); };

  const LITTER = {
    dirt: [(g, r) => blades(g, r, 0, 0, 26, 25, ['#6f8f3a', '#8fb04a', '#55752c']), (g, r) => blades(g, r, 0, 0, 20, 19, ['#a3a84a', '#7e8c38']),
      (g) => { oval(g, 0, 0, 17); paint(g, '#d9443c', '#5c1a1a', 2.5); for (let i = 0; i < 14; i++) { oval(g, cos(i / 14 * TAU) * 16.5, sin(i / 14 * TAU) * 16.5, 2.6); g.fillStyle = '#ef7a6b'; g.fill(); } star(g, 0, 0, 9, 4, .3); g.fillStyle = '#ffe9b5'; g.fill(); },
      (g) => { rr(g, -46, -8, 92, 16, 8); paint(g, '#edcf9c', '#7a5530', 2.5); rr(g, 14, -8, 32, 16, 8); g.fillStyle = 'rgba(226,80,110,.55)'; g.fill(); }, (g, r) => leaf(g, '#c9752e', '#7a3f16')],
    sand: [(g) => { star(g, 0, 0, 30, 14, .3); g.lineJoin = 'round'; paint(g, '#ff8a5c', '#8c3a22', 5); for (let i = 0; i < 5; i++) for (let k = 1; k < 4; k++) { oval(g, cos(.3 + i * TAU / 5) * k * 6.5, sin(.3 + i * TAU / 5) * k * 6.5, 1.7); g.fillStyle = '#ffd0b0'; g.fill(); } },
      (g) => { g.beginPath(); g.moveTo(0, 20); for (let i = 0; i <= 8; i++) { const a = Math.PI * 1.08 + i / 8 * Math.PI * .84; g.lineTo(cos(a) * 25, sin(a) * 25 + 8); } g.closePath(); paint(g, '#ffe3e0', '#a2605a', 2.5); for (let i = 1; i < 8; i++) { const a = Math.PI * 1.08 + i / 8 * Math.PI * .84; line(g, [[0, 18], [cos(a) * 23, sin(a) * 23 + 8]], '#e8a9a2', 1.8); } },
      (g) => { rr(g, -58, -6, 60, 12, 6); paint(g, '#ffd23f', '#8a5a10', 2.5); rr(g, -66, -13, 14, 26, 6); paint(g, '#ffd23f', '#8a5a10', 2.5); g.beginPath(); g.moveTo(0, -18); g.lineTo(34, -16); g.quadraticCurveTo(58, 0, 34, 16); g.lineTo(0, 18); g.closePath(); paint(g, '#ef5a5a', '#7e2020', 2.5); line(g, [[6, 0], [38, 0]], '#ffb0a5', 4); }],
    yard: [(g) => flower(g, '#fff', '#ffc93c', 9, 17), (g) => flower(g, '#ff8fb8', '#ffe27a', 6, 18), (g) => flower(g, '#b48cff', '#fff3a8', 5, 16), (g) => leaf(g, '#a8c83c', '#4c6a1c'),
      (g) => { for (let i = 0; i < 3; i++) { oval(g, cos(i * 2.09) * 9, sin(i * 2.09) * 9, 9); paint(g, '#5fae4c', '#2b5c28', 2); } },
      (g) => { oval(g, 0, 0, 12, 14); paint(g, '#e23c34', '#3a1212', 2); line(g, [[0, -14], [0, 14]], '#3a1212', 2); oval(g, 0, -13, 7, 5); paint(g, '#2a1a1a'); for (const [x, y] of [[-6, -3], [6, -3], [-5, 6], [5, 6]]) { oval(g, x, y, 2.5); g.fillStyle = '#3a1212'; g.fill(); } }],
    toys: [(g) => { rr(g, -48, -9, 80, 18, 4); paint(g, '#46b36b', '#1c5a33', 2.5); poly(g, [[32, -9], [52, -2], [52, 2], [32, 9]]); paint(g, '#7fd69b', '#1c5a33', 2.5); rr(g, -34, -9, 48, 18, 1); g.fillStyle = '#2c8a4e'; g.fill(); }, (g) => { rr(g, -19, -19, 38, 38, 8); paint(g, '#fff8ea', '#4a3b60', 2.5); for (const [x, y] of [[-9, -9], [9, -9], [0, 0], [-9, 9], [9, 9]]) { oval(g, x, y, 3.8); g.fillStyle = '#e5484d'; g.fill(); } },
      (g) => { oval(g, 0, 0, 20); paint(g, '#f5b82e', '#7c5408', 2.5); oval(g, 0, 0, 13); paint(g, null, '#c98d14', 2); for (const [x, y] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { oval(g, x, y, 2.6); g.fillStyle = '#454a8f'; g.fill(); } },
      (g) => { g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const a = i * 1.047; line(g, [[-cos(a) * 20, -sin(a) * 20], [cos(a) * 20, sin(a) * 20]], '#6b7690', 7); line(g, [[-cos(a) * 20, -sin(a) * 20], [cos(a) * 20, sin(a) * 20]], '#cdd6e6', 3.5); for (const k of [-20, 20]) { oval(g, cos(a) * k, sin(a) * k, 4.5); paint(g, '#cdd6e6', '#6b7690', 1.8); } } }],
    site: [(g) => cone(g, 26), (g) => { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(cos(i * 1.047) * 15, sin(i * 1.047) * 15); g.closePath(); paint(g, '#c9ced6', '#4a4f5a', 2.5); oval(g, 0, 0, 7); paint(g, '#8a5a2a', '#4a4f5a', 2.5); },
      (g) => { rr(g, -62, -13, 124, 26, 3); paint(g, '#d9a45e', '#6b431c', 2.5); for (const y of [-5, 3]) line(g, [[-56, y], [54, y + 2]], '#b98242', 2); for (const x of [-52, 52]) { oval(g, x, 0, 2.5); g.fillStyle = '#6b431c'; g.fill(); } },
      (g) => { g.lineCap = 'round'; line(g, [[-30, 0], [24, 0]], '#4a4f5a', 15); line(g, [[-30, 0], [24, 0]], '#d8dde4', 10); oval(g, 32, 0, 15); paint(g, '#d8dde4', '#4a4f5a', 2.5); poly(g, [[30, -6], [52, -8], [52, 8], [30, 6]]); g.fillStyle = PAL.site.out; g.fill(); }]
  };
  const flower = (g, c, mid, n, R) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; oval(g, cos(a) * R * .62, sin(a) * R * .62, R * .48, R * (n > 7 ? .2 : .36), a); paint(g, c, 'rgba(60,30,60,.45)', 1.4); } oval(g, 0, 0, R * .32); paint(g, mid, 'rgba(120,70,0,.6)', 1.4); };
  const leaf = (g, c, ink) => { g.beginPath(); g.moveTo(-24, 0); g.quadraticCurveTo(0, -20, 26, 0); g.quadraticCurveTo(0, 20, -24, 0); paint(g, c, ink, 2.2); line(g, [[-34, 0], [20, 0]], ink, 2); for (const x of [-10, 0, 10]) { line(g, [[x, 0], [x + 7, -7]], ink, 1.3); line(g, [[x, 0], [x + 7, 7]], ink, 1.3); } };
  const cone = (g, R) => { rr(g, -R, -R, R * 2, R * 2, 7); paint(g, '#e8641c', '#5e2508', 2.5); oval(g, 0, 0, R * .74); paint(g, '#ff8534', '#5e2508', 2); oval(g, 0, 0, R * .54); paint(g, '#fff4e6'); oval(g, 0, 0, R * .36); paint(g, '#ff8534'); oval(g, 0, 0, R * .15); paint(g, '#5e2508'); };

  // ---------- The playing surface ----------
  function floor(g, v, c, r) {
    const env = c.env, p = PAL[env], xs = c.outline.map(q => q[0]), ys = c.outline.map(q => q[1]), b = { x: min(...xs), y: min(...ys) }; b.w = max(...xs) - b.x; b.h = max(...ys) - b.y;
    poly(g, c.outline); g.fillStyle = p.floor; g.fill(); g.save(); g.clip();
    if (env === 'dirt') { for (let i = 0; i < 26; i++) { blob(g, b.x + r() * b.w, b.y + r() * b.h, 50 + r() * 110, 20 + r() * 50, r, .25); g.fillStyle = r() > .5 ? 'rgba(232,192,134,.4)' : 'rgba(178,128,76,.22)'; g.fill(); } specks(g, r, b, 900, ['#a87444', '#8f5f38', '#f0cf9c'], .8, 3, .6);
      g.lineCap = 'round'; for (let i = 0; i < 9; i++) { let x = b.x + r() * b.w, y = b.y + r() * b.h, a = r() * TAU; const q = [[x, y]]; for (let k = 0; k < 5; k++) { a += (r() - .5) * 1.5; x += cos(a) * 17; y += sin(a) * 17; q.push([x, y]); } line(g, q, 'rgba(110,68,36,.35)', 2.2); }
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 5; g.setLineDash([26, 5, 14, 4]); oval(g, c.target[0], c.target[1], 78, 74); g.stroke(); g.setLineDash([]); }   // chalk ring
    if (env === 'sand') { for (let y = b.y + 12; y < b.y + b.h; y += 17) { g.beginPath(); for (let x = b.x; x <= b.x + b.w; x += 26) g.lineTo(x, y + sin(x / 74 + y / 60) * 6); g.strokeStyle = 'rgba(206,158,88,.3)'; g.lineWidth = 3; g.stroke(); g.save(); g.translate(0, 3.4); g.strokeStyle = 'rgba(255,246,214,.55)'; g.lineWidth = 2; g.stroke(); g.restore(); } specks(g, r, b, 900, ['#d5a866', '#fff5d8', '#c28d4e'], .7, 2.2, .7); }
    if (env === 'yard') { for (let x = b.x - 700, i = 0; x < b.x + b.w; x += 92, i++) if (i % 2) { poly(g, [[x, b.y], [x + 92, b.y], [x + 92 + 240, b.y + b.h], [x + 240, b.y + b.h]]); g.fillStyle = 'rgba(160,220,96,.38)'; g.fill(); } g.lineCap = 'round'; for (let i = 0; i < 1500; i++) { const x = b.x + r() * b.w, y = b.y + r() * b.h, a = -1.57 + (r() - .5); line(g, [[x, y], [x + cos(a) * 8, y + sin(a) * 8]], r() > .5 ? 'rgba(70,132,48,.42)' : 'rgba(196,240,130,.4)', 1.8); } for (let i = 0; i < 12; i++) { const x = b.x + r() * b.w, y = b.y + r() * b.h; at(g, x, y, r() * 6, () => { g.scale(.42, .42); flower(g, '#fff', '#ffc93c', 9, 17); }); } }
    if (env === 'toys') { for (let y = b.y, k = 0; y < b.y + b.h; y += 50, k++) { let x = b.x - r() * 200; while (x < b.x + b.w) { const w = 190 + r() * 150, t = r(); g.fillStyle = t > .66 ? '#e8b878' : t > .33 ? '#dca562' : '#e4b06f'; g.fillRect(x, y, w, 50); for (let i = 0; i < 4; i++) { const yy = y + 6 + r() * 38; g.beginPath(); g.moveTo(x + 6, yy); g.bezierCurveTo(x + w * .3, yy + (r() - .5) * 9, x + w * .6, yy + (r() - .5) * 9, x + w - 6, yy); g.strokeStyle = 'rgba(160,100,44,.22)'; g.lineWidth = 1.8; g.stroke(); } line(g, [[x, y], [x, y + 50]], 'rgba(120,68,28,.5)', 2); x += w; } line(g, [[b.x, y], [b.x + b.w, y]], 'rgba(120,68,28,.5)', 2); } }
    if (env === 'site') { for (let i = 0; i < 24; i++) { blob(g, b.x + r() * b.w, b.y + r() * b.h, 60 + r() * 90, 30 + r() * 60, r, .25); g.fillStyle = r() > .5 ? 'rgba(210,216,224,.35)' : 'rgba(140,146,158,.22)'; g.fill(); } specks(g, r, b, 1100, ['#8f959f', '#dfe3e8', '#7a7f8a'], .7, 2.4, .65); for (let x = b.x + 290; x < b.x + b.w - 60; x += 290) { line(g, [[x, b.y], [x, b.y + b.h]], 'rgba(92,98,110,.5)', 4); line(g, [[x + 3, b.y], [x + 3, b.y + b.h]], 'rgba(232,236,240,.6)', 2); }
      for (let i = 0; i < 5; i++) { let x = b.x + r() * b.w, y = b.y + r() * b.h, a = r() * TAU; const q = [[x, y]]; for (let k = 0; k < 6; k++) { a += (r() - .5) * 1.6; x += cos(a) * 15; y += sin(a) * 15; q.push([x, y]); } line(g, q, 'rgba(84,90,102,.45)', 2); } }
    if (c.starts) pitch(g, c, b);
    g.restore();
  }

  // Battle arenas are marked out like a sports pitch: a line between the two halves, a big ring round the hole, a circle for each side
  function pitch(g, c, b) {
    const [p, q] = c.starts, h = c.hole, up = p[0] !== q[0], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, W = 'rgba(255,255,255,.5)'; g.setLineDash([]);
    line(g, up ? [[mx, b.y], [mx, b.y + b.h]] : [[b.x, my], [b.x + b.w, my]], W, 8); oval(g, h.x, h.y, 175); g.fillStyle = 'rgba(255,255,255,.13)'; g.fill(); g.strokeStyle = W; g.lineWidth = 8; g.stroke();
    c.starts.forEach(([x, y], i) => { const k = ['47,120,216', '224,54,60'][i]; oval(g, x, y, 84); g.fillStyle = `rgba(${k},.24)`; g.fill(); g.strokeStyle = `rgba(${k},.75)`; g.lineWidth = 8; g.stroke(); });
  }

  function zone(g, v, c, z, r) {
    const env = c.env, p = PAL[env];
    if (z.k === 'sand') {
      blob(g, z.x, z.y, z.rx, z.ry, r, .035); paint(g, '#d9a55c'); g.save(); g.clip(); blob(g, z.x + v.light[0] * 14, z.y + v.light[1] * 14, z.rx * .97, z.ry * .96, r, .03); g.fillStyle = '#e8bb74'; g.fill();
      for (let i = 0; i < z.rx * z.ry / 26; i++) { const x = z.x + (r() - .5) * z.rx * 2, y = z.y + (r() - .5) * z.ry * 2, s = 1.5 + r() * 4; oval(g, x, y, s, s * .7); g.fillStyle = r() > .5 ? 'rgba(178,122,58,.5)' : 'rgba(255,236,190,.65)'; g.fill(); } g.restore();
      for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; oval(g, z.x + cos(a) * z.rx * 1.01, z.y + sin(a) * z.ry * 1.01, 3 + r() * 6); g.fillStyle = '#e8bb74'; g.fill(); }
    }
    if (z.k === 'weeds') { blob(g, z.x, z.y, z.rx, z.ry, r, .05); g.fillStyle = 'rgba(52,112,44,.75)'; g.fill(); for (let i = 0; i < z.rx * z.ry / 42; i++) { const a = r() * TAU, d = Math.sqrt(r()) * .97; blades(g, r, z.x + cos(a) * z.rx * d, z.y + sin(a) * z.ry * d, 4, 19, ['#2f7a34', '#5aa83f', '#3d8f3a', '#8fd05a']); } }
    if (z.k === 'water') {
      const cem = env === 'site', deep = cem ? '#7d828b' : env === 'dirt' ? '#6f8f98' : '#2f92c4', lite = cem ? '#a4a9b1' : env === 'dirt' ? '#9fbcc0' : '#62c3e8';
      blob(g, z.x, z.y, z.rx + 9, z.ry + 9, rng(z.x + 5), .025); g.fillStyle = cem ? '#d8a05c' : env === 'dirt' ? '#8d6238' : env === 'sand' ? '#cf9c56' : '#5b7a3a'; g.fill();
      blob(g, z.x, z.y, z.rx, z.ry, rng(z.x + 5), .025); g.save(); g.fillStyle = lite; g.fill(); g.clip(); blob(g, z.x + v.light[0] * 11, z.y + v.light[1] * 11, z.rx - 3, z.ry - 3, rng(z.x + 5), .025); g.fillStyle = deep; g.fill();
      g.lineCap = 'round'; for (let i = 0; i < 7 + z.rx / 22; i++) { const a = r() * TAU, d = .2 + r() * .6, x = z.x + cos(a) * z.rx * d, y = z.y + sin(a) * z.ry * d, w = 9 + r() * 17; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w / 2, y - 6, x, y); g.quadraticCurveTo(x + w / 2, y + 6, x + w, y); g.strokeStyle = cem ? 'rgba(190,195,203,.7)' : 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.stroke(); } g.restore();
      if (env === 'yard') for (const [dx, dy, a] of [[-.45, -.1, .4], [.3, .1, 2], [.55, -.35, 4]]) at(g, z.x + z.rx * dx, z.y + z.ry * dy, a, () => { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 17, .35, TAU - .35); g.closePath(); paint(g, '#5fb04a', '#2b5c28', 2.2); if (dx > 0 && dy > 0) { g.scale(.7, .7); flower(g, '#ffd3e6', '#ffe27a', 8, 17); } });
      if (cem) at(g, z.x + z.rx * .35, z.y, .3, () => { for (const [x, y] of [[0, 0], [22, 10], [42, -2]]) { oval(g, x, y, 5, 3.6); g.fillStyle = 'rgba(80,84,92,.7)'; g.fill(); for (const k of [-3, 0, 3]) { oval(g, x + 6, y + k, 1.5); g.fill(); } } });
    }
    if (z.k === 'mound') { const L = v.light, q = g.createRadialGradient(z.x - L[0] * z.r * .35, z.y - L[1] * z.r * .35, 4, z.x, z.y, z.r); q.addColorStop(0, 'rgba(255,232,186,.95)'); q.addColorStop(.5, 'rgba(222,176,116,.65)'); q.addColorStop(.85, 'rgba(140,92,50,.45)'); q.addColorStop(1, 'rgba(140,92,50,0)'); oval(g, z.x, z.y, z.r); g.fillStyle = q; g.fill(); g.lineCap = 'round'; for (const [k, a] of [[.45, .5], [.72, .35]]) for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(z.x, z.y, z.r * k, i * TAU / 4 + .2, i * TAU / 4 + 1.1); g.strokeStyle = `rgba(122,76,38,${a})`; g.lineWidth = 2.6; g.stroke(); } }
    if (z.k === 'slope') slope(g, v, env, z);
  }
  // Arrows on a slope point the way it pushes
  function slope(g, v, env, z) {
    const a = atan2(z.ay, z.ax), toy = env === 'toys', hx = z.w / 2, hy = z.h / 2, along = abs(z.ax) > abs(z.ay) ? hx : hy, wide = abs(z.ax) > abs(z.ay) ? hy : hx;
    g.save(); g.beginPath(); g.rect(z.x, z.y, z.w, z.h); g.clip(); g.translate(z.x + hx, z.y + hy); g.rotate(a);
    const q = g.createLinearGradient(-along, 0, along, 0);
    if (toy) { q.addColorStop(0, '#ffd766'); q.addColorStop(1, '#e0862c'); } else if (env === 'site') { q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(.45, 'rgba(190,196,210,.1)'); q.addColorStop(1, 'rgba(40,44,62,.5)'); } else { q.addColorStop(0, 'rgba(236,255,170,.6)'); q.addColorStop(.45, 'rgba(160,210,90,.1)'); q.addColorStop(1, 'rgba(24,74,34,.5)'); }
    g.fillStyle = q; g.fillRect(-along, -wide, along * 2, wide * 2); g.lineCap = g.lineJoin = 'round';
    for (let y = -wide + (toy ? 33 : 50); y < wide; y += toy ? 66 : 100) for (let x = -along + 30; x < along - 6; x += toy ? 34 : 88) line(g, [[x - 8, y - 14], [x + 6, y], [x - 8, y + 14]], toy ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.4)', toy ? 6 : 5);
    if (toy) { line(g, [[-along, -wide], [-along, wide]], 'rgba(255,250,220,.95)', 7); line(g, [[along, -wide], [along, wide]], 'rgba(96,44,10,.7)', 5); }
    g.restore();
  }

  // ---------- Things to bounce off ----------
  function wood(g, w, h, col, ink, r) { rr(g, -w / 2, -h / 2, w, h, min(7, h / 3)); g.fillStyle = col; g.fill(); flat(g); g.save(); g.clip(); for (let i = 0; i < h / 7; i++) { const y = -h / 2 + 3 + i * 7 + r() * 3; g.beginPath(); g.moveTo(-w / 2, y); g.bezierCurveTo(-w / 6, y + (r() - .5) * 8, w / 6, y + (r() - .5) * 8, w / 2, y); g.strokeStyle = 'rgba(80,40,14,.24)'; g.lineWidth = 1.7; g.stroke(); } g.restore(); rr(g, -w / 2, -h / 2, w, h, min(7, h / 3)); paint(g, null, ink, 2.8); }
  function block(g, v, w, h, col, ink, a, mark) {   // a painted toy block, lit from the top left
    const L = v.light, lx = -(L[0] * cos(a) + L[1] * sin(a)), ly = -(L[1] * cos(a) - L[0] * sin(a));
    rr(g, -w / 2, -h / 2, w, h, 9); g.fillStyle = shade(col, -.22); g.fill(); flat(g); g.save(); g.clip(); rr(g, -w / 2 + lx * 6, -h / 2 + ly * 6, w, h, 9); g.fillStyle = shade(col, .32); g.fill(); g.restore();
    rr(g, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 6); g.fillStyle = col; g.fill();
    if (mark !== undefined && min(w, h) > 26) { const R = min(w, h) * .27; g.fillStyle = shade(col, .62); if (mark % 4 === 0) star(g, 0, 0, R, R * .46, -1.57); else if (mark % 4 === 1) oval(g, 0, 0, R * .8); else if (mark % 4 === 2) { g.beginPath(); for (let i = 0; i < 3; i++) g.lineTo(cos(i * 2.094 - 1.57) * R, sin(i * 2.094 - 1.57) * R); g.closePath(); } else rr(g, -R * .7, -R * .7, R * 1.4, R * 1.4, 4); g.fill(); }
    rr(g, -w / 2, -h / 2, w, h, 9); paint(g, null, ink, 2.8);
  }
  function hazard(g, w, h, ink) { rr(g, -w / 2, -h / 2, w, h, 6); g.fillStyle = '#ffc62e'; g.fill(); flat(g); g.save(); g.clip(); g.fillStyle = '#33343d'; for (let y = -h / 2 - w; y < h / 2 + w; y += 36) { poly(g, [[-w / 2, y], [w / 2, y - w * .8], [w / 2, y - w * .8 + 18], [-w / 2, y + 18]]); g.fill(); } g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-w / 2, -h / 2, w * .28, h); g.restore(); rr(g, -w / 2, -h / 2, w, h, 6); paint(g, null, ink, 3); }
  function beam(g, w, h, ink) { rr(g, -w / 2, -h / 2, w, h, 4); g.fillStyle = '#d8622a'; g.fill(); flat(g); g.fillStyle = '#f08a4c'; const v = h > w; if (v) g.fillRect(-w / 2 + 3, -h / 2 + 3, w * .22, h - 6); else g.fillRect(-w / 2 + 3, -h / 2 + 3, w - 6, h * .22); g.fillStyle = '#a8431a'; if (v) g.fillRect(w * .22, -h / 2 + 3, w * .2, h - 6); else g.fillRect(-w / 2 + 3, h * .22, w - 6, h * .2); for (let k = -max(w, h) / 2 + 18; k < max(w, h) / 2 - 8; k += 44) { oval(g, v ? 0 : k, v ? k : 0, 3.6); paint(g, '#ffd0ae', '#6b260c', 1.6); } rr(g, -w / 2, -h / 2, w, h, 4); paint(g, null, ink, 3); }

  function solid(g, v, c, s, i) {
    const env = c.env, ink = PAL[env].ink, r = rng(97 + i * 31), L = v.light; g.save(); lift(g, v, s.mat === 'mushroom' ? 22 : 16);
    if (s.mat === 'rock') { blob(g, s.x, s.y, s.r * 1.03, s.r * 1.03, r, .05); g.fillStyle = '#9b9088'; g.fill(); flat(g); g.save(); g.clip(); blob(g, s.x - L[0] * s.r * .32, s.y - L[1] * s.r * .32, s.r * .8, s.r * .74, r, .12); g.fillStyle = '#beb3a7'; g.fill(); blob(g, s.x - L[0] * s.r * .5, s.y - L[1] * s.r * .5, s.r * .4, s.r * .34, r, .15); g.fillStyle = '#ddd4c6'; g.fill(); for (let k = 0; k < 9; k++) { oval(g, s.x + (r() - .5) * s.r * 1.6, s.y + (r() - .5) * s.r * 1.6, 1.5 + r() * 2); g.fillStyle = 'rgba(80,66,60,.45)'; g.fill(); } g.restore(); blob(g, s.x, s.y, s.r * 1.03, s.r * 1.03, rng(97 + i * 31), .05); paint(g, null, ink, 3.2); }
    else if (s.mat === 'mushroom') { oval(g, s.x, s.y, s.r); g.fillStyle = '#e8413c'; g.fill(); flat(g); const q = g.createRadialGradient(s.x - L[0] * s.r * .5, s.y - L[1] * s.r * .5, 2, s.x, s.y, s.r); q.addColorStop(0, 'rgba(255,190,160,.85)'); q.addColorStop(.5, 'rgba(255,90,70,.1)'); q.addColorStop(1, 'rgba(120,10,30,.45)'); g.fillStyle = q; g.fill(); for (let k = 0; k < 6; k++) { const a = k * 1.047 + .3, d = s.r * .62; oval(g, s.x + cos(a) * d, s.y + sin(a) * d, s.r * .17, s.r * .13, a + 1.57); g.fillStyle = '#fff6e6'; g.fill(); } oval(g, s.x, s.y, s.r * .23); g.fill(); oval(g, s.x, s.y, s.r); paint(g, null, '#5c1220', 3); }
    else if (s.mat === 'tire') { oval(g, s.x, s.y, s.r); g.fillStyle = '#3a3c46'; g.fill(); flat(g); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; line(g, [[s.x + cos(a) * s.r * .82, s.y + sin(a) * s.r * .82], [s.x + cos(a) * s.r * .98, s.y + sin(a) * s.r * .98]], '#6b6e7c', 4); } oval(g, s.x, s.y, s.r); paint(g, null, '#1b1c22', 3); oval(g, s.x, s.y, s.r * .72); paint(g, null, '#575a68', 3); oval(g, s.x, s.y, s.r * .46); paint(g, '#ffc62e', '#1b1c22', 3); star(g, s.x, s.y, s.r * .3, s.r * .14, .3); g.fillStyle = '#fff3c4'; g.fill(); }
    else if (s.mat === 'sandcastle' && s.r) castle(g, v, s.x, s.y, s.r, ink);
    else if (s.mat === 'sandcastle') { rr(g, s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 14); g.fillStyle = '#e3b066'; g.fill(); flat(g); paint(g, null, ink, 3); for (let x = -s.w / 2 + 26; x < s.w / 2 - 10; x += 32) for (const y of [-s.h / 2 + 11, s.h / 2 - 11]) { rr(g, s.x + x - 9, s.y + y - 7, 18, 14, 3); paint(g, '#f6d08c', '#b0793a', 2); } for (const k of [-1, 0, 1]) { lift(g, v, 12); castle(g, v, s.x + k * s.w * .32, s.y, k ? 32 : 40, ink); } }
    else if (s.x2 !== undefined) { const a = atan2(s.y2 - s.y, s.x2 - s.x), l = hypot(s.x2 - s.x, s.y2 - s.y); at(g, (s.x + s.x2) / 2, (s.y + s.y2) / 2, a, () => { rr(g, -l / 2 - s.r, -s.r, l + s.r * 2, s.r * 2, s.r); g.fillStyle = '#9a6536'; g.fill(); flat(g); g.save(); g.clip(); const n = -(L[1] * cos(a) - L[0] * sin(a)); g.fillStyle = '#bd8650'; g.fillRect(-l / 2 - s.r, n > 0 ? s.r * .1 : -s.r, l + s.r * 2, s.r * .9); for (let k = 0; k < l / 11; k++) { const x = -l / 2 + r() * l, y = (r() - .5) * s.r * 1.6; line(g, [[x, y], [x + 14 + r() * 16, y + (r() - .5) * 3]], 'rgba(74,40,16,.5)', 2); } g.restore(); rr(g, -l / 2 - s.r, -s.r, l + s.r * 2, s.r * 2, s.r); paint(g, null, ink, 3); oval(g, l / 2 + s.r * .25, 0, s.r * .5, s.r * .72); paint(g, '#eccb95', ink, 2.2); oval(g, l / 2 + s.r * .25, 0, s.r * .2, s.r * .34); paint(g, null, '#a4713c', 1.6); }); }
    else if (s.r) { oval(g, s.x, s.y, s.r); g.fillStyle = '#d9a767'; g.fill(); flat(g); for (const k of [.78, .56, .34, .14]) { oval(g, s.x + 1.5, s.y, s.r * k, s.r * k * .95, .4); paint(g, null, '#a8743a', 2); } line(g, [[s.x, s.y], [s.x + s.r * .7, s.y - s.r * .4]], '#8a5a2a', 2.4); oval(g, s.x, s.y, s.r); paint(g, null, '#5e3a1a', 6); }
    else at(g, s.x, s.y, s.a, () => { if (s.mat === 'block') blockWall(g, v, s, i); else if (s.mat === 'steel') beam(g, s.w, s.h, ink); else wood(g, s.w, s.h, env === 'sand' ? '#e8923e' : '#c08a4e', ink, r); });
    g.restore();
  }
  // Big walls are built from several blocks
  function blockWall(g, v, s, i) { const nx = max(1, round(s.w / 72)), ny = max(1, round(s.h / 72)), w = s.w / nx, h = s.h / ny, ink = PAL.toys.ink; if (nx * ny > 1) { rr(g, -s.w / 2, -s.h / 2, s.w, s.h, 9); g.fillStyle = ink; g.fill(); flat(g); } for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { g.save(); g.translate(-s.w / 2 + w * (x + .5), -s.h / 2 + h * (y + .5)); block(g, v, w, h, TOY[(i + x * 2 + y * 5) % 6], ink, s.a || 0, i + x + y * 3); g.restore(); } }
  function castle(g, v, x, y, R, ink) { oval(g, x, y, R); g.fillStyle = '#d99f52'; g.fill(); flat(g); paint(g, null, ink, 3); for (let i = 0; i < 9; i++) at(g, x, y, i / 9 * TAU, () => { rr(g, R * .62, -R * .17, R * .3, R * .34, 3); paint(g, '#f6d08c', '#b0793a', 2); }); oval(g, x, y, R * .52); paint(g, '#f0c67e', '#b0793a', 2.4); const d = v.undir(0, -1), e = v.undir(1, 0); g.lineCap = 'round'; line(g, [[x, y], [x + d[0] * R * .8, y + d[1] * R * .8]], '#6b3f22', 3.4); poly(g, [[x + d[0] * R * .8, y + d[1] * R * .8], [x + d[0] * R * .58 + e[0] * R * .5, y + d[1] * R * .58 + e[1] * R * .5], [x + d[0] * R * .36, y + d[1] * R * .36]]); paint(g, '#ef5a5a', '#7e2020', 2); }

  // The rim of the course: stones, planks, logs, blocks or hazard rails
  function rim(g, v, c, shadow) {
    const env = c.env, p = c.outline, ink = PAL[env].ink, T = 32; let area = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; area += a[0] * b[1] - b[0] * a[1]; }); const out = area > 0 ? -1 : 1, U = { dirt: 46, sand: 150, yard: 120, toys: 70, site: 130 }[env];
    p.forEach((a, i) => {
      if ((c.open || []).includes(i)) return;
      const b = p[(i + 1) % p.length], l = hypot(b[0] - a[0], b[1] - a[1]), t = atan2(b[1] - a[1], b[0] - a[0]), n = max(1, round(l / U)), w = l / n;
      for (let k = 0; k < n; k++) { const r = rng(i * 71 + k * 13 + 3), m = (k + .5) / n; g.save(); g.translate(a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m); g.rotate(t); g.translate(0, out * T / 2); if (shadow) lift(g, v, 15);
        if (env === 'dirt') { blob(g, 0, 0, w * .56, T * .56, r, .08); const col = ['#a89c92', '#94887f', '#b8aa9a', '#8d8078'][r() * 4 | 0]; g.fillStyle = col; g.fill(); flat(g); paint(g, null, ink, 3); const L = v.light, lx = -(L[0] * cos(t) + L[1] * sin(t)), ly = -(L[1] * cos(t) - L[0] * sin(t)); oval(g, lx * w * .16, ly * T * .18, w * .26, T * .2); g.fillStyle = 'rgba(255,248,232,.4)'; g.fill(); }
        else if (env === 'sand') { wood(g, w - 1, T, ['#f0a04a', '#e58d38', '#f4ac5c'][k % 3], ink, r); for (const x of [-w / 2 + 11, w / 2 - 11]) { oval(g, x, 0, 3.4); paint(g, '#ffe6bf', ink, 1.6); } }
        else if (env === 'yard') { rr(g, -w / 2, -T / 2, w, T, T / 2); g.fillStyle = k % 2 ? '#8d5c33' : '#9c693c'; g.fill(); flat(g); g.save(); g.clip(); g.fillStyle = 'rgba(214,160,104,.4)'; g.fillRect(-w / 2, -T * .32, w, T * .24); for (let q = 0; q < 9; q++) { const x = (r() - .5) * w, y = (r() - .5) * T * .8; line(g, [[x, y], [x + 16, y]], 'rgba(60,32,12,.45)', 2); } if (r() > .5) { oval(g, (r() - .5) * w * .6, -T * .3, 17, 9); g.fillStyle = 'rgba(118,170,68,.85)'; g.fill(); } g.restore(); rr(g, -w / 2, -T / 2, w, T, T / 2); paint(g, null, ink, 3); oval(g, w / 2 - 8, 0, 6, T * .34); paint(g, '#e8c48c', ink, 2); }
        else if (env === 'toys') block(g, v, w, T, TOY[(i * 2 + k) % 6], ink, t, undefined);
        else at(g, 0, 0, Math.PI / 2, () => hazard(g, T, w, ink));
        g.restore(); }
    });
    if (env !== 'dirt') p.forEach((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], ua = atan2(q[1] - a[1], q[0] - a[0]), ub = atan2(b[1] - q[1], b[0] - q[0]), nx = -sin(ua) - sin(ub), ny = cos(ua) + cos(ub), m = hypot(nx, ny) || 1, k = out * T / 2 / max(.5, m / 2) / m; at(g, q[0] + nx * k, q[1] + ny * k, 0, () => { if (shadow) lift(g, v, 15); oval(g, 0, 0, T * .62); g.fillStyle = { sand: '#c9702a', yard: '#d9ab6c', toys: '#fff3dc', site: '#f08a4c' }[env]; g.fill(); flat(g); paint(g, null, ink, 3); oval(g, 0, 0, T * .3); paint(g, { sand: '#f0a04a', yard: '#c2894a', toys: TOY[i % 6], site: '#ffd0ae' }[env], ink, 2); }); });
  }

  function hole(g, v, c) {
    const { x, y } = c.hole, R = c.holeR || MP.HOLE_R, L = v.light; oval(g, x, y, R + 9); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); oval(g, x, y, R + 4); g.fillStyle = shade(PAL[c.env].floor, -.4); g.fill();
    const q = g.createRadialGradient(x + L[0] * R * .4, y + L[1] * R * .4, 3, x, y, R); q.addColorStop(0, '#3b2c3e'); q.addColorStop(.55, '#17101d'); q.addColorStop(1, '#08050c'); oval(g, x, y, R); g.fillStyle = q; g.fill(); oval(g, x, y, R); paint(g, null, 'rgba(0,0,0,.5)', 2);
  }
  // Pipe ends: the dark mouth goes under the marbles, the pipe itself over them
  function mouth(g, v, q, over) {
    const col = PIPE[q.color]; for (const m of [q.a, q.b]) at(g, m.x, m.y, m.dir, () => {
      if (!over) { oval(g, -8, 0, 24, 33); g.fillStyle = 'rgba(15,10,25,.55)'; g.fill(); return; }
      const G = g.createLinearGradient(0, -33, 0, 33); G.addColorStop(0, shade(col, -.35)); G.addColorStop(.3, shade(col, .45)); G.addColorStop(.55, col); G.addColorStop(1, shade(col, -.5)); lift(g, v, 14);
      rr(g, -92, -30, 78, 60, 7); g.fillStyle = G; g.fill(); flat(g); paint(g, null, shade(col, -.72), 3); rr(g, -96, -35, 17, 70, 5); g.fillStyle = G; g.fill(); paint(g, null, shade(col, -.72), 3);
      rr(g, -28, -36, 20, 72, 6); g.fillStyle = G; g.fill(); paint(g, null, shade(col, -.72), 3); oval(g, -8, 0, 7, 32); paint(g, '#140d1c', shade(col, -.72), 2.4); oval(g, -54, 0, 11); paint(g, '#fff6e2', shade(col, -.72), 3); oval(g, -54, 0, 5); paint(g, col);
    });
  }
  // A see-through bridge over a corridor, with a dark way in at each end
  function roof(g, v, z) {
    const y = z.y + z.h / 2, w = z.w - 26; g.save(); g.globalAlpha = .8; lift(g, v, 14); rr(g, z.x + 13, z.y - 10, w, z.h + 20, 10); g.fillStyle = '#fff3dc'; g.fill(); flat(g); paint(g, null, PAL.toys.ink, 3); g.globalAlpha = 1;
    for (const k of [0, 1]) { rr(g, z.x + 13 + k * (w - 13), z.y - 14, 13, z.h + 28, 5); paint(g, '#e5484d', PAL.toys.ink, 3); }
    g.lineCap = g.lineJoin = 'round'; for (const s of [-1, 1]) line(g, [[z.x + z.w / 2 + s * 26, y - 15], [z.x + z.w / 2 + s * 42, y], [z.x + z.w / 2 + s * 26, y + 15]], '#3f8ae0', 8); line(g, [[z.x + z.w / 2 - 40, y], [z.x + z.w / 2 + 40, y]], '#3f8ae0', 8); g.restore();
  }
  function burrow(g, z) { const G = g.createLinearGradient(z.x - 12, 0, z.x + z.w + 12, 0); for (const [k, a] of [[0, 0], [.14, .72], [.86, .72], [1, 0]]) G.addColorStop(k, `rgba(25,14,40,${a})`); g.fillStyle = G; g.fillRect(z.x - 12, z.y, z.w + 24, z.h); }

  function build(c, v) {
    const mk = () => { const k = document.createElement('canvas'); k.width = v.w; k.height = v.h; const g = k.getContext('2d'); g.setTransform(...v.m); return [k, g]; }, [base, g] = mk(), [top, t] = mk(), r = rng(c.n * 977 + 5);
    const A = v.from(0, 0), B = v.from(v.w, v.h), b = { x: min(A[0], B[0]), y: min(A[1], B[1]) }; b.w = max(A[0], B[0]) - b.x; b.h = max(A[1], B[1]) - b.y;
    outside(g, v, c.env, r, b);
    // Litter, kept clear of the course and of itself
    const put = [], L = LITTER[c.env], far = (x, y) => !MP.inPoly(c.outline, x, y) && c.outline.every((a, i) => { const q = c.outline[(i + 1) % c.outline.length], dx = q[0] - a[0], dy = q[1] - a[1], k = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return hypot(x - a[0] - dx * k, y - a[1] - dy * k) > 76; });
    for (let i = 0; i < 420 && put.length < 64; i++) { const x = b.x + r() * b.w, y = b.y + r() * b.h; if (!far(x, y) || put.some(q => hypot(q[0] - x, q[1] - y) < 96)) continue; put.push([x, y]); const f = L[r() * L.length | 0], a = r() * TAU, z = .85 + r() * .4; at(g, x, y, a, () => { g.scale(z, z); f(g, r); }); }
    floor(g, v, c, r); g.save(); poly(g, c.outline); g.clip(); (c.zones || []).forEach(z => zone(g, v, c, z, r));
    for (const s of c.solids) if (s.move === 'slide') { const d = [s.dx, s.dy], w = s.w + 12, h = s.h + abs(d[1]) * 2 + 8; rr(g, s.x - w / 2 - abs(d[0]), s.y - h / 2, w + abs(d[0]) * 2, h, 9); paint(g, 'rgba(60,64,74,.28)', 'rgba(60,64,74,.45)', 2); }
      else if (s.move === 'spin') { oval(g, s.x, s.y, s.len + s.r); g.setLineDash([16, 13]); paint(g, 'rgba(255,198,46,.16)', 'rgba(190,120,0,.6)', 4); g.setLineDash([]); }
    g.restore(); hole(g, v, c); (c.roofs || []).forEach(z => burrow(g, z)); (c.tubes || []).forEach(q => mouth(g, v, q, false));
    c.solids.forEach((s, i) => { if (!s.move) solid(g, v, c, s, i); }); rim(g, v, c, true);
    // Things a marble or a sliding gate can pass beneath
    c.solids.forEach((s, i) => { if (s.mat === 'steel' && !s.move) at(t, s.x, s.y, s.a, () => beam(t, s.w, s.h, PAL[c.env].ink)); });
    if (c.solids.some(s => s.move)) rim(t, v, c, false); (c.roofs || []).forEach(z => roof(t, v, z)); (c.tubes || []).forEach(q => mouth(t, v, q, true));
    return { base, top };
  }
  function mover(g, v, s, time, c) {
    const p = MP.pose(s, time), ink = PAL.site.ink; g.save(); poly(g, c.outline); g.clip(); lift(g, v, 16); g.translate(p.x, p.y); g.rotate(p.a);
    if (s.move === 'spin') { g.rotate(Math.PI / 2); rr(g, -s.r, -s.len - s.r, s.r * 2, (s.len + s.r) * 2, s.r); g.fillStyle = '#ffc62e'; g.fill(); flat(g); g.save(); g.clip(); g.fillStyle = '#33343d'; for (let y = -s.len - 30; y < s.len + 30; y += 38) { poly(g, [[-s.r, y], [s.r, y - 18], [s.r, y + 1], [-s.r, y + 19]]); g.fill(); } g.restore(); rr(g, -s.r, -s.len - s.r, s.r * 2, (s.len + s.r) * 2, s.r); paint(g, null, ink, 3); oval(g, 0, 0, s.r * 1.45); paint(g, '#f08a4c', ink, 3); oval(g, 0, 0, s.r * .5); paint(g, '#ffe3cc', ink, 2); }
    else hazard(g, s.w, s.h, ink);
    g.restore();
  }

  // ---------- Hosts: one per place, drawn in a 100 x 100 square ----------
  const eye = (g, x, y, R, dx) => { oval(g, x, y, R); paint(g, '#fff', '#2b1c2e', 2.6); oval(g, x + (dx || 0) * R * .3, y + R * .1, R * .5); g.fillStyle = '#2b1c2e'; g.fill(); oval(g, x + (dx || 0) * R * .3 - R * .16, y - R * .1, R * .18); g.fillStyle = '#fff'; g.fill(); };
  const smile = (g, x, y, w, h, c) => { g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y + h, x + w, y); g.closePath(); paint(g, c || '#8a2336', '#2b1c2e', 2.6); };
  const HOSTS = {
    dirt(g) { g.lineCap = 'round'; g.lineJoin = 'round'; for (const s of [-1, 1]) { line(g, [[50 + s * 9, 28], [50 + s * 18, 12], [50 + s * 30, 9]], '#5a2320', 4.5); oval(g, 50 + s * 31, 9, 5); paint(g, '#ffb84a', '#3b1512', 2.5); line(g, [[50 + s * 14, 82], [50 + s * 36, 74], [50 + s * 38, 54]], '#5a2320', 8); oval(g, 50 + s * 35, 68, 8, 10); paint(g, '#b84a3c', '#3b1512', 2.5); } oval(g, 50, 90, 19, 20); paint(g, '#a83c32', '#3b1512', 3); oval(g, 50, 47, 30, 25); paint(g, '#c9503f', '#3b1512', 3); eye(g, 38, 43, 10, .6); eye(g, 62, 43, 10, -.6); line(g, [[28, 29], [45, 32]], '#3b1512', 4); line(g, [[72, 29], [55, 32]], '#3b1512', 4); smile(g, 50, 58, 11, 13); rr(g, 24, 20, 52, 9, 4); paint(g, '#ffd23f', '#7a5208', 2.5); },
    sand(g) { g.lineCap = 'round'; for (const s of [-1, 1]) { for (const k of [0, 1, 2]) line(g, [[50 + s * 24, 70 + k * 6], [50 + s * (42 - k * 3), 76 + k * 8]], '#a83a2a', 5); g.save(); g.translate(50 + s * 37, 40); g.scale(s, 1); g.beginPath(); g.arc(0, 0, 13, -.9, 4.3); g.lineTo(1, -2); g.closePath(); paint(g, '#ff7b54', '#7a2418', 3); g.restore(); line(g, [[50 + s * 26, 62], [50 + s * 36, 53]], '#ff7b54', 7); line(g, [[50 + s * 10, 48], [50 + s * 11, 28]], '#7a2418', 6); eye(g, 50 + s * 12, 24, 10, -s * .5); } oval(g, 50, 66, 31, 23); paint(g, '#ff7b54', '#7a2418', 3); smile(g, 50, 68, 13, 14); for (const x of [30, 70]) { oval(g, x, 66, 5, 3); g.fillStyle = 'rgba(255,190,160,.9)'; g.fill(); } star(g, 33, 9, 9, 4, .2); paint(g, '#ffe27a', '#8a5a10', 2); },
    yard(g) { g.lineCap = 'round'; g.beginPath(); g.moveTo(4, 92); g.quadraticCurveTo(24, 72, 60, 78); g.quadraticCurveTo(70, 60, 70, 46); g.quadraticCurveTo(86, 34, 94, 48); g.quadraticCurveTo(96, 92, 70, 93); g.closePath(); paint(g, '#f2cf8d', '#5a3a1c', 3); oval(g, 37, 56, 31); paint(g, '#8a63d2', '#35205e', 3); g.beginPath(); for (let i = 0; i < 60; i++) { const a = i * .22, q = 25 - i * .4; g.lineTo(37 + cos(a) * q, 56 + sin(a) * q); } g.strokeStyle = '#d9c4ff'; g.lineWidth = 5; g.stroke(); line(g, [[76, 40], [72, 20]], '#5a3a1c', 5); line(g, [[87, 41], [91, 22]], '#5a3a1c', 5); eye(g, 72, 18, 8, .4); eye(g, 91, 20, 8, .1); smile(g, 83, 58, 7, 9); rr(g, 12, 25, 26, 20, 3); paint(g, '#ffd23f', '#35205e', 2.5); line(g, [[25, 30], [22, 39]], '#35205e', 3); },
    toys(g) { g.lineJoin = 'round'; g.lineCap = 'round'; for (const y of [-7, 7]) { oval(g, 10, 62 + y, 8, 7); paint(g, '#c9d3e4', '#4a5068', 3); } line(g, [[14, 62], [26, 62]], '#4a5068', 6); g.beginPath(); g.moveTo(20, 60); g.quadraticCurveTo(24, 94, 56, 94); g.quadraticCurveTo(90, 92, 84, 66); g.quadraticCurveTo(76, 58, 60, 62); g.quadraticCurveTo(38, 70, 20, 60); paint(g, '#ffd23f', '#7a4a08', 3); g.beginPath(); g.moveTo(36, 74); g.quadraticCurveTo(50, 92, 66, 76); g.quadraticCurveTo(50, 70, 36, 74); paint(g, '#ffb52e', '#7a4a08', 2.5); g.beginPath(); g.moveTo(80, 40); g.quadraticCurveTo(98, 38, 97, 46); g.quadraticCurveTo(94, 56, 78, 52); g.closePath(); paint(g, '#ff8a3d', '#7a3208', 3); oval(g, 62, 42, 23); paint(g, '#ffe066', '#7a4a08', 3); eye(g, 70, 37, 8, .4); eye(g, 52, 37, 7, .4); poly(g, [[42, 20], [46, 2], [56, 13], [64, 0], [70, 13], [82, 5], [80, 23]]); paint(g, '#e5484d', '#5c1220', 2.8); },
    site(g) { g.lineCap = 'round'; for (const s of [-1, 1]) { oval(g, 50 + s * 34, 82, 13, 11); paint(g, '#f2b3a0', '#3a2430', 3); for (const k of [-6, 0, 6]) line(g, [[50 + s * 34 + k, 73], [50 + s * 34 + k, 67]], '#fff3dc', 4); } oval(g, 50, 72, 30, 30); paint(g, '#6d5a6e', '#2e2030', 3); oval(g, 50, 60, 15, 11); paint(g, '#f2b3a0', '#3a2430', 2.6); oval(g, 50, 55, 6, 4.5); paint(g, '#e0607a', '#3a2430', 2); smile(g, 50, 73, 10, 9); for (const s of [-1, 1]) { oval(g, 50 + s * 13, 46, 9); paint(g, 'rgba(190,232,255,.95)', '#2e2030', 3); line(g, [[50 + s * 13 - 4, 47], [50 + s * 13 + 4, 47]], '#2e2030', 3); } line(g, [[46, 46], [54, 46]], '#2e2030', 3); g.beginPath(); g.moveTo(20, 36); g.quadraticCurveTo(22, 6, 50, 6); g.quadraticCurveTo(78, 6, 80, 36); g.closePath(); paint(g, '#ff9a2e', '#5e2c08', 3); rr(g, 13, 31, 74, 9, 4); paint(g, '#ffb452', '#5e2c08', 3); rr(g, 44, 5, 12, 27, 4); paint(g, '#ffc87e', '#5e2c08', 2.5); }
  };

  // ---------- The name, in rounded letters drawn as strokes ----------
  const GLYPH = { M: [92, 'M0 100V0L46 58L92 0V100'], A: [84, 'M0 100L42 0L84 100M16 68H68'], R: [68, 'M0 100V0H38a28 28 0 0 1 0 56H0M38 56L68 100'], B: [64, 'M0 100V0H36a24 24 0 0 1 0 48H0M38 48a26 26 0 0 1 0 52H0'], L: [54, 'M0 0V100H54'], E: [56, 'M56 0H0V100H56M0 50H46'], P: [64, 'M0 100V0H36a29 29 0 0 1 0 58H0'], U: [72, 'M0 0V64a36 36 0 0 0 72 0V0'], T: [72, 'M0 0H72M36 0V100'], W: [108, 'M0 0L26 100L54 34L82 100L108 0'], Y: [76, 'M0 0L38 50L76 0M38 50V100'] };
  // Draws a word centred on x with its top at y. h is the letter height.
  function word(g, text, x, y, h, cols, fit) { // fit: the most room it may take
    const gap = 42, tot = [...text].reduce((n, ch) => n + GLYPH[ch][0] + gap, -gap), k = Math.min(h / 100, (fit || 1e9) / (tot + 52)); g.save(); g.translate(x - tot * k / 2, y); g.scale(k, k); g.lineCap = g.lineJoin = 'round';
    const each = f => { let q = 0; [...text].forEach((ch, i) => { g.save(); g.translate(q, (i % 2) * 9 - 4); g.rotate((i % 3 - 1) * .045); f(new Path2D(GLYPH[ch][1]), cols[i % cols.length]); g.restore(); q += GLYPH[ch][0] + gap; }); };
    each(p => { g.translate(0, 11); g.strokeStyle = 'rgba(20,12,40,.4)'; g.lineWidth = 52; g.stroke(p); }); each(p => { g.strokeStyle = '#231a3d'; g.lineWidth = 50; g.stroke(p); }); each(p => { g.strokeStyle = '#fff6e2'; g.lineWidth = 38; g.stroke(p); });
    each((p, c) => { g.strokeStyle = shade(c, -.28); g.lineWidth = 27; g.stroke(p); g.translate(0, -2); g.strokeStyle = c; g.lineWidth = 23; g.stroke(p); g.translate(-3, -5); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 5; g.stroke(p); }); g.restore();
  }
  const LOGO = ['#e5484d', '#3f8ae0', '#46b36b', '#f0882e', '#8a63d2'];
  function flag(g, v, c, time, a) { // stands upright on the screen whichever way the table is turned
    const [x, y] = v.to(c.hole.x, c.hole.y), s = v.s, h = 92 * s; g.save(); g.globalAlpha = a; g.lineCap = 'round'; line(g, [[x, y], [x + 26 * s, y + 20 * s]], 'rgba(20,10,30,.3)', 5 * s); line(g, [[x, y], [x, y - h]], '#2b1c2e', 8 * s); line(g, [[x, y], [x, y - h]], '#fff6e2', 4.5 * s);
    g.beginPath(); g.moveTo(x + 3 * s, y - h); for (let i = 1; i <= 8; i++) g.lineTo(x + (3 + i * 6.4) * s, y - h + (i * 1.9 + sin(time * 5 - i * .7) * 2.4 * i / 8) * s); g.lineTo(x + 3 * s, y - h + 33 * s); g.closePath(); g.lineJoin = 'round'; paint(g, '#ffb21e', '#2b1c2e', 3 * s); g.restore();
  }
  MP.art = { build, view, mover, flag, HOSTS, word, LOGO, PAL, rng, rr, oval, star };
})(typeof window === 'undefined' ? globalThis : window);
