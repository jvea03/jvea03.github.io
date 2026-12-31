'use strict';
// Gumboot Commandos: the pictures. Everything is drawn from shapes, then sampled down to hard pixels, so there are no image files.
const Art = (() => {
  const INK = '#1b1430', S = 4, TAU = Math.PI * 2, { sin, cos, max, min, abs, floor, round, PI } = Math;
  const sheet = document.createElement('canvas'), sc = sheet.getContext('2d', { willReadFrequently: true });
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], memo = new Map();
  function tint(h, f) { const k = h + f; if (!memo.has(k)) memo.set(k, '#' + rgb(h).map((v, i) => round(f < 0 ? v * (1 + f) + [27, 20, 48][i] * -f * .5 : v + (255 - v) * f).toString(16).padStart(2, '0')).join('')); return memo.get(k); }
  // Draws at four times the size and keeps one sample per pixel: hard edges, no blur.
  function pixel(w, h, draw, out, flash) {
    const W = w * S, Hh = h * S; if (sheet.width < W || sheet.height < Hh) { sheet.width = max(sheet.width, W); sheet.height = max(sheet.height, Hh); }
    sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, W, Hh); sc.save(); sc.beginPath(); sc.rect(0, 0, W, Hh); sc.clip(); sc.scale(S, S); sc.lineJoin = sc.lineCap = 'round'; draw(sc); sc.restore();
    const a = sc.getImageData(0, 0, W, Hh).data, c = out || document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y * S + 2) * W + x * S + 2) * 4, o = (y * w + x) * 4; if (a[i + 3] > 127) { d[o] = flash ? 255 : a[i]; d[o + 1] = flash ? 255 : a[i + 1]; d[o + 2] = flash ? 255 : a[i + 2]; d[o + 3] = 255; } }
    g.putImageData(im, 0, 0); return c;
  }
  const bank = new Map();
  // A cached sprite whose origin is (ox, oy).
  function spr(key, w, h, ox, oy, draw, flash) { const k = flash ? key + '!' : key; let s = bank.get(k); if (!s) { s = { c: pixel(w, h, c => { c.translate(ox, oy); draw(c); }, null, flash), ox, oy }; bank.set(k, s); } return s; }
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
    duck: { fur: '#ffd23f', suit: '#3f8f4a', boot: '#e8343f', hat: '#3f8f4a' },
    hog: { fur: '#f3cf9b', suit: '#e07a2c', boot: '#2fb8c9', hat: '#e07a2c' },
  };
  function boot(c, x, y, col, tip = 0) { c.save(); c.translate(x, y); c.rotate(tip); shape(c, col, poly(-3.5, -7.5, 3, -7.5, 3, -4, 7, -3, 7, 0, -3.5, 0)); bar(c, tint(col, .45), -3.5, -7.5, 6.5, 1.4); c.restore(); }
  function legs(c, pose, f, H, hip) {
    const pair = pose === 'run' ? [f, f + 4].map(k => { const a = k / 8 * TAU; return [cos(a) * 7.5, -max(0, -sin(a)) * 6, sin(a) < 0 ? .5 * cos(a) + .3 : 0]; }) : pose === 'air' ? [[-5, -3, .5], [4, -5, -.1]] : pose === 'duck' ? [[-7, 0, 0], [5, 0, 0]] : pose === 'kick' ? [[-3, 0, 0], [15, -10, -.5]] : [[-4, 0, 0], [4, 0, 0]];
    pair.forEach(([x, y, r], i) => { limb(c, tint(H.suit, i ? 0 : -.3), 3.4, i ? 1.5 : -1.5, hip, x * .55 + (pose === 'run' ? 1.5 : 0), (hip + y - 5) / 2, x - .5, y - 5); boot(c, x, y, i ? H.boot : tint(H.boot, -.22), r); });
  }
  function gun(c, k, len = 0) {   // pointing right, the grip at 0, 0
    if (k === 'P') { shape(c, '#c7d2dd', slab(0, -3, 11, 4)); shape(c, '#8a5a34', slab(0, 0, 3.5, 5)); shape(c, '#7ed957', oval(4, -5, 2.6, 2.4)); }
    if (k === 'H') { shape(c, '#6b7894', slab(-3, -4, 14, 6)); shape(c, '#c7d2dd', slab(9, -3, 9, 3.4)); shape(c, '#ffd23f', oval(4, 4.5, 3.6, 3.6)); }
    if (k === 'S') { shape(c, '#8a5a34', slab(-4, -3, 9, 5)); shape(c, '#e0a93a', poly(4, -3, 10, -3, 17, -6, 17, 5, 10, 2, 4, 2)); }
    if (k === 'R') { shape(c, '#e8343f', slab(-7, -6, 22, 7)); shape(c, '#fff3d6', slab(12, -7, 4, 9)); shape(c, '#ffd23f', slab(-7, -6, 3, 7)); }
    if (k === 'F') { shape(c, '#e8502a', slab(-3, -5, 9, 9, 3)); shape(c, '#fff3d6', slab(-1, -3, 5, 4)); shape(c, '#7a8699', slab(6, -3, 10, 3.4)); }
  }
  function hero(p, o = {}) {
    const H = HERO[p.hero], pose = o.pose || (p.kick > 4 ? 'kick' : !p.on ? 'air' : p.duck ? 'duck' : abs(p.vx) > .3 ? 'run' : 'idle'), f = pose === 'run' ? floor(p.walk / 5.2) & 7 : 0, breath = pose === 'idle' ? floor((o.t || 0) / 26) & 1 : 0;
    const aim = pose === 'kick' ? 'f' : p.aim, kick = p.shot > 5 ? 1 : 0, toss = p.toss > 8 ? 1 : 0, happy = o.happy ? 1 : 0, key = ['h', p.hero, pose, f, breath, aim, kick, toss, p.gun, happy].join();
    return spr(key, 72, 72, 30, 62, c => {
      const low = pose === 'duck' ? 9 : 0, bob = pose === 'run' ? (f % 4 < 2 ? -1 : 0) : breath, hip = -11 + (low ? 5 : 0), y = low + bob; legs(c, pose, f, H, hip);
      c.save(); c.translate(pose === 'run' ? 1 : pose === 'kick' ? -3 : 0, y);
      if (p.hero === 'hog') for (let i = 0; i < 6; i++) shape(c, '#6d4a3a', poly(-3, -33 + i * 4, -13 + abs(i - 3), -32 + i * 4.4, -3, -27 + i * 4), { flat: 1 }); else shape(c, tint(H.fur, -.1), poly(-5, -14, -12, -17, -10, -10, -4, -9));
      shape(c, '#7a4e2e', slab(-9, -21, 5, 9, 2));   // backpack
      shape(c, H.suit, oval(0, -14.5, 6.5, 6.5)); line(c, INK, 1.2, -4, -19, 4, -11); bar(c, '#ffd23f', -1, -16, 2, 2);
      // head
      const look = aim === 'u' ? -2 : aim === 'd' ? 1.5 : 0; c.save(); c.translate(1, -24); c.rotate(look * .09);
      if (p.hero === 'duck') { shape(c, H.fur, oval(0, 0, 7.2, 7)); if (happy) { shape(c, '#ff8c2e', poly(4, -2, 14, -4, 7, 1)); shape(c, '#ff8c2e', poly(4, 1, 13, 5, 5, 4)); } else shape(c, '#ff8c2e', poly(4, -1.5, 14, 1, 13, 4, 4, 4)); }
      else { shape(c, H.fur, oval(1, 0, 7, 6.6)); shape(c, H.fur, poly(5, -2, 13, 1.5, 5, 5)); dot(c, INK, 13, 1.5, 2); if (happy) line(c, INK, 1.2, 6, 4, 8, 5); }
      dot(c, '#ffffff', 3.4, -1.6, 2.7); dot(c, INK, 4.4 + (aim === 'u' ? -.5 : 0), -1.6 + look * .5, 1.5);
      if (p.hero === 'duck') { c.translate(0, -2.4); shape(c, H.hat, c2 => { c2.moveTo(-8.5, -3); c2.quadraticCurveTo(-8, -11, 0, -11); c2.quadraticCurveTo(7, -11, 8, -4); c2.closePath(); }); shape(c, tint(H.hat, -.2), slab(-9, -5, 19, 2.6)); line(c, '#ffffff', 1.2, -3, -8.5, 1, -8.5); }
      else { c.translate(0, -1.6); shape(c, '#e8343f', poly(-7, -6, 6, -7, 7, -3.5, -7, -2)); limb(c, '#e8343f', 2, -7, -4, -13, -2 + breath, -14, 2); }
      c.restore();
      // arms and gun
      const back = kick ? -2.5 : 0;
      if (pose === 'kick') { limb(c, tint(H.fur, -.08), 3, -1, -17, -8, -13); limb(c, H.fur, 3, 2, -17, 5, -23); }
      else if (happy) { limb(c, H.fur, 3, -4, -16, -13, -27); limb(c, H.fur, 3, 4, -16, 14, -28); }
      else {
        c.save(); c.translate(aim === 'u' ? 9 : aim === 'd' ? 2 : 6, aim === 'u' ? -20 : aim === 'd' ? -13 : low ? -19.5 : -18); c.rotate(aim === 'u' ? -PI / 2 : aim === 'd' ? PI / 2 : 0); c.translate(back, 0); gun(c, p.gun); c.restore();
        const [hx, hy] = aim === 'u' ? [9, -20 - back] : aim === 'd' ? [2, -11 + back] : [8 + back, -17]; limb(c, H.fur, 3, 0, -16, hx, hy);
        if (toss) limb(c, H.fur, 3, -2, -17, 6, -29);
      }
      c.restore();
    }, o.flash);
  }

  // ---------- the walruses ----------
  const SKIN = '#a87a62', COAT = { grunt: '#4a62b8', saber: '#8a3fa0', lobber: '#4a62b8', shield: '#3a7d8c', rocket: '#c2482f', roller: '#4f7a3a', umbrella: '#4a62b8', diver: '#23808f' };
  function pan(c, col = '#8792a8') { c.translate(0, -1.8); shape(c, col, c2 => { c2.moveTo(-8, -3); c2.lineTo(-7, -11); c2.lineTo(7, -11); c2.lineTo(8, -3); c2.closePath(); }); limb(c, '#5a4632', 1.6, -8, -6, -15, -8); }
  function face(c, o) {
    shape(c, SKIN, oval(0, 0, 8, 7.4)); const wide = o.shock ? 1 : 0; dot(c, '#ffffff', 3.2, -2, wide ? 3 : 2.1); dot(c, INK, 4, -2, wide ? 1 : 1.2); if (!wide) line(c, INK, 1.3, 1, -5, 6, -3.8);
    if (o.shock) dot(c, INK, 6, 7, 2.6); line(c, INK, 3.2, 4, 4, 4, 9); line(c, INK, 3.2, 8, 4, 8, 9); line(c, '#fff8e0', 1.5, 4, 4, 4, 9); line(c, '#fff8e0', 1.5, 8, 4, 8, 9);
    shape(c, '#5a3524', c2 => { c2.moveTo(6, 1); c2.quadraticCurveTo(12, 1, 13, 5); c2.quadraticCurveTo(8, 7, 6, 4); c2.quadraticCurveTo(3, 7, -1, 5); c2.quadraticCurveTo(1, 1, 6, 1); }, { d: 1 }); dot(c, '#e58a7a', 8, .5, 1.8);
  }
  const FISH = (c, col = '#7fa8c9') => { shape(c, col, c2 => { c2.moveTo(0, -2); c2.quadraticCurveTo(7, -6, 14, -1); c2.lineTo(25, 0); c2.lineTo(14, 1.5); c2.quadraticCurveTo(7, 5, 0, 2); c2.lineTo(-5, 4); c2.lineTo(-5, -4); c2.closePath(); }); dot(c, INK, 11, -1, 1.1); };
  function walrus(f, t, o = {}) {
    const run = abs(f.vx) > .15 && !f.air, st = f.st, fr = run ? floor(f.walk / 4.6) & 7 : 0, shock = st === 'alert' || o.ko, aim = st === 'aim' ? (f.k === 'saber' ? (f.t < 16 ? 1 : f.t < 30 ? 2 : 3) : f.t < 30 ? 1 : 2) : 0, bob = run ? (fr % 4 < 2 ? 1 : 0) : floor(t / 28) & 1, air = f.air ? 1 : 0, guard = f.k === 'shield' && f.armour > 0;
    const key = ['w', f.k, fr, run | 0, shock | 0, aim, bob, air, guard | 0, o.ko | 0, st === 'idle' | 0].join();
    return spr(key, 84, 76, 42, 64, c => {
      const col = COAT[f.k];
      if (o.ko) c.translate(0, -2);
      const pair = o.ko || air ? [[-6, -3, .5], [6, -5, -.5]] : run ? [fr, fr + 4].map(k => { const a = k / 8 * TAU; return [cos(a) * 6.5, -max(0, -sin(a)) * 5, 0]; }) : [[-4, 0, 0], [4, 0, 0]];
      pair.forEach(([x, y, r], i) => { limb(c, tint('#2f3a66', i ? 0 : -.2), 4, i ? 2 : -2, -10, x, y - 4); c.save(); c.translate(x, y); c.rotate(r); shape(c, i ? '#3a2b2a' : '#2b2024', poly(-3.5, -5, 2.5, -5, 6, -2, 6, 0, -3.5, 0)); c.restore(); });
      c.translate(0, -bob);
      const lean = aim && f.k === 'saber' ? 2 : 0; c.translate(lean, 0);
      if (f.k === 'roller') { shape(c, '#7a4e2e', slab(-12, -22, 6, 13, 2)); }
      shape(c, col, oval(0, -13.5, 8.2, 7.6)); line(c, '#ffd23f', 1.5, 1, -18, 3, -9); line(c, INK, 1.4, -7, -10, 7, -10);
      if (f.k === 'rocket') { c.save(); c.translate(-2, -23); shape(c, '#6b7894', slab(-13, -5, 32, 8, 2)); shape(c, aim ? '#ff8c2e' : '#e8343f', slab(16, -6, 5, 10, 1)); c.restore(); }
      c.save(); c.translate(1, -23.5); if (o.ko) c.rotate(-.35); face(c, { shock });
      if (f.k === 'grunt' || f.k === 'umbrella' || f.k === 'shield') { if (!o.ko) pan(c, f.k === 'shield' ? '#5f7d8a' : '#8792a8'); }
      if (f.k === 'saber') { shape(c, '#e8343f', poly(-8, -7, 7, -8, 8, -3, -8, -2)); limb(c, '#e8343f', 1.8, -8, -5, -14, -6 + bob * 2); }
      if (f.k === 'lobber') { shape(c, '#fff3d6', c2 => { c2.moveTo(-7, -4); c2.lineTo(-7, -9); c2.quadraticCurveTo(-12, -15, -5, -16); c2.quadraticCurveTo(0, -20, 5, -16); c2.quadraticCurveTo(12, -15, 7, -9); c2.lineTo(7, -4); c2.closePath(); }); }
      if (f.k === 'rocket') { shape(c, '#c2482f', c2 => { c2.moveTo(-8, -3); c2.quadraticCurveTo(-7, -11, 0, -11); c2.quadraticCurveTo(7, -11, 8, -3); c2.closePath(); }); shape(c, '#bfe9f5', slab(-1, -5, 9, 5, 2)); dot(c, INK, 5, -2, 1); }
      if (f.k === 'roller') { shape(c, '#d9a441', slab(-10, -6, 20, 3)); shape(c, '#d9a441', slab(-6, -11, 12, 6, 2)); }
      if (f.k === 'diver') { shape(c, '#bfe9f5', oval(4, -2, 5, 4)); dot(c, INK, 5, -2, 1.2); limb(c, '#ff8c2e', 2, -5, 0, -7, -13); }
      c.restore();
      // what they hold
      if (f.k === 'grunt' || f.k === 'umbrella' || f.k === 'diver') { if (st === 'idle' && f.k === 'grunt') { limb(c, '#8a5a34', 1.4, 5, -14, 19, -12); FISH2(c, 20, -13); limb(c, col, 3, 1, -15, 7, -13); } else { c.save(); c.translate(6, -18 + (aim ? 0 : 4)); c.rotate(aim ? 0 : .35); shape(c, '#8a5a34', slab(-5, -2, 8, 4)); shape(c, '#c7d2dd', slab(3, -2, 11, 2.6)); c.restore(); limb(c, col, 3, 0, -16, 7, aim ? -17 : -13); } }
      if (f.k === 'shield') { limb(c, '#c7d2dd', 2, 4, -18, 17, -19 + (aim ? 0 : 3)); if (guard) { c.save(); if (aim) c.translate(-5, 5); shape(c, '#b4bfce', oval(12, -15, 5, 13)); shape(c, '#8792a8', oval(13, -15, 2, 4)); c.restore(); } limb(c, col, 3, 0, -16, 7, -15); }
      if (f.k === 'saber') { c.save(); c.translate(5, -16); c.rotate(aim === 1 ? -2 : aim === 2 ? .3 : aim === 3 ? .7 : -.6); c.translate(2, 0); FISH(c); c.restore(); limb(c, col, 3, 0, -16, 6, aim === 1 ? -20 : -15); }
      if (f.k === 'lobber') { const up = aim === 1; if (aim !== 2) { shape(c, '#3b3350', oval(up ? -7 : 9, up ? -31 : -13, 4, 4)); dot(c, '#ffd23f', up ? -5 : 11, up ? -36 : -18, 1.6); } limb(c, col, 3, 0, -16, up ? -6 : 8, up ? -28 : -14); }
      if (f.k === 'rocket') limb(c, col, 3, 0, -15, 7, -20);
      if (f.k === 'roller') { limb(c, col, 3, 0, -16, 9, aim === 1 ? -20 : -13); }
    }, o.flash);
  }
  const FISH2 = (c, x, y) => { shape(c, '#e0a060', oval(x, y, 4, 2.4)); shape(c, '#e0a060', poly(x - 4, y, x - 7, y - 3, x - 7, y + 3)); };

  // ---------- machines, props and things to pick up ----------
  const Q = (key, w, h, ox, oy, draw) => flash => spr(key, w, h, ox, oy, draw, flash);
  const crate = Q('crate', 30, 28, 15, 24, c => { shape(c, '#c98a45', slab(-10, -19, 20, 19)); line(c, INK, 1.5, -8, -17, 8, -2); for (const y of [-19, -4]) shape(c, '#a86c32', slab(-10, y, 20, 4), { d: 1 }); shape(c, '#ffd23f', poly(0, -15.5, 1.7, -11.7, 5.5, -11.5, 2.7, -9, 3.6, -5, 0, -7, -3.6, -5, -2.7, -9, -5.5, -11.5, -1.7, -11.7), { d: .6 }); });
  const barrel = Q('barrel', 26, 30, 13, 25, c => { shape(c, '#e8343f', slab(-8, -21, 16, 21, 2)); for (const y of [-17, -6]) line(c, INK, 1.2, -8, y, 8, y); shape(c, '#ffd23f', poly(0, -15, 4.5, -8, -4.5, -8), { d: .8 }); });
  const wall = Q('wall', 40, 32, 20, 27, c => { for (const [x, y] of [[-7, -4], [6, -4], [-1, -10], [-10, -10], [9, -10], [-5, -16], [6, -16], [0, -21]]) shape(c, (x + y) % 2 ? '#d8bd80' : '#c7a96a', oval(x, y, 7, 3.8)); });
  const roll = i => spr('roll' + i, 22, 22, 11, 11, c => { c.rotate(i * PI / 4); shape(c, '#b8743a', oval(0, 0, 8, 8)); shape(c, '#d9a441', oval(0, 0, 4.5, 4.5)); line(c, INK, 1.3, -8, 0, 8, 0); line(c, INK, 1.3, 0, -8, 0, 8); });
  function tub(ang, walk, o = {}) {   // a bath with legs and a gun where the taps should be
    const a = ((round(ang / (PI / 12)) % 24) + 24) % 24, f = floor(walk / 5) & 7, key = ['tub', a, f, o.air | 0, o.hop | 0, o.face].join(), A = a * PI / 12;
    return spr(key, 96, 84, 48, 70, c => {
      const k = o.face < 0 ? -1 : 1; for (const i of [0, 1]) { const q = (f + i * 4) / 8 * TAU, x = o.air ? (i ? 9 : -9) : cos(q) * 7 + (i ? 6 : -6), y = o.air ? -2 : -max(0, -sin(q)) * 5; limb(c, i ? '#8792a8' : '#5f6a80', 4, i ? 6 : -6, -15, x + k * 3, -10 + y / 2, x, y - 3); shape(c, i ? '#ffd23f' : '#d9a441', slab(x - 6, y - 4, 13, 4, 2)); }
      shape(c, '#6b7894', oval(0, -30, 8, 7)); c.save(); c.translate(0, -30); c.rotate(A); shape(c, '#8792a8', slab(2, -5, 14, 10)); shape(c, '#c7d2dd', slab(14, -3.5, 14, 7)); shape(c, '#ffd23f', slab(26, -4.5, 3.5, 9)); c.restore();
      shape(c, '#f4f8ff', c2 => { c2.moveTo(-23, -29); c2.lineTo(23, -29); c2.quadraticCurveTo(22, -11, 11, -10); c2.lineTo(-11, -10); c2.quadraticCurveTo(-22, -11, -23, -29); }, { d: 3 }); shape(c, '#dfe8f7', slab(-25, -32, 50, 5, 2)); shape(c, '#e8343f', poly(0, -25, 2, -21, 6, -21, 3, -18, 4, -14, 0, -16.5, -4, -14, -3, -18, -6, -21, -2, -21), { d: .8 });
      for (const [x, y] of [[-17, -33], [-11, -35], [12, -34], [18, -33]]) shape(c, '#cdeefb', oval(x, y, 3.5, 3), { d: 1 });
    }, o.flash);
  }
  function pilot(h, t) { return spr('pilot' + h + (t & 1), 40, 40, 18, 30, c => { const H = HERO[h]; c.translate(0, t & 1); if (h === 'hog') for (let i = 0; i < 4; i++) shape(c, '#6d4a3a', poly(-3, -14 + i * 4, -12, -13 + i * 4, -3, -8 + i * 4), { flat: 1 }); shape(c, H.suit, oval(0, 0, 6, 6)); shape(c, H.fur, oval(0, -9, 7, 6.8)); if (h === 'duck') { shape(c, '#ff8c2e', poly(4, -10, 14, -8, 13, -5, 4, -5)); shape(c, H.hat, c2 => { c2.moveTo(-8, -12); c2.quadraticCurveTo(-7, -20, 0, -20); c2.quadraticCurveTo(7, -20, 8, -12); c2.closePath(); }); } else { shape(c, H.fur, poly(5, -11, 13, -7.5, 5, -4)); dot(c, INK, 13, -7.5, 2); shape(c, '#e8343f', poly(-7, -15, 6, -16, 7, -12, -7, -11)); } dot(c, '#ffffff', 3.5, -10.5, 2.3); dot(c, INK, 4.3, -10.5, 1.3); }); }
  function nest(f) { const up = f.st === 'aim', kick = up && f.t > 38 && f.t % 9 < 4 ? 1 : 0; return spr('nest' + (up | 0) + kick, 76, 52, 38, 44, c => {
    c.save(); c.translate(-4, -17); face(c, {}); pan(c); c.restore(); shape(c, '#6b7894', slab(-2 - kick * 2, -23, 14, 7)); shape(c, up ? '#ff8c2e' : '#c7d2dd', slab(11 - kick * 2, -21.5, 14, 4));
    for (const [x, y] of [[-12, -4], [0, -4], [12, -4], [-7, -10], [6, -10], [13, -11], [-14, -11]]) shape(c, x % 4 ? '#d8bd80' : '#c7a96a', oval(x, y, 7.5, 4)); }, f.flash > 2); }
  function copter(t, k, flash) { return spr('copter' + (t % 6 >> 1) + k, 96, 64, 48, 40, c => {
    shape(c, '#5a6a4a', poly(-12, -12, -40, -15, -40, -10, -12, -2)); shape(c, '#e8343f', poly(-40, -22, -34, -22, -34, -8, -42, -8)); shape(c, '#7a9a4a', oval(2, -8, 19, 11)); shape(c, '#bfe9f5', oval(10, -10, 9, 7)); c.save(); c.translate(8, -8); c.scale(.7, .7); face(c, {}); c.restore();
    line(c, INK, 2, -8, 4, -8, 9); line(c, INK, 2, 8, 4, 8, 9); limb(c, '#8792a8', 1.5, -14, 9, 16, 9); limb(c, '#8792a8', 2, 0, -18, 0, -24); const w = [34, 20, 8][t % 6 >> 1]; limb(c, '#dfe8f7', 2, -w, -25, w, -25); }, flash); }
  function tank(f, flash) { const w = floor(f.walk / 3) & 3, kick = f.st === 'aim' && f.t > 43 && f.t < 52 ? 1 : 0, hot = f.st === 'aim' && f.t < 44 && f.t % 10 < 5 ? 1 : 0; return spr(['tank', w, kick, hot].join(), 100, 64, 44, 56, c => {
    shape(c, '#3b3350', slab(-26, -13, 52, 13, 6)); for (let i = 0; i < 5; i++) shape(c, '#8792a8', oval(-19 + i * 9.5, -6.5, 4, 4), { d: 1 }); for (let i = 0; i < 9; i++) bar(c, '#6b7894', -26 + i * 6 + w * 1.5, -14, 2.5, 2);
    shape(c, '#c2482f', poly(-26, -14, -22, -24, 20, -24, 27, -14)); c.save(); c.translate(-kick * 4, 0); shape(c, hot ? '#ff8c2e' : '#8792a8', slab(8, -31, 26, 6)); shape(c, '#6b7894', slab(30, -33, 6, 10)); c.restore(); shape(c, '#d9583c', c2 => { c2.moveTo(-17, -23); c2.quadraticCurveTo(-16, -38, -2, -38); c2.quadraticCurveTo(12, -38, 13, -23); c2.closePath(); }, { d: 2.5 });
    c.save(); c.translate(-3, -41); c.scale(.8, .8); face(c, {}); pan(c); c.restore(); shape(c, '#d9583c', slab(-11, -38, 17, 4)); dot(c, '#fff3d6', -8, -29, 3.5); line(c, INK, 1.4, -10, -29, -6, -29); }, flash); }
  function hut(f, theme, flash) { const open = f.t < 24 ? 1 : 0; return spr(['hut', open, theme].join(), 84, 84, 42, 76, c => {
    const w = { train: '#7a4a3a', fort: '#6a5a80', docks: '#5a6f8a', canyon: '#c08a5a' }[theme] || '#a8743c', r = { train: '#dfeaf5', fort: '#3b3350', docks: '#a83a3a', canyon: '#8a5030' }[theme] || '#d8b45a';
    shape(c, w, slab(-26, -42, 52, 42)); for (let i = -2; i < 3; i++) line(c, tint(w, -.35), 1.2, i * 10 + 3, -40, i * 10 + 3, 0); shape(c, open ? INK : tint(w, -.4), slab(-20, -30, 20, 30, 3)); if (open) dot(c, '#ffd23f', -10, -16, 3); shape(c, '#ffd23f', slab(8, -30, 11, 10)); line(c, INK, 1.3, 13.5, -30, 13.5, -20);
    shape(c, r, poly(-34, -40, -20, -60, 20, -60, 34, -40), { d: 3 }); shape(c, '#fff3d6', slab(-4, -57, 17, 13)); FISH2(c, 5.5, -50); }, flash); }
  function captive(c0, t) { const free = c0.st === 'free', run = free && c0.t > 60, f = run ? floor(t / 4) & 3 : floor(t / 16) & 1; return spr(['cap', free, run, f, c0.id % 3].join(), 44, 44, 22, 38, c => {
    const fur = ['#b9b2c6', '#e8c39a', '#8a7a9a'][c0.id % 3]; for (const s of [-1, 1]) { const x = run ? cos((f + (s > 0 ? 2 : 0)) / 4 * TAU) * 6 : s * 3; limb(c, fur, 2.5, s * 2, -6, x, -1); }
    limb(c, fur, 1.6, -4, -6, -12, -4, -14, -9); shape(c, free ? '#3f8f4a' : '#fff3d6', oval(0, -9, 5.5, 6)); shape(c, fur, oval(-5, -24, 4.5, 4.5)); shape(c, fur, oval(5, -25, 4.5, 4.5)); shape(c, fur, oval(1, -18, 6.5, 6)); dot(c, INK, 7.5, -17, 1.6);
    dot(c, INK, 3, -19.5, 1.3); if (free) { limb(c, fur, 2.2, -3, -12, -8, -21 - f); limb(c, fur, 2.2, 3, -12, 9, -20 - f); line(c, INK, 1.2, 2, -15, 5, -15); } else { for (const y of [-11, -7.5]) { line(c, INK, 3.2, -6, y, 6, y + 1); line(c, '#d9a441', 1.7, -6, y, 6, y + 1); } line(c, INK, 1.2, 3, -14.5, 5, -15.5); dot(c, '#7fd0ff', -4 + f, -22 - f, 1.2); } }); }
  function item(k, t) { const f = floor(t / 7) & 3; return spr('item' + k + (k === '$' || 'HSRF'.includes(k) ? f : 0), 30, 30, 15, 25, c => {
    if ('HSRF'.includes(k)) { const col = { H: '#3f8fe0', S: '#e0a93a', R: '#e8343f', F: '#ff7a2e' }[k]; shape(c, '#fff3d6', slab(-10, -19, 20, 18, 3)); shape(c, col, slab(-8, -17, 16, 14, 2)); c.save(); c.translate(-4.5, -14.5); glyph(c, k, '#ffffff', 1.9); c.restore(); if (f === 1) line(c, '#ffffff', 1.5, -7, -9, -1, -16); }
    if (k === 'B') { for (const x of [-5, 5]) { shape(c, '#c2304a', oval(x, -5, 5, 5)); line(c, INK, 1.4, x, -10, 0, -17); } shape(c, '#5fbf4a', oval(3, -17, 4, 2)); }
    if (k === '+') { shape(c, '#c7d2dd', slab(-10, -11, 20, 10, 3)); shape(c, '#e8343f', c2 => { c2.moveTo(0, -3.5); c2.lineTo(-5, -8); c2.quadraticCurveTo(-3, -12, 0, -9); c2.quadraticCurveTo(3, -12, 5, -8); c2.closePath(); }, { d: .8 }); shape(c, '#dfe8f7', slab(-10, -15, 20, 5, 2)); }
    if (k === '$') { const w = [8, 5, 2, 5][f]; shape(c, '#ffd23f', oval(0, -10, w, 8)); if (w > 4) shape(c, '#e0a020', oval(0, -10, w - 3.5, 4.5), { ink: 0, d: .8 }); } }); }
  const golden = t => spr('golden' + (floor(t / 9) & 3), 36, 40, 18, 34, c => { const f = floor(t / 9) & 3; for (let i = 0; i < 8; i++) line(c, '#fff3a0', 1.5, cos(i * PI / 4 + f * .2) * 13, -13 + sin(i * PI / 4 + f * .2) * 13, cos(i * PI / 4 + f * .2) * (15 + f), -13 + sin(i * PI / 4 + f * .2) * (15 + f)); shape(c, '#ffc928', poly(-6, -22, 4, -22, 4, -9, 11, -7, 11, -2, -6, -2), { d: 2 }); shape(c, '#fff0a0', slab(-7, -24, 12, 4)); });

  // ---------- shots ----------
  const shotArt = {
    pea: Q('pea', 12, 10, 6, 5, c => shape(c, '#8bea5a', oval(0, 0, 3, 3), { d: 1 })), slug: Q('slug', 18, 8, 9, 4, c => { shape(c, '#ffe45c', slab(-6, -1.6, 13, 3.2, 1.5), { ink: '#e07a1c', d: .6 }); }),
    ball: Q('ball', 14, 14, 7, 7, c => { dot(c, INK, 0, 0, 5); dot(c, '#ff4f8b', 0, 0, 4); dot(c, '#ffffff', 0, 0, 2.2); }), mud: Q('mud', 16, 16, 8, 8, c => shape(c, '#7a5a34', oval(0, 0, 5.5, 5))),
    shell: Q('shell', 16, 16, 8, 8, c => shape(c, '#3b3350', oval(0, 0, 5.5, 5.5), { d: 1.4, ink: '#ff8c2e' })), bomb: Q('bomb', 16, 18, 8, 10, c => { shape(c, '#3b3350', oval(0, 0, 4.5, 4.5)); dot(c, '#ffd23f', 2, -6, 1.8); }),
    cherry: Q('cherry', 16, 18, 8, 10, c => { shape(c, '#e8343f', oval(0, 0, 4.5, 4.5)); line(c, '#5fbf4a', 1.6, 0, -4, 3, -8); }), bubble: Q('bubble', 20, 20, 10, 10, c => { dot(c, INK, 0, 0, 8); dot(c, '#7fd0ff', 0, 0, 7); dot(c, '#bfe9f5', 0, 0, 5); dot(c, '#ffffff', -3, -3, 1.8); }),
    rock: Q('rock', 24, 24, 12, 12, c => shape(c, '#a8623c', poly(-8, -3, -4, -9, 4, -8, 9, -1, 6, 8, -5, 8))),
  };
  const rocketArt = (a, foe) => { const i = ((round(a / (PI / 8)) % 16) + 16) % 16; return spr('rkt' + i + foe, 30, 30, 15, 15, c => { c.rotate(i * PI / 8); shape(c, foe ? '#3b3350' : '#e8343f', slab(-7, -2.6, 12, 5.2)); shape(c, foe ? '#e8343f' : '#ffd23f', poly(5, -3, 10, 0, 5, 3)); shape(c, '#fff3d6', poly(-8, -5, -4, -2, -4, 2, -8, 5)); }); };
  const flame = i => spr('flame' + i, 40, 40, 20, 20, c => { const r = 5 + i * 1.5; dot(c, '#e8343f', 0, 0, r); dot(c, '#ff8c2e', -1, 0, r * .75); dot(c, '#ffe45c', -2, 0, r * .45); for (let k = 0; k < 4; k++) dot(c, k % 2 ? '#ff8c2e' : '#e8343f', cos(k * 1.7 + i) * r, sin(k * 1.7 + i) * r, 2.5); });
  const wave = i => spr('wave' + i, 26, 24, 13, 20, c => { shape(c, '#fff3d6', poly(-9, 0, -5, -9 - i * 2, -1, -5, 3, -13 + i * 2, 9, 0)); });
  function boom(size, v, i) {   // size 0 to 2, three different ones, eleven frames
    const R = [20, 34, 52][size], n = R * 2 + 30; return spr(['boom', size, v, i].join(), n, n, n / 2, n / 2, c => {
      const rnd = seeded(size * 31 + v * 7 + 3), blobs = Array.from({ length: 9 + size * 5 }, () => { const a = rnd() * TAU, d = rnd() * R * .7; return [cos(a) * d, sin(a) * d * .85, R * (.28 + rnd() * .3), rnd() * 3]; }); if (i === 0) { dot(c, '#ffffff', 0, 0, R * .8); return; }
      const cols = ['#ffffff', '#fff3a0', '#ffd23f', '#ff8c2e', '#e8502a', '#8a3a3a', '#5a4a5e', '#4a4258']; const age = b => i * .85 + b[3] * .6;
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
  return { INK, pixel, spr, put, tint, shape, oval, slab, poly, line, limb, dot, bar, rgb, seeded, hero, walrus, face, pan, crate, barrel, wall, roll, tub, pilot, nest, copter, tank, hut, captive, item, golden, shotArt, rocketArt, flame, wave, boom, text, FISH2, HERO, SKIN };
})();
