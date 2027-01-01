/* All the art, drawn by code: the hand-made alphabet, the tiles, the mountains and Billy the goat. */
(function () {
  const LL = window.LL;

  /* ==== The alphabet: [width, strokes] on a grid 6 units tall ==== */
  const O = 'M2.1 0C.7 0 0 1.2 0 3C0 4.8 .7 6 2.1 6C3.500 6 4.2 4.8 4.2 3C4.2 1.2 3.500 0 2.1 0Z', P = 'M0 6V0H2.200A1.700 1.700 0 0 1 2.200 3.400H0';
  const G = {
    A: [4.2, 'M0 6L2.1 0L4.2 6M.8 4.100H3.400'], B: [3.8, 'M0 0V6H2.200A1.550 1.550 0 0 0 2.200 2.900H0M2 2.900A1.450 1.450 0 0 0 2 0H0'], C: [3.8, 'M3.8 1.1C3.300 .3 2.700 0 2.1 0C.7 0 0 1.2 0 3C0 4.8 .7 6 2.1 6C2.700 6 3.300 5.700 3.8 4.9'],
    D: [4, 'M0 0V6H1.400C3.200 6 4 4.8 4 3C4 1.2 3.200 0 1.400 0Z'], E: [3.3, 'M3.300 0H0V6H3.300M0 3H2.700'], F: [3.3, 'M3.300 0H0V6M0 3.100H2.600'],
    G: [4, 'M3.8 1.1C3.300 .3 2.700 0 2.1 0C.7 0 0 1.2 0 3C0 4.8 .7 6 2.1 6C3.300 6 4 5.200 4 3.500H2.400'], H: [4, 'M0 0V6M4 0V6M0 3H4'], I: [2, 'M0 0H2M1 0V6M0 6H2'],
    J: [3.1, 'M3.1 0V4.200C3.1 5.400 2.500 6 1.600 6C.7 6 .1 5.400 0 4.500'], K: [3.8, 'M0 0V6M3.700 0L0 3.600M1.400 2.300L3.8 6'], L: [3.2, 'M0 0V6H3.200'], M: [4.8, 'M0 6V0L2.400 3.500L4.8 0V6'],
    N: [4, 'M0 6V0L4 6V0'], O: [4.2, O], P: [3.9, P], Q: [4.4, O + 'M2.700 4.300L4.400 6.300'], R: [3.9, P + 'M1.900 3.400L3.8 6'],
    S: [3.8, 'M3.600 1C3.200 .3 2.600 0 1.900 0C.8 0 .1 .6 .1 1.500C.1 2.600 1 2.800 1.900 3C2.900 3.200 3.8 3.500 3.8 4.500C3.8 5.400 3 6 1.900 6C1 6 .3 5.600 0 4.8'], T: [4, 'M0 0H4M2 0V6'],
    U: [4, 'M0 0V3.700C0 5.200 .8 6 2 6C3.200 6 4 5.200 4 3.700V0'], V: [4.2, 'M0 0L2.1 6L4.2 0'], W: [5.4, 'M0 0L1.300 6L2.700 1.600L4.100 6L5.400 0'], X: [3.9, 'M0 0L3.900 6M3.900 0L0 6'], Y: [4, 'M0 0L2 3.100L4 0M2 3.100V6'], Z: [3.9, 'M0 0H3.900L0 6H3.900'],
    0: [3.8, 'M1.900 0C.6 0 0 1.2 0 3C0 4.8 .6 6 1.900 6C3.200 6 3.8 4.8 3.8 3C3.8 1.2 3.200 0 1.900 0Z'], 1: [1.8, 'M0 1.300L1.600 0V6'], 2: [3.8, 'M.1 1.400C.3 .5 1 0 1.900 0C3 0 3.700 .7 3.700 1.700C3.700 3.200 1.400 4.200 .1 6H3.8'],
    3: [3.8, 'M.2 .9C.6 .3 1.1 0 1.900 0C2.900 0 3.600 .6 3.600 1.500C3.600 2.400 2.900 2.900 1.900 2.900C3 2.900 3.8 3.500 3.8 4.500C3.8 5.400 3 6 1.900 6C1 6 .4 5.700 0 5'], 4: [3.9, 'M2.900 6V0L0 4.200H3.900'],
    5: [3.8, 'M3.400 0H.6L.3 2.600C.8 2.300 1.300 2.200 1.800 2.200C3 2.200 3.8 2.900 3.8 4.100C3.8 5.200 3 6 1.800 6C1 6 .4 5.700 0 5.1'], 6: [3.9, 'M3.300 .6C2.900 .2 2.500 0 2 0C.7 0 0 1.400 0 3.600C0 5.200 .8 6 2 6C3.1 6 3.900 5.200 3.900 4.100C3.900 3 3.1 2.300 2 2.300C1 2.300 .3 2.900 0 3.700'],
    7: [3.8, 'M0 0H3.8L1.400 6'], 8: [3.8, 'M1.900 2.900C.9 2.900 .3 2.300 .3 1.500C.3 .6 .9 0 1.900 0C2.900 0 3.500 .6 3.500 1.500C3.500 2.300 2.900 2.900 1.900 2.900C.8 2.900 0 3.500 0 4.500C0 5.400 .8 6 1.900 6C3 6 3.8 5.400 3.8 4.500C3.8 3.500 3 2.900 1.900 2.900Z'],
    9: [3.9, 'M.6 5.400C1 5.800 1.400 6 1.900 6C3.200 6 3.900 4.600 3.900 2.400C3.900 .8 3.1 0 1.900 0C.8 0 0 .8 0 1.900C0 3 .8 3.700 1.900 3.700C2.900 3.700 3.600 3.1 3.900 2.300'],
    '+': [3, 'M0 3.200H3M1.500 1.700V4.700'], '!': [.2, 'M.1 0V3.900M.1 5.900V6'], '?': [3.4, 'M0 1.300C.2 .5 .9 0 1.700 0C2.700 0 3.400 .7 3.400 1.600C3.400 2.900 1.700 2.900 1.700 4.100M1.700 5.900V6'], '-': [2, 'M0 3.200H2'], '.': [.2, 'M.1 5.900V6'], ',': [.4, 'M.4 5.700L.1 6.700'],
    ':': [.2, 'M.1 1.700V1.800M.1 4.900V5'], "'": [.2, 'M.1 0V1.2'], '×': [2.4, 'M0 2L2.400 4.400M2.400 2L0 4.400'], ' ': [1.6, '']
  };
  const GAP = 1.75, PEN = 1.32, paths = {};
  const path = ch => paths[ch] || (paths[ch] = new Path2D(G[ch][1]));
  const widthOf = s => [...String(s).toUpperCase()].reduce((a, ch) => a + (G[ch] || G[' '])[0] + GAP, -GAP);
  /* Draws text h tall with its middle at x,y. */
  function text(c, s, x, y, h, fill, o) {
    o = o || {}; s = String(s).toUpperCase(); const k = h / 7.3; c.save(); c.translate(x - (o.left ? 0 : widthOf(s) * k / 2), y - 3 * k); c.scale(k, k); c.lineCap = c.lineJoin = 'round';
    for (const pass of o.edge ? [[o.edge, PEN + (o.edgeW || 1.5)], [fill, PEN]] : [[fill, o.pen || PEN]]) {
      c.strokeStyle = pass[0]; c.lineWidth = pass[1]; c.save();
      for (const ch of s) { const g = G[ch] || G[' ']; if (g[1]) c.stroke(path(G[ch] ? ch : ' ')); c.translate(g[0] + GAP, 0); }
      c.restore();
    }
    c.restore();
  }
  /* The same letters as an inline picture, for buttons and headings. */
  function svg(s, cls) {
    const label = String(s); s = label.toUpperCase(); let x = .8, d = '';
    for (const ch of s) { const g = G[ch] || G[' ']; if (g[1]) d += `<path transform="translate(${x.toFixed(2)} .8)" d="${g[1]}"/>`; x += g[0] + GAP; }
    const w = (x - GAP + .8).toFixed(2);
    return `<svg class="gl ${cls || ''}" viewBox="0 0 ${w} 7.8" style="aspect-ratio:${w}/7.8" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${PEN}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  }

  /* ==== Tiles ==== */
  const rr = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); } };
  const VOWEL = ['#ff8a5c', '#c4452f', '#ffb491'];              // vowels are always coral, so they are quick to spot
  const STONE = [['#35d6b4', '#127a72', '#8ff2dc'], ['#5ab6ff', '#2262b8', '#a9dcff'], ['#b79bff', '#6442c4', '#ddceff'], ['#ff8ccb', '#b83c86', '#ffc3e4']];
  const colorOf = ch => 'aeiou'.includes(ch) ? VOWEL : STONE[(ch.charCodeAt(0) * 7 + 1) % 4];
  function star(c, x, y, r, n, inner) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * inner : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
  function flake(c, x, y, r) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, p = (q, b) => [x + Math.cos(a + b) * q, y + Math.sin(a + b) * q]; c.moveTo(x, y); c.lineTo(...p(r, 0)); c.moveTo(...p(r * .55, 0)); c.lineTo(...p(r * .9, .38)); c.moveTo(...p(r * .55, 0)); c.lineTo(...p(r * .9, -.38)); } c.stroke(); }

  /* state: '' normal, 'sel' picked, 'blank' no letter (paused) */
  function drawTile(c, ch, kind, state) {      // in a 100 x 100 box
    let [face, side, hi] = kind === 'gold' ? ['#ffd23f', '#b56a00', '#fff3b0'] : kind === 'ice' ? ['#dff8ff', '#4f9fc4', '#ffffff'] : kind === 'wild' ? ['#7a5cff', '#3d2496', '#fff'] : colorOf(ch);
    let ink = kind === 'gold' ? '#5a2c00' : kind === 'ice' ? '#0f4a70' : '#1d0f3d';
    if (state === 'sel') { side = '#e0a100'; }
    c.save(); c.lineJoin = c.lineCap = 'round';
    rr(c, 4, 8, 92, 90, 24); c.fillStyle = side; c.fill();
    c.save(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 94); c.quadraticCurveTo(40, 89, 100, 95); c.stroke(); c.restore(); // a seam of rock
    rr(c, 4, 3, 92, 84, 24);
    if (kind === 'wild') { const g = c.createLinearGradient(0, 0, 100, 90);['#ff6b6b', '#ffb03a', '#4be08a', '#3fb8ff', '#b06bff'].forEach((k, i) => g.addColorStop(i / 4, k)); c.fillStyle = g; }
    else { const g = c.createLinearGradient(0, 3, 0, 87); g.addColorStop(0, hi); g.addColorStop(.28, face); g.addColorStop(1, face); c.fillStyle = g; }
    if (state === 'sel') c.fillStyle = kind === 'wild' ? c.fillStyle : '#fffbe8';
    c.fill(); c.save(); c.clip();
    if (state !== 'sel') {
      if (kind === 'gold') { c.fillStyle = 'rgba(255,255,255,.38)'; for (let i = 0; i < 6; i++) { c.save(); c.translate(50, 45); c.rotate(i * Math.PI / 3 + .2); c.beginPath(); c.moveTo(0, 0); c.lineTo(-9, -80); c.lineTo(9, -80); c.fill(); c.restore(); } }
      if (kind === 'ice') { c.fillStyle = 'rgba(120,205,240,.5)'; c.beginPath(); c.moveTo(0, 60); c.lineTo(38, 100); c.lineTo(0, 100); c.fill(); c.beginPath(); c.moveTo(100, 0); c.lineTo(56, 0); c.lineTo(100, 48); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.moveTo(12, 0); c.lineTo(34, 0); c.lineTo(0, 40); c.lineTo(0, 16); c.fill(); }
      if (!kind) { c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(4, 3); c.lineTo(46, 3); c.lineTo(4, 40); c.fill(); }
    }
    c.restore();
    if (kind === 'gold') { rr(c, 9, 8, 82, 74, 19); c.strokeStyle = '#fff8d8'; c.lineWidth = 4; c.stroke(); }
    if (kind === 'ice') { rr(c, 6, 5, 88, 80, 22); c.strokeStyle = '#8fdcff'; c.lineWidth = 4; c.stroke(); }
    if (kind === 'wild') { rr(c, 8, 7, 84, 76, 20); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); }
    if (state === 'sel') { rr(c, 4, 3, 92, 84, 24); c.strokeStyle = '#ffc21f'; c.lineWidth = 7; c.stroke(); }
    if (state !== 'blank') {
      if (kind === 'wild' && ch === '?') { star(c, 50, 47, 32, 5, .5); c.fillStyle = '#fff'; c.strokeStyle = '#2b1a6b'; c.lineWidth = 7; c.stroke(); c.fill(); }
      else text(c, ch, 50, 45, 56, ink, kind === 'wild' ? { edge: '#fff', edgeW: 1.5 } : null);
      if (kind === 'gold') { star(c, 82, 16, 14, 5, .5); c.fillStyle = '#fff'; c.strokeStyle = '#a65c00'; c.lineWidth = 5; c.stroke(); c.fill(); }
      if (kind === 'ice') { c.beginPath(); c.arc(82, 17, 14, 0, 7); c.fillStyle = '#2b8fc7'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; flake(c, 82, 17, 10); }
    }
    c.restore();
  }
  const cache = new Map(); let cacheSize = 0;
  function tile(ch, kind, state, px) {
    if (px !== cacheSize) { cache.clear(); cacheSize = px; }
    const key = ch + (kind || '') + (state || ''); let s = cache.get(key);
    if (!s) { s = document.createElement('canvas'); s.width = s.height = px; const c = s.getContext('2d'); c.scale(px / 100, px / 100); drawTile(c, ch, kind, state || ''); cache.set(key, s); }
    return s;
  }
  function tileURL(ch, kind, state) { const s = document.createElement('canvas'); s.width = s.height = 120; const c = s.getContext('2d'); c.scale(1.2, 1.2); drawTile(c, ch, kind, state || ''); return s.toDataURL(); }

  /* ==== Breaking rock: each tile splits into seven pieces, in one of three patterns ==== */
  const BREAKS = [1, 2, 3].map(seed => { const r = LL.rng(seed * 31), mid = [42 + r() * 16, 38 + r() * 16], rim = [], n = 7; for (let i = 0; i < n; i++) { const a = (i + r() * .6) / n * 6.283, x = Math.cos(a), y = Math.sin(a), k = 46 / Math.max(Math.abs(x), Math.abs(y)); rim.push([50 + x * k, 50 + y * k, a]); }
    return { mid, rim, bits: rim.map((q, i) => { const w = rim[(i + 1) % n], pts = [mid, q]; for (const cn of [[96, 96], [4, 96], [4, 4], [96, 4]]) { let a = Math.atan2(cn[1] - 50, cn[0] - 50); if (a < 0) a += 6.283; let a0 = q[2], a1 = w[2]; if (a1 < a0) { a1 += 6.283; if (a < a0) a += 6.283; } if (a > a0 && a < a1) pts.push(cn); } pts.push(w); return { pts, cx: pts.reduce((s, v) => s + v[0], 0) / pts.length, cy: pts.reduce((s, v) => s + v[1], 0) / pts.length }; }) }; });
  function cracks(c, k, x, y, size, amount) { const b = BREAKS[k]; c.save(); c.translate(x, y); c.scale(size / 100, size / 100); c.lineCap = c.lineJoin = 'round'; for (const pen of [['rgba(20,6,46,.85)', 6], ['rgba(255,255,255,.35)', 2]]) { c.strokeStyle = pen[0]; c.lineWidth = pen[1]; c.beginPath(); for (const q of b.rim) { const f = Math.min(1, amount), mx = b.mid[0] + (q[0] - b.mid[0]) * f, my = b.mid[1] + (q[1] - b.mid[1]) * f; c.moveTo(...b.mid); c.lineTo((b.mid[0] + mx) / 2 + 3, (b.mid[1] + my) / 2 - 3); c.lineTo(mx, my); } c.stroke(); } c.restore(); }
  function shard(c, im, b, size) { c.scale(size / 100, size / 100); c.translate(-b.cx, -b.cy); c.beginPath(); b.pts.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); c.save(); c.clip(); c.drawImage(im, 0, 0, 100, 100); c.restore(); c.strokeStyle = 'rgba(25,8,55,.55)'; c.lineWidth = 3; c.stroke(); }

  /* ==== Night mountains ==== */
  function ridge(c, w, base, amp, steps, seed, fill, snow) {
    const r = LL.rng(seed), pts = []; for (let i = 0; i <= steps; i++) pts.push([i / steps * w, base - (i % 2 ? amp * (.55 + r() * .45) : amp * r() * .3)]);
    c.beginPath(); c.moveTo(0, 9999); pts.forEach(p => c.lineTo(...p)); c.lineTo(w, 9999); c.closePath(); c.fillStyle = fill; c.fill();
    for (let i = 1; i < pts.length - 1; i += 2) {          // a shaded side and a snowy cap on each peak
      const [x, y] = pts[i], [x2, y2] = pts[i + 1], [x0, y0] = pts[i - 1];
      c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.lineTo(x - (x2 - x) * .1, y + amp * 1.2); c.closePath(); c.fillStyle = 'rgba(10,4,34,.2)'; c.fill();
      if (!snow) continue; const f = .3, a = [x + (x0 - x) * f, y + (y0 - y) * f], b = [x + (x2 - x) * f, y + (y2 - y) * f], dx = b[0] - a[0], q = amp * .09;
      c.beginPath(); c.moveTo(x, y); c.lineTo(...b); c.lineTo(b[0] - dx * .22, b[1] - q * .4); c.lineTo(b[0] - dx * .4, b[1] + q); c.lineTo(b[0] - dx * .6, b[1] - q * .6); c.lineTo(b[0] - dx * .8, b[1] + q * .7); c.lineTo(...a); c.closePath(); c.fillStyle = snow; c.fill();
    }
  }
  /* The apostrophe in BILLY'S: a fat, curved drop about s tall */
  function tick(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.lineJoin = 'round'; c.beginPath(); c.moveTo(-8, -50); c.bezierCurveTo(26, -56, 42, -26, 30, 4); c.bezierCurveTo(22, 26, 4, 42, -20, 50); c.bezierCurveTo(-6, 28, -4, 14, -10, 4); c.bezierCurveTo(-44, 0, -42, -46, -8, -50); c.closePath(); c.strokeStyle = '#1d0f3d'; c.lineWidth = 26; c.stroke(); c.fillStyle = '#fffbe8'; c.fill(); c.restore(); }
  function backdrop(c, w, h, moonX, moonY) {
    let g = c.createLinearGradient(0, 0, 0, h);[[0, '#0d0828'], [.4, '#25134f'], [.72, '#53246f'], [1, '#8a3a78']].forEach(s => g.addColorStop(...s)); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = LL.rng(8); for (let i = 0; i < w * h / 6500; i++) { c.fillStyle = `rgba(255,${230 + r() * 25 | 0},255,${.25 + r() * .7})`; const q = .5 + r() * r() * 1.8; c.beginPath(); c.arc(r() * w, r() * h * .62, q, 0, 7); c.fill(); }
    for (let k = 0; k < 3; k++) { c.beginPath(); const y = h * (.16 + k * .07); for (let x = 0; x <= w; x += 12) c.lineTo(x, y + Math.sin(x / w * 5 + k * 1.3) * h * .05); for (let x = w; x >= 0; x -= 12) c.lineTo(x, y + h * .1 + Math.sin(x / w * 4 + k) * h * .06); c.fillStyle = ['rgba(60,230,190,.07)', 'rgba(110,140,255,.07)', 'rgba(255,110,200,.05)'][k]; c.fill(); }
    const mx = w * (moonX || .86), my = h * (moonY || .15), mr = Math.min(w, h) * .075; g = c.createRadialGradient(mx, my, mr * .5, mx, my, mr * 4); g.addColorStop(0, 'rgba(255,225,190,.35)'); g.addColorStop(1, 'rgba(255,225,190,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffe9c9'; c.beginPath(); c.arc(mx, my, mr, 0, 7); c.fill(); c.fillStyle = 'rgba(214,160,150,.35)';[[-.3, -.2, .22], [.3, .25, .3], [.2, -.45, .13]].forEach(q => { c.beginPath(); c.arc(mx + q[0] * mr, my + q[1] * mr, q[2] * mr, 0, 7); c.fill(); });
    const n = Math.max(4, Math.round(w / 190)) * 2;
    ridge(c, w, h * .74, h * .3, n, 3, '#43256f', '#d9c4f5'); ridge(c, w, h * .86, h * .26, n + 2, 11, '#321b5b', '#b9a2e6'); ridge(c, w, h * .98, h * .2, n + 4, 21, '#211145');
  }
  /* The shaft the tiles fall into: a frame of layered rock with snow on its lip. */
  function shaft(c, x, y, cell) {
    const w = cell * 7, h = cell * 11, p = cell * .16; c.save();
    rr(c, x - p, y - p * .4, w + p * 2, h + p * 1.6, cell * .34); c.fillStyle = '#150a33'; c.shadowColor = 'rgba(5,0,20,.6)'; c.shadowBlur = cell * .5; c.fill(); c.shadowBlur = 0; c.save(); c.clip();
    const layers = ['#6d3f86', '#57327a', '#45286b', '#3a215f']; const r = LL.rng(5); let yy = y - p;
    for (let i = 0; yy < y + h + p * 2; i++) { const t = cell * (.5 + r() * .8); c.fillStyle = layers[i % 4]; c.fillRect(x - p, yy, w + p * 2, t + 1); yy += t; }
    c.restore();
    rr(c, x, y + cell, w, h - cell, cell * .2); c.fillStyle = '#120a2e'; c.fill(); c.save(); c.clip();
    for (let i = 0; i < 7; i++) if (i % 2) { c.fillStyle = 'rgba(150,120,255,.055)'; c.fillRect(x + i * cell, y + cell, cell, h); }
    c.fillStyle = 'rgba(190,160,255,.09)'; for (let i = 0; i < 7; i++) for (let j = 1; j < 11; j++) { c.beginPath(); c.arc(x + (i + .5) * cell, y + (j + .5) * cell, cell * .045, 0, 7); c.fill(); }
    c.restore();
    rr(c, x, y, w, cell, cell * .2); c.fillStyle = 'rgba(18,8,46,.62)'; c.fill();    // the ledge row
    c.restore();
  }

  /* ==== Billy: a small mountain goat with a big helmet. Feet at x,y; about 118 units tall. ==== */
  function billy(c, x, y, k, mood, t, look) {
    const shiver = mood === 'cold' ? Math.sin(t * 60) * 1.2 : mood === 'panic' ? Math.sin(t * 52) * 1.700 : mood === 'worry' ? Math.sin(t * 34) * .7 : 0, joy = mood === 'cheer' || mood === 'star', scared = mood === 'worry' || mood === 'panic', breathe = Math.sin(t * 2.4) * 1.1;
    const hop = joy ? Math.abs(Math.sin(t * 9)) * 13 : 0, blink = (t % 3.7) < .13; look = look || 0;
    const wool = mood === 'cold' ? '#dfeaff' : '#fff6ea', shade = mood === 'cold' ? '#b4c8f0' : '#e6cfd6', dark = '#2a1645';
    const E = (a, b, w, h, f, rot) => { c.beginPath(); c.ellipse(a, b, w, h, rot || 0, 0, 7); c.fillStyle = f; c.fill(); };
    c.save(); c.translate(x, y); c.scale(k, k); E(0, 0, 34 - hop * .5, 5.500, 'rgba(8,2,26,.4)'); c.translate(shiver, -hop); c.lineCap = c.lineJoin = 'round';
    for (const s of [-1, 1]) { const lift = joy ? Math.sin(t * 18 + s) * 3 : 0; rr(c, s * 15 - 6.500, -26, 13, 21 - lift, 5); c.fillStyle = shade; c.fill(); rr(c, s * 15 - 7.500, -9 - lift, 15, 9, 4); c.fillStyle = '#4a2d63'; c.fill(); c.fillStyle = dark; c.fillRect(s * 15 - .8, -8 - lift, 1.600, 8); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; E(Math.cos(a) * 25, -37 + Math.sin(a) * 14 + breathe * .4, 11, 10.500, i > 0 && i < 4 ? shade : wool); } E(0, -38, 29, 19, wool);
    for (let i = 0; i < 3; i++) { c.strokeStyle = shade; c.lineWidth = 2.200; c.beginPath(); c.arc(-11 + i * 11, -31 + (i % 2) * 5, 4.500, .4, 2.700); c.stroke(); }
    // scarf
    c.fillStyle = '#12a596'; c.save(); c.translate(17, -54); c.rotate(.35 + Math.sin(t * 3) * .12 + (joy ? -.5 : 0)); rr(c, -5, 0, 11, 25, 3); c.fill(); c.fillStyle = '#ffd23f'; c.fillRect(-5, 14, 11, 3.500); c.restore();
    rr(c, -24, -61 + breathe * .5, 48, 12, 6); c.fillStyle = '#1fc7b1'; c.fill(); c.fillStyle = '#ffd23f'; for (const q of [-14, 1, 15]) c.fillRect(q, -61 + breathe * .5, 3.500, 12);
    c.translate(look * 2, breathe); c.rotate(Math.sin(t * 1.300) * .025 + (mood === 'puzzled' ? .16 : 0));
    // horns
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.strokeStyle = '#8a5a2e'; c.lineWidth = 11; c.beginPath(); c.moveTo(15, -97); c.quadraticCurveTo(29, -121, 40, -103); c.stroke(); c.strokeStyle = '#d19a55'; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#8a5a2e'; c.lineWidth = 1.800; for (const q of [[20, -110, 25, -103], [27, -116, 29, -108], [35, -113, 33, -105]]) { c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.stroke(); } c.restore(); }
    // ears
    const droop = mood === 'panic' ? .75 : mood === 'worry' ? .5 : mood === 'uneasy' ? .3 : joy ? -.35 : .12 + Math.sin(t * 1.700) * .05;
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.translate(22, -83); c.rotate(droop); E(12, 0, 14, 6.500, shade); E(13, .5, 9.500, 3.800, '#ff9fb2'); c.restore(); }
    E(0, -80, 26, 23, wool); // head
    c.fillStyle = wool; c.beginPath(); c.moveTo(-7, -60); c.quadraticCurveTo(-2, -44, 1, -43); c.quadraticCurveTo(4, -48, 7, -60); c.fill(); c.strokeStyle = shade; c.lineWidth = 1.600; c.beginPath(); c.moveTo(0, -58); c.lineTo(1, -48); c.stroke();
    E(0, -68, 16.500, 11.500, '#ffe0d2'); E(-5, -71.500, 2, 1.500, '#8d4a5c', .5); E(5, -71.500, 2, 1.500, '#8d4a5c', -.5);
    c.strokeStyle = '#6b2f4a'; c.lineWidth = 2.200; c.beginPath();
    if (joy) { c.moveTo(-7, -67); c.quadraticCurveTo(0, -53, 7, -67); c.closePath(); c.fillStyle = '#8c2f4f'; c.fill(); c.stroke(); E(0, -60.500, 3.200, 2, '#ff8fa3'); }
    else if (mood === 'panic') { rr(c, -8, -67.500, 16, 7.500, 3); c.fillStyle = '#fff'; c.fill(); c.stroke(); c.lineWidth = 1.300; for (const q of [-4, 0, 4]) { c.beginPath(); c.moveTo(q, -67); c.lineTo(q, -60.500); c.stroke(); } }
    else if (mood === 'uneasy') { c.moveTo(-5, -63.500); c.lineTo(5, -63.500); c.stroke(); }
    else if (mood === 'worry') { c.moveTo(-6, -62); c.quadraticCurveTo(-3, -66, 0, -63); c.quadraticCurveTo(3, -60, 6, -64); c.stroke(); }
    else if (mood === 'puzzled') { c.moveTo(-3, -62); c.lineTo(6, -64.500); c.stroke(); }
    else { c.moveTo(-6, -65.500); c.quadraticCurveTo(0, -60, 6, -65.500); c.stroke(); }
    // eyes
    for (const s of [-1, 1]) {
      const ex = s * 11, ey = -86;
      if (mood === 'star') { star(c, ex, ey + .5, 9.500 + Math.sin(t * 12) * .8, 5, .48); c.fillStyle = '#ffd23f'; c.strokeStyle = '#8a4b00'; c.lineWidth = 2; c.fill(); c.stroke(); continue; }
      if (mood === 'cheer' || blink && mood !== 'panic') { c.strokeStyle = dark; c.lineWidth = 3; c.beginPath(); if (joy) c.arc(ex, ey + 2, 5.500, 3.400, 6.020); else { c.moveTo(ex - 5, ey); c.lineTo(ex + 5, ey); } c.stroke(); continue; }
      const big = mood === 'panic' ? 1.320 : mood === 'worry' ? 1.150 : 1, iris = mood === 'panic' ? .55 : 1; look = scared ? Math.sin(t * 5) * .8 : look; E(ex, ey, 7.500 * big, 8.500 * big, '#fff'); c.strokeStyle = dark; c.lineWidth = 1.600; c.stroke();
      E(ex + look * 2, ey + .5, 5.400 * iris, 5.800 * iris, '#ffb52e'); rr(c, ex + look * 2 - 4.200 * iris, ey - 1, 8.400 * iris, 3.400 * iris, 1.600 * iris); c.fillStyle = dark; c.fill(); E(ex + look * 2 - 2, ey - 2.500, 1.300, 1.300, '#fff');
      if (scared || mood === 'uneasy' || mood === 'puzzled') { c.strokeStyle = '#a98a9a'; c.lineWidth = 2.600; c.beginPath(); c.moveTo(ex - 6 * s, ey - 13); c.lineTo(ex + 5 * s, ey - (scared ? 9 : 11.500)); c.stroke(); }
    }
    // helmet
    c.beginPath(); c.moveTo(-20, -95); c.bezierCurveTo(-20, -120, 20, -120, 20, -95); c.closePath(); c.fillStyle = '#ff5f6d'; c.fill(); c.save(); c.clip(); c.fillStyle = '#ff8f94'; c.fillRect(-4, -122, 8, 30); c.fillStyle = 'rgba(80,0,50,.2)'; c.fillRect(10, -122, 14, 30); c.restore();
    rr(c, -23, -97.500, 46, 5.500, 2.700); c.fillStyle = '#d93a52'; c.fill(); E(0, -101, 6, 6, '#5a3a78'); E(0, -101, 4.200, 4.200, '#fff3b0');
    for (let i = 0; i < (mood === 'panic' ? 3 : mood === 'worry' ? 2 : mood === 'uneasy' ? 1 : 0); i++) { c.fillStyle = '#7fd8ff'; const s = i === 1 ? -1 : 1, d = (t * (mood === 'panic' ? 1.800 : 1) + i * .37) % 1, a = s * (27 + i * 2), h = d * 18 - i * 3; c.globalAlpha = 1 - d; c.beginPath(); c.moveTo(a, -98 + h); c.quadraticCurveTo(a + 5, -90 + h, a, -88 + h); c.quadraticCurveTo(a - 5, -90 + h, a, -98 + h); c.fill(); }
    if (mood === 'cold') { c.fillStyle = 'rgba(220,245,255,.5)'; const d = t * .8 % 1; c.globalAlpha = 1 - d; c.beginPath(); c.arc(18 + d * 14, -64 - d * 8, 3 + d * 6, 0, 7); c.fill(); }
    c.restore();
  }
  LL.art = { BREAKS, cracks, shard, text, svg, widthOf, tile, tileURL, drawTile, tick, backdrop, shaft, billy, colorOf, star, flake, rr };
})();
