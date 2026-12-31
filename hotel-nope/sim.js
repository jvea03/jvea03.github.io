'use strict';
// Hotel Nope: the rules and the 100 rooms. No drawing and no browser in here, so tests/solve.js can run it in Node.
// Everything moves in steps of 1/60 second. A room is 960 x 540, its floor is at F and its ceiling at CE.
const Sim = (() => {
const W = 960, H = 540, F = 440, CE = 60, PW = 26, PH = 34, RUN = 4.2;

// ---------- pieces ----------
const S = (x, y, w, h, o) => ({ k: 's', x, y, w, h, ...o });                         // solid
const fl = (a, b, o) => S(a, F, b - a, 170, { sk: 'floor', ...o });                  // floor from a to b
const led = (x, y, w, o) => S(x, y, w, 18, { sk: 'ledge', ...o });
const X = (x, y, w, h, o) => ({ k: 'x', x, y, w, h, ...o });                         // touching it is a bad idea
const sp = (x, w, o) => X(x, F - 20, w, 20, { sk: 'spike', dir: 'u', ...o });
const hid = (x, w, n) => sp(x, w, { y: F + 4, n });                                  // spikes waiting under the carpet
const lamp = (x, n) => X(x - 32, CE, 64, 44, { sk: 'lamp', n, land: F });
const D = (x, o) => { const e = { k: 'd', n: 'door', x, y: F - 62, w: 44, h: 62, ...o }; if (o && o.on) e.y = o.on - 62; delete e.on; return e; };
const B = (x, n, txt) => ({ k: 'b', x, y: F - 10, w: 48, h: 10, n, txt });
const J = (x, y, pw, o) => ({ k: 'j', x, y: y - 14, w: 50, h: 14, pw, ...o });       // jelly: bounces you
const sign = (x, y, txt) => ({ k: 'sign', x, y, w: 0, h: 0, txt });

// ---------- when and what ----------
const o = (s, n) => s.e[s.id[n]], cx = s => s.p.x + PW / 2, air = s => s.p.on === -1;
const past = x => s => cx(s) > x, both = (a, b) => s => a(s) && b(s), at = t => s => s.t >= t, on = n => s => s.p.on === s.id[n], hit = n => s => o(s, n).on === 1;
const all = (...f) => s => f.forEach(g => g(s));
const drop = (...n) => s => n.forEach(i => { const e = o(s, i); e.g = 1; s.ev.push(['drop', e.x + e.w / 2, e.y]); });
const shake = (n, t) => s => { const e = o(s, n); e.sh = t; s.ev.push(['creak', e.x, e.y]); };
const go = (n, x, y, v) => s => { const e = o(s, n); e.tx = x === null ? e.x : x; e.ty = y === null ? e.y : y; e.v = v; s.ev.push([e.k === 'd' ? 'scoot' : 'slide', e.x, e.y]); };
const pop = (...n) => s => n.forEach(i => { const e = o(s, i); e.tx = e.x; e.ty = F - 20; e.v = 5; s.ev.push(['pop', e.x, e.y]); });
const hide = (...n) => s => n.forEach(i => { const e = o(s, i); e.tx = e.x; e.ty = F + 4; e.v = 3; s.ev.push(['slide', e.x, e.y]); });
const push = (n, vx, vy = 0) => s => { const e = o(s, n); e.vx = vx; e.vy = vy; s.ev.push(['whoosh', e.x, e.y]); };
const set = f => s => f(s);

const slab = (x, w, up, n) => S(x, -400 - up, w, 460, { sk: 'slab', n }), SLABS = ['c1', 'c2', 'c3', 'c4', 'c5'];
const slabs = (dy, v) => s => { SLABS.forEach((n, i) => go(n, null, (i % 2 ? -470 : -400) + dy, v)(s)); };

// ---------- things that repeat (used in a room's tick) ----------
const mv = (s, n, x, y, v) => { const e = o(s, n); e.tx = x === null ? e.x : x; e.ty = y === null ? e.y : y; e.v = v; };
const geyser = (n, per, ph, len) => s => { const t = (s.t + ph) % per; if (t === 0) mv(s, n, null, F - 20, 3); if (t === len) mv(s, n, null, F + 4, 3); };        // spikes that come and go
const ferry = (n, x1, y1, x2, y2, v) => s => { const e = o(s, n); if (e.tx != null || e.g) return; const home = Math.abs(e.x - x1) < 1 && Math.abs(e.y - y1) < 1; mv(s, n, home ? x2 : x1, home ? y2 : y1, v); };
const press = (n, per, ph) => s => { const t = (s.t + ph) % per; if (t === 0) mv(s, n, null, 60, 14); if (t === 34) mv(s, n, null, -270, 5); };
const blink = (n, per, ph, len) => s => { const e = o(s, n), t = (s.t + ph) % per; if (t >= len) e.off = 1; else if (e.off && !lap(s.p, e)) e.off = 0; e.wn = t > len - 28 && t < len; };
const orbit = (n, x, y, rx, ry, per, ph) => s => { const e = o(s, n), a = (s.t + ph) / per * Math.PI * 2; e.x = x + Math.cos(a) * rx - e.w / 2; e.y = y + Math.sin(a) * ry - e.h / 2; };
const swing = (n, x, y, len, wide, per, ph) => s => { const e = o(s, n), a = Math.sin((s.t + ph) / per * Math.PI * 2) * wide; e.x = x + Math.sin(a) * len - e.w / 2; e.y = y + Math.cos(a) * len - e.h / 2; e.px = x; e.py = y; };
const loop = (n, per, ph, vx) => s => { const e = o(s, n); if ((s.t + ph) % per === 0) { e.x = vx < 0 ? 990 : -90; e.vx = vx; } };
const rain = (n, per, ph, v) => s => { const e = o(s, n); if ((s.t + ph) % per === 0) { e.off = 0; e.x = Math.max(30, Math.min(W - 30, cx(s) + s.p.vx * (F - CE) / v * .85)) - e.w / 2; e.y = CE - e.h; e.vy = v; } };
const chase = (n, v, from) => s => { const e = o(s, n); if (s.t < from) return; const dx = s.p.x - e.x, dy = s.p.y - e.y, d = Math.hypot(dx, dy) || 1; e.x += dx / d * v; e.y += dy / d * v; e.face = dx < 0 ? -1 : 1; };
const gust = (per, w) => s => { const t = s.t % (per * 2); s.wind = t % per > per - 11 ? 0 : t < per ? w : -w; if (t % per === 0) s.ev.push(['whoosh', s.p.x, s.p.y]); };
const turn = (per) => s => { const was = s.rev; s.rev = s.t % (per * 2) >= per; if (was !== s.rev) s.ev.push(['swap', s.p.x, s.p.y]); };
const crumble = (t, ...names) => names.map(n => [on(n), s => { if (!o(s, n).g) shake(n, t)(s); }]);
const barrel = n => X(-200, F - 38, 38, 38, { sk: 'barrel', n }), trolley = n => X(-200, F - 38, 56, 38, { sk: 'cart', n }), plate = n => X(-200, -200, 46, 16, { sk: 'plate', n }), ball = n => X(-200, -200, 38, 38, { sk: 'ball', n });
const hop = (x, y, w, n) => led(x, y, w, { n }), pr = (x, w, n) => S(x, -270, w, 380, { sk: 'press', n }), bag = (n, w = 60) => X(-200, -200, w, 34, { sk: 'bags', n, land: F, off: 1 });
const KEY = (x, y) => ({ k: 'key', n: 'key', x, y, w: 26, h: 26 }), WATER = X(0, 545, 960, 600, { sk: 'water', n: 'w' }), BILL = X(-300, CE, 220, 380, { sk: 'bill', n: 'w' }), spk = (x, w) => X(x, CE, w, 20, { sk: 'spike', dir: 'd' });

// ---------- rooms: n name, h the tip after a few tries, e pieces, r rules [when, what, delay] ----------
const ROOMS = [
// ----- Floor 1: the lobby -----
{ n: 'Welcome', h: 'The carpet gives way in the middle. Jump before it does.',
  e: [fl(0, 400), fl(400, 510, { n: 'a' }), fl(510, 960), D(880), sign(200, 330, 'Your room is this way')],
  r: [[past(385), drop('a')]] },
{ n: 'Mind the gap', h: 'A small hop lands you short of the spikes.',
  e: [hid(515, 60, 'a'), fl(0, 400), fl(460, 960), D(880), sign(250, 330, 'Mind the gap')],
  r: [[past(420), pop('a')]] },
{ n: 'Moving doors', h: 'The door will run. Let it, then watch your step on the way back.',
  e: [fl(0, 440), fl(440, 540, { n: 'a' }), fl(540, 960), D(880), sign(560, 330, 'Doors may move')],
  r: [[past(780), go('door', 60, null, 16)], [s => s.f[0] === -1 && cx(s) < 560, drop('a')]] },
{ n: 'Fine crystal', h: 'Step close, step back, let it fall. Except the second one: run.',
  e: [fl(0, 960), lamp(300, 'a'), lamp(520, 'b'), lamp(800, 'c'), D(880), sign(170, 330, 'Please admire the lights')],
  r: [[past(215), drop('a')], [past(440), all(set(s => { o(s, 'b').x = 408; o(s, 'b').vy = 4; }), drop('b'))], [past(700), drop('c')]] },
{ n: 'Your key says 105', h: 'Read the number on the door. Then read it again.',
  e: [fl(0, 960), led(230, 370, 110), led(470, 370, 110), led(730, 370, 110),
    D(263, { k: 'fake', n: 'a', on: 370, num: '501' }), D(503, { k: 'fake', n: 'b', on: 370, num: '150' }), D(763, { n: 'c', on: 370, num: '105' }), sign(110, 330, 'You are in 105')],
  r: [[past(660), set(s => { const a = o(s, 'a'), c = o(s, 'c'); a.k = 'd'; a.num = '105'; c.k = 'fake'; c.num = '501'; s.ev.push(['swap', c.x, c.y]); })]] },
// ----- Floor 2: the dining room -----
{ n: 'Table for one', h: 'The second table slides away as you leave the first. Make it a long jump, then keep moving.',
  e: [X(180, 500, 680, 60, { sk: 'spike', dir: 'u' }), fl(0, 180), S(240, F, 90, 16, { sk: 'table' }), S(400, F, 90, 16, { sk: 'table', n: 'b' }), S(590, F, 90, 16, { sk: 'table', n: 'c' }), S(740, F, 80, 16, { sk: 'table' }), fl(880, 960), D(908), sign(90, 330, 'Please wait to be seated')],
  r: [[both(past(290), air), go('b', 450, null, 4)], [on('c'), shake('c', 14)]] },
{ n: 'Low ceiling', h: 'There are two square holes in the ceiling. Stand under one.',
  e: [fl(0, 960), slab(0, 420, 0, 'c1'), slab(420, 80, 70, 'c2'), slab(500, 150, 0, 'c3'), slab(650, 80, 70, 'c4'), slab(730, 230, 0, 'c5'), D(880), sign(170, 330, 'High ceilings in every room')],
  r: [[past(290), slabs(380, 9)], [past(290), slabs(0, 7), 95], [s => s.f[1] === -1 && cx(s) > 530 && o(s, 'c1').y === -400, slabs(380, 9)], [s => s.f[2] === -1, slabs(0, 7), 95]] },
{ n: 'Room service', h: 'Jump the first trolley and the second. Stay on the ground for the plate.',
  e: [fl(0, 960), X(990, F - 38, 56, 38, { sk: 'cart', n: 'a' }), X(-90, F - 38, 56, 38, { sk: 'cart', n: 'b' }), X(990, 356, 46, 16, { sk: 'plate', n: 'c' }), D(880), sign(200, 330, 'Dinner is on its way')],
  r: [[past(230), push('a', -7)], [past(470), push('b', 13)], [past(620), push('c', -7)]] },
{ n: 'Dessert', h: 'Bounce on the first jelly only. The second one is a bit much.',
  e: [fl(0, 500), fl(570, 960), J(240, F, 15.5), S(330, 290, 40, 150, { sk: 'block' }), J(600, F, 23, { sk: 'red' }), X(540, CE, 170, 24, { sk: 'spike', dir: 'd' }), D(880), sign(140, 330, 'Try the jelly')], r: [] },
{ n: 'Buttons', h: 'Jump over OPEN. Press the other one and do not hang around.',
  e: [fl(0, 250), fl(250, 390, { n: 'a' }), fl(390, 960), B(296, 'b1', 'Open'), B(560, 'b2', 'Do not press'), lamp(584, 'c'), S(760, CE, 22, 380, { sk: 'gate', n: 'g' }), D(880)],
  r: [[hit('b1'), drop('a')], [hit('b2'), go('g', null, -330, 7)], [hit('b2'), drop('c'), 14]] },
// ----- Floor 3: the laundry -----
{ n: 'Moving walkway', h: 'The second belt speeds you up. Hop the spikes, then jump early.',
  e: [hid(640, 34, 'a'), sp(330, 34), fl(0, 160), fl(160, 520, { sk: 'belt', bx: -2.2 }), fl(520, 780, { sk: 'belt', bx: 2.4 }), fl(890, 960), D(908), sign(90, 330, 'Stand still and relax')],
  r: [[past(545), pop('a')]] },
{ n: 'Folding shelves', h: 'Shelves come and go in pairs. Leave the last one the moment you land.',
  e: [fl(0, 160), led(215, 420, 90, { n: 'a' }), led(355, 385, 90, { n: 'b' }), led(495, 415, 90, { n: 'c' }), led(635, 390, 90, { n: 'd' }), fl(820, 960), D(890)],
  r: [[on('d'), shake('d', 14)]],
  tick(s) { const u = s.t % 160 < 80; for (const n of ['a', 'c', 'b']) { const e = o(s, n), up = n === 'b' ? !u : u; if (!up) e.off = 1; else if (e.off && !lap(s.p, e)) e.off = 0; e.wn = s.t % 80 > 55; } } },
{ n: 'Hot press', h: 'The third press only pretends to be finished. Wait for its second drop.',
  e: [fl(0, 960), S(230, -270, 90, 380, { sk: 'press', n: 'a' }), S(430, -270, 90, 380, { sk: 'press', n: 'b' }), S(660, -270, 90, 380, { sk: 'press', n: 'c' }), D(880), sign(140, 330, 'Crisp guests, crisp sheets')],
  r: [[past(560), go('c', null, 60, 14)], [past(560), go('c', null, -170, 6), 40], [past(560), go('c', null, 60, 14), 72], [past(560), go('c', null, -270, 5), 112]],
  tick(s) { [['a', 0], ['b', 55]].forEach(([n, ph]) => { const t = (s.t + ph) % 120, e = o(s, n); if (t === 50) go(n, null, 60, 14)(s); if (t === 85) { e.tx = e.x; e.ty = -270; e.v = 5; } }); } },
{ n: 'Lost key', h: 'The way back is not the way there. Small jump over the pit, then hop the spikes.',
  e: [hid(186, 44, 'a'), fl(0, 300), fl(380, 560), fl(560, 660, { n: 'b' }), fl(660, 960), D(30, { lock: 1 }), { k: 'key', n: 'key', x: 890, y: 400, w: 26, h: 26 }, X(1000, 300, 60, 140, { sk: 'pile', n: 'c' }), sign(300, 330, 'Keys are at the far end')],
  s: 120, r: [[s => s.p.key, all(push('c', -3.7), drop('b'))], [s => s.p.key && cx(s) < 390, pop('a')]] },
{ n: 'Rinse cycle', h: 'Climb fast. When the door moves, the way across is the top shelf.',
  e: [fl(0, 960), led(300, 365, 120), led(470, 295, 130), led(300, 225, 70, { n: 'c' }), led(400, 155, 140), led(0, 165, 280), led(660, 165, 300), X(0, 545, 960, 600, { sk: 'water', n: 'w' }), D(880, { on: 165 }), sign(130, 330, 'Water is included')],
  r: [[at(50), push('w', 0, -.6)], [s => o(s, 'w').y < 205, push('w', 0, 0)], [on('c'), shake('c', 34)], [both(past(740), s => s.p.y < 170), go('door', 40, null, 14)]] },
// ----- Floor 4: the pool -----
{ n: 'No running', h: 'Walk in short bursts. Stop when the whistle meter fills.',
  e: [fl(0, 960), S(470, CE, 260, 270, { sk: 'block' }), X(470, 330, 260, 20, { sk: 'spike', dir: 'd' }), X(0, -90, 64, 50, { sk: 'anvil', n: 'a', land: F }), D(880), sign(200, 330, 'No running')],
  run: 1, r: [],
  tick(s) { const e = o(s, 'a'); s.run = Math.max(0, s.run + (Math.abs(s.p.vx) > 3.2 ? 1 : -1.6)); if (s.run >= 48 && !e.vy) { s.run = 0; e.off = 0; e.x = cx(s) - 32 + s.p.vx * 14; e.y = CE - 50; e.vy = 17; s.ev.push(['whistle', e.x, 60]); } if (e.off) e.vy = 0; } },
{ n: 'Wet floor', h: 'You slide. Brake early, because the door likes to be behind you.',
  ice: 1, e: [sp(520, 30), fl(0, 300), fl(370, 960), X(938, 340, 22, 100, { sk: 'spike', dir: 'l' }), D(860), sign(180, 330, 'Wet floor')],
  r: [[past(730), go('door', 600, null, 14)]] },
{ n: 'Deep breath', h: 'The float runs out over the second pool. Be high up when it does.',
  g: .2, jv: 7.6, e: [X(0, CE, 960, 24, { sk: 'spike', dir: 'd' }), fl(0, 200), fl(420, 510), fl(730, 960), D(880), sign(100, 250, 'You feel lighter')],
  zone: [0, 640], r: [], tick(s) { const f = cx(s) < 640; s.g = f ? .2 : .62; s.jv = f ? 7.6 : 11; } },
{ n: 'Diving board', h: 'The board throws you too far. Pull back in the air.',
  e: [fl(0, 330), J(270, F, 14, { ax: 11, sk: 'board' }), fl(500, 620), X(620, 500, 340, 60, { sk: 'spike', dir: 'u' }), X(330, 500, 170, 60, { sk: 'spike', dir: 'u' }), D(538), sign(150, 330, 'Expert divers only')], r: [] },
{ n: 'The deep end', h: 'The hotel never lies about where the door is not.',
  e: [S(0, 300, 220, 310, { sk: 'floor' }), X(220, 480, 100, 60, { sk: 'spike', dir: 'u' }), S(320, 300, 180, 310, { sk: 'floor' }), S(500, 490, 130, 120, { sk: 'floor' }), S(630, 300, 330, 310, { sk: 'floor' }), D(545, { on: 490 }), D(880, { k: 'fake', n: 'f', on: 300 }), sign(270, 190, 'Door down here'), sign(565, 190, 'Definitely not down here')],
  y: 300, r: [] },
// ----- Floor 5: the mirror wing -----
{ n: 'Mirror hall', h: 'Inside the glass, left is right.',
  zone: [290, 655], e: [fl(0, 390), fl(455, 610), fl(675, 960), D(880), sign(150, 330, 'You look well')], r: [], tick(s) { s.rev = cx(s) > 290 && cx(s) < 655; } },
{ n: 'Upside down', h: 'Jump flips the room. Come down before the ceiling bites.',
  flip: 1, e: [X(690, CE - 24, 90, 20, { sk: 'spike', dir: 'd', n: 'a' }), sp(240, 110), X(400, CE, 90, 20, { sk: 'spike', dir: 'd' }), sp(530, 130), fl(0, 960), D(880), sign(130, 250, 'Jump turns the room over')],
  r: [[past(590), go('a', null, CE, 4)]] },
{ n: 'Power cut', h: 'Count the spikes while the lights are on. The eyes belong to a trolley.',
  dark: 1, e: [sp(230, 36), sp(540, 36), sp(690, 36), fl(0, 370), fl(440, 960), X(990, F - 38, 56, 38, { sk: 'cart', n: 'a' }), D(880), sign(120, 330, 'We are saving power')],
  r: [[past(450), push('a', -3.4)]] },
{ n: 'You again', h: 'It walks where you walked. After you take the key, jump over it.',
  e: [fl(0, 960), S(420, 390, 80, 50, { sk: 'block' }), X(-99, -99, PW, PH, { sk: 'twin', n: 'z' }), D(30, { lock: 1 }), { k: 'key', n: 'key', x: 890, y: 400, w: 26, h: 26 }, sign(220, 330, 'You have met before')],
  s: 120, twin: 75, r: [] },
{ n: 'Welcome back', h: 'You remember the floor. The hotel knows you remember.',
  e: [fl(0, 400), fl(400, 510), fl(510, 620, { n: 'b' }), fl(620, 960), lamp(470, 'c'), D(880), sign(200, 330, 'Your room is this way')],
  r: [[both(past(350), air), all(set(s => { o(s, 'c').vy = 13; }), drop('c'))], [past(495), drop('b')], [past(800), go('door', null, 200, 14)], [past(800), go('door', null, F - 62, 5), 50]] },
// ----- Floor 6: the penthouse -----
{ n: 'Going up', h: 'Watch for the empty spot in each row and get there first.',
  s: 467, e: [S(320, F, 320, 18, { sk: 'lift' }), ...[[410, 640, 0], [320, 550, 1], [320, 420, 2], [500, 640, 2], [410, 640, 3], [320, 550, 4]].map(([a, b, i], j) => X(a, -60, b - a, 34, { sk: 'bags', n: 'w' + j, land: F, wait: 50 + i * 72 })),
    S(1000, F, 240, 170, { sk: 'floor', n: 'f' }), D(1110), sign(480, 200, 'Mind the luggage')],
  r: [...[0, 1, 2, 3, 4, 5].map(j => [s => s.t >= o(s, 'w' + j).wait, push('w' + j, 0, 5.4)]), [at(440), all(go('f', 720, null, 5), go('door', 830, null, 5))]] },
{ n: 'The bill', h: 'Keep moving. The door jumps up to the shelf at the end.',
  e: [hid(560, 34, 'a'), X(-300, CE, 220, 380, { sk: 'bill', n: 'w' }), fl(0, 400), S(250, 400, 40, 40, { sk: 'block' }), fl(470, 960), S(690, 385, 46, 55, { sk: 'block' }), led(850, 355, 110), D(890), sign(150, 330, 'About your bill')],
  r: [[at(25), push('w', 3.35)], [past(480), pop('a')], [past(765), go('door', null, 355 - 62, 9)]] },
{ n: 'Two paths', h: 'The scary path is the honest one. Give the second set of spikes a second.',
  e: [sp(350, 110, { n: 'a' }), sp(590, 130, { n: 'b' }), fl(0, 960), led(180, 370, 80), led(300, 300, 270), led(570, 300, 170, { n: 'u' }), D(880), sign(430, 230, 'Safe'), sign(405, 370, 'Certain doom')],
  r: [[both(past(300), s => s.p.y > 340), hide('a')], [both(past(520), s => s.p.y > 340), hide('b'), 20], [both(past(520), s => s.p.y > 340), pop('b'), 95], [both(past(560), s => s.p.y < 300), drop('u')]] },
{ n: 'Three jumps', h: 'Do not spend one on the spikes that come and go.',
  jumps: 3, e: [sp(390, 44, { n: 'a' }), fl(0, 200), fl(275, 510), fl(585, 800), S(660, 395, 44, 45, { sk: 'block' }), J(748, F, 13), fl(890, 960), D(908), sign(100, 330, 'Your stay includes 3 jumps')],
  r: [], tick(s) { const t = s.t % 150; if (t === 60) hide('a')(s); if (t === 125) pop('a')(s); } },
{ n: 'Your room', h: 'Four moves, then it gives up. So did you, nearly.',
  e: [hid(560, 40, 'q'), fl(0, 400), fl(400, 500, { n: 'a' }), fl(500, 960), led(0, 350, 130), lamp(770, 'c'), X(990, F - 38, 56, 38, { sk: 'cart', n: 't' }), D(880), sign(480, 230, 'Do not disturb')],
  r: [[past(690), drop('c')], [past(800), all(go('door', 30, 350 - 62, 15), drop('a'))], [s => s.f[1] === -1 && cx(s) < 250, all(go('door', 640, F - 62, 15), pop('q'))], [s => s.f[2] === -1 && cx(s) > 510, all(go('door', 880, null, 12), push('t', -7))],
    [s => s.f[3] === -1 && cx(s) > 680, set(s => { s.fine = 1; o(s, 'door').tx = null; })]],
  tick(s) { if (s.fine) { const d = o(s, 'door'); d.x = Math.max(640, d.x - 1.6); } } },
// ----- Floor 7: the attic -----
{ n: 'Overbooked', h: 'Turn the room over early each time. The bill does not wait.',
  flip: 1, e: [X(-300, CE, 220, 380, { sk: 'bill', n: 'w' }), sp(240, 90), X(440, CE, 90, 20, { sk: 'spike', dir: 'd' }), sp(640, 100), fl(0, 960), D(880), sign(300, 250, 'Your room has been given away')],
  r: [[at(25), push('w', 3.4)]] },
{ n: 'Loose boards', h: 'Every board falls soon after you touch it, and two fall early. Never stop.',
  e: [hid(812, 34, 'q'), fl(0, 160), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => fl(160 + i * 80, 240 + i * 80, { n: 't' + i })), fl(800, 960), D(900), sign(200, 250, 'Mind the old boards')],
  r: [...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [on('t' + i), s => { if (!o(s, 't' + i).g) shake('t' + i, 36)(s); }]), [past(330), drop('t3')], [past(540), drop('t6')], [past(700), pop('q')]] },
{ n: 'Blown fuse', h: 'Learn the shelves before the lights go. The last one drops, and something is coming.',
  dark: 1, e: [fl(0, 180), led(250, 405, 80), led(400, 365, 70), led(545, 400, 80, { n: 'b' }), fl(695, 960), sp(780, 34), X(990, F - 38, 56, 38, { sk: 'cart', n: 'a' }), D(890), sign(130, 330, 'Bulbs cost money')],
  r: [[on('b'), shake('b', 16)], [past(650), push('a', -4)]] },
{ n: 'Rush hour', h: 'Trolleys on the floor, plates in the air, over and over. Wait on the near side of a gap.',
  e: [fl(0, 300), fl(390, 600), fl(690, 960), X(-200, F - 38, 56, 38, { sk: 'cart', n: 'a' }), X(-200, 356, 46, 16, { sk: 'plate', n: 'c' }), D(880), sign(150, 250, 'Deliveries all day')],
  r: [], tick(s) { const t = s.t % 170; if (t === 25) { o(s, 'a').x = 990; push('a', -6.5)(s); } if (t === 110) { o(s, 'c').x = 990; push('c', -6.5)(s); } } },
{ n: 'Lost luggage', h: 'Fetch the key at the top left first. Then leave the long shelf before it drops.',
  e: [fl(0, 960), led(200, 365, 120), led(370, 295, 120), led(190, 225, 100, { n: 'c' }), led(360, 155, 140, { n: 'd' }), led(0, 160, 110), led(655, 165, 305), X(0, 545, 960, 600, { sk: 'water', n: 'w' }), { k: 'key', n: 'key', x: 20, y: 120, w: 26, h: 26 }, D(890, { on: 165, lock: 1 }), sign(700, 330, 'Lost property is upstairs')],
  r: [[at(50), push('w', 0, -.5)], [s => o(s, 'w').y < 215, push('w', 0, 0)], [s => s.p.key && s.p.on === s.id.d, shake('d', 50)]] },
// ----- Floor 8: the roof -----
{ n: 'Strong wind', h: 'Jump when the wind is behind you, and steer back before you land.',
  e: [fl(0, 220), fl(335, 435), fl(565, 650), fl(775, 960), D(890), sign(130, 330, 'Hold on to your hat')],
  r: [], tick(s) { const t = s.t % 200; s.wind = t < 90 ? 1.7 : t < 100 ? 0 : t < 190 ? -1.7 : 0; if (t === 0 || t === 100) s.ev.push(['whoosh', s.p.x, s.p.y]); } },
{ n: 'Checkout', h: 'Everything you have met, once more, with the bill behind you.',
  e: [hid(265, 34, 'q'), X(-300, CE, 220, 380, { sk: 'bill', n: 'w' }), fl(0, 380), fl(470, 640), S(585, 395, 40, 45, { sk: 'block' }), fl(640, 720, { n: 'b' }), fl(720, 960), led(840, 355, 120), D(890), sign(150, 250, 'Checkout is now')],
  r: [[at(25), push('w', 3.7)], [past(190), pop('q')], [past(560), drop('b')], [past(790), go('door', null, 355 - 62, 9)]] },
{ n: 'Trampolines', h: 'Green is safe. Red throws you into the spikes, so land short and hop over it.',
  e: [fl(0, 150), fl(270, 330), J(275, F, 15), fl(465, 610), J(555, F, 21, { sk: 'red' }), X(420, CE, 300, 24, { sk: 'spike', dir: 'd' }), fl(680, 960), sp(790, 30), D(890), sign(110, 330, 'Guests may bounce')], r: [] },
{ n: 'You again, faster', h: 'It is closer behind you this time, and the floor will not wait for your return.',
  e: [fl(0, 300), fl(300, 390, { n: 'a' }), fl(390, 960), S(600, 390, 70, 50, { sk: 'block' }), X(-99, -99, PW, PH, { sk: 'twin', n: 'z' }), D(30, { lock: 1 }), { k: 'key', n: 'key', x: 890, y: 400, w: 26, h: 26 }, sign(240, 330, 'You two know each other')],
  s: 120, twin: 58, r: [[s => s.p.key, drop('a')]] },
{ n: 'Your actual room', h: 'Five moves this time. Then it walks to you, and it means it.',
  e: [hid(560, 40, 'q'), fl(0, 380), fl(380, 480, { n: 'a' }), fl(480, 960), led(0, 350, 130), led(660, 350, 120, { n: 'u' }), lamp(770, 'c'), X(990, F - 38, 56, 38, { sk: 'cart', n: 't' }), X(-90, F - 38, 56, 38, { sk: 'cart', n: 'v' }), D(890), sign(480, 230, 'Really do not disturb')],
  r: [[past(690), drop('c')], [past(800), all(go('door', 30, 350 - 62, 15), drop('a'))], [s => s.f[1] === -1 && cx(s) < 250, all(go('door', 890, F - 62, 15), pop('q'))], [s => s.f[2] === -1 && cx(s) > 500, push('t', -6)],
    [s => s.f[2] === -1 && cx(s) > 740, all(go('door', 698, 350 - 62, 12), push('v', 8))], [s => s.f[4] === -1 && s.p.on === s.id.u, all(go('door', 890, F - 62, 12), shake('u', 20))],
    [s => s.f[5] === -1 && cx(s) > 790 && o(s, 'door').tx == null, set(s => { s.fine = 1; })]],
  tick(s) { if (s.fine) { const d = o(s, 'door'); d.x = Math.max(800, d.x - 1.6); } } },
// ----- Floor 9: the cellar -----
{ n: 'Barrel run', h: 'Barrels come in pairs. Jump them on flat ground, never at the edge of the pit.',
  e: [fl(0, 440), fl(530, 960), barrel('a'), barrel('b'), D(890), sign(160, 330, 'More rooms below')], r: [], tick: all(loop('a', 230, 200, -5), loop('b', 230, 130, -5)) },
{ n: 'Dumb waiters', h: 'Step across when two shelves are level.',
  e: [fl(0, 160), hop(215, 420, 90, 'a'), hop(375, 330, 90, 'b'), hop(535, 420, 90, 'c'), fl(700, 960), sp(780, 40), D(890), sign(110, 250, 'Going up, going down')], r: [],
  tick: all(ferry('a', 215, 420, 215, 320, 1.4), ferry('b', 375, 330, 375, 430, 1.4), ferry('c', 535, 420, 535, 320, 1.4)) },
{ n: 'Both ways', h: 'One from the front, one from behind. The shelf is a good place to think.',
  e: [fl(0, 960), led(400, 365, 110), sp(690, 50), barrel('a'), barrel('b'), D(890), sign(160, 330, 'Mind your back')], r: [], tick: all(loop('a', 230, 190, -5.2), loop('b', 230, 90, 6)) },
{ n: 'Wine rack', h: 'Look at the floor while you can. Then listen for the barrels.',
  dark: 1, e: [fl(0, 470), fl(560, 960), sp(270, 40), sp(720, 40), barrel('a'), D(890), sign(130, 330, 'Best kept in the dark')], r: [], tick: loop('a', 240, 120, -4.4) },
{ n: 'Vintage', h: 'Take the key, then meet the barrels coming the other way with a hole in the floor.',
  e: [fl(0, 380), fl(380, 480, { n: 'f' }), fl(480, 960), sp(620, 40), barrel('a'), barrel('b'), D(30, { lock: 1 }), KEY(890, 400), sign(260, 330, 'A good year for keys')], s: 120,
  r: [[s => s.p.key, drop('f')]], tick: s => { if (s.p.key) loop('b', 200, 20, 5.5)(s); else loop('a', 230, 150, -5)(s); } },
// ----- Floor 10: the greenhouse -----
{ n: 'Spring bulbs', h: 'Let the bulbs do the jumping. Hold right and correct in the air.',
  e: [fl(0, 150), fl(250, 320), J(260, F, 14), fl(440, 510), J(450, F, 14), fl(630, 700), J(640, F, 14), fl(820, 960), D(900), sign(110, 330, 'Please water the guests')], r: [] },
{ n: 'Hungry plants', h: 'The doors with teeth move. Jump over them when they come close.',
  e: [fl(0, 420), fl(500, 960), D(300, { k: 'fake', n: 'a' }), D(700, { k: 'fake', n: 'b' }), D(890), sign(130, 250, 'Do not feed the doors')], r: [], tick: all(ferry('a', 300, F - 62, 180, F - 62, 1.3), ferry('b', 700, F - 62, 590, F - 62, 1.8)) },
{ n: 'Draught', h: 'The wind turns. Let it carry you over, never fight it over a gap.',
  e: [fl(0, 200), fl(330, 400), fl(530, 600), fl(735, 960), sp(810, 30), D(890), sign(110, 330, 'Someone left a window open')], r: [], tick: gust(90, 1.4) },
{ n: 'Sprinklers', h: 'Three beds of spikes, up and down in turn. Move with the wave.',
  e: [hid(200, 130, 'a'), hid(410, 130, 'b'), hid(620, 130, 'c'), fl(0, 960), D(890), sign(110, 330, 'Watered hourly')], r: [], tick: all(geyser('a', 140, 100, 75), geyser('b', 140, 50, 75), geyser('c', 140, 10, 75)) },
{ n: 'Thorns', h: 'Tap jump for a small hop. Holding it puts you in the thorns.',
  e: [fl(0, 480), fl(545, 960), S(210, CE, 590, 262, { sk: 'block' }), X(210, 322, 590, 20, { sk: 'spike', dir: 'd' }), sp(330, 24), sp(640, 24), sp(730, 24), D(890), sign(110, 330, 'Low branches')], r: [] },
// ----- Floor 11: the theatre -----
{ n: 'Curtain call', h: 'Four curtains, one rhythm. Go through each as it lifts.',
  e: [fl(0, 960), pr(200, 80, 'a'), pr(370, 80, 'b'), pr(540, 80, 'c'), pr(710, 80, 'd'), sp(480, 34), D(890), sign(110, 250, 'Four acts')], r: [], tick: all(press('a', 130, 80), press('b', 130, 40), press('c', 130, 100), press('d', 130, 20)) },
{ n: 'Understudy', h: 'It learns your part a second later. Do not wait on a shelf.',
  e: [fl(0, 170), hop(230, 400, 90, 'a'), hop(385, 370, 90, 'b'), hop(540, 400, 90, 'c'), fl(700, 960), S(790, 395, 40, 45, { sk: 'block' }), X(-99, -99, PW, PH, { sk: 'twin', n: 'z' }), D(890), sign(110, 250, 'Learn from the best')], twin: 60, r: crumble(26, 'a', 'b', 'c') },
{ n: 'Trapdoors', h: 'A trapdoor glows before it opens. Cross it while it is fresh.',
  e: [fl(0, 220), fl(220, 380, { n: 'a' }), fl(380, 460), fl(460, 620, { n: 'b' }), fl(620, 700), fl(700, 840, { n: 'c' }), fl(840, 960), D(890), sign(130, 330, 'Mind the stage')], r: [],
  tick: all(blink('a', 150, 60, 105), blink('b', 150, 10, 105), blink('c', 150, 110, 105)) },
{ n: 'Spotlight', h: 'The lights fall where you are heading. Keep starting and stopping.',
  e: [fl(0, 300), fl(395, 560), fl(655, 960), X(-200, -200, 64, 44, { sk: 'lamp', n: 'a', land: F, off: 1 }), X(-200, -200, 64, 44, { sk: 'lamp', n: 'b', land: F, off: 1 }), D(890), sign(140, 330, 'You are the star')], r: [], tick: all(rain('a', 110, 70, 7.5), rain('b', 110, 15, 7.5)) },
{ n: 'Encore', h: 'The door takes three bows. The floor behind you opens on each one.',
  e: [fl(0, 330), fl(330, 420, { n: 'a' }), fl(420, 600), fl(600, 680, { n: 'b' }), fl(680, 960), hid(500, 40, 'q'), lamp(200, 'l'), D(890), sign(300, 250, 'Encore')],
  r: [[past(790), all(go('door', 60, null, 15), drop('b'))], [s => s.f[0] === -1 && cx(s) < 480, drop('a')], [s => s.f[0] === -1 && cx(s) < 250, drop('l')], [s => s.f[0] === -1 && cx(s) < 180, all(go('door', 890, null, 15), pop('q'))]] },
// ----- Floor 12: the library -----
{ n: 'Which one', h: 'The real door has the same number as this room, top left. The numbers move on a timer.',
  e: [fl(0, 960), led(250, 370, 110), led(480, 370, 110), led(740, 370, 110), D(283, { k: 'fake', n: 'a', on: 370 }), D(513, { k: 'fake', n: 'b', on: 370 }), D(773, { n: 'c', on: 370 }), barrel('z'), sign(110, 250, 'Check your room number')], r: [],
  tick: s => { loop('z', 260, 170, -5)(s); if (s.t % 130 === 1) { const k = 2 - (s.t / 130 | 0) % 3, f = (s.n / 5 | 0) + 1, r = s.n % 5 + 1; ['a', 'b', 'c'].forEach((n, i) => { const e = o(s, n); e.k = i === k ? 'd' : 'fake'; e.num = i === k ? `${f}0${r}` : [`${f}${r}0`, `${f - 1}0${r}`][(i + k) % 2]; }); if (s.t > 2) s.ev.push(['swap', 480, 300]); } } },
{ n: 'Overdue', h: 'The fine is catching up. Clear the book stacks without slowing down.',
  e: [BILL, fl(0, 960), S(230, 395, 40, 45, { sk: 'block' }), sp(400, 60), S(540, 385, 46, 55, { sk: 'block' }), sp(690, 70), D(890), sign(170, 250, 'This guest is overdue')], r: [[at(25), push('w', 3.5)]] },
{ n: 'Returns', h: 'The books aim for where you are going. Change your mind often.',
  e: [fl(0, 370), fl(455, 960), sp(620, 46), bag('a', 64), bag('b', 64), D(890), sign(170, 330, 'Returns drop from above')], r: [], tick: all(rain('a', 100, 60, 7), rain('b', 100, 10, 7)) },
{ n: 'Quiet please', h: 'Short bursts only. Rest before each gap so you can run up to it.',
  e: [fl(0, 330), fl(405, 610), fl(685, 960), X(0, -90, 64, 50, { sk: 'anvil', n: 'a', land: F }), D(890), sign(160, 330, 'Quiet please')], run: 1, r: [], tick: s => ROOMS[15].tick(s) },
{ n: 'Top shelf', h: 'The shelves take turns. Climb when the next one has just come back.',
  e: [fl(0, 960), hop(230, 360, 100, 'a'), hop(390, 290, 100, 'b'), hop(230, 220, 100, 'c'), led(390, 155, 130), led(655, 165, 305), WATER, D(890, { on: 165 }), sign(700, 330, 'Fiction, top shelf')],
  r: [[at(90), push('w', 0, -.45)], [s => o(s, 'w').y < 215, push('w', 0, 0)]], tick: all(blink('a', 200, 0, 155), blink('b', 200, 130, 155), blink('c', 200, 65, 155)) },
// ----- Floor 13: there is no floor 13 -----
{ n: 'Wrong way', h: 'The door on the right is lying. Go left, and jump early.',
  s: 467, e: [fl(0, 180), fl(180, 270, { n: 'a' }), fl(270, 960), hid(340, 40, 'q'), D(30), D(890, { k: 'fake', n: 'f' }), sign(480, 250, 'Exit on the right')], r: [[s => cx(s) < 430, pop('q')], [s => cx(s) < 310, drop('a')]] },
{ n: 'Thirteen', h: 'Flip over the spikes, but on the far side of the glass your hands swap.',
  flip: 1, zone: [420, 700], glass: 1, e: [sp(230, 105), spk(425, 115), sp(615, 110), fl(0, 960), D(890), sign(140, 250, 'Still not here')], r: [], tick: s => { s.rev = cx(s) > 420 && cx(s) < 700; } },
{ n: 'Left is right', h: 'Your hands swap over every two seconds. Wait for the swap, then jump.',
  e: [fl(0, 270), fl(370, 510), fl(615, 960), sp(740, 40), D(890), sign(140, 330, 'This floor does not exist')], r: [], tick: turn(100) },
{ n: 'Nothing there', h: 'The shelves only show when you are close. There are four, each a normal jump apart.',
  e: [fl(0, 150), led(215, 405, 80, { hz: 1 }), led(360, 365, 80, { hz: 1 }), led(505, 405, 80, { hz: 1 }), led(650, 370, 80, { hz: 1 }), fl(800, 960), D(890), sign(110, 250, 'No shelves here')], r: [] },
{ n: 'The night porter', h: 'He walks through walls but he is slow. Lead him one way, then go the other.',
  e: [fl(0, 400), fl(490, 960), S(620, 385, 60, 55, { sk: 'block' }), X(20, 80, PW, PH, { sk: 'twin', n: 'z' }), D(30, { lock: 1 }), KEY(890, 400), sign(260, 330, 'He only wants to help')], s: 120, r: [], tick: chase('z', 2.3, 50) },
// ----- Floor 14: the casino -----
{ n: 'Fruit machine', h: 'Four reels, two speeds. Take them one at a time.',
  e: [fl(0, 960), pr(190, 120, 'a'), pr(360, 120, 'b'), pr(530, 120, 'c'), pr(700, 120, 'd'), D(890), sign(130, 250, 'Pull to play')], r: [], tick: all(press('a', 110, 65), press('b', 125, 35), press('c', 110, 90), press('d', 125, 100)) },
{ n: 'Five chips', h: 'Five jumps for three gaps and a block, so one spare. Wait out the spikes instead of jumping them.',
  jumps: 5, e: [hid(310, 60, 'q'), fl(0, 180), fl(265, 440), fl(525, 690), S(590, 392, 40, 48, { sk: 'block' }), fl(775, 960), hid(830, 40, 'r'), D(900), sign(110, 330, 'You have 5 chips')], r: [], tick: all(geyser('q', 150, 60, 70), geyser('r', 150, 0, 70)) },
{ n: 'All in', h: 'Bouncers from both sides and a floor that opens. Go on the glow.',
  e: [fl(0, 300), fl(300, 430, { n: 'a' }), fl(430, 580), fl(580, 710, { n: 'b' }), fl(710, 960), trolley('t'), trolley('u'), D(890), sign(130, 330, 'All in')], r: [], tick: all(blink('a', 160, 60, 95), blink('b', 160, 0, 95), loop('t', 240, 140, -5.4), loop('u', 240, 30, 6.2)) },
{ n: 'Pick a button', h: 'The house offers two. Neither is kind, but only the far one opens the gate.',
  e: [fl(0, 300), fl(300, 420, { n: 'a' }), fl(420, 960), B(336, 'b1', 'Win'), B(600, 'b2', 'Lose'), hid(840, 34, 'q'), bag('r', 90), S(770, CE, 22, 380, { sk: 'gate', n: 'g' }), trolley('t'), D(890)],
  r: [[hit('b1'), drop('a')], [hit('b2'), go('g', null, -330, 5), 55], [hit('b2'), s => { const e = o(s, 'r'); e.off = 0; e.x = 590; e.y = 30; e.vy = 9; }, 10], [hit('b2'), s => { const e = o(s, 't'); e.x = -90; e.vx = 6.6; }], [past(775), pop('q')]] },
{ n: 'Roulette', h: 'The balls circle each table. Jump in right behind one.',
  e: [fl(0, 170), S(270, 400, 70, 16, { sk: 'table' }), S(440, 380, 70, 16, { sk: 'table' }), S(610, 400, 70, 16, { sk: 'table' }), fl(790, 960), ball('a'), ball('b'), D(890), sign(110, 250, 'Place your bets')], r: [], tick: all(orbit('a', 390, 380, 95, 95, 130, 30), orbit('b', 560, 380, 95, 95, 130, 95)) },
// ----- Floor 15: the boiler room -----
{ n: 'Steam valves', h: 'The bill is behind you, so the valves decide your speed. Keep right of the paper.',
  e: [BILL, hid(260, 70, 'a'), hid(450, 70, 'b'), hid(640, 70, 'c'), fl(0, 960), S(760, 395, 40, 45, { sk: 'block' }), D(890), sign(170, 250, 'Vent before use')], r: [[at(40), push('w', 3.5)]], tick: all(geyser('a', 100, 45, 68), geyser('b', 100, 95, 68), geyser('c', 100, 45, 68)) },
{ n: 'Pressure', h: 'The belt drags you back under the press. Start your run just as it lifts.',
  e: [fl(0, 200), fl(200, 700, { sk: 'belt', bx: -1.6 }), fl(700, 960), pr(250, 90, 'a'), pr(410, 90, 'b'), pr(570, 90, 'c'), sp(760, 36), D(890), sign(110, 250, 'Pressure is normal')], r: [], tick: all(press('a', 125, 60), press('b', 125, 100), press('c', 125, 15)) },
{ n: 'Pipe work', h: 'The pipes let go in pairs. Balls swing through the gaps.',
  e: [fl(0, 160), hop(225, 410, 90, 'a'), hop(380, 380, 90, 'b'), hop(535, 410, 90, 'c'), fl(700, 960), ball('p'), D(890), sign(110, 250, 'Hot pipes')], r: [], tick: all(blink('a', 170, 0, 115), blink('b', 170, 115, 115), blink('c', 170, 60, 115), swing('p', 503, 60, 270, .7, 150, 0)) },
{ n: 'Shift change', h: 'Under two presses, take the key, and back again with a trolley behind you.',
  e: [fl(0, 440), fl(440, 530, { n: 'f' }), fl(530, 960), pr(250, 90, 'a'), pr(620, 90, 'b'), trolley('t'), D(30, { lock: 1 }), KEY(890, 400), sign(180, 250, 'Night shift')], s: 120, r: [[s => s.p.key, drop('f')], [s => s.p.key, push('t', 0)], [s => s.p.key, s => { const e = o(s, 't'); e.x = 1090; e.vx = -3.1; }, 40]], tick: all(press('a', 120, 60), press('b', 120, 0)) },
{ n: 'Overheating', h: 'Up the lifts, quickly. The last one only waits at the top for a moment.',
  e: [fl(0, 960), hop(240, 380, 100, 'a'), hop(420, 300, 100, 'b'), hop(600, 260, 100, 'c'), led(760, 170, 200), WATER, D(890, { on: 170 }), sign(130, 250, 'Please leave calmly')],
  r: [[at(70), push('w', 0, -.6)], [s => o(s, 'w').y < 215, push('w', 0, 0)]], tick: all(ferry('a', 240, 380, 240, 300, 1.2), ferry('b', 420, 300, 420, 230, 1.2), ferry('c', 600, 260, 600, 180, 1.2)) },
// ----- Floor 16: the cold store -----
{ n: 'Black ice', h: 'Take your time. Every slide needs a long stop.',
  ice: 1, e: [fl(0, 260), fl(365, 490), fl(595, 710), fl(815, 960), D(890), sign(130, 330, 'Freshly frozen')], r: [] },
{ n: 'Thin ice', h: 'It cracks as you touch it, and you cannot stop. So do not try to.',
  ice: 1, e: [fl(0, 180), ...[0, 1, 2, 3, 4, 5].map(i => fl(180 + i * 100, 280 + i * 100, { n: 't' + i })), hid(560, 36, 'q'), hid(835, 34, 'r'), fl(780, 960), D(900), sign(130, 330, 'Thin ice')],
  r: [...crumble(20, 't0', 't1', 't2', 't3', 't4', 't5'), [past(300), drop('t2')], [past(470), pop('q')], [past(600), drop('t5')], [past(690), pop('r')]] },
{ n: 'Frozen peas', h: 'The belt and the ice pull the same way. Jump sooner than feels right.',
  ice: 1, e: [fl(0, 200), fl(200, 420, { sk: 'belt', bx: 2 }), fl(530, 720, { sk: 'belt', bx: -2 }), fl(720, 960), sp(790, 30), trolley('a'), D(890), sign(130, 330, 'Keep frozen')], r: [], tick: loop('a', 260, 100, -5) },
{ n: 'Cold storage', h: 'Fetch the key, and start braking for the way back early.',
  ice: 1, e: [fl(0, 330), fl(410, 560), fl(560, 650, { n: 'f' }), fl(650, 960), hid(200, 40, 'q'), D(30, { lock: 1 }), KEY(880, 400), X(1000, 300, 60, 140, { sk: 'pile', n: 'c' }), sign(260, 330, 'Keys are kept on ice')], s: 120,
  r: [[s => s.p.key, all(push('c', -3), drop('f'))], [s => s.p.key && cx(s) < 420, pop('q')]] },
{ n: 'Icicles', h: 'They drop just ahead of you. Slide up, stop, let them fall.',
  ice: 1, e: [fl(0, 960), ...[[300, 'a'], [450, 'b'], [600, 'c'], [750, 'd']].map(([x, n]) => X(x - 24, CE, 48, 44, { sk: 'icicle', n, land: F })), sp(520, 30), D(890), sign(150, 330, 'Do not slam the door')],
  r: [[past(170), drop('a')], [past(318), drop('b')], [past(478), drop('c')], [past(618), drop('d')]] },
// ----- Floor 17: the spa -----
{ n: 'Bubble bath', h: 'The spikes rise in turns. Stay up while they are out.',
  g: .22, jv: 7.4, e: [hid(190, 170, 'a'), hid(405, 175, 'b'), hid(625, 180, 'c'), fl(0, 960), spk(0, 960), ball('p'), D(890), sign(110, 250, 'Warm, with a chance of spikes')], r: [], tick: all(geyser('a', 170, 150, 125), geyser('b', 170, 40, 125), geyser('c', 170, 95, 125), swing('p', 495, 60, 230, .8, 140, 0)) },
{ n: 'Steam room', h: 'You float. The plates go round, so pass behind them.',
  g: .22, jv: 7.6, e: [fl(0, 220), fl(420, 520), fl(740, 960), spk(0, 960), plate('a'), plate('b'), D(890), sign(110, 250, 'Breathe in')], r: [], tick: all(orbit('a', 320, 305, 60, 80, 130, 0), orbit('b', 630, 305, 60, 80, 130, 65)) },
{ n: 'Hot and cold', h: 'Light, then heavy, every two seconds. Take off when it has just turned light.',
  g: .2, jv: 7.6, e: [fl(0, 200), fl(400, 500), fl(700, 960), spk(0, 960), sp(800, 36), D(890), sign(110, 250, 'Hot, cold, hot, cold')], r: [], tick: s => { const f = s.t % 220 < 130; if (s.t > 1 && f !== s.g < .3) s.ev.push(['swap', s.p.x, s.p.y]); s.g = f ? .2 : .62; s.jv = f ? 7.6 : 11; } },
{ n: 'The full treatment', h: 'Float, wind and spikes. Wait for the wind to blow right.',
  g: .24, jv: 7.6, e: [fl(0, 200), fl(415, 495), hid(435, 40, 'q'), fl(720, 960), spk(0, 960), sp(790, 40), D(890), sign(110, 250, 'Everything included')], r: [], tick: all(gust(100, 1.7), geyser('q', 220, 90, 70)) },
{ n: 'High tide', h: 'Float from shelf to shelf. The water is slower than it looks, the balls are not.',
  g: .24, jv: 7.6, e: [fl(0, 960), led(260, 350, 100), led(520, 270, 100), led(260, 190, 100), led(620, 170, 340), WATER, ball('a'), D(890, { on: 170 }), sign(120, 250, 'The deep end is moving')],
  r: [[at(60), push('w', 0, -.6)], [s => o(s, 'w').y < 225, push('w', 0, 0)]], tick: orbit('a', 440, 255, 60, 70, 170, 0) },
// ----- Floor 18: the clock tower -----
{ n: 'Twelve strikes', h: 'Each step drops after you leave it, and your shadow is right behind.',
  e: [fl(0, 150), ...[0, 1, 2, 3].map(i => hop(210 + i * 150, i % 2 ? 360 : 405, 62, 't' + i)), fl(790, 960), X(-99, -99, PW, PH, { sk: 'twin', n: 'z' }), ball('p'), D(895), sign(110, 250, 'Nearly midnight')], twin: 48, r: crumble(14, 't0', 't1', 't2', 't3'), tick: swing('p', 465, 60, 250, .8, 110, 30) },
{ n: 'Tick', h: 'Ride the hand across. Step off before it turns.',
  e: [fl(0, 160), hop(200, 420, 110, 'a'), hop(640, 420, 110, 'b'), fl(800, 960), D(890), sign(110, 250, 'Tick')], r: [], tick: all(ferry('a', 200, 420, 370, 420, 2), ferry('b', 640, 420, 500, 420, 2)) },
{ n: 'Running late', h: 'Bill behind, moving floor ahead. Jump on early and off early.',
  e: [BILL, fl(0, 300), hop(390, 425, 110, 'a'), fl(590, 960), sp(690, 50), S(790, 395, 40, 45, { sk: 'block' }), D(890), sign(170, 250, 'You are late')], r: [[at(30), push('w', 3.1)]], tick: ferry('a', 390, 425, 330, 425, 1.5) },
{ n: 'Pendulum', h: 'Three weights. Walk under each one as it swings away.',
  e: [fl(0, 430), fl(515, 960), ball('a'), ball('b'), ball('c'), D(890), sign(110, 330, 'Do not touch the clock')], r: [], tick: all(swing('a', 270, 60, 345, .55, 130, 0), swing('b', 475, 60, 345, .55, 130, 45), swing('c', 690, 60, 345, .55, 110, 90)) },
{ n: 'Tock', h: 'The hands cross in the middle. Change over there, and duck the weight.',
  e: [fl(0, 150), hop(190, 420, 100, 'a'), hop(690, 370, 100, 'b'), fl(830, 960), ball('p'), D(895), sign(110, 250, 'Tock')], r: [], tick: all(ferry('a', 190, 420, 420, 420, 2.2), ferry('b', 690, 370, 490, 370, 2.2), swing('p', 480, 60, 215, .6, 140, 0)) },
// ----- Floor 19: the moon annexe -----
{ n: 'Orbit', h: 'Two moons, one shelf. Land as they part.',
  g: .3, jv: 8.6, e: [fl(0, 180), led(385, 385, 190), fl(775, 960), ball('a'), ball('b'), sp(830, 30), D(900), sign(110, 250, 'Low orbit')], r: [], tick: all(orbit('a', 480, 350, 165, 130, 190, 0), orbit('b', 480, 350, 165, 130, 190, 95)) },
{ n: 'The dark side', h: 'Four rocks, all the same distance apart. Count your jumps.',
  g: .3, jv: 8.6, dark: 1, e: [fl(0, 170), led(345, 410, 60), led(540, 370, 60), led(735, 410, 60), fl(890, 960), D(910), ball('a'), sign(110, 330, 'No lamps up here')], r: [], tick: swing('a', 565, 60, 230, .9, 150, 0) },
{ n: 'One small step', h: 'Big jumps, slow landings. Aim for the start of each rock.',
  g: .3, jv: 8.6, e: [fl(0, 180), fl(395, 450), fl(660, 712), fl(890, 960), D(912), plate('a'), sign(110, 250, 'Welcome to the moon')], r: [], tick: orbit('a', 555, 310, 80, 90, 130, 0) },
{ n: 'Solar wind', h: 'With this little weight the wind owns you. Only leave the ground when it blows right.',
  g: .3, jv: 8.6, e: [fl(0, 200), fl(440, 530), fl(770, 960), D(890), sp(840, 26), sign(110, 330, 'Solar wind warning')], r: [], tick: gust(110, 1.6) },
{ n: 'Crater', h: 'Meteors land where you are heading. Jump late and drift back.',
  g: .3, jv: 8.6, e: [fl(0, 230), fl(435, 530), fl(735, 960), bag('a', 56), bag('b', 56), D(890), sign(130, 330, 'Mind the weather')], r: [], tick: all(rain('a', 70, 10, 8.5), rain('b', 70, 45, 8.5)) },
// ----- Floor 20: the top floor -----
{ n: 'Old friends', h: 'Your shadow, a falling floor and a barrel. Say hello and keep walking.',
  e: [hid(760, 40, 'q'), fl(0, 260), fl(260, 365, { n: 'a' }), fl(365, 540), fl(540, 645, { n: 'b' }), fl(645, 960), S(430, 395, 40, 45, { sk: 'block' }), X(-99, -99, PW, PH, { sk: 'twin', n: 'z' }), barrel('c'), D(890), sign(140, 250, 'Everyone is here')], twin: 34, r: [[past(200), drop('a')], [past(500), drop('b')], [past(690), pop('q')]], tick: loop('c', 150, 115, -6) },
{ n: 'Final reminder', h: 'The fastest bill yet. Clean jumps only.',
  e: [BILL, hid(240, 40, 'q'), fl(0, 370), fl(460, 600), fl(690, 960), X(520, 345, 60, 16, { sk: 'plate', n: 'z' }), hid(790, 40, 'r'), D(890), sign(170, 250, 'Final reminder')], r: [[at(20), push('w', 3.8)], [past(165), pop('q')], [past(710), pop('r')]] },
{ n: 'Staff only', h: 'The porter is quicker up here. Take the key and lose him over the block.',
  e: [fl(0, 330), fl(330, 420, { n: 'f' }), fl(420, 960), S(560, 385, 60, 55, { sk: 'block' }), X(480, 70, PW, PH, { sk: 'twin', n: 'z' }), D(30, { lock: 1 }), KEY(890, 400), sign(260, 250, 'Staff only')], s: 120, r: [[s => s.p.key, drop('f')]], tick: chase('z', 2.4, 60) },
{ n: 'Nothing works', h: 'Wind, swapped hands and three gaps. Only jump when both are on your side.',
  e: [fl(0, 220), fl(340, 435), fl(555, 650), fl(770, 960), sp(830, 26), D(890), sign(130, 330, 'Out of order')], r: [], tick: all(gust(90, 1.7), turn(140)) },
{ n: 'The end of the hall', h: 'Six moves. Then there is nowhere left for it to go.',
  e: [hid(540, 40, 'q'), hid(250, 40, 'r'), fl(0, 360), fl(360, 450, { n: 'a' }), fl(450, 960), led(0, 350, 120), led(640, 350, 120, { n: 'u' }), lamp(770, 'c'), trolley('t'), barrel('v'), D(890), sign(480, 230, 'This is the last one. Honest')],
  r: [[past(690), drop('c')], [past(800), all(go('door', 30, 350 - 62, 15), drop('a'))], [s => s.f[1] === -1 && cx(s) < 330, pop('r')], [s => s.f[1] === -1 && cx(s) < 170, all(go('door', 890, F - 62, 15), pop('q'))], [s => s.f[3] === -1 && cx(s) > 480, s => { const e = o(s, 't'); e.x = 990; e.vx = -6; }],
    [s => s.f[3] === -1 && cx(s) > 740, all(go('door', 678, 350 - 62, 12), s => { const e = o(s, 'v'); e.x = -90; e.vx = 8; })], [s => s.f[5] === -1 && s.p.on === s.id.u, all(go('door', 890, F - 62, 12), shake('u', 20))], [s => s.f[6] === -1 && cx(s) > 790 && o(s, 'door').tx == null, set(s => { s.fine = 1; })]],
  tick: s => { if (s.fine) { const d = o(s, 'door'); d.x = Math.max(800, d.x - 1.6); } } },
];

// ---------- the rules of moving ----------
const lap = (a, b, i = 0) => a.x < b.x + b.w - i - .001 && a.x + a.w > b.x + i + .001 && a.y < b.y + b.h - i - .001 && a.y + a.h > b.y + i + .001;
function start(n) {
  const L = ROOMS[n], id = {}; L.e.forEach((e, i) => { if (e.n) id[e.n] = i; });
  return { n, t: 0, id, e: L.e.map(e => ({ vx: 0, vy: 0, ...e })), f: L.r.map(() => 0), ev: [], run: 0, g: L.g || .62, jv: L.jv || 11, rev: false, wind: 0, m: 0, h: [],
    p: { x: L.s || 50, y: (L.y || F) - PH, w: PW, h: PH, vx: 0, vy: 0, on: -1, up: 1, co: 0, jb: 0, jh: false, face: 1, key: 0, jl: L.jumps || 99, dead: '', won: false } };
}
const copy = s => ({ ...s, e: s.e.map(e => ({ ...e })), f: s.f.slice(), ev: [], h: s.h.slice(), p: { ...s.p } });
const die = (s, why) => { if (s.p.dead || s.p.won) return; s.p.dead = why; s.ev.push(['die', s.p.x, s.p.y]); };
const stuck = s => s.p.x < -.5 || s.p.x > W - PW + .5 || s.p.y < CE - .5 && s.n !== 6 || s.e.some(e => e.k === 's' && !e.off && lap(s.p, e, .5));

function moveThing(s, e, i) {
  if (e.off) return;
  if (e.sh > 0 && --e.sh === 0) { e.g = 1; s.ev.push(['drop', e.x, e.y]); }
  let dx = e.vx, dy = e.vy;
  if (e.g) { e.vy = Math.min(15, e.vy + .7); dy = e.vy; }
  if (e.tx != null) { const ax = e.tx - e.x, ay = e.ty - e.y, d = Math.hypot(ax, ay); if (d <= e.v) { dx = ax; dy = ay; e.tx = null; if (e.k === 's' && dy > 6) s.ev.push(['slam', e.x + e.w / 2, e.y + e.h]); } else { dx = ax / d * e.v; dy = ay / d * e.v; } }
  if (!dx && !dy) return;
  const p = s.p, ride = e.k === 's' && p.on === i; e.x += dx; e.y += dy;
  if (e.land && e.y + e.h >= e.land) { e.off = 1; e.g = 0; s.ev.push(['smash', e.x + e.w / 2, e.land, e.sk]); return; }
  if (e.k !== 's') return;
  if (ride) { p.x += dx; p.y += dy; if (p.x < 0) p.x = 0; if (p.x > W - PW) p.x = W - PW; if (stuck(s)) { p.x -= dx; if (stuck(s)) die(s, 'crush'); } }
  else if (lap(p, e)) { if (dy) p.y = dy > 0 ? e.y + e.h : e.y - PH; else p.x = dx > 0 ? e.x + e.w : e.x - PW; if (stuck(s)) die(s, 'crush'); }
}

function step(s, ix, jump) {
  s.ev = []; const p = s.p, L = ROOMS[s.n]; if (p.dead || p.won) return s;
  s.t++;
  for (let i = 0; i < L.r.length; i++) { const r = L.r[i]; if (s.f[i] === -1) continue; if (!s.f[i] && r[0](s)) s.f[i] = s.t + (r[2] || 0); if (s.f[i] && s.t >= s.f[i]) { s.f[i] = -1; r[1](s); } }
  if (L.tick) L.tick(s);
  for (let i = 0; i < s.e.length; i++) moveThing(s, s.e[i], i);
  if (p.dead) return s;

  if (s.rev) ix = -ix; if (ix) p.face = ix;
  const ground = p.on !== -1, want = ix * RUN, ice = L.ice && ground;
  let a = ice ? .09 : ground ? .75 : .55; if (Math.abs(p.vx) > RUN + .1) a = ix * p.vx < 0 ? .32 : .04;
  p.vx += Math.max(-a, Math.min(a, want - p.vx));
  if (jump && !p.jh) p.jb = 7; else if (p.jb) p.jb--;
  p.co = ground ? 6 : Math.max(0, p.co - 1);
  if (p.jb && p.co) {
    p.jb = p.co = 0;
    if (L.flip) { p.up = -p.up; p.vy = 0; s.ev.push(['flip', p.x, p.y]); }
    else if (p.jl > 0) { if (p.jl < 99) p.jl--; p.vy = -s.jv; p.cut = 1; s.ev.push(['jump', p.x + PW / 2, p.y + PH]); }
    else s.ev.push(['nojump', p.x, p.y]);
  }
  if (!jump && p.cut && p.vy < 0) { p.vy *= .45; p.cut = 0; } if (p.vy >= 0) p.cut = 0; p.jh = jump;
  p.vy = Math.max(-24, Math.min(14, p.vy + s.g * p.up));

  const belt = ground && s.e[p.on] && s.e[p.on].bx || (ground ? 0 : s.wind), wasOn = p.on; p.x += p.vx + belt; const dx = p.vx + belt;
  for (const e of s.e) if (e.k === 's' && !e.off && lap(p, e)) { p.x = dx > 0 ? e.x - PW : e.x + e.w; p.vx = 0; }
  if (p.x < 0) { p.x = 0; p.vx = 0; } if (p.x > W - PW) { p.x = W - PW; p.vx = 0; }
  p.y += p.vy; p.on = -1; const vy = p.vy;
  for (let i = 0; i < s.e.length; i++) { const e = s.e[i]; if (e.k !== 's' || e.off || !lap(p, e)) continue; if (vy > 0) { p.y = e.y - PH; if (p.up > 0) p.on = i; } else { p.y = e.y + e.h; if (p.up < 0) p.on = i; } p.vy = 0; }
  if (p.y < CE && s.n !== 6) { p.y = CE; if (p.up < 0) p.on = -2; p.vy = 0; }
  if (p.on !== -1 && wasOn === -1 && Math.abs(vy) > 5) s.ev.push(['land', p.x + PW / 2, p.y + PH]);
  if (p.y > H + 10) { die(s, 'pit'); return s; }

  if (L.twin && (s.h.length || p.x !== (L.s || 50) || p.vy < 0)) { s.h.push(p.x, p.y, p.face); const z = o(s, 'z'); if (s.h.length > L.twin * 3) { [z.x, z.y, z.face] = s.h.splice(0, 3); } }
  for (const e of s.e) {
    if (e.off) continue;
    if (e.k === 'x' && lap(p, e, (e.sk === 'spike' ? 5 : 4) - s.m)) { die(s, e.sk); return s; }
    if (e.k === 'fake' && lap(p, e, 12 - s.m)) { e.bite = 1; die(s, 'bite'); return s; }
    if (e.k === 'b' && !e.on && lap(p, { x: e.x, y: e.y - 2, w: e.w, h: 12 })) { e.on = 1; s.ev.push(['button', e.x + 24, e.y]); }
    if (e.k === 'j' && p.vy >= 0 && lap(p, e)) { p.vy = -e.pw; if (e.ax) p.vx = e.ax; p.on = -1; p.co = 0; p.cut = 0; e.hit = s.t; s.ev.push(['boing', e.x + 25, e.y]); }
    if (e.k === 'key' && !p.key && lap(p, e)) { p.key = 1; e.off = 1; s.ev.push(['key', e.x + 13, e.y + 13]); }
    if (e.k === 'd' && e.tx == null && lap(p, e, 10) && (!e.lock || p.key)) { p.won = true; s.ev.push(['win', e.x + 22, e.y + 31]); return s; }
  }
  return s;
}
return { W, H, F, CE, PW, PH, ROOMS, start, copy, step };
})();
if (typeof module !== 'undefined') module.exports = Sim;
