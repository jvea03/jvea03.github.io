'use strict';
// Gumboot Commandos: the pictures. Everything is drawn from shapes, then sampled down to hard pixels, so there are no image files.
const Art = (() => {
  const INK = '#14120f', S = 4, TAU = Math.PI * 2, { sin, cos, max, min, abs, floor, round, PI } = Math;
  const sheet = document.createElement('canvas'), sc = sheet.getContext('2d', { willReadFrequently: true });
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], memo = new Map();
  function tint(h, f) { const k = h + f; if (!memo.has(k)) memo.set(k, '#' + rgb(h).map((v, i) => round(f < 0 ? v * (1 + f) + [20, 18, 16][i] * -f * .5 : v + (255 - v) * f).toString(16).padStart(2, '0')).join('')); return memo.get(k); }
  // The war-worn look: colours are drained and pushed towards khaki, and paint, cloth and steel get blotches and scratches.
  const hash = (x, y) => { let n = x * 374761393 + y * 668265263 | 0; n = (n ^ n >>> 13) * 1274126177 | 0; return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const patch = (x, y, s) => { const a = floor(x / s), b = floor(y / s), u = x / s - a, v = y / s - b; return (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v) + (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v; };
  function wear(v, x, y, dirt = 1) {
    const l = v[0] * .3 + v[1] * .59 + v[2] * .11, dark = dirt && l > 48 ? (patch(x, y, 5) > .62 ? .8 : 1) * (hash(x, y) > .93 ? .74 : 1) : 1, k = (l < 60 ? .9 : 1.04) * dark;
    return [(l + (v[0] - l) * .66) * k * 1.02, (l + (v[1] - l) * .66) * k * .99, (l + (v[2] - l) * .6) * k * .9];
  }
  const CLEAN = /^(item|golden|pea|slug|ball|bubble|flame|boom|rkt|wave)/;   // shots, fire and pick-ups stay bright, so they can be read at a glance
  // Draws at four times the size and keeps one sample per pixel: hard edges, no blur.
  function pixel(w, h, draw, out, flash, look = wear) {
    const W = w * S, Hh = h * S; if (sheet.width < W || sheet.height < Hh) { sheet.width = max(sheet.width, W); sheet.height = max(sheet.height, Hh); }
    sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, W, Hh); sc.save(); sc.beginPath(); sc.rect(0, 0, W, Hh); sc.clip(); sc.scale(S, S); sc.lineJoin = sc.lineCap = 'round'; draw(sc); sc.restore();
    const a = sc.getImageData(0, 0, W, Hh).data, c = out || document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y * S + 2) * W + x * S + 2) * 4, o = (y * w + x) * 4; if (a[i + 3] > 127) { const v = flash ? [255, 244, 220] : look ? look([a[i], a[i + 1], a[i + 2]], x, y) : [a[i], a[i + 1], a[i + 2]]; d[o] = v[0]; d[o + 1] = v[1]; d[o + 2] = v[2]; d[o + 3] = 255; } }
    g.putImageData(im, 0, 0); return c;
  }
  const bank = new Map();
  // A cached sprite whose origin is (ox, oy).
  function spr(key, w, h, ox, oy, draw, flash) { const k = flash ? key + '!' : key; let s = bank.get(k); if (!s) { s = { c: pixel(w, h, c => { c.translate(ox, oy); draw(c); }, null, flash, CLEAN.test(key) ? null : wear), ox, oy }; bank.set(k, s); } return s; }
  function put(g, s, x, y, flip) { x = round(x); y = round(y); if (flip) { g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(s.c, -s.ox, -s.oy); g.restore(); } else g.drawImage(s.c, x - s.ox, y - s.oy); }

  // ---------- shapes: an ink edge, a flat colour, a dark lower right and a light upper left ----------
  function shape(c, col, path, o = {}) {
    c.beginPath(); path(c); if (o.ink !== 0) { c.strokeStyle = o.ink || INK; c.lineWidth = o.lw || 2; c.stroke(); } c.fillStyle = col; c.fill(); if (o.flat) return;
    const n = o.d || 1.6; c.save(); c.clip(); c.fillStyle = tint(col, -.26); c.beginPath(); c.rect(-400, -400, 900, 900); c.translate(-n, -n); path(c); c.fill('evenodd'); c.translate(n, n);
    c.fillStyle = tint(col, .3); c.beginPath(); c.rect(-400, -400, 900, 900); c.translate(n * .7, n * .7); path(c); c.fill('evenodd'); c.restore();
  }
  const oval = (x, y, rx, ry, r = 0) => c => { c.moveTo(x + rx * cos(r), y + rx * sin(r)); c.ellipse(x, y, rx, ry, r, 0, TAU); c.closePath(); };
  const slab = (x, y, w, h, r = 1) => c => c.roundRect(x, y, w, h, r);
  const poly = (...p) => c => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
  const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const limb = (c, col, w, ...p) => { line(c, INK, w + 2, ...p); line(c, col, w, ...p); };
  const dot = (c, col, x, y, r) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const bar = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

  // ---------- the commandos ----------
  const HERO = {
    duck: { fur: '#f0b92e', suit: '#66703a', boot: '#b5302c', hat: '#5b6636' },
    hog: { fur: '#dcb583', suit: '#75684a', boot: '#2f7f8c', hat: '#75684a' },
  };
  function boot(c, x, y, col, tip = 0) { c.save(); c.translate(x, y); c.rotate(tip); shape(c, col, poly(-3.5, -7.5, 3, -7.5, 3, -4, 7, -3, 7, 0, -3.5, 0)); bar(c, tint(col, .45), -3.5, -7.5, 6.5, 1.4); c.restore(); }
  function legs(c, pose, f, H, hip) {
    const pair = pose === 'run' ? [f, f + 4].map(k => { const a = k / 8 * TAU; return [cos(a) * 7.5, -max(0, -sin(a)) * 6, sin(a) < 0 ? .5 * cos(a) + .3 : 0]; }) : pose === 'air' ? [[-5, -3, .5], [4, -5, -.1]] : pose === 'duck' ? [[-7, 0, 0], [5, 0, 0]] : pose === 'kick' ? [[-3, 0, 0], [15, -10, -.5]] : [[-4, 0, 0], [4, 0, 0]];
    pair.forEach(([x, y, r], i) => { limb(c, tint(H.suit, i ? 0 : -.3), 3.4, i ? 1.5 : -1.5, hip, x * .55 + (pose === 'run' ? 1.5 : 0), (hip + y - 5) / 2, x - .5, y - 5); boot(c, x, y, i ? H.boot : tint(H.boot, -.22), r); });
  }
  const STEEL = '#565c64', DARK = '#363b41', WOOD = '#8a5228', OLIVE = '#5f6b3a', G1 = { lw: 1.5, d: .8 };
  function gun(c, k) {   // pointing right, the grip at 0, 0
    if (k === 'P') { shape(c, WOOD, poly(-1, -1, 3.5, -1, 2.5, 5, -2, 5), G1); shape(c, '#7d858e', slab(-2, -4.5, 14, 3.8, .5), G1); bar(c, DARK, 1, -2.2, 10, 1); line(c, INK, 1, 4, 0, 6, 1.5, 7, 0); }   // M1911
    if (k === 'H') { shape(c, DARK, poly(-14, -4, -6, -4, -6, 0, -14, 3), G1); shape(c, STEEL, slab(-7, -5, 15, 5, .5), G1); shape(c, OLIVE, slab(-2, 0, 8, 6.5, .5), G1); shape(c, DARK, slab(8, -4.5, 6, 4, .5), G1); shape(c, '#7d858e', slab(14, -3.8, 9, 2, 0), G1); line(c, DARK, 1.4, 16, -1, 14, 4); line(c, DARK, 1.4, 17, -1, 19, 4); for (let i = 0; i < 3; i++) bar(c, '#e0a93a', -1 + i * 2, -1, 1.2, 1.6); }   // M249
    if (k === 'S') { shape(c, WOOD, poly(-13, -2, -4, -4.5, -4, -.5, -12, 4), G1); shape(c, STEEL, slab(-4, -5, 9, 4.5, .5), G1); shape(c, '#7d858e', slab(5, -5, 17, 2, 0), G1); shape(c, WOOD, slab(8, -2.6, 8, 3.2, .5), G1); }   // M870
    if (k === 'R') { shape(c, STEEL, poly(-19, -8, -14, -6, -14, -2, -19, 0), G1); shape(c, STEEL, slab(-14, -6, 27, 4, .5), G1); shape(c, WOOD, slab(-7, -7, 11, 6, 1), G1); shape(c, DARK, slab(0, -1, 3, 5, .5), G1); shape(c, OLIVE, poly(13, -6, 17, -8.5, 26, -4, 17, .5, 13, -2), G1); }   // RPG-7
    if (k === 'F') { shape(c, DARK, slab(-5, -3.5, 20, 3, .5), G1); shape(c, STEEL, slab(1, -1, 3.5, 5, .5), G1); shape(c, STEEL, slab(14, -5, 6, 5.5, .5), G1); line(c, INK, 2, -5, -1, -12, 4); dot(c, '#ffb03a', 21, -2, 1.4); }   // M2 flamethrower
    if (k === 'A') { shape(c, WOOD, poly(-12, -2, -4, -4, -4, 0, -11, 3), G1); shape(c, DARK, slab(-4, -4.5, 10, 4, .5), G1); shape(c, DARK, poly(2, -1, 6, -1, 9, 5.5, 5.5, 7), G1); shape(c, WOOD, slab(6, -4.5, 6, 3.4, .5), G1); shape(c, '#7d858e', slab(12, -4, 8, 1.6, 0), G1); line(c, INK, 1.2, 18, -4, 18, -7); }   // AK-47
    if (k === 'K') { shape(c, DARK, slab(-4, -1.6, 7, 3.2, .5), G1); shape(c, '#aab2b8', poly(3, -2, 21, -3.5, 25, 0, 20, 2, 3, 1.6), G1); }   // machete
    if (k === 'G') { shape(c, WOOD, slab(-1.2, 0, 2.6, 9, .5), G1); shape(c, STEEL, slab(-3, -6, 6.2, 6.5, 1), G1); }   // stick grenade
  }
  function hero(p, o = {}) {
    const H = HERO[p.hero], pose = o.pose || (p.kick > 4 ? 'kick' : !p.on ? 'air' : p.duck ? 'duck' : abs(p.vx) > .3 ? 'run' : 'idle'), f = pose === 'run' ? floor(p.walk / 5.2) & 7 : 0, breath = pose === 'idle' ? floor((o.t || 0) / 26) & 1 : 0;
    const aim = pose === 'kick' ? 'f' : p.aim, kick = p.shot > 5 ? 1 : 0, toss = p.toss > 8 ? 1 : 0, happy = o.happy ? 1 : 0, key = ['h', p.hero, pose, f, breath, aim, kick, toss, p.gun, happy].join();
    return spr(key, 72, 72, 30, 62, c => {
      const low = pose === 'duck' ? 9 : 0, bob = pose === 'run' ? (f % 4 < 2 ? -1 : 0) : breath, hip = -11 + (low ? 5 : 0), y = low + bob; legs(c, pose, f, H, hip);
      c.save(); c.translate(pose === 'run' ? 1 : pose === 'kick' ? -3 : 0, y);
      if (p.hero === 'hog') for (let i = 0; i < 6; i++) shape(c, '#6d4a3a', poly(-3, -33 + i * 4, -13 + abs(i - 3), -32 + i * 4.4, -3, -27 + i * 4), { flat: 1 }); else shape(c, tint(H.fur, -.1), poly(-5, -14, -12, -17, -10, -10, -4, -9));
      if (p.gun === 'F') { shape(c, OLIVE, slab(-13, -24, 5, 14, 2), { d: 1 }); shape(c, OLIVE, slab(-9, -24, 5, 14, 2), { d: 1 }); } else shape(c, '#5c4a32', slab(-10, -22, 6, 11, 1));   // fuel tanks or a pack
      shape(c, H.suit, oval(0, -14.5, 6.5, 6.5)); line(c, '#3a3222', 2, -4, -19, 4, -11); line(c, '#3a3222', 2, -6, -11, 6, -11); for (const x of [-4, 0, 3]) bar(c, '#4a4228', x, -12.5, 2.4, 3);
      // head
      const look = aim === 'u' ? -2 : aim === 'd' ? 1.5 : 0; c.save(); c.translate(1, -24); c.rotate(look * .09);
      if (p.hero === 'duck') { shape(c, H.fur, oval(0, 0, 7.2, 7)); if (happy) { shape(c, '#ff8c2e', poly(4, -2, 14, -4, 7, 1)); shape(c, '#ff8c2e', poly(4, 1, 13, 5, 5, 4)); } else shape(c, '#ff8c2e', poly(4, -1.5, 14, 1, 13, 4, 4, 4)); }
      else { shape(c, H.fur, oval(1, 0, 7, 6.6)); shape(c, H.fur, poly(5, -2, 13, 1.5, 5, 5)); dot(c, INK, 13, 1.5, 2); if (happy) line(c, INK, 1.2, 6, 4, 8, 5); }
      dot(c, '#ffffff', 3.4, -1.6, 2.7); dot(c, INK, 4.4 + (aim === 'u' ? -.5 : 0), -1.6 + look * .5, 1.5); if (!happy) line(c, INK, 1.7, 0, -4.8, 6.6, -2.6); line(c, '#5c4326', 1.4, 1, 2.6, 4, 3.4);
      if (p.hero === 'duck') { c.translate(0, -2.4); shape(c, H.hat, c2 => { c2.moveTo(-8.5, -3); c2.quadraticCurveTo(-8, -11, 0, -11); c2.quadraticCurveTo(7, -11, 8, -4); c2.closePath(); }); shape(c, tint(H.hat, -.2), slab(-9, -5, 19, 2.6)); line(c, '#3f4826', 1, -5, -9, -2, -5); line(c, '#3f4826', 1, 0, -11, 2, -5); line(c, '#3f4826', 1, -7, -7, 7, -7); }
      else { c.translate(0, -1.6); shape(c, '#8c2420', poly(-7, -6, 6, -7, 7, -3.5, -7, -2)); limb(c, '#8c2420', 2, -7, -4, -13, -2 + breath, -14, 2); }
      c.restore();
      // arms and gun
      const back = kick ? -2.5 : 0;
      if (pose === 'kick') { limb(c, tint(H.fur, -.08), 3, -1, -17, -8, -13); limb(c, H.fur, 3, 2, -17, 5, -23); }
      else if (happy) { limb(c, H.fur, 3, -4, -16, -13, -27); limb(c, H.fur, 3, 4, -16, 14, -28); }
      else {
        c.save(); c.translate(aim === 'u' ? 9 : aim === 'd' ? 2 : 6, aim === 'u' ? -20 : aim === 'd' ? -13 : low ? -17.5 : -16); c.rotate(aim === 'u' ? -PI / 2 : aim === 'd' ? PI / 2 : 0); c.translate(back, 0); gun(c, p.gun); c.restore();
        const [hx, hy] = aim === 'u' ? [9, -20 - back] : aim === 'd' ? [2, -11 + back] : [8 + back, -15]; limb(c, H.fur, 3, 0, -16, hx, hy);
        if (toss) limb(c, H.fur, 3, -2, -17, 6, -29);
      }
      c.restore();
    }, o.flash);
  }

  // ---------- the walruses ----------
  const SKIN = '#94705a', COAT = { grunt: '#66737a', saber: '#4a4540', lobber: '#7d745c', shield: '#3d4a5c', rocket: '#8a4f34', roller: '#66703a', umbrella: '#66737a', diver: '#2f4a50' };
  function pan(c, col = '#6a7466') {   // a steel helmet
    c.translate(0, -1.8); shape(c, col, c2 => { c2.moveTo(-10, -1.5); c2.lineTo(-8.5, -5); c2.quadraticCurveTo(-7.5, -12, 0, -12); c2.quadraticCurveTo(7, -12, 8, -5.5); c2.lineTo(10, -2.6); c2.closePath(); }, { d: 1.8 }); line(c, tint(col, -.45), 1, -8, -4.6, 8.5, -4.6); dot(c, INK, 2, -8.5, .9);
  }
  function face(c, o) {
    shape(c, SKIN, oval(0, 0, 8, 7.4)); const wide = o.shock ? 1 : 0; dot(c, '#ffffff', 3.2, -2, wide ? 3 : 2.1); dot(c, INK, 4, -2, wide ? 1 : 1.2); if (!wide) line(c, INK, 2, 0, -5, 6.5, -3.2);
    if (o.shock) dot(c, INK, 6, 7, 2.6); line(c, INK, 3.2, 4, 4, 4, 9); line(c, INK, 3.2, 8, 4, 8, 9); line(c, '#fff8e0', 1.5, 4, 4, 4, 9); line(c, '#fff8e0', 1.5, 8, 4, 8, 9);
    shape(c, '#5a3524', c2 => { c2.moveTo(6, 1); c2.quadraticCurveTo(12, 1, 13, 5); c2.quadraticCurveTo(8, 7, 6, 4); c2.quadraticCurveTo(3, 7, -1, 5); c2.quadraticCurveTo(1, 1, 6, 1); }, { d: 1 }); dot(c, '#e58a7a', 8, .5, 1.8);
  }
  function walrus(f, t, o = {}) {
    const run = abs(f.vx) > .15 && !f.air, st = f.st, fr = run ? floor(f.walk / 4.6) & 7 : 0, shock = st === 'alert' || o.ko, aim = st === 'aim' ? (f.k === 'saber' ? (f.t < 16 ? 1 : f.t < 30 ? 2 : 3) : f.t < 30 ? 1 : 2) : 0, bob = run ? (fr % 4 < 2 ? 1 : 0) : floor(t / 28) & 1, air = f.air ? 1 : 0, guard = f.k === 'shield' && f.armour > 0;
    const key = ['w', f.k, fr, run | 0, shock | 0, aim, bob, air, guard | 0, o.ko | 0, st === 'idle' | 0].join();
    return spr(key, 84, 76, 42, 64, c => {
      const col = COAT[f.k];
      if (o.ko) c.translate(0, -2);
      const pair = o.ko || air ? [[-6, -3, .5], [6, -5, -.5]] : run ? [fr, fr + 4].map(k => { const a = k / 8 * TAU; return [cos(a) * 6.5, -max(0, -sin(a)) * 5, 0]; }) : [[-4, 0, 0], [4, 0, 0]];
      pair.forEach(([x, y, r], i) => { limb(c, tint('#454a42', i ? 0 : -.2), 4, i ? 2 : -2, -10, x, y - 4); c.save(); c.translate(x, y); c.rotate(r); shape(c, i ? '#3a2b2a' : '#2b2024', poly(-3.5, -5, 2.5, -5, 6, -2, 6, 0, -3.5, 0)); c.restore(); });
      c.translate(0, -bob);
      const lean = aim && f.k === 'saber' ? 2 : 0; c.translate(lean, 0);
      if (f.k === 'roller') { shape(c, '#7a4e2e', slab(-12, -22, 6, 13, 2)); }
      shape(c, col, oval(0, -13.5, 8.2, 7.6)); line(c, '#3a3024', 2, -5, -19, 4, -10); line(c, '#3a3024', 2.4, -7, -10, 7, -10); for (const x of [-5, 2]) bar(c, '#5c4a32', x, -12, 3, 3.4);
      if (f.k === 'rocket') { c.save(); c.translate(-2, -23); c.translate(1, 2); gun(c, 'R'); if (aim === 1) dot(c, '#ff5a3a', 26, -4, 1.8); c.restore(); }
      c.save(); c.translate(1, -23.5); if (o.ko) c.rotate(-.35); face(c, { shock });
      if (f.k === 'grunt' || f.k === 'umbrella' || f.k === 'shield') { if (!o.ko) pan(c, f.k === 'shield' ? '#3f454c' : '#6a7466'); }
      if (f.k === 'saber') { shape(c, '#2c2a28', poly(-8, -7, 7, -8, 8, -3, -8, -2)); limb(c, '#2c2a28', 1.8, -8, -5, -14, -6 + bob * 2); }
      if (f.k === 'lobber') { shape(c, '#6a624a', slab(-8, -9.5, 15, 6, 2)); shape(c, '#4a4434', slab(-1, -5, 11, 2.4, .5), { d: .8 }); }
      if (f.k === 'rocket') { shape(c, '#5c4a32', c2 => { c2.moveTo(-8, -3); c2.quadraticCurveTo(-7, -11, 0, -11); c2.quadraticCurveTo(7, -11, 8, -3); c2.closePath(); }); shape(c, '#c98a3a', slab(-1, -5, 9, 5, 2)); dot(c, INK, 5, -2, 1); }
      if (f.k === 'roller') { shape(c, '#66703a', slab(-10, -6, 20, 3)); shape(c, '#66703a', slab(-6, -11, 12, 6, 2)); }
      if (f.k === 'diver') { shape(c, '#bfe9f5', oval(4, -2, 5, 4)); dot(c, INK, 5, -2, 1.2); limb(c, '#2c2a28', 2, -5, 0, -7, -13); }
      c.restore();
      // what they hold
      if (f.k === 'grunt' || f.k === 'umbrella' || f.k === 'diver') { c.save(); c.translate(7, -17 + (aim ? 0 : 3)); c.rotate(aim ? 0 : st === 'idle' ? .7 : .3); gun(c, 'A'); c.restore(); limb(c, col, 3, 0, -16, 7, aim ? -16 : -13); }
      if (f.k === 'shield') { c.save(); c.translate(8, -17 + (aim ? 0 : 3)); gun(c, 'P'); c.restore(); if (guard) { c.save(); if (aim) c.translate(-5, 5); shape(c, '#2f343a', slab(8, -30, 7, 28, 2), { d: 1.4 }); shape(c, '#8fa3a8', slab(9.5, -26, 4, 6, .5), { d: .8, lw: 1 }); line(c, '#6a7076', 1, 11, -16, 11, -6); c.restore(); } limb(c, col, 3, 0, -16, 7, -15); }
      if (f.k === 'saber') { c.save(); c.translate(5, -16); c.rotate(aim === 1 ? -2 : aim === 2 ? .3 : aim === 3 ? .7 : -.6); c.translate(2, 0); gun(c, 'K'); c.restore(); limb(c, col, 3, 0, -16, 6, aim === 1 ? -20 : -15); }
      if (f.k === 'lobber') { const up = aim === 1; if (aim !== 2) { c.save(); c.translate(up ? -7 : 9, up ? -36 : -17); c.rotate(up ? -.6 : .2); gun(c, 'G'); c.restore(); } limb(c, col, 3, 0, -16, up ? -6 : 8, up ? -28 : -14); }
      if (f.k === 'rocket') limb(c, col, 3, 0, -15, 7, -20);
      if (f.k === 'roller') { limb(c, col, 3, 0, -16, 9, aim === 1 ? -20 : -13); }
    }, o.flash);
  }

  // ---------- machines, props and things to pick up ----------
  const Q = (key, w, h, ox, oy, draw) => flash => spr(key, w, h, ox, oy, draw, flash);
  const crate = Q('crate', 30, 28, 15, 24, c => { shape(c, '#66703a', slab(-11, -18, 22, 18, 1)); for (const y of [-18, -4]) shape(c, '#535c30', slab(-11, y, 22, 4, .5), { d: 1 }); for (const x of [-7, 5]) shape(c, STEEL, slab(x, -15, 2.5, 3, .5), { lw: 1, d: .6 }); bar(c, '#d8cfa0', -6, -10.5, 12, 1.4); bar(c, '#d8cfa0', -4, -7.5, 8, 1.2); });
  const barrel = Q('barrel', 26, 30, 13, 25, c => { shape(c, '#a8382a', slab(-8, -21, 16, 21, 2)); for (const y of [-15, -7]) { line(c, INK, 1.2, -8, y, 8, y); line(c, '#c4604a', .8, -8, y + 1, 8, y + 1); } shape(c, '#e0a93a', poly(0, -14.5, 4.5, -8, -4.5, -8), { d: .8, lw: 1.2 }); line(c, '#5c2c1c', 1.4, -6, -20, -6, -16); line(c, '#5c2c1c', 1.2, 5, -7, 5, -2); });
  const wall = Q('wall', 40, 32, 20, 27, c => { for (const [x, y] of [[-7, -4], [6, -4], [-1, -10], [-10, -10], [9, -10], [-5, -16], [6, -16], [0, -21]]) shape(c, (x + y) % 2 ? '#d8bd80' : '#c7a96a', oval(x, y, 7, 3.8)); });
  const roll = i => spr('roll' + i, 22, 22, 11, 11, c => { c.rotate(i * PI / 4); shape(c, '#a8382a', oval(0, 0, 8, 8)); shape(c, '#7a2a20', oval(0, 0, 4.5, 4.5)); line(c, INK, 1.3, -8, 0, 8, 0); line(c, INK, 1.3, 0, -8, 0, 8); });
  function tub(ang, walk, o = {}) {   // a bath with legs and a Browning M2 where the taps should be
    const a = ((round(ang / (PI / 12)) % 24) + 24) % 24, f = floor(walk / 5) & 7, key = ['tub', a, f, o.air | 0, o.hop | 0, o.face].join(), A = a * PI / 12;
    return spr(key, 96, 84, 48, 70, c => {
      const k = o.face < 0 ? -1 : 1; for (const i of [0, 1]) { const q = (f + i * 4) / 8 * TAU, x = o.air ? (i ? 9 : -9) : cos(q) * 7 + (i ? 6 : -6), y = o.air ? -2 : -max(0, -sin(q)) * 5; limb(c, i ? '#8792a8' : '#5f6a80', 4, i ? 6 : -6, -15, x + k * 3, -10 + y / 2, x, y - 3); shape(c, i ? '#565c64' : '#454a50', slab(x - 6, y - 4, 13, 4, 2)); }
      shape(c, '#6b7894', oval(0, -30, 8, 7)); c.save(); c.translate(0, -30); c.rotate(A); shape(c, DARK, slab(-6, -5, 20, 9, 1)); shape(c, STEEL, slab(14, -2.5, 15, 4, .5)); for (let q = 0; q < 4; q++) dot(c, INK, 16.5 + q * 2.6, -.5, .7); shape(c, DARK, slab(28, -3.5, 3.5, 6, .5)); c.restore();
      shape(c, '#6f7a48', c2 => { c2.moveTo(-23, -29); c2.lineTo(23, -29); c2.quadraticCurveTo(22, -11, 11, -10); c2.lineTo(-11, -10); c2.quadraticCurveTo(-22, -11, -23, -29); }, { d: 3 }); shape(c, '#5b6636', slab(-25, -32, 50, 5, 1)); for (const x of [-18, -12, 12, 18]) { dot(c, INK, x, -25, 1); dot(c, INK, x * .8, -14, 1); } line(c, '#7a4424', 1.6, 14, -20, 15, -13); line(c, '#7a4424', 1.4, -15, -22, -14, -17); shape(c, '#d8cfa0', poly(0, -25, 2, -21, 6, -21, 3, -18, 4, -14, 0, -16.5, -4, -14, -3, -18, -6, -21, -2, -21), { d: .8 });
      for (const x of [-17, 14]) shape(c, '#5c4a32', slab(x - 4, -37, 11, 5, 2), { d: 1 });
    }, o.flash);
  }
  function pilot(h, t) { return spr('pilot' + h + (t & 1), 40, 40, 18, 30, c => { const H = HERO[h]; c.translate(0, t & 1); if (h === 'hog') for (let i = 0; i < 4; i++) shape(c, '#6d4a3a', poly(-3, -14 + i * 4, -12, -13 + i * 4, -3, -8 + i * 4), { flat: 1 }); shape(c, H.suit, oval(0, 0, 6, 6)); shape(c, H.fur, oval(0, -9, 7, 6.8)); if (h === 'duck') { shape(c, '#ff8c2e', poly(4, -10, 14, -8, 13, -5, 4, -5)); shape(c, H.hat, c2 => { c2.moveTo(-8, -12); c2.quadraticCurveTo(-7, -20, 0, -20); c2.quadraticCurveTo(7, -20, 8, -12); c2.closePath(); }); } else { shape(c, H.fur, poly(5, -11, 13, -7.5, 5, -4)); dot(c, INK, 13, -7.5, 2); shape(c, '#8c2420', poly(-7, -15, 6, -16, 7, -12, -7, -11)); } dot(c, '#ffffff', 3.5, -10.5, 2.3); dot(c, INK, 4.3, -10.5, 1.3); }); }
  function nest(f) { const up = f.st === 'aim', kick = up && f.t > 38 && f.t % 9 < 4 ? 1 : 0; return spr('nest' + (up | 0) + kick, 76, 52, 38, 44, c => {
    c.save(); c.translate(-4, -17); face(c, {}); pan(c); c.restore(); shape(c, DARK, slab(-6 - kick * 2, -23, 17, 7, .5)); shape(c, OLIVE, slab(-1 - kick * 2, -18, 8, 6, .5), G1); shape(c, STEEL, slab(11 - kick * 2, -21.5, 17, 4, .5)); for (let q = 0; q < 4; q++) dot(c, INK, 13.5 + q * 3 - kick * 2, -19.5, .8); if (up) dot(c, '#ff5a3a', 29, -19.5, 1.8);
    for (const [x, y] of [[-12, -4], [0, -4], [12, -4], [-7, -10], [6, -10], [13, -11], [-14, -11]]) shape(c, x % 4 ? '#d8bd80' : '#c7a96a', oval(x, y, 7.5, 4)); }, f.flash > 2); }
  function copter(t, k, flash) { return spr('copter' + (t % 6 >> 1) + k, 96, 64, 48, 40, c => {
    shape(c, '#4a5238', poly(-12, -12, -40, -15, -40, -10, -12, -2)); shape(c, '#3f4630', poly(-40, -22, -34, -22, -34, -8, -42, -8)); shape(c, '#66703a', oval(2, -8, 19, 11)); shape(c, '#bfe9f5', oval(10, -10, 9, 7)); c.save(); c.translate(8, -8); c.scale(.7, .7); face(c, {}); c.restore();
    line(c, INK, 2, -8, 4, -8, 9); line(c, INK, 2, 8, 4, 8, 9); limb(c, '#8792a8', 1.5, -14, 9, 16, 9); limb(c, '#8792a8', 2, 0, -18, 0, -24); const w = [34, 20, 8][t % 6 >> 1]; limb(c, '#dfe8f7', 2, -w, -25, w, -25); }, flash); }
  function tank(f, flash) { const w = floor(f.walk / 3) & 3, kick = f.st === 'aim' && f.t > 43 && f.t < 52 ? 1 : 0, hot = f.st === 'aim' && f.t < 44 && f.t % 10 < 5 ? 1 : 0; return spr(['tank', w, kick, hot].join(), 100, 64, 44, 56, c => {
    shape(c, '#3b3350', slab(-26, -13, 52, 13, 6)); for (let i = 0; i < 5; i++) shape(c, '#8792a8', oval(-19 + i * 9.5, -6.5, 4, 4), { d: 1 }); for (let i = 0; i < 9; i++) bar(c, '#6b7894', -26 + i * 6 + w * 1.5, -14, 2.5, 2);
    shape(c, '#66683e', poly(-26, -14, -22, -24, 20, -24, 27, -14)); c.save(); c.translate(-kick * 4, 0); shape(c, hot ? '#ff8c2e' : '#8792a8', slab(8, -31, 26, 6)); shape(c, '#6b7894', slab(30, -33, 6, 10)); c.restore(); shape(c, '#747646', c2 => { c2.moveTo(-17, -23); c2.quadraticCurveTo(-16, -38, -2, -38); c2.quadraticCurveTo(12, -38, 13, -23); c2.closePath(); }, { d: 2.5 });
    c.save(); c.translate(-3, -41); c.scale(.8, .8); face(c, {}); pan(c); c.restore(); shape(c, '#5a5c38', slab(-11, -38, 17, 4)); bar(c, '#d8cfa0', -11, -31, 2, 5); bar(c, '#d8cfa0', -7.5, -31, 2, 5); bar(c, '#4a4c2e', -20, -21, 34, 1); }, flash); }
  function hut(f, theme, flash) { const open = f.t < 24 ? 1 : 0; return spr(['hut', open, theme].join(), 84, 84, 42, 76, c => {
    const w = { train: '#7a4a3a', fort: '#6a5a80', docks: '#5a6f8a', canyon: '#c08a5a' }[theme] || '#a8743c', r = { train: '#dfeaf5', fort: '#3b3350', docks: '#a83a3a', canyon: '#8a5030' }[theme] || '#d8b45a';
    shape(c, w, slab(-26, -42, 52, 42)); for (let i = -2; i < 3; i++) line(c, tint(w, -.35), 1.2, i * 10 + 3, -40, i * 10 + 3, 0); shape(c, open ? INK : tint(w, -.4), slab(-20, -30, 20, 30, 3)); if (open) dot(c, '#ffd23f', -10, -16, 3); shape(c, '#ffd23f', slab(8, -30, 11, 10)); line(c, INK, 1.3, 13.5, -30, 13.5, -20);
    shape(c, r, poly(-34, -40, -20, -60, 20, -60, 34, -40), { d: 3 }); shape(c, '#5c4a32', slab(-6, -56, 18, 6, 1)); for (const x of [-16, 20]) line(c, INK, 1.4, x, -58, x + 2, -44); shape(c, '#c7a96a', oval(-26, -4, 8, 4)); shape(c, '#b89a5c', oval(-24, -10, 7, 4)); shape(c, '#c7a96a', oval(27, -4, 8, 4)); }, flash); }
  function captive(c0, t) { const free = c0.st === 'free', run = free && c0.t > 60, f = run ? floor(t / 4) & 3 : floor(t / 16) & 1; return spr(['cap', free, run, f, c0.id % 3].join(), 44, 44, 22, 38, c => {
    const fur = ['#b9b2c6', '#e8c39a', '#8a7a9a'][c0.id % 3]; for (const s of [-1, 1]) { const x = run ? cos((f + (s > 0 ? 2 : 0)) / 4 * TAU) * 6 : s * 3; limb(c, fur, 2.5, s * 2, -6, x, -1); }
    limb(c, fur, 1.6, -4, -6, -12, -4, -14, -9); shape(c, free ? '#3f8f4a' : '#fff3d6', oval(0, -9, 5.5, 6)); shape(c, fur, oval(-5, -24, 4.5, 4.5)); shape(c, fur, oval(5, -25, 4.5, 4.5)); shape(c, fur, oval(1, -18, 6.5, 6)); dot(c, INK, 7.5, -17, 1.6);
    dot(c, INK, 3, -19.5, 1.3); if (free) { limb(c, fur, 2.2, -3, -12, -8, -21 - f); limb(c, fur, 2.2, 3, -12, 9, -20 - f); line(c, INK, 1.2, 2, -15, 5, -15); } else { for (const y of [-11, -7.5]) { line(c, INK, 3.2, -6, y, 6, y + 1); line(c, '#d9a441', 1.7, -6, y, 6, y + 1); } line(c, INK, 1.2, 3, -14.5, 5, -15.5); dot(c, '#7fd0ff', -4 + f, -22 - f, 1.2); } }); }
  const frag = (c, x, y) => { shape(c, '#6f7a3e', oval(x, y, 5, 5), { d: 1.4 }); shape(c, STEEL, slab(x - 2, y - 8, 4, 3.5, .5), G1); line(c, '#aab2b8', 1.4, x + 2, y - 7, x + 5.5, y - 3); };   // M67
  function item(k, t) { const f = floor(t / 7) & 3; return spr('item' + k + (k === '$' || 'HSRF'.includes(k) ? f : 0), 30, 30, 15, 25, c => {
    if ('HSRF'.includes(k)) { const col = { H: '#2f6fb0', S: '#b8822a', R: '#b8302c', F: '#d8601e' }[k]; shape(c, '#4d5630', slab(-11, -19, 22, 18, 1)); shape(c, col, slab(-8, -17, 16, 14, 1)); c.save(); c.translate(-4.5, -14.5); glyph(c, k, '#ffffff', 1.9); c.restore(); if (f === 1) line(c, '#ffffff', 1.5, -7, -9, -1, -16); }
    if (k === 'B') { for (const x of [-5, 5]) frag(c, x, -6); }
    if (k === '+') { shape(c, '#6f7a48', slab(-11, -15, 22, 14, 1)); shape(c, '#efe6c8', slab(-6, -13, 12, 10, 1), { d: .8, lw: 1.2 }); shape(c, '#d8302c', c2 => { c2.moveTo(0, -4); c2.lineTo(-4, -8); c2.quadraticCurveTo(-3, -12, 0, -9); c2.quadraticCurveTo(3, -12, 4, -8); c2.closePath(); }, { d: .6, lw: 1 }); }
    if (k === '$') { const w = [8, 5, 2, 5][f]; shape(c, '#ffd23f', oval(0, -10, w, 8)); if (w > 4) shape(c, '#e0a020', oval(0, -10, w - 3.5, 4.5), { ink: 0, d: .8 }); } }); }
  const golden = t => spr('golden' + (floor(t / 9) & 3), 36, 40, 18, 34, c => { const f = floor(t / 9) & 3; for (let i = 0; i < 8; i++) line(c, '#fff3a0', 1.5, cos(i * PI / 4 + f * .2) * 13, -13 + sin(i * PI / 4 + f * .2) * 13, cos(i * PI / 4 + f * .2) * (15 + f), -13 + sin(i * PI / 4 + f * .2) * (15 + f)); shape(c, '#ffc928', poly(-6, -22, 4, -22, 4, -9, 11, -7, 11, -2, -6, -2), { d: 2 }); shape(c, '#fff0a0', slab(-7, -24, 12, 4)); });

  // ---------- shots ----------
  const shotArt = {
    pea: Q('pea', 14, 8, 7, 4, c => shape(c, '#ffe9a0', slab(-4, -1.2, 9, 2.4, 1), { ink: '#c87a1c', d: .5 })), slug: Q('slug', 18, 8, 9, 4, c => { shape(c, '#ffe45c', slab(-6, -1.6, 13, 3.2, 1.5), { ink: '#e07a1c', d: .6 }); }),
    ball: Q('ball', 14, 14, 7, 7, c => { dot(c, INK, 0, 0, 5); dot(c, '#ff4a1e', 0, 0, 4); dot(c, '#fff0c0', 0, 0, 2.2); }), mud: Q('mud', 16, 16, 8, 8, c => shape(c, '#7a5a34', oval(0, 0, 5.5, 5))),
    shell: Q('shell', 16, 16, 8, 8, c => shape(c, '#3b3350', oval(0, 0, 5.5, 5.5), { d: 1.4, ink: '#ff8c2e' })), bomb: Q('bomb', 20, 24, 10, 12, c => { c.rotate(.5); gun(c, 'G'); dot(c, '#ff8c2e', 0, -7, 1.6); }),
    cherry: Q('cherry', 18, 20, 9, 12, c => frag(c, 0, 0)), bubble: Q('bubble', 20, 20, 10, 10, c => { dot(c, INK, 0, 0, 8); dot(c, '#7fd0ff', 0, 0, 7); dot(c, '#bfe9f5', 0, 0, 5); dot(c, '#ffffff', -3, -3, 1.8); }),
    rock: Q('rock', 24, 24, 12, 12, c => shape(c, '#a8623c', poly(-8, -3, -4, -9, 4, -8, 9, -1, 6, 8, -5, 8))),
  };
  const rocketArt = (a, foe) => { const i = ((round(a / (PI / 8)) % 16) + 16) % 16; return spr('rkt' + i + foe, 30, 30, 15, 15, c => { c.rotate(i * PI / 8); shape(c, foe ? '#8a2a20' : '#5f6b3a', slab(-7, -2.6, 12, 5.2)); shape(c, foe ? '#e8343f' : '#ffd23f', poly(5, -3, 10, 0, 5, 3)); shape(c, '#fff3d6', poly(-8, -5, -4, -2, -4, 2, -8, 5)); }); };
  const flame = i => spr('flame' + i, 40, 40, 20, 20, c => { const r = 5 + i * 1.5; dot(c, '#e8343f', 0, 0, r); dot(c, '#ff8c2e', -1, 0, r * .75); dot(c, '#ffe45c', -2, 0, r * .45); for (let k = 0; k < 4; k++) dot(c, k % 2 ? '#ff8c2e' : '#e8343f', cos(k * 1.7 + i) * r, sin(k * 1.7 + i) * r, 2.5); });
  const wave = i => spr('wave' + i, 26, 24, 13, 20, c => { shape(c, '#fff3d6', poly(-9, 0, -5, -9 - i * 2, -1, -5, 3, -13 + i * 2, 9, 0)); });
  function boom(size, v, i) {   // size 0 to 2, three different ones, eleven frames
    const R = [20, 34, 52][size], n = R * 2 + 30; return spr(['boom', size, v, i].join(), n, n, n / 2, n / 2, c => {
      const rnd = seeded(size * 31 + v * 7 + 3), blobs = Array.from({ length: 9 + size * 5 }, () => { const a = rnd() * TAU, d = rnd() * R * .7; return [cos(a) * d, sin(a) * d * .85, R * (.28 + rnd() * .3), rnd() * 3]; }); if (i === 0) { dot(c, '#ffffff', 0, 0, R * .8); return; }
      const cols = ['#ffffff', '#ffeeb0', '#ffc23a', '#f07a1e', '#b8401c', '#4a2c22', '#332c28', '#26221f']; const age = b => i * .85 + b[3] * .6;
      for (const layer of [0, 1, 2]) for (const b of blobs) { const a = age(b), grow = min(1, .55 + i * .12), fade = a > 6 ? max(0, 1 - (a - 6) / 4.5) : 1, r = b[2] * grow * fade * [1, .72, .4][layer]; if (r < 1) continue; const k = min(7, max(0, floor(a) - layer * 2 + 1)); dot(c, cols[k], b[0] * (.7 + i * .06), b[1] * (.7 + i * .06) - i * i * .16, r); } }); }
  function seeded(n) { let s = n * 7919 + 13; return () => (s = s * 16807 % 2147483647) / 2147483647; }

  // ---------- a 3 by 5 letter set for words in the world ----------
  const FONT = {}; ('A25755 B65656 C34443 D65556 E74647 F74644 G34553 H55755 I72227 J11152 K55655 L44447 M57755 N65555 O75557 P75744 Q75573 R75655 S34216 T72222 U55557 V55552 W55775 X55255 Y55222 Z71247 075557 126227 271747 371717 455711 574717 674757 771111 875757 975717 !22202 ?71202 +02720 .00002 -00700 >42124').split(' ').forEach(s => { FONT[s[0]] = [...s.slice(1)].map(Number); });
  function glyph(c, ch, col, s = 1) { const g = FONT[ch]; if (!g) return; c.fillStyle = col; g.forEach((r, y) => { for (let x = 0; x < 3; x++) if (r >> (2 - x) & 1) c.fillRect(x * s * 1.5, y * s, s * 1.5 + .1, s + .1); }); }
  function text(g, str, x, y, col = '#ffffff', s = 1) {
    str = String(str).toUpperCase(); const key = ['t', str, col, s].join(); let p = bank.get(key);
    if (!p) { const w = str.length * 4 * s + 2, h = 5 * s + 2, c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'), run = (ox, oy, f) => { q.fillStyle = f; [...str].forEach((ch, i) => (FONT[ch] || []).forEach((r, yy) => { for (let xx = 0; xx < 3; xx++) if (r >> (2 - xx) & 1) q.fillRect(1 + (i * 4 + xx) * s + ox, 1 + yy * s + oy, s, s); })); }; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) run(a, b, INK); run(0, 0, col); p = { c }; bank.set(key, p); if (bank.size > 3000) for (const k of bank.keys()) if (k[0] === 't' && k[1] === ',') { bank.delete(k); if (bank.size < 2500) break; } }
    g.drawImage(p.c, round(x - p.c.width / 2), round(y));
  }
  return { INK, wear, gun, pixel, spr, put, tint, shape, oval, slab, poly, line, limb, dot, bar, rgb, seeded, hero, walrus, face, pan, crate, barrel, wall, roll, tub, pilot, nest, copter, tank, hut, captive, item, golden, shotArt, rocketArt, flame, wave, boom, text, HERO, SKIN };
})();
