'use strict';
// Haymaker Hall: the hall, the ring and everything that moves in it. The stage is 600 tall with 0 across the middle.
(function (root) {
const A = root.Art, { INK, solid, flat, line, curve, ell, poly, box, path, star } = A, { sin, cos, PI, max, min, random } = Math;
const THEMES = [
  { sky: ['#ffb45e', '#ff7f6b', '#b24a86'], mat: '#f6e3b8', mat2: '#e7c98d', rope: ['#e8402f', '#ffffff', '#3f78d8'], post: '#3f78d8', apron: '#c23a3a', crowd: ['#7a2f6e', '#8f3a72', '#a84a74'] },
  { sky: ['#7a1230', '#a81e3c', '#5a0c2c'], mat: '#48c2b4', mat2: '#2fa39c', rope: ['#ffd21e', '#ffffff', '#ffd21e'], post: '#d98a12', apron: '#5a2a86', crowd: ['#3b0f34', '#4d163f', '#631f49'] },
  { sky: ['#14226b', '#2a49b8', '#18286e'], mat: '#5db8f2', mat2: '#3b93d8', rope: ['#ff4f4a', '#ffffff', '#ff4f4a'], post: '#ffd21e', apron: '#e8402f', crowd: ['#121c54', '#1b2a72', '#273b8e'] },
];
let W = 0, H = 0, D = 1, sc = 1, ox = 0, oy = 0, half = 400, low = 600, back, crowd = [], ring, now = 0, theme = 0, face2 = false;
const mk = f => { const c = document.createElement('canvas'); c.width = W * D; c.height = H * D; const g = c.getContext('2d'); g.setTransform(sc * D, 0, 0, sc * D, ox * D, oy * D); f(g); return c; };
function size(w, h, d, th, o = {}) {
  W = w; H = h; D = d; theme = th; const tall = h > w * 1.05; sc = tall ? min(w / 440, (h - (o.top ?? 70) - (o.foot || 0)) / (o.foot ? 585 : 640)) : h / 600; ox = o.cx ?? w / 2; oy = tall ? (o.top ?? 70) : 0; half = max(ox, w - ox) / sc + 20; low = (h - oy) / sc + 10; const up = -oy / sc - 10, T = THEMES[th]; let seed = 5; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  back = mk(c => {
    const g = c.createLinearGradient(0, up, 0, 360); g.addColorStop(0, T.sky[0]); g.addColorStop(.6, T.sky[1]); g.addColorStop(1, T.sky[2]); c.fillStyle = g; c.fillRect(-half, up, half * 2, low - up);
    if (th === 0) {
      flat(c, ell(-250, 130, 62, 62), '#ffe08a'); c.globalAlpha = .35; flat(c, ell(-250, 130, 92, 92), '#ffe08a'); c.globalAlpha = 1;
      for (let x = -half - 40, i = 0; x < half; i++) { const w = 90 + r() * 80, y = 120 + r() * 80; flat(c, poly(x, 400, x, y + 40, x + w / 2, y, x + w, y + 40, x + w, 400), i % 2 ? '#8f3a72' : '#7f3270'); for (let k = 0; k < 4; k++) flat(c, box(x + 16 + k % 2 * (w - 56), y + 62 + (k >> 1) * 44, 24, 28, 3), r() < .7 ? '#ffd76a' : '#5e2560'); x += w + 6; }
      flat(c, box(120, 60, 190, 74, 8), '#fff', 5); flat(c, box(130, 70, 170, 54, 5), '#e8402f'); c.fillStyle = '#fff'; c.font = '30px "Bowlby One",sans-serif'; c.textAlign = 'center'; c.fillText('BAKERY', 215, 108); line(c, INK, 6, 150, 134, 150, 200); line(c, INK, 6, 280, 134, 280, 200);
      for (let x = -half - 60; x < half; x += 260) { curve(c, INK, 3, x, 34, x + 130, 100, x + 260, 34); for (let i = 1; i < 8; i++) { const k = i / 8, y = 34 + 132 * k * (1 - k); c.globalAlpha = .4; flat(c, ell(x + 260 * k, y + 9, 15, 15), '#fff0a0'); c.globalAlpha = 1; flat(c, ell(x + 260 * k, y + 8, 6, 8), ['#fff6c0', '#ffd21e', '#ff9d5c'][i % 3], 2.5); } }
    } else if (th === 1) {
      flat(c, box(-330, up, 660, 420, 0), '#f2a24a'); const sun = path(p => { for (let i = 0; i < 18; i++) { const a = i * PI / 9; p.moveTo(0, 250); p.lineTo(cos(a) * 700, 250 + sin(a) * 700); p.lineTo(cos(a + .17) * 700, 250 + sin(a + .17) * 700); p.closePath(); } }); c.save(); c.clip(box(-330, up, 660, 420, 0)); flat(c, sun, '#ffbf5e'); c.restore();
      for (const s of [-1, 1]) for (let i = 0; i * 34 < half - 200; i++) { const x = s * (225 + i * 34); solid(c, path(p => { p.moveTo(x - 18, up); p.lineTo(x + 18, up); p.lineTo(x + 18 + s * 6, 400); p.lineTo(x - 18 + s * 6, 400); p.closePath(); }), i % 2 ? '#a81e3c' : '#c42a48', { d: 8, lw: 3 }); }
      for (let x = -half; x < half; x += 110) solid(c, path(p => { p.moveTo(x, up); p.lineTo(x + 110, up); p.lineTo(x + 110, 34); p.quadraticCurveTo(x + 55, 100, x, 34); p.closePath(); }), '#c42a48', { d: 8, lw: 4 }); for (let x = -half; x < half; x += 110) curve(c, '#ffd21e', 7, x, 36, x + 55, 98, x + 110, 36);
    } else {
      for (let i = -4; i < 5; i++) { c.globalAlpha = .13; flat(c, poly(i * 150 - 16, up, i * 150 + 16, up, i * 90 + 120, 400, i * 90 - 120, 400), '#cfe4ff'); } c.globalAlpha = 1; for (let i = -7; i < 8; i++) { solid(c, box(i * 105 - 26, 8, 52, 26, 6), '#0e174a', { d: 4, lw: 3 }); flat(c, ell(i * 105, 32, 19, 7), '#fff8d0'); }
      flat(c, box(-half, 58, half * 2, 54, 0), '#0e174a'); c.fillStyle = '#ffd21e'; c.font = '34px "Bowlby One",sans-serif'; c.textAlign = 'center'; for (let x = 0; x < half + 300; x += 420) for (const s of x ? [-1, 1] : [1]) c.fillText('HAYMAKER HALL', s * x, 98);
      for (let i = 0; i < 90; i++) { c.globalAlpha = .3 + r() * .6; flat(c, ell((r() * 2 - 1) * half, 130 + r() * 170, 1.6, 1.6), '#fff'); } c.globalAlpha = 1;
    }
  });
  crowd = [0, 1, 2].map(k => mk(c => { const y = 238 + k * 40, col = T.crowd[k]; for (let x = -half - r() * 30; x < half + 40; x += 44 + r() * 16) { const s = .9 + r() * .3 + k * .12, h = r() * 12, q = r(); c.save(); c.translate(x, y + h); c.scale(s, s); c.fillStyle = col; c.fill(path(p => { p.moveTo(-26, 220); p.lineTo(-26, 34); p.quadraticCurveTo(-22, 18, 0, 18); p.quadraticCurveTo(22, 18, 26, 34); p.lineTo(26, 220); p.closePath(); })); c.fill(ell(0, 0, 15, 18)); if (q < .2) c.fill(box(-17, -26, 34, 14, 5)); else if (q < .4) c.fill(ell(0, -10, 20, 15)); else if (q < .5) { c.fill(ell(-11, -18, 7, 7)); c.fill(ell(11, -18, 7, 7)); } if (r() < .3) for (const m of [-1, 1]) { line(c, col, 11, m * 22, 38, m * 34, 2); } c.fillStyle = A.lite(col); c.globalAlpha = .22; c.fill(ell(-5, -6, 7, 9)); c.restore(); } }));
  ring = mk(c => {
    const g = c.createLinearGradient(0, 388, 0, 700); g.addColorStop(0, T.mat2); g.addColorStop(.4, T.mat); g.addColorStop(1, T.mat); const e = x => 350 + (x - 388) * .95, B = max(low, 700);
    flat(c, box(-half, 372, half * 2, B, 0), T.apron); c.fillStyle = g; const mat = poly(-e(388), 388, e(388), 388, e(B), B, -e(B), B); c.fill(mat); c.save(); c.clip(mat); c.globalAlpha = .5; c.strokeStyle = '#fff'; c.lineWidth = 9; c.stroke(ell(0, 520, 250, 88)); c.globalAlpha = .28; star(c, 0, 0, 0, '#fff', 0); c.save(); c.translate(0, 522); c.scale(1, .36); star(c, 0, 10, 200, '#fff', 0); c.restore(); c.restore(); c.globalAlpha = 1; c.strokeStyle = INK; c.lineWidth = 5; c.stroke(mat);
    for (const s of [-1, 1]) T.rope.forEach((col, i) => { const y = 238 + i * 48; for (const [q, w] of [[INK, 15], [col, 8]]) line(c, q, w, s * 350, y, s * (350 + half), y + half * 1.05 * (.25 + i * .32)); }); T.rope.forEach((col, i) => { const y = 238 + i * 48; for (const [q, w] of [[INK, 14], [col, 7]]) curve(c, q, w, -350, y, 0, y + 9, 350, y); });
    for (const s of [-1, 1]) { solid(c, box(s * 356 - 15, 206, 30, 196, 7), T.post, { d: 8 }); for (let i = 0; i < 3; i++) solid(c, box(s * 350 - 15, 224 + i * 48, 30, 28, 7), T.rope[i], { d: 5, lw: 4 }); flat(c, ell(s * 356, 204, 17, 9), '#fff', 4); }
  });
}
// ---------- moving parts ----------
let foe, you, bits = [], hits = [], shake = 0, foeA = 1, cheer = 0, dark = 0, flashG = 0, words = null, cueA = 0;
function reset() { foe = { ...A.POSE.hi }; you = { ...A.YOU.idle }; bits = []; hits = []; shake = 0; foeA = 1; cheer = 0; dark = 0; words = null; flashG = 0; }
const FY = 462, YY = 646, ZF = .88;
const FXHI = () => [foe.x * ZF + foe.hx, FY + foe.y - 282 * ZF], FXLO = () => [foe.x * ZF, FY + foe.y - 158 * ZF];
function burst(x, y, big, col = '#fff') { hits.push({ x, y, r: big ? 92 : 50, t: 0, a: random() * 6, col }); for (let i = 0; i < (big ? 16 : 7); i++) { const a = random() * 7, v = 2 + random() * (big ? 9 : 5); bits.push({ x, y, vx: cos(a) * v, vy: sin(a) * v - 3, g: .3, r: 3 + random() * 5, t: 0, n: 34, col: random() < .6 ? '#dff6ff' : col, k: 0 }); } }
function event(e, S, calm) {
  const [k, a, b, c] = e;
  if (k === 'land') { const [x, y] = a ? FXHI() : FXLO(); burst(x + (random() - .5) * 26, y + (random() - .5) * 18, b || c === 'counter', b ? '#ffd21e' : c === 'counter' ? '#7fe0ff' : '#ffd21e'); if (!calm) shake = max(shake, b ? 20 : c === 'counter' ? 11 : 4); if (b || c === 'counter') cheer = 60; if (c === 'counter') words = { s: 'Counter!', t: 0, n: 46 }; }
  else if (k === 'block') { const [x, y] = a ? FXHI() : FXLO(); hits.push({ x, y: y + 14, r: 30, t: 0, a: 0, col: '#c9d4ee', dull: 1 }); }
  else if (k === 'hurt') { burst(you.x, YY - 190, a.dmg > 20, '#ff6b5e'); if (!calm) shake = a.dmg > 20 ? 24 : 12; }
  else if (k === 'guard') hits.push({ x: 0, y: YY - (a === 'H' ? 216 : 150), r: 34, t: 0, a: 0, col: '#c9d4ee', dull: 1 });
  else if (k === 'glint') { flashG = 20; } else if (k === 'big') words = { s: a, t: 0, n: 70, foe: 1 };
  else if (k === 'foedown') { cheer = 260; if (!calm) shake = 22; } else if (k === 'end' && a) { cheer = 9999; for (let i = 0; i < 130; i++) bits.push({ x: (random() * 2 - 1) * min(half, 480), y: -random() * 500, vx: 0, vy: 2 + random() * 2, g: 0, r: 5 + random() * 5, t: 0, n: 900, col: ['#ff4f4a', '#ffd21e', '#4fc8ff', '#5fd08a', '#fff'][i % 5], k: 1 }); }
}
function foeGoal(S) {
  const o = S.o, x = Sim.hitOf(S), sway = sin(now * .045) * (S.f.id === 'toes' ? 34 : 16); let n = 'hi', right = false, r = .2, add = 0;
  if (S.st === 'intro') return [A.POSE[S.t < 66 ? 'cheer' : 'hi'], .16, 0];
  if (o.st === 'idle') { n = o.guard; add = sway; } else if (o.st === 'flinch' || o.st === 'stun' && o.t < 13) { n = o.hi ? 'hurtHi' : 'hurtLo'; right = o.side > 0; r = .5; } else if (o.st === 'stun') n = 'stun'; else if (o.st === 'reel') { n = 'reel'; r = .18; }
  else if (o.st === 'open') { n = 'open'; r = .17; } else if (o.st === 'cheer') { n = 'cheer'; r = .14; } else if (o.st === 'down') { n = 'down'; r = .11; } else if (o.st === 'rise') n = 'rise';
  else if (x) { right = x.pose.endsWith('R'); const base = x.pose.replace(/[LR]$/, ''); if (o.st === 'tell') { n = base + '0'; r = o.k ? .34 : .22; const d = Sim.tellOf(S); if (d - o.t < 25 || d > 60) add = sin(now * 1.9) * (d > 60 ? 1 + o.t / d * 5 : 1.5); if (x.van) { add += (right ? 105 : -105) * (o.t > 12 ? 1 : 0); if (o.t < x.van) r = .4; } if (x.spin && o.t < 34) { n = 'cheer'; right = o.t % 12 < 6; add = sin(o.t * .5) * 40; } } else { n = base + '1'; r = .62; } }
  return [A.target(n, right), r, add];
}
function youGoal(S) {
  const p = S.p; if (S.st === 'odown' || p.st === 'win') return [{ ...A.YOU[p.st === 'win' ? 'win' : 'idle'], x: -135 }, .1]; const R = p.side > 0;
  if (p.st === 'dodge') return p.t < 23 ? [A.youTarget('dodge', !R ? 1 : 0), .42] : [A.YOU.idle, .3]; if (p.st === 'duck') return p.t < 46 ? [A.YOU.duck, .42] : [A.YOU.idle, .3];
  if (p.st === 'punch') return p.t < 9 ? [A.youTarget(p.hi ? 'jabHi' : 'jabLo', R), .62] : [A.YOU.idle, .35]; if (p.st === 'ko') return p.t < 9 ? [A.YOU.wind, .4] : p.t < 25 ? [A.YOU[p.hi ? 'koHi' : 'koLo'], .55] : [A.YOU.idle, .25];
  if (p.st === 'hurt') return [A.YOU.hurt, .4]; if (p.st === 'down') return [A.YOU.down, .12]; return [A.YOU[S.up ? 'high' : 'idle'], .34];
}
function frame(c, S, dt, o = {}) {
  now += dt * 60; const K = r => 1 - Math.pow(1 - r, dt * 60), q = o.freeze ? 0 : 1;
  if (q) { const [g, r, add] = foeGoal(S); A.blend(foe, { ...g, x: g.x + add }, K(r)); foe.face = g.face; const [y, yr] = youGoal(S); A.youBlend(you, y, K(yr)); }
  const x = Sim.hitOf(S), t = S.o.t, tell = S.o.st === 'tell' && S.st === 'fight'; const van = tell && x.van; foeA = van && t < x.van ? max(0, foeA - dt * 7) : min(1, foeA + dt * 6);
  dark += ((tell && x.lamp && t < 60 ? .72 : 0) - dark) * K(.09); cheer = max(0, cheer - dt * 60); shake *= Math.pow(.86, dt * 60);
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back, 0, 0); const hop = cheer > 0 ? 9 : 2; [0, 1, 2].forEach(i => c.drawImage(crowd[i], 0, sin(now * (cheer > 0 ? .24 : .05) + i * 2.1) * hop * sc * D)); c.drawImage(ring, 0, 0);
  const jx = (random() - .5) * shake, jy = (random() - .5) * shake; c.setTransform(sc * D, 0, 0, sc * D, (ox + jx * sc) * D, (oy + jy * sc) * D);
  c.globalAlpha = .28 * foeA; flat(c, ell(foe.x * ZF * (S.o.st === 'down' ? 0 : 1), FY + 3, S.o.st === 'down' ? 190 : 104 * S.f.sizeW, 17), INK); c.globalAlpha = 1;
  if (dark > .01) { c.fillStyle = `rgba(16,8,40,${dark})`; c.fillRect(-half, -oy / sc - 9, half * 2, low + 200); }
  const drawFoe = g => { g.save(); g.translate(0, FY); g.scale(ZF, ZF); A.fighter(g, S.f.id, foe, now, { steam: tell && x.steam, sign: tell && x.sign ? x.sign : 0, dir: x && x.sign ? (x.ok === 'L' ? -1 : 1) * x.sign : 0, gold: tell && x.gold && (now >> 2) % 2 ? (x.pose.endsWith('L') ? -1 : 1) : 0, still: S.o.st === 'down' }); g.restore(); };
  if (foeA > .98) drawFoe(c); else { if (foeA > .02) { c.save(); c.globalAlpha = 1; c.beginPath(); for (let i = 0; i < 12; i++) c.rect(-300, 60 + i * 36, 600, 36 * foeA); c.clip(); drawFoe(c); c.restore(); } if (van) for (let i = 0; i < 9; i++) { const a = i * 2.4, k = min(1, t / x.van); c.globalAlpha = (1 - k) * .8; flat(c, ell(cos(a) * 80 * (k + .4), 300 + sin(a) * 110, 40 * (1 - k * .4), 34), i % 2 ? '#c9a6ff' : '#fff'); } c.globalAlpha = 1; }
  if (S.o.st === 'stun' || S.o.st === 'open' || S.o.st === 'down' && S.t > 24) { const dn = S.o.st === 'down', hx = dn ? 96 : foe.x * ZF + foe.hx, hy = dn ? FY - 46 : FY + foe.y - 372 * ZF * S.f.sizeW; for (let i = 0; i < 4; i++) { const a = now * .09 + i * PI / 2; star(c, hx + cos(a) * 48, hy + sin(a) * 11, 9, '#ffd21e', 3); } }
  if (flashG > 0) { flashG -= dt * 60 * q; const g = x && x.pose.endsWith('R'), two = x && !/[LR]$/.test(x.pose), pts = two ? [[foe.lx, foe.ly], [foe.rx, foe.ry]] : g ? [[foe.rx, foe.ry]] : [[foe.lx, foe.ly]]; if (tell) for (const [a, b] of pts) { const R = 46 * sin(max(0, flashG) / 20 * PI); c.save(); c.translate((foe.x + a) * ZF, FY + (foe.y + b * S.f.sizeW) * ZF - 6); c.rotate(now * .06); flat(c, path(p => { for (let i = 0; i < 8; i++) { const e = i * PI / 4, r = i % 2 ? R * .2 : R; p.lineTo(cos(e) * r, sin(e) * r); } p.closePath(); }), '#fff', 3); c.restore(); } }
  if (tell && x.ball || S.o.st === 'strike' && x && x.ball) { const k = S.o.st === 'strike' ? 1.5 : .4 + t / Sim.tellOf(S) * .5, R = x.pose.endsWith('R'); solid(c, ell((foe.x + (R ? foe.rx : foe.lx)) * ZF, FY + (foe.y + (R ? foe.ry : foe.ly) * 1.1) * ZF, 40 * k, 38 * k), '#fff', { shade: '#a9c6ea' }); }
  c.save(); c.translate(0, YY); c.globalAlpha = .2; flat(c, ell(you.x, 74, 62, 12), INK); c.globalAlpha = 1; A.you(c, you, now, S.p.meter >= 100); c.restore();
  if (o.cue && tell && !x.fake && t > (van ? x.van : 6)) cue(c, x.ok);
  for (const h of hits) { h.t += dt * 60; const k = h.t / 13; if (k > 1) continue; const R = h.r * (.55 + k * .6); c.globalAlpha = 1 - k * k; if (h.dull) { c.strokeStyle = '#fff'; c.lineWidth = 7 * (1 - k); c.stroke(ell(h.x, h.y, R, R * .8)); } else { c.save(); c.translate(h.x, h.y); c.rotate(h.a); const sp = (r, col, w) => flat(c, path(p => { for (let i = 0; i < 18; i++) { const a = i * PI / 9, e = i % 2 ? r * .52 : r * (i % 4 ? .85 : 1); p.lineTo(cos(a) * e, sin(a) * e); } p.closePath(); }), col, w); sp(R, h.col, 4); sp(R * .6, '#fff', 0); c.restore(); } c.globalAlpha = 1; } hits = hits.filter(h => h.t < 13);
  for (const b of bits) { const f = dt * 60; b.t += f; b.x += b.vx * f + (b.k ? sin(b.t * .06 + b.r * 9) * 1.2 : 0); b.y += b.vy * f; b.vy += b.g * f; if (b.k && b.y > low) b.y = -40; if (b.k) flat(c, box(b.x, b.y, b.r, b.r * (1.3 * Math.abs(sin(b.t * .1 + b.r)) + .2), 1), b.col); else flat(c, ell(b.x, b.y, b.r * (1 - b.t / b.n) + .5, b.r * (1 - b.t / b.n) + .5), b.col, 2); } bits = bits.filter(b => b.t < b.n);
  if (words) { words.t += dt * 60 * q; const k = min(1, words.t / 7); if (words.t > words.n) words = null; else { c.save(); c.translate(0, 124); c.scale(k * (1.25 - k * .25), k * (1.25 - k * .25)); c.font = '38px "Bowlby One",Impact,sans-serif'; c.textAlign = 'center'; const m = min(1, (sc ? (W / sc - 24) : 400) / c.measureText(words.s).width); c.scale(m, m); c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText(words.s, 0, 0); c.fillStyle = words.foe ? '#ff9d3c' : '#7fe0ff'; c.fillText(words.s, 0, 0); c.restore(); } }
}
function cue(c, ok) {
  const arrow = (x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); const p = poly(34, 0, 4, -28, 4, -12, -24, -12, -24, 12, 4, 12, 4, 28), k = 1 + sin(now * .3) * .1; c.scale(k, k); flat(c, p, '#7fff9e', 5); c.restore(); };
  if (ok.includes('L')) arrow(-142, YY - 160, PI); if (ok.includes('R')) arrow(142, YY - 160, 0); if (ok === 'DH' || ok.includes('D') && !ok.includes('L')) arrow(-120, YY - 130, PI / 2);
}
// A head for the fight list. Locked ones are shadows.
function portrait(id, px, locked) { const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), k = px / 215; g.scale(k, k); g.translate(107, 385); A.fighter(g, id, { ...A.POSE.lo, face: 'mean' }, 8, { still: 1 }); if (locked) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = INK; g.globalAlpha = .82; g.fillRect(0, 0, px, px); } return c; }
for (const f of Sim.FIGHTERS) f.sizeW = A.L[f.id].size;
root.View = { size, reset, event, frame, portrait, get sc() { return sc; }, set cheer(v) { cheer = v; } };
})(window);
