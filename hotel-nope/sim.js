'use strict';
// Hotel Nope: the rules and the 40 rooms. No drawing and no browser in here, so tests/solve.js can run it in Node.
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

  if (L.twin) { s.h.push(p.x, p.y, p.face); const z = o(s, 'z'); if (s.h.length > L.twin * 3) { [z.x, z.y, z.face] = s.h.splice(0, 3); } }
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
