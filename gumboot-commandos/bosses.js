'use strict';
// Gumboot Commandos: the six bosses. Every attack warns first: `st` is what it is doing and `t` counts the steps since it began.
// parts() gives the boxes that shots can hit (mult 0 is armour) and which of them hurt to touch.
const Boss = (() => {
  const { clamp, sign, PIT, bolt, say, lob, aimed, nearest, alive, hurt, meet, box, rnd, ground } = Sim;
  const HP = { crab: 170, frog: 180, whirly: 180, drill: 230, ship: 200, bristle: 360 };
  const BY = G => ground(G, G.L.bossX + 100);
  const L = G => G.L.bossX, E = G => G.L.bossX + G.vw;   // the arena's edges

  function make(G) {
    const k = G.M.boss, hp = HP[k] * (G.players.length > 1 ? 1.5 : 1) * [.8, 1, 1.1][G.diff], b = { k, hp: hp * Math.max(.45, 1 - .11 * G.tries), max: hp, x: E(G) + 90, y: BY(G), vx: 0, vy: 0, face: -1, st: 'enter', t: 0, n: 0, flash: 0, walk: 0, mouth: 0 };
    if (k === 'whirly') { b.y = G.cam.y + 60; b.x = E(G) + 100; }
    if (k === 'ship') b.guns = [0, 1, 2].map(i => ({ i, hp: hp * .2 * Math.max(.45, 1 - .11 * G.tries), flash: 0, a: Math.PI }));
    return b;
  }
  const spot = (G, b, dx, dy, w, h, mult = 1, touch = true) => ({ b: [b.x + dx * -b.face - w, b.y - dy - h, b.x + dx * -b.face + w, b.y - dy + h], mult, touch });
  function parts(G, b) {
    if (b.k === 'crab') return [spot(G, b, 0, 44, 42, 26), spot(G, b, 0, 12, 34, 12, 1)];
    if (b.k === 'frog') return [spot(G, b, 0, 34, 36, 32)];
    if (b.k === 'whirly') return [spot(G, b, 0, 0, 46, 20), spot(G, b, 60, 4, 20, 7, 1, false)];
    if (b.k === 'drill') return [spot(G, b, 22, 34, 30, 32), spot(G, b, -30, 26, 24, 20, .35)];
    if (b.k === 'ship') { const g = b.guns.filter(q => q.hp > 0).map(q => { const [x, y] = gunAt(b, q.i); return { b: [x - 15, y - 13, x + 15, y + 13], mult: 1, gun: q, touch: true }; }); return g.length ? g : [{ b: [b.x - 30, b.y - 96, b.x + 26, b.y - 52], mult: 1, touch: true }]; }
    return [spot(G, b, 0, 100, 34, 30), spot(G, b, 0, 44, 40, 36, .6)];
  }
  const gunAt = (b, i) => [[b.x - 52, b.y - 20], [b.x - 30, b.y - 52], [b.x - 2, b.y - 84]][i];
  function hit(G, area, dmg, p, once) {
    const b = G.boss; if (b.st === 'enter') return false; let any = false;
    for (const q of parts(G, b)) if (meet(area, q.b)) {
      if (!once(q.gun || b)) { any = true; continue; } any = true; const d = dmg * q.mult; b.flash = 4; b.hp = Math.max(q.gun ? 1 : 0, b.hp - d);
      if (q.gun) { q.gun.hp -= d; q.gun.flash = 4; if (q.gun.hp <= 0) { const [x, y] = gunAt(b, q.gun.i); say(G, 'boom', x, y, { r: 40 }); Sim.score(G, p, 2000, x, y - 14); Sim.drop(G, x - 40, y, 'HBR'[q.gun.i]); } }
      say(G, 'tick', (area[0] + area[2]) / 2, (area[1] + area[3]) / 2); if (b.hp <= 0) { Sim.score(G, p, 10000, b.x, b.y - 80); say(G, 'bossdown', b.x, b.y - 40); } break;
    }
    return any;
  }

  const turn = (b, st) => { b.st = st; b.t = 0; };
  const wave = (G, x, dir, sp = 2.1) => bolt(G, 'wave', x, BY(G), dir * sp, 0, { r: 6, life: 260 });
  function step(G, b) {
    b.t++; if (b.flash) b.flash--; if (b.hp <= 0) { if (b.t % 9 === 0 && G.won < 100) say(G, 'boom', b.x + (rnd(G) - .5) * 90, b.y - rnd(G) * 80, { r: 30 }); return; }
    const p = nearest(G, b.x, b.y); if (!p) return; const hot = b.hp < b.max * .45 ? 1 : 0, pace = [1.3, 1, .85][G.diff] * (hot ? .8 : 1);
    // a crate now and then, so nobody is stuck with the pea popper
    G.gift = (G.gift || 0) + 1; if (G.gift % 780 === 300) { const x = L(G) + 50 + rnd(G) * (G.vw * .45); G.props.push({ k: 'crate', x, y: G.cam.y - 4, hp: 1, w: 10, h: 19, fall: true, item: ['H', 'R', '+', 'S', 'F', 'B'][Math.floor(G.gift / 780) % 6] }); }
    KIND[b.k](G, b, p, hot, pace); if (b.k === 'ship') for (const s of alive(G)) s.x = Math.min(s.x, E(G) - 116);
    if (b.st !== 'enter') for (const q of parts(G, b)) if (q.touch) for (const s of alive(G)) if (meet([q.b[0] + 5, q.b[1] + 6, q.b[2] - 5, q.b[3]], box(s))) { hurt(G, s, b.x); if (b.k !== 'drill') s.x = clamp(s.x + sign(s.x - b.x) * 2, L(G) + 9, E(G) - 9); }
  }
  const KIND = {
    crab(G, b, p, hot, pace) {
      const home = E(G) - 62;
      if (b.st === 'enter') { b.x -= 1.5; b.walk += 1.5; if (b.x <= home) turn(b, 'rest'); return; }
      if (b.st === 'rest') { b.walk += .3; if (b.t > 44 * pace) turn(b, ['shells', 'slam', 'bubbles'][b.n++ % 3]); return; }
      if (b.st === 'shells') { if (b.t >= 34 && (b.t - 34) % 16 === 0 && b.t < 34 + 16 * (3 + hot)) { const x = b.x - 20, y = b.y - 78, i = (b.t - 34) / 16, [vx, vy] = lob(x, y, p.x + (i - 1) * 34, b.y, 84, .11); bolt(G, 'shell', x, y, vx, vy, { g: .11, r: 5, boom: 26 }); say(G, 'cannon', x, y); } if (b.t > 120) turn(b, 'rest'); }
      if (b.st === 'slam') { const to = Math.max(L(G) + 120, home - 80); if (b.t < 60) { if (b.x > to) { b.x -= 1.8; b.walk += 1.8; } } if (b.t === 104) { say(G, 'thud', b.x - 60, b.y); wave(G, b.x - 60, -1); if (hot) wave(G, b.x - 40, -1, 1.5); for (const q of alive(G)) if (Math.abs(q.x - (b.x - 58)) < 24 && q.y > b.y - 40) hurt(G, q, b.x); } if (b.t > 130) { b.x += 1.6; b.walk -= 1.6; if (b.x >= home) { b.x = home; turn(b, 'rest'); } } }
      if (b.st === 'bubbles') { b.mouth = 1; if (b.t >= 30 && b.t % 14 === 0 && b.t < 100) { const a = Math.PI + (rnd(G) - .35) * .8; bolt(G, 'bubble', b.x - 44, b.y - 34, Math.cos(a) * 1.25, Math.sin(a) * 1.1, { r: 7, hp: 1, life: 330, home: .006 }); say(G, 'blub', b.x - 44, b.y - 34); } if (b.t > 130) { b.mouth = 0; turn(b, 'rest'); } }
    },
    frog(G, b, p, hot, pace) {
      if (b.st === 'enter') { b.x -= 2; b.y = BY(G) - Math.abs(Math.sin(b.t / 14)) * 34; if (b.x <= E(G) - 60 && b.y > BY(G) - 4) { b.y = BY(G); turn(b, 'rest'); } return; }
      if (b.st === 'rest') { b.face = sign(p.x - b.x) || 1; if (b.t > 40 * pace) turn(b, ['hop', 'spit', 'hop', 'tongue'][b.n++ % 4]); }
      if (b.st === 'hop') { if (b.t === 34) { const x = clamp(p.x, L(G) + 46, E(G) - 46), T = 58; b.vx = clamp((x - b.x) / T, -3.6, 3.6); b.vy = -T * .19 / 2; say(G, 'boing', b.x, b.y); } if (b.t > 34) { b.vy += .19; b.x += b.vx; b.y += b.vy; if (b.y >= BY(G)) { b.y = BY(G); say(G, 'thud', b.x, b.y); wave(G, b.x - 38, -1); wave(G, b.x + 38, 1); b.again = hot && !b.again; turn(b, b.again ? 'hop' : 'rest'); } } }
      if (b.st === 'spit') { b.mouth = 1; if (b.t >= 34 && b.t % 12 === 0 && b.t < 96) { const [vx, vy] = lob(b.x, b.y - 50, p.x + (rnd(G) - .5) * 110, b.y, 70, .13); bolt(G, 'mud', b.x + b.face * 26, b.y - 50, vx, vy, { g: .13, r: 5 }); say(G, 'blub', b.x, b.y - 50); } if (b.t > 114) { b.mouth = 0; turn(b, 'rest'); } }
      if (b.st === 'tongue') { b.mouth = 1; if (b.t === 1) { const f = b.face, x = b.x + f * 34, y = b.y - 20; G.zones.push({ k: 'tongue', face: f, b: f < 0 ? [x - 190, y - 6, x, y + 6] : [x, y - 6, x + 190, y + 6], t: 0, tell: 46, len: 26, go: () => say(G, 'lash', x, y) }); } if (b.t > 90) { b.mouth = 0; turn(b, 'rest'); } }
    },
    whirly(G, b, p, hot, pace) {
      const y = G.cam.y + 70; b.walk++;
      if (b.st === 'enter') { b.x -= 1.8; if (b.x < E(G) - 80) turn(b, 'rest'); return; }
      if (b.st === 'rest') { b.face = sign(p.x - b.x) || 1; b.x += clamp((p.x - b.face * 120 - b.x) * .02, -1.2, 1.2); b.y += (y + Math.sin(b.walk / 22) * 6 - b.y) * .08; if (b.t > 60 * pace) turn(b, ['guns', 'run', 'troops', 'guns', 'run', 'rockets'][b.n++ % 6]); }
      if (b.st === 'guns') { if (b.t === 1) say(G, 'tell', b.x, b.y - 30); if (b.t > 36 && b.t % 13 === 0 && b.t < 100) { const x = b.x + b.face * 44, v = aimed(G, x, b.y + 12, p, 2.4, 0); bolt(G, 'ball', x, b.y + 12, ...v); say(G, 'pop1', x, b.y + 12); } if (b.t > 114) turn(b, 'rest'); }
      if (b.st === 'run' && b.t) {   // out one side, then back over the top dropping bombs with a gap to stand in
        if (b.t === 1) { b.dir = b.x > (L(G) + E(G)) / 2 ? -1 : 1; b.gap = 1 + Math.floor(rnd(G) * 4); b.laid = 0; b.face = b.dir; }
        if (b.t < 40) { b.x -= b.dir * 3; b.x = clamp(b.x, L(G) - 40, E(G) + 40); } else { b.x += b.dir * 3; const w = G.vw / 7, k = Math.floor(b.dir > 0 ? (b.x - L(G)) / w : (E(G) - b.x) / w); if (k > b.laid && k < 7) { b.laid = k; if (k !== b.gap && k !== b.gap + 1) { bolt(G, 'bomb', b.x, b.y + 16, 0, .4, { g: .08, r: 5, boom: 26 }); say(G, 'drop', b.x, b.y); } } if (b.dir > 0 ? b.x > E(G) - 60 : b.x < L(G) + 60) turn(b, 'rest'); }
      }
      if (b.st === 'troops') { if (b.t === 30 || (hot && b.t === 50)) G.foes.push(Sim.foe('umbrella', clamp(b.x, L(G) + 30, E(G) - 30), b.y + 20, { on: true })); if (b.t > 70) turn(b, 'rest'); }
      if (b.st === 'rockets') { if (b.t === 30 || b.t === 48 || b.t === 66) { bolt(G, 'rocket', b.x - b.face * 10, b.y + 14, b.face * 1.5, .6, { r: 4, hp: 1, home: .03, life: 300, boom: 22 }); say(G, 'fizz', b.x, b.y); } if (b.t > 100) turn(b, 'rest'); }
    },
    drill(G, b, p, hot, pace) {
      if (b.st === 'enter') { b.x -= 1.6; b.walk += 1.6; if (b.x <= E(G) - 66) turn(b, 'rest'); return; }
      if (b.st === 'rest') { if (b.t > 50 * pace) turn(b, ['charge', 'rocks', 'kegs'][b.n++ % 3]); }
      if (b.st === 'charge') { if (b.t === 1) say(G, 'rev', b.x, b.y); const go = hot ? 70 : 84; if (b.t < go) b.x += Math.sin(b.t * 1.3) * .8; else { b.vx = Math.min(3.8, (b.vx || 0) + .12); b.x += b.face * b.vx; b.walk += b.vx; const end = b.face < 0 ? L(G) + 60 : E(G) - 60; if ((b.x - end) * b.face >= 0) { b.x = end; b.vx = 0; b.face = -b.face; say(G, 'thud', b.x, b.y); turn(b, 'rest'); } } }
      if (b.st === 'rocks') { if (b.t === 1) say(G, 'rev', b.x, b.y); if (b.t > 30 && b.t % (hot ? 14 : 18) === 0 && b.t < 130) { const x = b.t % 36 < 18 ? p.x : L(G) + 20 + rnd(G) * (G.vw - 40); G.zones.push({ k: 'mark', b: [x - 9, b.y - 3, x + 9, b.y], t: 0, tell: 34, len: 0, go: () => bolt(G, 'rock', x, G.cam.y - 10, 0, 2, { g: .1, r: 8 }) }); } if (b.t > 170) turn(b, 'rest'); }
      if (b.st === 'kegs') { if (b.t === 34 || b.t === 74 || (hot && b.t === 114)) { bolt(G, 'barrel', b.x + b.face * 50, b.y - 30, b.face * 2, -2, { r: 8, hp: 2, g: .24, roll: true, boom: 26, life: 420 }); say(G, 'kick', b.x, b.y - 30); } if (b.t > 140) turn(b, 'rest'); }
    },
    ship(G, b, p, hot, pace) {
      const home = E(G) - 34, up = b.guns.filter(g => g.hp > 0);
      if (b.st === 'enter') { b.x -= 1.2; if (b.x <= home) { b.x = home; turn(b, 'rest'); } return; }
      b.x = home; for (const g of b.guns) { if (g.flash) g.flash--; const [x, y] = gunAt(b, g.i); g.a = g.i === 1 ? Math.atan2(p.y - 16 - y, p.x - x) : g.i === 2 ? Math.PI * 1.25 : Math.PI; }
      if (b.st === 'rest') { if (b.t > 46 * pace) { if (up.length) { b.gun = up[b.n++ % up.length].i; turn(b, 'fire'); say(G, 'tell', ...gunAt(b, b.gun)); } else turn(b, ['rain', 'copter', 'rain', 'spread'][b.n++ % 4]); } }
      if (b.st === 'fire') {
        const g = b.guns[b.gun], [x, y] = gunAt(b, b.gun); if (g.hp <= 0) return turn(b, 'rest');
        if (g.i === 0 && b.t > 34 && b.t % 30 === 5 && b.t < 110) { bolt(G, 'shell', x - 24, b.y - 8, -2.3, 0, { r: 5, boom: 20 }); say(G, 'cannon', x - 24, y); }
        if (g.i === 1 && b.t > 34 && b.t % 17 === 0 && b.t < 90) { bolt(G, 'ball', x + Math.cos(g.a) * 24, y + Math.sin(g.a) * 24, Math.cos(g.a) * 2.4, Math.sin(g.a) * 2.4); say(G, 'pop1', x, y); }
        if (g.i === 2 && b.t > 30 && b.t % 18 === 0 && b.t < 100) { const [vx, vy] = lob(x - 18, y - 18, p.x + (rnd(G) - .5) * 70, b.y, 88, .11); bolt(G, 'shell', x - 18, y - 18, vx, vy, { g: .11, r: 5, boom: 26 }); say(G, 'cannon', x, y); }
        if (b.t > 122) turn(b, 'rest');
      }
      if (b.st === 'rain') { if (b.t > 24 && b.t % 15 === 0 && b.t < 125) { const x = L(G) + 20 + rnd(G) * (G.vw - 130); G.zones.push({ k: 'mark', b: [x - 9, b.y - 3, x + 9, b.y], t: 0, tell: 40, len: 0, go: () => bolt(G, 'shell', x, G.cam.y - 10, 0, 2.4, { g: .07, r: 5, boom: 24 }) }); } if (b.t > 160) turn(b, 'rest'); }
      if (b.st === 'copter') { if (b.t === 20 && G.foes.length < 2) G.foes.push(Sim.foe('umbrella', L(G) + G.vw * .4, G.cam.y - 6, { on: true })); if (b.t > 60) turn(b, 'rest'); }
      if (b.st === 'spread') { if (b.t === 1) say(G, 'tell', b.x, b.y - 100); if (b.t === 40 || b.t === 80) { for (let i = -2; i <= 2; i++) { const a = Math.atan2(p.y - 16 - (b.y - 74), p.x - b.x + 34) + i * .2; bolt(G, 'ball', b.x - 34, b.y - 74, Math.cos(a) * 2.1, Math.sin(a) * 2.1); } say(G, 'cannon', b.x - 34, b.y - 74); } if (b.t > 110) turn(b, 'rest'); }
    },
    bristle(G, b, p, hot, pace) {
      const home = E(G) - 56; b.mouth = 0;
      if (b.st === 'enter') { b.x -= 1; b.walk += 1; if (b.walk % 40 === 0) say(G, 'thud', b.x, b.y); if (b.x <= home) turn(b, 'rest'); return; }
      if (hot && !b.angry) { b.angry = 1; turn(b, 'rage'); say(G, 'rage', b.x, b.y - 90); return; }
      if (b.st === 'rage') { b.mouth = 1; if (b.t > 90) turn(b, 'rest'); }
      if (b.st === 'rest') { if (b.t > 48 * pace) turn(b, (hot ? ['fist', 'laser', 'tusks', 'fist', 'troops', 'storm'] : ['fist', 'tusks', 'laser', 'troops'])[b.n++ % (hot ? 6 : 4)]); }
      if (b.st === 'fist') {   // the fist hangs over you, then drops. Twice when angry.
        if (b.t === 1 || (hot && b.t === 84)) { const x = clamp(p.x, L(G) + 22, home - 40), y = b.y; G.zones.push({ k: 'fist', b: [x - 20, y - 34, x + 20, y], t: 0, tell: 54, len: 8, stay: 30, move: z => { if (z.t < 34) { const q = nearest(G, x, y); if (q) { const d = clamp(clamp(q.x, L(G) + 22, home - 40) - (z.b[0] + 20), -2, 2); z.b[0] += d; z.b[2] += d; } } }, go: z => { const m = z.b[0] + 20; say(G, 'thud', m, y); wave(G, m - 22, -1, 1.8); wave(G, m + 22, 1, 1.8); } }); }
        if (b.t > (hot ? 180 : 110)) turn(b, 'rest');
      }
      if (b.st === 'tusks') { if (b.t === 1) say(G, 'tell', b.x, b.y - 130); if (b.t >= 36 && b.t % 18 === 0 && b.t < 36 + 18 * (3 + hot)) { bolt(G, 'rocket', b.x - 34, b.y - 84, -1.3, -.9, { r: 5, hp: 1, home: .028, life: 320, boom: 22 }); say(G, 'fizz', b.x - 34, b.y - 84); } if (b.t > 130) turn(b, 'rest'); }
      if (b.st === 'laser') {   // sweeps the floor from the far side towards the machine: jump it
        if (b.t === 1) { const y = b.y; G.zones.push({ k: 'laser', b: [L(G) - 30, y - 12, L(G) - 6, y], t: 0, tell: 50, len: Math.ceil((G.vw - 70) / 3), move: z => { if (z.t > 50) { z.b[0] += 3; z.b[2] += 3; } }, go: () => say(G, 'zap', b.x, b.y - 100) }); } if (b.t > 70 + (G.vw - 70) / 3) turn(b, 'rest'); }
      if (b.st === 'troops') { if ((b.t === 24 || b.t === 60) && G.foes.length < 3) G.foes.push(Sim.foe(b.t === 24 ? 'umbrella' : 'saber', b.t === 24 ? L(G) + 100 : home - 44, b.t === 24 ? G.cam.y - 6 : b.y, { on: true, st: b.t === 24 ? 'idle' : 'walk' })); if (b.t > 90) turn(b, 'rest'); }
      if (b.st === 'storm') { b.mouth = 1; if (b.t > 40 && b.t % 9 === 0 && b.t < 130) { const a = Math.PI + Math.sin(b.t / 16) * .55 - .25; bolt(G, 'ball', b.x - 36, b.y - 76, Math.cos(a) * 2, Math.sin(a) * 2 + .5); say(G, 'pop1', b.x - 36, b.y - 76); } if (b.t > 150) turn(b, 'rest'); }
    },
  };
  return { make, parts, hit, step, gunAt, HP };
})();
if (typeof module !== 'undefined') module.exports = Boss;
