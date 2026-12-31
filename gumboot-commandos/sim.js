'use strict';
// Gumboot Commandos: the rules. Runs without a browser, 60 steps a second. Units are pixels, y points down, and x, y is the middle of a figure's feet.
const Sim = (() => {
  const LEVELS = typeof MISSIONS !== 'undefined' ? MISSIONS : require('./levels.js');
  const H = 240, BASE = 196, PIT = 9999, GRAV = .24;
  const DIFF = [{ hearts: 5, slow: 1.45, bolt: .85 }, { hearts: 3, slow: 1, bolt: 1 }, { hearts: 1, slow: .8, bolt: 1.2 }];
  const GUNS = {
    P: { name: 'Pea Popper', cd: 9, dmg: 1 }, H: { name: 'Rattler', cd: 5, dmg: 1, ammo: 150 }, S: { name: 'Blunderbuss', cd: 26, dmg: 9, ammo: 20 },
    R: { name: 'Fireworks', cd: 19, dmg: 4, ammo: 25 }, F: { name: 'Hot Sauce', cd: 11, dmg: 3, ammo: 35 },
  };
  // hp, half width, height, points
  const FOES = {
    grunt: [1, 8, 30, 100], saber: [1, 8, 30, 150], lobber: [1, 8, 30, 150], shield: [2, 9, 30, 300], rocket: [2, 8, 30, 250], roller: [2, 9, 30, 250],
    umbrella: [1, 8, 30, 200], diver: [2, 9, 26, 250], nest: [10, 16, 26, 500], copter: [13, 20, 24, 800], tank: [26, 26, 36, 1500], hut: [24, 28, 58, 1000],
  };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sign = Math.sign, TAU = Math.PI * 2;

  // ---------- building a mission ----------
  function build(mi) {
    const M = LEVELS[mi], gy = [], L = { gy, plats: [], foes: [], props: [], caps: [], tubs: [], locks: [], checks: [], deco: [], boot: null, bossX: 0 };
    let x = 0, y = BASE; const later = [];
    for (const [len, dy, text] of M.map) {
      later.push([x, y, len, text]);
      for (let i = 0; i < len; i++) gy.push(Math.round(y + dy * i / len));
      x += len; y += dy;
    }
    L.len = x;
    for (const [x0, , , text] of later) for (const [, dx, a] of text.matchAll(/pit@([\d]+):(\d+)/g)) for (let i = 0; i < +a; i++) gy[x0 + +dx + i] = PIT;
    for (const [x0, y0, , text] of later) for (const word of text.split(' ').filter(Boolean)) {
      const [name, rest] = word.split('@'); if (name === 'pit') continue;
      const cut = rest.search(/:/), opts = cut < 0 ? [] : rest.slice(cut + 1).split(':');
      for (const at of (name === 'lock' || cut < 0 ? rest.split(':')[0] : rest.slice(0, cut)).split(',')) {
        const px = x0 + +at, g = gy[px] === PIT ? y0 : gy[px];
        if (name === 'plat') { L.plats.push({ x: px, y: g - +opts[0], w: +opts[1] }); continue; }
        if (name === 'check') { L.checks.push(px); continue; }
        if (name === 'lock') { L.locks.push({ x: px, list: opts[0].split(',').flatMap(s => { const [k, n] = s.split('*'); return Array(+n || 1).fill(k); }) }); continue; }
        if (name === 'boss') { L.bossX = px; continue; }
        if (name === 'boot') { L.boot = { x: px, y: g - +(opts[0] || 0) }; continue; }
        if (name === 'tub') { L.tubs.push({ x: px, y: g, hp: 8, t: 0, face: 1 }); continue; }
        if (name === 'cap') { L.caps.push({ id: L.caps.length, x: px, y: g - +(opts[1] || 0), item: opts[0], st: 'tied', t: 0 }); continue; }
        if (name === 'crate') { L.props.push({ k: 'crate', x: px, y: g - +(opts[1] || 0), hp: 2, w: 10, h: 19, item: opts[0] }); continue; }
        if (name === 'barrel') { L.props.push({ k: 'barrel', x: px, y: g, hp: 1, w: 8, h: 21 }); continue; }
        if (name === 'wall') { L.props.push({ k: 'wall', x: px, y: g, hp: 12, w: 13, h: 22, solid: true }); continue; }
        if (FOES[name]) { L.foes.push(foe(name, px, g - (name === 'hut' ? 0 : +(opts[0] || 0)), name === 'hut' ? { left: +opts[0] } : name === 'diver' ? { home: y0 } : {})); continue; }
        L.deco.push({ k: name, x: px, y: g });
      }
    }
    return L;
  }
  function foe(k, x, y, more) { const [hp, w, h, pts] = FOES[k]; return { k, x, y, vx: 0, vy: 0, hp, max: hp, w, h, pts, face: -1, st: 'idle', t: 0, cool: 40, on: false, walk: 0, flash: 0, armour: k === 'shield' ? 9 : 0, ...more }; }

  function start(mi, o = {}) {
    const L = build(mi), from = o.from || 0, G = {
      mi, M: LEVELS[mi], L, t: 0, ev: [], seed: o.seed || 7, vw: o.vw || 426, diff: o.diff ?? 1, cam: { x: 0, y: 0, lock: null }, players: [], foes: [], shots: [], bolts: [], bombs: [], items: [], zones: [],
      props: L.props.filter(p => p.x > from - 60), caps: L.caps, tubs: L.tubs.filter(t => t.x > from - 40), boss: null, lock: null, from, freed: new Set(o.freed || []), boot: !!o.boot, lost: o.lost || 0, over: 0, won: 0, frames: o.frames || 0, tries: o.tries || 0, ghost: o.ghost,
    };
    G.foes = L.foes.filter(f => f.x > from + 60); G.locks = L.locks.filter(l => l.x > from);
    for (const c of G.caps) if (G.freed.has(c.id)) c.st = 'gone';
    (o.heroes || ['duck']).forEach((hero, i) => G.players.push(soldier(G, i, hero, (from ? from + 40 : 125) + i * 26, o.scores ? o.scores[i] : 0)));
    if (G.tries) for (const p of G.players) Object.assign(p, { gun: 'H', ammo: 200, bombs: 15 });   // back after running out of lives. The boss also keeps some of its dents (see bosses.js).
    G.cam.x = clamp(from - 40, 0, L.len); G.cam.y = camY(G, from + 40);
    return G;
  }
  const soldier = (G, i, hero, x, score) => ({ i, hero, x, y: floorAt(G, x), vx: 0, vy: 0, w: 7, h: 29, face: 1, aim: 'f', duck: false, on: true, hearts: DIFF[G.diff].hearts, lives: 3, gun: 'P', ammo: 0, bombs: 10, cd: 0, inv: 60, kick: 0, toss: 0, coyote: 0, want: 0, was: {}, dead: 0, out: false, score: score || 0, walk: 0, tub: null, ang: 0, shot: 0, safe: x, hop: 0 });
  const rnd = G => (G.seed = G.seed * 16807 % 2147483647) / 2147483647;
  const ground = (G, x) => G.L.gy[clamp(Math.round(x), 0, G.L.len - 1)];
  const floorAt = (G, x) => { for (let d = 0; d < 200; d += 4) { const a = ground(G, x - d), b = ground(G, x + d); if (a !== PIT) return a; if (b !== PIT) return b; } return BASE; };
  const camY = (G, x) => floorAt(G, x) - BASE;
  const say = (G, k, x, y, more) => G.ev.push({ k, x, y, ...more });

  // ---------- moving about ----------
  // The highest thing to stand on that the feet pass on the way from y0 to y1.
  function support(G, x, y0, y1, drop) {
    let best = PIT; const g = ground(G, x); if (g !== PIT && y1 >= g && y0 <= g + 9) best = g;
    if (!drop) for (const p of G.L.plats) if (x >= p.x - 4 && x <= p.x + p.w + 4 && y0 <= p.y + 1 && y1 >= p.y && p.y < best) best = p.y;
    for (const p of G.props) if (p.solid && Math.abs(x - p.x) < p.w + 4 && y0 <= p.y - p.h + 2 && y1 >= p.y - p.h && p.y - p.h < best) best = p.y - p.h;
    return best;
  }
  function blocked(G, x, y, w) {
    const g = ground(G, x); if (g !== PIT && g < y - 9) return true;
    for (const p of G.props) if (p.solid && Math.abs(x - p.x) < p.w + w - 2 && y > p.y - p.h + 3 && y < p.y + 12) return true;
    return false;
  }
  function move(G, b, dx, drop) {
    const key = b.k && FOES[b.k] ? 'leg' : 'on';
    if (dx) { const nx = clamp(b.x + dx, 6, G.L.len - 6); if (!blocked(G, nx, b.y, b.w) || blocked(G, b.x, b.y, b.w)) b.x = nx; else b.bump = true; }
    b.vy = Math.min(b.vy + GRAV, 6);
    const was = b[key], y0 = b.y; b.y += b.vy; b[key] = false;
    if (b.vy >= 0) {
      let s = support(G, b.x, y0, b.y, drop);
      if (s === PIT && was && !drop) { const near = support(G, b.x, y0 - 1, y0 + 7); if (near !== PIT) s = near; }   // walk down slopes without hopping
      if (s !== PIT) { b.y = s; b.vy = 0; b[key] = true; }
    }
    const g = ground(G, b.x); if (g !== PIT && b.y > g && y0 <= g + 9 && b.vy >= 0) { b.y = g; b.vy = 0; b[key] = true; }
    if (b[key]) b.air = 0;
  }
  const alive = G => G.players.filter(p => !p.out && !p.dead);
  const nearest = (G, x, y) => alive(G).reduce((a, p) => !a || Math.hypot(p.x - x, p.y - y) < Math.hypot(a.x - x, a.y - y) ? p : a, null);
  const onScreen = (G, x, m = 0) => x > G.cam.x - m && x < G.cam.x + G.vw + m;

  // ---------- the commandos ----------
  function stepPlayer(G, p, inp) {
    const was = p.was, tap = k => inp[k] && !was[k]; p.was = { ...inp };
    if (p.out) return;
    if (p.dead) {
      p.dead++; p.vy += GRAV; p.y += p.vy; p.x += p.vx;
      if (p.dead > 80) {
        if (p.lives <= 0) { p.out = true; return; }
        const x = clamp(p.safe, G.cam.x + 24, G.cam.x + G.vw - 24); Object.assign(p, { dead: 0, x, y: G.cam.y + 20, vx: 0, vy: 0, on: false, hearts: DIFF[G.diff].hearts, inv: 170, gun: 'P', ammo: 0, bombs: Math.max(p.bombs, 10), aim: 'f', duck: false });
        if (ground(G, p.x) === PIT) p.x = clamp(solidNear(G, p.x), G.cam.x + 10, G.cam.x + G.vw - 10);
        say(G, 'back', p.x, p.y);
      }
      return;
    }
    for (const k of ['cd', 'inv', 'kick', 'toss', 'want', 'coyote', 'shot', 'hop']) if (p[k] > 0) p[k]--;
    const T = p.tub, dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    if (T) { p.w = 17; p.h = 36; p.duck = false; T.t++; if (T.flash) T.flash--; } else { p.duck = !!inp.d && p.on; p.w = 7; p.h = p.duck ? 16 : 29; }
    if (T && inp.d && tap('jump')) { leave(G, p); p.vy = -4.2; p.on = false; return; }
    if (dir && !p.kick) p.face = dir;
    const top = T ? 1.9 : p.duck ? .75 : 1.8; p.vx += clamp(dir * top - p.vx, -.3, .3); if (p.duck && p.shot > 4) p.vx = 0;
    if (p.on) p.coyote = 6;
    if (tap('jump')) p.want = 7;
    let drop = false;
    if (p.want && p.duck && G.L.plats.some(q => p.y === q.y && p.x >= q.x - 4 && p.x <= q.x + q.w + 4)) { p.want = 0; p.y += 2; p.on = false; drop = true; p.coyote = 0; }
    else if (p.want && p.coyote) { p.vy = T ? -5.5 : -5.3; p.on = false; p.want = p.coyote = 0; say(G, 'jump', p.x, p.y); }
    if (!inp.jump && p.vy < -2.4 && !p.on) p.vy += .28;
    const air = !p.on, fell = p.vy; move(G, p, p.vx, drop); if (p.on && air && fell > 2) say(G, 'land', p.x, p.y);
    p.x = clamp(p.x, G.cam.x + 9, G.cam.x + G.vw - 9);
    if (p.on) { p.walk += Math.abs(p.vx); if (ground(G, p.x - 14) !== PIT && ground(G, p.x + 14) !== PIT) p.safe = p.x; }
    if (p.y > floorAt(G, p.x) + 70) {   // fell in a hole
      say(G, 'splash', p.x, floorAt(G, p.x)); const x = clamp(solidNear(G, p.safe), G.cam.x + 12, G.cam.x + G.vw - 12);
      p.x = x; p.y = ground(G, x) === PIT ? floorAt(G, x) - 60 : ground(G, x); p.vx = p.vy = 0; p.on = true; p.inv = 0; hurt(G, p); return;
    }
    // climb into an empty tub by touching it
    if (!T && !p.hop) for (const t of G.tubs) if (Math.abs(t.x - p.x) < 15 && Math.abs(t.y - p.y) < 30) { p.tub = t; G.tubs.splice(G.tubs.indexOf(t), 1); p.x = t.x; p.y = t.y; p.ang = p.face > 0 ? 0 : -Math.PI; say(G, 'board', p.x, p.y); return; }
    if (T) return drive(G, p, inp, tap, dir);
    p.aim = inp.u ? 'u' : inp.d && !p.on ? 'd' : 'f';
    if (tap('bomb') && !p.toss) {
      if (p.bombs > 0) { p.bombs--; p.toss = 16; G.bombs.push({ x: p.x + p.face * 6, y: p.y - p.h + 4, vx: p.face * (inp.u ? 1.5 : 2.3) + p.vx * .5, vy: inp.u ? -5.4 : -3.6, t: 0, p, r: 38, dmg: 12 }); say(G, 'toss', p.x, p.y); } else say(G, 'empty', p.x, p.y);
    }
    if (inp.fire && !p.cd && !p.kick) {
      const near = p.aim === 'f' && (tap('fire') || p.gun === 'P') && G.foes.find(f => f.on && f.h < 40 && f.hp > 0 && f.k !== 'umbrella' && f.k !== 'copter' && (f.x - p.x) * p.face > -8 && (f.x - p.x) * p.face < 24 + f.w && Math.abs(f.y - p.y) < 24);
      if (near && p.on) { p.kick = 18; p.cd = 18; near.armour = 0; hit(G, near, 6, p, p.face, 'kick'); say(G, 'kick', p.x + p.face * 18, p.y - 14); return; }
      shoot(G, p, tap('fire'));
    }
  }
  const solidNear = (G, x) => { for (let d = 0; d < 300; d += 2) { if (ground(G, x - d) !== PIT && ground(G, x - d - 12) !== PIT && x - d > 12) return x - d; if (ground(G, x + d) !== PIT && ground(G, x + d + 12) !== PIT) return x + d; } return x; };
  function shoot(G, p, tapped) {
    const g = GUNS[p.gun], [dx, dy] = p.aim === 'u' ? [0, -1] : p.aim === 'd' ? [0, 1] : [p.face, 0], x = p.x + (dy ? p.face * (dy < 0 ? 9 : 3) : p.face * 17), y = p.y - (dy < 0 ? 42 : dy > 0 ? 2 : p.duck ? 10 : 19);
    p.cd = p.gun === 'P' && tapped ? 5 : g.cd; p.shot = 9;
    const add = (k, sp, more) => G.shots.push({ k, x, y, vx: dx * sp, vy: dy * sp, dmg: g.dmg, life: 90, p, ...more });
    if (p.gun === 'P') add('pea', 7);
    if (p.gun === 'H') { const j = (rnd(G) - .5) * .7; add('slug', 8.5, dx ? { vy: j } : { vx: j }); }
    if (p.gun === 'R') add('rocket', 3, { life: 130 });
    if (p.gun === 'F') add('flame', 3.6, { life: 34, seen: new Set() });
    if (p.gun === 'S') {
      const seen = new Set(), box = dx ? [Math.min(x, x + dx * 84), y - 22, Math.max(x, x + dx * 84), y + 22] : [x - 22, Math.min(y, y + dy * 84), x + 22, Math.max(y, y + dy * 84)];
      strike(G, box, g.dmg, p, seen, dx, 'blast');
    }
    say(G, 'shot', x, y, { gun: p.gun, dx, dy });
    if (p.gun !== 'P' && --p.ammo <= 0) { p.gun = 'P'; say(G, 'dry', p.x, p.y - 40); }
  }
  function drive(G, p, inp, tap, dir) {
    const dy = (inp.d ? 1 : 0) - (inp.u ? 1 : 0);
    if (dir || dy) { const want = Math.atan2(dy, dir || (dy ? 0 : p.face)); let d = want - p.ang; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; p.ang += clamp(d, -.14, .14); }
    const cx = p.x + Math.cos(p.ang) * 26, cy = p.y - 30 + Math.sin(p.ang) * 24;
    if (inp.fire && !p.cd) { p.cd = 5; p.shot = 5; const a = p.ang + (rnd(G) - .5) * .06; G.shots.push({ k: 'slug', x: cx, y: cy, vx: Math.cos(a) * 8.5, vy: Math.sin(a) * 8.5, dmg: 1.4, life: 70, p }); say(G, 'shot', cx, cy, { gun: 'H', dx: Math.cos(a), dy: Math.sin(a) }); }
    if (tap('bomb') && !p.toss && p.bombs > 0) { p.bombs--; p.toss = 24; G.bombs.push({ x: p.x + p.face * 24, y: p.y - 26, vx: p.face * 4, vy: -2.2, t: 0, p, r: 48, dmg: 18, shell: true }); say(G, 'cannon', p.x + p.face * 28, p.y - 26); }
    if (p.on && Math.abs(p.vx) > .8) for (const f of G.foes) if (f.on && f.h === 30 && Math.abs(f.x - p.x) < 24 && Math.abs(f.y - p.y) < 20 && sign(f.x - p.x) === sign(p.vx)) { f.armour = 0; hit(G, f, 9, p, p.face, 'kick'); }
  }
  function leave(G, p, wreck) { const t = p.tub; p.tub = null; p.hop = 50; p.w = 7; p.h = 29; if (!wreck) { Object.assign(t, { x: p.x, y: p.y, face: p.face }); G.tubs.push(t); say(G, 'unboard', p.x, p.y); } }
  function hurt(G, p, x, by) {
    if (p.inv || p.dead || p.out || G.won || G.ghost) return false;
    if (p.tub) { const t = p.tub; t.hp--; t.flash = 10; p.inv = 34; say(G, 'clang', p.x, p.y - 20); if (t.hp <= 0) { leave(G, p, true); p.inv = 100; p.vy = -5; p.on = false; say(G, 'boom', p.x, p.y - 14, { r: 50 }); } return true; }
    p.hearts--; p.inv = 100; say(G, 'ouch', p.x, p.y - 16, { hero: p.hero, by });
    if (p.hearts <= 0) { p.lives--; G.lost++; p.dead = 1; p.vy = -4.4; p.vx = x == null ? -p.face : sign(p.x - x) * 1.2 || 1; say(G, 'fall', p.x, p.y, { hero: p.hero }); }
    return true;
  }

  // ---------- hitting things ----------
  const box = b => [b.x - b.w, b.y - b.h, b.x + b.w, b.y], meet = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const score = (G, p, n, x, y) => { if (p) p.score += n; say(G, 'pts', x, y, { n }); };
  function hit(G, f, dmg, p, dir, how) {
    if (f.hp <= 0) return; f.on = true; if (f.st === 'idle') { f.st = 'alert'; f.t = 0; }
    if (f.k === 'shield' && f.armour > 0 && f.st !== 'aim' && how !== 'boom' && dir && dir !== f.face) { f.armour -= dmg; f.flash = 4; say(G, 'ting', f.x + f.face * 10, f.y - 18); if (f.armour <= 0) say(G, 'crack', f.x + f.face * 10, f.y - 16, { what: 'shield' }); return; }
    f.hp -= dmg; f.flash = 5;
    if (f.hp > 0) { say(G, 'tick', f.x, f.y - f.h / 2); return; }
    score(G, p, how === 'kick' ? f.pts + 200 : f.pts, f.x, f.y - f.h - 4);
    const big = ['nest', 'copter', 'tank', 'hut'].includes(f.k);
    say(G, big ? 'boom' : 'ko', f.x, f.y - f.h / 2, big ? { r: f.k === 'hut' ? 60 : 44, what: f.k } : { what: f.k, dir: dir || -f.face, how });
    if (f.k === 'tank' || f.k === 'hut' || f.k === 'copter') drop(G, f.x, f.y - 20, 'HBR+S'[Math.floor(rnd(G) * 5)]);
  }
  function smash(G, o, dmg, p) {
    if (o.hp <= 0) return; o.hp -= dmg; o.flash = 4; if (o.hp > 0) return say(G, 'tick', o.x, o.y - 10);
    if (o.k === 'barrel') { say(G, 'boom', o.x, o.y - 10, { r: 44 }); G.bombs.push({ x: o.x, y: o.y - 10, now: true, r: 46, dmg: 12, p, both: true }); } else say(G, 'crack', o.x, o.y - 10, { what: o.k });
    if (o.item) drop(G, o.x, o.y - 12, o.item);
  }
  const drop = (G, x, y, k) => { if (k) G.items.push({ k, x, y, vx: 0, vy: -2.6, w: 9, h: 14, t: 0, on: false }); };
  // Everything of the enemy's inside a box takes damage. Returns whether anything was hit.
  function strike(G, b, dmg, p, seen, dir, how) {
    let any = false; const once = o => { if (seen) { if (seen.has(o)) return false; seen.add(o); } return true; };
    for (const f of G.foes) if (f.hp > 0 && f.on && f.y < 5e3 && meet(b, box(f)) && once(f)) { hit(G, f, dmg, p, dir, how); any = true; if (!seen) return true; }
    for (const o of G.props) if (o.hp > 0 && meet(b, box(o)) && once(o)) { smash(G, o, dmg, p); any = true; if (!seen) return true; }
    for (const c of G.caps) if (c.st === 'tied' && meet(b, [c.x - 7, c.y - 24, c.x + 7, c.y]) && once(c)) { free(G, c, p); any = true; if (!seen) return true; }
    for (const s of G.bolts) if (s.hp > 0 && meet(b, [s.x - s.r - 1, s.y - s.r - 1, s.x + s.r + 1, s.y + s.r + 1]) && once(s)) { s.hp -= dmg; any = true; if (s.hp <= 0) { s.dead = true; score(G, p, 50, s.x, s.y - 8); say(G, s.k === 'bubble' ? 'pop' : 'puff', s.x, s.y); if (s.k === 'barrel') G.bombs.push({ x: s.x, y: s.y, now: true, r: 36, dmg: 8, p }); } if (!seen) return true; }
    if (G.boss && G.boss.hp > 0) any = Boss.hit(G, b, dmg, p, once) || any;
    return any;
  }
  function blast(G, x, y, r, dmg, p, both) {
    say(G, 'boom', x, y, { r }); strike(G, [x - r, y - r, x + r, y + r], dmg, p, new Set(), 0, 'boom');
    if (both) for (const q of alive(G)) if (Math.hypot(q.x - x, q.y - 12 - y) < r * .7) hurt(G, q, x);
  }
  function free(G, c, p) { c.st = 'free'; c.t = 0; G.freed.add(c.id); score(G, p, 500, c.x, c.y - 30); say(G, 'thanks', c.x, c.y); drop(G, c.x, c.y - 14, c.item); }
  function take(G, p, it) {
    const k = it.k; say(G, 'got', it.x, it.y - 16, { item: k });
    if (GUNS[k]) { p.ammo = p.gun === k ? Math.min(p.ammo + GUNS[k].ammo, 999) : GUNS[k].ammo; p.gun = k; p.score += 100; }
    else if (k === 'B') p.bombs = Math.min(p.bombs + 10, 99);
    else if (k === '+') { if (p.tub) p.tub.hp = Math.min(8, p.tub.hp + 4); if (p.hearts < DIFF[G.diff].hearts) p.hearts = Math.min(DIFF[G.diff].hearts, p.hearts + 2); else p.score += 500; }
    else score(G, p, 1000, it.x, it.y - 20);
  }

  // ---------- the walrus army ----------
  const bolt = (G, k, x, y, vx, vy, more) => { const m = k === 'ball' ? DIFF[G.diff].bolt : 1; G.bolts.push({ k, x, y, vx: vx * m, vy: vy * m, r: 3, g: 0, t: 0, life: 300, ...more }); };
  function aimed(G, x, y, p, sp, flat = .3) { let a = Math.atan2(p.y - 18 - y, p.x - x); if (flat && Math.abs(Math.sin(a)) < flat) a = p.x > x ? 0 : Math.PI; return [Math.cos(a) * sp, Math.sin(a) * sp]; }
  const lob = (x, y, tx, ty, T, g) => [(tx - x) / T, (ty - y) / T - g * T / 2];
  function stepFoe(G, f) {
    const p = nearest(G, f.x, f.y), slow = DIFF[G.diff].slow; f.t++; if (f.flash) f.flash--; if (f.cool > 0) f.cool--;
    if (!p) { if (f.h === 30 && f.k !== 'umbrella') move(G, f, 0); return; }
    const dx = p.x - f.x, d = Math.abs(dx), see = onScreen(G, f.x, -4), busy = G.foes.filter(o => o.st === 'aim').length >= 3 + G.mi / 3;
    const go = (st, cool) => { f.st = st; f.t = 0; if (cool) f.cool = cool * slow; };
    const edge = v => { const nx = f.x + sign(v) * 10, g = ground(G, nx); return f.leg && !G.L.plats.some(q => q.y === f.y && nx > q.x && nx < q.x + q.w) && (g === PIT || g > f.y + 12) && !support2(G, nx, f.y) ? (g === PIT ? 2 : 1) : 0; };
    const walk = v => {
      if (f.air) { v = f.air; } else if (v) { const e = edge(v), wall = blocked(G, f.x + sign(v) * 6, f.y, f.w); if ((e || wall) && f.h === 30 && f.leg && (d > 70 || !see) && sign(v) === sign(dx)) { f.vy = -5.3; f.leg = false; f.air = v = sign(v) * 2; } else if (e) v = 0; }
      f.vx = v; if (v) { f.walk += Math.abs(v); f.face = sign(v); }
    };
    if (f.leg == null) f.leg = true;
    if (f.k === 'hut') { if (f.left > 0 && d < 250 && see && f.t > 110 * slow) { f.t = 0; f.left--; G.foes.push(foe(f.left % 2 ? 'grunt' : 'saber', f.x - 14, f.y, { on: true, st: 'alert' })); say(G, 'door', f.x, f.y); } return; }
    if (f.k === 'umbrella') {
      f.vx = Math.sin(f.t / 26) * .6 + sign(dx) * .15; f.x = clamp(f.x + f.vx, G.cam.x + 6, G.cam.x + G.vw - 6); f.y += .75; f.face = sign(dx) || 1;
      if (f.t % Math.round(120 * slow) === 60 && see && f.y > G.cam.y + 30) { const [vx, vy] = aimed(G, f.x, f.y - 16, p, 1.8, 0); bolt(G, 'ball', f.x, f.y - 16, vx, vy); say(G, 'pop1', f.x, f.y - 16); }
      const s = support(G, f.x, f.y - 2, f.y + 1); if (s !== PIT) { f.k = 'grunt'; f.y = s; go('alert'); say(G, 'land', f.x, f.y); } else if (f.y > G.cam.y + H + 30) f.hp = 0;
      return;
    }
    if (f.k === 'diver') {
      if (f.st === 'idle' || f.st === 'alert') { f.y = f.home + 60; f.on = true; if (d < 150 && f.cool <= 0) { f.vy = -5.4; go('leap', 150); f.shotAt = false; say(G, 'splash', f.x, f.home); } return; }
      f.vy += .15; f.y += f.vy; f.face = sign(dx) || 1; if (f.vy > -.3 && !f.shotAt) { f.shotAt = true; const [vx, vy] = aimed(G, f.x, f.y - 14, p, 2, .2); bolt(G, 'ball', f.x, f.y - 14, vx, vy); say(G, 'pop1', f.x, f.y - 14); }
      if (f.y > f.home + 60 && f.vy > 0) { go('alert'); say(G, 'splash', f.x, f.home); }
      if (Math.abs(f.y - p.y) < 24 && d < 13) hurt(G, p, f.x); return;
    }
    if (f.k === 'copter') {
      f.x += clamp((p.x + Math.sin(f.t / 60) * 70 - f.x) * .02, -1.3, 1.3); f.y += (G.cam.y + 62 + Math.sin(f.t / 34) * 7 - f.y) * .05; f.face = sign(dx) || 1;
      if (f.cool <= 0 && see && d < 70) { f.cool = 78 * slow; bolt(G, 'bomb', f.x, f.y, 0, 0, { g: .09, r: 5, boom: 24 }); say(G, 'drop', f.x, f.y); } return;
    }
    if (f.k === 'nest') { f.face = sign(dx) || 1; if (f.st === 'aim') { if (f.t > 38 && f.t % 9 === 0) { bolt(G, 'ball', f.x + f.face * 20, f.y - 20, f.face * 2.7, 0); say(G, 'pop1', f.x + f.face * 20, f.y - 20); } if (f.t > 72) go('alert', 105); } else if (f.cool <= 0 && see && d < 260 && !busy) { go('aim'); say(G, 'tell', f.x, f.y - 34); } return; }
    if (f.k === 'tank') {
      f.face = sign(dx) || 1; f.vx = 0;
      if (f.st === 'aim') { if (f.t === 44) { bolt(G, 'shell', f.x + f.face * 34, f.y - 27, f.face * 2.4, 0, { r: 5, boom: 26 }); say(G, 'cannon', f.x + f.face * 36, f.y - 27); } if (f.t > 66) go('alert', 95); } else {
        if (d > 170 || !see) walk(sign(dx) * .55); else if (d < 100) { const s = f.face; walk(-sign(dx) * .45); f.face = s; } if (f.cool <= 0 && see) { go('aim'); say(G, 'tell', f.x, f.y - 44); } }
      move(G, f, f.vx); if (d < 28 && Math.abs(p.y - f.y) < 34) hurt(G, p, f.x); return;
    }
    // foot soldiers
    if (f.st === 'idle') { f.vx = 0; f.face = f.t % 400 < 200 ? -1 : 1; if (d < 175 && Math.abs(p.y - f.y) < 110 && see) { go('alert'); f.cool = 26 + rnd(G) * 40; f.face = sign(dx) || 1; say(G, 'huh', f.x, f.y - 36); } move(G, f, 0); return; }
    if (f.st === 'alert' && f.t > 16) go('walk');
    if (f.st === 'walk') {
      const far = { grunt: 120, lobber: 140, shield: 30, rocket: 165, roller: 180, saber: 0 }[f.k], sp = { grunt: 1, lobber: .95, shield: .6, rocket: .8, roller: .7, saber: 1.75 }[f.k];
      if (!see) walk(sign(dx) * Math.max(sp, 1.1)); else if (d > far) walk(sign(dx) * sp); else if (d < far * .45 && f.k !== 'shield') walk(-sign(dx) * sp * .8); else { walk(0); f.face = sign(dx) || f.face; }
      if (f.k === 'saber') { if (d < 36 && Math.abs(p.y - f.y) < 40 && f.cool <= 0) go('aim'); } else if (f.cool <= 0 && see && d < 250 && (!busy || f.k === 'shield') && f.leg) { f.face = sign(dx) || 1; go('aim'); say(G, 'tell', f.x, f.y - 38); }
    } else if (f.st === 'aim') {
      f.vx *= .7; const m = f.x + f.face * 17, my = f.y - 20;
      if (f.k === 'saber') { if (f.t === 16) { f.vx = f.face * 2.6; say(G, 'slash', m, my); } if (f.t > 16 && f.t < 26) { f.vx = f.face * 1.6; for (const q of alive(G)) if (meet(box(q), [Math.min(f.x, f.x + f.face * 26), f.y - 28, Math.max(f.x, f.x + f.face * 26), f.y - 2])) hurt(G, q, f.x); } if (f.t > 52) go('walk', 40); }
      if (f.k === 'grunt' || f.k === 'shield') { if (f.t === 30) { const [vx, vy] = aimed(G, m, my, p, 2.3); if (sign(vx) === f.face || !vx) bolt(G, 'ball', m, my, vx, vy); say(G, 'pop1', m, my); } if (f.t > 48) go('walk', 90 + rnd(G) * 60); }
      if (f.k === 'lobber') { if (f.t === 28) { const [vx, vy] = lob(f.x, f.y - 28, p.x + p.vx * 14, p.y, 62, .13); bolt(G, 'bomb', f.x, f.y - 28, clamp(vx, -4, 4), vy, { g: .13, r: 4, boom: 24 }); say(G, 'toss', f.x, f.y); } if (f.t > 44) go('walk', 110 + rnd(G) * 50); }
      if (f.k === 'rocket') { if (f.t === 40) { bolt(G, 'rocket', m, f.y - 24, f.face * 1.5, 0, { r: 4, hp: 1, home: .026, life: 260, boom: 22 }); say(G, 'fizz', m, f.y - 24); } if (f.t > 62) go('walk', 140 + rnd(G) * 40); }
      if (f.k === 'roller') { if (f.t === 32) { bolt(G, 'barrel', f.x + f.face * 14, f.y - 8, f.face * 1.9, 0, { r: 8, hp: 2, g: .24, roll: true, boom: 26, life: 420 }); say(G, 'kick', m, f.y - 8); } if (f.t > 56) go('walk', 130); }
    }
    if (f.st === 'aim' && f.k !== 'saber') f.vx = 0; if (f.air) f.vx = f.air;
    move(G, f, f.vx); if (f.y > G.cam.y + H + 60) f.hp = 0;
  }
  const support2 = (G, x, y) => G.L.plats.some(q => x > q.x && x < q.x + q.w && q.y >= y - 2 && q.y < y + 40);

  // ---------- things in the air ----------
  function stepShots(G) {
    for (const s of G.shots) {
      s.life--; if (s.k === 'rocket') {   // curls towards the closest target ahead
        const sp = Math.min(6, Math.hypot(s.vx, s.vy) + .12); let a = Math.atan2(s.vy, s.vx), best = 150, to = null;
        for (const f of G.foes) if (f.on && f.hp > 0 && onScreen(G, f.x)) { const d = Math.hypot(f.x - s.x, f.y - f.h / 2 - s.y); if (d < best) { best = d; to = [f.x, f.y - f.h / 2]; } }
        if (!to && G.boss && G.boss.hp > 0) { const b = Boss.parts(G, G.boss).find(q => q.mult); if (b) to = [(b.b[0] + b.b[2]) / 2, (b.b[1] + b.b[3]) / 2]; }
        if (to) { let d = Math.atan2(to[1] - s.y, to[0] - s.x) - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; a += clamp(d, -.09, .09); } s.vx = Math.cos(a) * sp; s.vy = Math.sin(a) * sp; if (s.life % 3 === 0) say(G, 'trail', s.x, s.y);
      }
      const r = s.k === 'flame' ? 6 + (34 - s.life) * .3 : 3; if (s.k === 'flame') { s.vx *= .97; s.vy *= .97; }
      for (let i = 0; i < 2 && s.life > 0; i++) {
        s.x += s.vx / 2; s.y += s.vy / 2; const g = ground(G, s.x);
        if (strike(G, [s.x - r, s.y - r, s.x + r, s.y + r], s.dmg, s.p, s.seen, sign(s.vx), s.k)) { if (s.k === 'rocket') blast(G, s.x, s.y, 26, 3, s.p); if (s.k !== 'flame') { s.life = 0; say(G, 'spark', s.x, s.y); } }
        else if (g !== PIT && s.y > g && s.k !== 'flame') { s.life = 0; if (s.k === 'rocket') blast(G, s.x, s.y, 26, 3, s.p); else say(G, 'dust', s.x, g); }
      }
      if (!onScreen(G, s.x, 14) || s.y < G.cam.y - 30 || s.y > G.cam.y + H + 20) s.life = 0;
    }
    G.shots = G.shots.filter(s => s.life > 0);
    const now = G.bombs; G.bombs = [];
    for (const b of now) {
      if (b.now) { blast(G, b.x, b.y, b.r, b.dmg, b.p, b.both); continue; }
      b.t++; b.vy += .18; b.x += b.vx; b.y += b.vy; const g = ground(G, b.x), q = [b.x - 4, b.y - 4, b.x + 4, b.y + 4];
      const touch = G.foes.some(f => f.on && f.hp > 0 && meet(q, box(f))) || G.props.some(o => o.hp > 0 && meet(q, box(o))) || (G.boss && G.boss.hp > 0 && Boss.parts(G, G.boss).some(o => meet(q, o.b)));
      const land = b.vy > 0 && G.L.plats.some(o => b.x > o.x && b.x < o.x + o.w && b.y >= o.y && b.y - b.vy <= o.y + 1), low = g !== PIT && b.y > g - 2;
      if (touch || b.t > 90 || ((land || low) && (b.shell || b.up))) blast(G, b.x, b.y - 4, b.r, b.dmg, b.p);
      else if (b.y > G.cam.y + H + 30) continue;
      else { if (land || low) { b.up = true; b.vy = -2.2; b.vx *= .6; b.y = (low ? g : b.y - b.vy) - 3; } G.bombs.push(b); }
    }
  }
  function stepBolts(G) {
    for (const s of G.bolts) {
      s.t++; s.life--; s.vy += s.g;
      if (s.home) { const p = nearest(G, s.x, s.y); if (p) { const sp = Math.hypot(s.vx, s.vy); let a = Math.atan2(s.vy, s.vx), d = Math.atan2(p.y - 14 - s.y, p.x - s.x) - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; a += clamp(d, -s.home, s.home); s.vx = Math.cos(a) * sp; s.vy = Math.sin(a) * sp; } if (s.t % 5 === 0) say(G, 'trail', s.x, s.y); }
      s.x += s.vx; s.y += s.vy; const g = ground(G, s.x);
      if (s.k === 'wave') { if (g === PIT || blocked(G, s.x, s.y, 0)) s.dead = true; else s.y = g; }
      else if (s.roll) { if (g !== PIT && s.y > g - s.r) { s.y = g - s.r; s.vy = 0; } if (s.y > G.cam.y + H + 30) s.dead = true; }
      else if (g !== PIT && s.y > g - (s.g ? 2 : -2) && s.k !== 'bubble') { s.dead = true; if (!s.boom) say(G, 'dust', s.x, g); }
      else if (s.k !== 'rock') for (const o of G.props) if (o.solid && o.hp > 0 && meet(box(o), [s.x - 2, s.y - 2, s.x + 2, s.y + 2])) { s.dead = true; if (!s.boom) say(G, 'dust', s.x, s.y); smash(G, o, 1, null); }
      for (const p of alive(G)) { const w = s.k === 'wave' ? [s.x - 6, s.y - 13, s.x + 6, s.y] : [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]; if (!s.dead && meet(w, [p.x - p.w + 1, p.y - p.h + 2, p.x + p.w - 1, p.y - 1])) { if (hurt(G, p, s.x, s.k) || !p.inv) { if (s.k !== 'wave') s.dead = true; } } }
      if (s.dead && s.boom && !(s.hp <= 0)) { say(G, 'boom', s.x, s.y, { r: s.boom }); for (const p of alive(G)) if (Math.abs(p.x - s.x) < s.boom * .75 && Math.abs(p.y - 10 - s.y) < s.boom * .85) hurt(G, p, s.x, s.k + ' blast'); }
      if (s.life <= 0 || !onScreen(G, s.x, 60) || s.y > G.cam.y + H + 60) s.dead = true;
    }
    G.bolts = G.bolts.filter(s => !s.dead);
    // zones: an area that warns for `tell` steps, then hurts for `len`
    for (const z of G.zones) { z.t++; if (z.move) z.move(z); if (z.t === z.tell && z.go) z.go(z); if (z.t > z.tell && z.t <= z.tell + z.len) for (const p of alive(G)) if (meet(z.b, box(p))) hurt(G, p, (z.b[0] + z.b[2]) / 2); }
    G.zones = G.zones.filter(z => z.t <= z.tell + z.len + (z.stay || 0));
  }

  // ---------- one step ----------
  function step(G, inputs) {
    G.ev.length = 0; G.t++; if (!G.won) G.frames++;
    for (const p of G.players) stepPlayer(G, p, G.won ? {} : inputs[p.i] || {});
    const live = G.players.filter(p => !p.out);
    if (!live.length) { if (!G.over++) say(G, 'over', 0, 0); return G; }
    // camera
    const xs = live.map(p => p.x), mid = (Math.min(...xs) + Math.max(...xs)) / 2, ahead = live.length === 1 && !G.cam.lock ? live[0].face * 18 : 0;
    let tx = G.cam.lock != null ? G.cam.lock : mid + ahead - G.vw * .44; tx = clamp(tx, 0, Math.max(0, (G.boss || G.lock ? 1e9 : G.L.bossX + 40)));
    if (!G.lock && !G.boss) tx = Math.min(tx, G.L.len - G.vw); G.cam.x += clamp((tx - G.cam.x) * .1, -4, 4);
    const low = Math.max(...live.map(p => p.y)), ty = Math.min(camY(G, mid), low - 118 < camY(G, mid) - 0 ? low - 118 : 1e9); G.cam.y += (ty - G.cam.y) * .06;
    // fights that hold the camera
    if (!G.lock && !G.boss) { const l = G.locks[0]; if (l && live.some(p => p.x >= l.x)) { G.locks.shift(); G.lock = { list: [...l.list], t: 0, side: 1, mine: [] }; G.cam.lock = clamp(l.x - G.vw * .5, 0, G.L.len - G.vw); say(G, 'lock', 0, 0); } }
    if (G.lock) {
      const k = G.lock; k.t++; k.mine = k.mine.filter(f => f.hp > 0); if (k.list.length && k.t % 44 === 0 && k.mine.length < 3 + live.length) {
        const kind = k.list.shift(); k.side = -k.side; const high = kind === 'umbrella' || kind === 'copter'; let x = high ? G.cam.x + G.vw * (.25 + rnd(G) * .5) : k.side < 0 ? G.cam.lock + G.vw + 14 : G.cam.lock - 14;
        if (!high && ground(G, x) === PIT) x = solidNear(G, x); const f = foe(kind, x, high ? G.cam.y - 6 : floorAt(G, x), { on: true, st: high ? 'idle' : 'walk' }); G.foes.push(f); k.mine.push(f);
      }
      if (!k.list.length && !k.mine.length) { G.lock = null; G.cam.lock = null; say(G, 'go', 0, 0); }
    }
    if (!G.boss && !G.lock && live.some(p => p.x > G.L.bossX + 70)) { G.boss = Boss.make(G); G.cam.lock = G.L.bossX; G.foes = []; G.check = G.L.bossX - 30; say(G, 'boss', 0, 0); }
    for (const c of G.L.checks) if (!G.boss && live.some(p => p.x >= c) && !(G.check >= c) && c > G.from) { G.check = c; say(G, 'check', c, 0); }
    for (const f of G.foes) {
      if (!f.on) { if (f.x < G.cam.x + G.vw + (f.k === 'umbrella' ? -30 : 24) && f.x > G.cam.x - 60) { f.on = true; if (f.k === 'umbrella' || f.k === 'copter') f.y = G.cam.y - 6; } else continue; }
      if (f.x < G.cam.x - 260 || f.x > G.cam.x + G.vw + 300) continue; if (f.hp > 0) stepFoe(G, f);
    }
    if (G.boss) { Boss.step(G, G.boss); }
    stepShots(G); stepBolts(G);
    G.foes = G.foes.filter(f => f.hp > 0); G.props = G.props.filter(o => o.hp > 0); for (const o of G.props) { if (o.flash) o.flash--; if (o.fall) { o.y += .9; const s = support(G, o.x, o.y - 2, o.y); if (s !== PIT) { o.y = s; o.fall = false; } } }
    for (const it of G.items) { it.t++; move(G, it, 0); if (it.y > G.cam.y + H + 40) { const x = solidNear(G, it.x); it.x = x; it.y = ground(G, x) - 40; it.vy = 0; } for (const p of alive(G)) if (it.t > 18 && !it.gone && meet([it.x - 9, it.y - 16, it.x + 9, it.y], [p.x - p.w - 2, p.y - p.h, p.x + p.w + 2, p.y])) { it.gone = true; take(G, p, it); } } G.items = G.items.filter(i => !i.gone);
    for (const c of G.caps) { if (c.st === 'tied') { for (const p of alive(G)) if (c.st === 'tied' && Math.abs(p.x - c.x) < 14 + p.w && Math.abs(p.y - c.y) < 26) free(G, c, p); } else if (c.st === 'free') { c.t++; if (c.t > 60) c.x -= 2.2; if (c.t > 200) c.st = 'gone'; } }
    if (G.L.boot && !G.boot) for (const p of alive(G)) if (Math.abs(p.x - G.L.boot.x) < 12 + p.w && Math.abs(p.y - 8 - G.L.boot.y) < 28) { G.boot = true; score(G, p, 5000, G.L.boot.x, G.L.boot.y - 26); say(G, 'boot', G.L.boot.x, G.L.boot.y - 10); }
    if (G.boss && G.boss.hp <= 0) { G.won++; if (G.won === 1) { G.bolts = []; G.zones = []; G.foes.forEach(f => { f.hp = 0; say(G, 'ko', f.x, f.y - 14, { what: f.k, dir: 1 }); }); } }
    return G;
  }
  // The five stars of a mission, as bits: finished, three captives, all captives, golden gumboot, no life lost.
  const stars = G => 1 | (G.freed.size >= 3 ? 2 : 0) | (G.freed.size >= G.caps.length ? 4 : 0) | (G.boot ? 8 : 0) | (G.lost ? 0 : 16);

  const api = { LEVELS, H, PIT, GUNS, FOES, DIFF, build, start, step, stars, ground, floorAt, solidNear, onScreen, nearest, alive, hurt, bolt, say, lob, aimed, foe, rnd, box, meet, clamp, sign, score, drop };
  return api;
})();
if (typeof module !== 'undefined') { module.exports = Sim; globalThis.Sim = Sim; globalThis.Boss = require('./bosses.js'); }
