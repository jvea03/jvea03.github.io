// Capes of Comet Bay: the city, the heroes, the trouble and every rule. No drawing here, so tools/check.js can play it.
const Sim = (() => {
  const { sin, cos, abs, min, max, hypot, floor, PI, atan2 } = Math;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const turn = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };

  // ---- The city: 7 by 7 blocks. Everything solid is a column from the street up to a height, which keeps climbing simple.
  const N = 7, PITCH = 64, HALF = N * PITCH / 2, SHORE = HALF + 12, EDGE = 310, LOT = 24;
  const road = i => -HALF + i * PITCH, mid = i => -HALF + (i + .5) * PITCH;
  const OPEN = { '3,3': 'plaza', '1,1': 'park', '5,4': 'park', '1,5': 'park' };
  const blocks = [], buildings = [];
  {
    const r = seeded(77);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const b = { i, j, x: mid(i), z: mid(j), kind: OPEN[i + ',' + j] || 'built', cols: [] }; blocks.push(b);
      if (b.kind !== 'built') continue;
      const far = max(abs(i - 3), abs(j - 3)), top = [0, 62, 40, 24][far];
      const lots = r() < .3 && far < 3 ? [[0, 0, 21, 21]] : r() < .35 ? [[-11.5, 0, 9.5, 21], [11.5, 0, 9.5, 21]] : [[-11.5, -11.5, 9.5, 9.5], [11.5, -11.5, 9.5, 9.5], [-11.5, 11.5, 9.5, 9.5], [11.5, 11.5, 9.5, 9.5]];
      for (const [ox, oz, w, d] of lots) {
        const h = Math.round((top * (.5 + r() * .65) * (w > 15 && d > 15 ? 1.2 : 1)) / 3.6) * 3.6 + 1.2, tiers = [], n = h > 44 ? 3 : h > 24 ? 2 : 1;
        for (let k = 0; k < n; k++) { const s = 1 - k * .24; tiers.push({ x: b.x + ox, z: b.z + oz, w: w * s, d: d * s, h: n === 1 ? h : Math.round(h * [n === 2 ? .68 : .5, n === 2 ? 1 : .8, 1][k] / 3.6) * 3.6 + 1.2, y: k ? tiers[k - 1].h : 0 }); }
        b.cols.push(...tiers); buildings.push({ x: b.x + ox, z: b.z + oz, w, d, h: tiers[n - 1].h, tiers, seed: r(), hue: floor(r() * 7) });
      }
    }
    blocks[3 * N + 3].cols.push({ x: 0, z: 0, w: 5, d: 5, h: 1.2, y: 0 }, { x: 0, z: 0, w: 1.6, d: 1.6, h: 9, y: 0 });
  }
  const floorAt = (x, z, r = .6) => {
    if (abs(x) > SHORE || abs(z) > SHORE) return -1.4;
    const i = floor((x + HALF) / PITCH), j = floor((z + HALF) / PITCH); if (i < 0 || j < 0 || i >= N || j >= N) return 0;
    let h = 0; for (const c of blocks[i * N + j].cols) if (c.h > h && abs(x - c.x) < c.w + r && abs(z - c.z) < c.d + r) h = c.h; return h;
  };

  // ---- The five heroes. Each has five forms; `k` in the code below is the form, 0 to 4.
  const COST = [0, 120, 300, 600, 1100], POW = [1, 1.5, 2.1, 2.9, 4];
  const HEROES = [
    { id: 'rivet', name: 'Rivet', type: 'Machine', move: 'fly', spd: 15, boost: 38, climb: 17, hp: 110, does: 'Flies on turbines and fires homing bolts.', special: 'Rocket Swarm', forms: ['Garage Rig', 'Harbour Rig', 'Gale Rig', 'Lighthouse Rig', 'Comet Rig'] },
    { id: 'quick', name: 'Quickstep', type: 'Speed', move: 'run', spd: 23, boost: 44, climb: 26, jump: 19, grav: 44, hp: 95, does: 'Runs up walls and dashes from foe to foe.', special: 'Cyclone', forms: ['Paper Route', 'Fast Lane', 'Slipstream', 'Overdrive', 'Comet Tail'] },
    { id: 'nana', name: 'Nana Boulder', type: 'Strength', move: 'leap', spd: 14, boost: 23, climb: 17, jump: 31, grav: 40, hp: 160, does: 'Leaps over buildings, punches hard and throws rocks.', special: 'Quake', forms: ['Pebble', 'Cobble', 'Granite', 'Geode', 'Meteorite'] },
    { id: 'moth', name: 'Mothwick', type: 'Magic', move: 'fly', spd: 14, boost: 34, climb: 16, hp: 100, does: 'Flutters on moth wings. Glowing moths hunt and heal.', special: 'Eclipse', forms: ['Candle', 'Lantern', 'Moonlit', 'Midnight', 'Comet Moth'] },
    { id: 'mae', name: 'Monsoon Mae', type: 'Weather', move: 'fly', spd: 15, boost: 36, climb: 18, hp: 105, does: 'Rides a storm cloud. Her lightning jumps between foes.', special: 'Thunderhead', forms: ['Drizzle', 'Downpour', 'Squall', 'Tempest', 'Comet Storm'] },
  ];

  // ---- Trouble
  const FOES = {
    crab: { hp: 52, r: 1.5, spd: 7.5, dmg: 9, pay: 6 }, gull: { hp: 38, r: 1.4, spd: 11, dmg: 7, pay: 6, fly: true },
    urchin: { hp: 70, r: 1.6, spd: 0, dmg: 13, pay: 8 }, brute: { hp: 260, r: 2.6, spd: 6, dmg: 20, pay: 22 }, flame: { hp: 44, r: 1.8, spd: 0, dmg: 5, pay: 4 },
  };
  const BOSSES = [
    { id: 'toll', name: 'The Toll Crab', need: 4, x: 0, z: 0, hp: 4200, r: 6, h: 7, spd: 6, dmg: 15, pay: 300, par: 75, moves: ['slam', 'fan', 'slam', 'ring', 'call'], call: 'crab', line: 'It parked itself in the plaza and wants a toll from everyone.' },
    { id: 'siphon', name: 'Old Siphon', need: 10, x: 0, z: 272, hp: 7600, r: 6.5, h: 9, spd: 7, dmg: 18, pay: 500, par: 90, moves: ['rain', 'fan', 'ring', 'rain', 'call'], call: 'gull', line: 'A clockwork octopus is drinking the bay off the south beach.' },
    { id: 'baron', name: 'Baron Barnacle', need: 18, x: 272, z: 0, hp: 13000, r: 6, h: 15, spd: 8, dmg: 22, pay: 800, par: 105, moves: ['slam', 'harpoon', 'fan', 'rain', 'harpoon', 'ring', 'call'], call: 'brute', line: 'The one behind it all is wading ashore on the east side.' },
  ];
  // Races: rings along the streets [road, road, height], or on a rooftop [building number, 'roof'].
  const RACES = [
    { name: 'Plaza Loop', path: [[3, 2, 5], [4, 2, 7], [5, 2, 10], [5, 3, 7], [5, 4, 5], [5, 5, 8], [4, 5, 10], [3, 5, 7], [2, 5, 5], [2, 4, 8], [2, 3, 10], [2, 2, 6]] },
    { name: 'Seafront Sprint', path: [[0, 7, 5], [1, 7, 8], [2, 7, 5], [3, 7, 9], [4, 7, 5], [5, 7, 8], [6, 7, 5], [7, 7, 9], [7, 6, 6], [7, 5, 9], [7, 4, 5], [7, 3, 8]] },
    { name: 'Rooftop Run', path: [[1, 0, 5], [1, 1, 10], [2, 1, 'r'], [2, 2, 9], [3, 2, 'r'], [4, 2, 12], [4, 1, 'r'], [5, 1, 10], [5, 0, 'r'], [6, 0, 6]] },
    { name: 'Zigzag Avenue', path: [[0, 0, 5], [1, 0, 8], [1, 1, 5], [2, 1, 10], [2, 2, 6], [3, 2, 10], [3, 3, 6], [4, 3, 9], [4, 4, 5], [5, 4, 10], [5, 5, 6], [6, 5, 10], [6, 6, 5], [7, 6, 8]] },
    { name: 'High Tide', path: [[7, 1, 6], [6, 1, 'r'], [6, 2, 10], [5, 2, 'r'], [5, 3, 10], [4, 4, 'r'], [3, 4, 9], [2, 4, 'r'], [2, 5, 10], [1, 5, 6], [0, 6, 9]] },
  ];
  for (const q of RACES) {
    q.rings = q.path.map(([i, j, y]) => {
      if (y !== 'r') return { x: road(i), z: road(j), y };
      let best = null, bd = 1e9; for (const b of buildings) { const d = hypot(b.x - road(i), b.z - road(j)); if (b.h < 50 && d < bd) { bd = d; best = b; } } return { x: best.x, z: best.z, y: best.h + 3 };
    });
    let len = 0; q.rings.forEach((g, n) => { if (n) { const p = q.rings[n - 1]; len += hypot(g.x - p.x, g.y - p.y, g.z - p.z); } }); q.len = len; q.gold = Math.round(len / 29 + 4);
  }
  const SHARDS = (() => { const r = seeded(5), pool = buildings.slice(), out = []; while (out.length < 30) { const b = pool.splice(floor(r() * pool.length), 1)[0], t = b.tiers[b.tiers.length - 1]; out.push({ x: t.x + (r() - .5) * t.w, z: t.z + (r() - .5) * t.d, y: b.h + 1.6 }); } return out; })();

  // ---- The save and its 30 stars
  const fresh = () => ({ hero: 0, met: false, forms: [0, 0, 0, 0, 0], sparks: 0, jobs: 0, shards: [], race: [], boss: [], baron: [] });
  const GOALS = [
    ['Reach form 3 with each hero', 5, s => s.forms.filter(f => f >= 2).length], ['Reach form 5 with each hero', 5, s => s.forms.filter(f => f >= 4).length],
    ['Beat each of the 3 bosses', 3, s => [0, 1, 2].filter(i => s.boss[i]).length], ['Beat each boss against the clock', 3, s => [0, 1, 2].filter(i => s.boss[i] && s.boss[i] <= BOSSES[i].par).length],
    ['Finish 10, 25, 50 and 80 jobs', 4, s => [10, 25, 50, 80].filter(n => s.jobs >= n).length], ['Find 10, 20 and all 30 comet shards', 3, s => floor(new Set(s.shards).size / 10)],
    ['Win gold in each of the 5 races', 5, s => RACES.filter((q, i) => s.race[i] && s.race[i] <= q.gold).length], ['Beat Baron Barnacle as 3 heroes, then as all 5', 2, s => (new Set(s.baron).size >= 3) + (new Set(s.baron).size >= 5)],
  ];
  const stars = s => GOALS.reduce((n, g) => n + min(g[1], +g[2](s)), 0);

  const JOBS = { gang: 'Crab crew', sky: 'Gull raid', rescue: 'Rooftop rescue', bomb: 'Urchin bomb', fire: 'Fire' };

  function start(save, seed = Date.now()) {
    const rnd = seeded(seed), W = { save, ev: [], foes: [], shots: [], zones: [], rings: [], beams: [], sparks: [], offers: [], job: null, t: 0, id: 1 };
    const say = (k, o) => W.ev.push(Object.assign({ k }, o)), level = () => [0, 1, 2].filter(i => save.boss[i]).length;
    const P = W.p = { x: 0, y: 0, z: 14, vx: 0, vy: 0, vz: 0, yaw: PI, ground: true, wall: false, jumps: 0, cd: 0, combo: 0, hurt: 9, inv: 0, power: .5, spin: 0, dash: 0, slam: false, eclipse: 0, storm: 0, ko: 0, lock: null, atk: 9, bolt: 0 };
    const H = () => HEROES[save.hero], k = () => save.forms[save.hero];
    P.max = () => Math.round(H().hp * (1 + k() * .3)); P.hp = P.max(); const pw = () => POW[k()];

    // Loose sparks on the streets
    for (let n = 0; n < 90; n++) { const along = rnd() < .5, a = road(floor(rnd() * (N + 1))), b = (rnd() - .5) * 2 * HALF; W.sparks.push({ x: along ? a : b, z: along ? b : a, y: rnd() < .6 ? 1.4 : 4 + rnd() * 12, v: 2, off: 0, home: true }); }
    const drop = (x, y, z, v) => { const n = clamp(Math.round(v / 3), 1, 14); for (let i = 0; i < n; i++) W.sparks.push({ x, y: y + 1, z, vx: (rnd() - .5) * 14, vy: 6 + rnd() * 8, vz: (rnd() - .5) * 14, v: v / n, off: 0, t: 0 }); };
    const earn = v => { save.sparks += v; };

    const spot = (x, z, r, clear = 2.2) => { for (let n = 0; n < 40; n++) { const a = rnd() * 2 * PI, d = r * Math.sqrt(rnd()), X = x + cos(a) * d, Z = z + sin(a) * d; if (floorAt(X, Z, clear) < .5) return [X, Z]; } return [x, z]; };
    const foe = (kind, x, z, y, o) => { const F = FOES[kind], L = level(), f = Object.assign({ id: W.id++, kind, x, z, y: y == null ? floorAt(x, z) : y, vy: 0, yaw: rnd() * 6, r: F.r, hp: F.hp * (1 + .5 * L), dmg: F.dmg * (1 + .18 * L), cd: 1 + rnd() * 2, st: 'idle', stt: 0, stun: 0, hit: 9, age: 0, seed: rnd() }, o); f.full = f.hp; if (F.fly && y == null) f.y = 8 + rnd() * 9; W.foes.push(f); return f; };

    // ---- Jobs on offer: three at a time, each at a crossing
    const offer = () => {
      const kinds = Object.keys(JOBS).filter(q => !W.offers.some(o => o.kind === q)), kind = save.jobs === 0 && !W.offers.length ? 'gang' : kinds[floor(rnd() * kinds.length)];
      let pick = null; for (let n = 0; n < 60; n++) { const i = 1 + floor(rnd() * (N - 1)), j = 1 + floor(rnd() * (N - 1)), x = road(i), z = road(j), d = hypot(x - P.x, z - P.z); if (d > (save.jobs ? 60 : 30) && d < (save.jobs ? 230 : 80) && !W.offers.some(o => hypot(o.x - x, o.z - z) < 90)) { pick = { kind, x, z, y: 0, id: W.id++ }; break; } pick = pick || { kind, x, z, y: 0, id: W.id++ }; }
      W.offers.push(pick);
    };
    const begin = o => {
      const L = level(), j = W.job = { kind: o.kind, name: JOBS[o.kind], x: o.x, z: o.z, t: 0, limit: 0, pay: 40 + 22 * L, things: [] }; W.offers = W.offers.filter(q => q !== o);
      const near = (r, c) => spot(o.x, o.z, r, c);
      if (o.kind === 'gang') { j.waves = 1; const n = 4 + L; for (let i = 0; i < n; i++) foe('crab', ...near(13)); if (L > 0) foe('urchin', ...near(15)); if (L > 1 || save.jobs > 6) foe('brute', ...near(12, 3)); }
      if (o.kind === 'sky') { j.waves = 1; for (let i = 0; i < 4 + L; i++) foe('gull', ...near(16)); foe('urchin', ...near(14)); }
      if (o.kind === 'fire') { j.limit = 55; const b = buildings.slice().sort((a, c) => hypot(a.x - o.x, a.z - o.z) - hypot(c.x - o.x, c.z - o.z)).filter(q => q.h < 46)[0]; j.b = b; for (let i = 0; i < 6; i++) { if (i < 3) { const t = b.tiers[b.tiers.length - 1]; foe('flame', t.x + (i - 1) * t.w * .6, t.z + (rnd() - .5) * t.d, b.h); } else foe('flame', ...near(14)); } }
      if (o.kind === 'rescue') { j.limit = 75; j.saved = 0; const near4 = buildings.slice().sort((a, c) => hypot(a.x - o.x, a.z - o.z) - hypot(c.x - o.x, c.z - o.z)).filter(q => q.h < 50).slice(0, 3); for (const b of near4) { const t = b.tiers[b.tiers.length - 1]; j.things.push({ x: t.x + (rnd() - .5) * t.w * .8, z: t.z + (rnd() - .5) * t.d * .8, y: b.h, held: false, seed: rnd() }); } }
      if (o.kind === 'bomb') { const d = SHORE + 14 - max(abs(o.x), abs(o.z)); j.limit = 14 + d / 11; j.things.push({ x: o.x, z: o.z, y: 0, held: false }); }
      j.n = W.foes.length; say('job', { job: j });
    };
    const finish = (won, why) => {
      const j = W.job; W.job = null; W.foes = []; W.zones = []; W.rings = []; W.beams = []; W.shots = W.shots.filter(s => !s.foe);
      if (j.kind === 'race') { if (won) { const t = j.t, old = save.race[j.i], gold = t <= RACES[j.i].gold, first = gold && !(old <= RACES[j.i].gold), pay = 50 + (first ? 150 : 0); if (!old || t < old) save.race[j.i] = Math.round(t * 100) / 100; earn(pay); say('win', { job: j, pay, gold, time: t }); } else say('lose', { job: j, why }); return; }
      if (j.kind === 'boss') { const B = BOSSES[j.i]; if (won) { const first = !save.boss[j.i], pay = first ? B.pay : Math.round(B.pay * .6); if (first || j.t < save.boss[j.i]) save.boss[j.i] = Math.round(j.t * 10) / 10; if (j.i === 2 && !save.baron.includes(save.hero)) save.baron.push(save.hero); earn(pay); say('win', { job: j, pay, first, time: j.t }); } else say('lose', { job: j, why }); return; }
      if (won) { save.jobs++; const pay = Math.round(j.pay + (j.limit ? max(0, j.limit - j.t) * .5 : 0)); earn(pay); P.hp = min(P.max(), P.hp + P.max() * .35); say('win', { job: j, pay }); } else say('lose', { job: j, why });
    };

    // ---- Hurting things
    const hurt = (f, d, o = {}) => { if (f.hp <= 0) return; f.hp -= d; f.hit = 0; P.power = min(1, P.power + d / pw() / 800); if (o.stun && f.kind !== 'boss') f.stun = max(f.stun, o.stun); say('hit', { x: f.x, y: f.y + (f.h || 2) * .5, z: f.z, big: o.big || f.kind === 'boss' && d > 60 * pw(), kind: f.kind }); if (f.hp <= 0) { f.dead = true; say('down', { x: f.x, y: f.y, z: f.z, kind: f.kind, r: f.r }); if (f.kind !== 'boss') drop(f.x, f.y, f.z, FOES[f.kind].pay * (1 + .4 * level())); } };
    const around = (x, y, z, r, d, o) => { let n = 0; for (const f of W.foes) if (hypot(f.x - x, f.y + (f.h || 1) * .4 - y, f.z - z) < r + f.r) { hurt(f, d, o); n++; } return n; };
    const ouch = (d, x, z) => { if (P.inv > 0 || P.ko > 0 || P.spin > 0) return false; P.hp -= d; P.hurt = 0; P.inv = .45; if (x != null) { const q = hypot(P.x - x, P.z - z) || 1; P.vx += (P.x - x) / q * 12; P.vz += (P.z - z) / q * 12; } say('ouch', { d }); if (P.hp <= 0) { P.hp = 0; P.ko = 2.6; P.spin = P.storm = P.eclipse = P.dash = 0; say('ko', {}); if (W.job) finish(false, 'You were knocked out'); } return true; };
    const mark = (x, z, r, T, d, o) => W.zones.push(Object.assign({ x, z, y: floorAt(x, z), r, t: 0, T, d, h: 13 }, o));
    const shoot = (o, spd, tx, ty, tz) => { const d = hypot(tx - o.x, ty - o.y, tz - o.z) || 1; W.shots.push(Object.assign({ id: W.id++, t: 0, life: 4, r: .7, vx: (tx - o.x) / d * spd, vy: (ty - o.y) / d * spd, vz: (tz - o.z) / d * spd, spd }, o)); };

    // The foe the hero is aiming at: near, and roughly where the camera looks.
    const seek = (range, aim) => { let best = null, s = 1e9; for (const f of W.foes) { const dx = f.x - P.x, dy = f.y - P.y, dz = f.z - P.z, d = max(0, hypot(dx, dy, dz) - f.r); if (d > range) continue; const q = d * (1.5 - (dx * sin(aim) + dz * cos(aim)) / (hypot(dx, dz) + .1)) + (f === P.lock ? -4 : 0); if (q < s) { s = q; best = f; } } return best; };
    const reach = () => [60, 22 + k() * 2, 38, 48, 34 + k() * 2][save.hero];

    const attack = aim => {
      const h = save.hero, K = k(), f = P.lock, fx = sin(P.yaw), fz = cos(P.yaw), cy = f ? f.y + (f.h || 2) * .45 : P.y + 1.2, tx = f ? f.x : P.x + sin(aim) * 40, tz = f ? f.z : P.z + cos(aim) * 40;
      if (f) P.yaw = atan2(f.x - P.x, f.z - P.z); P.atk = 0; P.combo++;
      if (h === 0) { P.cd = .24 - K * .01; const s = P.combo % 2 ? 1 : -1, n = 1 + (K >= 2) + (K >= 4); for (let i = 0; i < n; i++) shoot({ kind: 'bolt', x: P.x + cos(P.yaw) * s * .8, y: P.y + 1.5 + i * .25, z: P.z - sin(P.yaw) * s * .8, dmg: 9 * pw() / n * (1 + .12 * (n - 1)), tgt: f, turn: 7, life: 1.4 }, 75, tx + (i - (n - 1) / 2) * 1.2, cy, tz); }
      if (h === 1) { P.cd = .27; const d = f ? hypot(f.x - P.x, f.z - P.z) : 0; if (f) { const go = max(0, d - f.r - .8), q = d || 1; P.dash = .1; P.dx = (f.x - P.x) / q * go / .1; P.dz = (f.z - P.z) / q * go / .1; P.dy = (clamp(P.y, f.y - .5, f.y + (f.h || 1) * .5) - P.y) / .1; P.dhit = f; } else if (P.ground) { P.dash = .1; P.dx = fx * 42; P.dz = fz * 42; P.dy = 0; P.dhit = null; } else P.atk = 9; }
      if (h === 2) { if (f && hypot(f.x - P.x, f.y - P.y, f.z - P.z) - f.r > 4.5) { P.cd = .62; shoot({ kind: 'rock', x: P.x, y: P.y + 2.6, z: P.z, dmg: 22 * pw(), tgt: f, turn: 5, r: 1.1, splash: 3.5 + K * .4, life: 1.6 }, 46, tx, cy, tz); } else { P.cd = .42; const n = around(P.x + fx * 2, P.y + 1, P.z + fz * 2, 3.6 + K * .35, 24 * pw(), { stun: .3 }); say('punch', { n }); } }
      if (h === 3) { P.cd = .42; const n = 2 + (K >= 1) + (K >= 3); for (let i = 0; i < n; i++) shoot({ kind: 'moth', x: P.x, y: P.y + 1.8, z: P.z, dmg: 17 * pw() / n, tgt: f, turn: 5, life: 2.4, heal: 1, seed: i }, 34, tx + (i - (n - 1) / 2) * 14, cy + 6, tz); }
      if (h === 4) { P.cd = .5; if (!f) { say('zap', { x: P.x, y: P.y + 2, z: P.z, X: P.x + sin(aim) * 18, Y: P.y + 1, Z: P.z + cos(aim) * 18 }); return; } let a = { x: P.x, y: P.y + 2.4, z: P.z }, b = f; const seen = new Set(); for (let i = 0; i < 2 + K && b; i++) { seen.add(b); const by = b.y + (b.h || 2) * .45; say('zap', { x: a.x, y: a.y, z: a.z, X: b.x, Y: by, Z: b.z }); hurt(b, 15 * pw() * (i ? .6 : 1), { stun: .15 }); a = { x: b.x, y: by, z: b.z }; b = null; let bd = 16; for (const q of W.foes) if (!seen.has(q) && q.hp > 0) { const d = hypot(q.x - a.x, q.y - a.y, q.z - a.z); if (d < bd) { bd = d; b = q; } } } }
    };
    const special = () => {
      P.power = 0; const h = save.hero, K = k(); say('special', { h });
      if (h === 0) { const L = W.foes.slice().sort((a, b) => hypot(a.x - P.x, a.z - P.z) - hypot(b.x - P.x, b.z - P.z)).slice(0, 8), n = 10 + K * 2; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; shoot({ kind: 'rocket', x: P.x, y: P.y + 1.6, z: P.z, dmg: 20 * pw(), tgt: L[i % (L.length || 1)], turn: 4.5, splash: 3, life: 3, r: .9 }, 34, P.x + cos(a) * 9, P.y + 9, P.z + sin(a) * 9); } }
      if (h === 1) P.spin = 3;
      if (h === 2) { P.quake = true; P.vy = 22; P.ground = false; P.slam = false; P.qt = .45; P.inv = 1.6; }
      if (h === 3) { P.eclipse = 5; P.mt = 0; P.hp = min(P.max(), P.hp + P.max() * .4); }
      if (h === 4) { P.storm = 3; P.st = 0; }
    };

    // ---- One hero step. in: { mx, mz (which way to go in the world, length up to 1), aim, pitch, up, down, boost, hit, special }
    const walk = (dt, I) => {
      const h = H(), quick = 1 + k() * .1, len = min(1, hypot(I.mx, I.mz)), fast = I.boost && len > .2, fly = h.move === 'fly', press = I.up && !P.was; P.was = I.up;
      P.fast = fast; P.fly = fly; let sp = (fast ? h.boost : h.spd) * quick; if (h.move === 'leap' && !P.ground) sp = max(sp, 27 * quick);
      const grip = P.ground ? 12 : fly ? 5 : h.move === 'run' ? 7 : 4, a = 1 - Math.exp(-grip * dt); P.vx = lerp(P.vx, I.mx * sp, a); P.vz = lerp(P.vz, I.mz * sp, a);
      if (fly) { let vy = I.up ? h.climb * quick : I.down ? -h.climb * 1.4 : 0; if (fast && !vy && (!P.ground || I.pitch > .12)) { const q = I.pitch + .16; vy = abs(q) < .1 ? 0 : sin(q - Math.sign(q) * .1) * sp * 1.1; } P.vy = lerp(P.vy, vy, 1 - Math.exp(-7 * dt)); if (P.ground && vy <= 0) P.vy = 0; }
      else {
        if (press && (P.ground || P.jumps > 0 || P.wall)) { P.vy = h.jump * (1 + k() * .05) * (P.ground || P.wall ? 1 : .85); if (!P.ground && !P.wall) P.jumps--; else P.jumps = 1; if (P.wall && !P.ground) { P.vx += P.nx * 7; P.vz += P.nz * 7; } P.ground = false; P.slam = false; say('jump', { big: h.move === 'leap' }); }
        P.vy -= h.grav * dt; if (h.move === 'run' && I.up && P.vy < -4.5) P.vy = -4.5;
        if (P.quake) { P.qt -= dt; if (P.qt < 0) P.vy = -75; } else if (I.down && !P.ground && h.move === 'leap' && !P.slam) { P.slam = true; } if (P.slam) P.vy = -62; else if (I.down && !P.ground) P.vy -= 60 * dt;
        P.vy = max(P.vy, -80);
      }
      if (P.dash > 0) { P.dash -= dt; P.x += 0; P.vx = P.dx; P.vz = P.dz; P.vy = P.dy; P.inv = max(P.inv, .12); if (P.dash <= 0) { P.vx *= .12; P.vz *= .12; P.vy = P.ground ? 0 : 5; const big = P.combo % 4 === 0; if (P.dhit) { if (!P.dhit.dead) hurt(P.dhit, 16 * pw(), { stun: .3 }); if (big) { around(P.x, P.y + 1, P.z, 5 + k() * .6, 15 * pw(), { stun: .4, big: true }); say('burst', { x: P.x, y: P.y + 1, z: P.z }); } } else around(P.x, P.y + 1, P.z, 2.5, 12 * pw()); } }
      // Move one axis at a time: a roof higher than a step is a wall.
      const STEP = 1.3; P.wall = false; const n = max(1, Math.ceil(hypot(P.vx, P.vz) * dt / .8));
      for (let i = 0; i < n; i++) {
        const nx = clamp(P.x + P.vx * dt / n, -EDGE, EDGE), nz = clamp(P.z + P.vz * dt / n, -EDGE, EDGE);
        if (floorAt(nx, P.z) <= P.y + STEP) P.x = nx; else { P.wall = true; P.nx = -Math.sign(P.vx); P.nz = 0; }
        if (floorAt(P.x, nz) <= P.y + STEP) P.z = nz; else { P.wall = true; P.nz = -Math.sign(P.vz); P.nx = 0; }
      }
      if (P.wall && len > .3 && I.mx * -P.nx + I.mz * -P.nz > .25) { if (!fly && !P.slam && !P.quake) { P.vy = max(P.vy, h.climb * quick); P.jumps = 1; P.climbing = true; } else if (fly && fast) P.vy = max(P.vy, h.climb); } else P.climbing = false;
      P.y = min(P.y + P.vy * dt, 130); const g = floorAt(P.x, P.z), was = P.ground;
      if (P.y <= g + .02 || was && !fly && P.vy <= 0 && P.y - g < .8) {
        const hard = P.vy; P.y = g; P.ground = true; P.jumps = 1; P.vy = 0;
        if (P.slam || P.quake) { const q = P.quake, r = q ? 17 + k() * 1.5 : 7 + k() * .6; around(P.x, P.y + 1, P.z, r, (q ? 95 : 32) * pw(), { stun: q ? 2.2 : .7, big: true }); say('quake', { x: P.x, y: P.y, z: P.z, r }); P.slam = P.quake = false; } else if (!was && hard < -14) say('land', { hard });
      } else P.ground = false;
      if (len > .15 && P.atk > .35) P.yaw = turn(P.yaw, atan2(I.mx, I.mz), 1 - Math.exp(-10 * dt));
    };

    const foeStep = (f, dt) => {
      if (f.kind === 'boss') return bossStep(f, dt);
      const F = FOES[f.kind], slow = P.eclipse > 0 && hypot(f.x - P.x, f.z - P.z) < 34 ? .25 : 1; f.age += dt; f.hit += dt; if (f.stun > 0) { f.stun -= dt; f.st = 'idle'; if (!F.fly && f.kind !== 'flame') f.y = max(floorAt(f.x, f.z), f.y - 20 * dt); return; } dt *= slow;
      const dx = P.x - f.x, dy = P.y + 1 - f.y, dz = P.z - f.z, d = hypot(dx, dz) || .1; f.cd -= dt; f.stt += dt; const calm = P.ko > 0;
      if (f.kind === 'flame') { if (d < 3 && abs(dy) < 3.5 && !calm) ouch(f.dmg); return; }
      f.yaw = turn(f.yaw, atan2(dx, dz), 1 - Math.exp(-5 * dt));
      const go = (vx, vz) => { const x = f.x + vx * dt, z = f.z + vz * dt; if (abs(x) < EDGE && floorAt(x, f.z, 1.2) <= f.y + 1) f.x = x; if (abs(z) < EDGE && floorAt(f.x, z, 1.2) <= f.y + 1) f.z = z; };
      let ax = 0, az = 0; for (const q of W.foes) if (q !== f) { const ex = f.x - q.x, ez = f.z - q.z, e = hypot(ex, ez); if (e < f.r + q.r && e > .01) { ax += ex / e * 5; az += ez / e * 5; } }
      if (f.kind === 'gull') { const want = 15, s = d > want + 3 ? 1 : d < want - 4 ? -.8 : 0, c = f.seed > .5 ? 1 : -1; go(dx / d * F.spd * s + dz / d * 5 * c + ax, dz / d * F.spd * s - dx / d * 5 * c + az); f.y = clamp(lerp(f.y, max(P.y + 3 + f.seed * 5, floorAt(f.x, f.z) + 3), 1 - Math.exp(-1.6 * dt)), 2, 120); if (f.st === 'aim') { if (f.stt > .55) { f.st = 'idle'; f.cd = 2.2 + rnd() * 1.6; shoot({ kind: 'egg', foe: true, x: f.x, y: f.y, z: f.z, dmg: f.dmg, r: .8 }, 24, P.x + P.vx * .3, P.y + 1, P.z + P.vz * .3); say('spit', { x: f.x, z: f.z }); } } else if (f.cd < 0 && d < 42 && !calm) { f.st = 'aim'; f.stt = 0; } return; }
      f.y = max(floorAt(f.x, f.z), f.y - 20 * dt);
      if (f.kind === 'urchin') { if (f.cd < 0 && d < 55 && !calm) { f.cd = 3.4 + rnd(); const lead = .5; mark(P.x + P.vx * lead, P.z + P.vz * lead, 4.2, 1.15, f.dmg, { fx: f.x, fz: f.z, fy: f.y + 2, y: P.y > 4 ? P.y - 5 : 0, h: P.y > 4 ? 10 : 6 }); f.st = 'fire'; f.stt = 0; say('lob', {}); } return; }
      const big = f.kind === 'brute';
      if (f.st === 'wind') { if (f.stt > (big ? .75 : .45)) { f.st = 'lunge'; f.stt = 0; f.lx = dx / d; f.lz = dz / d; f.did = false; } }
      else if (f.st === 'lunge') { go(f.lx * (big ? 26 : 20), f.lz * (big ? 26 : 20)); if (!f.did && d < f.r + 1.4 && abs(dy) < 3.4) { f.did = true; ouch(f.dmg, f.x, f.z); } if (f.stt > (big ? .6 : .35)) { f.st = 'idle'; f.cd = 1.3 + rnd() * 1.4; } }
      else { if (d > f.r + 2) go(dx / d * F.spd + ax, dz / d * F.spd + az); else go(ax, az); if (f.cd < 0 && !calm) { if (P.y - f.y < 4 && d < (big ? 14 : 8)) { f.st = 'wind'; f.stt = 0; } else if (P.y - f.y >= 4 && d < 45) { f.cd = 2.6 + rnd() * 2; shoot({ kind: 'bubble', foe: true, x: f.x, y: f.y + 2, z: f.z, dmg: f.dmg * .8, r: .9 }, 21, P.x, P.y + 1, P.z); } } }
    };

    // ---- Bosses: wind up, strike, breathe, and faster each time a third of their health goes
    const bossStep = (f, dt) => {
      const B = BOSSES[f.i], j = W.job; f.age += dt; f.hit += dt; const ph = f.hp > f.full * .66 ? 0 : f.hp > f.full * .33 ? 1 : 2; if (ph > f.ph) { f.ph = ph; f.st = 'roar'; f.stt = 0; f.cd = 1.3; say('roar', { x: f.x, y: f.h, z: f.z }); }
      if (P.eclipse > 0) dt *= .55; const dx = P.x - f.x, dz = P.z - f.z, d = hypot(dx, dz) || .1; f.stt += dt; f.cd -= dt; if (f.st !== 'harpoon') f.yaw = turn(f.yaw, atan2(dx, dz), 1 - Math.exp(-3 * dt));
      if (d < f.r + .6 && P.y < f.h) { const q = f.r + .6; P.x = f.x + dx / d * q; P.z = f.z + dz / d * q; }
      if (f.st === 'walk') { if (d > f.r + 5) { const x = f.x + dx / d * B.spd * dt, z = f.z + dz / d * B.spd * dt; if (floorAt(x, z, f.r * .8) < 2 && hypot(x - B.x, z - B.z) < 24) { f.x = x; f.z = z; } } if (f.cd < 0 && P.ko <= 0) { f.st = B.moves[f.mi++ % B.moves.length]; f.stt = 0; f.did = 0; say('wind', { move: f.st }); } return; }
      const rest = t => { f.st = 'walk'; f.stt = 0; f.cd = t * (1 - f.ph * .22); }, W1 = 1 - f.ph * .13;
      if (f.st === 'roar') { if (f.stt > 1.2) rest(.4); }
      if (f.st === 'slam') { if (!f.did) { f.did = 1; mark(P.x, P.z, 7.5, 1.1 * W1, B.dmg, { big: true, h: 16 }); if (f.ph) mark(P.x + P.vx, P.z + P.vz, 6, 1.45 * W1, B.dmg, { h: 16 }); } if (f.stt > 1.5 * W1) rest(1.3); }
      if (f.st === 'rain') { const n = 5 + f.ph * 2; if (f.did < n && f.stt > f.did * .22) { const s = f.did ? 9 : 0; f.did++; mark(P.x + P.vx * .6 + (rnd() - .5) * 2 * s, P.z + P.vz * .6 + (rnd() - .5) * 2 * s, 4.6, 1.15, B.dmg * .8, { fx: f.x, fz: f.z, fy: f.h, y: P.y > 5 ? P.y - 6 : floorAt(P.x, P.z), h: P.y > 5 ? 12 : 7 }); } if (f.stt > n * .22 + 1.1) rest(1.3); }
      if (f.st === 'fan') { const v = 1 + f.ph; if (f.did < v && f.stt > .7 + f.did * .5) { f.did++; const n = 7 + f.ph * 2, a = atan2(dx, dz), sy = min(P.y + 1, f.h) * .5 + 2.5; for (let i = 0; i < n; i++) { const q = a + (i - (n - 1) / 2) * .17; shoot({ kind: 'bubble', foe: true, x: f.x + sin(a) * f.r, y: sy, z: f.z + cos(a) * f.r, dmg: B.dmg * .65, r: 1.1, life: 5 }, 22 + f.ph * 2, f.x + sin(q) * d, P.y + 1, f.z + cos(q) * d); } say('spit', { x: f.x, z: f.z }); } if (f.stt > .9 + v * .5) rest(1.2); }
      if (f.st === 'ring') { if (!f.did && f.stt > .9 * W1) { f.did = 1; for (let i = 0; i <= f.ph; i++) W.rings.push({ x: f.x, z: f.z, r: f.r - i * 9, spd: 21, max: 52, d: B.dmg * .8 }); say('quake', { x: f.x, y: 0, z: f.z, r: 9 }); } if (f.stt > 1.7) rest(1.4); }
      if (f.st === 'harpoon') { const T = .95 * W1; if (!f.did) { f.did = 1; f.beam = { x: f.x, y: f.h * .62, z: f.z, a: atan2(dx, dz), p: atan2(P.y + 1 - f.h * .62, d), t: 0, T, d: B.dmg, w: 1.7 }; W.beams.push(f.beam); } if (f.beam.t < T * .7) { f.beam.a = turn(f.beam.a, atan2(dx, dz), 1 - Math.exp(-6 * dt)); f.beam.p = lerp(f.beam.p, atan2(P.y + 1 - f.beam.y, d), 1 - Math.exp(-6 * dt)); f.yaw = f.beam.a; } if (f.stt > T + .45) { if (f.ph && f.did < 1 + f.ph) { f.did++; f.stt = 0; const q = f.did; f.did = 0; f.beam = null; f.did = q; f.beam = { x: f.x, y: f.h * .62, z: f.z, a: atan2(dx, dz), p: atan2(P.y + 1 - f.h * .62, d), t: 0, T, d: B.dmg, w: 1.7 }; W.beams.push(f.beam); } else rest(1.3); } }
      if (f.st === 'call') { if (!f.did && f.stt > .6) { f.did = 1; const have = W.foes.length - 1, n = min(3 + f.ph, B.call === 'brute' ? 2 : 4) - have; for (let i = 0; i < n; i++) { const a = rnd() * 2 * PI, r = f.r + 6; foe(B.call, f.x + cos(a) * r, f.z + sin(a) * r); } say('roar', { x: f.x, y: f.h, z: f.z }); } if (f.stt > 1.2) rest(1); }
    };

    W.unlocked = i => save.jobs >= BOSSES[i].need && (!i || !!save.boss[i - 1]);
    W.fight = i => { const B = BOSSES[i]; W.job = { kind: 'boss', name: B.name, i, x: B.x, z: B.z, t: 0, limit: 0, things: [] }; W.offers.length = 0; W.foes = []; W.shots = []; W.zones = []; P.x = B.x + (i === 2 ? -23 : 0); P.z = B.z + (i === 2 ? 0 : i ? -23 : 21); P.vx = P.vy = P.vz = 0; P.y = max(0, floorAt(P.x, P.z)); P.yaw = atan2(B.x - P.x, B.z - P.z); P.hp = P.max(); P.dash = 0; P.slam = P.quake = false; W.foes.push({ id: W.id++, kind: 'boss', i, x: B.x, z: B.z, y: floorAt(B.x, B.z) > 2 ? 0 : floorAt(B.x, B.z), r: B.r, h: B.h, yaw: 0, hp: B.hp, full: B.hp, dmg: B.dmg, st: 'roar', stt: 0, cd: 1.5, mi: 0, ph: 0, stun: 0, hit: 9, age: 0, seed: 0 }); say('boss', { i }); };
    W.race = i => { const q = RACES[i], g = q.rings[0]; W.job = { kind: 'race', name: q.name, i, x: g.x, z: g.z, t: 0, limit: q.gold * 2.5, next: 1, things: [] }; say('job', { job: W.job }); };
    W.quit = () => { if (W.job) finish(false, 'You left it'); };
    W.cost = () => k() < 4 ? COST[k() + 1] : 0; W.canEvolve = () => k() < 4 && save.sparks >= W.cost() && P.ko <= 0;
    W.evolve = () => { if (!W.canEvolve()) return false; save.sparks -= W.cost(); save.forms[save.hero]++; P.hp = P.max(); P.power = 1; P.inv = 1.5; around(P.x, P.y + 1, P.z, 14, 20 * pw(), { stun: 1.5, big: true }); say('evolve', { form: k() }); return true; };
    W.swap = h => { if (h === save.hero || W.job && W.job.kind === 'boss') return h === save.hero; const q = P.hp / P.max(); save.hero = h; P.hp = max(1, P.max() * q); P.cd = .3; P.spin = P.storm = P.eclipse = P.dash = 0; P.slam = P.quake = false; say('swap', {}); return true; };

    W.step = (dt, I) => {
      W.t += dt; for (const q of ['cd', 'inv']) P[q] = max(0, P[q] - dt); P.hurt += dt; P.atk += dt;
      if (P.ko > 0) { P.ko -= dt; P.y = max(floorAt(P.x, P.z), P.y - 25 * dt); P.vx = P.vz = P.vy = 0; if (P.ko <= 0) { Object.assign(P, { ko: 0, x: 0, z: 14, y: 0, hp: P.max(), inv: 2, hurt: 9, slam: false, quake: false, lock: null, ground: true }); say('back', {}); } }
      else {
        walk(dt, I); P.lock = seek(reach(), I.aim); if (I.hit && !P.cd && !P.quake && P.spin <= 0) attack(I.aim); if (I.special && P.power >= 1) special();
        if (P.hurt > 5) P.hp = min(P.max(), P.hp + P.max() * .09 * dt); P.power = min(1, P.power + dt / 45);
        if (P.spin > 0) { P.spin -= dt; P.sp = (P.sp || 0) - dt; const r = 10 + k(); for (const f of W.foes) if (f.kind !== 'boss' && f.kind !== 'flame') { const dx = P.x - f.x, dz = P.z - f.z, d = hypot(dx, dz); if (d < r + 8 && d > 2) { const x = f.x + dx / d * 14 * dt, z = f.z + dz / d * 14 * dt; if (floorAt(x, z, 1) <= f.y + 1) { f.x = x; f.z = z; } if (FOES[f.kind].fly) f.y = lerp(f.y, P.y + 2, dt * 3); } } if (P.sp <= 0) { P.sp = .2; around(P.x, P.y + 2, P.z, r, 13 * pw(), { stun: .3 }); } }
        if (P.eclipse > 0) { P.eclipse -= dt; P.mt -= dt; if (P.mt <= 0) { P.mt = .2; const f = W.foes[floor(rnd() * W.foes.length)]; if (f) shoot({ kind: 'moth', x: P.x + (rnd() - .5) * 6, y: P.y + 4, z: P.z + (rnd() - .5) * 6, dmg: 11 * pw(), tgt: f, turn: 6, life: 3, heal: 1, seed: rnd() * 9 }, 36, f.x, f.y + 8, f.z); } }
        if (P.storm > 0) { P.storm -= dt; P.st -= dt; if (P.st <= 0) { P.st = .24; const L = W.foes.filter(f => hypot(f.x - P.x, f.z - P.z) < 42 + f.r), f = L[floor(rnd() * L.length)]; if (f) { say('strike', { x: f.x, y: f.y, z: f.z }); around(f.x, f.y + 1, f.z, 3, 26 * pw(), { stun: .8, big: true }); } else { const a = rnd() * 6.3; say('strike', { x: P.x + cos(a) * 12, y: floorAt(P.x + cos(a) * 12, P.z + sin(a) * 12), z: P.z + sin(a) * 12 }); } } }
      }
      for (const f of W.foes) foeStep(f, dt);
      // Shots
      for (const s of W.shots) {
        s.t += dt; if (s.tgt && !s.tgt.dead && s.t > (s.kind === 'rocket' ? .3 : s.kind === 'moth' ? .15 : 0)) { const f = s.tgt, dx = f.x - s.x, dy = f.y + (f.h || 2) * .45 - s.y, dz = f.z - s.z, d = hypot(dx, dy, dz) || 1, a = 1 - Math.exp(-s.turn * (1 + s.t * 3) * dt); s.vx = lerp(s.vx, dx / d * s.spd, a); s.vy = lerp(s.vy, dy / d * s.spd, a); s.vz = lerp(s.vz, dz / d * s.spd, a); }
        s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; let gone = s.t > s.life;
        if (s.foe) { if (P.spin > 0 && hypot(s.x - P.x, s.z - P.z) < 8) gone = true; else if (hypot(s.x - P.x, s.y - P.y - 1, s.z - P.z) < s.r + .75) { if (ouch(s.dmg, s.x, s.z)) gone = true; } }
        else for (const f of W.foes) if (f.hp > 0 && hypot(s.x - f.x, (s.y - f.y - (f.h || 2) * .45) * (f.h ? .7 : 1), s.z - f.z) < s.r + f.r) { gone = true; if (s.splash) { around(s.x, s.y, s.z, s.splash, s.dmg, { stun: .3 }); say('boom', { x: s.x, y: s.y, z: s.z, r: s.splash }); } else hurt(f, s.dmg); if (s.heal) P.hp = min(P.max(), P.hp + P.max() * .008); break; }
        if (!gone && s.t > .08 && s.y < floorAt(s.x, s.z, 0) && !(s.kind === 'moth' && s.t < 1)) { gone = true; if (s.splash) { around(s.x, s.y, s.z, s.splash, s.dmg); say('boom', { x: s.x, y: s.y + .5, z: s.z, r: s.splash }); } else say('fizz', { x: s.x, y: s.y, z: s.z, foe: s.foe }); } s.gone = gone;
      }
      W.shots = W.shots.filter(s => !s.gone);
      for (const z of W.zones) { z.t += dt; if (z.t >= z.T && !z.done) { z.done = true; say('bang', { x: z.x, y: z.fx != null && z.y > 1 ? z.y + 5 : z.y, z: z.z, r: z.r }); if (hypot(P.x - z.x, P.z - z.z) < z.r + .4 && P.y >= z.y - 2 && P.y < z.y + z.h) ouch(z.d, z.x, z.z); } } W.zones = W.zones.filter(z => !z.done);
      for (const r of W.rings) { r.r += r.spd * dt; const d = hypot(P.x - r.x, P.z - r.z); if (r.r > 0 && abs(d - r.r) < 1.1 && P.y < floorAt(P.x, P.z) + 1.6 && P.y < 4) ouch(r.d, r.x, r.z); } W.rings = W.rings.filter(r => r.r < r.max);
      for (const b of W.beams) { b.t += dt; if (b.t >= b.T && !b.hot) { b.hot = true; say('beam', {}); } if (b.hot && b.t < b.T + .22) { const X = sin(b.a) * cos(b.p), Y = sin(b.p), Z = cos(b.a) * cos(b.p), dx = P.x - b.x, dy = P.y + 1 - b.y, dz = P.z - b.z, q = clamp(dx * X + dy * Y + dz * Z, 0, 120); if (hypot(dx - X * q, dy - Y * q, dz - Z * q) < b.w + .7) ouch(b.d, b.x, b.z); } } W.beams = W.beams.filter(b => b.t < b.T + .3);
      W.foes = W.foes.filter(f => !f.dead);
      // Sparks and shards
      for (const s of W.sparks) { if (s.off > 0) { s.off -= dt; continue; } if (s.t != null) { s.t += dt; if (s.t < .5) { s.x += s.vx * dt; s.y = max(floorAt(s.x, s.z) + .5, s.y + s.vy * dt); s.z += s.vz * dt; s.vy -= 25 * dt; continue; } } const dx = P.x - s.x, dy = P.y + 1 - s.y, dz = P.z - s.z, d = hypot(dx, dy, dz), pull = s.t != null ? 90 : 6 + k(); if (P.ko > 0) continue; if (d < 1.8) { earn(s.v); say('spark', { v: s.v }); if (s.home) s.off = 50; else s.gone = true; } else if (d < pull) { const v = min(d, (s.t != null ? 30 + s.t * 40 : 40) * dt); s.x += dx / d * v; s.y += dy / d * v; s.z += dz / d * v; } }
      W.sparks = W.sparks.filter(s => !s.gone); save.sparks = Math.round(save.sparks * 100) / 100;
      SHARDS.forEach((s, i) => { if (!save.shards.includes(i) && hypot(s.x - P.x, s.y - P.y - 1, s.z - P.z) < 3) { save.shards.push(i); earn(25); say('shard', { n: save.shards.length }); } });
      // The job in hand
      const j = W.job; if (!j) {
        while (W.offers.length < 3) offer(); if (P.ko <= 0) { for (const o of W.offers) if (hypot(o.x - P.x, o.z - P.z) < 22 && P.y < 40) { begin(o); break; } }
        if (!W.job && P.ko <= 0) { RACES.forEach((q, i) => { const g = q.rings[0]; if (!W.job && hypot(g.x - P.x, g.y - P.y - 1, g.z - P.z) < 5.5) { if (W.cool !== i) W.race(i); } else if (W.cool === i && hypot(g.x - P.x, g.z - P.z) > 12) W.cool = null; }); }
      } else {
        j.t += dt; const far = hypot(P.x - j.x, P.z - j.z); if (j.kind === 'race') W.cool = j.i;
        if (j.kind === 'boss') { if (!W.foes.some(f => f.kind === 'boss')) finish(true); else if (far > 125) finish(false, 'You left the fight'); }
        else if (j.kind === 'race') { const R = RACES[j.i].rings, g = R[j.next]; if (hypot(g.x - P.x, g.y - P.y - 1, g.z - P.z) < 7) { j.next++; say('ring', { n: j.next }); if (j.next >= R.length) finish(true); } }
        else if (j.kind === 'gang' || j.kind === 'sky' || j.kind === 'fire') { if (!W.foes.length) { if (j.waves > 0) { j.waves--; say('wave', {}); const L = level(), at = () => spot(j.x, j.z, 15); for (let i = 0; i < 4 + L; i++) foe(j.kind === 'sky' ? 'gull' : i % 3 === 2 ? 'gull' : 'crab', ...at()); if (j.kind === 'gang' && save.jobs > 2) foe('brute', ...spot(j.x, j.z, 12, 3)); } else finish(true); } else if (far > 130) finish(false, 'You left the job'); }
        else if (j.kind === 'rescue') { let held = 0; for (const c of j.things) { if (c.safe) continue; if (!c.held && hypot(c.x - P.x, c.y + 1 - P.y - 1, c.z - P.z) < 4) { c.held = true; say('grab', {}); } if (c.held) { held++; const a = W.t * 2 + held * 2.1; c.x = lerp(c.x, P.x + cos(a) * 2, .2); c.y = lerp(c.y, P.y + 1.6, .2); c.z = lerp(c.z, P.z + sin(a) * 2, .2); } } if (held && hypot(P.x - j.x, P.z - j.z) < 7 && P.y < 9) { j.things.forEach((c, i) => { if (c.held && !c.safe) { c.safe = true; c.held = false; c.x = j.x + cos(i * 2.1) * 3; c.z = j.z + sin(i * 2.1) * 3; c.y = 0; j.saved++; } }); say('safe', { n: j.saved }); } if (j.saved >= j.things.length) finish(true); }
        else if (j.kind === 'bomb') { const c = j.things[0]; if (!c.held) { if (hypot(c.x - P.x, c.y - P.y, c.z - P.z) < 5) { c.held = true; say('grab', {}); } } else { c.x = P.x; c.y = P.y + 2.9; c.z = P.z; if (max(abs(P.x), abs(P.z)) > SHORE + 10) { say('splash', { x: P.x + (abs(P.x) > SHORE ? Math.sign(P.x) * 14 : 0), z: P.z + (abs(P.z) > SHORE ? Math.sign(P.z) * 14 : 0) }); finish(true); } } }
        if (W.job === j && j.limit && j.t > j.limit) { if (j.kind === 'bomb') { const c = j.things[0]; say('bang', { x: c.x, y: c.y, z: c.z, r: 9 }); if (c.held) { P.inv = 0; ouch(P.max() * .5); } } if (W.job === j) finish(false, 'Out of time'); }
      }
    };
    while (W.offers.length < 3) offer(); return W;
  }
  return { start, fresh, stars, GOALS, HEROES, FOES, BOSSES, RACES, SHARDS, JOBS, COST, blocks, buildings, floorAt, road, mid, N, PITCH, HALF, SHORE, EDGE, clamp, lerp, turn, seeded };
})();
if (typeof module !== 'undefined') module.exports = Sim;
