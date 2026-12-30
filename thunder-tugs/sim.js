// Thunder Tugs: the rules. No drawing here, so tests can play whole battles without a screen.
// Headings: 0 faces +z, and forward is (sin yaw, cos yaw). Distances are metres, times are seconds.
const Sim = (() => {
  const HALF = 320, CELL = 10, N = 64, STEP = 1 / 30, GRAV = 17, FLY = 88, RING = 38, LIMIT = 480, GOAL = 100;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
  const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // size: length, beam, deck height, cabin height. guns: [z, y, facing (0 bow, 1 stern), barrels, half arc].
  // fish: torpedoes per launch, damage, reload. skill: the boat's own trick.
  const TYPES = {
    mabel: { name: 'Mabel', role: 'Harbour tug', about: 'Tough, friendly and good at everything. A burst of full steam gets her out of trouble.', price: 0, hp: 5000, dmg: 105, reload: 4.6, range: 235, swing: .8, spread: 1, speed: 15, acc: 3.4, turn: .42, view: 215, size: [18, 7, 2.6, 8], guns: [[5.4, 2.9, 0, 2, 2.4], [-6.3, 2.5, 1, 2, 2.4]], fish: [2, 700, 24], skill: 'steam' },
    skip: { name: 'Skipjack', role: 'Pilot cutter', about: 'Fast, small and hard to spot. Lay fog, slip in close and let the torpedoes go.', price: 500, hp: 3600, dmg: 80, reload: 3.1, range: 205, swing: 1.3, spread: 1, speed: 21, acc: 5.5, turn: .6, view: 240, size: [16, 4.8, 2, 6], guns: [[4.6, 2.3, 0, 2, 2.5], [-5.4, 2, 1, 1, 2.5]], fish: [4, 760, 21], skill: 'fog' },
    lady: { name: 'Lady Lantern', role: 'Lightship', about: 'Hits from far away. Her lamp shows every enemy on the map for a while.', price: 1400, hp: 4300, dmg: 215, reload: 7.4, range: 300, swing: .45, spread: .62, speed: 12.5, acc: 2.6, turn: .34, view: 250, size: [24, 6.6, 2.5, 7], guns: [[8, 2.9, 0, 2, 2.35], [-8.6, 2.6, 1, 2, 2.35]], fish: null, skill: 'lamp' },
    grizzle: { name: 'Grizzle', role: 'Icebreaker', about: 'A steel wall that floats. Brace the bow, then ram whatever is in the way.', price: 2400, hp: 8200, dmg: 150, reload: 7, range: 230, swing: .42, spread: 1.15, speed: 12, acc: 2.2, turn: .3, view: 200, size: [27, 9.4, 3.2, 9], guns: [[8.6, 3.5, 0, 3, 2.35], [-9.6, 3.2, 1, 3, 2.35]], fish: null, skill: 'brace' },
    duchess: { name: 'The Duchess', role: 'Paddle steamer', about: 'Four turrets and twice the noise. Turn side-on and ring for rapid fire.', price: 3800, hp: 6200, dmg: 115, reload: 5.8, range: 250, swing: .6, spread: 1, speed: 14, acc: 2.8, turn: .36, view: 215, size: [31, 8.2, 2.4, 8], guns: [[12, 2.7, 0, 2, 2.4], [8.2, 4.4, 0, 2, 2.4], [-8.8, 4.4, 1, 2, 2.4], [-12.6, 2.7, 1, 2, 2.4]], fish: [2, 700, 28], skill: 'rapid' },
    pickle: { name: 'Old Pickle', role: 'Submarine', about: 'Dive, creep in and let the torpedoes go. Watch out for depth charges.', price: 3000, hp: 2700, dmg: 120, reload: 4.4, range: 190, swing: 1, spread: 1, speed: 16, acc: 3.6, turn: .5, view: 215, size: [20, 4.8, 1.5, 4.6], guns: [[5.6, 1.9, 0, 1, 2.5]], fish: [3, 780, 17], skill: 'dive' },
    pancake: { name: 'Pancake', role: 'Aircraft carrier', about: 'Sends wind-up bombers far past gun range. Stay well back, because she is slow.', price: 5200, hp: 6000, dmg: 80, reload: 4.6, range: 190, swing: .8, spread: 1.1, speed: 11.5, acc: 2, turn: .28, view: 240, size: [37, 9.6, 3.2, 10], guns: [[14.6, 3.5, 0, 2, 2.3], [-15, 3.3, 1, 2, 2.3]], fish: null, wing: [4, 520, 21], skill: 'wave' },
    whelk: { name: 'The Iron Whelk', role: 'Boss', boss: true, hp: 20000, dmg: 135, reload: 7.4, range: 245, swing: .4, spread: 1.2, speed: 9, acc: 1.5, turn: .2, view: 230, size: [38, 12, 3.6, 11], guns: [[13, 4, 0, 3, 2.3], [-9, 5.4, 1, 2, 2.3], [-14, 3.8, 1, 3, 2.3]], fish: null, skill: 'brace' },
    king: { name: 'The Barnacle King', role: 'Boss', boss: true, hp: 38000, dmg: 150, reload: 7.4, range: 265, swing: .4, spread: 1.1, speed: 8.5, acc: 1.4, turn: .18, view: 250, size: [48, 14.5, 4.2, 14], guns: [[17.5, 4.6, 0, 3, 2.3], [11.5, 6.6, 0, 2, 2.3], [-12.5, 6.4, 1, 2, 2.3], [-18.5, 4.4, 1, 3, 2.3]], fish: [3, 700, 26], skill: 'rapid' },
    milk: { name: 'Milk boat', role: 'Cargo', cargo: true, hp: 9500, dmg: 0, reload: 9, range: 0, swing: 1, spread: 1, speed: 8, acc: 1.6, turn: .3, view: 150, size: [24, 7.6, 2.2, 6], guns: [], fish: null, skill: null },
  };
  // name, what it does, how long it lasts, how long until it is ready again
  const SKILLS = { dive: ['Dive', 'Hide underwater. Press again to come up', 16, 30], wave: ['Second wave', 'Planes are ready again at once', 1, 46], steam: ['Full steam', 'Much faster for a while', 9, 32], fog: ['Fog', 'Hide behind a bank of fog', 6, 38], lamp: ['Big lamp', 'Shows every enemy', 14, 42], brace: ['Brace', 'Less damage, harder rams', 9, 36], rapid: ['Rapid fire', 'Reload twice as fast', 9, 38] };
  const FIX = [7, 40];
  const UPS = { gun: ['Cannons', 'More damage, quicker reload'], hull: ['Hull', 'Takes more hits'], engine: ['Engine', 'Faster, turns harder'] }, TOP = 5;
  const upCost = l => 200 + l * 200;
  const tune = (id, u = {}) => {
    const t = TYPES[id], g = u.gun | 0, h = u.hull | 0, e = u.engine | 0;
    return { ...t, id, dmg: t.dmg * (1 + g * .05), reload: t.reload * (1 - g * .025), hp: Math.round(t.hp * 1.3 * (1 + h * .08)), speed: t.speed * (1 + e * .035), acc: t.acc * (1 + e * .05), turn: t.turn * (1 + e * .04), fish: t.fish && [t.fish[0], t.fish[1] * (1 + g * .04), t.fish[2]], wing: t.wing && [t.wing[0], t.wing[1] * (1 + g * .05), t.wing[2]] };
  };

  // Islands are heaps of round hills: x, z, radius, height. Every map is the same turned halfway round, so both sides get a fair start.
  const MAPS = {
    haven: { name: 'Gullhaven', seed: 4, hills: [[95, 40, 44, 24], [128, 66, 34, 15], [-80, 110, 36, 18], [-190, 50, 46, 30], [-215, 84, 30, 14], [30, 165, 28, 10], [215, 160, 40, 22]], bells: [[0, 0], [22, 108], [-22, -108]] },
    sands: { name: 'Sandbar Sound', seed: 9, hills: [[72, 88, 42, 11], [108, 66, 26, 6], [-128, 62, 36, 12], [218, 40, 34, 9], [-38, 175, 30, 7], [-235, 165, 40, 16], [175, 190, 32, 10], [0, 62, 14, 4]], bells: [[0, 0], [150, 130], [-150, -130]] },
    narrows: { name: 'Foghorn Narrows', seed: 15, hills: [[60, 30, 38, 34], [92, 8, 34, 26], [-55, 70, 32, 28], [-88, 95, 38, 36], [185, 85, 48, 40], [-200, 25, 42, 32], [35, 135, 30, 24], [-190, 190, 40, 30], [130, 200, 28, 18]], bells: [[0, 0], [98, 138], [-98, -138]] },
    night: { name: 'Lantern Bay', seed: 22, hills: [[-70, 20, 40, 22], [-100, 48, 34, 16], [110, 90, 42, 26], [205, 30, 34, 18], [0, 120, 30, 14], [-210, 120, 48, 30], [-20, 215, 26, 9]], bells: [[0, 0], [150, -80], [-150, 80]] },
  };
  // us and them: boats beside you and against you. lvl: how upgraded they are. aim: how far off their shots are (lower is sharper).
  const BATTLES = [
    { name: 'Morning Muster', map: 'haven', mode: 'fleet', us: ['mabel', 'skip'], them: ['skip', 'mabel', 'mabel'], lvl: -5, aim: 3.4, goal: ['dmg', 1200], tip: 'Aim ahead of moving boats. The gold ring shows where your shells will meet them.' },
    { name: 'Ring the Bells', map: 'haven', mode: 'bells', us: ['mabel', 'skip', 'lady'], them: ['mabel', 'skip', 'mabel'], lvl: -3, aim: 2.2, goal: ['bells', 2], tip: 'Sail inside a bell ring to take it. Holding more bells than they do wins the battle.' },
    { name: 'Shifting Sands', map: 'sands', mode: 'fleet', us: ['mabel', 'grizzle', 'skip', 'lady'], them: ['mabel', 'mabel', 'skip', 'lady', 'skip'], lvl: -3, aim: 3, goal: ['kills', 2], tip: 'Point your bow at big guns and their shells glance off. Side-on, you fire more but get hurt more.' },
    { name: 'The Milk Run', map: 'narrows', mode: 'convoy', us: ['mabel', 'skip', 'grizzle'], them: ['skip', 'mabel', 'skip', 'mabel', 'lady'], lvl: -1, aim: 1.8, goal: ['cargo', 2], tip: 'Get the milk boats to the far harbour. Stay close and keep the raiders off them.' },
    { name: 'The Iron Whelk', map: 'sands', mode: 'boss', us: ['mabel', 'lady', 'grizzle', 'skip'], them: ['whelk', 'skip', 'mabel', 'mabel'], lvl: 0, aim: 1.6, goal: ['dmg', 4000], tip: 'Sink the Whelk to win. Hit its middle from the side to reach the boiler.' },
    { name: 'Bells at Midnight', map: 'night', mode: 'bells', us: ['mabel', 'skip', 'grizzle', 'lady'], them: ['mabel', 'skip', 'pickle', 'lady'], lvl: 0, aim: 2, goal: ['bells', 2], tip: 'A submarine is about! Get close when she dives and your crew will roll depth charges.' },
    { name: 'Fogbound', map: 'narrows', mode: 'fleet', us: ['mabel', 'skip', 'grizzle', 'lady', 'duchess'], them: ['mabel', 'skip', 'grizzle', 'pickle', 'duchess', 'mabel'], lvl: 0, aim: 2.4, goal: ['kills', 2], tip: 'Islands stop shells. Peek out, fire, and slip back behind one to reload.' },
    { name: 'Lantern Convoy', map: 'night', mode: 'convoy', us: ['duchess', 'skip', 'grizzle', 'mabel'], them: ['skip', 'mabel', 'pickle', 'grizzle', 'lady', 'duchess'], lvl: 2, aim: 1.35, goal: ['cargo', 2], tip: 'Raiders come from both sides. Sink the fast ones first.' },
    { name: 'Three Bells', map: 'sands', mode: 'bells', us: ['mabel', 'skip', 'grizzle', 'lady', 'pancake'], them: ['duchess', 'skip', 'grizzle', 'pancake', 'mabel'], lvl: 2, aim: 1.4, goal: ['dmg', 5000], tip: 'They have a carrier. Keep turning to dodge her bombs, and hunt her down when you can.' },
    { name: 'The Barnacle King', map: 'night', mode: 'boss', us: ['duchess', 'grizzle', 'pancake', 'grizzle', 'pickle'], them: ['king', 'grizzle', 'pickle', 'pancake'], lvl: 5, aim: .85, goal: ['dmg', 6500], tip: 'He is slow to turn. Get round behind him and stay there.' },
  ];
  const PRIZE = i => 160 + i * 45, STAR = i => 90 + i * 25;

  const maps = {};
  const chart = id => {
    if (maps[id]) return maps[id];
    const m = MAPS[id], hills = [], bells = m.bells;
    m.hills.forEach(([x, z, r, h], i) => { const p = i * 1.7 + m.seed; hills.push({ x, z, r, h, p, s: 1 }); if (x || z) hills.push({ x: -x, z: -z, r, h, p, s: -1 }); });
    const high = (x, z) => {
      let y = -9;
      for (const b of hills) {
        const dx = (x - b.x) * b.s, dz = (z - b.z) * b.s, d2 = dx * dx + dz * dz; if (d2 > b.r * b.r * 2.6) continue;
        const a = Math.atan2(dz, dx), t = Math.sqrt(d2) / b.r * (1 + .07 * Math.sin(a * 3 + b.p) + .05 * Math.sin(a * 5 + b.p * 2.3)), lump = 1 + .16 * Math.sin(dx * .16 + b.p) * Math.cos(dz * .19 + b.p * 1.3);
        const h = t < 1 ? b.h * lump * Math.pow(1 - t * t, 1.25) + (1 - t) * 3 : -(t - 1) * b.r * .32; if (h > y) y = h;
      }
      return y;
    };
    const wall = new Uint8Array(N * N), at = i => (i + .5) * CELL - HALF;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let b = i < 2 || j < 2 || i > N - 3 || j > N - 3; for (let k = 0; k < 9 && !b; k++) b = high(at(i) + (k ? Math.cos(k * Math.PI / 4) * 11 : 0), at(j) + (k ? Math.sin(k * Math.PI / 4) * 11 : 0)) > -1.6; wall[j * N + i] = b ? 1 : 0; }
    // Close off pockets no boat can sail into, so nobody tries to.
    const seen = new Uint8Array(N * N), first = 4 * N + N / 2, Q = [first]; seen[first] = 1; for (let k = 0; k < Q.length; k++) for (const d of [1, -1, N, -N]) { const n = Q[k] + d; if (!wall[n] && !seen[n]) { seen[n] = 1; Q.push(n); } } for (let k = 0; k < N * N; k++) if (!seen[k]) wall[k] = 1;
    return maps[id] = { id, name: m.name, seed: m.seed, hills, bells, high, wall };
  };
  const cell = v => clamp(Math.floor((v + HALF) / CELL), 0, N - 1);
  const open = (m, ax, az, bx, bz) => { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 5) || 1; for (let i = 0; i <= n; i++) if (m.wall[cell(lerp(az, bz, i / n)) * N + cell(lerp(ax, bx, i / n))]) return false; return true; };
  // The way round the islands: a flood out from the goal over the sea chart, then walk downhill from the start.
  const DIR = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  const free = (m, x, z) => { let ci = cell(x), cj = cell(z); if (!m.wall[cj * N + ci]) return [ci, cj]; for (let r = 1; r < 14; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = ci + i, b = cj + j; if (a >= 0 && b >= 0 && a < N && b < N && !m.wall[b * N + a]) return [a, b]; } return [ci, cj]; };
  const route = (m, ax, az, bx, bz) => {
    if (open(m, ax, az, bx, bz)) return [bx, bz];
    const [si, sj] = free(m, ax, az); if (m.wall[cell(az) * N + cell(ax)]) { ax = (si + .5) * CELL - HALF; az = (sj + .5) * CELL - HALF; } const [gi, gj] = free(m, bx, bz), cost = new Float32Array(N * N).fill(1e9), from = new Int16Array(N * N).fill(-1), S = sj * N + si, Q = Array.from({ length: 160 }, () => []), h = (i, j) => Math.hypot(i - si, j - sj);
    const start = gj * N + gi; cost[start] = 0; Q[Math.min(159, h(gi, gj) | 0)].push(start);
    out: for (let q = 0; q < 160; q++) for (let k = 0; k < Q[q].length; k++) { const c = Q[q][k], i = c % N, j = c / N | 0; if (c === S) break out; for (const [dx, dy, w] of DIR) { const a = i + dx, b = j + dy; if (a < 0 || b < 0 || a >= N || b >= N) continue; const n = b * N + a, v = cost[c] + w; if (m.wall[n] || v >= cost[n] - .001) continue; cost[n] = v; from[n] = c; Q[Math.min(159, Math.max(q, v + h(a, b) | 0))].push(n); } }
    let c = S, best = null; const pt = c => [(c % N + .5) * CELL - HALF, ((c / N | 0) + .5) * CELL - HALF];
    for (let k = 0; k < 40 && c >= 0; k++) { const p = pt(c); if (!best || open(m, ax, az, p[0], p[1])) best = p; else if (k > 2) break; c = from[c]; }
    return best || [bx, bz];
  };

  let ids = 0;
  const boat = (id, team, x, z, yaw, u, B) => { const t = tune(id, u); return { id: ++ids, t, team, x, z, yaw, vx: 0, vz: 0, v: 0, thr: 0, want: 0, rud: 0, steer: 0, hp: t.hp, seen: team === 0, seenT: 0, hot: 0, salvo: 0, gap: 0, fish: 6, skill: 8, skillT: 0, fix: 0, fixT: 0, fire: 0, leak: 0, by: null, bump: 0, aim: [x + Math.sin(yaw) * 100, z + Math.cos(yaw) * 100], guns: t.guns.map(g => ({ g, a: g[2] ? Math.PI : 0, cd: 0, ok: false })), ai: { t: B.rand() * .5, off: B.rand() * 6.28, side: B.rand() < .5 ? 1 : -1, tgt: null, go: null, mark: null, err: [0, 0] }, dmg: 0, kills: 0, took: 0, hits: 0, shots: 0, bells: 0 }; };
  // Level for the other boats: below zero makes them weaker than a new boat.
  const levelled = l => l >= 0 ? { gun: l, hull: l, engine: l } : { gun: l * 1.3, hull: l * 1.2, engine: 0 };

  const start = (i, pick, up, seed = 1) => {
    const P = BATTLES[i], map = chart(P.map), B = { i, P, map, mode: P.mode, t: 0, left: P.mode === 'convoy' ? 420 : LIMIT, boats: [], shells: [], fishes: [], fogs: [], planes: [], bombs: [], barrels: [], ev: [], pts: [0, 0], over: null, rand: rng(seed * 7919 + i * 101), aimOff: P.aim, home: 0 };
    B.bells = P.mode === 'bells' ? map.bells.map(([x, z]) => ({ x, z, k: 0, own: -1 })) : [];
    const line = (list, team, z0) => list.forEach((id, k) => { const n = list.length, x = (k - (n - 1) / 2) * Math.min(52, 330 / n), s = team ? -1 : 1, p = free(map, x * s, z0), px = Math.abs(p[0] - cell(x * s)) > 1 ? (p[0] + .5) * CELL - HALF : x * s; B.boats.push(boat(id, team, px, (p[1] + .5) * CELL - HALF, team ? Math.PI : 0, team === 0 && k === (n >> 1) ? up : levelled(team ? P.lvl : Math.max(-1, P.lvl)), B)); });
    const us = P.us.slice(); us.splice(us.length + 1 >> 1, 0, pick); if (us[us.length >> 1] !== pick) { us.splice(us.indexOf(pick), 1); us.splice(us.length + 1 >> 1, 0, pick); }
    const them = P.them.slice(); if (P.mode === 'boss') them.splice(them.length >> 1, 0, them.shift());
    line(us, 0, -262); line(them, 1, 262); B.me = B.boats[us.length >> 1];
    if (P.mode === 'convoy') { [-24, 24].forEach((x, k) => { const b = boat('milk', 0, x, -205 - k * 22, 0, levelled(0), B); b.dock = [x * 1.6, 268]; B.boats.push(b); }); B.boats.filter(b => b.team).forEach((b, k) => { const s = k % 2 ? 1 : -1, p = free(map, s * (120 + k * 24), 60 + (k % 3) * 60); b.x = (p[0] + .5) * CELL - HALF; b.z = (p[1] + .5) * CELL - HALF; b.yaw = Math.PI; }); }
    B.boss = B.boats.find(b => b.t.boss) || null;
    return B;
  };

  const live = b => b.hp > 0, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // Where to aim so a shell (or a torpedo) meets a moving boat.
  const lead = (a, b, speed) => { let x = b.x, z = b.z; for (let i = 0; i < 4; i++) { const t = Math.hypot(x - a.x, z - a.z) / speed; x = b.x + b.vx * t; z = b.z + b.vz * t; } return [x, z]; };
  const FISH = 27, FISHR = 185;
  const cut = (f, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, k = clamp(((f.x - ax) * dx + (f.z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(ax + dx * k - f.x, az + dz * k - f.z) < f.r; };
  const sight = (B, a, b) => { const d = dist(a, b); if (d < 34) return true; for (const f of B.fogs) if (cut(f, a.x, a.z, b.x, b.z)) return false; const n = Math.ceil(d / 11); for (let i = 1; i < n; i++) if (B.map.high(lerp(a.x, b.x, i / n), lerp(a.z, b.z, i / n)) > 7) return false; return true; };
  // Will a shell get over the land in between?
  const clear = (B, a, b) => { const d = dist(a, b), t = d / FLY; for (let i = 1, n = Math.ceil(d / 9); i < n; i++) { const k = i / n; if (B.map.high(lerp(a.x, b.x, k), lerp(a.z, b.z, k)) > 2.4 + GRAV * t * t * k * (1 - k) / 2) return false; } return true; };
  const say = (B, k, o) => B.ev.push({ k, ...o });

  const hurt = (B, b, n, by, how) => {
    if (!live(b) || B.over) return; if (b.skillT > 0 && b.t.skill === 'brace') n *= .5;
    n = Math.min(n, b.hp); b.hp -= n; b.took += n; if (by) { by.dmg += n; b.by = by; }
    if (b.hp < .5) { b.hp = 0; b.fire = b.leak = 0; b.dead = B.t; if (by) by.kills++; if (B.mode === 'bells') B.pts[1 - b.team] += 7; say(B, 'sunk', { b, by, how }); }
  };
  const inside = (b, x, z, pad) => { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), dx = x - b.x, dz = z - b.z, lz = dx * s + dz * c, lx = dx * c - dz * s, [L, W] = b.t.size; return Math.abs(lz) < L / 2 + pad && Math.abs(lx) < W / 2 + pad ? [lx, lz] : null; };
  const launch = (B, b, x, z) => {
    if (!b.t.fish || b.fish > 0 || !live(b)) return false; const n = b.t.fish[0], a = Math.atan2(x - b.x, z - b.z); b.fish = b.t.fish[2]; b.hot = 3;
    for (let i = 0; i < n; i++) { const d = a + (i - (n - 1) / 2) * .055, o = b.t.size[1] / 2 + 2; B.fishes.push({ id: ++ids, by: b, team: b.team, x: b.x + Math.sin(a) * o + Math.cos(a) * (i - (n - 1) / 2) * 2, z: b.z + Math.cos(a) * o - Math.sin(a) * (i - (n - 1) / 2) * 2, yaw: d, go: 0, dmg: b.t.fish[1], seen: b.team === 0 }); }
    say(B, 'fish', { b }); return true;
  };
  const under = b => b.t.skill === 'dive' && b.skillT > 0 && b.hp > 0;
  // Planes take off one by one, fly to the target, bomb it and come home. With no target they scout ahead.
  const ALT = 17, PLANE = 44, sortie = (B, b, to, x, z) => { if (!b.t.wing || b.fish > 0 || !live(b)) return false; b.fish = b.t.wing[2]; for (let i = 0; i < b.t.wing[0]; i++) B.planes.push({ id: ++ids, by: b, team: b.team, wait: i * .55, x: b.x, y: 6, z: b.z, yaw: b.yaw, v: 14, to, at: [x, z], bomb: true, t: 0, off: (i - (b.t.wing[0] - 1) / 2) * 5, roll: 0 }); say(B, 'wing', { b }); return true; };
  const fly = (B, dt) => {
    for (const p of B.planes) {
      if (p.wait > 0) { p.wait -= dt; p.x = p.by.x; p.z = p.by.z; p.yaw = p.by.yaw; if (p.wait <= 0) { if (!live(p.by)) p.end = 1; else say(B, 'takeoff', { b: p.by, x: p.x, z: p.z }); } continue; }
      p.t += dt; p.v = Math.min(PLANE, p.v + 16 * dt); if (p.to && (!live(p.to) || p.to.home || under(p.to))) p.to = B.boats.find(o => o.team !== p.team && live(o) && o.seen && !o.home && !under(o) && Math.hypot(o.x - p.x, o.z - p.z) < 130) || null, p.bomb = p.bomb && !!p.to;
      const fall = Math.sqrt(2 * Math.max(4, p.y - 2) / GRAV), T = p.to; let gx, gz; if (p.bomb && T) { gx = T.x + T.vx * fall; gz = T.z + T.vz * fall; } else if (p.bomb) [gx, gz] = p.at; else { gx = p.by.x; gz = p.by.z; if (!live(p.by)) { gx = p.x * 3; gz = p.z * 3; } }
      const d = Math.hypot(gx - p.x, gz - p.z), side = p.bomb && d > 90 ? p.off / 40 : 0, e = p.t < .7 ? 0 : wrap(Math.atan2(gx - p.x, gz - p.z) + side - p.yaw), w = clamp(e * 2.2, -1.25, 1.25); p.yaw = wrap(p.yaw + w * dt); p.roll += (w - p.roll) * Math.min(1, dt * 5); p.x += Math.sin(p.yaw) * p.v * dt; p.z += Math.cos(p.yaw) * p.v * dt;
      const want = !p.bomb && d < 45 ? 7 : Math.max(ALT, B.map.high(p.x + Math.sin(p.yaw) * 45, p.z + Math.cos(p.yaw) * 45) + 11, B.map.high(p.x, p.z) + 9); p.y += clamp(want - p.y, -12 * dt, (p.t < 1.2 ? 9 : 22) * dt);
      if (p.bomb && T && d < PLANE * fall && d > 8 && Math.abs(e) < .16) { const r = () => (B.rand() + B.rand() - 1) * (p.team ? 3 + B.aimOff * 1.6 : 4.5), k = fall; B.bombs.push({ id: ++ids, by: p.by, team: p.team, x: p.x, y: p.y, z: p.z, vx: (gx + r() - p.x) / k, vz: (gz + r() - p.z) / k, vy: 0, dmg: p.by.t.wing[1] }); p.bomb = false; p.by.shots++; say(B, 'drop', { x: p.x, z: p.z, y: p.y, b: p.by }); }
      else if (p.bomb && !T && d < 25 || p.t > 24) p.bomb = false;
      if (!p.bomb && live(p.by) && d < 12 || p.t > 48 || Math.abs(p.x) > HALF * 1.6 || Math.abs(p.z) > HALF * 1.6) p.end = 1;
      if (B.tick % 6 === 0) for (const o of B.boats) if (o.team !== p.team && live(o) && !under(o) && !o.t.cargo && Math.hypot(o.x - p.x, o.z - p.z) < 78 && B.rand() < .3) { say(B, 'flak', { b: o, x: p.x + (B.rand() - .5) * 9, y: p.y + (B.rand() - .5) * 6, z: p.z + (B.rand() - .5) * 9 }); if (B.rand() < .075) { p.end = 1; say(B, 'downed', { x: p.x, y: p.y, z: p.z, p, b: o }); break; } }
    }
    B.planes = B.planes.filter(p => !p.end);
    for (const s of B.bombs) { s.vy -= GRAV * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; for (const b of B.boats) if (b.team !== s.team && live(b) && !under(b) && s.y < b.t.size[2] + 1.5 && inside(b, s.x, s.z, .8)) { s.end = 1; s.by.hits++; if (B.rand() < .3) b.fire = 11; say(B, 'hit', { b, by: s.by, x: s.x, y: Math.max(1, s.y), z: s.z, n: s.dmg, bomb: 1, core: false }); hurt(B, b, s.dmg, s.by, 'bomb'); break; } if (!s.end && s.y < Math.max(0, B.map.high(s.x, s.z))) { s.end = 1; say(B, s.y < .1 ? 'splash' : 'dirt', { x: s.x, y: s.y, z: s.z, by: s.by, big: 1 }); } }
    B.bombs = B.bombs.filter(s => !s.end);
    // Any boat close to a dived submarine rolls depth charges off the stern.
    for (const u of B.boats) if (under(u)) for (const o of B.boats) if (o.team !== u.team && live(o) && !under(o) && !o.t.cargo && !(o.drop > 0) && dist(o, u) < 32) { o.drop = 3.4; B.barrels.push({ id: ++ids, by: o, team: o.team, x: o.x - Math.sin(o.yaw) * o.t.size[0] * .5, z: o.z - Math.cos(o.yaw) * o.t.size[0] * .5, t: 1.3 }); say(B, 'roll', { b: o }); }
    for (const q of B.barrels) if ((q.t -= dt) <= 0) { say(B, 'blast', { x: q.x, z: q.z, by: q.by }); for (const u of B.boats) if (u.team !== q.team && under(u)) { const d = Math.hypot(u.x - q.x, u.z - q.z); if (d < 24) { const n = 560 * (1 - d / 34); say(B, 'hit', { b: u, by: q.by, x: u.x, y: 1, z: u.z, n, core: false, bomb: 1 }); hurt(B, u, n, q.by, 'depth charge'); } } } B.barrels = B.barrels.filter(q => q.t > 0);
  };
  const trick = (B, b) => { if (under(b)) { b.skillT = 0; say(B, 'surface', { b }); return true; } if (!b.t.skill || b.skill > 0 || !live(b)) return false; const [, , last, wait] = SKILLS[b.t.skill]; b.skillT = last; b.skill = wait; b.lay = 0; if (b.t.skill === 'dive') b.fire = 0; if (b.t.skill === 'wave') b.fish = 0; say(B, 'trick', { b }); return true; };
  const mend = (B, b) => { if (b.fix > 0 || !live(b) || (b.hp > b.t.hp - 1 && !b.fire && !b.leak)) return false; b.fixT = FIX[0]; b.fix = FIX[1]; b.fire = b.leak = 0; say(B, 'mend', { b }); return true; };

  const shoot = (B, b, G) => {
    const [z, y, , n] = G.g, s = Math.sin(b.yaw), c = Math.cos(b.yaw), a = b.yaw + G.a, gx = b.x + s * z, gz = b.z + c * z, far = Math.max(18, Math.min(b.t.range, Math.hypot(b.aim[0] - gx, b.aim[1] - gz))), R = () => (B.rand() + B.rand() + B.rand() - 1.5) / 1.5;
    G.cd = b.t.reload * (b.skillT > 0 && b.t.skill === 'rapid' ? .5 : 1); b.hot = 4;
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * .8, mx = gx + Math.sin(a) * 3 + Math.cos(a) * o, mz = gz + Math.cos(a) * 3 - Math.sin(a) * o, d = far - 3 + R() * far * .055 * b.t.spread, e = a + R() * .021 * b.t.spread, t = Math.max(.12, d / FLY);
      B.shells.push({ id: ++ids, by: b, team: b.team, x: mx, y: y + .5, z: mz, vx: Math.sin(e) * FLY, vz: Math.cos(e) * FLY, vy: (1.5 - y) / t + GRAV * t / 2, dmg: b.t.dmg }); b.shots++;
    }
    say(B, 'shot', { b, x: gx + Math.sin(a) * 4, y: y + .6, z: gz + Math.cos(a) * 4, a, n });
  };

  const think = (B, b, dt) => {
    const A = b.ai, m = B.map, foes = B.boats.filter(o => o.team !== b.team && live(o) && o.seen && !(b.team === 1 && B.t < 3)); A.t -= dt;
    if (A.t <= 0) {
      A.t = .45 + B.rand() * .3; let best = 1e9; const old = A.tgt; A.tgt = null;
      for (const f of foes) { let d = dist(b, f) * (.65 + .35 * f.hp / f.t.hp); if (f === old) d *= .8; if (under(f)) d = d * 3 + 200; if (f.t.cargo) d *= .75; if (b.team && f === B.me) d *= 1 + B.aimOff * .1; if (!clear(B, b, f)) d *= 1.7; if (d < best) { best = d; A.tgt = f; } }
      const k = b.team ? B.aimOff : 1.55; A.err = [(B.rand() - .5) * 13 * k, (B.rand() - .5) * 13 * k];
      let g = null; const T = A.tgt, d = T ? dist(b, T) - (b.t.id === 'grizzle' ? 0 : clamp(((b.vx - T.vx) * (T.x - b.x) + (b.vz - T.vz) * (T.z - b.z)) / (dist(b, T) || 1), 0, 40) * 1.7) : 0, near = b.t.id === 'skip' ? 95 : b.t.id === 'pickle' ? 80 : b.t.id === 'pancake' ? 250 : b.t.id === 'lady' ? 200 : b.t.id === 'grizzle' ? 105 : 140;
      if (b.dock) g = b.dock;
      else if (B.mode === 'bells') { let q = 1e9; B.bells.forEach((p, i) => { const mine = p.own === b.team, w = Math.hypot(p.x - b.x, p.z - b.z) + (mine ? 170 : 0) + B.boats.filter(o => o !== b && o.team === b.team && live(o) && o.ai.mark === p).length * 75; if (w < q) { q = w; A.mark = p; } }); if (!(T && d < near && Math.hypot(A.mark.x - b.x, A.mark.z - b.z) < 90)) g = [A.mark.x + Math.sin(A.off) * 17, A.mark.z + Math.cos(A.off) * 17]; }
      else if (B.mode === 'convoy' && !b.team) { const c = B.boats.filter(o => o.t.cargo && live(o) && !o.home), o = c[b.id % (c.length || 1)]; if (o && dist(b, o) > 85) g = [o.x + A.side * 34, o.z + 40]; }
      if (!g && T && (d < near * 1.15 || !b.t.guns.length) && clear(B, b, T)) { // Circle: show enough side to use every gun, no more.
        const to = Math.atan2(T.x - b.x, T.z - b.z), out = clamp((near - d) / near, -.6, 1); let a = to + A.side * (1.02 + out * .9); if (!open(m, b.x, b.z, b.x + Math.sin(a) * 55, b.z + Math.cos(a) * 55)) { A.side = -A.side; a = to + A.side * (1.02 + out * .9); } g = [b.x + Math.sin(a) * 60, b.z + Math.cos(a) * 60];
      }
      if (!g && T) g = [T.x, T.z];
      if (!g) { const s = b.team ? -1 : 1, near2 = B.boats.filter(o => o.team !== b.team && live(o)).sort((p, q) => dist(b, p) - dist(b, q))[0]; if (b.lost && B.t - b.lost.t < 25) g = [b.lost.x, b.lost.z]; else if (near2 && B.t > 45) g = [near2.x, near2.z]; else g = [b.x * .7, s * 40]; }
      if (T) b.lost = { x: T.x, z: T.z, t: B.t };
      A.go = route(m, b.x, b.z, clamp(g[0], -285, 285), clamp(g[1], -285, 285));
      if (b.fire && b.leak || b.hp < b.t.hp * .55) mend(B, b);
      if (T && b.t.skill && b.skill <= 0) { const K = b.t.skill; if (K === 'fog' ? b.hp < b.t.hp * .6 && d < 170 : K === 'steam' ? d > 260 || b.hp < b.t.hp * .35 : K === 'lamp' ? true : K === 'wave' ? b.fish > 9 : K === 'dive' ? !under(b) && (d < 200 && b.fish < 7 || b.hp < b.t.hp * .45) : d < b.t.range * .85) trick(B, b); }
      if (T && b.t.wing && b.fish <= 0 && !under(T) && B.t > 12) sortie(B, b, T, T.x, T.z);
      if (T && b.t.fish && b.fish <= 0 && d < FISHR * .72 && !T.home) { const p = lead(b, T, FISH), w = b.team ? B.aimOff * 7 : 9, x = p[0] + (B.rand() - .5) * w, z = p[1] + (B.rand() - .5) * w; if (open(m, b.x, b.z, lerp(b.x, x, .8), lerp(b.z, z, .8))) launch(B, b, x, z); }
    }
    let to = A.go ? Math.atan2(A.go[0] - b.x, A.go[1] - b.z) : b.yaw, thr = 1;
    for (const f of B.fishes) if (f.team !== b.team && f.seen) { const dx = b.x - f.x, dz = b.z - f.z, k = dx * Math.sin(f.yaw) + dz * Math.cos(f.yaw); if (k > 0 && k < 75 && Math.abs(dx * Math.cos(f.yaw) - dz * Math.sin(f.yaw)) < 16) { to = Math.abs(wrap(f.yaw - b.yaw)) < 1.57 ? f.yaw : f.yaw + Math.PI; } }
    for (const o of B.boats) if (o !== b && live(o) && dist(o, b) < (o.t.size[0] + b.t.size[0]) * .62 + 7) { const a = Math.atan2(o.x - b.x, o.z - b.z), w = wrap(a - b.yaw); if (Math.abs(w) < 1 && !(b.t.id === 'grizzle' && o.team !== b.team)) { to = a - Math.sign(w || 1) * 1.3; if (b.id > o.id) thr = .35; } }
    if (B.map.high(b.x + Math.sin(b.yaw) * (b.t.size[0] / 2 + 7), b.z + Math.cos(b.yaw) * (b.t.size[0] / 2 + 7)) > -1) A.stuck = 2.6; if (A.stuck > 0) { A.stuck -= dt; thr = -1; }
    if (b.home) thr = 0;
    if (B.mode === 'bells' && A.mark && !A.tgt && Math.hypot(A.mark.x - b.x, A.mark.z - b.z) < 22) thr = 0;
    const e = wrap(to - b.yaw); b.steer = clamp(e * 2.4, -1, 1) * (thr < 0 ? -1 : 1); b.want = Math.abs(e) > 1.6 && thr > 0 ? .7 : thr;
    const T = A.tgt; if (T && live(T) && !under(T)) { const p = lead(b, T, FLY); b.aim = [p[0] + A.err[0], p[1] + A.err[1]]; if (dist(b, T) < b.t.range * .97 && clear(B, b, T)) b.salvo = .1; }
  };

  const sail = (B, b, dt) => {
    const t = b.t, on = b.skillT > 0, max = t.speed * (on && t.skill === 'steam' ? 1.6 : 1) * (b.leak > 0 ? .6 : 1) * (under(b) ? .78 : 1), goal = b.want * max * (b.want < 0 ? .45 : 1), acc = t.acc * (on && t.skill === 'steam' ? 2.4 : 1) * (Math.sign(goal) !== Math.sign(b.v) || Math.abs(goal) < Math.abs(b.v) ? 1.5 : 1);
    b.v += clamp(goal - b.v, -acc * dt, acc * dt); b.rud += clamp(b.steer - b.rud, -2.2 * dt, 2.2 * dt);
    const s0 = Math.sin(b.yaw), c0 = Math.cos(b.yaw); b.yaw = wrap(b.yaw + b.rud * t.turn * clamp(b.v / t.speed * 1.5, -.7, 1) * dt); b.v *= 1 - Math.abs(b.rud) * .12 * dt;
    const k = 1 - Math.exp(-1.5 * dt), fx = Math.sin(b.yaw) * b.v, fz = Math.cos(b.yaw) * b.v; b.vx += (fx - b.vx) * k; b.vz += (fz - b.vz) * k; b.x += b.vx * dt; b.z += b.vz * dt;
    const R = HALF - 14; b.edge = Math.abs(b.x) > R - 6 || Math.abs(b.z) > R - 6; if (Math.abs(b.x) > R || Math.abs(b.z) > R) { b.x = clamp(b.x, -R, R); b.z = clamp(b.z, -R, R); b.v *= 1 - dt; }
    // Shallow water: push off the slope.
    b.ground = false; for (const e of [.46, 0, -.46]) { const x = b.x + s0 * t.size[0] * e, z = b.z + c0 * t.size[0] * e, h = B.map.high(x, z); if (h > -1.1) { const gx = B.map.high(x + 1.5, z) - B.map.high(x - 1.5, z), gz = B.map.high(x, z + 1.5) - B.map.high(x, z - 1.5), l = Math.hypot(gx, gz) || 1, p = Math.min(.9, (h + 1.1) * .5 + .05); b.x -= gx / l * p; b.z -= gz / l * p; b.v *= 1 - 2.6 * dt; b.vx *= 1 - 4 * dt; b.vz *= 1 - 4 * dt; if (!b.ground && Math.abs(b.v) > 4 && !(b.scrape > 0)) { b.scrape = 2; say(B, 'scrape', { b, x, z }); } b.ground = true; } }
  };
  const bumps = (B, dt) => {
    const L = B.boats; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; if (!live(a) || !live(b) || under(a) !== under(b)) continue; const ha = a.t.size[0] / 2 - a.t.size[1] / 2, hb = b.t.size[0] / 2 - b.t.size[1] / 2; if (dist(a, b) > ha + hb + a.t.size[1] / 2 + b.t.size[1] / 2) continue;
      let best = 1e9, px, pz, qx, qz; for (let u = -1; u <= 1.01; u += .25) { const x = a.x + Math.sin(a.yaw) * ha * u, z = a.z + Math.cos(a.yaw) * ha * u, s = Math.sin(b.yaw), c = Math.cos(b.yaw), k = clamp((x - b.x) * s + (z - b.z) * c, -hb, hb), X = b.x + s * k, Z = b.z + c * k, d = Math.hypot(x - X, z - Z); if (d < best) { best = d; px = x; pz = z; qx = X; qz = Z; } }
      const r = (a.t.size[1] + b.t.size[1]) / 2; if (best >= r) continue; const nx = (qx - px) / (best || 1), nz = (qz - pz) / (best || 1), ma = a.t.size[0] * a.t.size[1], mb = b.t.size[0] * b.t.size[1], o = r - best, hit = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      a.x -= nx * o * mb / (ma + mb); a.z -= nz * o * mb / (ma + mb); b.x += nx * o * ma / (ma + mb); b.z += nz * o * ma / (ma + mb);
      if (hit > 0) { const f = 1.1 * hit / (ma + mb); a.vx -= nx * f * mb; a.vz -= nz * f * mb; b.vx += nx * f * ma; b.vz += nz * f * ma; a.v *= .82; b.v *= .82; }
      if (a.team !== b.team && hit > 3 && a.bump <= 0 && b.bump <= 0) { a.bump = b.bump = 2; const w = (p, x, z) => { const front = Math.sin(p.yaw) * x + Math.cos(p.yaw) * z > .7; return (front ? 1.5 : .7) * (p.t.id === 'grizzle' ? 1.7 : 1) * (p.skillT > 0 && p.t.skill === 'brace' ? 1.7 : 1); }, wa = w(a, nx, nz), wb = w(b, -nx, -nz); say(B, 'ram', { a, b, x: (px + qx) / 2, z: (pz + qz) / 2 }); hurt(B, b, hit * 1.05 * Math.sqrt(ma) * 3 * wa, a, 'ram'); hurt(B, a, hit * 1.05 * Math.sqrt(mb) * 3 * wb / (wa > 2 ? 2 : 1), b, 'ram'); }
    }
  };

  const step = (B, inp) => {
    const dt = STEP; if (B.over) { B.t += dt; } else { B.t += dt; B.left -= dt; }
    const lamp = [0, 1].map(k => B.boats.some(b => b.team === k && live(b) && b.t.skill === 'lamp' && b.skillT > 0));
    B.tick = (B.tick | 0) + 1;
    if (B.tick % 5 === 1) for (const b of B.boats) { if (!live(b)) continue; let s = lamp[1 - b.team]; const deep = under(b), hide = deep ? .17 : b.t.id === 'skip' && b.hot <= 0 ? .62 : b.hot > 0 ? 1.15 : 1; if (!s) for (const o of B.boats) if (o.team !== b.team && live(o) && dist(o, b) < o.t.view * hide && sight(B, o, b)) { s = true; break; } if (!s && !deep) for (const p of B.planes) if (p.team !== b.team && p.wait <= 0 && Math.hypot(p.x - b.x, p.z - b.z) < 95) { s = true; break; } if (s) b.seenT = B.t + (deep ? .5 : 2.2); else if (deep) b.seenT = Math.min(b.seenT, B.t + .8); b.seen = B.t < b.seenT; }
    for (const b of B.boats) {
      if (!live(b)) continue; for (const k of ['fish', 'skill', 'skillT', 'fix', 'hot', 'gap', 'bump', 'scrape', 'salvo', 'drop']) if (b[k] > 0) b[k] -= dt;
      if (b === B.me && inp && !inp.auto) { b.want = inp.thr; b.steer = inp.steer; b.aim = inp.aim; if (inp.fire) b.salvo = .45; if (inp.fish) b.t.wing ? sortie(B, b, inp.mark || null, inp.fishAt[0], inp.fishAt[1]) : launch(B, b, inp.fishAt[0], inp.fishAt[1]); if (inp.trick) trick(B, b); if (inp.mend) mend(B, b); } else think(B, b, dt);
      sail(B, b, dt);
      if (b.fire > 0) { b.fire -= dt; hurt(B, b, b.t.hp * .006 * dt, b.by, 'fire'); } if (b.leak > 0) { b.leak -= dt; hurt(B, b, b.t.hp * .009 * dt, b.by, 'leak'); }
      if (!live(b)) continue; if (b.fixT > 0) { b.fixT -= dt; b.hp = Math.min(b.t.hp, b.hp + b.t.hp * .24 / FIX[0] * dt); }
      if (b.skillT > 0 && b.t.skill === 'fog' && (b.lay -= dt) <= 0) { b.lay = 1.2; B.fogs.push({ x: b.x - Math.sin(b.yaw) * 6, z: b.z - Math.cos(b.yaw) * 6, r: 19, t: 20 }); }
      const ay = Math.atan2(b.aim[0] - b.x, b.aim[1] - b.z) - b.yaw;
      for (const G of b.guns) { const face = G.g[2] ? Math.PI : 0, off = wrap(ay - face), arc = G.g[4], go = clamp(off, -arc, arc), cur = wrap(G.a - face), w = clamp(go - cur, -b.t.swing * dt, b.t.swing * dt); G.a = face + cur + w; G.ok = Math.abs(off - (cur + w)) < .035; G.out = Math.abs(off) > arc; if (G.cd > 0) G.cd -= dt * (b.skillT > 0 && b.t.skill === 'rapid' ? 1.6 : 1); if (b.salvo > 0 && b.gap <= 0 && G.ok && G.cd <= 0 && !under(b) && !B.over) { b.gap = .13; shoot(B, b, G); } }
    }
    bumps(B, dt); fly(B, dt);
    for (const s of B.shells) {
      for (let h = 0; h < 2 && !s.end; h++) {
        s.vy -= GRAV * dt / 2; s.x += s.vx * dt / 2; s.y += s.vy * dt / 2; s.z += s.vz * dt / 2;
        for (const b of B.boats) { if (b.team === s.team || !live(b) || under(b)) continue; const p = s.y < b.t.size[3] && Math.abs(s.x - b.x) + Math.abs(s.z - b.z) < 60 && inside(b, s.x, s.z, .3); if (!p) continue; const L = b.t.size[0]; if (s.y > b.t.size[2] + .6 && Math.abs(p[1]) > L * .27) continue; if (s.y < -.4) continue;
          const side = Math.abs(Math.sin(Math.atan2(s.vx, s.vz) - b.yaw)), core = side > .72 && Math.abs(p[1]) < L * .17 && s.y < b.t.size[2] + 1.5, glance = side < .42, n = s.dmg * (core ? 1.9 : glance ? .38 : 1); s.end = 1; s.by.hits++; if (!glance && B.rand() < .09) b.fire = 11; say(B, 'hit', { b, by: s.by, x: s.x, y: Math.max(.6, s.y), z: s.z, n, core, glance }); hurt(B, b, n, s.by, 'shell'); break; }
        if (!s.end && s.y < 0) { s.end = 1; say(B, 'splash', { x: s.x, z: s.z, by: s.by }); } else if (!s.end && s.y < 45 && B.map.high(s.x, s.z) > s.y) { s.end = 1; say(B, 'dirt', { x: s.x, y: s.y, z: s.z }); }
      }
    }
    B.shells = B.shells.filter(s => !s.end);
    for (const f of B.fishes) {
      f.x += Math.sin(f.yaw) * FISH * dt; f.z += Math.cos(f.yaw) * FISH * dt; f.go += FISH * dt; if (f.team && !f.seen && B.tick % 4 === 0) f.seen = B.boats.some(o => !o.team && live(o) && dist(o, f) < 95);
      if (f.go > FISHR || B.map.high(f.x, f.z) > -1) { f.end = 1; if (f.go < FISHR) say(B, 'fizz', { x: f.x, z: f.z }); continue; }
      for (const b of B.boats) if (b.team !== f.team && live(b) && !under(b) && inside(b, f.x, f.z, .7)) { f.end = 1; f.by.hits++; say(B, 'boom', { b, by: f.by, x: f.x, z: f.z, n: f.dmg }); b.leak = 9; hurt(B, b, f.dmg, f.by, 'torpedo'); break; }
    }
    B.fishes = B.fishes.filter(f => !f.end); for (const f of B.fogs) f.t -= dt; B.fogs = B.fogs.filter(f => f.t > 0);
    if (B.over) return;
    for (const p of B.bells) {
      const c = [0, 1].map(k => B.boats.filter(b => b.team === k && live(b) && Math.hypot(b.x - p.x, b.z - p.z) < RING)); p.busy = c[0].length && c[1].length; const d = Math.sign(c[0].length - c[1].length); if (!p.busy && d) { p.k = clamp(p.k + d * Math.min(3, c[0].length + c[1].length) * dt / 9, -1, 1); const o = p.k >= 1 ? 0 : p.k <= -1 ? 1 : p.own === 0 && p.k <= 0 || p.own === 1 && p.k >= 0 ? -1 : p.own; if (o !== p.own) { p.own = o; if (o >= 0) c[o].forEach(b => b.bells++); say(B, 'bell', { p, team: o }); } } else if (!d && !p.busy && p.own < 0) p.k *= 1 - .3 * dt;
      if (p.own >= 0) B.pts[p.own] += dt * .42;
    }
    for (const b of B.boats) if (b.dock && live(b) && !b.home && b.z > 232) { b.home = true; B.home++; say(B, 'home', { b }); }
    const up = [0, 1].map(k => B.boats.filter(b => b.team === k && live(b))), end = (win, why) => { B.over = { win, why, t: B.t }; };
    const cargo = B.boats.filter(b => b.t.cargo);
    if (B.mode === 'convoy') { if (cargo.every(b => !live(b))) end(false, 'Both milk boats were lost'); else if (cargo.every(b => b.home || !live(b))) end(true, B.home > 1 ? 'Both milk boats made it' : 'A milk boat made it'); else if (!up[1].length) { cargo.forEach(b => { if (live(b) && !b.home) { b.home = true; B.home++; } }); end(true, 'The raiders are sunk'); } else if (B.left <= 0) end(B.home > 0, B.home ? 'A milk boat made it' : 'Out of time'); return; }
    if (B.boss && !live(B.boss)) return end(true, B.boss.t.name + ' is sunk');
    if (!up[1].length) return end(true, 'Their fleet is sunk'); if (!up[0].length) return end(false, 'Your fleet is sunk');
    if (B.mode === 'bells') { if (B.pts[0] >= GOAL || B.pts[1] >= GOAL) return end(B.pts[0] >= B.pts[1], B.pts[0] >= B.pts[1] ? 'You held the bells' : 'They held the bells'); if (B.left <= 0) return end(B.pts[0] > B.pts[1], 'Time is up'); }
    if (B.left <= 0) { if (B.mode === 'boss') return end(false, 'Out of time'); const h = up.map(l => l.reduce((n, b) => n + b.hp, 0)); end(h[0] > h[1], 'Time is up'); }
  };
  const goalMet = B => { const [k, n] = B.P.goal, m = B.me; return k === 'dmg' ? m.dmg >= n : k === 'kills' ? m.kills >= n : k === 'bells' ? m.bells >= n : B.home >= n; };
  const pay = (B, had) => { const win = B.over.win, bits = win ? 1 | (live(B.me) ? 2 : 0) | (goalMet(B) ? 4 : 0) : 0, fresh = bits & ~had, n = (fresh & 1) + (fresh >> 1 & 1) + (fresh >> 2 & 1); return { bits, fresh, coins: Math.round(B.me.dmg / 22 + B.me.kills * 35 + (win ? PRIZE(B.i) : 30) + n * STAR(B.i)) }; };

  return { HALF, STEP, under, RING, GOAL, FLY, FISH, FISHR, LIMIT, clamp, lerp, wrap, rng, TYPES, SKILLS, FIX, UPS, TOP, MAPS, BATTLES, upCost, tune, chart, start, step, lead, live, dist, sight, goalMet, pay, route, open };
})();
if (typeof module !== 'undefined') module.exports = Sim;
