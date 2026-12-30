// Gnarly Gnomes: the skating rules, the tricks and the five parks. No drawing here, so it can be tested on its own.
const Sim = {};
{
  const S = Sim, { PI, sin, cos, abs, min, max, hypot, sqrt, sign, floor } = Math;
  const clamp = S.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const wrap = S.wrap = a => { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; };
  S.STEP = 1 / 120; S.RUN = 120;

  // --- small vector sums, all on plain [x, y, z] lists
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => sqrt(dot(a, a));
  const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const flat = (a, n) => add(a, n, -dot(a, n));                       // the part of a that lies in the surface n
  const turn = (a, n, w) => { const c = cos(w), s = sin(w), x = cross(n, a), d = dot(n, a) * (1 - c); return [a[0] * c + x[0] * s + n[0] * d, a[1] * c + x[1] * s + n[1] * d, a[2] * c + x[2] * s + n[2] * d]; };
  Object.assign(S, { dot, len, norm, mul, add, cross, flat, turn });

  // --- the ground. A park is a list of simple pieces. The ground at a spot is the highest piece there.
  const VERT = 76 * PI / 180, SINV = sin(VERT), RISE = 1 - cos(VERT);
  S.lip = R => R * RISE; S.run = R => R * SINV;
  const curve = (u, R) => R - sqrt(max(0, R * R - u * u));
  const local = (p, x, z) => { const dx = x - p.x, dz = z - p.z; return [dx * p.c - dz * p.s, dx * p.s + dz * p.c]; };
  const world = S.world = (p, lx, lz) => [p.x + lx * p.c + lz * p.s, p.z - lx * p.s + lz * p.c];
  const edge = (p, lx, lz) => { const qx = abs(lx) - p.w / 2 + p.k, qz = abs(lz) - p.d / 2 + p.k; return p.k - hypot(max(qx, 0), max(qz, 0)) - min(max(qx, qz), 0); }; // how far inside a rounded pool
  const HIGH = {
    box: (p, a, b) => abs(a) <= p.w / 2 && abs(b) <= p.d / 2 ? p.h : 0,
    ramp: (p, a, b) => abs(a) <= p.w / 2 && abs(b) <= p.d / 2 ? p.lo + (p.h - p.lo) * (b / p.d + .5) : 0,
    quarter: (p, a, b) => abs(a) > p.w / 2 || b < 0 || b > p.run + p.deck ? 0 : b > p.run ? p.h : curve(b, p.R),
    drum: (p, a, b) => a * a + b * b <= p.r * p.r ? p.h : 0,
    mound: (p, a, b) => { const q = hypot(a, b) / p.r; return q >= 1 ? 0 : p.h * (.5 + .5 * cos(PI * q)); },
  };
  const high = (W, x, z) => {
    if (abs(x) > W.X || abs(z) > W.Z) return 60;
    let h = 0; for (const p of W.pools) { const [a, b] = local(p, x, z); if (abs(a) < p.w / 2 && abs(b) < p.d / 2) { const e = edge(p, a, b); if (e > 0) h = -p.h + (e < p.run ? curve(p.run - e, p.R) : 0); } }
    const c = W.cells[floor((x + W.X) / 4) + floor((z + W.Z) / 4) * W.nx]; if (c) for (const p of c) { const [a, b] = local(p, x, z), q = HIGH[p.type](p, a, b); if (q > h) h = q; }
    return h;
  };
  const slope = (W, x, z) => {
    const e = .02, h = high(W, x, z), side = (a, b) => { const l = h - a, r = b - h, L = abs(l) < .15, R = abs(r) < .15; return L && R ? (l + r) / 2 / e : L ? l / e : R ? r / e : 0; };
    return norm([-side(high(W, x - e, z), high(W, x + e, z)), 1, -side(high(W, x, z - e), high(W, x, z + e))]);
  };
  S.high = high; S.slope = slope;

  // --- tricks. Each is [name, points, seconds]. The order is by stick direction: none, up, up-right, right, and so on round.
  S.FLIPS = [['Kickflip', 100, .42], ['Impossible', 150, .48], ['Hardflip', 250, .5], ['Heelflip', 100, .42], ['Laser Flip', 350, .56], ['Pop Shove-It', 100, .38], ['Tre Flip', 300, .54], ['Varial Kickflip', 200, .46], ['Inward Heelflip', 250, .5]];
  S.GRABS = [['Indy', 150], ['Nosegrab', 150], ['Rocket Air', 250], ['Mute', 150], ['Method', 250], ['Tailgrab', 150], ['Benihana', 300], ['Melon', 150], ['Madonna', 250]];
  S.GRINDS = [['50-50', 100], ['Nosegrind', 150], ['Crooked', 200], ['Noseslide', 150], ['Smith', 200], ['5-0', 150], ['Feeble', 200], ['Tailslide', 150], ['Overcrook', 200]];
  // Stunts throw the whole gnome about. They pay well and need a big jump.
  S.STUNTS = [['Gnome Tornado', 500, .74], ['Front Flip', 500, .7], ['Flying Cork', 800, .84], ['Barrel Roll', 500, .7], ['Rodeo', 800, .84], ['Backflip', 500, .7], ['Pretzel', 800, .84], ['Cartwheel', 500, .7], ['Corkscrew', 800, .84]];
  S.POWER = { 1: ['Rocket Boots', 1500], 5: ['Gnome Bomb', 1500] }; // up and down with a full bar
  const way = i => { const x = i.x, y = i.y; if (hypot(x, y) < .45) return 0; return 1 + (Math.round(Math.atan2(x, y) / (PI / 4)) + 8) % 8; };
  const pick = (g, i) => way(i) || (g.t - g.s.wayT < .16 ? g.s.wayK : 0);

  S.GNOMES = {
    bramble: { name: 'Bramble', say: 'Good at everything', stats: [3, 3, 3, 3], open: 0, air: ['Wheelbarrow Whirl', 2600], grind: ['Hedge Trimmer', 1800], manual: ['One Boot Wonder', 1500] },
    nettie: { name: 'Nettie', say: 'Jumps highest', stats: [3, 5, 3, 1], open: 0, air: ['Teapot Twister', 2800], grind: ['Nettle Sting', 1800], manual: ['Tippy Toes', 1500] },
    mossop: { name: 'Old Mossop', say: 'Never falls off a rail', stats: [2, 2, 3, 5], open: 5, air: ['Beard Helicopter', 2700], grind: ['Forty Winks', 2300], manual: ['Knee Creaker', 1900] },
    pip: { name: 'Pip', say: 'Fast, and a bit wobbly', stats: [5, 3, 3, 2], open: 11, air: ['Sugar Rush', 2900], grind: ['Hot Boots', 1900], manual: ['Wheel Good Time', 1600] },
    toad: { name: 'Lady Toadstool', say: 'Spins like a top', stats: [3, 4, 5, 3], open: 18, air: ['Spore Storm', 3200], grind: ['Royal Wave', 2000], manual: ['Curtsy', 1700] },
  };
  S.STATS = ['Speed', 'Jump', 'Spin', 'Balance'];

  // --- parks
  const make = L => {
    const W = { ...L, pieces: [], pools: [], rails: [], cells: [], nx: Math.ceil(L.X * 2 / 4) + 1 };
    for (const o of L.build()) {
      const p = { r: 0, deck: 1.6, lo: 0, k: 4, ...o }; if (p.type !== 'drum' && p.type !== 'mound') { p.turn = p.r; } else p.turn = p.turn || 0; p.c = cos(p.turn); p.s = sin(p.turn);
      if (p.type === 'quarter') { p.run = S.run(p.R); p.h = S.lip(p.R); W.rails.push({ pts: [-1, 1].map(s => { const [x, z] = world(p, s * p.w / 2, p.run); return [x, p.h, z]; }), kind: 'lip', name: 'coping' }); }
      if (p.type === 'pool') { p.run = S.run(p.R); p.h = S.lip(p.R); W.pools.push(p); const pts = [], n = 8; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * PI / 2, [x, z] = world(p, sx * (p.w / 2 - p.k) + cos(a) * p.k, sz * (p.d / 2 - p.k) + sin(a) * p.k); pts.push([x, 0, z]); } pts.push(pts[0]); p.ring = pts; W.rails.push({ pts, kind: 'lip', loop: true }); continue; }
      if (p.type === 'box' && p.edge) { const e = p.edge === true ? 'nsew' : p.edge, a = p.w / 2, b = p.d / 2, put = (...q) => W.rails.push({ kind: 'edge', pts: q.map(([u, v]) => { const [x, z] = world(p, u, v); return [x, p.h, z]; }) }); if (e.includes('n')) put([-a, b], [a, b]); if (e.includes('s')) put([-a, -b], [a, -b]); if (e.includes('e')) put([a, -b], [a, b]); if (e.includes('w')) put([-a, -b], [-a, b]); }
      if (p.type === 'rail') { W.rails.push({ kind: 'bar', ...p }); continue; }
      W.pieces.push(p); const q = p.type === 'drum' || p.type === 'mound' ? p.r : p.type === 'quarter' ? hypot(p.w / 2, p.run + p.deck) : hypot(p.w, p.d) / 2;
      for (let i = floor((p.x - q + L.X) / 4); i <= floor((p.x + q + L.X) / 4); i++) for (let j = floor((p.z - q + L.Z) / 4); j <= floor((p.z + q + L.Z) / 4); j++) if (i >= 0 && i < W.nx && j >= 0) (W.cells[i + j * W.nx] || (W.cells[i + j * W.nx] = [])).push(p);
    }
    for (const r of W.rails) { r.at = [0]; for (let i = 1; i < r.pts.length; i++) r.at.push(r.at[i - 1] + len(add(r.pts[i], r.pts[i - 1], -1))); r.len = r.at[r.at.length - 1]; }
    return W;
  };
  // Shorthand for the lists below.
  const box = (x, z, w, d, h, skin, o) => ({ type: 'box', x, z, w, d, h, skin, ...o }), ramp = (x, z, w, d, h, r, skin, o) => ({ type: 'ramp', x, z, w, d, h, r, skin, ...o }), rail = (skin, ...pts) => ({ type: 'rail', skin, pts });
  const N = 0, E = PI / 2, Z_ = PI, Q = -PI / 2; // uphill to +z, +x, -z, -x
  const wall = (X, Z) => (side, at, w, R, skin, deck = 1.6) => { const q = S.run(R) + deck, t = { type: 'quarter', w, R, deck, skin }; return side === 'n' ? { ...t, x: at, z: Z - q, r: N } : side === 's' ? { ...t, x: at, z: -Z + q, r: Z_ } : side === 'e' ? { ...t, x: X - q, z: at, r: E } : { ...t, x: -X + q, z: at, r: Q }; };
  const fun = (x, z, w, d, h, run, r, skin, top) => { const c = cos(r), s = sin(r), o = (d + run) / 2; return [box(x, z, w, d, h, top || skin, { r, edge: 'ew' }), ramp(x - s * o, z - c * o, w, run, h, r, skin), ramp(x + s * o, z + c * o, w, run, h, r + PI, skin)]; };
  const arc = (x, z, r, a, b, y, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + cos(t) * r, typeof y === 'function' ? y(i / n) : y, z + sin(t) * r]; });

  S.PARKS = [
    {
      name: 'The Back Garden', look: 'garden', X: 34, Z: 27, start: [2, -8, 0], thing: 'pot', things: 'flowerpots',
      goals: { score: 8000, high: 40000, task: { kind: 'gap', name: 'Paddling Pool Leap' } },
      build() { const w = wall(this.X, this.Z); return [
        w('n', 6, 34, 3.4, 'wood'), w('e', 0, 30, 3.4, 'wood'), w('w', -15, 18, 2.8, 'wood'), w('s', 22, 16, 2.8, 'wood'),
        { type: 'pool', x: -17, z: 7, w: 21, d: 16, k: 6, R: 3.2, skin: 'pool' },
        ...fun(9, 1, 6, 6, 1.3, 4.6, 0, 'plank', 'brick'), rail('metal', [9, 2.05, -3], [9, 2.05, 5]),
        ramp(-17, -5.4, 5, 4.4, 1.5, N, 'plank'), ramp(-17, 18.6, 5, 3.6, 1.4, Z_, 'plank'),
        box(20, -8, 2.2, 9, .75, 'brick', { edge: true }), box(-2, 12, 9, 2, .75, 'brick', { edge: true }), box(-3, -9, 2, 8, .55, 'brick', { edge: true }),
        rail('hose', [-28, .7, -20], [-20, .7, -21.5], [-13, .85, -19.5], [-8, .9, -16.5], [-2, .9, -15.2], [5, .85, -15.6], [11, .7, -17.4]),
        rail('stick', [19, .55, 4], [19, .55, 14]), ramp(1, 5, 3.4, 3.4, 1, E, 'plank'),
        { type: 'drum', x: 25, z: 17, r: 1.7, h: 1.5, skin: 'clay' }, ]; },
      letters: [[9, 3.3, 1], [-17, 3.1, 7], [32.2, 4.8, -4], [-2, 1.9, 12], [-8, 2, -16.5]], prize: [6, 7, 25.2],
      break: [[24, -17], [-28, -9], [14, 15], [-6, 3], [29, 16], [3, -9], [-26, 21], [16, -21]],
      gaps: [{ name: 'Paddling Pool Leap', pts: 1200, a: [-17, -4, 3.4], b: [-17, 16, 5.5] }, { name: 'Hose to Planter', pts: 500, a: [-3, -14, 4], b: [-3, -9, 4.4] }],
    },
    {
      name: 'The Old Shed', look: 'shed', X: 28, Z: 36, start: [0, -28, 0], thing: 'tin', things: 'paint tins',
      goals: { score: 20000, high: 80000, task: { kind: 'grind', n: 60, text: 'Grind 60 metres in one run' } },
      build() { const w = wall(this.X, this.Z); return [
        w('n', 0, 40, 3.6, 'tin'), w('s', -17, 16, 2.8, 'tin'), w('e', -12, 24, 3.2, 'tin'), w('w', 14, 26, 3.2, 'tin'),
        box(20, 13, 9, 16, 2.6, 'bench', { edge: 'nsw' }), ramp(20, 1, 6, 8, 2.6, N, 'plank'), rail('metal', [14.2, 3.3, 7], [14.2, 1.9, 13], [14.2, .7, 21]),
        ...fun(-2, -6, 7, 7, 1.5, 5, 0, 'plank', 'toolbox'), rail('metal', [-2, 2.35, -10], [-2, 2.35, -2]),
        box(-15, -8, 2.4, 11, .8, 'book', { edge: true }), box(-12.4, -8, 2.4, 11, 1.5, 'book2', { edge: 'nse' }),
        rail('ruler', [-17, .7, 2], [-9, .9, 9], [-1, .9, 13], [8, .7, 14]), ...fun(-1, 21, 5, 3, 1.2, 4, E, 'plank', 'book'),
        ramp(9, -20, 4, 4, 1.2, E, 'plank'), rail('metal', [13, 1.6, -20], [19, .7, -20]), box(4, 5, 7, 1.6, .7, 'book', { edge: true }),
        { type: 'drum', x: -8, z: -23, r: 2, h: 1.3, skin: 'lid' }, ramp(-8, -18.6, 3, 3, 1.1, Z_, 'plank'), ]; },
      letters: [[20, 4.3, 13], [-2, 3.7, -6], [-1, 1.95, 13], [-26.2, 5, 14], [-13.7, 2.7, -8]], prize: [2, 7.2, 34.2],
      break: [[23, 9], [23, 17], [-24, -22], [14, -27], [8, -8], [-6, 27], [-22, -4], [10, 24]],
      gaps: [{ name: 'Bench Drop', pts: 600, a: [15.5, 13, 9], b: [5, 13, 9] }, { name: 'Tin Lid Hop', pts: 500, a: [-8, -18, 3], b: [-8, -25, 4] }],
    },
    {
      name: 'Kitchen After Dark', look: 'kitchen', X: 36, Z: 28, start: [-26, 0, PI / 2], thing: 'egg', things: 'eggs',
      goals: { score: 35000, high: 130000, task: { kind: 'spin', n: 540, text: 'Land a 540 spin' } },
      build() { const w = wall(this.X, this.Z); return [
        w('n', -14, 34, 3.4, 'tray'), w('s', 14, 36, 3.4, 'tray'), w('e', 6, 30, 3.8, 'tray'), w('w', -16, 18, 3, 'tray'),
        { type: 'pool', x: 16, z: 7, w: 14, d: 18, k: 6, R: 3.5, skin: 'basin' }, ramp(6.6, 7, 5, 4.4, 1.5, E, 'board'),
        ...fun(-10, -1, 7, 8, 1.6, 5, E, 'board', 'board'), rail('spoon', [-14, 2.4, -1], [-6, 2.4, -1]),
        box(-22, 14, 10, 3, 1, 'cereal', { edge: true }), box(-24, 17.2, 5, 3, 2, 'cereal2', { edge: true }), ramp(-14.6, 14, 3, 4.8, 1, Q, 'board'),
        rail('spoon', [-4, .7, -17], [4, 1, -13], [12, 1, -10], [20, .7, -8]), rail('spoon', [-1, .65, 9], [-1, .65, 19]),
        box(2, -8.4, 2, 6, .7, 'butter', { edge: true }), box(-20, -12, 8, 2, .7, 'butter', { edge: true }), box(28, -13, 4, 4, 1.3, 'cereal', { edge: true }), ramp(23.6, -13, 4, 4.8, 1.3, E, 'board'),
        { type: 'drum', x: -30, z: 23, r: 2.2, h: 14, skin: 'leg' }]; },
      letters: [[-10, 4, -1], [16, 3.2, 7], [28, 3, -13], [-24, 3.4, 17.2], [4, 2.1, -13]], prize: [34.2, 7.4, 6],
      break: [[-30, -4], [6, -22], [-6, -8], [-17, 5], [32, -21], [3, 23], [31, 24], [-26, -8]],
      gaps: [{ name: 'Breakfast Leap', pts: 700, a: [-15.5, 14, 3.4], b: [-23, 15, 5.5] }, { name: 'Washing-up Whoosh', pts: 1500, a: [8, 7, 3.6], b: [26, 7, 5] }],
    },
    {
      name: 'Crazy Golf', look: 'golf', X: 38, Z: 30, start: [-7, -24, 0], thing: 'ball', things: 'golf balls',
      goals: { score: 55000, high: 200000, task: { kind: 'gap', name: 'Windmill Gap' } },
      build() { const w = wall(this.X, this.Z); return [
        w('n', -18, 30, 3.8, 'pink'), w('n', 24, 22, 3, 'teal'), w('s', -22, 26, 3.2, 'teal'), w('e', -8, 28, 3.8, 'pink'), w('w', 6, 24, 3.4, 'teal'),
        ramp(-4, 2, 6, 6, 1.9, N, 'turf'), box(-4, 6.2, 6, 2.4, 1.9, 'pink', { edge: 'ew' }), ramp(-4, 17.2, 6, 6, 1.9, Z_, 'turf'), box(-4, 13, 6, 2.4, 1.9, 'pink', { edge: 'ew' }),
        { type: 'mound', x: 14, z: -8, r: 6.5, h: 1.9, skin: 'turf' }, { type: 'mound', x: 21, z: -1, r: 5, h: 1.3, skin: 'turf' },
        { type: 'pool', x: 19, z: 13, w: 20, d: 13, k: 5.6, R: 3, skin: 'pond' },
        box(-23, -3, 8, 8, 2, 'castle', { edge: true }), ramp(-23, -10.6, 5, 7.2, 2, N, 'turf'), rail('candy', [-19, 2.6, -6], [-14, 1.5, -6], [-9, .7, -6]), rail('candy', [-25.6, 2.7, .6], [-25.6, 2.7, -6.4]),
        rail('candy', ...arc(4, -14, 9, PI * .95, PI * 1.95, .8, 14)), box(4, -10, 2, 7, .7, 'pink', { edge: true }), box(30, -14, 2, 8, .7, 'teal', { edge: true }),
        rail('candy', [5, .7, 4], [5, 1, 10], [5, .7, 19]), ...fun(-16, 14, 5, 3, 1.2, 4, E, 'turf', 'pink')]; },
      letters: [[-4, 4.4, 9.6], [-23, 3.7, -3], [14, 3.5, -8], [19, 3, 13], [36.2, 5.2, -8]], prize: [-18, 7.4, 28.2],
      break: [[-32, -10], [8, -26], [24, -24], [-12, -14], [-10, 23], [10, 23], [34, 9], [-30, 20]],
      gaps: [{ name: 'Windmill Gap', pts: 1500, a: [-4, 5.8, 3.3], b: [-4, 15, 5] }, { name: 'Castle Escape', pts: 700, a: [-23, -3, 6.2], b: [-23, 9, 7.5] }],
    },
    {
      name: 'Midnight Frost', look: 'frost', X: 38, Z: 34, start: [0, -28, 0], thing: 'snowman', things: 'snowmen',
      goals: { score: 80000, high: 300000, task: { kind: 'special', text: 'Land a special trick' } },
      build() { const w = wall(this.X, this.Z); return [
        w('n', 0, 46, 4, 'ice'), w('e', 4, 38, 3.8, 'ice'), w('w', 4, 38, 3.8, 'ice'), w('s', -22, 22, 3.2, 'ice'), w('s', 22, 22, 3.2, 'ice'),
        { type: 'pool', x: 0, z: 8, w: 30, d: 15, k: 7, R: 3.8, skin: 'rink' },
        ramp(0, -2.4, 6, 5.4, 1.8, N, 'snowwood'), ...fun(-19, -10, 6, 6, 1.6, 5, E, 'snowwood', 'gift'), ...fun(19, -10, 6, 6, 1.6, 5, E, 'snowwood', 'gift2'),
        rail('lights', [-18.4, 2.35, -10], [-8, 1.3, -14], [-2, 1.1, -15.5]), rail('lights', [2, 1.1, -15.5], [8, 1.3, -14], [18.4, 2.35, -10]),
        rail('cane', [-22, .7, 2], [-22, 1, 10], [-19, .8, 18]), rail('cane', [22, .7, 2], [22, 1, 10], [19, .8, 18]),
        box(-9, -23, 7, 2, .7, 'gift', { edge: true }), box(9, -23, 7, 2, .7, 'gift2', { edge: true }), { type: 'mound', x: -28, z: 25, r: 5, h: 1.6, skin: 'snow' }, { type: 'mound', x: 28, z: 25, r: 5, h: 1.6, skin: 'snow' }]; },
      letters: [[19, 3.9, -10], [0, 2.9, -16], [0, 3.4, 8], [-36.2, 5.2, 4], [22, 2.3, 10]], prize: [0, 7.6, 32.2],
      break: [[-28, -20], [28, -20], [-12, -4], [12, -4], [-26, 14], [26, 14], [0, 22.2], [-3, -20]],
      gaps: [{ name: 'Frozen Pond Flyer', pts: 2000, a: [0, 0, 3.6], b: [0, 19, 6] }, { name: 'Present Express', pts: 900, a: [-16, -10, 7], b: [16, -10, 8] }],
    },
  ];
  S.LETTERS = 'GNOME';
  S.goals = k => { const p = S.PARKS[k], g = p.goals, n = v => v.toLocaleString('en'); return [`Score ${n(g.score)}`, `Score ${n(g.high)}`, 'Collect G N O M E', `Smash all ${p.break.length} ${p.things}`, 'Find the golden mushroom', g.task.text || `Clear the ${g.task.name}`]; };

  // --- a run
  S.begin = (k, who, free) => {
    const L = S.PARKS[k], W = make(L), G = S.GNOMES[who], [x, z, a] = L.start, y = high(W, x, z);
    return { W, L, k, who, G, free, t: 0, left: S.RUN, score: 0, best: 0, special: 0, events: [], done: 0, over: false, used: {}, letters: L.letters.map(() => false), broken: L.break.map(() => false), prize: false, ground: 0, combo: null, tricks: 0, bails: 0,
      s: { p: [x, y, z], v: [0, 0, 0], n: [0, 1, 0], up: [0, 1, 0], f: [sin(a), 0, cos(a)], sp: 0, stance: 1, mode: 'roll', t: 0, load: 0, flip: null, grab: null, spin: 0, bal: 0, bv: 0, safe: [x, y, z, sin(a), cos(a)], steepT: -9, vert: null, crouch: 0, off: [x, y, z], chain: [], air: null, last: -9, railT: -9, wayT: -9, wayK: 0, still: -9, boost: 0 }, old: {} };
  };
  const say = (g, e, o) => g.events.push({ e, ...o });
  const stat = (g, i) => (g.G.stats[i] - 3) / 2; // -1 to 1

  // combos: points add up, tricks multiply
  const trick = (g, name, pts, o = {}) => {
    const u = g.used[name] = (g.used[name] || 0) + 1, w = o.full ? 1 : [1, .8, .6, .45, .35][min(4, u - 1)], c = g.combo || (g.combo = { base: 0, n: 0, list: [], air: 0 }), v = Math.round(pts * w);
    c.base += v; c.n++; c.list.push(name); if (g.s.mode === 'air') c.air += v; g.tricks++; g.s.last = g.t; say(g, 'trick', { name, special: o.special, stunt: o.stunt }); if (o.special) c.special = true; return c;
  };
  const more = (g, pts) => { if (g.combo) { g.combo.base += pts; if (g.s.mode === 'air') g.combo.air += pts; } };
  const bank = g => { const c = g.combo; if (!c) return; g.combo = null; const n = Math.round(c.base) * c.n; g.score += n; if (n > g.best) g.best = n; if (g.special < 1) { g.special = min(1, g.special + n / 6000); if (g.special >= 1) say(g, 'full'); } if (c.special) goal(g, 'special'); if (n >= 2500 && !g.over) { g.s.boost = min(4, 1.6 + n / 12000); say(g, 'boost'); } say(g, 'bank', { n, tricks: c.n, base: Math.round(c.base) }); };
  const goal = (g, kind, v) => { const t = g.L.goals.task; if (t.kind !== kind) return; if (kind === 'gap' ? v === t.name : kind === 'special' ? true : v >= t.n) g.done |= 32; };
  const bail = (g, why) => { const s = g.s; if (s.mode === 'bail') return; g.combo = null; g.special = 0; g.bails++; s.v = s.mode === 'air' ? s.v : mul(s.f, s.sp); s.v[1] = max(s.v[1], 0) * .5 + 4.4; s.boost = 0; s.bomb = false; s.mode = 'bail'; s.t = 0; s.flip = s.grab = s.vert = null; s.manual = false; say(g, 'bail', { why }); };
  const G_AIR = 18.5, G_VERT = 13.4, G_ROLL = 15, T2 = .2;

  const lift = (g, vert) => { const s = g.s; s.v = mul(s.f, s.sp); s.mode0 = s.mode; s.mode = 'air'; s.t = 0; s.off = s.p.slice(); s.chain = s.mode0 === 'grind' ? [...s.chain, s.off] : [s.off]; s.spin = 0; s.flip = s.grab = null; s.air = { y: s.p[1], top: s.p[1] }; s.vert = vert || null; s.manual = false; s.rocket = s.bomb = false; if (g.combo) g.combo.air = 0; };
  const pop = g => { const s = g.s, power = (7 + stat(g, 1) * .9 + s.load * 3.1); s.load = 0; const from = s.mode; if (from !== 'air') { const steep = s.n[1] < .5; lift(g); if (from === 'grind') { s.railT = g.t; s.v = add(s.v, [0, power * .92, 0]); if (abs(g.in.x) > .3) { const r = norm(cross(s.f, [0, 1, 0])); s.v = add(s.v, r, g.in.x * 2.6); } } else if (steep) s.v[1] += power * .35; else s.v = add(s.v, norm(add(s.n, [0, 1.4, 0])), power); s.p[1] += .03; } else { s.v[1] = s.vert ? s.v[1] + power * .35 : max(s.v[1] * .5, 0) + power; } s.popT = g.t; say(g, 'ollie', { grind: from === 'grind' }); };

  // Put the gnome on a rail if one is close enough.
  const near = (g, reach) => { const s = g.s, p = s.p; let best = null, bd = 9; for (const r of g.W.rails) { if (r === s.rail && g.t - s.railT < .28) continue; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], d = add(b, a, -1), l = r.at[i] - r.at[i - 1], t = clamp(((p[0] - a[0]) * d[0] + (p[2] - a[2]) * d[2]) / (d[0] * d[0] + d[2] * d[2] || 1), 0, 1), q = add(a, d, t), h = hypot(p[0] - q[0], p[2] - q[2]), dy = p[1] - q[1], w = h + (1 - abs(d[0] * s.v[0] + d[2] * s.v[2]) / (l * hypot(s.v[0], s.v[2]) + .01)) * .4; if (h < reach && w < bd && dy > -.75 && dy < (r.kind === 'bar' ? .75 : .6)) { bd = w; best = { r, u: r.at[i - 1] + t * l, d: mul(d, 1 / l) }; } } } return best; };
  const spot = (r, u) => { if (r.loop) u = (u % r.len + r.len) % r.len; let i = 1; while (i < r.at.length - 1 && r.at[i] < u) i++; const l = r.at[i] - r.at[i - 1], t = (u - r.at[i - 1]) / l, a = r.pts[i - 1], d = add(r.pts[i], a, -1); return { p: add(a, d, t), d: mul(d, 1 / l) }; };
  const grind = (g, q, special) => {
    const s = g.s, v = s.v, along = dot(v, q.d), hv = hypot(v[0], v[2]), face = dot(s.f, q.d); let dir = abs(along) > .8 ? sign(along) : sign(face) || 1; const side = abs(dot(norm([s.f[0], 0, s.f[2]]), norm([q.d[0], 0, q.d[2]]))) < .55;
    finish(g, false); gaps(g); s.mode = 'grind'; s.t = 0; s.rail = q.r; s.u = q.u; s.dir = dir; s.sp = clamp(max(abs(along), hv * .8), 6, 15); s.vert = null; s.bal = (Math.random() - .5) * .16; s.bv = 0; s.flip = s.grab = null; s.gone = 0;
    const w = pick(g, g.in), T = special ? g.G.grind : side && !w ? ['Boardslide', 200] : S.GRINDS[w], base = T[0]; s.still = g.t + .45; s.kind = { name: base, i: special ? 9 : side && !w ? 10 : w, special }; trick(g, base, T[1], { special }); say(g, 'grind', { bar: q.r.kind });
  };
  // Close off the tricks done in the air: spins make them worth more.
  const finish = (g, land) => {
    const s = g.s, turns = floor((abs(s.spin) + .75) / PI), deg = turns * 180; s.spun = deg;
    if (turns > 0 && s.mode === 'air') { const c = g.combo; if (c && c.air > 0) { more(g, c.air * turns * .5); c.list[c.list.length - 1] = `${deg} ${c.list[c.list.length - 1]}`; say(g, 'spin', { deg }); } else if (deg >= 180) trick(g, `${deg} Spin`, 60 * turns * turns + 40); }
    if (g.combo) g.combo.air = 0;
  };
  const gaps = g => { const s = g.s; for (const q of g.L.gaps) { const at = (p, c) => hypot(p[0] - c[0], p[2] - c[1]) < c[2]; if (s.chain.some(o => (at(o, q.a) && at(s.p, q.b) || at(o, q.b) && at(s.p, q.a)) && hypot(s.p[0] - o[0], s.p[2] - o[2]) > hypot(q.a[0] - q.b[0], q.a[1] - q.b[1]) * .62)) { s.chain = []; trick(g, q.name, q.pts, { full: true }); say(g, 'gap', { name: q.name }); (s.gapGot || (s.gapGot = [])).push(q.name); } } };

  const manual = (g, special) => { const s = g.s; s.manual = true; s.bal = (Math.random() - .5) * .12; s.bv = 0; s.manT = 0; s.still = g.t + .4; s.revT = -9; const T = special ? g.G.manual : g.in.y > .4 ? ['Nose Manual', 120] : ['Manual', 100]; s.manKind = special ? 2 : T[0] === 'Manual' ? 0 : 1; trick(g, T[0], T[1], { special }); say(g, 'manual'); };
  const land = (g, H) => {
    const s = g.s, W = g.W, n = slope(W, s.p[0], s.p[2]), into = -dot(s.v, n), vt = flat(s.v, n), sp = len(vt), wasVert = s.vert;
    s.p[1] = H; const bomb = s.bomb; s.bomb = false; if (!bomb && s.flip && s.flip.t < s.flip.d * (s.flip.stunt ? .74 : .8)) return bail(g, 'flip'); if (s.grab && s.grab.on && s.grab.t > .2) return bail(g, 'grab');
    let f = norm(flat(s.f, n)); if (sp > 1.6) { const d = norm(vt), k = dot(f, d); if (abs(k) < .42 && !bomb) return bail(g, 'sideways'); if (k < 0) { f = mul(f, -1); s.stance *= -1; } if (n[1] < .6) f = norm(add(f, d, 2)); }
    finish(g, true); gaps(g); if (g.combo && s.spun >= 0) goal(g, 'spin', s.spun);
    s.f = f; s.sp = min(sp, 17); s.n = n; s.up = n; s.mode = 'roll'; s.t = 0; s.flip = s.grab = null; s.vert = null; s.fromVert = !!wasVert || n[1] < .7; s.landT = g.t; s.rail = null; s.squash = clamp(into / 12, .15, 1); say(g, 'land', { hard: into });
    if (bomb) { more(g, 1000); say(g, 'bomb'); g.L.break.forEach((q, k) => { if (!g.broken[k] && hypot(q[0] - s.p[0], q[1] - s.p[2]) < 7) smash(g, k, [q[0] - s.p[0], 0, q[1] - s.p[2]]); }); }
    s.wait = s.fromVert ? .5 : .34; if (g.t - s.linkT < .4) link(g);
  };
  // The link key keeps a combo going: a revert after a ramp, a manual on the flat.
  const link = g => { const s = g.s; if (s.mode !== 'roll') return; s.linkT = -9; if (s.fromVert && g.combo && g.t - s.landT < .55 && !s.rev) { s.rev = true; trick(g, 'Revert', 60); s.stance *= -1; s.wait = 1.5; s.revAt = g.t; say(g, 'revert'); return; } if (s.manual) { s.manual = false; s.wait = .05; s.landT = g.t; return; } if (s.n[1] > .86 && s.sp > 2) manual(g); else s.linkT = g.t; };

  const smash = (g, k, v) => { g.broken[k] = true; say(g, 'smash', { k, v }); if (g.broken.every(Boolean)) g.done |= 8; };

  // Rails are solid. Coming down on one starts a grind. Skating into one turns you along it. Crouch to fit under the high ones.
  const BODY = .36;
  const touch = g => {
    const s = g.s, p = s.p, tall = s.mode === 'roll' && !s.crouch ? 1.5 : 1.05; let hit = null, near = 9;
    for (const r of g.W.rails) { if (r.kind !== 'bar' || r === s.rail && g.t - s.railT < .35) continue; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], d = add(r.pts[i], a, -1), l = r.at[i] - r.at[i - 1], t = clamp(((p[0] - a[0]) * d[0] + (p[2] - a[2]) * d[2]) / (d[0] * d[0] + d[2] * d[2] || 1), 0, 1), q = add(a, d, t), h = hypot(p[0] - q[0], p[2] - q[2]), up = q[1] - p[1]; if (h < BODY && h < near && up > -.06 && up < tall) { near = h; hit = { r, u: r.at[i - 1] + t * l, d: mul(d, 1 / l), q, h, up }; } } }
    return hit;
  };
  const barAir = g => {
    const s = g.s, b = touch(g); if (!b) return; if (s.v[1] < .6 && b.up < .5) { grind(g, b); return; } if (s.v[1] >= .6 && b.up < .3) return;
    const w = away(s, b), k = dot(s.v, w); s.p[0] = b.q[0] + w[0] * BODY; s.p[2] = b.q[2] + w[2] * BODY; if (k < 0 && s.v[1] < .6) { s.v = add(s.v, w, -k * 1.3); if (-k > 3) say(g, 'bump', { v: -k }); }
  };
  const away = (s, b) => { if (b.h > .02) return norm([s.p[0] - b.q[0], 0, s.p[2] - b.q[2]]); const w = norm([-b.d[2], 0, b.d[0]]); return dot(w, s.f) > 0 ? mul(w, -1) : w; };
  const barRoll = (g, i) => {
    const s = g.s, b = touch(g); if (!b || b.up < .16) return; const w = away(s, b), k = dot(s.f, w); s.p[0] = b.q[0] + w[0] * (BODY + .01); s.p[2] = b.q[2] + w[2] * (BODY + .01); s.p[1] = high(g.W, s.p[0], s.p[2]); if (k >= 0) return;
    let t = add(s.f, w, -k); if (len(t) < .25) { const side = [w[2], 0, -w[0]], z = dot(t, side) - (i.x || 0) * dot(cross(s.f, [0, 1, 0]), side) * -1; t = mul(side, z < 0 ? -1 : 1); }
    if (-k * s.sp > 3) say(g, 'bump', { v: -k * s.sp }); s.f = norm(flat(add(norm(t), w, .12), s.n)); s.sp = max(2.5, s.sp * (1 + k * .45));
  };
  // The gnome is wider than a dot: is a wall within shoulder reach? Gives the way out of it.
  const shoulder = (g, step) => { const p = g.s.p; let x = 0, z = 0; for (let a = 0; a < 8; a++) { const c = cos(a * PI / 4), d = sin(a * PI / 4); if (high(g.W, p[0] + c * BODY, p[2] + d * BODY) > p[1] + step) { x -= c; z -= d; } } return x || z ? norm([x, 0, z]) : null; };

  const wallHit = (g, old) => { const s = g.s, y = s.p[1]; let nx = 0, nz = 0; for (let i = 0; i < 12; i++) { const a = i * PI / 6; if (high(g.W, old[0] + sin(a) * .45, old[2] + cos(a) * .45) > y + .3) { nx -= sin(a); nz -= cos(a); } } if (!nx && !nz) { nx = -s.v[0]; nz = -s.v[2]; } return norm([nx, 0, nz]); };
  const wobble = (g, dt, push, hard) => { const s = g.s, k = 1 - stat(g, 3) * .28; s.bv += (s.bal * (2.6 + hard * .55) * k + (Math.random() - .5) * 5 * k + push * 6.2) * dt; s.bv *= 1 - 1.1 * dt; s.bal += s.bv * dt; return abs(s.bal) >= 1; };

  S.step = (g, i) => {
    const s = g.s, W = g.W, dt = S.STEP, was = g.old; g.t += dt; s.t += dt; g.in = i; if (!g.free) g.left -= dt;
    const hit = k => i[k] && !was[k], up = k => !i[k] && was[k]; if (hit('link')) s.linkT = g.t; if (hit('grind')) s.grindT = g.t; if (hit('flip')) s.flipT = g.t; if (hit('special')) s.specT = g.t;
    if (g.special >= 1) { s.fullT = (s.fullT || 0) + dt; if (s.fullT > 25 && !g.combo) { g.special = .35; s.fullT = 0; } } else { s.fullT = 0; }
    const full = g.special >= 1, asked = g.t - (s.specT ?? -9) < .24; let wantSpec = full && asked; const wk = way(i); if (wk) { s.wayK = wk; s.wayT = g.t; } if (s.still > g.t && abs(i.x) < .2 && abs(i.y) < .2) s.still = -9; if (s.boost) s.boost = max(0, s.boost - dt);

    if (s.mode === 'roll') {
      const n = s.n, steep = n[1] < .8; if (hit('ollie')) { s.load = 0; s.crouch = 1; } if (i.ollie) s.load = min(1, s.load + dt * 2.2); else s.crouch = 0;
      s.back = i.y < -.5 && !s.manual ? (s.back || 0) + dt : 0;
      // steer, push, brake, roll down slopes
      const rate = (i.ollie ? 2.5 : 2.9) * (s.sp < 3 ? 1.25 : 1) * (s.manual ? .75 : 1) * (steep ? .55 : 1); s.f = norm(flat(turn(s.f, n, -i.x * rate * dt), n)); s.lean = i.x;
      const top = (i.ollie ? 12.6 : 10) + stat(g, 0) * 1.6 + (s.boost > 0 ? 4 : 0); if (s.manual) s.sp -= s.sp * .16 * dt; else if (s.back > .16) s.sp = max(0, s.sp - 15 * dt); else if (!steep && s.sp < top) s.sp = min(top, s.sp + (s.boost > 0 ? 22 : s.sp < 5 ? 14 : 8.5) * dt); else if (s.sp > top) s.sp -= (s.sp - top) * .55 * dt;
      s.pushing = !s.manual && !steep && !i.ollie && s.sp < top - .4 && s.back === 0;
      const gt = flat([0, -(steep ? G_ROLL * (s.f[1] > 0 ? .62 : .8) : G_ROLL * .55), 0], n); if (n[1] < .995) { const v = add(mul(s.f, s.sp), gt, dt), l = len(v); if (l > .02) { const d = mul(v, 1 / l); if (dot(d, s.f) < 0) { s.stance *= -1; } s.f = d; s.sp = l; } }
      if (n[1] < .5) { s.steepT = g.t; s.steepO = norm([-n[0], 0, -n[2]]); }
      // Flip, Grab or Stunt on the ground hops into the trick by itself.
      const p5 = wantSpec && [1, 5].includes(pick(g, i)), hop = !i.ollie && !up('ollie') && s.t > .05 && (hit('flip') || hit('grab') || asked && (!full || p5));
      if (hop) { s.load = asked ? .95 : .4; pop(g); if (g.t - s.steepT < .1 && s.steepO) toVert(g, i); }
      else if (up('ollie')) { pop(g); if (g.t - s.steepT < .1 && s.steepO) toVert(g, i); }
      else {
        const old = s.p.slice(), v = mul(s.f, s.sp); s.p = add(s.p, v, dt); const H = high(W, s.p[0], s.p[2]);
        const flatOn = n[1] > .95, wide = flatOn && H - s.p[1] <= .3 && shoulder(g, .5); if (wide && dot(v, wide) >= 0) s.p = add(s.p, wide, dt * 2); if (H - s.p[1] > .3 || wide && dot(v, wide) < 0) { s.p = old; s.v = v; const w = wallHit(g, old), k = dot(v, w); if (k < 0) { const o = flat(add(v, w, -k * 1.25), n), l = len(o); if (-k > 3) say(g, 'bump', { v: -k }); if (l < 1.2) { s.f = norm(flat(w, n)); s.sp = 1.6; } else { s.f = mul(o, 1 / l); s.sp = max(1.6, l * (1 + k / (s.sp + .1) * .45)); } } else s.p = add(old, w, .02); s.p[1] = high(W, s.p[0], s.p[2]); }
        else { const m = slope(W, s.p[0], s.p[2]), sep = dot(v, m); if (sep > 1.1 || s.p[1] - H > .22) { const vert = g.t - s.steepT < .12 && s.f[1] > .5; if (s.p[1] < H) s.p[1] = H; s.p[1] += .01; lift(g); s.coy = g.t; if (vert) toVert(g, i); }
          else { s.p[1] = H; s.n = m; s.f = norm(flat(s.f, m)); s.up = m; if (m[1] > .97 && s.sp > 2 && (!s.safeT || g.t - s.safeT > .6)) { s.safeT = g.t; s.safe = [s.p[0], H, s.p[2], s.f[0], s.f[2]]; } } }
        if (s.mode === 'roll') barRoll(g, i);
      }
      if (s.mode === 'roll') {
        if (s.manual) { s.manT += dt; more(g, dt * (s.manKind === 2 ? 700 : 260)); if (wobble(g, dt, s.still > g.t ? 0 : -i.y, s.manT + (g.combo ? g.combo.n * .22 : 0))) bail(g, 'balance'); else if (s.sp < 1.8) { s.manual = false; s.wait = .1; s.landT = g.t; } }
        else { if (g.t - (s.linkT ?? -9) < .3) link(g); else if (i.link && s.rev && s.n[1] > .95 && s.sp > 2 && g.t - s.revAt > .3) manual(g); if (wantSpec && s.n[1] > .9 && s.sp > 2 && !s.manual) { s.specT = -9; manual(g, true); } if (!s.manual && g.combo && g.t - s.landT > s.wait) { s.rev = false; bank(g); } if (!g.combo) s.rev = false; }
      }
    } else if (s.mode === 'air') {
      if (i.ollie && !s.vert) s.load = min(.35, s.load + dt); if (g.t - (s.coy ?? -9) < .16 && up('ollie')) { s.coy = -9; pop(g); } else if (up('ollie')) s.load = 0;
      const old = s.p.slice(), grav = s.vert ? G_VERT : G_AIR; s.v[1] -= grav * dt; s.v[1] = max(s.v[1], -26);
      const spin = (s.still > g.t ? 0 : -i.x) * (s.vert ? 5.4 : 5.9) * (1 + stat(g, 2) * .22) * (s.grab ? 1.08 : 1); s.sr = (s.sr || 0) + (spin - (s.sr || 0)) * min(1, dt * 12); s.f = turn(s.f, s.up, s.sr * dt); s.spin += s.sr * dt;
      if (s.vert) { const o = s.vert.o; s.up = norm(add(s.up, norm([-o[0], .25, -o[2]]), dt * 6)); }
      else s.up = norm(add(s.up, [0, 1, 0], dt * 4.5));
      // Help line the board up for landing when the player lets go.
      if ((abs(i.x) < .2 || s.still > g.t) && s.v[1] < 1) { const d = norm(flat(s.v, s.up)); if (len(flat(s.v, s.up)) > 1) { let k = dot(s.f, d) < 0 ? mul(d, -1) : d, a = Math.atan2(dot(cross(s.f, k), s.up), dot(s.f, k)); if (abs(a) < 1.3) s.f = turn(s.f, s.up, clamp(a, -4 * dt, 4 * dt)); } }
      s.f = norm(flat(s.f, s.up));
      s.p = add(s.p, s.v, dt); if (s.vert && s.vert.pool) hug(s);
      if (s.p[1] > s.air.top) s.air.top = s.p[1];
      // tricks
      if (s.flip) { s.flip.t += dt; if (s.flip.t >= s.flip.d) s.flip = null; } if (s.grab) { s.grab.t += dt; if (s.grab.on) { more(g, dt * 420); if (!i.grab && s.grab.t > .16) { s.grab.on = false; s.grab.t = 0; } } else if (s.grab.t > .14) s.grab = null; }
      const free = !s.flip && !s.grab, buf = k => g.t - (s[k] ?? -9) < .22, k = pick(g, i), lock = () => { s.still = g.t + .24; };
      if (asked && free) {
        const q = wantSpec && near(g, 1.3), P = wantSpec && S.POWER[k]; s.specT = -9;
        if (q && s.v[1] < 3) grind(g, q, true);
        else if (P && !s.rocket && k === 1) { s.rocket = true; s.vert = null; s.v[1] = max(s.v[1], 0) + 9; const h = hypot(s.v[0], s.v[2]) || 1, w = max(h, 9) / h; s.v[0] *= w; s.v[2] *= w; s.v[1] = min(s.v[1], 13); trick(g, P[0], P[1], { special: true }); say(g, 'rocket'); lock(); }
        else if (P && k === 5) { s.bomb = true; s.vert = null; s.v = [s.v[0] * .5, -24, s.v[2] * .5]; trick(g, P[0], P[1], { special: true }); say(g, 'dive'); lock(); }
        else if (wantSpec) { const A = g.G.air; s.flip = { i: 9, t: 0, d: .95, n: 1 }; trick(g, A[0], A[1], { special: true }); say(g, 'flip', { special: true }); lock(); }
        else { const T = S.STUNTS[k]; s.flip = { i: k, t: 0, d: T[2], n: 1, stunt: true }; trick(g, T[0], T[1], { stunt: true }); say(g, 'flip', { stunt: true }); lock(); }
      }
      else if (free && buf('flipT')) { s.flipT = -9; const T = S.FLIPS[k]; s.flip = { i: k, t: 0, d: T[2], n: 1, name: T[0], pts: T[1] }; trick(g, T[0], T[1]); say(g, 'flip', {}); lock(); }
      else if (s.flip && s.flip.name && s.flip.n < 3 && hit('flip') && s.flip.t > .06) { // again while it spins: double, then triple
        const f = s.flip, c = g.combo; f.n++; f.d += T2; s.flipT = -9; if (c) { more(g, f.pts); c.list[c.list.length - 1] = `${f.n === 2 ? 'Double' : 'Triple'} ${f.name}`; } say(g, 'flip', { again: f.n });
      }
      else if (i.grab && (free && (!was.grab || s.t < .1) || s.grab && s.grab.on && s.grab.t > .3 && wk && wk !== s.grab.i)) { const T = S.GRABS[k]; s.grab = { i: k, t: 0, on: true }; trick(g, T[0], T[1]); say(g, 'grab', {}); lock(); } // a new direction changes the grab
      if (s.mode === 'air' && (i.grind || buf('grindT')) && !(s.flip && s.flip.t < s.flip.d * .6) && s.t > .04 && (s.v[1] < 3.5 || s.vert && s.t < .3)) { const q = near(g, 1.05); if (q) { s.grindT = -9; grind(g, q); } }
      if (s.mode === 'air') barAir(g);
      if (s.mode === 'air' && !s.vert && s.v[1] < 6) { const w = shoulder(g, .62), k = w && dot(s.v, w); if (w) { s.p = add(s.p, w, dt * 4); if (k < 0) { if (s.v[1] < 0) { s.v = add(s.v, w, -k * 1.25); if (-k > 3) say(g, 'bump', { v: -k }); } else s.p = add(s.p, w, -k * dt); } } }
      if (s.mode === 'air') {
        const H = high(W, s.p[0], s.p[2]); if (s.p[1] <= H) { const rise = H - old[1]; if (rise > .32 && H - s.p[1] > .2) { if (rise < .6 && s.v[1] > -7) { s.p[1] = H; land(g, H); } else { const w = wallHit(g, old), k = dot(s.v, w); s.p = [old[0], s.p[1], old[2]]; if (k < 0) { s.v = add(s.v, w, -k * 1.3); if (-k > 3) say(g, 'bump', { v: -k }); } else s.p = add(s.p, w, .03); const B = high(W, s.p[0], s.p[2]); if (s.p[1] <= B) land(g, B); } } else land(g, H); }
      }
    } else if (s.mode === 'grind') {
      if (i.ollie) s.load = min(1, s.load + dt * 2.6); s.u += s.dir * s.sp * dt; s.gone += s.sp * dt; g.ground += s.sp * dt; goal(g, 'grind', g.ground);
      const r = s.rail, q = spot(r, r.loop ? s.u : clamp(s.u, 0, r.len)), d = mul(q.d, s.dir); s.sp = clamp(s.sp - d[1] * 13 * dt, 4.5, 16); s.p = q.p; s.f = norm(d); s.up = norm(flat([0, 1, 0], s.f)); s.n = s.up; s.v = mul(d, s.sp); more(g, dt * (s.kind.special ? 800 : 300));
      if (wobble(g, dt, s.still > g.t ? 0 : i.x, s.t * .9 + (g.combo ? g.combo.n * .2 : 0))) { s.p[1] += .05; bail(g, 'balance'); }
      else if (up('ollie')) pop(g); else if (!r.loop && (s.u <= 0 || s.u >= r.len)) { lift(g); s.v[1] += 2.4; s.railT = g.t; s.coy = g.t; s.p[1] += .04; }
    } else if (s.mode === 'bail') {
      const old = s.p.slice(); s.v[1] -= G_AIR * dt; s.p = add(s.p, s.v, dt); let H = high(W, s.p[0], s.p[2]); if (H > old[1] + .5) { s.p = [old[0], s.p[1], old[2]]; s.v[0] *= -.4; s.v[2] *= -.4; H = high(W, s.p[0], s.p[2]); } if (s.p[1] <= H) { s.p[1] = H; if (s.v[1] < -4) say(g, 'thud', { v: -s.v[1] }); s.v[1] = s.v[1] < -3 ? -s.v[1] * .32 : 0; const n = slope(W, s.p[0], s.p[2]), k = 1 - 2.6 * dt; s.v[0] = s.v[0] * k + n[0] * 8 * dt; s.v[2] = s.v[2] * k + n[2] * 8 * dt; }
      if (s.t > 1.45 || s.t > .7 && hit('ollie')) { const n = slope(W, s.p[0], s.p[2]); if (n[1] < .95 || s.p[1] - H > .2) { s.p = s.safe.slice(0, 3); s.f = [s.safe[3], 0, s.safe[4]]; } else { const v = [s.v[0], 0, s.v[2]]; s.f = len(v) > .3 ? norm(v) : norm([s.f[0] || .01, 0, s.f[2]]); } if (high(W, s.p[0] + s.f[0] * 1.2, s.p[2] + s.f[2] * 1.2) > s.p[1] + .5) s.f = mul(s.f, -1); s.n = s.up = [0, 1, 0]; s.sp = 3; s.v = mul(s.f, 3); s.mode = 'roll'; s.t = 0; s.landT = g.t; s.wait = 0; s.load = 0; s.squash = 0; s.linkT = s.grindT = s.flipT = s.specT = -9; say(g, 'up'); }
    }
    // things to collect and smash
    const c = [s.p[0] + s.up[0] * .7, s.p[1] + s.up[1] * .7, s.p[2] + s.up[2] * .7];
    g.L.letters.forEach((q, k) => { if (!g.letters[k] && hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) < 1.55) { g.letters[k] = true; say(g, 'letter', { k }); if (g.letters.every(Boolean)) g.done |= 4; } });
    if (!g.prize && hypot(g.L.prize[0] - c[0], g.L.prize[1] - c[1], g.L.prize[2] - c[2]) < 1.65) { g.prize = true; g.done |= 16; say(g, 'prize'); }
    g.L.break.forEach((q, k) => { if (!g.broken[k] && hypot(q[0] - s.p[0], q[1] - s.p[2]) < 1.15 && s.p[1] < 1.6) smash(g, k, s.v[0] ? s.v : mul(s.f, s.sp)); });
    if (s.gapGot && !g.combo) s.gapGot = null; if (s.gapGot) for (const q of s.gapGot) goal(g, 'gap', q);
    if (g.score >= g.L.goals.score) g.done |= 1; if (g.score >= g.L.goals.high) g.done |= 2;
    if (!g.free && g.left <= 0 && (!g.combo && s.mode !== 'air' || g.left < -20)) { bank(g); g.over = true; }
    for (const k of ['ollie', 'flip', 'grab', 'grind', 'link', 'special']) was[k] = i[k];
  };
  // Off the top of a ramp: go straight up and come back down it, unless forward is held.
  const toVert = (g, i) => { const s = g.s, o = s.steepO, k = s.v[0] * o[0] + s.v[2] * o[2]; if (i.y > .5) { const a = 2.6 - k; s.v[0] += o[0] * a; s.v[2] += o[2] * a; return; } s.v[0] -= o[0] * k; s.v[2] -= o[2] * k; s.vert = { o }; for (const p of g.W.pools) { const [a, b] = local(p, s.p[0], s.p[2]); if (abs(a) < p.w / 2 + .5 && abs(b) < p.d / 2 + .5) s.vert.pool = p; } if (s.vert.pool) hug(s); else { s.p[0] -= o[0] * .14; s.p[2] -= o[2] * .14; } };
  // Over a pool, follow the curve of the edge.
  const hug = s => { const p = s.vert.pool, f = (x, z) => { const [a, b] = local(p, x, z); return edge(p, a, b); }, e = .05, x = s.p[0], z = s.p[2], d = f(x, z), g = norm([f(x + e, z) - f(x - e, z), 0, f(x, z + e) - f(x, z - e)]); s.p[0] += g[0] * (.14 - d); s.p[2] += g[2] * (.14 - d); const h = hypot(s.v[0], s.v[2]), k = dot(s.v, g); let t = [s.v[0] - g[0] * k, 0, s.v[2] - g[2] * k]; const l = len(t); if (l > .01) { s.v[0] = t[0] / l * h; s.v[2] = t[2] / l * h; } s.vert.o = mul(g, -1); };
  if (typeof module !== 'undefined') module.exports = Sim;
}
