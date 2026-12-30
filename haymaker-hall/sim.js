'use strict';
// Haymaker Hall: the rules and the ten opponents. Runs without a browser, 60 steps a second.
// Directions are always as seen on screen. An opponent's punch lists the answers that beat it in `ok`:
// L and R dodge that way, D duck, H guard up high (hold up), B guard the body (stand still).
(function (root) {
const COUNT = 52, LIMIT = 180 * 60, JAB = 1.4, KO = 11;
const OK = { jab: 'LRDH', hook: 'DH', body: 'LRB', up: 'LR', slam: 'LR', rush: 'LR', chopL: 'R', chopR: 'L' };
const okFor = p => OK[p] || OK[p.slice(0, -1)];
// One punch. tell: warning in frames. gap: the last part of the warning can be interrupted with a punch.
const h = (pose, tell, dmg, more) => ({ pose, tell, dmg, ok: okFor(pose), ...more });
const mv = (hits, rec, combo, more) => ({ hits, rec, combo, ...more });

const FIGHTERS = [
  { id: 'batch', name: 'Bernie Batch', job: 'Baker', from: 'Haymaker Bakery', par: 75, hp: 84, wait: [70, 100], guard: ['hi', 'hi', 'lo'], learn: .2, patience: 6, counter: 'jab', up: [.5, .35], fast: [1, .94, .88],
    line: 'You look underdone, kid.', win: 'Fresh out of the oven!', tip: 'Bernie holds his gloves high, so go for the belly. When he leans back, a belly bump is coming: dodge left or right.',
    moves: { jab: mv([h('jabR', 46, 9)], 72, 6), jabL: mv([h('jabL', 46, 9)], 72, 6), body: mv([h('bodyL', 50, 10)], 70, 6), bump: mv([h('rush', 72, 18, { gap: 1 })], 96, 8, { big: 'Belly bump' }) },
    chains: [[['jab'], ['jabL'], ['body'], ['bump']], [['jab', 'jabL'], ['bump'], ['body']], [['jab', 'bump'], ['body', 'jabL'], ['bump']]] },
  { id: 'post', name: 'Penny Post', job: 'Letter carrier', from: 'Route 9', par: 75, hp: 86, wait: [55, 80], guard: ['lo', 'hi', 'lo'], learn: .3, patience: 5, counter: 'one', up: [.5, .4], fast: [1, .93, .87],
    line: 'Special delivery. Sign here.', win: 'Return to sender!', tip: 'Express Delivery is three punches in a row. Duck or dodge each one, and only swing back after the third.',
    moves: { one: mv([h('jabL', 38, 10)], 58, 5), two: mv([h('jabR', 38, 8), h('jabL', 34, 8)], 64, 6), up: mv([h('upR', 48, 16, { gap: 1 })], 74, 7), exp: mv([h('jabL', 62, 9), h('jabR', 34, 9), h('jabL', 34, 11)], 90, 8, { big: 'Express delivery' }) },
    chains: [[['one'], ['two'], ['exp']], [['two'], ['up'], ['exp']], [['up', 'one'], ['exp'], ['two', 'up']]] },
  { id: 'gale', name: 'Gus Gale', job: 'Lighthouse keeper', from: 'Gull Point', par: 80, hp: 90, wait: [50, 80], guard: ['hi', 'lo'], learn: .4, patience: 4, counter: 'hook', up: [.55, .4], fast: [1, .92, .85],
    line: 'Storm’s coming, little boat.', win: 'Another one on the rocks.', tip: 'Wide hooks go over your head if you duck. If he raises one hand up high, dodge away from that hand.',
    moves: { hook: mv([h('hookL', 42, 11)], 62, 5), hookR: mv([h('hookR', 42, 11)], 62, 5), chop: mv([h('chopL', 46, 14)], 72, 6), chopR: mv([h('chopR', 46, 14)], 72, 6), lamp: mv([h('slam', 86, 20, { gap: 1, lamp: 1 })], 92, 8, { big: 'Lamp out' }) },
    chains: [[['hook'], ['hookR'], ['chop'], ['lamp']], [['hook', 'chopR'], ['lamp'], ['hookR', 'chop']], [['chop', 'chopR'], ['lamp', 'hook'], ['hookR', 'hook']]] },
  { id: 'fizz', name: 'The Great Fizzini', job: 'Magician', from: 'Parts unknown', par: 80, hp: 90, wait: [45, 70], guard: ['lo', 'hi'], learn: .5, patience: 4, counter: 'jab', up: [.55, .4], fast: [1, .92, .86],
    line: 'Pick a glove. Any glove.', win: 'And for my next trick: a nap.', tip: 'After he vanishes, he comes back on one side with that hand raised. Dodge to the other side. He also fakes, so wait for the real swing.',
    moves: { jab: mv([h('jabL', 34, 11)], 54, 5), fake: mv([h('jabR', 28, 0, { fake: 1 }), h('jabL', 34, 13)], 64, 6), fake2: mv([h('hookL', 30, 0, { fake: 1 }), h('bodyR', 34, 13)], 64, 6), poofL: mv([h('chopL', 78, 17, { van: 40, gap: 1 })], 84, 7, { big: 'Now you see me' }), poofR: mv([h('chopR', 78, 17, { van: 40, gap: 1 })], 84, 7, { big: 'Now you see me' }), body: mv([h('bodyL', 34, 11)], 54, 5) },
    chains: [[['jab'], ['fake'], ['poofL'], ['poofR']], [['fake', 'body'], ['fake2'], ['poofL'], ['poofR']], [['poofL', 'poofR'], ['fake2', 'jab'], ['poofR', 'poofL'], ['fake', 'body']]] },
  { id: 'bess', name: 'Boiler Bess', job: 'Engine driver', from: 'The 6:15', par: 100, hp: 96, wait: [45, 70], guard: ['hi', 'both', 'lo'], learn: .5, patience: 4, counter: 'body', up: [.6, .45], fast: [1, .92, .86],
    line: 'Stand clear of the platform.', win: 'End of the line!', tip: 'When she builds up steam, wait for the white glint and punch right then. One jab lets all the pressure out.',
    moves: { body: mv([h('bodyL', 34, 12)], 52, 5), piston: mv([h('bodyL', 40, 9), h('bodyR', 30, 9), h('jabL', 32, 12)], 72, 6), slam: mv([h('slam', 46, 18)], 72, 6), up: mv([h('upL', 40, 17)], 66, 6), steam: mv([h('rush', 118, 42, { gap: 1, steam: 1 })], 100, 9, { big: 'Full steam' }) },
    chains: [[['body'], ['slam'], ['piston'], ['steam']], [['piston'], ['up', 'body'], ['steam'], ['slam']], [['slam', 'up'], ['steam', 'slam'], ['piston', 'up']]] },
  { id: 'toes', name: 'Tobin Toes', job: 'Dance teacher', from: 'Studio B', par: 95, hp: 92, wait: [36, 60], guard: ['lo', 'hi', 'none'], learn: .6, patience: 4, counter: 'step', up: [.6, .45], fast: [1, .9, .82],
    line: 'And five, six, seven, eight.', win: 'Take a bow, darling.', tip: 'Everything he does is in time. Learn the beat of the waltz: one side, the other side, then duck.',
    moves: { step: mv([h('chopL', 30, 12)], 52, 5), stepR: mv([h('chopR', 30, 12)], 52, 5), waltz: mv([h('chopL', 36, 10), h('chopR', 32, 10), h('hookL', 32, 13)], 76, 7, { big: 'One, two, three' }), waltz2: mv([h('chopR', 36, 10), h('chopL', 32, 10), h('hookR', 32, 13)], 76, 7, { big: 'One, two, three' }), spin: mv([h('hookR', 56, 9, { spin: 1 }), h('hookL', 32, 9), h('upR', 32, 17, { gap: 1 })], 86, 8, { big: 'Pirouette' }) },
    chains: [[['step'], ['stepR'], ['waltz'], ['waltz2']], [['waltz'], ['spin'], ['step', 'stepR'], ['waltz2']], [['spin'], ['waltz', 'step'], ['waltz2', 'stepR'], ['spin']]] },
  { id: 'hush', name: 'Hush Holloway', job: 'Librarian', from: 'Quiet floor', par: 90, hp: 94, wait: [34, 70], guard: ['hi', 'lo'], learn: .8, patience: 3, counter: 'snap', up: [.6, .5], fast: [1, .92, .86],
    line: 'Shhh.', win: 'You are very overdue.', tip: 'There is no noise before these punches. Watch the shoulders. After a shush, count to one and move.',
    moves: { snap: mv([h('jabL', 26, 12)], 46, 5), snapR: mv([h('jabR', 26, 12)], 46, 5), low: mv([h('bodyR', 27, 13)], 46, 5), stamp: mv([h('jabR', 25, 9), h('bodyL', 28, 9), h('upR', 32, 17)], 72, 7), shush: mv([h('chopR', 78, 20, { shush: 1, gap: 1 }), h('chopL', 30, 16)], 84, 8, { big: 'Silence' }), shush2: mv([h('slam', 78, 24, { shush: 1, gap: 1 })], 84, 8, { big: 'Silence' }) },
    chains: [[['snap'], ['low'], ['stamp'], ['shush']], [['snapR', 'low'], ['stamp'], ['shush2'], ['shush']], [['stamp', 'snap'], ['shush', 'low'], ['shush2', 'snapR']]] },
  { id: 'yeti', name: 'Snowball Sue', job: 'Yeti', from: 'Up past the ski lift', par: 90, hp: 112, wait: [40, 70], guard: ['lo', 'hi', 'lo'], learn: .6, patience: 4, counter: 'maul', up: [.65, .5], fast: [1, .92, .85],
    line: 'GRAWWR! (Hello!)', win: 'GRAWWR! (Good game!)', tip: 'Sue’s arms cover half the ring, so go away from the raised paw. In the middle of an avalanche, the last hit is the only one you can answer.',
    moves: { maul: mv([h('chopL', 32, 15)], 58, 5), maulR: mv([h('chopR', 32, 15)], 58, 5), ball: mv([h('jabR', 40, 10, { ball: 1 }), h('jabL', 30, 10, { ball: 1 })], 58, 6), clap: mv([h('hookL', 34, 16)], 60, 6), aval: mv([h('slam', 74, 14, { gap: 1 }), h('chopR', 32, 12), h('chopL', 32, 12), h('slam', 36, 18)], 100, 10, { big: 'Avalanche' }) },
    chains: [[['maul'], ['maulR'], ['ball'], ['clap'], ['aval']], [['ball', 'maul'], ['aval'], ['clap', 'maulR']], [['aval'], ['maul', 'clap'], ['ball', 'ball'], ['maulR', 'maul']]] },
  { id: 'vend', name: 'Vendo 9', job: 'Vending machine', from: 'Level 2, by the lifts', par: 95, hp: 90, wait: [34, 56], guard: ['both'], learn: 0, patience: 3, counter: 'can', up: [.65, .5], fast: [1, .92, .86],
    line: 'PLEASE INSERT FACE.', win: 'NO REFUNDS.', tip: 'You can’t hurt a closed machine, so make it miss first. A blue arrow shows the safe way. A pink arrow is lying: go the other way.',
    moves: { can: mv([h('jabL', 30, 12)], 60, 6), l: mv([h('chopL', 34, 14, { sign: 1 })], 64, 6), r: mv([h('chopR', 34, 14, { sign: 1 })], 64, 6), fl: mv([h('chopL', 42, 15, { sign: -1 })], 70, 7), fr: mv([h('chopR', 42, 15, { sign: -1 })], 70, 7), combo: mv([h('chopL', 40, 11, { sign: 1 }), h('chopL', 32, 11, { sign: 1 }), h('chopR', 32, 13, { sign: 1 })], 82, 8, { big: 'Buy two get one' }), shake: mv([h('rush', 84, 26, { gap: 1, steam: 1 })], 96, 9, { big: 'Do not tilt' }) },
    chains: [[['l'], ['r'], ['can'], ['combo'], ['shake']], [['fl'], ['fr'], ['combo'], ['l', 'r'], ['shake']], [['fr', 'l'], ['combo', 'fl'], ['shake', 'can'], ['fl', 'fr']]] },
  { id: 'mayor', name: 'Mayor Max Haymaker', job: 'Undefeated since 1987', from: 'His own hall', par: 110, hp: 104, wait: [30, 58], guard: ['hi', 'lo', 'both'], learn: .8, patience: 3, counter: 'jab', up: [.7, .55], fast: [1, .9, .84],
    line: 'My name is on the building.', win: 'Four more years!', tip: 'The Golden Haymaker drops you in one hit. Punch him the moment his glove glints, or dodge away from it.',
    moves: { jab: mv([h('jabL', 25, 13)], 46, 5), low: mv([h('bodyR', 26, 14)], 46, 5), vote: mv([h('jabR', 28, 10), h('hookL', 30, 11), h('upL', 32, 17)], 70, 7), rib: mv([h('hookR', 30, 0, { fake: 1 }), h('chopL', 30, 17)], 64, 6), rib2: mv([h('slam', 34, 0, { fake: 1 }), h('jabL', 26, 15)], 62, 6), gold: mv([h('chopR', 92, 100, { gap: 1, gold: 1 })], 104, 9, { big: 'Golden Haymaker' }), goldL: mv([h('chopL', 84, 100, { gap: 1, gold: 1 })], 104, 9, { big: 'Golden Haymaker' }), camp: mv([h('chopL', 32, 11), h('chopR', 30, 11), h('hookL', 30, 11), h('bodyR', 30, 11), h('upL', 34, 18)], 96, 9, { big: 'Campaign trail' }) },
    chains: [[['jab'], ['low'], ['vote'], ['rib'], ['gold']], [['vote'], ['rib2', 'low'], ['gold'], ['camp']], [['camp'], ['goldL', 'jab'], ['rib', 'vote'], ['gold'], ['rib2', 'low']]] },
];
const LEAGUES = [{ name: 'Bakery Yard', of: [0, 1, 2] }, { name: 'Town Theatre', of: [3, 4, 5] }, { name: 'Haymaker Hall', of: [6, 7, 8, 9] }];

function start(n, seed) {
  return { n, f: FIGHTERS[n], seed: (seed || 1) >>> 0, st: 'intro', t: 0, clock: 0, ev: [], won: null, why: '', landed: 0, taken: 0, counters: 0, ended: 0,
    p: { hp: 100, meter: 0, downs: 0, st: 'idle', t: 0, side: 1, hi: false, buf: '', bt: 0, duckOk: true, mash: 0, need: 0, rest: 0 },
    o: { hp: 100, downs: 0, st: 'idle', t: 0, wait: 80, guard: 'hi', q: [], last: -1, mv: null, k: 0, combo: 0, hits: 0, ev: false, heavy: false } };
}
const rnd = S => { S.seed = (S.seed + 0x6D2B79F5) >>> 0; let t = S.seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const say = (S, ...e) => S.ev.push(e);
const phase = S => Math.min(2, S.o.downs);
const hitOf = S => S.o.mv && S.o.mv.hits[S.o.k];
const tellOf = S => { const x = hitOf(S); return x ? Math.round(x.tell * S.f.fast[phase(S)]) : 0; };
const gapNow = S => { const x = hitOf(S), d = tellOf(S); return S.o.st === 'tell' && !!x.gap && S.o.t >= d - 25 && S.o.t < d - 5; };

// What the player is safe from right now.
function cover(p, i) {
  if (p.st === 'dodge') return p.t >= 3 && p.t <= 25 ? (p.side < 0 ? 'L' : 'R') : '';
  if (p.st === 'duck') return p.t >= 3 && p.t <= 46 ? 'D' : '';
  if (p.st === 'idle') return i.u ? 'H' : 'B';
  return '';
}
function idle(S, extra) { const o = S.o, [a, b] = S.f.wait; o.st = 'idle'; o.t = 0; o.mv = null; o.combo = 0; if (!o.q.length) o.wait = Math.round((a + rnd(S) * (b - a)) * S.f.fast[phase(S)]) + (extra || 0); else o.wait = 16 + (extra || 0); o.guard = S.f.guard[Math.floor(rnd(S) * S.f.guard.length)]; }
function begin(S, key) { const o = S.o; o.mv = S.f.moves[key]; o.key = key; o.k = 0; o.st = 'tell'; o.t = 0; o.ev = false; o.hits = 0; say(S, 'tell', hitOf(S)); if (o.mv.big) say(S, 'big', o.mv.big); }
function next(S) {
  const o = S.o, list = S.f.chains[phase(S)];
  if (!o.q.length) { let k = Math.floor(rnd(S) * list.length); if (k === o.last) k = (k + 1) % list.length; o.last = k; o.q = list[k].slice(); }
  begin(S, o.q.shift());
}
function hurtFoe(S, dmg, hi, ko, kind) {
  const o = S.o; o.hp = Math.max(0, o.hp - dmg * 100 / S.f.hp); S.landed++; S.p.meter = ko ? 0 : Math.min(100, S.p.meter + (kind === 'counter' ? 24 : 7)); say(S, 'land', hi, ko, kind);
  if (o.hp <= 0) { o.heavy = ko; o.downs++; o.st = 'down'; o.t = 0; o.mv = null; o.q = []; o.combo = 0; S.st = 'odown'; S.t = 0; say(S, 'foedown', ko); return true; }
}
function punch(S, hi, ko, side) {
  const o = S.o, p = S.p, dmg = ko ? KO : JAB; p.hitSide = side;
  const whiff = () => { if (ko) p.meter = 0; say(S, 'whiff'); };
  if (o.st === 'open' || o.st === 'stun') {
    if (o.st === 'open') o.combo = o.mv ? o.mv.combo : 5;
    if (hurtFoe(S, dmg, hi, ko, 'combo')) return;
    o.combo -= ko ? 4 : 1; o.t = 0; o.side = side; o.hi = hi; o.st = o.combo <= 0 ? 'reel' : 'stun'; if (o.st === 'reel') o.q = []; return;
  }
  if (o.st === 'tell') {
    const x = hitOf(S);
    if (gapNow(S)) { S.counters++; o.combo = o.mv.combo + 1; if (hurtFoe(S, dmg * 1.6, hi, ko, 'counter')) return; o.st = 'stun'; o.t = -14; o.side = side; o.hi = hi; o.q = []; return; }
    if (x.van && o.t < x.van) return whiff();
    if (ko) p.meter = 0; say(S, 'block', hi); return;
  }
  if (o.st === 'idle' || o.st === 'flinch') {
    o.hits++;
    if (o.guard === 'both' || o.guard === (hi ? 'hi' : 'lo')) { if (ko) p.meter = 0; say(S, 'block', hi); }
    else { if (hurtFoe(S, ko ? dmg : dmg * .6, hi, ko, 'jab')) return; o.side = side; o.hi = hi; if (ko) { o.st = 'stun'; o.t = 0; o.combo = 3; return; } o.st = 'flinch'; o.t = 0; if (rnd(S) < S.f.learn) o.guard = hi ? 'hi' : 'lo'; }
    if (o.hits >= S.f.patience) { o.q = []; begin(S, S.f.counter); }
    return;
  }
  whiff();
}
function struck(S, x) {
  const p = S.p; p.hp = Math.max(0, p.hp - x.dmg); p.meter = Math.max(0, p.meter - 25); p.st = 'hurt'; p.t = 0; p.buf = ''; S.taken++; say(S, 'hurt', x);
  if (p.hp <= 0) { p.downs++; p.st = 'down'; p.t = 0; p.mash = 0; p.need = 8 + p.downs * 6; S.st = 'pdown'; S.t = 0; S.o.st = 'cheer'; S.o.t = 0; S.o.q = []; S.o.mv = null; say(S, 'playerdown'); }
}
function stepPlayer(S, i) {
  const p = S.p; p.t++;
  if (i.press) { p.buf = i.press; p.bt = 11; } else if (p.bt > 0 && !--p.bt) p.buf = '';
  if (!i.d) p.duckOk = true;
  const swing = p.buf && 'ABK'.includes(p.buf), free = p.st === 'idle' || p.st === 'dodge' && (p.t > 29 || swing && p.t > 13) || p.st === 'duck' && (p.t > 46 || swing && p.t > 13 || !i.d && p.t > 24) || p.st === 'punch' && p.t > 12 || p.st === 'ko' && p.t > 34 || p.st === 'hurt' && p.t > 22;
  if (free) {
    if (p.st !== 'idle') { p.st = 'idle'; p.t = 0; }
    const b = p.buf;
    if (b) {
      p.buf = '';
      if (b === 'K' && p.meter >= 100) { p.st = 'ko'; p.t = 0; p.hi = i.u; p.side = 1; say(S, 'wind'); }
      else if (b === 'A' || b === 'B') { p.st = 'punch'; p.t = 0; p.hi = i.u; p.side = b === 'A' ? -1 : 1; say(S, 'swing'); }
      else if (b === 'L' || b === 'R') { p.st = 'dodge'; p.t = 0; p.side = b === 'L' ? -1 : 1; say(S, 'dodge'); }
      else if (b === 'D') { p.st = 'duck'; p.t = 0; say(S, 'dodge'); }
      else if (b === 'K') say(S, 'empty');
    }
  }
  if (p.st === 'punch' && p.t === 5) punch(S, p.hi, false, p.side); else if (p.st === 'ko' && p.t === 13) punch(S, p.hi, true, p.side);
}
function stepFoe(S, i) {
  const o = S.o, p = S.p; o.t++;
  if (o.st === 'idle') { if (o.t >= o.wait) next(S); }
  else if (o.st === 'flinch') { if (o.t >= 13) { o.st = 'idle'; o.t = Math.max(0, o.wait - 26); } }
  else if (o.st === 'tell') {
    const x = hitOf(S), d = tellOf(S); if (x.gap && o.t === d - 25) say(S, 'glint');
    if (o.t >= d) { if (x.fake) { o.k++; o.t = 0; say(S, 'tell', hitOf(S)); } else { o.st = 'strike'; o.t = 0; o.ev = ''; say(S, 'throw', x); } }
  } else if (o.st === 'strike') {
    const x = hitOf(S);
    if (o.t <= 4 && !o.ev) { const c = cover(p, i); if (c && x.ok.includes(c)) { o.ev = c; if (c === 'H' || c === 'B') { p.hp = Math.max(1, p.hp - x.dmg * .12); say(S, 'guard', c); } else { say(S, 'dodged'); } } }
    if (o.t === 4 && !o.ev) { o.ev = 'X'; struck(S, x); if (p.st === 'down') return; }
    if (o.t >= 12) {
      if (o.k + 1 < o.mv.hits.length) { o.k++; o.st = 'tell'; o.t = 0; say(S, 'tell', hitOf(S)); }
      else if (o.ev === 'X') idle(S, 10);
      else { o.st = 'open'; o.t = 0; o.dur = Math.round(o.mv.rec * ('HB'.includes(o.ev) ? .5 : 1)); }
    }
  }
  else if (o.st === 'open') { if (o.t >= o.dur) idle(S); }
  else if (o.st === 'stun') { if (o.t >= 34) idle(S); }
  else if (o.st === 'reel') { if (o.t >= 44) idle(S); }
  else if (o.st === 'cheer' || o.st === 'rise') { if (o.t >= 40) idle(S); }
}
function finish(S, won, why) { S.st = 'end'; S.t = 0; S.won = won; S.why = why; S.p.st = won ? 'win' : S.p.st; if (!won) { S.o.st = 'cheer'; S.o.t = 0; } say(S, 'end', won, why); }

// i: { u, d } held, press: one of L R D A B K pressed this step (A left punch, B right punch, K power punch), or any key for getting up
function step(S, i) {
  S.t++; const o = S.o, p = S.p;
  if (S.st === 'intro') { if (S.t >= 100) { S.st = 'fight'; S.t = 0; say(S, 'bell'); idle(S); } return; }
  if (S.st === 'fight') { S.clock++; stepPlayer(S, i); if (S.st === 'fight') stepFoe(S, i); if (S.st === 'fight' && S.clock >= LIMIT) finish(S, false, 'time'); return; }
  if (S.st === 'odown') {
    p.t++; if (p.st !== 'idle' && p.t > 30) { p.st = 'idle'; p.t = 0; } p.buf = ''; o.t++;
    if (o.downs >= 3) { if (S.t === 110) finish(S, true, 'tko'); return; }
    if (S.t < 60) return; const c = Math.floor((S.t - 60) / COUNT) + 1; if ((S.t - 60) % COUNT === 0) say(S, 'count', c);
    const back = S.f.up[o.downs - 1] - (o.heavy ? .22 : 0), at = o.downs === 1 ? 5 : 8;
    if (c >= at && back > .3) { o.hp = back * 100; S.st = 'fight'; o.st = 'rise'; o.t = 0; S.t = 0; p.hp = Math.min(100, p.hp + 15); say(S, 'foeup'); }
    else if (c >= 10) finish(S, true, 'ko');
    return;
  }
  if (S.st === 'pdown') {
    o.t++; p.t++; if (p.downs >= 3) { if (S.t === 110) finish(S, false, 'tko'); return; }
    if (i.press && S.t > 20) p.mash++;
    if (S.t < 60) return; const c = Math.floor((S.t - 60) / COUNT) + 1; if ((S.t - 60) % COUNT === 0) say(S, 'count', c);
    if (c >= 3 && p.mash >= p.need) { p.hp = p.downs === 1 ? 65 : 45; p.st = 'idle'; p.t = 0; p.buf = ''; S.st = 'fight'; S.t = 0; idle(S, 30); say(S, 'playerup'); }
    else if (c >= 10) finish(S, false, 'ko');
    return;
  }
  o.t++; p.t++;
}
// The three stars: 1 win, 2 win without going down, 4 win inside the star time.
const stars = S => S.won ? 1 + (S.p.downs ? 0 : 2) + (S.clock <= S.f.par * 60 ? 4 : 0) : 0;
const Sim = { FIGHTERS, LEAGUES, LIMIT, start, step, stars, hitOf, tellOf, gapNow, phase };
if (typeof module !== 'undefined') module.exports = Sim; else root.Sim = Sim;
})(typeof window === 'undefined' ? globalThis : window);
