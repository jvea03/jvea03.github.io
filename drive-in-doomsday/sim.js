// Drive-In Doomsday: the rules, the snacks and the ten monsters. No drawing here, so it can be tested on its own.
const Sim = {};
{
  const S = Sim, { PI, sin, cos, abs, min, max, hypot, atan2, floor, sign } = Math, TAU = PI * 2;
  const clamp = S.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const wrap = S.wrap = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
  S.STEP = 1 / 120;
  S.R = 16;                                   // the arena is a circle this wide
  const G = 30, JUMP = 12, SPEED = 8.4, DASH = 25;

  S.FILMS = [
    { id: 'jelly', title: 'It Wobbled at Midnight', star: 'Gelatina', tag: 'The dessert that eats you back!', hp: [190, 210, 230], par: 105, r: 2.6, h: 4.6, tip: 'Jump over the ripples when she lands.' },
    { id: 'cricket', title: 'Fiddle of Fear', star: 'Old Longlegs', tag: 'His only song is your last!', hp: [210, 230, 250], par: 115, r: 2.3, h: 3.8, tip: 'You cannot jump a sound wave. Run for the gap.' },
    { id: 'toaster', title: 'The Toaster From Tomorrow', star: 'Crumbsworth', tag: 'Tomorrow is burnt on both sides!', hp: [230, 250, 280], par: 125, r: 2.7, h: 4.6, tip: 'Hop over the hot wires as they sweep round.' },
    { id: 'saucer', title: 'Parking Lot Invaders', star: 'Admiral Blip', tag: 'They came for the good spots!', hp: [240, 270, 300], par: 135, r: 3, h: 2.4, fly: 4.6, tip: 'Keep moving when the beam is after you.' },
    { id: 'brain', title: 'The Brain That Ran for Mayor', star: 'Mayor Medulla', tag: 'A vote for him is a vote for DOOM!', hp: [260, 300, 340], par: 150, r: 2.5, h: 5.4, tip: 'Swat every yellow thought straight back at him.' },
    { id: 'eye', title: 'The Eye That Wouldn’t Shut', star: 'Baron von Blink', tag: 'Look away while you still can!', hp: [250, 280, 320], par: 145, r: 2.2, h: 4.2, fly: 1.9, tip: 'His gaze is slow to turn. Keep running round him.' },
    { id: 'tv', title: 'Do Not Adjust Your Set', star: 'Old Rabbit Ears', tag: 'There is nothing good on tonight!', hp: [260, 290, 330], par: 150, r: 2.6, h: 5, tip: 'Watch the colour bars. One stripe is always safe.' },
    { id: 'tman', title: 'The Man Who Stood Like This', star: 'Stiff Stanley', tag: 'He cannot bend. He will not stop!', hp: [270, 300, 340], par: 155, r: 1.5, h: 6, tip: 'Slip through the gap when his little men march.' },
    { id: 'plus', title: 'It All Adds Up', star: 'Professor Plus', tag: 'Your days are numbered!', hp: [280, 310, 350], par: 160, r: 2, h: 5.4, tip: 'Between the two halves of an equals sign, you are safe.' },
    { id: 'splice', title: 'The Double Feature Creature', star: 'The Splice', tag: 'Every monster! One ticket!', hp: [340, 390, 450], par: 205, r: 3, h: 7.4, tip: 'You have seen every trick before. Watch which part wakes up.' },
  ];
  S.SNACKS = [
    { id: 'pop', name: 'Popcorn', say: 'Quick and straight, from any distance.', open: 0, every: .11, dmg: 1, v: 38, life: 1.1 },
    { id: 'soda', name: 'Soda', say: 'Hits hard up close, but does not reach far.', open: 5, every: .2, dmg: .56, v: 27, life: .32, n: 5, fan: .3 },
    { id: 'jaw', name: 'Jawbreaker', say: 'Slow and heavy. It bursts on everything nearby.', open: 12, every: .62, dmg: 7.2, v: 21, life: 2, lob: 1, burst: 2.6 },
  ];
  S.GOALS = f => ['Finish reel 1', 'Finish reel 2', 'Finish reel 3 and win', 'Win with 3 or more hearts', `Win in under ${floor(f.par / 60)}:${String(f.par % 60).padStart(2, '0')}`, 'Win the Late Show'];

  S.begin = (film, late = false, snack = 0, seed = 7) => {
    const F = S.FILMS[film], B = { film, F, late, t: 0, seed, events: [], shots: [], pops: [], rings: [], zones: [], beams: [], mobs: [], over: false, won: false, view: 0, end: 0, bits: 0, n: 0, st: F.id };
    B.pace = late ? 1.22 : 1; B.rest = late ? .62 : 1;
    B.p = { x: 0, y: 0, z: -10, vx: 0, vy: 0, vz: 0, ground: true, hp: late ? 3 : 5, top: late ? 3 : 5, inv: 0, dash: 0, dashCd: 0, dx: 0, dz: 1, air: 1, swat: 0, swatCd: 0, fire: 0, meter: 0, show: 0, snack, face: 0, buf: 0, coy: 0, fires: false, hurt: 0 };
    B.b = { x: 0, y: F.fly || 0, z: 4, r: F.r, h: F.h, face: PI, reel: 0, hp: F.hp[0] * (late ? 1.12 : 1), max: F.hp[0] * (late ? 1.12 : 1), inv: 2.2, wait: 2.2, pose: 'roar', pt: 0, mv: null, hit: 0, solid: true, turn: true };
    B.gen = brain(B); return B;
  };
  const rnd = B => { B.seed = (B.seed * 16807) % 2147483647; return (B.seed & 0xfffff) / 0x100000; };
  const ev = (B, e, o = {}) => B.events.push({ e, st: B.st, ...o });
  const inside = (o, m) => { const d = hypot(o.x, o.z), R = S.R - m; if (d > R) { o.x *= R / d; o.z *= R / d; } return o; };

  // --- things a monster can do. Each is a small script that waits by yielding seconds.
  const pose = (B, p) => { B.b.pose = p; B.b.pt = 0; };
  const aim = B => atan2(B.p.x - B.b.x, B.p.z - B.b.z);
  const shot = (B, a, v, o = {}) => { const b = B.b, r = o.from === undefined ? b.r * .8 : o.from; B.shots.push({ id: ++B.n, x: b.x + sin(a) * r, y: 1, z: b.z + cos(a) * r, vx: sin(a) * v * B.pace, vy: 0, vz: cos(a) * v * B.pace, r: .42, g: 0, life: 6, kind: 'orb', st: B.st, ...o }); };
  // A lobbed thing that comes down on a marked spot.
  const lob = (B, x, z, T, o = {}) => { const b = B.b, y = o.y || b.y + b.h * .9, g = 18, q = inside({ x, z }, .5); T /= B.pace; B.shots.push({ id: ++B.n, x: b.x, y, z: b.z, vx: (q.x - b.x) / T, vz: (q.z - b.z) / T, vy: (.3 - y + g * T * T / 2) / T, r: .55, g, life: T + .02, kind: 'orb', land: 1.5, st: B.st, ...o }); B.zones.push({ id: ++B.n, x: q.x, z: q.z, r: 1.5, warn: T, on: 0, t: 0, kind: 'mark', soft: true, st: B.st }); };
  const ring = (B, v = 9, o = {}) => B.rings.push({ id: ++B.n, x: B.b.x, z: B.b.z, r: B.b.r * .6, v: v * B.pace, h: .8, w: .45, gaps: null, kind: 'wave', st: B.st, ...o });
  const zone = (B, x, z, r, warn, on = .3, o = {}) => { const q = inside({ x, z }, .3); B.zones.push({ id: ++B.n, x: q.x, z: q.z, r, warn: warn / (B.late ? 1.12 : 1), on, t: 0, kind: 'blast', st: B.st, ...o }); };
  const beam = (B, a, o) => B.beams.push({ id: ++B.n, a, w: .35, len: 40, spin: 0, warn: 1, on: 3, t: 0, h: .75, kind: 'wire', st: B.st, ...o });
  const mob = (B, x, z, o) => { const q = inside({ x, z }, 1); B.mobs.push({ id: ++B.n, x: q.x, y: 0, z: q.z, r: .65, hp: 5, v: 4.4, t: rnd(B) * 2, kind: 'roll', born: B.t, ...o }); };
  function* go(B, x, z, T, hop = 0) { const b = B.b, q = inside({ x, z }, b.r + .4); b.mv = { x0: b.x, z0: b.z, x1: q.x, z1: q.z, t: 0, T, hop, y0: b.y }; yield T + S.STEP; }
  function* slam(B, x, z, T, hop, v = 9, o = {}) { const b = B.b, q = inside({ x, z }, b.r + .4); pose(B, 'crouch'); yield .42 / B.pace; pose(B, 'leap'); ev(B, 'leap'); B.zones.push({ id: ++B.n, x: q.x, z: q.z, r: b.r + .5, warn: T, on: .12, t: 0, kind: 'land', st: B.st }); yield* go(B, q.x, q.z, T, hop); pose(B, 'land'); ev(B, 'slam', { x: b.x, z: b.z }); ring(B, v, o); }
  // Fans: n shots side by side. One of them is yellow and can be swatted back.
  const fan = (B, n, spread, v, o = {}) => { const a = aim(B), hot = floor(rnd(B) * n); for (let i = 0; i < n; i++) shot(B, a + (n > 1 ? (i / (n - 1) - .5) * spread : 0), v, { hot: i === hot, ...o }); ev(B, 'spit'); };

  const ACTS = {
    jelly: {
      *hops(B, n = 3) { for (let i = 0; i < n; i++) { yield* slam(B, B.p.x, B.p.z, .8, 5, 9); yield .4 * B.rest; } },
      *fruit(B, n = 3, k = 5) { for (let i = 0; i < n; i++) { pose(B, 'spit'); yield .34; fan(B, k, 1.1, 10, { kind: 'fruit' }); yield .46 * B.rest; } },
      *grapes(B, n = 7) { pose(B, 'spit'); yield .35; for (let i = 0; i < n; i++) { const q = i % 2 ? 0 : 1; lob(B, B.p.x + (rnd(B) - .5) * 7 * q, B.p.z + (rnd(B) - .5) * 7 * q, 1.15, { kind: 'grape', hot: i % 3 === 2 }); ev(B, 'spit'); yield .24 * B.rest; } yield .5; },
      *cherries(B, n = 3) { pose(B, 'shake'); yield .5; for (let i = 0; i < n; i++) { const a = i * TAU / n + rnd(B); mob(B, B.b.x + sin(a) * 3.4, B.b.z + cos(a) * 3.4, { kind: 'roll', v: 4.8 }); } ev(B, 'mobs'); yield .8; },
      *swirl(B, T = 3) { yield* go(B, 0, 0, .7, 2.5); pose(B, 'spin'); yield .4; const a = rnd(B) * TAU; for (let i = 0; i < T / .16; i++) { for (let k = 0; k < 3; k++) shot(B, a + i * .19 + k * TAU / 3, 7.2, { kind: 'fruit', hot: k === 0 && i % 6 === 3 }); if (i % 3 === 0) ev(B, 'tick'); yield .16; } },
    },
    cricket: {
      *leap(B, n = 2) { for (let i = 0; i < n; i++) { const a = rnd(B) * TAU; yield* slam(B, B.p.x + sin(a) * 1.5, B.p.z + cos(a) * 1.5, .6, 7, 11); yield .28 * B.rest; } },
      *fiddle(B, n = 4) { pose(B, 'fiddle'); yield .65; let g = aim(B); for (let i = 0; i < n; i++) { g += (rnd(B) < .5 ? -1 : 1) * (.5 + rnd(B) * .35); ring(B, 6.6, { gaps: [g, g + PI], gw: .42, h: 9, w: .4, kind: 'sound' }); ev(B, 'fiddle', { n: i }); yield 1.12 * B.rest + .2; } },
      *charge(B, n = 2, slow = .9) { for (let i = 0; i < n; i++) { const b = B.b, a = aim(B); pose(B, 'crouch'); b.turn = false; b.face = a; beam(B, a, { x: b.x, z: b.z, w: b.r + .4, warn: slow / B.pace, on: 0, kind: 'lane' }); yield slow / B.pace; pose(B, 'dash'); ev(B, 'charge'); const reach = -(b.x * sin(a) + b.z * cos(a)) + Math.sqrt(max(0, (b.x * sin(a) + b.z * cos(a)) ** 2 - b.x * b.x - b.z * b.z + (S.R - b.r - .4) ** 2)); yield* go(B, b.x + sin(a) * reach, b.z + cos(a) * reach, max(.16, reach / 30)); b.turn = true; pose(B, 'land'); yield .55 * B.rest; } },
      *spit(B, n = 12) { pose(B, 'spit'); yield .35; for (let i = 0; i < n; i++) { shot(B, aim(B) + sin(i * 1.1) * .22, 12.5, { kind: 'seed', hot: i % 5 === 4, y: 1.1 }); ev(B, 'tick'); yield .15; } yield .3; },
      *eggs(B, n = 3) { pose(B, 'shake'); yield .5; for (let i = 0; i < n; i++) { const a = aim(B) + (i - (n - 1) / 2) * 1; mob(B, B.b.x + sin(a) * 4, B.b.z + cos(a) * 4, { kind: 'hop', v: 5, hp: 4, r: .55 }); } ev(B, 'mobs'); yield .6; },
    },
    toaster: {
      *toast(B, n = 9) { pose(B, 'pop'); ev(B, 'ding'); yield .5; for (let i = 0; i < n; i++) { const near = i % 3 === 0, a = rnd(B) * TAU, d = near ? 0 : 2 + rnd(B) * 7; zone(B, B.p.x + sin(a) * d, B.p.z + cos(a) * d, 1.9, 1.05, .28, { kind: 'toast' }); if (i % 3 === 0) ev(B, 'pop'); yield .2 * B.rest + .03; } yield .8; },
      *wires(B, n = 2, T = 4.2) { yield* go(B, 0, 0, .8); pose(B, 'spin'); const a = aim(B) + PI / n, s = rnd(B) < .5 ? -1 : 1; for (let i = 0; i < n; i++) beam(B, a + i * TAU / n, { spin: s * (n > 2 ? .95 : 1.25) * B.pace, warn: 1, on: T }); ev(B, 'hum'); yield T + 1.1; },
      *sparks(B, n = 4) { for (let i = 0; i < n; i++) { pose(B, 'spit'); yield .26; fan(B, i % 2 ? 6 : 5, 1.7, 10, { kind: 'spark' }); yield .34 * B.rest; } },
      *stomp(B, n = 3) { for (let i = 0; i < n; i++) { yield* slam(B, B.p.x * .7, B.p.z * .7, .62, 3, 9.5); if (B.b.reel > 0) { yield .42; ring(B, 9.5); ev(B, 'slam', { x: B.b.x, z: B.b.z }); } yield .3 * B.rest; } },
      *crumbs(B, T = 2.6) { pose(B, 'spin'); yield .4; const a = rnd(B) * TAU; for (let i = 0; i < T / .2; i++) { for (let k = 0; k < 5; k++) shot(B, a + sin(i * .33) * 1.1 + k * TAU / 5, 7.6, { kind: 'crumb', hot: k === i % 5 && i % 3 === 0 }); ev(B, 'tick'); yield .2; } },
    },
    saucer: {
      *hover(B) { const a = rnd(B) * TAU; pose(B, 'fly'); yield* go(B, sin(a) * 7, cos(a) * 7, .9); },
      *tractor(B, T = 3.6) { pose(B, 'beam'); ev(B, 'hum'); zone(B, B.p.x, B.p.z, 2.1, .9, T, { kind: 'tractor', chase: 5.4 * B.pace }); const n = floor(T / .6); yield .9; for (let i = 0; i < n; i++) { if (B.b.reel > 0) fan(B, 3, .7, 9, { kind: 'orb' }); yield .6; } },
      *bombs(B, n = 2) { for (let i = 0; i < n; i++) { const a = atan2(B.p.x, B.p.z) + PI / 2 + rnd(B) * .5, b = B.b, X = sin(a) * 12, Z = cos(a) * 12; pose(B, 'fly'); yield* go(B, X, Z, .6); ev(B, 'charge'); const px = B.p.x, pz = B.p.z; b.mv = { x0: b.x, z0: b.z, x1: clamp(2 * px - X, -12, 12), z1: clamp(2 * pz - Z, -12, 12), t: 0, T: 1.15, hop: 0, y0: b.y }; for (let k = 0; k < 8; k++) { zone(B, b.x, b.z, 2, .7, .3, { kind: 'bomb' }); ev(B, 'tick'); yield 1.15 / 8; } yield .35 * B.rest; } },
      *spokes(B, n = 4) { yield* go(B, 0, 0, .7); pose(B, 'spin'); yield .3; let a = rnd(B) * TAU; for (let i = 0; i < n; i++) { const k = 14; for (let q = 0; q < k; q++) shot(B, a + q * TAU / k, 7.6, { kind: 'orb', from: 1, hot: q % 7 === i % 7 }); ev(B, 'spit'); a += TAU / k / 2; yield .62 * B.rest + .1; } },
      *rays(B, n = 3, T = 4) { yield* go(B, 0, 0, .7); pose(B, 'beam'); ev(B, 'hum'); const a = aim(B) + PI / n, s = rnd(B) < .5 ? -1 : 1; for (let i = 0; i < n; i++) beam(B, a + i * TAU / n, { spin: s * 1.05 * B.pace, warn: 1, on: T, kind: 'ray' }); yield 1 + T / 2; if (B.b.reel > 1) { pose(B, 'spit'); fan(B, 3, .8, 9); } yield T / 2; },
      *crash(B, n = 2) { const b = B.b, up = b.y; for (let i = 0; i < n; i++) { pose(B, 'crouch'); zone(B, B.p.x, B.p.z, b.r + .5, .95, .15, { kind: 'land' }); const q = B.zones[B.zones.length - 1]; b.mv = { x0: b.x, z0: b.z, x1: q.x, z1: q.z, t: 0, T: .5, hop: 0, y0: b.y }; yield .55; b.mv = { x0: b.x, z0: b.z, x1: b.x, z1: b.z, t: 0, T: .28, hop: 0, y0: b.y, y1: .2 }; yield .3; pose(B, 'land'); ev(B, 'slam', { x: b.x, z: b.z }); ring(B, 9); yield .4; ring(B, 9); yield .9 * B.rest; pose(B, 'fly'); b.mv = { x0: b.x, z0: b.z, x1: b.x, z1: b.z, t: 0, T: .45, hop: 0, y0: b.y, y1: up }; yield .5; } },
      *drones(B, n = 2) { pose(B, 'shake'); yield .4; for (let i = 0; i < n; i++) { const a = aim(B) + PI / 2 + i * PI; mob(B, B.b.x + sin(a) * 5, B.b.z + cos(a) * 5, { kind: 'drone', v: 3.2, hp: 7, y: 1.6 }); } ev(B, 'mobs'); yield .6; },
    },
    brain: {
      *think(B, n = 5) { pose(B, 'think'); ev(B, 'hum'); yield .5; for (let i = 0; i < n; i++) { shot(B, aim(B) + (i % 2 ? 1 : -1) * 1.1, 7, { kind: 'thought', home: 1.9, r: .55, life: 4.6, hot: i % 2 === 1 }); ev(B, 'spit'); yield .42 * B.rest; } yield .6; },
      *speech(B, n = 4) { pose(B, 'speech'); yield .6; let g = aim(B); for (let i = 0; i < n; i++) { g += (rnd(B) < .5 ? -1 : 1) * (.55 + rnd(B) * .4); ring(B, 7, { gaps: [g, g + TAU / 3, g - TAU / 3], gw: .36, h: 9, w: .4, kind: 'sound' }); ev(B, 'fiddle', { n: i + 3 }); yield 1.1 * B.rest + .2; if (B.b.reel > 1 && i % 2) ring(B, 9); } },
      *stomp(B, n = 3) { for (let i = 0; i < n; i++) { yield* slam(B, B.p.x, B.p.z, .7, 4, 10); yield .32 * B.rest; } },
      *storm(B, n = 3) { pose(B, 'think'); ev(B, 'hum'); yield .4; for (let i = 0; i < n; i++) { const a = rnd(B) * PI, px = B.p.x, pz = B.p.z; for (let u = -3; u <= 3; u++) for (const k of i % 2 ? [-1, 1] : [0]) zone(B, px + sin(a) * u * 3.6 + cos(a) * k * 3, pz + cos(a) * u * 3.6 - sin(a) * k * 3, 1.75, .95, .3, { kind: 'bolt' }); ev(B, 'tick'); yield .8 * B.rest + .15; } yield .6; },
      *ballots(B, n = 10) { pose(B, 'pop'); yield .4; for (let i = 0; i < n; i++) { const a = rnd(B) * TAU, d = i % 2 ? 0 : 1.5 + rnd(B) * 5; lob(B, B.p.x + sin(a) * d, B.p.z + cos(a) * d, 1.15, { kind: 'ballot', hot: i % 4 === 3 }); ev(B, 'spit'); yield .19 * B.rest + .03; } yield .5; },
      *spiral(B, T = 3.4) { yield* go(B, 0, 0, .8, 2); pose(B, 'spin'); yield .4; const a = rnd(B) * TAU; for (let i = 0; i < T / .17; i++) { const s = i < T / .34 ? 1 : -1; for (let k = 0; k < 4; k++) shot(B, a + s * i * .17 + k * TAU / 4, 7.4, { kind: 'badge', hot: k === 0 && i % 5 === 2 }); if (i % 2) ev(B, 'tick'); yield .17; } },
    },
    eye: {
      *gaze(B, T = 3) { pose(B, 'stare'); ev(B, 'hum'); const a = aim(B) + (rnd(B) < .5 ? -1.3 : 1.3); beam(B, a, { kind: 'gaze', w: .5, h: 9, warn: 1.1, on: T, track: .48 * B.pace }); yield 1.1; for (let i = 0; i < T / .75; i++) { if (B.b.reel > 0 && i % 2) fan(B, 3, 1.5, 9, { kind: 'lash' }); yield .75; } },
      *tears(B, n = 8) { pose(B, 'cry'); yield .4; for (let i = 0; i < n; i++) { const a = rnd(B) * TAU, d = i % 2 ? 0 : 1.5 + rnd(B) * 4.5; lob(B, B.p.x + sin(a) * d, B.p.z + cos(a) * d, 1.1, { kind: 'tear', hot: i % 4 === 2 }); ev(B, 'spit'); yield .22 * B.rest + .02; } yield .5; },
      *lashes(B, n = 3) { for (let i = 0; i < n; i++) { pose(B, 'wide'); yield .3; fan(B, 6 + i % 2, 1.7, 11.5, { kind: 'lash' }); yield .5 * B.rest; } },
      *blink(B, n = 3) { for (let i = 0; i < n; i++) { const b = B.b; pose(B, 'blink'); ev(B, 'blink', { x: b.x, y: b.y + 2, z: b.z }); yield .34; const a = atan2(b.x - B.p.x, b.z - B.p.z) + (rnd(B) < .5 ? 1 : -1) * (1.2 + rnd(B) * .9), q = inside({ x: B.p.x + sin(a) * 9, z: B.p.z + cos(a) * 9 }, b.r + .5); b.x = q.x; b.z = q.z; b.face = aim(B); pose(B, 'wide'); yield .4; fan(B, 5, 1, 10.5, { kind: 'lash' }); yield .5 * B.rest; } },
      *hypno(B, n = 4) { pose(B, 'hypno'); yield .6; let g = aim(B); for (let i = 0; i < n; i++) { g += .75; ring(B, 6.8, { gaps: [g, g + PI], gw: .44, h: 9, w: .4, kind: 'sound' }); ev(B, 'fiddle', { n: i }); yield 1.05 * B.rest + .2; } },
      *veins(B, n = 3) { pose(B, 'stare'); yield .35; for (let i = 0; i < n; i++) { const a = aim(B), k = 7; for (let q = 0; q < k; q++) for (let u = 0; u < 4; u++) zone(B, B.b.x + sin(a + q * TAU / k + sin(u * 2) * .1) * (3 + u * 3.4), B.b.z + cos(a + q * TAU / k + sin(u * 2) * .1) * (3 + u * 3.4), 1.25, .85 + u * .1, .3, { kind: 'vein' }); ev(B, 'tick'); yield 1.25 * B.rest + .1; } },
      *peepers(B, n = 3) { pose(B, 'shake'); yield .5; for (let i = 0; i < n; i++) { const a = i * TAU / n + rnd(B); mob(B, B.b.x + sin(a) * 3.4, B.b.z + cos(a) * 3.4, { kind: 'peep', v: 4.6 }); } ev(B, 'mobs'); yield .7; },
    },
    tv: {
      // Seven stripes cover the whole floor, except for one or two.
      *bars(B, n = 2) { pose(B, 'bars'); ev(B, 'ding'); yield .4; for (let i = 0; i < n; i++) { const a = i % 2 ? 0 : PI / 2, c = cos(a), s = sin(a), here = clamp(Math.round((B.p.x * c - B.p.z * s) / 4.7), -3, 3), safe = clamp(here + (rnd(B) < .5 ? -1 : 1), -3, 3); for (let k = -3; k <= 3; k++) if (k !== safe) beam(B, a, { kind: 'bar', c: k + 3, x: c * k * 4.7 - s * 18, z: -s * k * 4.7 - c * 18, w: 2.1, h: 9, warn: 1.35 / (B.late ? 1.15 : 1), on: .4 }); yield 1.35; ev(B, 'boom', { k: 'bar', x: 0, z: 0 }); yield .75 * B.rest; } },
      *snow(B, T = 2.4) { pose(B, 'snow'); ev(B, 'zap'); yield .45; for (let i = 0; i < T / .12; i++) { for (let k = 0; k < 2; k++) shot(B, aim(B) + (rnd(B) - .5) * (k ? 5.5 : 1.5), 6.5 + rnd(B) * 3.5, { kind: 'pixel', hot: !k && i % 7 === 4 }); if (i % 2) ev(B, 'tick'); yield .12; } },
      *western(B, n = 10) { pose(B, 'western'); yield .5; for (let i = 0; i < n; i++) { shot(B, aim(B) + (i % 3 - 1) * .24, 13, { kind: 'slug', hot: i % 5 === 3 }); ev(B, 'spit'); yield .19; } yield .3; },
      *weather(B, n = 9) { pose(B, 'weather'); ev(B, 'hum'); yield .5; for (let i = 0; i < n; i++) { const a = rnd(B) * TAU, d = i % 3 ? 2 + rnd(B) * 6 : 0; zone(B, B.p.x + sin(a) * d, B.p.z + cos(a) * d, 1.9, 1, .28, { kind: 'bolt' }); yield .2 * B.rest + .03; } yield .8; },
      *sport(B, n = 7) { pose(B, 'sport'); yield .45; for (let i = 0; i < n; i++) { const q = i % 2 ? 0 : 1; lob(B, B.p.x + (rnd(B) - .5) * 8 * q, B.p.z + (rnd(B) - .5) * 8 * q, 1.05, { kind: 'ball', hot: i % 3 === 1 }); ev(B, 'pop'); yield .24 * B.rest + .02; } yield .5; },
      *aerial(B, T = 4) { yield* go(B, 0, 0, .8, 2); pose(B, 'snow'); const a = aim(B) + PI / 2, s = rnd(B) < .5 ? -1 : 1; for (const k of [0, PI]) beam(B, a + k, { kind: 'aerial', spin: s * 1.3 * B.pace, warn: 1, on: T }); ev(B, 'hum'); yield T + 1.1; },
      *stomp(B, n = 2) { for (let i = 0; i < n; i++) { yield* slam(B, B.p.x * .8, B.p.z * .8, .65, 3.5, 9.5); yield .4 * B.rest; } },
    },
    tman: {
      *slide(B, n = 2) { yield* ACTS.cricket.charge(B, n, 1.25); },
      *arms(B, T = 4) { yield* go(B, 0, 0, .7); pose(B, 'sink'); ev(B, 'hum'); const a = aim(B) + PI / 2, s = rnd(B) < .5 ? -1 : 1; for (const k of [0, PI]) beam(B, a + k, { kind: 'arm', spin: s * 1.4 * B.pace, warn: 1, on: T, len: 19 }); yield T + 1.1; },
      // A row of little men marches across the floor. There is always a gap.
      *march(B, n = 3) { pose(B, 'point'); yield .4; let hole = 0; for (let i = 0; i < n; i++) { const a = B.view + PI + (i % 2 ? PI / 2 : 0), c = cos(a), s = sin(a), here = (B.p.x * c - B.p.z * s) / 2.1; hole = clamp(Math.round(here + (rnd(B) < .5 ? -2 : 2)), -3, 3); for (let k = -5; k <= 5; k++) if (abs(k - hole) > .9) B.shots.push({ id: ++B.n, x: c * k * 2.1 - s * 14.5, y: 1, z: -s * k * 2.1 - c * 14.5, vx: s * 6.6 * B.pace, vy: 0, vz: c * 6.6 * B.pace, r: .5, g: 0, life: 6, kind: 'mini', st: B.st, hot: abs(k - hole) === 3 && k % 2 !== 0 }); ev(B, 'mobs'); yield 1.75 * B.rest + .25; } },
      *drop(B, n = 3) { for (let i = 0; i < n; i++) { yield* slam(B, B.p.x, B.p.z, .85, 13, 10); yield .35 * B.rest; } },
      *glitch(B, n = 3) { for (let i = 0; i < n; i++) { const b = B.b; pose(B, 'glitch'); ev(B, 'blink', { x: b.x, y: 3, z: b.z }); yield .32; const a = rnd(B) * TAU, q = inside({ x: B.p.x + sin(a) * 7.5, z: B.p.z + cos(a) * 7.5 }, 2); b.x = q.x; b.z = q.z; b.face = aim(B); for (let k = 0; k < 5; k++) { const e = k * TAU / 5 + rnd(B), d = k ? 3.4 : 0; zone(B, B.p.x + sin(e) * d, B.p.z + cos(e) * d, 1.6, .85, .3, { kind: 'grid' }); } ev(B, 'tick'); yield .95 * B.rest + .1; } },
      *hats(B, n = 3) { for (let i = 0; i < n; i++) { pose(B, 'point'); yield .3; fan(B, 5, 1.3, 10.5, { kind: 'hat' }); yield .45 * B.rest; } },
    },
    plus: {
      *cross(B, n = 4) { pose(B, 'spin'); ev(B, 'hum'); yield .4; for (let i = 0; i < n; i++) { zone(B, B.p.x, B.p.z, 6.5, .95, .3, { kind: 'sum', arm: 1.05, a: i % 2 ? PI / 4 : 0 }); ev(B, 'tick'); yield .72 * B.rest + .12; } yield .6; },
      *rulers(B, T = 4) { yield* go(B, 0, 0, .8, 2); pose(B, 'spin'); const a = aim(B) + PI / 4, s = rnd(B) < .5 ? -1 : 1; for (let k = 0; k < 4; k++) beam(B, a + k * PI / 2, { kind: 'ruler', spin: s * .85 * B.pace, warn: 1, on: T, len: 19 }); ev(B, 'hum'); yield T + 1.1; },
      *numbers(B, n = 3) { for (let i = 0; i < n; i++) { pose(B, 'spit'); yield .28; fan(B, 5 + i % 2, 1.4, 10, { kind: ['n1', 'n2', 'n3'][i % 3] }); yield .42 * B.rest; } },
      // An equals sign: two bars, with a safe strip between them.
      *equals(B, n = 3) { pose(B, 'point'); yield .35; for (let i = 0; i < n; i++) { const a = i % 2 ? aim(B) + PI / 2 : aim(B), c = cos(a), s = sin(a); for (const k of [-1, 1]) beam(B, a, { kind: 'equal', x: B.p.x + c * k * 2.6 - s * 34, z: B.p.z - s * k * 2.6 - c * 34, len: 70, w: 1.35, h: 9, warn: .95, on: .35 }); yield .95; ev(B, 'boom', { k: 'bar', x: B.p.x, z: B.p.z }); yield .5 * B.rest; } },
      // One, then two, then four.
      *sums(B, n = 2) { for (let i = 0; i < n; i++) { pose(B, 'shake'); yield .4; for (let k = 0; k < 2 ** i; k++) { const a = aim(B) + (k - (2 ** i - 1) / 2) * 1.1; mob(B, B.b.x + sin(a) * 3.6, B.b.z + cos(a) * 3.6, { kind: 'add', v: 4.8, hp: 4, r: .55 }); } ev(B, 'mobs'); yield .8; } },
      *roll(B, n = 2) { yield* ACTS.cricket.charge(B, n); },
      *spiral(B, T = 3) { yield* go(B, 0, 0, .8, 2); pose(B, 'spin'); yield .4; const a = rnd(B) * TAU; for (let i = 0; i < T / .2; i++) { for (let k = 0; k < 4; k++) shot(B, a + i * .13 + k * PI / 2, 7.6, { kind: ['n1', 'n2', 'n3'][(i + k) % 3], hot: k === i % 4 && i % 4 === 1 }); ev(B, 'tick'); yield .2; } },
    },
    splice: {},
  };
  // What each monster does in each reel, in order. A reel starts with something new, then repeats.
  const PLAN = {
    jelly: [[['hops', 2], ['fruit', 2], ['grapes', 5]], [['cherries', 3], ['fruit', 3, 6], ['hops', 3], ['grapes', 8]], [['swirl', 3], ['hops', 3], ['cherries', 2], ['fruit', 3, 7], ['grapes', 9]]],
    cricket: [[['fiddle', 3], ['leap', 2], ['spit', 9]], [['charge', 2], ['fiddle', 4], ['eggs', 3], ['spit', 13]], [['leap', 3], ['fiddle', 5], ['charge', 3], ['eggs', 2], ['spit', 16]]],
    toaster: [[['sparks', 3], ['toast', 8], ['stomp', 2]], [['wires', 2], ['toast', 11], ['sparks', 4], ['stomp', 2]], [['crumbs', 2.6], ['wires', 3], ['toast', 14], ['stomp', 3], ['sparks', 4]]],
    saucer: [[['spokes', 3], ['hover'], ['bombs', 2], ['tractor', 3]], [['drones', 2], ['tractor', 3.6], ['rays', 2], ['bombs', 2], ['spokes', 4]], [['crash', 2], ['rays', 3], ['tractor', 3.6], ['spokes', 5], ['drones', 2], ['bombs', 3]]],
    brain: [[['think', 5], ['ballots', 8], ['stomp', 2], ['speech', 3]], [['storm', 3], ['think', 6], ['speech', 4], ['stomp', 3], ['ballots', 10]], [['spiral', 3.4], ['storm', 4], ['speech', 4], ['think', 7], ['stomp', 3], ['ballots', 12]]],
    eye: [[['lashes', 2], ['gaze', 2.6], ['tears', 6]], [['blink', 3], ['gaze', 3], ['peepers', 3], ['tears', 8]], [['veins', 3], ['hypno', 4], ['blink', 3], ['gaze', 3.4], ['tears', 10], ['lashes', 3]]],
    tv: [[['western', 8], ['weather', 7], ['sport', 6]], [['bars', 2], ['snow', 2.2], ['stomp', 2], ['weather', 9]], [['aerial', 3.6], ['bars', 3], ['snow', 2.6], ['sport', 8], ['western', 11], ['stomp', 2]]],
    tman: [[['hats', 2], ['march', 2], ['drop', 2]], [['slide', 2], ['march', 3], ['glitch', 3], ['hats', 3]], [['arms', 4], ['drop', 3], ['glitch', 4], ['march', 3], ['slide', 2], ['hats', 3]]],
    plus: [[['numbers', 2], ['cross', 3], ['sums', 2]], [['equals', 3], ['numbers', 3], ['roll', 2], ['cross', 4]], [['rulers', 4], ['cross', 5], ['equals', 4], ['sums', 2], ['spiral', 2.8], ['roll', 2]]],
    // The Splice borrows from everyone. Each reel wakes up different parts.
    splice: [[['jelly.hops', 2], ['toaster.toast', 8], ['tman.march', 2], ['cricket.fiddle', 3], ['tv.western', 8]], [['eye.gaze', 2.8], ['plus.cross', 4], ['brain.think', 5], ['tv.bars', 2], ['jelly.cherries', 3]], [['saucer.spokes', 3], ['toaster.wires', 2, 3.6], ['eye.tears', 9], ['plus.equals', 3], ['brain.storm', 3], ['tman.hats', 3], ['jelly.hops', 2]]],
  };
  S.ACTS = ACTS; S.PLAN = PLAN;
  function* brain(B) {
    const k = B.F.id; let i = 0;
    for (;;) { const plan = PLAN[k][B.b.reel], a = plan[i++ % plan.length], [who, what] = a[0].includes('.') ? a[0].split('.') : [k, a[0]]; B.st = B.b.part = who; yield* ACTS[who][what](B, ...a.slice(1)); B.b.part = ''; pose(B, B.F.fly ? 'fly' : 'idle'); yield .75 * B.rest; }
  }

  // --- damage
  const hurtBoss = S.hurtBoss = (B, n, x, y, z) => {
    const b = B.b, p = B.p; if (b.inv > 0 || B.over) return false; b.hp -= n; b.hit = n > 5 ? .12 : max(b.hit, .04); if (p.show <= 0) p.meter = min(100, p.meter + n * .42); ev(B, 'hit', { x, y, z, n });
    if (b.hp <= 0) {
      B.shots.length = B.rings.length = B.zones.length = B.beams.length = B.mobs.length = 0; b.mv = null; B.bits |= 1 << b.reel;
      if (b.reel === 2) { b.hp = 0; B.over = B.won = true; B.end = B.t; if (p.hp >= 3) B.bits |= 8; if (B.t <= B.F.par) B.bits |= 16; if (B.late) B.bits |= 32; pose(B, 'dead'); ev(B, 'win'); }
      else { b.reel++; if (!B.late && p.hp < p.top) p.hp++; b.hp = b.max = B.F.hp[b.reel] * (B.late ? 1.12 : 1); b.inv = b.wait = 2.6; b.turn = true; pose(B, 'roar'); if (b.y !== (B.F.fly || 0)) b.mv = { x0: b.x, z0: b.z, x1: b.x, z1: b.z, t: 0, T: .5, hop: 0, y0: b.y, y1: B.F.fly || 0 }; B.gen = brain(B); ev(B, 'reel', { n: b.reel }); }
    }
    return true;
  };
  const hurt = (B, x, z) => {
    const p = B.p; if (p.inv > 0 || p.dash > 0 || p.show > 0 || B.over) return false; p.hp--; p.inv = 1.5; p.hurt = .35; const a = atan2(p.x - x, p.z - z); p.vx = sin(a) * 9; p.vz = cos(a) * 9; ev(B, 'ouch', { x: p.x, y: p.y + 1, z: p.z });
    if (p.hp <= 0) { B.over = true; B.end = B.t; ev(B, 'lose'); } return true;
  };
  const inZone = S.inZone = (o, x, z) => { const dx = x - o.x, dz = z - o.z; if (hypot(dx, dz) > o.r + .1) return false; if (!o.arm) return true; const c = cos(o.a), s = sin(o.a); return min(abs(dx * c - dz * s), abs(dx * s + dz * c)) < o.arm + .1; };
  const touching = (p, x, y, z, r) => hypot(p.x - x, p.z - z) < r + .34 && y > p.y - r && y < p.y + 1.5 + r;

  S.target = B => { const p = B.p, b = B.b; let best = { x: b.x, y: b.y + b.h * .5, z: b.z }, d = 6; for (const m of B.mobs) { const q = hypot(m.x - p.x, m.z - p.z); if (q < d) { d = q; best = { x: m.x, y: m.y + .6, z: m.z }; } } return best; };

  // --- one step of time. inp: x and y (left thumb), fire held, and jump, dash, swat, show and swap when pressed.
  S.step = (B, inp) => {
    const dt = S.STEP, p = B.p, b = B.b; B.t += dt; b.pt += dt; b.hit = max(0, b.hit - dt); b.inv = max(0, b.inv - dt);
    for (const k of ['inv', 'dashCd', 'swatCd', 'fire', 'buf', 'coy', 'hurt', 'show']) p[k] = max(0, p[k] - dt);
    // the camera always looks from the player to the monster, and "up" means towards it
    const bx = b.x - p.x, bz = b.z - p.z, far = hypot(bx, bz); B.view = wrap(B.view + wrap(atan2(bx, bz) - B.view) * min(1, dt * clamp((far - 1) * 1.1, .6, 6)));
    if (B.over) { p.vx *= .95; p.vz *= .95; p.vy -= G * dt; p.y = max(0, p.y + p.vy * dt); if (!p.y) p.vy = 0; p.ground = p.y <= 0; p.fires = false; return; }

    // --- the player
    let ix = inp.x || 0, iy = inp.y || 0; const l = hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
    const c = cos(B.view), s = sin(B.view), wx = s * iy - c * ix, wz = c * iy + s * ix;
    if (inp.jump) p.buf = .13; if (p.ground) { p.coy = .1; p.air = 1; }
    if (p.buf > 0 && p.coy > 0) { p.vy = JUMP; p.ground = false; p.buf = p.coy = 0; ev(B, 'jump'); }
    if (inp.dash && p.dashCd <= 0 && p.air) { p.dash = .19; p.dashCd = .62; p.air = 0; const q = hypot(wx, wz); if (q > .2) { p.dx = wx / q; p.dz = wz / q; } else { p.dx = sin(B.view); p.dz = cos(B.view); } p.vy = 0; ev(B, 'dash', { x: p.x, y: p.y, z: p.z }); }
    if (p.dash > 0) { p.dash = max(0, p.dash - dt); p.vx = p.dx * DASH; p.vz = p.dz * DASH; if (!p.dash) { p.vx *= .35; p.vz *= .35; } }
    else { const k = p.hurt > 0 ? 3 : p.ground ? 16 : 10, v = SPEED * (p.show > 0 ? .55 : 1); p.vx += (wx * v - p.vx) * min(1, k * dt); p.vz += (wz * v - p.vz) * min(1, k * dt); p.vy -= G * dt * (p.vy < 0 ? 1.15 : 1); }
    p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; if (p.y <= 0) { if (!p.ground && p.vy < -4) ev(B, 'landed', { x: p.x, z: p.z }); p.y = 0; p.vy = 0; p.ground = true; } else p.ground = false;
    inside(p, .5);
    { const dx = p.x - b.x, dz = p.z - b.z, d = hypot(dx, dz), R = b.r + .35; if (d < R && b.y < p.y + 1.5 && p.y < b.y + b.h) { if (b.inv <= 0) hurt(B, b.x, b.z); const k = R / (d || 1); p.x = b.x + (d ? dx : 1) * k; p.z = b.z + dz * k; inside(p, .5); } }
    const T = S.target(B), ta = atan2(T.x - p.x, T.z - p.z); p.face = ta;
    if (inp.swap !== undefined && inp.swap !== false && inp.swap !== p.snack) { p.snack = inp.swap; p.fire = .15; ev(B, 'swap'); }

    // swat: for a moment, anything yellow that comes close is knocked back at the monster
    if (inp.swat && p.swatCd <= 0) { p.swat = .3; p.swatCd = .5; ev(B, 'swing'); }
    if (p.swat > 0) { p.swat = max(0, p.swat - dt); for (const o of B.shots) if (o.hot && !o.back && hypot(o.x - p.x, o.z - p.z) < 2.3 && abs(o.y - p.y - .9) < 2.3) { o.back = true; o.g = 0; o.home = 0; o.land = 0; o.life = 3; p.inv = max(p.inv, .35); p.swatCd = 0; if (p.show <= 0) p.meter = min(100, p.meter + 16); ev(B, 'swat', { x: o.x, y: o.y, z: o.z }); if (!p.ground) p.vy = max(p.vy, 7); } }

    // snacks away
    if (inp.show && p.meter >= 100 && p.show <= 0) { p.meter = 0; p.show = 2.2; p.showHit = 0; ev(B, 'show'); }
    p.fires = !!inp.fire && p.dash <= 0 && p.show <= 0;
    if (p.show > 0) { p.showHit = (p.showHit || 0) - dt; if (p.showHit <= 0) { p.showHit = .1; const reel = b.reel; hurtBoss(B, 3.4, b.x + (rnd(B) - .5) * 2, b.y + b.h * (.3 + rnd(B) * .5), b.z + (rnd(B) - .5) * 2); if (b.reel !== reel) p.show = min(p.show, .2); for (const m of B.mobs) m.hp -= 3; } }
    else if (p.fires && p.fire <= 0) {
      const W = S.SNACKS[p.snack], x = p.x + sin(ta) * .7, y = p.y + .95, z = p.z + cos(ta) * .7, d = hypot(T.x - x, T.z - z), n = W.n || 1; p.fire = W.every;
      for (let i = 0; i < n; i++) { const a = ta + (n > 1 ? (i / (n - 1) - .5) * W.fan : (rnd(B) - .5) * .02), t = max(.05, d / W.v), g = W.lob ? 16 : 0; B.pops.push({ id: ++B.n, x, y, z, vx: sin(a) * W.v, vz: cos(a) * W.v, vy: (T.y - y) / t + g * t / 2, g, life: W.life, k: p.snack, dmg: W.dmg, burst: W.burst }); }
      ev(B, 'fire', { k: p.snack });
    }

    // --- the monster
    if (b.mv) { const m = b.mv; m.t += dt; const u = min(1, m.t / m.T), q = u * u * (3 - 2 * u); b.x = m.x0 + (m.x1 - m.x0) * q; b.z = m.z0 + (m.z1 - m.z0) * q; b.y = m.y0 + ((m.y1 === undefined ? m.y0 : m.y1) - m.y0) * u + m.hop * 4 * u * (1 - u); if (u >= 1) b.mv = null; }
    if (b.turn) b.face = wrap(b.face + wrap(aim(B) - b.face) * min(1, dt * 4));
    b.wait -= dt; for (let i = 0; b.wait <= 0 && i < 9; i++) b.wait += B.gen.next().value || 0;

    for (const o of B.pops) {
      o.life -= dt; o.vy -= o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; let hit = false;
      for (const m of B.mobs) if (hypot(o.x - m.x, o.z - m.z) < m.r + .3 && abs(o.y - m.y - .6) < 1.1) { m.hp -= o.dmg; m.hit = .1; hit = true; ev(B, 'chip', { x: o.x, y: o.y, z: o.z }); break; }
      if (!hit && hypot(o.x - b.x, o.z - b.z) < b.r * .9 && o.y > b.y - .4 && o.y < b.y + b.h + .3) { hit = true; if (!hurtBoss(B, o.dmg, o.x, o.y, o.z)) ev(B, 'tink', { x: o.x, y: o.y, z: o.z }); }
      if (o.y < 0) { hit = true; o.y = .1; } if (hit) { o.life = 0; if (o.burst) { ev(B, 'burst', { x: o.x, y: o.y, z: o.z }); for (const m of B.mobs) if (hypot(o.x - m.x, o.z - m.z) < o.burst) m.hp -= o.dmg * .7; } }
    }
    B.pops = B.pops.filter(o => o.life > 0);

    for (const o of B.shots) {
      o.life -= dt; o.vy -= o.g * dt;
      if (o.back) { const tx = b.x - o.x, ty = b.y + b.h * .5 - o.y, tz = b.z - o.z, d = hypot(tx, ty, tz) || 1; o.vx = tx / d * 30; o.vy = ty / d * 30; o.vz = tz / d * 30; if (d < b.r + .4) { o.life = 0; o.land = 0; hurtBoss(B, 13, o.x, o.y, o.z); ev(B, 'burst', { x: o.x, y: o.y, z: o.z }); } }
      else if (o.home) { const v = hypot(o.vx, o.vz), a = atan2(o.vx, o.vz), n = a + clamp(wrap(atan2(p.x - o.x, p.z - o.z) - a), -o.home * dt, o.home * dt); o.vx = sin(n) * v; o.vz = cos(n) * v; }
      o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      if (!o.back) { if (touching(p, o.x, o.y, o.z, o.r) && (hurt(B, o.x, o.z) || p.dash <= 0 && p.inv <= 0)) o.life = 0; else if (o.life <= 0 && o.land) { ev(B, 'splat', { x: o.x, z: o.z, k: o.kind }); if (hypot(p.x - o.x, p.z - o.z) < o.land && p.y < 1) hurt(B, o.x, o.z); } if (!o.land && hypot(o.x, o.z) > S.R + 3) o.life = 0; }
    }
    B.shots = B.shots.filter(o => o.life > 0);

    for (const o of B.rings) { o.r += o.v * dt; const d = hypot(p.x - o.x, p.z - o.z); if (abs(d - o.r) < o.w + .1 && p.y < o.h) { const a = atan2(p.x - o.x, p.z - o.z); if (!o.gaps || !o.gaps.some(g => abs(wrap(a - g)) < o.gw)) hurt(B, o.x, o.z); } }
    B.rings = B.rings.filter(o => o.r < S.R * 2.1);

    for (const o of B.zones) { o.t += dt; if (o.chase && o.t > .3) { const dx = p.x - o.x, dz = p.z - o.z, d = hypot(dx, dz) || 1, v = min(o.chase * dt, d); o.x += dx / d * v; o.z += dz / d * v; b.x += (o.x - b.x) * min(1, dt * 4); b.z += (o.z - b.z) * min(1, dt * 4); } if (!o.lit && o.t >= o.warn) { o.lit = true; if (!o.soft) ev(B, 'boom', { x: o.x, z: o.z, k: o.kind, r: o.r }); } if (o.lit && !o.soft && o.t < o.warn + o.on && inZone(o, p.x, p.z) && p.y < 5) hurt(B, o.x, o.z); }
    B.zones = B.zones.filter(o => o.t < o.warn + o.on);

    for (const o of B.beams) { o.t += dt; const lit = o.t >= o.warn; if (lit) { o.a += o.track ? clamp(wrap(aim(B) - o.a), -o.track * dt, o.track * dt) : o.spin * dt; if (!o.lit) { o.lit = true; if (o.on) ev(B, 'zap'); } } const x = o.x === undefined ? b.x : o.x, z = o.z === undefined ? b.z : o.z; if (lit && o.t < o.warn + o.on) { const dx = p.x - x, dz = p.z - z, f = dx * sin(o.a) + dz * cos(o.a), sd = abs(dx * cos(o.a) - dz * sin(o.a)); if (f > 0 && f < o.len && sd < o.w + .28 && p.y < o.h) hurt(B, p.x - sin(o.a), p.z - cos(o.a)); } }
    B.beams = B.beams.filter(o => o.t < o.warn + o.on);

    for (const m of B.mobs) {
      m.t += dt; m.hit = max(0, (m.hit || 0) - dt); const dx = p.x - m.x, dz = p.z - m.z, d = hypot(dx, dz) || 1; let v = m.v * B.pace;
      if (m.kind === 'hop') { const u = m.t % 1; m.y = u < .5 ? 0 : 6 * (u - .5) * (1 - u) * 4; v *= u < .5 ? 0 : 2; } else if (m.kind === 'drone') { v *= sign(d - 6.5) * min(1, abs(d - 6.5)); if (m.t > 2) { m.t = 0; const a = atan2(dx, dz); B.shots.push({ id: ++B.n, x: m.x, y: 1.4, z: m.z, vx: sin(a) * 9, vy: 0, vz: cos(a) * 9, r: .4, g: 0, life: 5, kind: 'orb', hot: rnd(B) < .5 }); ev(B, 'tick'); } }
      if (B.t - m.born > .5) { m.x += dx / d * v * dt; m.z += dz / d * v * dt; if (m.kind !== 'drone' && touching(p, m.x, m.y + .5, m.z, m.r) && hurt(B, m.x, m.z)) m.hp = 0; } m.face = atan2(dx, dz); inside(m, .6);
      for (const n of B.mobs) if (n !== m) { const q = hypot(m.x - n.x, m.z - n.z); if (q < 1.4 && q > 0) { m.x += (m.x - n.x) / q * dt * 3; m.z += (m.z - n.z) / q * dt * 3; } }
      if (m.hp <= 0) { ev(B, 'burst', { x: m.x, y: m.y + .6, z: m.z }); if (p.show <= 0) p.meter = min(100, p.meter + 5); }
    }
    B.mobs = B.mobs.filter(m => m.hp > 0);
  };
}
if (typeof module !== 'undefined') module.exports = Sim;
