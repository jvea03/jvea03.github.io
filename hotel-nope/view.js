'use strict';
// Hotel Nope: all the drawing. Everything is drawn in code, in room units (960 x 540).
const View = (() => {
const { W, H, F, CE, PW, PH, ROOMS } = Sim, INK = '#1b1426', BRASS = '#e8b04a', TAU = Math.PI * 2;
const THEMES = [
  { name: 'The lobby', wall: '#1f8a83', pat: '#2a9c94', dado: '#7a3b2e', dado2: '#92493a', carpet: '#c9303e', carpet2: '#f0b64b', under: '#5a2c2a', kind: 0 },
  { name: 'The dining room', wall: '#d9973a', pat: '#e6a94f', dado: '#3d4a3a', dado2: '#4d5d49', carpet: '#2f6b4f', carpet2: '#f4e3b8', under: '#3a2b22', kind: 1 },
  { name: 'The laundry', wall: '#9fd0c4', pat: '#b4ded3', dado: '#5f8fa6', dado2: '#75a5bb', carpet: '#e9e2cf', carpet2: '#d0604c', under: '#50606b', kind: 2 },
  { name: 'The pool', wall: '#3f7fd0', pat: '#5592de', dado: '#e8efe9', dado2: '#cfe0e4', carpet: '#f2c85b', carpet2: '#ffffff', under: '#235a8f', kind: 3 },
  { name: 'The mirror wing', wall: '#6b3f8f', pat: '#7b4ca2', dado: '#2c2147', dado2: '#3a2d5c', carpet: '#d65a9a', carpet2: '#ffd9ec', under: '#2a1c40', kind: 4 },
  { name: 'The penthouse', wall: '#8f1f33', pat: '#a32a40', dado: '#23202c', dado2: '#343040', carpet: '#2b2a35', carpet2: '#e8b04a', under: '#17141c', kind: 5 },
  { name: 'The attic', wall: '#6a4a35', pat: '#7a583f', dado: '#4a3226', dado2: '#5c4031', carpet: '#a9794a', carpet2: '#d9b27a', under: '#2f2019', kind: 6 },
  { name: 'The roof', wall: '#1d2a55', pat: '#f6e7a8', dado: '#3a3350', dado2: '#4a4266', carpet: '#59607a', carpet2: '#8d95b3', under: '#262238', kind: 7 },
  { name: 'The cellar', wall: '#4d4650', pat: '#5b535f', dado: '#38313c', dado2: '#463e4b', carpet: '#8a7f86', carpet2: '#b7abb0', under: '#2a242d', kind: 8 },
  { name: 'The greenhouse', wall: '#a9d6b0', pat: '#7fbd8b', dado: '#3f7a52', dado2: '#4f8f63', carpet: '#7a5236', carpet2: '#a8d46a', under: '#4a3020', kind: 9 },
  { name: 'The theatre', wall: '#7a1526', pat: '#941d31', dado: '#3b1420', dado2: '#54202f', carpet: '#b98a4a', carpet2: '#f0d69a', under: '#2b1218', kind: 10 },
  { name: 'The library', wall: '#5a3d2a', pat: '#6d4b34', dado: '#3a281d', dado2: '#4b3526', carpet: '#2f5d50', carpet2: '#d9b36a', under: '#241811', kind: 11 },
  { name: 'Floor 13', wall: '#2b2f36', pat: '#3a3f48', dado: '#1a1d22', dado2: '#262a31', carpet: '#6f7785', carpet2: '#c5ccd8', under: '#101216', kind: 12 },
  { name: 'The casino', wall: '#0f6b4a', pat: '#168259', dado: '#3a1030', dado2: '#541a46', carpet: '#b3202e', carpet2: '#ffd05c', under: '#23091d', kind: 4 },
  { name: 'The boiler room', wall: '#7c3a26', pat: '#8f4731', dado: '#33292b', dado2: '#443739', carpet: '#5a5f68', carpet2: '#ff9b3d', under: '#1f1a1c', kind: 8 },
  { name: 'The cold store', wall: '#bfe3f2', pat: '#d6f0fa', dado: '#6fa3c0', dado2: '#86b8d3', carpet: '#e6f7ff', carpet2: '#8fd0ee', under: '#41718c', kind: 2 },
  { name: 'The spa', wall: '#6cc3bd', pat: '#82d2cc', dado: '#e9dcc3', dado2: '#d8c8a9', carpet: '#f3f0e6', carpet2: '#5fb3ad', under: '#2f6b68', kind: 3 },
  { name: 'The clock tower', wall: '#3f4a63', pat: '#4d5a77', dado: '#2b2433', dado2: '#3a3145', carpet: '#8a5a34', carpet2: '#e8b04a', under: '#221a22', kind: 13 },
  { name: 'The moon annexe', wall: '#0f1226', pat: '#d8dcf0', dado: '#4d5068', dado2: '#5d6180', carpet: '#b9bccb', carpet2: '#8f93a8', under: '#3b3d52', kind: 14 },
  { name: 'The top floor', wall: '#c79a3c', pat: '#d6ad55', dado: '#5a1a2a', dado2: '#742438', carpet: '#8f1f33', carpet2: '#ffe9b5', under: '#33101a', kind: 5 },
];
let c, T = THEMES[0], time = 0;

function box(x, y, w, h, r, fill, line = 3) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } }
function dot(x, y, r, fill, line = 0, ry = r) { c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, TAU); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } }
function poly(pts, fill, line = 3, shut = true) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (shut) c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.lineWidth = line; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); } }
function text(t, x, y, size, fill, font = 'Limelight, serif') { c.font = `${size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fill; c.fillText(t, x, y); }
const JOST = 'Jost, sans-serif', rnd = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5; return v - Math.floor(v); };

// ---------- the room behind everything, painted once per room ----------
function wallpaper() {
  c.fillStyle = T.wall; c.fillRect(0, 0, W, H); c.fillStyle = c.strokeStyle = T.pat; c.lineWidth = 3;
  if (T.kind === 0) for (let y = 40; y < 360; y += 52) for (let x = (y / 52 | 0) % 2 * 26; x < W + 30; x += 52) { c.beginPath(); c.moveTo(x, y - 22); c.quadraticCurveTo(x + 18, y, x, y + 22); c.quadraticCurveTo(x - 18, y, x, y - 22); c.fill(); dot(x + 26, y, 3, T.pat); }
  if (T.kind === 1) for (let x = 0; x < W; x += 48) { c.fillRect(x, 0, 24, 360); c.fillRect(x + 34, 0, 3, 360); }
  if (T.kind === 2) for (let y = 40; y < 360; y += 34) for (let x = (y / 34 | 0) % 2 * -34; x < W; x += 68) { c.beginPath(); c.roundRect(x + 2, y + 2, 64, 30, 4); c.fill(); }
  if (T.kind === 3) for (let y = 40; y < 360; y += 24) for (let x = 0; x < W; x += 24) { c.globalAlpha = .35 + rnd(x * 3 + y) * .65; c.fillRect(x + 1, y + 1, 22, 22); } c.globalAlpha = 1;
  if (T.kind === 4) for (let x = 30; x < W; x += 60) for (let y = 70; y < 360; y += 72) { c.beginPath(); c.moveTo(x, y - 32); c.lineTo(x + 24, y); c.lineTo(x, y + 32); c.lineTo(x - 24, y); c.closePath(); c.stroke(); dot(x, y, 5, T.pat); }
  if (T.kind === 8) for (let y = 20; y < 360; y += 40) for (let x = (y / 40 | 0) % 2 * -40; x < W; x += 80) { c.beginPath(); c.roundRect(x + 2, y + 2, 76, 36, 8); c.globalAlpha = .5 + rnd(x + y * 7) * .5; c.fill(); c.globalAlpha = 1; }
  if (T.kind === 9) { for (let x = 0; x < W; x += 120) { c.fillStyle = '#d5f0f0'; c.fillRect(x + 8, 70, 104, 260); c.fillStyle = 'rgba(255,255,255,.5)'; poly([[x + 20, 330], [x + 60, 70], [x + 80, 70], [x + 40, 330]], 'rgba(255,255,255,.45)', 0); } for (let i = 0; i < 40; i++) { const x = rnd(i) * W, h = 30 + rnd(i + 60) * 110; c.strokeStyle = '#3f7a52'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, 350); c.quadraticCurveTo(x + 10, 350 - h / 2, x, 350 - h); c.stroke(); for (let k = 0; k < 4; k++) dot(x + (k % 2 ? 9 : -9), 350 - h + k * h / 5, 10, k % 2 ? '#5fae6c' : '#4a9a5b', 0, 6); } }
  if (T.kind === 10) { for (let x = 0; x < W; x += 40) { c.fillRect(x, 0, 18, 360); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + 30, 0, 10, 360); c.fillStyle = T.pat; } for (let x = 0; x < W; x += 160) { c.beginPath(); c.ellipse(x + 80, 60, 84, 46, 0, 0, Math.PI); c.fillStyle = '#a82238'; c.fill(); c.lineWidth = 5; c.strokeStyle = BRASS; c.stroke(); } }
  if (T.kind === 11) for (let y = 70; y < 350; y += 70) { for (let x = 4, i = y; x < W; i++) { const w = 9 + rnd(i) * 12, h = 38 + rnd(i + 500) * 20; c.fillStyle = ['#8f3b35', '#3d6b78', '#b98a3e', '#5b6b3c', '#6d4a7a'][rnd(i + 900) * 5 | 0]; c.globalAlpha = .55; c.fillRect(x, y + 62 - h, w, h); c.globalAlpha = 1; x += w + 2; } c.fillStyle = T.dado; c.fillRect(0, y + 62, W, 7); }
  if (T.kind === 12) { for (let x = 0; x < W; x += 64) for (let y = 40; y < 360; y += 64) { c.save(); c.translate(x + 32, y + 32); c.rotate((rnd(x + y) - .5) * .5); c.globalAlpha = .3 + rnd(x * y + 3) * .7; text(rnd(x + y * 3) > .8 ? '13' : '?', 0, 0, 34, T.pat); c.restore(); } }
  if (T.kind === 13) for (const [x, y, r] of [[130, 170, 74], [262, 250, 52], [480, 160, 98], [650, 262, 58], [820, 170, 82]]) { c.save(); c.translate(x, y); for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.fillRect(-9, -r - 11, 18, 22); } dot(0, 0, r, T.pat); dot(0, 0, r * .72, T.wall); for (let i = 0; i < 3; i++) { c.rotate(TAU / 6); c.fillStyle = T.pat; c.fillRect(-6, -r * .75, 12, r * 1.5); } dot(0, 0, 13, BRASS, 3); c.restore(); }
  if (T.kind === 14) { for (let i = 0; i < 110; i++) dot(rnd(i) * W, rnd(i + 200) * 340, .8 + rnd(i + 90) * 1.7, T.pat); dot(760, 160, 58, '#4f8fd6'); c.save(); c.beginPath(); c.arc(760, 160, 58, 0, TAU); c.clip(); for (const [x, y, r, q] of [[735, 135, 26, 14], [785, 170, 24, 18], [745, 195, 18, 9]]) dot(x, y, r, '#6fbf73', 0, q); c.restore(); for (let i = 0; i < 9; i++) dot(i * 120, 372, 90, '#6a6e88', 0, 30 + rnd(i) * 40); }
  if (T.kind === 6) { for (let x = 0; x < W; x += 60) { c.fillRect(x, 0, 3, 360); c.fillRect(x + 20 + rnd(x) * 20, 80 + rnd(x + 1) * 220, 8, 8); } for (const x of [120, 480, 840]) { box(x - 13, 0, 26, 400, 0, T.dado, 3); poly([[x - 13, 190], [x - 90, 60], [x - 62, 60], [x - 13, 145]], T.dado); poly([[x + 13, 190], [x + 90, 60], [x + 62, 60], [x + 13, 145]], T.dado); } }
  if (T.kind === 7) { for (let i = 0; i < 70; i++) dot(rnd(i) * W, rnd(i + 200) * 330, 1 + rnd(i + 90) * 1.6, T.pat); dot(800, 130, 42, '#fff3c9'); dot(784, 120, 38, T.wall); for (let i = 0; i < 16; i++) { const h = 50 + rnd(i + 7) * 130; c.fillStyle = '#151d3f'; c.fillRect(i * 62, 360 - h, 56, h + 10); for (let y = 372 - h; y < 340; y += 20) for (const k of [10, 32]) if (rnd(i * 31 + y + k) > .5) { c.fillStyle = '#e8b04a'; c.fillRect(i * 62 + k, y, 9, 10); } } }
  if (T.kind === 5) for (let y = 60; y < 400; y += 40) for (let x = (y / 40 | 0) % 2 * 40; x < W + 80; x += 80) for (let r = 38; r > 6; r -= 11) { c.beginPath(); c.arc(x, y, r, Math.PI, TAU); c.stroke(); }
}
function frameArt(x, y, w, h, i) {
  box(x - 8, y - 8, w + 16, h + 16, 3, BRASS); box(x, y, w, h, 1, ['#f6e7c8', '#cfe3e6', '#e9cfd6'][i % 3]); c.save(); c.beginPath(); c.rect(x + 2, y + 2, w - 4, h - 4); c.clip();
  const m = x + w / 2, b = y + h;
  if (i % 4 === 0) { box(m - 18, b - 46, 36, 60, 5, '#8a4632'); dot(m + 9, b - 18, 3, BRASS, 2); }                                            // portrait of a door
  if (i % 4 === 1) { dot(m, b - 6, 34, '#53708a', 3); dot(m, b - 42, 17, '#f0c79c', 3); c.fillStyle = INK; c.fillRect(m - 14, b - 40, 28, 5); dot(m - 7, b - 45, 2.5, INK); dot(m + 7, b - 45, 2.5, INK); }   // the founder
  if (i % 4 === 2) { poly([[x, b], [x + w * .35, y + 22], [x + w * .6, b - 14], [x + w * .75, y + 34], [x + w, b]], '#5f8f6a'); dot(x + w - 18, y + 18, 9, '#f2a43c', 2); }
  if (i % 4 === 3) { c.save(); c.translate(m, b); guest(0, 0, { face: 1, t: 0, sad: 1 }); c.restore(); }                                             // a former guest
  c.restore();
}
function sconce(x, y) { const g = c.createRadialGradient(x, y - 8, 4, x, y - 8, 150); g.addColorStop(0, 'rgba(255,236,170,.5)'); g.addColorStop(1, 'rgba(255,236,170,0)'); c.fillStyle = g; c.fillRect(x - 150, y - 158, 300, 300); box(x - 4, y, 8, 24, 3, BRASS, 2.5); poly([[x - 15, y + 4], [x - 9, y - 20], [x + 9, y - 20], [x + 15, y + 4]], '#fff3c9', 2.5); }
function ceiling() { c.fillStyle = T.dado; c.fillRect(-40, -40, W + 80, CE + 28); c.fillStyle = BRASS; c.fillRect(-40, CE - 14, W + 80, 5); c.fillStyle = T.dado2; c.fillRect(-40, CE - 9, W + 80, 9); c.fillStyle = INK; c.fillRect(-40, CE - 1, W + 80, 3); for (let x = 10; x < W; x += 40) { c.fillStyle = T.dado2; c.fillRect(x, 6, 22, 32); } }
function backdrop(ctx, n, sims) {
  c = ctx; T = THEMES[n / 5 | 0]; const L = ROOMS[n], base = L.y || F; wallpaper();
  const top = base - 96; c.fillStyle = T.dado; c.fillRect(0, top, W, H); c.fillStyle = T.dado2; for (let x = 12; x < W; x += 62) { c.beginPath(); c.roundRect(x, top + 20, 46, 62, 3); c.fill(); }
  c.fillStyle = BRASS; c.fillRect(0, top, W, 5); c.fillStyle = INK; c.fillRect(0, top + 5, W, 2);
  const busy = (x, w) => L.e.some(e => (e.k === 'sign' ? Math.abs(e.x - x) < w / 2 + 130 : (e.sk === 'ledge' || e.sk === 'block' || e.k === 'fake') && e.x < x + w && e.x + e.w > x - w && e.y < base - 90));
  for (let i = 0; i < 3; i++) { const x = 200 + i * 280 + (rnd(n * 9 + i) - .5) * 50, y = base - 262 + rnd(n + i) * 26; if ((T.kind < 6 || T.kind === 10) && !busy(x, 50) && !L.dark && base === F) frameArt(x - 34, y, 68, 84, n + i * 3); }
  if (T.kind !== 7 && T.kind !== 14) for (let i = 0; i < 4; i++) sconce(60 + i * 280, base - 170);
  if (T.kind === 7) { box(-10, CE - 14, W + 20, 13, 0, T.dado2); for (let x = 24; x < W; x += 48) { dot(x, CE + 6, 4, ['#ffd05c', '#ff8f86', '#9fe0ff'][x / 48 % 3 | 0], 1.5); } } else if (n !== 6) ceiling(); else { c.fillStyle = '#120d18'; c.fillRect(0, 0, W, CE + 2); }
  // under the floor: a dark shaft
  const g = c.createLinearGradient(0, base, 0, H); g.addColorStop(0, '#2a1d33'); g.addColorStop(1, '#08060c'); c.fillStyle = g; c.fillRect(0, base, W, H - base);
  c.fillStyle = 'rgba(255,255,255,.04)'; for (let x = 20; x < W; x += 70) c.fillRect(x, base, 8, H);
  if (L.zone) { const [a, b] = L.zone; if (T.kind === 4 || L.glass) { c.fillStyle = 'rgba(190,230,255,.24)'; c.fillRect(a, CE + 2, b - a, base - CE - 2); c.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < Math.floor((b - a) / 90); i++) poly([[a + 40 + i * 90, CE + 2], [a + 70 + i * 90, CE + 2], [a + 10 + i * 90, base], [a - 20 + i * 90 < a ? a : a - 20 + i * 90, base]], 'rgba(255,255,255,.13)', 0); for (const x of [a, b]) box(x - 5, CE, 10, base - CE, 3, BRASS); } }
  for (const e of L.e) if (e.k === 'sign') plaque(e.x, e.y, e.txt);
  const v = c.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 620); v.addColorStop(0, 'rgba(20,8,30,0)'); v.addColorStop(1, 'rgba(20,8,30,.5)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
}
function plaque(x, y, t) { c.font = '20px ' + 'Limelight, serif'; const w = c.measureText(t).width + 34; x = Math.max(w / 2 + 12, x); box(x - w / 2, y - 20, w, 40, 5, BRASS); box(x - w / 2 + 5, y - 15, w - 10, 30, 3, '#2a1f33', 1.5); text(t, x, y + 1, 20, '#ffe9b5'); }

// ---------- the guest ----------
// (0,0) is the middle of the feet
function guest(x, y, o) {
  c.save(); c.translate(x, y); c.scale(o.face || 1, o.up === -1 ? -1 : 1); const run = o.run ? Math.sin(o.t * .55) : 0, sq = o.squash || 0; c.scale(1 + sq, 1 - sq); if (o.lean) c.rotate(o.lean);
  const body = o.twin ? '#3b2d5e' : '#ffd05c', skin = body, legs = o.twin ? '#241a3d' : '#3b5bb5';
  c.lineCap = 'round'; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 5, -9); c.lineTo(k * 5 + run * k * 6, o.air ? -3 : -2 - Math.max(0, run * k) * 4); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4.5; c.strokeStyle = legs; c.stroke(); }
  if (!o.empty) { c.save(); c.translate(-11, -13 + Math.abs(run) * 2); c.rotate(.12 + run * .15); box(-10, -5, 16, 13, 2.5, o.twin ? '#2a1f47' : '#d8343f', 2.5); c.fillStyle = o.twin ? '#554482' : '#ffe2a8'; c.fillRect(-6, -4, 2, 11); c.fillRect(1, -4, 2, 11); c.restore(); }
  c.beginPath(); c.moveTo(-11, -9); c.quadraticCurveTo(-13, -31, 0, -31); c.quadraticCurveTo(13, -31, 11, -9); c.quadraticCurveTo(0, -4, -11, -9); c.fillStyle = skin; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
  c.save(); c.clip(); c.fillStyle = o.twin ? '#241a3d' : '#4f74d6'; c.fillRect(-14, -14, 28, 12); c.restore(); c.beginPath(); c.moveTo(-11, -9); c.quadraticCurveTo(-13, -31, 0, -31); c.quadraticCurveTo(13, -31, 11, -9); c.quadraticCurveTo(0, -4, -11, -9); c.stroke();
  const blink = !o.twin && o.t % 190 < 7, ey = -22 + (o.look || 0);
  if (o.sad) { for (const k of [0, 8]) { c.beginPath(); c.moveTo(k - 2, ey - 2); c.lineTo(k + 2, ey + 2); c.moveTo(k + 2, ey - 2); c.lineTo(k - 2, ey + 2); c.lineWidth = 2; c.stroke(); } }
  else for (const k of [1, 8]) { dot(k, ey, o.twin ? 3 : 2.4, o.twin ? '#fff' : INK, 0, blink ? .6 : o.twin ? 3 : 3.2); }
  c.beginPath(); o.air ? c.ellipse(5, -16, 2, 2.4, 0, 0, TAU) : c.arc(5, -18 + (o.sad ? 4 : 0), 3, o.sad ? Math.PI : .2, o.sad ? TAU : Math.PI - .2); c.lineWidth = 2; c.strokeStyle = o.twin ? '#fff' : INK; c.stroke();
  // sun hat
  dot(0, -29, 15, o.twin ? '#554482' : '#fff1cf', 2.6, 4); c.beginPath(); c.moveTo(-8, -30); c.quadraticCurveTo(-7, -40, 0, -40); c.quadraticCurveTo(7, -40, 8, -30); c.closePath(); c.fillStyle = o.twin ? '#554482' : '#fff1cf'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(); c.fillStyle = o.twin ? '#241a3d' : '#d8343f'; c.fillRect(-7, -33, 14, 3);
  c.restore();
}

// ---------- pieces ----------
function door(x, y, e, s) {
  const run = e.tx != null || e.legs, k = run ? Math.sin(time * .7) : 0, w = 44, h = 62; c.save(); c.translate(x + w / 2, y + h);
  if (run) { for (const j of [-1, 1]) { c.beginPath(); c.moveTo(j * 11, -12); c.lineTo(j * 11 + k * j * 9, -2); c.lineTo(j * 11 + k * j * 9 + 6, -2); c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = INK; c.stroke(); } c.translate(0, -8 - Math.abs(k) * 4); c.rotate(k * .06); }
  if (!run) box(-28, -69, 56, 69, 4, BRASS);
  box(-22, -h, 44, h, 3, '#8d3f2c');
  const open = s && s.p.won && e.k === 'd';
  if (open) { box(-22, -h, 44, h, 3, '#fff2bf'); poly([[-22, -h], [-6, -h + 7], [-6, 3], [-22, 0]], '#7a3324'); }
  else if (e.bite) { box(-18, -h + 4, 36, h - 8, 3, '#3a0f1c', 2); poly([[-9, -6], [-6, -20], [6, -20], [9, -6]], '#e2566a', 2); for (let i = 0; i < 5; i++) { poly([[-17 + i * 6.8, -h + 5], [-10.2 + i * 6.8, -h + 5], [-13.6 + i * 6.8, -h + 16]], '#fff', 2); poly([[-17 + i * 6.8, -5], [-10.2 + i * 6.8, -5], [-13.6 + i * 6.8, -15]], '#fff', 2); } dot(-9, -38, 5, '#ffde59', 2); dot(9, -38, 5, '#ffde59', 2); dot(-8, -37, 2, INK); dot(8, -37, 2, INK); }
  else { box(-15, -24, 30, 18, 2, '#a34e37', 2); if (!run) box(-15, -40, 30, 12, 2, '#a34e37', 2); box(-16, -57, 32, 14, 3, BRASS, 2); text(e.num || (s ? num(s.n) : '105'), 0, -49.5, 12, INK, '700 12px Jost, sans-serif'.slice(9)); dot(15, -26, 3.4, '#ffe08a', 2);
    if (run) { dot(-7, -35, 6, '#fff', 2.4); dot(7, -35, 6, '#fff', 2.4); const l = e.tx != null ? Math.sign(e.tx - e.x) * 2.5 : (e.gaze || 0); dot(-7 + l, -35, 2.6, INK); dot(7 + l, -35, 2.6, INK); }
    if (e.lock && !(s && s.p.key)) { box(-10, -30, 20, 17, 3, '#c9cfd8', 2.6); c.beginPath(); c.arc(0, -30, 6.5, Math.PI, TAU); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); dot(0, -22, 2.6, INK); } }
  c.restore();
}
const num = n => `${(n / 5 | 0) + 1}0${n % 5 + 1}`;
function spikes(x, y, w, h, dir) {
  c.save(); if (dir === 'd') { c.beginPath(); c.rect(x - 2, CE, w + 4, H); c.clip(); c.translate(0, y * 2 + h); c.scale(1, -1); } if (dir === 'l') { c.translate(x + w, y); c.rotate(-Math.PI / 2); c.translate(-h, -w); x = 0; y = 0; [w, h] = [h, w]; }
  const n = Math.max(1, Math.round(w / 16)), q = w / n, t = Math.min(h, 26); if (h > 26) { c.fillStyle = INK; c.fillRect(x, y + t, w, h); }
  for (let i = 0; i < n; i++) { const a = x + i * q; poly([[a + 1, y + t], [a + q / 2, y], [a + q - 1, y + t]], '#f3f5fa', 2.6); poly([[a + q / 2, y + 4], [a + q - 3, y + t - 1], [a + q / 2 + 1, y + t - 1]], '#aab2c8', 0); }
  c.fillStyle = '#e23b48'; c.fillRect(x, y + t - 4, w, 4); c.restore();
}
function floorPiece(e, x, y, s) {
  const moved = e.g || e.sh || y !== e.y0, dx = x - e.x0, h = e.h, base = e.y0; c.save(); c.beginPath(); c.rect(moved ? x : x - .6, y - 2, moved ? e.w : e.w + 1.2, h + 4); c.clip(); c.translate(dx, y - base);
  const a = e.x0, b = a + e.w; c.fillStyle = T.under; c.fillRect(a - 1, base, e.w + 2, h); c.fillStyle = 'rgba(0,0,0,.22)'; for (let v = Math.floor(a / 56) * 56; v < b; v += 56) { c.fillRect(v, base + 30, 4, h); c.fillRect(v + 28, base + 66, 4, 36); } c.fillRect(a - 1, base + 62, e.w + 2, 4);
  if (e.sk === 'belt') { c.fillStyle = '#39404d'; c.fillRect(a, base, e.w, 24); const o = ((time * e.bx) % 34 + 34) % 34, d = Math.sign(e.bx); for (let v = a - 40 + o; v < b + 20; v += 34) poly([[v, base + 5], [v + 9 * d, base + 12], [v, base + 19]], null, 0) || (c.strokeStyle = '#ffd05c', c.lineWidth = 4, c.beginPath(), c.moveTo(v, base + 6), c.lineTo(v + 8 * d, base + 12), c.lineTo(v, base + 18), c.stroke()); }
  else { c.fillStyle = T.carpet; c.fillRect(a - 1, base, e.w + 2, 22); c.fillStyle = T.carpet2; c.fillRect(a - 1, base + 14, e.w + 2, 4); for (let v = Math.floor(a / 24) * 24; v < b; v += 24) { c.beginPath(); c.moveTo(v + 12, base + 3); c.lineTo(v + 17, base + 8); c.lineTo(v + 12, base + 13); c.lineTo(v + 7, base + 8); c.fill(); } }
  c.fillStyle = INK; c.fillRect(a - 1, base - 1, e.w + 2, 3); c.fillRect(a - 1, base + 22, e.w + 2, 3); c.restore();
  const next = side => !moved && s.e.some(q => q !== e && q.k === 's' && q.y === e.y && !q.g && (side ? q.x === e.x + e.w : q.x + q.w === e.x) && q.h === e.h);
  c.fillStyle = INK; if (!next(0)) c.fillRect(x, y, 3, h); if (!next(1)) c.fillRect(x + e.w - 3, y, 3, h);
}
function draw1(e, x, y, s) {
  const w = e.w, h = e.h, m = x + w / 2, b = y + h;
  if (e.hz) { const q = Math.hypot(Math.max(x - s.p.x - 26, 0, s.p.x - x - w), y - s.p.y - 20); c.globalAlpha = Math.max(0, Math.min(1, (190 - q) / 70)); draw1({ ...e, hz: 0 }, x, y, s); c.globalAlpha = 1; return; }
  if (e.sh) x += Math.sin(time * 2) * 2;
  if (e.k === 'd' || e.k === 'fake') return door(x, y, e, s);
  if (e.k === 'key') { const f = Math.sin(time * .08) * 4; c.save(); c.translate(m, y + 13 + f); c.rotate(-.5); dot(0, -7, 9, '#ffd05c', 3); dot(0, -7, 3.5, INK); box(-3, 1, 6, 18, 1, '#ffd05c', 2.6); box(1, 11, 8, 5, 1, '#ffd05c', 2.4); c.restore(); return; }
  if (e.k === 'b') { c.font = '16px Limelight, serif'; const tw = c.measureText(e.txt).width + 20; box(m - tw / 2, y - 74, tw, 28, 4, '#fff1cf', 2.5); text(e.txt, m, y - 59, 16, INK); poly([[m - 6, y - 40], [m + 6, y - 40], [m, y - 30]], '#fff1cf', 2); if (!e.on) box(x + 7, y - 4, w - 14, 14, 5, '#e23b48'); box(x, y + 4, w, 7, 2, '#c9cfd8', 2.6); return; }
  if (e.k === 'j') {
    const q = e.hit ? Math.exp(-(time - e.hitT) * .09) * Math.sin((time - e.hitT) * .6) : 0;
    if (e.sk === 'board') { box(x - 40, F - 8, 26, 10, 2, '#c9cfd8'); c.save(); c.translate(x - 30, y + 2); c.rotate(q * .12); box(0, -4, 84, 9, 4, '#fff'); c.fillStyle = '#e23b48'; c.fillRect(60, -2, 18, 5); c.restore(); return; }
    c.save(); c.translate(m, b); c.scale(1 + q * .25, 1 - q * .4); const col = e.sk === 'red' ? ['#ff5a4d', '#ffb0a3'] : ['#58cf6f', '#c4f5c0']; dot(0, 0, 30, '#fff', 2.6, 4); c.beginPath(); c.moveTo(-24, -2); c.quadraticCurveTo(-22, -26, 0, -26); c.quadraticCurveTo(22, -26, 24, -2); c.closePath(); c.fillStyle = col[0]; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.ellipse(-9, -17, 5, 3, -.5, 0, TAU); c.fillStyle = col[1]; c.fill(); c.restore(); return;
  }
  switch (e.sk) {
    case 'floor': case 'belt': floorPiece(e, x, y, s); if (e.wn) { c.fillStyle = `rgba(255,190,60,${.45 + Math.sin(time * .5) * .25})`; c.fillRect(x, y, w, 24); } return;
    case 'slab': c.fillStyle = T.dado; c.fillRect(x, y, w, h); c.fillStyle = T.dado2; for (let v = x + 10; v < x + w - 20; v += 40) c.fillRect(v, b - 54, 22, 32); c.fillStyle = BRASS; c.fillRect(x, b - 14, w, 5); c.fillStyle = INK; c.fillRect(x, b - 3, w, 3); c.fillRect(x, y, 2, h); c.fillRect(x + w - 2, y, 2, h); return;
    case 'ledge': poly([[x + 14, b], [x + 26, b], [x + 14, b + 14]], BRASS, 2.4); poly([[x + w - 14, b], [x + w - 26, b], [x + w - 14, b + 14]], BRASS, 2.4); box(x, y, w, h, 4, e.wn ? '#ffb46b' : '#b5673f'); c.fillStyle = e.wn ? '#ffe0b8' : '#d68a58'; c.fillRect(x + 4, y + 3, w - 8, 4); return;
    case 'table': for (const k of [x + 14, x + w - 20]) box(k, b - 4, 6, 110, 1, '#7a4a30', 2.4); box(x, y, w, h, 3, '#fff8ea'); c.beginPath(); for (let i = 0; i < 6; i++) c.arc(x + w / 12 + i * w / 6, b - 1, w / 12, 0, Math.PI); c.fillStyle = '#fff8ea'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#e23b48'; c.fillRect(x + 3, y + 5, w - 6, 3); return;
    case 'block': box(x, y, w, h, 5, '#7b4a8a'); if (h > 200) { c.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 20; i < h; i += 40) c.fillRect(x + 8, y + i, w - 16, 5); return; } c.fillStyle = '#e8b04a'; c.fillRect(x + 7, y + 2, 5, h - 4); c.fillRect(x + w - 12, y + 2, 5, h - 4); box(m - 6, y + 8, 12, 9, 2, BRASS, 2.2); return;
    case 'press': box(m - 9, -40, 18, b - 14, 0, '#aab2c8'); box(x, b - 54, w, 40, 5, '#dfe5ee'); box(x + 4, b - 16, w - 8, 16, 3, '#e23b48'); for (const k of [x + 14, x + w - 14]) dot(k, b - 35, 4, '#8893a8', 2); return;
    case 'gate': for (let i = 0; i < 3; i++) box(x + i * 8, y, 6, h, 1, BRASS, 2); for (let v = y + 20; v < b; v += 56) box(x - 4, v, w + 8, 8, 2, BRASS, 2.4); return;
    case 'lift': c.lineWidth = 5; c.strokeStyle = INK; for (const k of [x + 12, x + w - 12]) { c.beginPath(); c.moveTo(k, -10); c.lineTo(k, y); c.stroke(); } box(x, y, w, h, 4, BRASS); c.fillStyle = T.carpet; c.fillRect(x + 5, y + 3, w - 10, 5); return;
    case 'spike': return spikes(x, y, w, h, e.dir);
    case 'lamp': c.lineWidth = 4; c.strokeStyle = INK; if (!e.g) { c.beginPath(); c.moveTo(m, CE); c.lineTo(m, y + 10); c.stroke(); } poly([[m - 28, y + 20], [m + 28, y + 20], [m + 16, y + 34], [m - 16, y + 34]], BRASS); box(m - 5, y + 4, 10, 18, 3, BRASS, 2.6); for (const k of [-26, -9, 9, 26]) { box(m + k - 3, y + 8, 6, 13, 1, '#fff', 2); dot(m + k, y + 4, 4, '#ffe27a', 2, 6); } for (const k of [-12, 0, 12]) poly([[m + k - 5, y + 34], [m + k + 5, y + 34], [m + k, y + 46]], '#c5ecff', 2.2); return;
    case 'cart': box(x, y + 20, w, 7, 2, '#c9cfd8', 2.6); c.beginPath(); c.arc(m, y + 20, 18, Math.PI, TAU); c.closePath(); c.fillStyle = '#eef2f8'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); dot(m, y, 4, BRASS, 2.4); { const d = Math.sign(e.vx || -1); poly([[m + d * 4 - 5, y + 10], [m + d * 4 + 1, y + 12]], null, 2.6, false); dot(m + d * 6 - 4, y + 14, 2, INK); dot(m + d * 6 + 5, y + 14, 2, INK); } for (const k of [x + 9, x + w - 9]) { dot(k, b - 5, 6, '#4a4f5e', 2.6); } return;
    case 'barrel': c.save(); c.translate(m, y + h / 2); c.rotate(x / 19); dot(0, 0, 18, '#9a6236', 3); dot(0, 0, 12, '#b97a45', 2.4); c.fillStyle = INK; c.fillRect(-11, -1.5, 22, 3); c.fillRect(-1.5, -11, 3, 22); c.restore(); return;
    case 'ball': if (e.px) { c.lineWidth = 7; c.strokeStyle = INK; c.beginPath(); c.moveTo(e.px, e.py); c.lineTo(m, y + h / 2); c.stroke(); c.lineWidth = 3; c.strokeStyle = BRASS; c.stroke(); } for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + time * .05, q = m, z = y + h / 2; poly([[q + Math.cos(a - .22) * 15, z + Math.sin(a - .22) * 15], [q + Math.cos(a) * 23, z + Math.sin(a) * 23], [q + Math.cos(a + .22) * 15, z + Math.sin(a + .22) * 15]], '#f3f5fa', 2); } dot(m, y + h / 2, 16, '#59627a', 3); dot(m - 5, y + h / 2 - 5, 4, '#aab2c8'); return;
    case 'icicle': for (const [k, q] of [[8, 26], [24, 44], [40, 30]]) poly([[x + k - 9, y], [x + k + 9, y], [x + k, y + q]], '#6fc3ee', 2.8); return;
    case 'plate': c.save(); c.translate(m, y + h / 2); dot(0, 0, w / 2, '#fff', 3, 8); dot(0, -1, w / 3.4, '#cfe0ff', 2, 4); c.restore(); return;
    case 'anvil': poly([[x, y + 4], [x + w, y + 4], [x + w - 12, y + 20], [m + 12, y + 24], [m + 16, y + 40], [x + w - 6, b], [x + 6, b], [m - 16, y + 40], [m - 12, y + 24], [x + 12, y + 20]], '#59627a'); text('STOP', m, y + 13, 11, '#fff', JOST); return;
    case 'bags': { const cols = ['#d8343f', '#3f7fd0', '#e8b04a', '#58a36a', '#a45bb8'], n = Math.round(w / 38), q = w / n; for (let i = 0; i < n; i++) { const v = x + i * q; box(v + 1, y + (i % 2) * 4, q - 2, h - (i % 2) * 4, 4, cols[(i + n) % 5], 2.8); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(v + 7, y + 8, 4, h - 12); c.fillRect(v + q - 11, y + 8, 4, h - 12); } return; }
    case 'bill': box(x, y, w, h, 2, '#fffaf0'); c.fillStyle = '#c9c2d6'; for (let v = y + 90; v < b - 50; v += 26) { c.fillRect(x + 20, v, 100, 7); c.fillRect(x + w - 70, v, 40, 7); } text('Your bill', m, y + 48, 32, '#d8343f'); for (let v = y; v < b - 5; v += 20) poly([[x + w - 2, v], [x + w + 12, v + 10], [x + w - 2, v + 20]], '#fffaf0', 2.6); return;
    case 'pile': { const cols = ['#e9e2cf', '#d0604c', '#8fc6e8', '#f2c85b', '#b7a0dd']; for (let i = 0; i < 14; i++) dot(x + 4 + rnd(i) * (w + 10), b - 14 - i * 9, 26 - i, cols[i % 5], 2.8, 17); dot(x + 14, y + 40, 9, '#fff', 2.6); dot(x + 38, y + 40, 9, '#fff', 2.6); dot(x + 11, y + 41, 3.6, INK); dot(x + 35, y + 41, 3.6, INK); return; }
    case 'twin': if (e.x > -50) guest(m, b, { face: e.face, t: time, run: 1, twin: 1 }); return;
    case 'water': { c.beginPath(); c.moveTo(0, H + 5); for (let v = 0; v <= W; v += 20) c.lineTo(v, y + 3 + Math.sin(v * .03 + time * .06) * 4); c.lineTo(W, H + 5); c.closePath(); c.fillStyle = 'rgba(64,160,220,.72)'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#e8fbff'; c.stroke(); for (let i = 0; i < 26; i++) { const v = rnd(i) * W, z = 5 + rnd(i + 50) * 9; c.beginPath(); c.arc(v, y + 2 + Math.sin(v * .03 + time * .06) * 4, z, 0, TAU); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill(); } return; }
  }
}

// ---------- one frame ----------
const mix = (a, b, k) => Math.abs(b - a) > 60 ? b : a + (b - a) * k;
function frame(ctx, s, o) {   // o: k (part of a step), t, bits, anim, cam {x, w}
  c = ctx; time = o.t; T = THEMES[s.n / 5 | 0]; const L = ROOMS[s.n], p = s.p;
  const at = e => [mix(e.ox ?? e.x, e.x, o.k), mix(e.oy ?? e.y, e.y, o.k)];
  s.e.forEach((e, i) => { if (e.x0 === undefined) { e.x0 = L.e[i].x; e.y0 = L.e[i].y; } if (e.hit !== e.was) { e.was = e.hit; e.hitT = time; } });
  const rank = e => e.k === 'd' || e.k === 'fake' ? 0 : e.k === 'x' && e.sk === 'spike' ? 1 : e.k === 's' ? 2 : e.sk === 'water' ? 9 : 3;
  const list = s.e.filter(e => !e.off && e.k !== 'sign').sort((a, b) => rank(a) - rank(b));
  for (const e of list) if (rank(e) < 9) { const q = at(e); draw1(e, q[0], q[1], s); }
  if (!p.dead && !(p.won && o.gone)) {
    const [x, y] = at(p), foot = p.up === 1 ? y + PH : y;
    if (s.g < .3) { c.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 3; i++) dot(x + 13 + Math.sin(time * .1 + i * 2) * 16, y + 40 + i * 8 - time * .8 % 9, 2.5, 'rgba(255,255,255,.6)'); }
    guest(x + PW / 2, foot + (p.up === 1 ? 1 : -1), { face: p.face, up: p.up, t: time, run: p.on !== -1 && Math.abs(p.vx) > .6, air: p.on === -1, squash: o.squash, lean: p.on === -1 ? 0 : p.vx * p.face * .014, look: p.on === -1 ? p.vy * p.up * .12 : 0 });
    if (p.key) { c.save(); c.translate(x + 13, y - 22); c.scale(.6, .6); draw1({ k: 'key', x: -13, y: -13, w: 26, h: 26 }, -13, -13, s); c.restore(); }
    if (s.rev && !L.zone) { c.lineCap = 'round'; const q = y - 26, z = x + 13; box(z - 21, q - 12, 42, 20, 10, '#ffd05c', 2.4); for (const k of [-1, 1]) poly([[z + k * 15, q - 2], [z + k * 6, q - 8], [z + k * 6, q + 4]], INK, 0); }
    if (L.run) { box(x - 5, y - 24, 36, 8, 4, '#fff', 2.4); c.fillStyle = s.run > 32 ? '#e23b48' : '#58cf6f'; c.fillRect(x - 3, y - 22, 32 * Math.min(1, s.run / 48), 4); }
    if (L.jumps) for (let i = 0; i < L.jumps; i++) dot(x + 13 + (i - (L.jumps - 1) / 2) * 12, y - 20, 4.5, i < p.jl ? '#ffd05c' : '#4a4058', 2.4);
  }
  if (s.wind) { const d = Math.sign(s.wind); c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 16; i++) { const v = ((rnd(i) * 1100 + d * time * (11 + i % 4 * 2)) % 1100 + 1100) % 1100 - 70, y = 90 + rnd(i + 40) * 320; c.beginPath(); c.moveTo(v, y); c.lineTo(v - d * 46, y); c.stroke(); } }
  for (const b of o.bits) { c.save(); c.translate(b.x, b.y); c.rotate(b.r); c.globalAlpha = Math.min(1, b.life / 14); if (b.case) box(-10, -8, 20, 16, 3, '#d8343f', 2.6); else if (b.hat) { dot(0, 0, 15, '#fff1cf', 2.6, 4); box(-8, -10, 16, 10, 5, '#fff1cf', 2.6); } else if (b.round) dot(0, 0, b.s, b.c); else box(-b.s, -b.s * .7, b.s * 2, b.s * 1.4, 2, b.c, 2); c.restore(); }
  for (const e of list) if (rank(e) === 9) { const q = at(e); draw1(e, q[0], q[1], s); }
  if (L.dark) dark(s, at(p), o);
  // something is coming from outside the picture
  const a = o.cam.x, z = o.cam.x + o.cam.w; for (const e of s.e) if (e.k === 'x' && !e.off && Math.abs(e.vx) > 1 && e.sk !== 'bill') { const l = e.x + e.w < a && e.vx > 0, r = e.x > z && e.vx < 0; if (l || r) { const x = l ? a + 30 : z - 30, y = Math.min(e.y + e.h / 2, F - 26) - 6, q = 1 + Math.sin(time * .5) * .12; c.save(); c.translate(x, y); c.scale(q, q); dot(0, 0, 18, '#ffd05c', 3); text('!', 0, 1, 26, INK); c.restore(); } }
}
const shade = typeof document !== 'undefined' && document.createElement('canvas'); let warm = 0;
function dark(s, [x, y], o) {
  const flick = s.t < 80 ? 0 : s.t < 100 ? (s.t % 8 < 4 ? .9 : .2) : s.t % 230 > 216 ? .25 : 1; warm = s.p.dead || s.p.won ? 0 : flick; if (!warm) return;
  shade.width = W / 2; shade.height = H / 2; const g = shade.getContext('2d'); g.scale(.5, .5); g.fillStyle = `rgba(10,5,20,${.965 * warm})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out'; const r = g.createRadialGradient(x + 13, y + 14, 12, x + 13, y + 14, 112); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(.6, 'rgba(0,0,0,.8)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H);
  c.drawImage(shade, 0, 0, W, H);
  for (const e of s.e) if (e.sk === 'cart' && e.vx) for (const k of [18, 34]) { dot(e.x + k, e.y + 14, 5.5, '#ffe27a'); dot(e.x + k - 1.5, e.y + 14, 2.2, INK); }
  const d = s.e[s.id.door]; dot(d.x + 22, d.y - 16, 5, '#ff5a4d', 2);
}
return { THEMES, backdrop, frame, num, guest(ctx, ...a) { c = ctx; guest(...a); }, door(ctx, ...a) { c = ctx; door(...a); }, spikes(ctx, ...a) { c = ctx; spikes(...a); }, floor(ctx, th, e, s) { c = ctx; T = THEMES[th]; floorPiece({ ...e, x0: e.x, y0: e.y }, e.x, e.y, s); }, INK, BRASS };
})();
