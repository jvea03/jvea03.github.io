/* Monster Dominoes Pop: everything drawn. All by code, no picture files.
   Monsters are drawn in a box 100 wide with 0,0 in the middle, then scaled to the square. */
(function () {
  'use strict';
  const INK = '#2a1746', TAU = Math.PI * 2;
  const KIND = [null,
    { name: 'Blorp', body: '#5edb4f', dark: '#34ab3c', pale: '#d9f7c4', says: ['Zzz... oh. Hi.', 'I am mostly pudding.', 'Is it nap time yet?', 'Blorp.'] },
    { name: 'Fuzzbert', body: '#ffb01c', dark: '#ec7f0a', pale: '#ffeab0', says: ['HI HI HI HI!', 'I had nine sugars!', 'Again! Do it again!', 'Boing!'] },
    { name: 'Grumbles', body: '#9560f5', dark: '#6a35cf', pale: '#e4d6ff', says: ['Hmph.', 'I am not smiling. It is gas.', 'Do not touch the horns.', 'Fine. One hug.'] },
    { name: 'Peepers', body: '#2db9f7', dark: '#0f86cf', pale: '#c8efff', says: ['Did you see that? I saw it three times.', 'What was that noise?', 'I spy... everything.', 'Eep!'] },
    { name: 'Lady Chomp', body: '#ff5f9e', dark: '#d62f78', pale: '#ffd3e4', says: ['Charmed, darling.', 'I only bite on weekends.', 'Mind the bow.', 'Do I smell cake?'] }
  ];
  const EGG = 6, THICK = 7;

  /* ---- small helpers ---- */
  const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
  const oval = (g, x, y, a, b, rot) => { g.beginPath(); g.ellipse(x, y, a, b, rot || 0, 0, TAU); };
  function box(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function paint(g, fill, line) { if (fill) { g.fillStyle = fill; g.fill(); } if (line !== 0) { g.strokeStyle = INK; g.lineWidth = line || 5; g.stroke(); } }
  const stroke = (g, w, col) => { g.lineWidth = w; g.strokeStyle = col || INK; g.stroke(); };
  /* shade the lower right of the shape that is the current path, then ink it */
  function body(g, path, k) {
    path(); g.fillStyle = k.dark; g.fill();
    g.save(); g.clip(); g.translate(-5, -7); path(); g.fillStyle = k.body; g.fill(); g.restore();
    path(); stroke(g, 5);
  }
  const shine = (g, x, y, a, b, rot) => { oval(g, x, y, a, b, rot); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); };

  function eye(g, x, y, r, m, o) {
    o = o || {};
    const shut = m.mood === 'sleep' || m.blink > .5 || (o.wink && m.wink > .5);
    if (o.ball && (shut || m.mood === 'happy')) { circle(g, x, y, r); paint(g, o.ball, 4.5); r *= .72; }
    if (m.mood === 'happy' && !o.always) {
      g.beginPath(); g.arc(x, y + r * .45, r * .8, Math.PI * 1.12, Math.PI * 1.88); stroke(g, 5.5); lashes(g, x, y - r * .2, r, o); return;
    }
    if (shut) {
      g.beginPath(); g.arc(x, y - r * .25, r * .8, Math.PI * .12, Math.PI * .88); stroke(g, 5); lashes(g, x, y, r * .8, o, 1); return;
    }
    const big = m.mood === 'wow' || m.mood === 'worry' ? 1.12 : 1, R = r * big;
    circle(g, x, y, R); g.fillStyle = '#fff'; g.fill();
    g.save(); g.clip();
    const pr = R * (m.mood === 'wow' ? .4 : .56), px = x + (m.lx || 0) * R * .42, py = y + (m.ly || 0) * R * .42;
    circle(g, px, py, pr); g.fillStyle = INK; g.fill();
    circle(g, px - pr * .35, py - pr * .4, pr * .36); g.fillStyle = '#fff'; g.fill();
    const lid = m.mood === 'wow' || m.mood === 'worry' ? 0 : (o.lid || 0);
    if (lid) { g.fillStyle = o.skin; g.fillRect(x - R - 2, y - R - 2, R * 2 + 4, R * 2 * lid + 2); g.beginPath(); g.moveTo(x - R, y - R + R * 2 * lid); g.lineTo(x + R, y - R + R * 2 * lid); stroke(g, 4); }
    g.restore();
    circle(g, x, y, R); stroke(g, 4.5); lashes(g, x, y, R, o);
  }
  function lashes(g, x, y, r, o, down) {
    if (!o.lash) return;
    g.beginPath();
    for (const a of [.1, .5, .9]) { const q = (o.lash > 0 ? -a : Math.PI + a) * (down ? -1 : 1); g.moveTo(x + Math.cos(q) * r, y + Math.sin(q) * r); g.lineTo(x + Math.cos(q) * (r + 6), y + Math.sin(q) * (r + 6)); }
    stroke(g, 4);
  }
  function mouth(g, x, y, w, m, o) {
    o = o || {}; const mood = m.mood;
    if (mood === 'happy') {
      const open = () => { g.beginPath(); g.moveTo(x - w, y - 4); g.quadraticCurveTo(x, y + 1, x + w, y - 4); g.quadraticCurveTo(x + w * .8, y + w * 1.15, x, y + w * 1.15); g.quadraticCurveTo(x - w * .8, y + w * 1.15, x - w, y - 4); g.closePath(); }; open();
      g.fillStyle = '#7b1238'; g.fill(); g.save(); g.clip(); oval(g, x, y + w * 1.05, w * .62, w * .5); g.fillStyle = '#ff7d97'; g.fill();
      if (o.teeth) { g.fillStyle = '#fff'; g.fillRect(x - w, y - 6, w * 2, 8); }
      g.restore(); open(); stroke(g, 4.5);
    } else if (mood === 'wow') { oval(g, x, y + 3, w * .38, w * .5); paint(g, '#7b1238', 4); }
    else if (mood === 'worry') { g.beginPath(); g.moveTo(x - w * .8, y + 3); for (let i = 1; i <= 4; i++) g.quadraticCurveTo(x - w * .8 + (i - .5) * w * .4, y + (i % 2 ? -5 : 11), x - w * .8 + i * w * .4, y + 3); stroke(g, 4.5); }
    else if (mood === 'sleep') { oval(g, x, y + 2, w * .2 + Math.sin(m.t * 2) * 1.2, w * .22); paint(g, '#7b1238', 3.5); }
    else if (o.grump && mood !== 'smile') { g.beginPath(); g.moveTo(x - w, y + 5); g.quadraticCurveTo(x, y - 6, x + w, y + 5); stroke(g, 5); fangs(g, x, y + 1, w * .62, -1); }
    else if (o.teeth) {
      g.beginPath(); g.moveTo(x - w, y - 3); g.quadraticCurveTo(x, y + 3, x + w, y - 3); g.quadraticCurveTo(x, y + w * 1.15, x - w, y - 3); g.closePath(); g.fillStyle = '#fff'; g.fill();
      g.save(); g.clip(); g.beginPath(); for (const i of [-.45, 0, .45]) { g.moveTo(x + i * w, y - 8); g.lineTo(x + i * w, y + 20); } stroke(g, 2.5); g.restore();
      g.beginPath(); g.moveTo(x - w, y - 3); g.quadraticCurveTo(x, y + 3, x + w, y - 3); g.quadraticCurveTo(x, y + w * 1.15, x - w, y - 3); g.closePath(); stroke(g, 4);
    } else {
      const deep = mood === 'smile' ? 11 : 6; g.beginPath(); g.moveTo(x - w * .85, y - 1); g.quadraticCurveTo(x, y + deep, x + w * .85, y - 1); stroke(g, 5);
      if (o.fang) fangs(g, x + w * .3, y + 3, 0, 1);
      if (o.grump) fangs(g, x, y + 3, w * .5, -1);
    }
  }
  function fangs(g, x, y, gap, dir) {
    for (const s of gap ? [-1, 1] : [1]) { g.beginPath(); g.moveTo(x + s * gap - 4.5, y); g.lineTo(x + s * gap, y + dir * 11); g.lineTo(x + s * gap + 4.5, y); g.closePath(); paint(g, '#fff', 3); }
  }
  const blush = (g, x, y, gap, col) => { g.fillStyle = col; oval(g, x - gap, y, 6, 4); g.fill(); oval(g, x + gap, y, 6, 4); g.fill(); };

  /* ---- the cast ---- */
  const DRAW = {
    1(g, m, k) {                                   // Blorp: a sleepy gumdrop with one eye
      const w = Math.sin(m.t * 1.7) * 2;
      body(g, () => {
        g.beginPath(); g.moveTo(-38, 26); g.bezierCurveTo(-37, -8, -27, -28, -9 + w, -33);
        g.quadraticCurveTo(-3 + w, -46, 9 + w * 1.6, -43); g.quadraticCurveTo(5 + w, -37, 11 + w, -32);
        g.bezierCurveTo(28, -26, 37, -6, 38, 26); g.quadraticCurveTo(37, 40, 26, 37); g.quadraticCurveTo(19, 32, 12, 37); g.quadraticCurveTo(0, 44, -11, 37); g.quadraticCurveTo(-18, 32, -25, 37); g.quadraticCurveTo(-37, 40, -38, 26); g.closePath();
      }, k);
      shine(g, -22, -12, 4, 9, .5); blush(g, 0, 15, 25, '#2f9f4299');
      eye(g, 0, -7, 17, m, { lid: .38, skin: k.body }); mouth(g, 0, 20, 12, m);
    },
    2(g, m, k) {                                   // Fuzzbert: a spiky ball of sugar
      const n = 13;
      g.beginPath(); g.moveTo(-14, 34); g.lineTo(-15, 43); g.moveTo(14, 34); g.lineTo(15, 43); stroke(g, 11); g.beginPath(); g.moveTo(-14, 34); g.lineTo(-15, 42); g.moveTo(14, 34); g.lineTo(15, 42); stroke(g, 4, k.dark);
      body(g, () => {
        g.beginPath();
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU - Math.PI / 2, b = a + TAU / n / 2, c = a + TAU / n, wob = 42 + Math.sin(m.t * 7 + i * 2.1) * 1.4;
          if (!i) g.moveTo(Math.cos(a - TAU / n / 2) * 30, Math.sin(a - TAU / n / 2) * 30);
          g.quadraticCurveTo(Math.cos(a - .1) * 36, Math.sin(a - .1) * 36, Math.cos(a) * wob, Math.sin(a) * wob); g.quadraticCurveTo(Math.cos(a + .1) * 36, Math.sin(a + .1) * 36, Math.cos(b) * 30, Math.sin(b) * 30);
        }
        g.closePath();
      }, k);
      eye(g, -11, -8, 11.5, m); eye(g, 12, -9, 13, m); mouth(g, 0, 12, 17, m, { teeth: 1 });
    },
    3(g, m, k) {                                   // Grumbles: a horned block
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 15, -24); g.quadraticCurveTo(s * 22, -31, s * 27, -44); g.quadraticCurveTo(s * 42, -34, s * 35, -14); g.closePath(); paint(g, '#fff0c2', 5); g.beginPath(); g.moveTo(s * 24, -32); g.lineTo(s * 36, -27); stroke(g, 3.5, '#d9a860'); }
      body(g, () => box(g, -37, -26, 74, 65, 19), k);
      g.fillStyle = k.dark; for (const [x, y] of [[-25, 28], [-17, 32], [26, 27]]) { circle(g, x, y, 3); g.fill(); }
      shine(g, -26, -12, 4, 8, .3);
      eye(g, -14, 3, 10.5, m, { lid: m.mood === 'smile' ? 0 : .3, skin: k.body }); eye(g, 14, 3, 10.5, m, { lid: m.mood === 'smile' ? 0 : .3, skin: k.body });
      if (m.mood === 'idle') { g.beginPath(); g.moveTo(-26, -14); g.quadraticCurveTo(0, -3, 26, -14); stroke(g, 8); }
      else { const up = m.mood === 'sleep' ? 2 : m.mood === 'smile' ? 0 : -1; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 7, -13 + up); g.quadraticCurveTo(s * 15, -18 + up, s * 23, -13 + up); stroke(g, 5.5); } }
      mouth(g, 0, 23, 15, m, { grump: 1 });
    },
    4(g, m, k) {                                   // Peepers: three eyes on stalks, all of them worried
      const tops = [[-27, -21, 0], [0, -31, 1.3], [27, -21, 2.6]].map(([x, y, p]) => [x + Math.sin(m.t * 2.1 + p) * 2, y + Math.cos(m.t * 2.6 + p) * 2]);
      for (const [w, c] of [[14, INK], [6, k.body]]) { g.beginPath(); tops.forEach(([x, y], i) => { g.moveTo((i - 1) * 14, 14); g.quadraticCurveTo((i - 1) * 24, 2, x, y); }); stroke(g, w, c); }
      body(g, () => { g.beginPath(); g.moveTo(-40, 24); g.bezierCurveTo(-40, -2, -20, -5, 0, -5); g.bezierCurveTo(20, -5, 40, -2, 40, 24); g.quadraticCurveTo(41, 41, 28, 39); g.lineTo(-28, 39); g.quadraticCurveTo(-41, 41, -40, 24); g.closePath(); }, k);
      g.fillStyle = k.pale; oval(g, 0, 32, 20, 6); g.globalAlpha *= .6; g.fill(); g.globalAlpha /= .6;
      shine(g, -27, 12, 4, 7, .6); blush(g, 0, 20, 24, '#0f86cf99');
      tops.forEach(([x, y], i) => eye(g, x, y, i === 1 ? 13 : 11.5, i === 1 ? m : { ...m, lx: (m.lx || 0) * (m.mood === 'idle' ? (i ? -.6 : 1) : 1) }, { ball: k.body }));
      mouth(g, 0, 16, 11, m);
    },
    5(g, m, k) {                                   // Lady Chomp: bat wings, a bow and one good fang
      const f = Math.sin(m.t * (m.mood === 'happy' ? 16 : 2.4)) * 4;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 20, 2); g.quadraticCurveTo(s * 32, -16, s * 46, -12 - f); g.quadraticCurveTo(s * 42, -2, s * 45, 9 - f); g.quadraticCurveTo(s * 37, 7, s * 35, 17); g.quadraticCurveTo(s * 28, 14, s * 20, 18); g.closePath(); paint(g, k.dark, 4.5); }
      body(g, () => { g.beginPath(); g.moveTo(0, -30); g.bezierCurveTo(26, -32, 29, -8, 30, 8); g.bezierCurveTo(33, 30, 22, 41, 0, 41); g.bezierCurveTo(-22, 41, -33, 30, -30, 8); g.bezierCurveTo(-29, -8, -26, -32, 0, -30); g.closePath(); }, k);
      g.fillStyle = k.pale; oval(g, 0, 32, 14, 7); g.globalAlpha *= .7; g.fill(); g.globalAlpha /= .7;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -31); g.quadraticCurveTo(s * 13, -46, s * 22, -42); g.quadraticCurveTo(s * 25, -31, s * 21, -22); g.quadraticCurveTo(s * 12, -21, 0, -31); g.closePath(); paint(g, '#ffe14a', 4.5); }
      circle(g, 0, -31, 6); paint(g, '#fff3a8', 4);
      eye(g, -12, -4, 10.5, m, { lash: -1, wink: 1 }); eye(g, 12, -4, 10.5, m, { lash: 1 });
      blush(g, 0, 11, 20, '#d62f7888'); mouth(g, 0, 16, 12, m, { fang: 1 });
    }
  };
  function egg(g, m, thick) {
    const a = thick ? '#5c6488' : '#c9c6dc', b = thick ? '#3f4568' : '#a19cc0';
    const path = () => { g.beginPath(); g.moveTo(0, -38); g.bezierCurveTo(22, -38, 33, -4, 33, 11); g.bezierCurveTo(33, 30, 18, 39, 0, 39); g.bezierCurveTo(-18, 39, -33, 30, -33, 11); g.bezierCurveTo(-33, -4, -22, -38, 0, -38); g.closePath(); };
    body(g, path, { body: a, dark: b });
    if (thick) {
      g.save(); path(); g.clip(); g.beginPath(); g.moveTo(-40, 6); g.quadraticCurveTo(0, 20, 40, 6); stroke(g, 20); g.beginPath(); g.moveTo(-40, 6); g.quadraticCurveTo(0, 20, 40, 6); stroke(g, 11, '#ff9d2e'); g.restore();
      for (const x of [-20, 0, 20]) { circle(g, x, 13 - Math.abs(x) * .16, 3); g.fillStyle = INK; g.fill(); }
      path(); stroke(g, 5); shine(g, -14, -15, 4, 9, .5);
    } else {
      g.fillStyle = b; for (const [x, y, r] of [[-17, -8, 4], [16, 22, 5], [-12, 24, 3], [19, 0, 3]]) { circle(g, x, y, r); g.fill(); }
      const peek = Math.sin(m.t * .8 + (m.seed || 0)) > .55 && m.mood !== 'sleep';     // somebody is in there
      if (peek) { g.beginPath(); g.moveTo(-19, 4); g.lineTo(-8, -4); g.lineTo(2, 3); g.lineTo(12, -4); g.lineTo(20, 5); g.lineTo(10, 13); g.lineTo(-2, 9); g.lineTo(-11, 14); g.closePath(); paint(g, INK, 3); g.fillStyle = '#fff36b'; const lx = (m.lx || 0) * 2; circle(g, -7 + lx, 5, 3.6); g.fill(); circle(g, 8 + lx, 5, 3.6); g.fill(); }
      else { g.beginPath(); g.moveTo(-20, 3); g.lineTo(-9, -4); g.lineTo(1, 6); g.lineTo(11, -3); g.lineTo(20, 6); stroke(g, 4); }
      shine(g, -13, -21, 4, 8, .5);
    }
  }
  function monster(g, kind, x, y, size, m) {
    const s = size / 100; g.save(); g.translate(x, y); g.lineCap = g.lineJoin = 'round';
    g.scale(s, s); g.translate(0, 38 - (m.hop || 0)); if (m.tilt) g.rotate(m.tilt);
    const q = m.sq || 0; g.scale(1 + q, 1 - q); g.translate(0, -38);
    if (kind >= EGG) egg(g, m, kind === THICK); else DRAW[kind](g, m, KIND[kind]);
    g.restore();
  }

  /* ---- dominoes. x, y is the middle of the first square; the second is dx, dy squares away (0, 0 for a lone half) ---- */
  function tile(g, x, y, size, dx, dy, kinds, o) {
    o = o || {}; const p = size * .035, d = size * .075, L = Math.max(1.6, size * .045), R = size * .2;
    const x0 = Math.min(x, x + dx * size) - size / 2 + p, y0 = Math.min(y, y + dy * size) - size / 2 + p, w = size * (1 + Math.abs(dx)) - p * 2, h = size * (1 + Math.abs(dy)) - p * 2;
    box(g, x0, y0, w, h, R); g.fillStyle = '#e0bd84'; g.fill();
    box(g, x0, y0, w, h - d, R); g.fillStyle = o.back ? '#ff5a5f' : '#fff8e6'; g.fill();
    const mid = [[x, y], [x + dx * size, y + dy * size]];
    if (o.back) { g.fillStyle = '#ffd84a'; for (let i = 0; i < (dx || dy ? 2 : 1); i++) { circle(g, mid[i][0], mid[i][1] - d / 2, size * .16); g.fill(); } }
    else for (let i = 0; i < (dx || dy ? 2 : 1); i++) { box(g, mid[i][0] - size * .4, mid[i][1] - size * .4 - d * .3, size * .8, size * .8 - d * .4, size * .15); g.fillStyle = kinds[i] < EGG ? KIND[kinds[i]].pale : '#e9e4ee'; g.fill(); }
    box(g, x0, y0, w, h, R); stroke(g, L);
    if (dx || dy) {
      const cx = x + dx * size / 2, cy = y + dy * size / 2; g.lineCap = 'round'; g.beginPath();
      if (dx) { g.moveTo(cx, y0 + size * .14); g.lineTo(cx, y0 + h - size * .2); } else { g.moveTo(x0 + size * .14, cy); g.lineTo(x0 + w - size * .14, cy); }
      stroke(g, L * .8, '#c9a466'); circle(g, cx, cy, size * .055); g.fillStyle = '#ffc93c'; g.fill(); stroke(g, L * .7);
    }
  }

  /* ---- the board: a red toy box with a scooped-out tray ---- */
  function board(g, W, pad, cell) {
    const r = W * .055;
    box(g, 3, 8, W - 6, W - 9, r); g.fillStyle = INK; g.fill();
    box(g, 3, 3, W - 6, W - 10, r); g.fillStyle = '#ff4e55'; g.fill(); stroke(g, 5);
    g.save(); box(g, 3, 3, W - 6, W - 10, r); g.clip();
    g.beginPath(); g.moveTo(r, 8.5); g.lineTo(W - r, 8.5); stroke(g, 4, '#ff9a8f');
    g.restore();
    const n = 7, inner = cell * n;
    box(g, pad - 5, pad - 5, inner + 10, inner + 10, cell * .24); g.fillStyle = '#0d3b50'; g.fill(); stroke(g, 4);
    for (let i = 0; i < n * n; i++) {
      const x = pad + (i % n) * cell, y = pad + Math.floor(i / n) * cell, q = cell * .045;
      box(g, x + q, y + q, cell - q * 2, cell - q * 2, cell * .18); g.fillStyle = '#0a3044'; g.fill();
      box(g, x + q, y + q + cell * .05, cell - q * 2, cell - q * 2 - cell * .05, cell * .18); g.fillStyle = (i % 2) ? '#1b6279' : '#23728a'; g.fill();
      g.fillStyle = 'rgba(255,255,255,.09)'; circle(g, x + cell / 2, y + cell / 2 + cell * .02, cell * .1); g.fill();
    }
    const dot = Math.min(pad * .17, 5);                       // brass studs round the rim
    if (pad > 13) for (let i = 0; i <= 8; i++) for (const [x, y] of [[pad + i * inner / 8, pad * .46], [pad + i * inner / 8, W - pad * .5 - 2], [pad * .46, pad + i * inner / 8], [W - pad * .46, pad + i * inner / 8]]) { circle(g, x, y, dot); g.fillStyle = '#ffd84a'; g.fill(); stroke(g, 1.8); }
  }

  /* ---- title lettering, drawn so every phone shows the same letters ---- */
  const GLYPH = {
    M: [[-26, 28, -26, -28, 0, 8, 26, -28, 26, 28]], N: [[-22, 28, -22, -28, 22, 28, 22, -28]], T: [[-25, -27, 25, -27], [0, -27, 0, 28]],
    E: [[22, -28, -19, -28, -19, 28, 22, 28], [-19, 0, 15, 0]], D: 0, O: 0, S: 0, R: 0, I: [[0, -28, 0, 28]], '!': [[0, -28, 0, 6], [0, 27, 0, 27.1]]
  };
  function letter(g, ch, x, y, size, col) {
    const s = size / 100; g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = g.lineJoin = 'round'; g.beginPath();
    if (GLYPH[ch]) for (const p of GLYPH[ch]) for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]);
    else if (ch === 'O') g.ellipse(0, 0, 26, 28, 0, 0, TAU);
    else if (ch === 'D') { g.moveTo(-21, -28); g.lineTo(-4, -28); g.bezierCurveTo(34, -28, 34, 28, -4, 28); g.lineTo(-21, 28); g.closePath(); }
    else if (ch === 'S') { g.moveTo(21, -20); g.bezierCurveTo(10, -33, -22, -32, -21, -13); g.bezierCurveTo(-20, 4, 23, -3, 22, 14); g.bezierCurveTo(21, 33, -13, 32, -23, 19); }
    else if (ch === 'R') { g.moveTo(-20, 28); g.lineTo(-20, -28); g.lineTo(4, -28); g.bezierCurveTo(28, -28, 28, 4, 4, 4); g.lineTo(-20, 4); g.moveTo(3, 4); g.lineTo(23, 28); }
    else if (ch === 'P') { g.moveTo(-19, 28); g.lineTo(-19, -28); g.lineTo(4, -28); g.bezierCurveTo(29, -28, 29, 7, 4, 7); g.lineTo(-19, 7); }
    stroke(g, 27, INK); stroke(g, 16, col); g.restore();
  }
  /* the POP! burst: s is the size of a title square, t is time so it can wobble */
  function pop(g, x, y, s, t) {
    g.save(); g.translate(x, y); g.rotate(-.045 + Math.sin(t * 2) * .012); g.lineJoin = 'round';
    for (const [k, dy, col] of [[1, .09, INK], [1, 0, '#ff4e55'], [.8, 0, '#ff8a5c']]) {
      g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + .13, d = i % 2 ? .77 : 1 + (i % 4 ? .07 : -.03) + Math.sin(t * 3 + i) * .015; g.lineTo(Math.cos(a) * d * 2.45 * s * k, Math.sin(a) * d * 1.02 * s * k + dy * s); }
      g.closePath(); g.fillStyle = col; g.fill(); if (k === 1) stroke(g, s * .1);
    }
    const L = s * 1.14; [...'POP!'].forEach((ch, i) => letter(g, ch, [-1.14, -.33, .47, 1.1][i] * L, (Math.sin(t * 4 - i * .7) * .035 + (i % 2 ? -.04 : .02)) * L, L * (ch === 'O' ? 1.06 : 1), ch === '!' ? '#fff' : '#ffd23f'));
    g.restore();
  }
  /* MONSTER and a monster make eight halves, and so does DOMINOES */
  function title(g, W, mon) {
    const s = W / 8.5, y1 = s * .72, y2 = s * 1.88, tilt = [-.05, .035, -.03, .05], cols = [5, 2, 1, 4, 3];
    const rows = [['MO', 'NS', 'TE', 'R*'], ['DO', 'MI', 'NO', 'ES']];
    rows.forEach((row, ri) => row.forEach((pair, i) => {
      g.save(); g.translate(s * (1.25 + i * 2) + (ri ? s * .14 : -s * .14), (ri ? y2 : y1) + (i % 2 ? s * .05 : -s * .03)); g.rotate(tilt[(i + ri * 2) % 4]);
      tile(g, -s * .49, 0, s * .98, 1, 0, [cols[(i * 2 + ri * 3) % 5], cols[(i * 2 + 1 + ri * 3) % 5]]);
      [...pair].forEach((ch, h) => { const x = (h ? .49 : -.49) * s, k = cols[(i * 2 + h + ri * 3) % 5]; if (ch === '*') monster(g, k, x, -s * .03, s * .84, mon); else letter(g, ch, x, -s * .04, s * .8, KIND[k].body); });
      g.restore();
    }));
  }

  window.Art = { INK, KIND, EGG, THICK, monster, tile, board, title, pop, letter, box, circle, paint, stroke };
})();
