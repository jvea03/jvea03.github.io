// Every picture in the game, drawn in code. Each figure stands on 0,0 and is about 100 units tall. Foxes face left.
window.Art = (() => {
  const INK = '#2b1a12', TAU = Math.PI * 2;
  let g; const at = c => { g = c; };
  function shape(fill, draw, line = 4) { g.beginPath(); draw(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } }
  const oval = (fill, x, y, a, b, r = 0, line) => shape(fill, () => g.ellipse(x, y, a, b, r, 0, TAU), line);
  const poly = (fill, p, line) => shape(fill, () => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }, line);
  const box = (fill, x, y, w, h, r = 4, line) => shape(fill, () => g.roundRect(x, y, w, h, r), line);
  const curve = (fill, d, line) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (line !== 0) { g.lineWidth = line || 4; g.strokeStyle = INK; g.stroke(p); } };
  function limb(color, pts, w = 9) { for (const [c, k] of [[INK, w + 7], [color, w]]) { g.beginPath(); g.moveTo(pts[0], pts[1]); if (pts.length === 6) g.quadraticCurveTo(...pts.slice(2)); else g.lineTo(pts[2], pts[3]); g.lineWidth = k; g.strokeStyle = c; g.stroke(); } }
  const put = (x, y, s, f, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, Math.abs(s)); f(); g.restore(); };
  function eye(x, y, r, look = -1, shut) { if (shut) { g.beginPath(); g.arc(x, y - r * .4, r, .2, Math.PI - .2); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); return; } oval('#fff', x, y, r, r * 1.15, 0, 3); g.fillStyle = INK; g.beginPath(); g.arc(x + look * r * .35, y + r * .1, r * .5, 0, TAU); g.fill(); }

  function egg(x, y, s = 1, r = 0, fill = '#fff3dc') { put(x, y, s, () => { curve(fill, 'M0 -17C9 -17 13 -4 13 3A13 13 0 0 1 -13 3C-13 -4 -9 -17 0 -17Z'); g.fillStyle = '#ffffffc0'; g.beginPath(); g.ellipse(-5, -3, 3, 5, .3, 0, TAU); g.fill(); }, r); }
  function splat(x, y, s) { put(x, y, s, () => { curve('#fffdf4', 'M-24 -4C-30 -18 -12 -26 -4 -18C4 -30 22 -22 20 -10C32 -6 26 10 17 9C18 22 8 24 6 12C0 20 -8 18 -9 10C-14 26 -24 18 -19 7C-28 8 -30 0 -24 -4Z', 3); oval('#ffbf1f', -1, -5, 9, 8, 0, 3); g.fillStyle = '#fff6'; g.beginPath(); g.arc(-4, -8, 2.5, 0, TAU); g.fill(); }); }

  // ---------- Dot, the hen ----------
  // o: { peck 0..1, crow 0..1, sad, t }
  function hen(o) {
    const p = o.peck || 0, c = o.crow || 0, b = Math.sin(o.t * 3) * 1.5;
    limb('#ff9d2e', [-10, -22, -12, -4], 5); limb('#ff9d2e', [12, -22, 14, -4], 5);
    curve(null, 'M-20 -2L-12 -5L-3 -2M6 -2L14 -5L23 -2', 5);
    g.save(); g.translate(0, b);
    curve('#e9dccb', 'M-36 -58C-66 -74 -70 -98 -58 -106C-56 -96 -50 -94 -46 -94C-50 -104 -44 -114 -34 -116C-34 -100 -24 -86 -14 -76Z');
    curve('#fffaf0', 'M-44 -52C-46 -84 -14 -80 2 -84C24 -92 42 -70 38 -46C34 -22 14 -14 -4 -14C-28 -14 -43 -28 -44 -52Z');
    put(-10, -48, 1, () => curve('#efe2d0', 'M-22 -6C-16 -18 12 -18 18 -4C16 10 4 8 2 12C-4 8 -8 14 -10 8C-18 10 -22 4 -22 -6Z'), c * -.9 + Math.sin(o.t * 30) * .12 * c);
    g.translate(20, -78); g.rotate(p * .75 - c * .45); g.translate(p * 8, 0);
    curve('#fffaf0', 'M-18 12C-20 -8 -16 -46 6 -48C28 -50 34 -30 28 -14C25 -4 24 6 24 14C12 24 -8 24 -18 12Z');
    g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(2, 13, 18, 10, 0, 0, TAU); g.fill();
    curve('#e5322d', 'M-10 -42C-20 -56 -8 -64 -2 -56C-4 -70 12 -72 13 -58C20 -68 32 -58 24 -44C14 -50 0 -50 -10 -42Z');
    if (c > .2) { curve('#a11f2a', 'M27 -26L48 -36L46 -8L26 -12Z'); curve('#ffa92e', 'M24 -28L52 -42L30 -20Z'); curve('#ffa92e', 'M24 -10L46 -2L28 -18Z'); }
    else curve('#ffa92e', 'M26 -28L50 -18L25 -10Z');
    curve('#e5322d', 'M24 -10C34 -8 32 10 25 9C18 8 19 -4 24 -10Z');
    eye(12, -25, 8, 1, o.sad || c > .2);
    g.lineWidth = 3.5; g.strokeStyle = '#1f6f8b'; g.beginPath(); g.arc(13, -24, 12.5, 0, TAU); g.moveTo(1, -26); g.lineTo(-14, -30); g.stroke();
    g.restore();
  }
  // The typewriter. `keys` is how far the carriage has moved, 0 to 1.
  function typewriter(o) {
    const k = (o.car || 0) * 26 - 13;
    put(k, 0, 1, () => { box('#fffdf4', -34, -112, 68, 52, 2); g.strokeStyle = '#2b1a1240'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(-24, -102 + i * 9); g.lineTo(i === 3 ? 2 : 24, -102 + i * 9); } g.stroke(); box('#3b2a24', -62, -72, 124, 15, 7); oval('#d9b36a', -66, -64, 7, 9); oval('#d9b36a', 66, -64, 7, 9); });
    curve('#1f7f86', 'M-58 -60L58 -60C66 -44 76 -24 82 0L-82 0C-76 -24 -66 -44 -58 -60Z');
    curve('#155f68', 'M-34 -56L34 -56L30 -42L-30 -42Z', 3); g.fillStyle = '#ffffff30'; g.beginPath(); g.roundRect(-64, -36, 6, 26, 3); g.fill();
    for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const hit = o.hit > 0 && (o.key % 21) === r * 7 + i; oval(hit ? '#ffc72e' : '#fff3dc', -48 + i * 15 + r * 3, -33 + r * 11 + (hit ? 3 : 0), 5.5, 4, 0, 2.5); }
  }
  function nest(n, t) {
    curve('#b9762e', 'M-52 -20C-40 -8 40 -8 52 -20L44 0C20 8 -20 8 -44 0Z');
    for (let i = 0; i < n; i++) egg([-28, 0, 28, -14, 15][i], [-24, -23, -24, -40, -40][i] + Math.sin(t * 2 + i) * .6, .92, [-.15, 0, .2, -.1, .15][i]);
    curve('#d9963f', 'M-56 -22C-30 -10 30 -10 56 -22C58 -8 44 6 0 7C-44 6 -58 -8 -56 -22Z');
    g.beginPath(); for (let i = 0; i < 9; i++) { g.moveTo(-46 + i * 11, -10 + (i % 3) * 3); g.lineTo(-36 + i * 10, -3 - (i % 2) * 8); } g.lineWidth = 3; g.strokeStyle = '#8f5a20'; g.stroke();
  }
  function dog(t, up) {
    const b = Math.sin(t * 1.6) * 2;
    curve('#c98a4b', 'M52 -10C74 -12 78 -26 70 -32C68 -22 58 -22 50 -22Z');
    curve('#d99a59', `M-30 0C-34 -30 0 ${-44 - b} 26 ${-38 - b}C54 -34 62 -12 58 0Z`); curve('#a96b34', `M4 ${-40 - b}C16 -28 32 -28 38 ${-35 - b}C28 ${-41 - b} 14 ${-43 - b} 4 ${-40 - b}Z`, 3);
    box('#f2d3a8', 20, -10, 30, 11, 6); curve('#f2d3a8', 'M-66 -2C-74 -12 -62 -20 -52 -20C-48 -34 -20 -36 -16 -16C-14 -4 -22 1 -34 1L-56 1C-62 1 -65 0 -66 -2Z');
    curve('#a96b34', 'M-26 -29C-12 -32 -4 -18 -8 -2C-16 4 -24 -6 -26 -29Z'); oval(INK, -64, -10, 6, 5, 0, 0); eye(-42, -17, 5, 0, !up);
  }

  // ---------- the thieves ----------
  const COAT = { fox: ['#ef7a24', '#fff1dc', '#5a2c18'], raccoon: ['#8c93a3', '#e3e6ec', '#3a3d4c'], badger: ['#5c5a68', '#f1ede4', '#33313d'] };
  function thief(kind, o) {
    const [coat, belly, dark] = COAT[kind], t = o.t * (o.run ? 22 : 7), a = Math.sin(t), b = Math.sin(t + Math.PI), hop = Math.abs(Math.cos(t)) * 4;
    limb(dark, [8, -24, 8 + b * 10, -14, 4 + b * 17, -5 - Math.max(0, -b) * 9], 8); limb(dark, [-6, -24, -6 + a * 10, -14, -10 + a * 17, -5 - Math.max(0, -a) * 9], 8);
    g.save(); g.translate(0, -hop);
    put(16, -32, 1, () => {
      curve(coat, 'M0 6C20 14 46 8 54 -22C58 -40 46 -50 40 -46C40 -30 26 -16 2 -14Z');
      if (kind === 'raccoon') { g.lineWidth = 7; g.strokeStyle = dark; g.beginPath(); g.moveTo(20, -9); g.lineTo(27, 5); g.moveTo(34, -20); g.lineTo(46, -6); g.moveTo(41, -35); g.lineTo(54, -28); g.stroke(); }
      else curve(kind === 'fox' ? '#fff1dc' : dark, 'M40 -46C46 -50 58 -40 54 -22C48 -28 44 -28 38 -30C40 -36 40 -40 40 -46Z');
    }, Math.sin(t * .5) * .12);
    curve(coat, 'M-22 -34C-24 -60 -14 -70 2 -70C20 -70 26 -48 24 -34C22 -18 10 -14 0 -14C-12 -14 -21 -20 -22 -34Z'); curve(belly, 'M-20 -36C-20 -54 -12 -58 -5 -56C2 -48 2 -26 -6 -18C-14 -18 -20 -24 -20 -36Z', 0);
    if (o.loot) { egg(-34, -44, 1); limb(coat, [2, -52, -20, -46], 8); } else { limb(coat, [2, -52, -8, -36, -22, -46 + a * 3], 8); limb(coat, [-6, -54, -22, -44, -30, -56 + b * 3], 8); }
    g.translate(-8, -78); g.rotate(o.egged ? Math.sin(o.t * 20) * .15 : Math.sin(t * .5) * .05);
    // ears, head, muzzle
    if (kind === 'fox') { poly(coat, [2, -14, 12, -42, 24, -8]); poly(dark, [9, -26, 13, -40, 18, -24], 0); poly(coat, [-20, -14, -14, -42, 2, -18]); poly(dark, [-16, -28, -13.5, -40, -7, -28], 0); }
    else { oval(coat, 15, -19, 9, 10); oval(dark, 15, -18, 4, 5, 0, 0); oval(coat, -13, -21, 9, 10); oval(dark, -13, -20, 4, 5, 0, 0); }
    curve(coat, 'M-22 -12C-14 -28 18 -28 26 -8C32 4 24 14 12 16C-2 20 -14 16 -22 10C-32 8 -44 6 -46 2C-46 -4 -32 -4 -22 -12Z');
    curve(belly, 'M-46 2C-34 0 -26 0 -18 4C-8 10 4 10 14 15C0 20 -14 16 -22 10C-32 8 -44 6 -46 2Z', 0);
    if (kind === 'raccoon') curve(dark, 'M-26 -8C-14 -16 8 -16 18 -6C10 4 -14 4 -24 -1Z', 0);
    if (kind === 'badger') { curve('#f1ede4', 'M-24 -10C-12 -24 6 -26 14 -22C6 -14 -10 -8 -30 -3Z', 0); }
    curve(null, 'M-22 -12C-14 -28 18 -28 26 -8C32 4 24 14 12 16C-2 20 -14 16 -22 10C-32 8 -44 6 -46 2C-46 -4 -32 -4 -22 -12Z');
    oval(INK, -45, -1, 5, 4.5, 0, 0);
    if (o.egged) { splat(-8, -6, 1); } else {
      eye(-17, -7, 6.5); eye(2, -7, 7);
      g.lineWidth = 4; g.strokeStyle = INK; g.beginPath(); g.moveTo(-24, -17); g.lineTo(-12, -13); g.moveTo(-5, -14); g.lineTo(9, -18); g.stroke();
      if (o.look === 1) disguiseComb(); else if (o.look === 2) bucket(); else if (o.look === 3) moustache(); else if (o.look === 4) pot();
      if (kind === 'badger' && o.look !== 2) bucket();
    }
    g.restore();
  }
  // Nobody is fooled.
  function disguiseComb() { curve('#ff5f6d', 'M-14 -22C-24 -34 -16 -44 -9 -36C-12 -50 2 -52 3 -38C8 -48 20 -42 14 -24Z'); }
  function bucket() { poly('#aebcc6', [-20, -18, -14, -48, 16, -48, 22, -16]); g.strokeStyle = '#ffffffa0'; g.lineWidth = 4; g.beginPath(); g.moveTo(-10, -42); g.lineTo(-13, -24); g.stroke(); box('#8b9aa6', -25, -21, 52, 7, 3); }
  function moustache() { curve('#3a2418', 'M-34 3C-24 -4 -16 6 -12 2C-6 -4 6 -2 10 6C2 14 -8 10 -13 7C-20 14 -32 12 -34 3Z', 0); g.lineWidth = 3.5; g.strokeStyle = '#111'; g.beginPath(); g.arc(-17, -7, 9, 0, TAU); g.moveTo(12, -7); g.arc(2, -7, 10, 0, TAU); g.stroke(); }
  function pot() { poly('#c8683a', [-14, -20, -18, -40, 18, -40, 14, -20]); box('#d87b4a', -21, -46, 42, 9, 3); curve('#4aa84c', 'M0 -46C-4 -58 -16 -58 -18 -66C-6 -68 0 -62 1 -54C4 -66 14 -70 20 -66C18 -56 6 -56 3 -46Z', 3); }

  const wheel = (x, y, r, a, c = '#3a3432', hub = '#ffc72e') => { oval(c, x, y, r, r); oval(hub, x, y, r * .5, r * .5, 0, 3); g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = 4; g.strokeStyle = INK; g.beginPath(); for (let i = 0; i < 3; i++) { g.rotate(TAU / 6); g.moveTo(-r * .45, 0); g.lineTo(r * .45, 0); } g.stroke(); g.restore(); };
  function tractor(o) {
    const j = Math.sin(o.t * 26) * 1.2, a = -o.t * 2; g.save(); g.translate(0, j);
    for (let i = 0; i < 3; i++) { const q = (o.t * .8 + i / 3) % 1; g.globalAlpha = .55 * (1 - q); g.fillStyle = '#5a5148'; g.beginPath(); g.arc(-34 + q * 26, -100 - q * 46, 6 + q * 15, 0, TAU); g.fill(); g.globalAlpha = 1; }
    box('#4a4340', -39, -98, 9, 34, 2); put(26, -46, .8, () => thief('fox', { t: 0, look: o.hurt ? 0 : 3, egged: o.hurt }));
    curve('#d8342c', 'M-74 -66L-8 -66L0 -44L44 -44C58 -44 62 -30 60 -18L-70 -18C-78 -30 -78 -54 -74 -66Z'); box('#8e1f22', -70, -56, 10, 30, 3, 3); g.fillStyle = '#ffd8a0'; g.beginPath(); g.roundRect(-52, -52, 36, 7, 3); g.fill();
    oval('#fff1b0', -76, -50, 6, 8, 0, 3); limb('#4a4340', [-10, -64, 4, -80], 3); g.restore();
    wheel(38, -30, 30, a); wheel(-52, -18, 18, a * 1.7); if (o.hurt) { splat(-30, -44, 1); splat(20, -62, .8); }
  }
  function trojan(o) {
    const a = -o.t * 1.5, r = Math.sin(o.t * 3) * .02; g.save(); g.rotate(r);
    put(54, -76, 1.1, () => { curve('#ef7a24', 'M-6 10C20 14 46 8 54 -22C58 -40 46 -50 40 -46C40 -30 26 -16 -4 -14Z'); curve('#fff1dc', 'M40 -46C46 -50 58 -40 54 -22C48 -28 44 -28 38 -30C40 -36 40 -40 40 -46Z'); }, Math.sin(o.t * 5) * .2);
    curve('#c98d4b', 'M-64 -20C-72 -60 -62 -74 -56 -96C-54 -124 -24 -130 -12 -108C-6 -84 8 -84 30 -88C48 -92 64 -104 70 -100C72 -70 72 -40 58 -20Z');
    g.save(); g.clip(new Path2D('M-64 -20C-72 -60 -62 -74 -56 -96C-54 -124 -24 -130 -12 -108C-6 -84 8 -84 30 -88C48 -92 64 -104 70 -100C72 -70 72 -40 58 -20Z')); g.lineWidth = 3; g.strokeStyle = '#8f5a2688'; g.beginPath(); for (let y = -108; y < -20; y += 15) { g.moveTo(-80, y); g.lineTo(80, y + 3); } for (const [x, y] of [[-30, -93], [10, -63], [40, -78], [-40, -48], [20, -33], [50, -48]]) { g.moveTo(x, y); g.lineTo(x, y + 15); } g.stroke(); g.restore();
    curve('#c4352f', 'M-54 -106C-60 -124 -46 -130 -42 -120C-42 -138 -26 -136 -26 -120C-18 -130 -8 -120 -14 -108C-24 -122 -44 -122 -54 -106Z'); poly('#e8a33a', [-58, -102, -86, -90, -60, -84]); oval('#fff', -40, -100, 9, 10, 0, 3); g.lineWidth = 4; g.beginPath(); g.strokeStyle = INK; g.moveTo(-45, -105); g.lineTo(-35, -95); g.moveTo(-35, -105); g.lineTo(-45, -95); g.stroke();
    box(INK, -22, -68, 58, 30, 4); eye(-6 + Math.sin(o.t) * 3, -53, 7, -1, o.hurt); eye(16 + Math.sin(o.t) * 3, -53, 7, -1, o.hurt); box('#e0a862', -26, -44, 66, 8, 3, 3);
    g.restore(); wheel(-40, -14, 17, a, '#8f5a26', '#e0a862'); wheel(36, -14, 17, a, '#8f5a26', '#e0a862'); if (o.hurt) { splat(-44, -76, 1); splat(28, -76, .9); }
  }
  function sheep(t) { limb(INK, [-10, -14, -10, -2], 1); limb(INK, [12, -14, 12, -2], 1); curve('#fffaf0', 'M-24 -18C-32 -28 -20 -38 -14 -34C-8 -44 6 -42 8 -36C18 -42 30 -32 25 -24C32 -14 18 -6 12 -11C4 -4 -8 -6 -11 -11C-18 -8 -28 -10 -24 -18Z'); oval('#4b3f47', -27, -26 + Math.sin(t) * 1.5, 8, 10, .2); }
  function pie(t) { g.save(); g.rotate(t * -5); oval('#c98a3c', 0, 0, 25, 25); oval('#fff6df', 0, 0, 18, 18, 0, 3); g.restore(); }
  function kernel() { curve('#ffcf33', 'M0 25C-22 22 -26 -8 -14 -22C-6 -28 6 -28 14 -22C26 -8 22 22 0 25Z'); curve('#fff0a8', 'M-9 -15C-3 -20 3 -20 9 -15C5 -10 -5 -10 -9 -15Z', 0); }

  // ---------- the farm, one look per level ----------
  // [sky top, sky bottom, far hills, near hills, field, field stripe, light, extra]
  const SKIES = [
    ['#ffb36b', '#ffe9b8', '#d99a6c', '#a5b45a', '#b9c763', '#a9b955', 'sun', 'flowers'], ['#63bdf0', '#d6f2ff', '#8fc79a', '#6bb35f', '#8ccb5e', '#7dbd52', 'sun', 'flowers'],
    ['#58b2ea', '#c9eeff', '#6fb38c', '#4e9a55', '#79b84f', '#6caa45', 'sun', 'hedge'], ['#f5c04e', '#fff1bd', '#d8a24a', '#c98f35', '#eccb62', '#dfb94d', 'sun', 'hay'],
    ['#e9784d', '#ffd293', '#a9605a', '#8a6a44', '#c79a55', '#b88a48', 'sun', 'hay'], ['#1d2350', '#5a5590', '#363c74', '#2c4a5e', '#3f6b5c', '#376052', 'moon', 'stars'],
    ['#7d99a0', '#cfdcd4', '#91aca6', '#6f9488', '#7f9d72', '#728f67', 'none', 'fog'], ['#c9733f', '#f6c987', '#96503f', '#74462f', '#b77b3f', '#a96f37', 'sun', 'hedge'],
    ['#141a42', '#3f4a8c', '#2a3468', '#26405c', '#33594f', '#2d5047', 'moon', 'sheep'], ['#4a1f4f', '#ff8a5c', '#6d2f52', '#4a2b45', '#7a5a48', '#6d4f40', 'sun', 'stars'],
  ];
  const DARK = [5, 8];
  function farm(c, W, H, n, s, top) {
    at(c); const [a, b, far, near, field, stripe, light, extra] = SKIES[n], rnd = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(n * 77 + 11);
    const sky = g.createLinearGradient(0, 0, 0, top); sky.addColorStop(0, a); sky.addColorStop(1, b); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    if (extra === 'stars' || extra === 'sheep') { g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { g.globalAlpha = .3 + rnd() * .7; g.beginPath(); g.arc(rnd() * W, rnd() * top * .8, 1 + rnd() * 1.4, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    if (light !== 'none') { g.fillStyle = light === 'moon' ? '#fff6d8' : '#fff3a6'; g.beginPath(); g.arc(W * .72, top * .5, 34 * s, 0, TAU); g.fill(); if (light === 'moon') { g.fillStyle = a; g.globalAlpha = .9; g.beginPath(); g.arc(W * .72 + 13 * s, top * .5 - 7 * s, 28 * s, 0, TAU); g.fill(); g.globalAlpha = 1; } }
    if (!DARK.includes(n)) { g.fillStyle = '#ffffffb0'; for (let i = 0; i < 4; i++) { const x = rnd() * W, y = top * (.12 + rnd() * .4), k = s * (.6 + rnd() * .6); g.beginPath(); g.roundRect(x - 50 * k, y - 9 * k, 100 * k, 18 * k, 9 * k); g.arc(x - 14 * k, y - 11 * k, 19 * k, 0, TAU); g.arc(x + 16 * k, y - 8 * k, 14 * k, 0, TAU); g.fill(); } }
    const hill = (color, y, h, f, p) => { g.fillStyle = color; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, y - (Math.sin(x / (f * s) + p) + 1) * h * s); g.lineTo(W, H); g.fill(); };
    hill(far, top - 14 * s, 34, 170, n); hill(near, top, 14, 110, n * 2 + 1);
    g.lineJoin = g.lineCap = 'round'; const line = 2.5;
    for (let i = 0; i < 7; i++) { const x = W * (.2 + rnd() * .8), k = s * (.5 + rnd() * .35); put(x, top + 2, k, () => { limb('#7a4e2c', [0, 0, 0, -34], 6); oval(near, 0, -56, 24, 30, 0, line + 1); g.fillStyle = '#ffffff22'; g.beginPath(); g.ellipse(-7, -66, 8, 11, 0, 0, TAU); g.fill(); }); }
    // barn
    put(96 * s, top + 16 * s, s * .95, () => { poly('#c23b32', [-80, 0, -80, -74, -52, -116, 0, -138, 52, -116, 80, -74, 80, 0]); g.lineWidth = 2; g.strokeStyle = '#8f2823'; g.beginPath(); for (let x = -64; x < 80; x += 16) { g.moveTo(x, -2); g.lineTo(x, -72); } g.stroke(); shape(null, () => { g.moveTo(-90, -68); g.lineTo(-56, -120); g.lineTo(0, -146); g.lineTo(56, -120); g.lineTo(90, -68); }, 13); g.lineWidth = 6; g.strokeStyle = '#fff1dc'; g.stroke(); box('#8f2823', -28, -58, 56, 58, 0); g.lineWidth = 5; g.strokeStyle = '#fff1dc'; g.strokeRect(-26, -56, 52, 54); g.beginPath(); g.moveTo(-26, -56); g.lineTo(26, -2); g.moveTo(26, -56); g.lineTo(-26, -2); g.stroke(); oval(DARK.includes(n) ? '#ffd66b' : '#5b1d1c', 0, -98, 12, 12); });
    // field with furrows, and the fence behind it
    g.fillStyle = field; g.fillRect(0, top, W, H - top); g.fillStyle = stripe;
    for (let i = 0, y = top + 10 * s; y < H; i++, y += (16 + i * 5) * s) { g.beginPath(); g.roundRect(-10, y, W + 20, (5 + i * 2) * s, 6); g.fill(); }
    g.save(); g.translate(0, top + 6 * s); for (let x = 190 * s; x < W + 40; x += 46 * s) { box('#fff1dc', x, -30 * s, 9 * s, 34 * s, 2, line); } box('#fff1dc', 186 * s, -23 * s, W, 6 * s, 2, line); box('#fff1dc', 186 * s, -11 * s, W, 6 * s, 2, line); g.restore();
    const low = () => top + 24 * s + rnd() * (H - top - 30 * s);
    if (extra === 'flowers') for (let i = 0; i < 26; i++) { const x = rnd() * W, y = low(); g.fillStyle = ['#fff', '#ff7e8a', '#ffd23f'][i % 3]; for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(x + Math.cos(j * 1.26) * 3.4 * s, y + Math.sin(j * 1.26) * 3.4 * s, 2.5 * s, 0, TAU); g.fill(); } }
    if (extra === 'hedge') for (let i = 0; i < 9; i++) put(W * (.24 + i * .09), top + 14 * s, s * .8, () => curve(near, 'M-34 0C-40 -18 -24 -28 -16 -24C-10 -36 12 -36 16 -24C28 -28 40 -14 34 0Z'));
    if (extra === 'hay') for (let i = 0; i < 4; i++) put(W * (.34 + i * .19), top + 20 * s, s * .85, () => { oval('#e8b843', 0, -22, 26, 24); g.lineWidth = 3; g.strokeStyle = '#a87a1e'; g.beginPath(); for (let r = 5; r < 20; r += 6) { g.moveTo(r, -22); g.arc(0, -22, r, 0, 5); } g.stroke(); });
  }
  function fog(c, W, top, s, t) { at(c); g.fillStyle = '#e8f0e8'; for (let i = 0; i < 6; i++) { g.globalAlpha = .28; g.beginPath(); g.ellipse(((i * .23 + t * .012 * (1 + i % 3)) % 1.4 - .2) * W, top + (i % 4) * 46 * s, 210 * s, 24 * s, 0, 0, TAU); g.fill(); } g.globalAlpha = 1; }

  return { INK, SKIES, at, put, egg, splat, hen, typewriter, nest, dog, thief, tractor, trojan, sheep, pie, kernel, farm, fog };
})();
