// Kettle Corps: the rules. No drawing here, so tests can play whole battles without a screen.
// Headings: 0 faces +z, and forward is (sin yaw, cos yaw). Distances are metres, times are seconds.
const Sim = (() => {
  const HALF = 104, CELL = 4, N = 52, G = 9, STEP = 1 / 30, CAP_R = 15, LIMIT = 420;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // armor: front, side, rear. size: half width, hull height, half length. pot: turret radius, height. barrel: length.
  const TYPES = {
    whistler: { name: 'Whistler', role: 'Scout', about: 'Quick and small. Spot for your team, then get behind them.', price: 0, hp: 640, dmg: 95, pen: 105, reload: 3, speed: 15, acc: 9, turn: 1.55, swing: 1.5, aim: 1.3, base: .0052, shell: 125, armor: [42, 26, 20], size: [1.35, 1.15, 2.1], pot: [.95, 1.1], barrel: 2.5, view: 110 },
    stoker: { name: 'Stoker', role: 'All-rounder', about: 'Does everything well. Good armour in front, thin behind.', price: 600, hp: 920, dmg: 155, pen: 140, reload: 4.6, speed: 11.5, acc: 6, turn: 1.15, swing: 1.05, aim: 1.7, base: .0045, shell: 130, armor: [78, 46, 30], size: [1.6, 1.3, 2.6], pot: [1.2, 1.25], barrel: 3.2, view: 95 },
    longspout: { name: 'Longspout', role: 'Marksman', about: 'One huge, accurate shot. Slow to turn, so keep your distance.', price: 1600, hp: 760, dmg: 330, pen: 220, reload: 8.4, speed: 9.5, acc: 4.5, turn: .85, swing: .5, aim: 2.2, base: .0028, shell: 170, armor: [62, 36, 24], size: [1.55, 1.1, 3], pot: [1.15, 1], barrel: 5.2, view: 90 },
    cauldron: { name: 'Cauldron', role: 'Heavy', about: 'Thick iron front. Turn it a little sideways and shots slide off.', price: 2800, hp: 1550, dmg: 250, pen: 175, reload: 7.4, speed: 7.8, acc: 3.6, turn: .72, swing: .62, aim: 2.4, base: .0052, shell: 115, armor: [128, 76, 46], size: [1.95, 1.5, 3], pot: [1.6, 1.4], barrel: 3.1, view: 85 },
    twinpour: { name: 'Twinpour', role: 'Double shot', about: 'Two spouts, two quick shots, then a long wait. Pick your moment.', price: 4200, hp: 1080, dmg: 175, pen: 165, reload: 7.6, burst: 2, gap: .55, speed: 11, acc: 5.4, turn: 1.05, swing: .95, aim: 1.8, base: .0046, shell: 135, armor: [88, 52, 34], size: [1.75, 1.3, 2.8], pot: [1.4, 1.15], barrel: 3.4, view: 95 },
    samovar: { name: 'Grand Samovar', role: 'Boss', about: '', boss: true, hp: 5200, dmg: 210, pen: 180, reload: 9, burst: 3, gap: .7, speed: 5, acc: 2, turn: .4, swing: .4, aim: 2.6, base: .007, shell: 110, armor: [165, 88, 48], size: [2.9, 2.2, 4.4], pot: [2.4, 2.6], barrel: 4.4, view: 100 },
  };
  const UPS = { gun: ['Spout', 'More damage and punch'], plate: ['Plating', 'More health and armour'], boiler: ['Boiler', 'Faster, with more steam'] }, TOP = 5;
  const upCost = l => 250 + l * 250;
  const tune = (id, u = {}) => {
    const t = TYPES[id], g = u.gun | 0, p = u.plate | 0, b = u.boiler | 0;
    return { ...t, id, dmg: t.dmg * (1 + g * .05), pen: t.pen * (1 + g * .035), reload: t.reload * (1 - g * .02), hp: Math.round(t.hp * 1.4 * (1 + p * .07)), armor: t.armor.map(a => a * (1 + p * .04)), speed: t.speed * (1 + b * .03), acc: t.acc * (1 + b * .05), turn: t.turn * (1 + b * .03), regen: 7 * (1 + b * .1) };
  };

  // Maps are the same when turned halfway round, so neither side has the better end.
  // hills: x, z, height, radius. halls: x, z, half width, half depth, height, angle.
  const MAPS = {
    salt: { name: 'Saltpan Crossing', seed: 11, wave: .5, hills: [[46, 20, 6, 20], [-52, 34, 7.5, 22], [14, 42, 3.4, 15], [82, 58, 7, 22], [-12, 66, 2, 13], [78, -6, 5, 15]], halls: [[24, 12, 5, 3.4, 5.5, .3], [-28, 20, 4, 6, 5.5, -.2], [62, 40, 5, 4, 6, 0], [-74, 6, 3.4, 5, 5, .5], [4, 30, 4.4, 2, 3, .1]], rocks: 17, trees: 10, bushes: 12 },
    tea: { name: 'Tea Terraces', seed: 23, wave: .9, hills: [[0, 0, 5, 24], [58, 26, 10, 26], [-44, 40, 7, 21], [22, 54, 4.5, 16], [-86, 60, 8, 22]], halls: [[-22, 16, 4, 3.4, 4.6, .6], [30, 32, 3.6, 4.6, 4.6, -.3], [-60, 14, 4, 4, 4.6, .1], [78, 4, 4, 5, 5, .2]], rocks: 10, trees: 46, bushes: 34 },
    clinker: { name: 'Clinker Yards', seed: 37, wave: .25, hills: [[84, 40, 9, 17], [-88, 30, 10, 18], [44, 60, 4, 14]], halls: [[22, 20, 9, 5, 8, 0], [-24, 24, 5, 9, 9, 0], [48, 10, 5, 8, 7, 0], [-56, 12, 8, 5, 8, 0], [0, 40, 6, 4, 6, 0], [62, 42, 7, 5, 7, 0], [-44, 50, 9, 4, 6, 0], [25, 44, 3, 3, 12, 0], [74, 14, 4, 4, 10, 0]], rocks: 12, trees: 4, bushes: 8 },
    frost: { name: 'Frostmoor', seed: 53, wave: .8, hills: [[30, 24, 8, 19], [-34, 16, 6, 16], [-70, 50, 10, 24], [70, 60, 6, 18], [2, 54, 4, 15], [84, 10, 9, 20]], halls: [[-14, 34, 4, 3, 4.6, .4], [52, 44, 3.4, 4.4, 4.6, -.4], [-56, -4, 4, 3.6, 4.6, .2]], rocks: 22, trees: 54, bushes: 14 },
  };
  const BATTLES = [
    { name: 'First Boil', map: 'salt', us: ['stoker', 'stoker', 'whistler', 'stoker'], them: ['whistler', 'whistler', 'stoker', 'whistler', 'stoker'], skill: .1, goal: ['dmg', 500] },
    { name: 'Leaf and Lead', map: 'tea', us: ['stoker', 'whistler', 'longspout', 'stoker'], them: ['stoker', 'whistler', 'stoker', 'whistler', 'stoker'], skill: .2, goal: ['kills', 2] },
    { name: 'Cold Start', map: 'frost', us: ['stoker', 'cauldron', 'whistler', 'stoker', 'longspout'], them: ['stoker', 'stoker', 'whistler', 'longspout', 'stoker', 'whistler'], skill: .28, goal: ['dmg', 900] },
    { name: 'Smokestack Alley', map: 'clinker', us: ['cauldron', 'stoker', 'stoker', 'whistler', 'stoker'], them: ['cauldron', 'stoker', 'stoker', 'whistler', 'stoker', 'whistler'], skill: .36, goal: ['kills', 2] },
    { name: 'The Grand Samovar', map: 'salt', us: ['cauldron', 'stoker', 'longspout', 'stoker', 'whistler', 'stoker'], them: ['samovar', 'whistler', 'stoker', 'whistler'], skill: .4, goal: ['dmg', 1300] },
    { name: 'Steeped', map: 'tea', us: ['cauldron', 'stoker', 'longspout', 'twinpour', 'whistler', 'stoker'], them: ['cauldron', 'stoker', 'stoker', 'longspout', 'whistler', 'twinpour', 'stoker'], skill: .4, goal: ['kills', 2] },
    { name: 'Whiteout', map: 'frost', us: ['cauldron', 'cauldron', 'longspout', 'stoker', 'whistler', 'twinpour'], them: ['cauldron', 'cauldron', 'longspout', 'longspout', 'stoker', 'whistler', 'twinpour'], skill: .44, goal: ['dmg', 1400] },
    { name: 'Salt in the Gears', map: 'salt', us: ['cauldron', 'twinpour', 'longspout', 'stoker', 'whistler', 'cauldron'], them: ['cauldron', 'twinpour', 'twinpour', 'longspout', 'stoker', 'whistler', 'cauldron'], skill: .48, goal: ['kills', 3] },
    { name: 'Night Shift', map: 'clinker', us: ['cauldron', 'cauldron', 'twinpour', 'longspout', 'stoker', 'whistler'], them: ['cauldron', 'cauldron', 'twinpour', 'stoker', 'longspout', 'stoker', 'cauldron'], skill: .52, goal: ['dmg', 1800] },
    { name: 'Two for Tea', map: 'frost', us: ['cauldron', 'cauldron', 'twinpour', 'longspout', 'twinpour', 'stoker'], them: ['samovar', 'samovar', 'cauldron', 'longspout', 'stoker'], skill: .58, goal: ['dmg', 2200] },
  ];
  const NAMES = ['Pip', 'Marlow', 'Bracket', 'Tansy', 'Odell', 'Rivet', 'Juniper', 'Cobb', 'Hattie', 'Flint', 'Dorrie', 'Sprocket', 'Wren', 'Buckle', 'Ives', 'Clover'];

  const buildMap = id => {
    const d = MAPS[id], r = rng(d.seed), hills = d.hills.flatMap(([x, z, h, w]) => x || z ? [[x, z, h, w * w], [-x, -z, h, w * w]] : [[x, z, h, w * w]]), solids = [], trees = [], bushes = [];
    const height = (x, z) => {
      let y = d.wave * (Math.cos(x * .071 + z * .043) + .7 * Math.cos(z * .097 - x * .031) + .3 * Math.cos(x * .19 + z * .13));
      for (const h of hills) { const q = ((x - h[0]) ** 2 + (z - h[1]) ** 2) / h[3]; if (q < 6) y += h[2] * Math.exp(-q); }
      const e = Math.max(Math.abs(x), Math.abs(z)) - HALF; if (e > 0) y += Math.min(22, e * e * .035) * (.75 + .3 * Math.cos(x * .037 + z * .021) + .22 * Math.cos(z * .083 - x * .061));
      return y;
    };
    const slope = (x, z) => [(height(x + .8, z) - height(x - .8, z)) / 1.6, (height(x, z + .8) - height(x, z - .8)) / 1.6];
    // A solid is a turned box (w, d, a) or a round one (r). y is its foot, top is its height above zero.
    const solid = o => { o.y = height(o.x, o.z); o.top = o.y + o.h; o.c = Math.cos(o.a || 0); o.s = Math.sin(o.a || 0); solids.push(o); };
    const both = f => { f(1); f(-1); };
    solid({ kind: 'pump', x: 0, z: 0, r: 2.6, h: 9 });
    for (const [x, z, w, dd, h, a] of d.halls) both(s => solid({ kind: 'hall', x: x * s, z: z * s, w, d: dd, h, a: a + (s < 0 ? Math.PI : 0), n: solids.length >> 1 }));
    const free = (x, z, gap) => Math.hypot(x, z) > CAP_R + 3 + gap && !(Math.abs(z) > 74 && Math.abs(x) < 46) && solids.every(o => Math.hypot(o.x - x, o.z - z) > gap + (o.r || Math.hypot(o.w, o.d)));
    const scatter = (n, gap, f) => { for (let i = 0, k = 0; i < n && k < 900; k++) { const x = (r() * 2 - 1) * 97, z = r() * 97; if (free(x, z, gap)) { f(x, z); i++; } } };
    scatter(d.rocks, 6, (x, z) => { const q = 1.5 + r() * 2.1, h = q * (.9 + r() * .5), t = r() * 6; both(s => solid({ kind: 'rock', x: x * s, z: z * s, r: q, h, t })); });
    scatter(d.trees, 2.5, (x, z) => { const k = .8 + r() * .6, t = r() * 6; both(s => trees.push({ x: x * s, z: z * s, k, t, y: height(x, z), down: 0 })); });
    scatter(d.bushes, 3.5, (x, z) => { const q = 2.6 + r() * 1.6; both(s => bushes.push({ x: x * s, z: z * s, r: q, y: height(x, z) })); });
    // Squares a crawler cannot stand on, for finding a way round.
    const grid = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i * CELL - HALF + CELL / 2, z = j * CELL - HALF + CELL / 2, g = slope(x, z);
      grid[j * N + i] = Math.hypot(...g) > .85 || solids.some(o => { const p = near(o, x, z); return p[2] < 2.7; }) ? 1 : 0;
    }
    return { id, name: d.name, height, slope, solids, trees, bushes, grid };
  };
  // Closest way out of a solid from (x, z): direction and distance (negative inside).
  const near = (o, x, z) => {
    const dx = x - o.x, dz = z - o.z;
    if (o.r) { const l = Math.hypot(dx, dz) || .001; return [dx / l, dz / l, l - o.r]; }
    const u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c, cu = clamp(u, -o.w, o.w), cv = clamp(v, -o.d, o.d); let nu = u - cu, nv = v - cv, l = Math.hypot(nu, nv);
    if (l < 1e-6) { const pu = o.w - Math.abs(u), pv = o.d - Math.abs(v); if (pu < pv) { nu = Math.sign(u) || 1; nv = 0; l = -pu; } else { nu = 0; nv = Math.sign(v) || 1; l = -pv; } } else { nu /= l; nv /= l; }
    return [nu * o.c + nv * o.s, -nu * o.s + nv * o.c, l];
  };
  // Where the line p + d*t (t 0 to 1) enters a box with half sizes h: [t, axis, side] or null.
  const slab = (p, d, h) => {
    let a = -Infinity, b = Infinity, ax = 0, sg = 1;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(d[i]) < 1e-9) { if (Math.abs(p[i]) > h[i]) return null; continue; }
      let t1 = (-h[i] - p[i]) / d[i], t2 = (h[i] - p[i]) / d[i], s = -1; if (t1 > t2) { [t1, t2] = [t2, t1]; s = 1; }
      if (t1 > a) { a = t1; ax = i; sg = s; } if (t2 < b) b = t2; if (a > b) return null;
    }
    return a >= 0 && a <= 1 ? [a, ax, sg] : null;
  };
  const hitSolid = (o, p, d) => {
    if (o.r) {
      const x = p[0] - o.x, z = p[2] - o.z, A = d[0] * d[0] + d[2] * d[2], B = x * d[0] + z * d[2], C = x * x + z * z - o.r * o.r, q = B * B - A * C;
      if (A > 1e-9 && q > 0) { const t = (-B - Math.sqrt(q)) / A, y = p[1] + d[1] * t; if (t >= 0 && t <= 1 && y < o.top) return t; }
      if (d[1] < 0 && p[1] > o.top) { const t = (o.top - p[1]) / d[1]; if (t <= 1 && Math.hypot(x + d[0] * t, z + d[2] * t) < o.r) return t; }
      return null;
    }
    const x = p[0] - o.x, z = p[2] - o.z, hh = o.h / 2 + 1, k = slab([x * o.c - z * o.s, p[1] - (o.top - hh), x * o.s + z * o.c], [d[0] * o.c - d[2] * o.s, d[1], d[0] * o.s + d[2] * o.c], [o.w, hh, o.d]);
    return k && k[0];
  };

  class Battle {
    constructor(def, player, seed = 1) {
      Object.assign(this, { def, map: buildMap(def.map), rand: rng(seed * 7919 + 13), t: 0, tanks: [], shells: [], clouds: [], ev: [], cap: 0, over: null });
      const names = [...NAMES].sort(() => this.rand() - .5);
      const line = (list, team) => list.forEach((u, i) => {
        const s = team ? 1 : -1, n = list.length, x = (i - (n - 1) / 2) * 11, z = 84 + (i % 2) * 6;
        this.tanks.push(this.make(u, team, -x * s, z * s, team ? Math.PI : 0, names[this.tanks.length % 16], i));
      });
      line([player, ...def.us.map(id => tune(id, { gun: 1, plate: 1 }))], 0);
      line(def.them.map(id => tune(id, { gun: Math.round(def.skill * 3), plate: Math.round(def.skill * 4) })), 1);
      this.me = this.tanks[0]; this.me.name = 'You'; this.me.bot = null;
    }
    make(u, team, x, z, yaw, name, i) {
      const t = { u, team, x, z, y: 0, yaw, v: 0, w: 0, ty: 0, gp: 0, hp: u.hp, load: 1.5, left: u.burst || 1, bloom: u.base * 3, steam: 100, track: 0, leak: 0, shot: -9, seen: [0, 0], name, alive: true, dealt: 0, kills: 0, blocked: 0, spotted: 0, met: false,
        in: { thr: 0, turn: 0, aim: [x + Math.sin(yaw) * 60, 0, z + Math.cos(yaw) * 60], fire: false, boost: false, vent: false }, B: null,
        bot: { lane: [-1, 1, 0][i % 3], think: this.rand(), path: null, foe: null, wait: 0, err: [0, 0, 0], stuck: 0, back: 0, stage: 0, side: this.rand() < .5 ? -1 : 1 } };
      this.settle(t); return t;
    }
    // Rest the hull on the ground: B holds its right, up and forward directions.
    settle(t) {
      const { x, z } = t, m = this.map, [gx, gz] = m.slope(x, z), l = Math.hypot(gx, 1, gz), u = [-gx / l, 1 / l, -gz / l], s = Math.sin(t.yaw), c = Math.cos(t.yaw), k = s * u[0] + c * u[2], f = [s - u[0] * k, -u[1] * k, c - u[2] * k], q = Math.hypot(...f); f[0] /= q; f[1] /= q; f[2] /= q;
      t.y = m.height(x, z); t.B = [[u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]], u, f];
    }
    local(t, v) { const B = t.B; return [v[0] * B[0][0] + v[1] * B[0][1] + v[2] * B[0][2], v[0] * B[1][0] + v[1] * B[1][1] + v[2] * B[1][2], v[0] * B[2][0] + v[1] * B[2][1] + v[2] * B[2][2]]; }
    world(t, v) { const B = t.B; return [0, 1, 2].map(i => B[0][i] * v[0] + B[1][i] * v[1] + B[2][i] * v[2]); }
    pivot(t) { const o = this.world(t, [0, t.u.size[1] + .25 + t.u.pot[1] * .5, 0]); return [t.x + o[0], t.y + o[1], t.z + o[2]]; }
    gunDir(t) { const c = Math.cos(t.gp); return this.world(t, [Math.sin(t.ty) * c, Math.sin(t.gp), Math.cos(t.ty) * c]); }
    // First thing on the line from p along d (its whole length): ground, solid or crawler.
    cast(p, d, skip, tanks = true) {
      let best = null; const L = Math.hypot(...d), take = (t, o) => { if (t !== null && (!best || t < best.t)) best = { t, ...o }; };
      for (const o of this.map.solids) take(hitSolid(o, p, d), { kind: 'solid', solid: o });
      if (tanks) for (const t of this.tanks) {
        if (t === skip) continue; const [w, h, l] = t.u.size, c = [t.x - p[0], t.y + h - p[1], t.z - p[2]], k = clamp((c[0] * d[0] + c[1] * d[1] + c[2] * d[2]) / (L * L), 0, 1), R = l + 2; if ((c[0] - d[0] * k) ** 2 + (c[1] - d[1] * k) ** 2 + (c[2] - d[2] * k) ** 2 > R * R) continue;
        const P = this.local(t, [p[0] - t.x, p[1] - t.y, p[2] - t.z]), D = this.local(t, d), a = slab([P[0], P[1] - .3 - h / 2, P[2]], D, [w, h / 2, l]); if (a) take(a[0], { kind: 'tank', tank: t, part: 'hull', axis: a[1], sign: a[2], low: P[1] + D[1] * a[0] < .3 + h * .42 });
        const s = Math.sin(t.ty), q = Math.cos(t.ty), r = t.u.pot[0], th = t.u.pot[1], e = slab([P[0] * q - P[2] * s, P[1] - .3 - h - th / 2, P[0] * s + P[2] * q], [D[0] * q - D[2] * s, D[1], D[0] * s + D[2] * q], [r * .92, th / 2, r * .92]); if (e) take(e[0], { kind: 'tank', tank: t, part: 'pot', axis: e[1], sign: e[2] });
      }
      const H = this.map.height, n = Math.ceil(L / 1.6), end = best ? best.t : 1; let a = 0;
      for (let i = 1; i <= n && a < end; i++) {
        const b = Math.min(i / n, end);
        if (p[1] + d[1] * b < H(p[0] + d[0] * b, p[2] + d[2] * b)) { let lo = a, hi = b; for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (p[1] + d[1] * m < H(p[0] + d[0] * m, p[2] + d[2] * m)) hi = m; else lo = m; } take(hi, { kind: 'ground' }); break; }
        a = b;
      }
      if (best) best.at = [0, 1, 2].map(i => p[i] + d[i] * best.t); return best;
    }
    clear(a, b) {
      const p = [a.x, a.y + a.u.size[1] + 1, a.z], d = [b.x - a.x, b.y + b.u.size[1] + .7 - p[1], b.z - a.z], q = d[0] * d[0] + d[2] * d[2];
      for (const c of this.clouds) { const k = clamp(((c.x - p[0]) * d[0] + (c.z - p[2]) * d[2]) / q, 0, 1); if (Math.hypot(p[0] + d[0] * k - c.x, p[2] + d[2] * k - c.z) < c.r * .8) return false; }
      return !this.cast(p, d, null, false);
    }
    // How thick the armour is for a shot along d (unit) that hit at h. Slanted hits must go through more.
    armor(h, d) {
      const t = h.tank, D = this.local(t, d); let n = [0, 0, 0], face = 2; n[h.axis] = h.sign;
      if (h.part === 'pot') { const s = Math.sin(t.ty), c = Math.cos(t.ty), v = [D[0] * c - D[2] * s, D[1], D[0] * s + D[2] * c]; D[0] = v[0]; D[2] = v[2]; }
      if (h.axis === 2) face = h.sign > 0 ? 0 : 2; else if (h.axis === 0) face = 1;
      const cos = Math.abs(D[0] * n[0] + D[1] * n[1] + D[2] * n[2]); return { face, cos, thick: t.u.armor[face] / Math.max(cos, .3), slide: cos < .3 };
    }
    shoot(t) {
      const u = t.u, p = this.pivot(t), d = this.gunDir(t), a = this.rand() * 6.283, r = Math.sqrt(this.rand()) * this.rand() ** .35 * t.bloom, x = this.world(t, [Math.cos(t.ty), 0, -Math.sin(t.ty)]);
      const D = [0, 1, 2].map(i => d[i] + x[i] * Math.cos(a) * r + (i === 1 ? Math.sin(a) * r : 0));
      this.shells.push({ p, v: D.map(c => c * u.shell), from: t, life: 3, pen: u.pen, dmg: u.dmg });
      t.shot = this.t; t.bloom = Math.min(.06, t.bloom + u.base * 5); t.left--; t.load = t.left > 0 ? u.gap : u.reload; if (t.left <= 0) t.left = u.burst || 1; t.full = t.load;
      const k = u.pot[0] + u.barrel; this.ev.push({ k: 'shot', tank: t, at: p.map((c, i) => c + d[i] * k), dir: d });
    }
    hurt(t, n, by, at) {
      n = Math.min(t.hp, Math.round(n)); t.hp -= n; if (by && by.team !== t.team) by.dealt += n;
      if (t.hp <= 0 && t.alive) { t.alive = false; t.v = 0; t.w = 0; if (by && by.team !== t.team) by.kills++; this.ev.push({ k: 'boom', tank: t, by }); }
      return n;
    }
    impact(s, h) {
      const L = Math.hypot(...s.v), d = s.v.map(c => c / L);
      if (h.kind !== 'tank') { this.ev.push({ k: 'dirt', at: h.at, hard: h.kind === 'solid', by: s.from }); return; }
      const t = h.tank; if (!t.alive || t.team === s.from.team) { this.ev.push({ k: 'dirt', at: h.at, hard: true, by: s.from }); return; }
      const a = this.armor(h, d), pen = s.pen * (.9 + this.rand() * .2); t.bot && (t.bot.alarm = s.from);
      if (a.slide || pen < a.thick) { t.blocked += Math.round(s.dmg); this.ev.push({ k: 'bounce', at: h.at, tank: t, by: s.from, slide: a.slide, dir: d }); return; }
      let extra = ''; if (h.part === 'hull' && a.face === 1 && h.low && this.rand() < .45) { t.track = 3.5; extra = 'track'; } else if (a.face === 2 && h.axis === 2) { t.leak = 5; t.steam = 0; extra = 'leak'; }
      this.ev.push({ k: 'hit', at: h.at, tank: t, by: s.from, extra, dir: d, n: this.hurt(t, s.dmg * (.88 + this.rand() * .24) * (a.face === 2 ? 1.15 : 1), s.from) });
    }
    step() {
      const dt = STEP; if (this.over) return; this.t += dt;
      for (const t of this.tanks) if (t.alive && t.bot) this.brain(t, dt);
      for (const t of this.tanks) if (t.alive) this.drive(t, dt);
      this.push();
      for (const t of this.tanks) this.settle(t);
      for (const s of this.shells) {
        s.life -= dt; const d = s.v.map(c => c * dt), h = this.cast(s.p, d, s.from); s.v[1] -= G * dt;
        if (h) { s.life = 0; this.impact(s, h); } else s.p = s.p.map((c, i) => c + d[i]);
      }
      this.shells = this.shells.filter(s => s.life > 0); this.clouds = this.clouds.filter(c => c.until > this.t);
      if ((this.tick = (this.tick | 0) + 1) % 8 === 0) this.look();
      this.score(dt);
    }
    drive(t, dt) {
      const u = t.u, i = t.in; t.track = Math.max(0, t.track - dt); t.leak = Math.max(0, t.leak - dt);
      const fast = i.boost && t.steam > 0 && !t.dry && Math.abs(i.thr) > .1 && !t.track; t.fast = fast; t.steam = clamp(t.steam + (fast ? -30 : t.leak ? 0 : u.regen || 7) * dt, 0, 100); if (t.steam <= 0) t.dry = true; else if (t.steam > 15) t.dry = false;
      if (i.vent && t.steam >= 60) { t.steam -= 60; this.clouds.push({ x: t.x, z: t.z, y: t.y, r: 10, until: this.t + 9, born: this.t }); this.ev.push({ k: 'vent', tank: t }); } i.vent = false;
      const [gx, gz] = this.map.slope(t.x, t.z), s = Math.sin(t.yaw), c = Math.cos(t.yaw), climb = (gx * s + gz * c) * Math.sign(i.thr || 1);
      let top = u.speed * (i.thr < 0 ? .5 : 1) * clamp(1 - climb * 1.3, .3, 1.15) * (fast ? 1.5 : 1) * (t.leak ? .65 : 1); const want = t.track ? 0 : clamp(i.thr, -1, 1) * top, k = (Math.abs(want) < Math.abs(t.v) || want * t.v < 0 ? 2.2 : 1) * u.acc * (fast ? 1.8 : 1) * dt;
      t.v += clamp(want - t.v, -k, k); const turn = t.track ? 0 : clamp(i.turn, -1, 1) * u.turn * (1 - .25 * Math.min(1, Math.abs(t.v) / u.speed)); t.w += clamp(turn - t.w, -6 * dt, 6 * dt);
      t.yaw = wrap(t.yaw + t.w * dt); t.x += s * t.v * dt; t.z += c * t.v * dt; t.ty = wrap(t.ty - t.w * dt);
      // Turn the spout to the aim point, raised a little so the shell drops onto it.
      const p = this.pivot(t), a = i.aim, dist = Math.hypot(a[0] - p[0], a[2] - p[2]), D = this.local(t, [a[0] - p[0], a[1] - p[1] + .5 * G * (dist / u.shell) ** 2, a[2] - p[2]]);
      const dy = wrap(Math.atan2(D[0], D[2]) - t.ty), my = clamp(dy, -u.swing * dt, u.swing * dt), wantP = clamp(Math.atan2(D[1], Math.hypot(D[0], D[2])), -.2, .45), mp = clamp(wantP - t.gp, -.7 * dt, .7 * dt); t.ty = wrap(t.ty + my); t.gp += mp; t.off = Math.hypot(dy - my, Math.atan2(D[1], Math.hypot(D[0], D[2])) - t.gp);
      const wide = u.base * (1 + 3.2 * Math.abs(t.v) / u.speed + 1.6 * Math.abs(t.w) / u.turn + 2.2 * Math.abs(my) / (u.swing * dt)); t.bloom = t.bloom < wide ? Math.min(wide, t.bloom + .06 * dt) : wide + (t.bloom - wide) * Math.exp(-dt * 2.4 / u.aim);
      t.load = Math.max(0, t.load - dt); if (t.load <= 0 && (i.fire || t.left < (u.burst || 1))) this.shoot(t);
      for (const q of this.map.trees) if (!q.down && Math.abs(q.x - t.x) < 4 && Math.hypot(q.x - t.x, q.z - t.z) < u.size[0] + .5) { q.down = this.t; q.dir = Math.atan2(s * t.v, c * t.v); this.ev.push({ k: 'tree', tree: q }); }
    }
    push() {
      const T = this.tanks, lim = HALF - 3;
      for (const t of T) {
        if (!t.alive) continue; const r = t.u.size[0] * 1.05, o = t.u.size[2] - r * .8, s = Math.sin(t.yaw), c = Math.cos(t.yaw); let hit = 0;
        for (const e of [o, -o]) for (const q of this.map.solids) { const n = near(q, t.x + s * e, t.z + c * e); if (n[2] < r) { t.x += n[0] * (r - n[2]); t.z += n[1] * (r - n[2]); hit = Math.max(hit, Math.abs(n[0] * s + n[1] * c)); } }
        if (hit > .5) t.v *= .8; t.x = clamp(t.x, -lim, lim); t.z = clamp(t.z, -lim, lim);
      }
      for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
        const a = T[i], b = T[j]; if (!a.alive && !b.alive || Math.abs(a.x - b.x) > 9 || Math.abs(a.z - b.z) > 9) continue; const ra = a.u.size[0] * 1.05, rb = b.u.size[0] * 1.05, la = a.u.size[2] - ra * .8, lb = b.u.size[2] - rb * .8;
        for (const e of [la, -la]) for (const f of [lb, -lb]) {
          const dx = b.x + Math.sin(b.yaw) * f - a.x - Math.sin(a.yaw) * e, dz = b.z + Math.cos(b.yaw) * f - a.z - Math.cos(a.yaw) * e, l = Math.hypot(dx, dz) || .01, o = ra + rb - l; if (o <= 0) continue;
          const ma = a.alive ? a.u.hp : 1e6, mb = b.alive ? b.u.hp : 1e6, k = mb / (ma + mb), nx = dx / l, nz = dz / l, hit = (Math.sin(a.yaw) * a.v - Math.sin(b.yaw) * b.v) * nx + (Math.cos(a.yaw) * a.v - Math.cos(b.yaw) * b.v) * nz;
          a.x -= nx * o * k; a.z -= nz * o * k; b.x += nx * o * (1 - k); b.z += nz * o * (1 - k);
          if (hit > 7 && a.alive && b.alive && a.team !== b.team) { const at = [(a.x + b.x) / 2, a.y + 1.2, (a.z + b.z) / 2]; this.ev.push({ k: 'ram', at, tank: b, by: a }); this.hurt(b, hit * a.u.hp * .011, a); this.hurt(a, hit * b.u.hp * .011, b); }
          if (hit > 0) { a.v *= .7; b.v *= .7; }
        }
      }
    }
    look() {
      for (const b of this.tanks) {
        if (!b.alive) continue; b.bush = this.map.bushes.some(q => Math.hypot(q.x - b.x, q.z - b.z) < q.r + 1);
        for (const a of this.tanks) {
          if (!a.alive || a.team === b.team) continue; const d = Math.hypot(a.x - b.x, a.z - b.z), hide = b.bush && this.t - b.shot > 2.5 ? .42 : b.u.id === 'whistler' ? .8 : 1; if (d > a.u.view * hide && d > 14) continue; if (d > 14 && !this.clear(a, b)) continue;
          if (b.seen[a.team] < this.t - 8 && !b.boss) a.spotted++; if (b.seen[a.team] < this.t) this.ev.push({ k: 'seen', tank: b, by: a }); b.seen[a.team] = this.t + 2.5;
        }
      }
    }
    visible(t, team) { return t.team === team || !t.alive || t.seen[team] > this.t; }
    score(dt) {
      const n = [0, 0], alive = [0, 0]; for (const t of this.tanks) if (t.alive) { alive[t.team]++; if (Math.hypot(t.x, t.z) < CAP_R) n[t.team]++; }
      this.on = n; if (n[0] && !n[1]) this.cap += Math.min(3, n[0]) * 1.1 * dt; else if (n[1] && !n[0]) this.cap -= Math.min(3, n[1]) * 1.1 * dt;
      const end = (win, why) => { this.over = { win, why }; };
      if (!alive[1]) end(true, 'Every enemy crawler is out.'); else if (!alive[0]) end(false, 'Your whole team is out.'); else if (this.cap >= 100) end(true, 'Your team holds the pump.'); else if (this.cap <= -100) end(false, 'The enemy holds the pump.');
      else if (this.t > LIMIT) { const h = [0, 0]; for (const t of this.tanks) h[t.team] += t.hp / t.u.hp; end(h[0] > h[1], h[0] > h[1] ? 'Time is up, and your team has more left.' : 'Time is up, and the enemy has more left.'); }
    }
    stars() { const m = this.me, [k, n] = this.def.goal, w = this.over && this.over.win; return [!!w, !!w && m.alive, (k === 'kills' ? m.kills : m.dealt) >= n]; }
    pay() { const m = this.me; return Math.round((m.dealt * .22 + m.kills * 45 + m.blocked * .06 + m.spotted * 12 + 40) * (this.over && this.over.win ? 1.5 : 1)); }

    // The computer players.
    path(a, b) {
      const g = this.map.grid, id = p => clamp(Math.floor((p[1] + HALF) / CELL), 0, N - 1) * N + clamp(Math.floor((p[0] + HALF) / CELL), 0, N - 1), pos = i => [i % N * CELL - HALF + CELL / 2, (i / N | 0) * CELL - HALF + CELL / 2];
      const open = i => { if (!g[i]) return i; let best = i, bd = 1e9; const x = i % N, z = i / N | 0; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) { const X = x + u, Z = z + v; if (X >= 0 && Z >= 0 && X < N && Z < N && !g[Z * N + X] && u * u + v * v < bd) { bd = u * u + v * v; best = Z * N + X; } } return best; };
      const s = open(id(a)), e = open(id(b)), cost = new Float32Array(N * N).fill(1e9), from = new Int16Array(N * N).fill(-1), heap = [[0, s]], ex = e % N, ez = e / N | 0; cost[s] = 0;
      const up = () => { let i = heap.length - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return r; };
      while (heap.length) {
        const [, i] = pop(); if (i === e) break; const x = i % N, z = i / N | 0;
        for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
          if (!u && !v) continue; const X = x + u, Z = z + v; if (X < 0 || Z < 0 || X >= N || Z >= N) continue; const j = Z * N + X; if (g[j] || u && v && (g[z * N + X] || g[Z * N + x])) continue;
          const c = cost[i] + (u && v ? 1.41 : 1); if (c < cost[j]) { cost[j] = c; from[j] = i; heap.push([c + Math.hypot(X - ex, Z - ez), j]); up(); }
        }
      }
      if (from[e] < 0) return [b]; const out = []; for (let i = e; i !== s && i >= 0; i = from[i]) out.push(pos(i)); out.reverse();
      const flat = []; let at = pos(s); for (let i = 0; i < out.length; i++) { const nx = out[i + 1]; if (nx && this.straight(at, nx)) continue; flat.push(out[i]); at = out[i]; } return flat;
    }
    straight(a, b) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5); for (let i = 1; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; if (this.map.grid[Math.floor((z + HALF) / CELL) * N + Math.floor((x + HALF) / CELL)]) return false; } return true; }
    brain(t, dt) {
      const b = t.bot, i = t.in, u = t.u, s = t.team ? 1 : -1, sk = t.team ? this.def.skill : .42, r = this.rand;
      if ((b.think -= dt) <= 0) {
        b.think = .45 + r() * .3; let best = null, bs = -1e9;
        for (const e of this.tanks) {
          if (!e.alive || e.team === t.team || e.seen[t.team] < this.t) continue; const d = Math.hypot(e.x - t.x, e.z - t.z), sight = d < 130 && this.clear(t, e);
          const side = Math.abs(wrap(Math.atan2(t.x - e.x, t.z - e.z) - e.yaw)), thick = e.u.armor[side < .8 ? 0 : side < 2.3 ? 1 : 2]; let v = (sight ? 60 : 0) - d * .5 + (1 - e.hp / e.u.hp) * 18 + (thick < u.pen ? 14 : -10) + (e === b.foe ? 12 : 0) + (b.alarm === e ? 10 : 0) - (e === this.me ? 14 * (1 - sk) : 0);
          if (v > bs) { bs = v; best = e; b.sight = sight; b.weak = thick < u.pen; }
        }
        if (best !== b.foe) { b.wait = .5 + (1 - sk) * 1.3 * r(); } b.foe = best; b.err = [0, 0, 0].map((_, k) => (r() - .5) * (k === 1 ? 1 : 2.6) * (1.25 - sk)); if (r() < .12) b.side *= -1;
        const go = (x, z) => { if (!b.goal || Math.hypot(b.goal[0] - x, b.goal[1] - z) > 9 || !b.path) { b.goal = [x, z]; b.path = this.path([t.x, t.z], b.goal); } };
        const d = best ? Math.hypot(best.x - t.x, best.z - t.z) : 0, like = { longspout: 75, whistler: 34, stoker: 42, twinpour: 38, cauldron: 32, samovar: 30 }[u.id]; b.hold = false;
        if (best && b.sight && d < like * 1.25) { b.hold = true; b.path = null; if (u.id === 'whistler' || !b.weak) { const a = best.yaw + Math.PI + b.side * .7; go(clamp(best.x + Math.sin(a) * 22, -96, 96), clamp(best.z + Math.cos(a) * 22, -96, 96)); b.hold = false; } }
        else if (best && (d < 95 || b.stage > 1)) go(best.x, best.z);
        else {
          const lane = b.lane * 58, way = u.id === 'longspout' ? [[lane * .8, s * 52], [lane * .6, s * 34]] : [[lane, s * 40], [lane * .75, s * 14], [b.lane * 9 + b.side * 3, s * 8]]; const w = way[Math.min(b.stage, way.length - 1)]; go(w[0], w[1]); if (Math.hypot(w[0] - t.x, w[1] - t.z) < 9) b.stage++;
          if (b.stage >= way.length && this.t > 100 + 30 * (b.lane + 1)) go(b.lane * 9 + b.side * 3, s * 8);
        }
      }
      let thr = 0, turn = 0; const face = (yaw, k = 2.4) => clamp(wrap(yaw - t.yaw) * k, -1, 1);
      if (b.back > 0) { b.back -= dt; thr = b.rev ? 1 : -1; turn = b.side; }
      else if (b.path && b.path.length) {
        const w = b.path[0], dx = w[0] - t.x, dz = w[1] - t.z; if (Math.hypot(dx, dz) < (b.path.length > 1 ? 4.5 : 3)) b.path.shift(); const a = Math.atan2(dx, dz), o = Math.abs(wrap(a - t.yaw)); turn = face(a); thr = o < .5 ? 1 : o < 1.1 ? .45 : 0;
        for (const e of this.tanks) if (e !== t) { const ex = e.x - t.x, ez = e.z - t.z, l = Math.hypot(ex, ez); if (l < 9 && Math.abs(wrap(Math.atan2(ex, ez) - t.yaw)) < .7 && thr > 0) { turn = clamp(turn - Math.sign(wrap(Math.atan2(ex, ez) - t.yaw) || 1) * .8, -1, 1); thr *= .6; } }
        b.stuck = thr && Math.abs(t.v) < .8 && !t.track ? b.stuck + dt : 0; if (b.stuck > 1.4) { b.stuck = 0; b.back = 1.1 + r() * .8; b.rev = false; b.side *= -1; b.path = null; b.goal = null; b.think = b.back; }
      } else if (b.hold && b.foe) { const a = Math.atan2(b.foe.x - t.x, b.foe.z - t.z) + b.side * .42 * sk; turn = face(a); if (t.hp < u.hp * .35 && t.load > 1) thr = -.8; }
      i.thr = thr; i.turn = turn; i.boost = t.steam > 45 && thr > .9 && u.id !== 'longspout' && !b.foe; i.fire = false;
      const f = b.foe; if (f && f.alive) {
        const d = Math.hypot(f.x - t.x, f.z - t.z), fl = d / u.shell * (.5 + sk * .5); i.aim = [f.x + Math.sin(f.yaw) * f.v * fl + b.err[0], f.y + f.u.size[1] * .75 + .3 + b.err[1] * .6, f.z + Math.cos(f.yaw) * f.v * fl + b.err[2]]; b.wait -= dt;
        if (b.wait < 0 && b.sight && t.load <= 0 && t.off < .03 && t.bloom * d < 3.2 - sk) { const p = this.pivot(t), g = this.gunDir(t), h = this.cast(p, g.map(c => c * d), t); if (!h || h.kind === 'tank' && h.tank.team !== t.team || h.t > .93) i.fire = true; }
        if (sk > .3 && t.hp < u.hp * .3 && t.steam >= 95 && r() < .01) i.vent = true;
      } else { const a = t.yaw; i.aim = [t.x + Math.sin(a) * 60, t.y + 2 + t.B[2][1] * 60, t.z + Math.cos(a) * 60]; }
    }
  }
  return { TYPES, UPS, TOP, MAPS, BATTLES, HALF, CAP_R, LIMIT, STEP, G, Battle, tune, upCost, buildMap, rng, clamp, wrap };
})();
if (typeof module !== 'undefined') module.exports = Sim;
