/* Checks every course without a browser:  node tools/simtest.js [games per course] [only this course, or 0] [seed] [regular, peewee, steely or boulder]
   A pretend player picks a sensible shot, then plays it with a slightly shaky hand (about 1 degree off, 3% power, 0.12 seconds late),
   and plans again from wherever the marbles stop. If it finishes every time near par, the course needs skill, not luck. */
require('../js/physics.js'); require('../js/rules.js'); require('../js/courses.js');
const { COURSES, StrokePlay, World, HOLE_R, MARBLE_R, starsFor } = globalThis.MP;
const games = +process.argv[2] || 2, only = +process.argv[3] || 0, type = process.argv[5] || 'regular';
let seed = 7 + (+process.argv[4] || 0) * 1009; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.73;
let bad = 0; const fail = t => { bad++; console.log('  FAIL ' + t); };

// How far the target still has to travel, going round walls and through pipes
function distances(c) {
  const G = 16, W = 80, H = 45, w = new World(c), d = new Float32Array(W * H).fill(1e9), q = [];
  const ok = new Uint8Array(W * H); w.live = [];
  for (let i = 0; i < W * H; i++) { const x = (i % W + .5) * G, y = ((i / W | 0) + .5) * G; ok[i] = w.isFree(x, y, MARBLE_R - 3) || Math.hypot(x - c.hole.x, y - c.hole.y) < HOLE_R + MARBLE_R ? 1 : 0; }
  const at = (x, y) => (y / G | 0) * W + (x / G | 0), links = {};
  for (const t of c.tubes || []) { (links[at(t.b.x, t.b.y)] = links[at(t.b.x, t.b.y)] || []).push(at(t.a.x, t.a.y)); (links[at(t.a.x, t.a.y)] = links[at(t.a.x, t.a.y)] || []).push(at(t.b.x, t.b.y)); ok[at(t.a.x, t.a.y)] = ok[at(t.b.x, t.b.y)] = 1; }
  const s = at(c.hole.x, c.hole.y); d[s] = 0; q.push(s);
  while (q.length) { let k = 0; for (let i = 1; i < q.length; i++) if (d[q[i]] < d[q[k]]) k = i; const i = q.splice(k, 1)[0];
    const go = (j, l) => { if (ok[j] && d[i] + l < d[j] - .01) { d[j] = d[i] + l; if (!q.includes(j)) q.push(j); } };
    for (const [a, b, l] of [[1, 0, 16], [-1, 0, 16], [0, 1, 16], [0, -1, 16], [1, 1, 22.6], [1, -1, 22.6], [-1, 1, 22.6], [-1, -1, 22.6]]) { const x = i % W + a, y = (i / W | 0) + b; if (x >= 0 && y >= 0 && x < W && y < H) go(y * W + x, l); }
    for (const j of links[i] || []) go(j, 60); }
  return (x, y) => { let b = 1e9; for (let a = -1; a < 2; a++) for (let e = -1; e < 2; e++) { const v = d[at(x + a * G, y + e * G)]; if (v < b) b = v; } return b; };
}
function run(game, a, p, dt) { const f = game.fork(); f.shoot(a, p); let n = 0; while (f.state === 'roll' && n++ < 4800) f.step(dt); if (f.state === 'roll') f.stuck = true; return f; }
function score(f, dist, before) {
  if (f.state === 'won') return -500;
  let s = dist(f.target.x, f.target.y) + (f.penalties - before) * 700; const { shooter: a, target: b } = f;
  // Being far from the target, or in front of it, makes the next shot harder
  s += Math.min(400, Math.abs(dist(a.x, a.y) - dist(b.x, b.y) - 120)) * .35;
  if (f.world.still.length && !clear(f)) s += 180;
  return s;
}
function clear(f) { const a = f.shooter, b = f.target, n = Math.hypot(b.x - a.x, b.y - a.y) / 20 | 0; for (let i = 1; i < n - 2; i++) { const k = i / n; if (!f.world.isFree(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, 12, a)) return false; } return true; }
function plan(game, dist) {
  const a = game.shooter, b = game.target, to = Math.atan2(b.y - a.y, b.x - a.x), d = Math.hypot(b.x - a.x, b.y - a.y), wide = Math.asin(Math.min(1, 42 / d)), list = [];
  const tryIt = (g, p) => list.push({ g, p, s: score(run(game, g, p, 1 / 110), dist, game.penalties) + rnd() * Math.max(0, game.strokes - 8) * 40 }) /* going badly: try something different */;
  for (const p of [.24, .38, .54, .74, 1]) { for (let i = -9; i <= 9; i++) tryIt(to + wide * i / 9.5, p); for (let i = 0; i < 36; i++) tryIt(i / 36 * Math.PI * 2, p); }
  list.sort((x, y) => x.s - y.s);
  let best = null; for (const c of list.slice(0, 14)) { let t = 0; for (let i = 0; i < 5; i++) t += score(run(game, c.g + gauss() * .017, c.p * (1 + gauss() * .03)), dist, game.penalties); if (!best || t < best.t) best = { g: c.g, p: c.p, t }; }
  return best;
}

if (!only) return all();
for (const c of COURSES) {
  if (c.n !== only) continue;
  const w = new World(c), dist = distances(c), tally = {}; let sum = 0, pens = 0, low = 99, most = 0;
  if (!w.isFree(...c.shooter, 22) || !w.isFree(...c.target, 22)) fail(c.name + ': a marble starts inside something');
  if (dist(...c.target) > 1e8) fail(c.name + ': no way through to the hole');
  for (let i = 0; i < games; i++) {
    const g = new StrokePlay(c); const wait = rnd() * 1200 | 0; for (let k = 0; k < wait; k++) g.step();
    while (g.state !== 'won' && g.strokes < 30) {
      g.useType(type); const m = plan(g, dist); for (let k = rnd() * 58 | 0; k > 0; k--) g.step();
      g.shoot(m.g + gauss() * .017, m.p * (1 + gauss() * .03)); let n = 0; while (g.state === 'roll' && n++ < 9600) g.step();
      if (g.state === 'roll') { fail(c.name + ': a shot never settled'); break; }
      for (const q of g.world.marbles) if (!isFinite(q.x + q.y)) fail(c.name + ': a marble went missing');
    }
    if (g.state !== 'won') fail(`${c.name}: not finished in 30 strokes, target at ${g.target.x | 0},${g.target.y | 0} shooter ${g.shooter.x | 0},${g.shooter.y | 0}`);
    sum += g.strokes; pens += g.penalties; low = Math.min(low, g.strokes); most = Math.max(most, g.strokes); tally[starsFor(g.strokes, c.par)] = (tally[starsFor(g.strokes, c.par)] || 0) + 1;
  }
  console.log(`${String(c.n).padStart(2)} ${c.name.padEnd(15)} par ${c.par}  average ${(sum / games).toFixed(1)}  best ${low}  worst ${most}  penalties ${(pens / games).toFixed(2)}  stars 3/2/1: ${tally[3] || 0}/${tally[2] || 0}/${tally[1] || 0}`);
}

// Wild play: random shots with random marbles from the bag must never break anything
{ const c = COURSES[only - 1], g = new StrokePlay(c); for (let i = 0; i < 40; i++) { if (g.state === 'won') { g.state = 'aim'; g.world.place(g.target, ...c.target); } g.useType(globalThis.MP.TYPES[rnd() * 4 | 0].id); g.shoot(rnd() * 7, rnd()); let n = 0; while (g.state === 'roll' && n++ < 9600) g.step(); if (g.state === 'roll') { fail(c.name + ': random shot never settled'); break; }
  if (g.state === 'aim') for (const m of g.world.marbles) if (m.state !== 'on' || !globalThis.MP.inPoly(c.outline, m.x, m.y)) fail(c.name + ': marble left off the course'); } }
process.exit(bad ? 1 : 0);

// With no course named, test them all side by side, leaving one processor core free
function all() {
  const { spawn } = require('child_process'), left = [], out = COURSES.map(() => []); let on = 0, broke = 0;
  for (let g = 0; g < games; g++) for (const c of COURSES) left.push([c.n, g]);
  const next = () => { while (on < Math.max(1, require('os').cpus().length - 1) && left.length) { const [n, g] = left.pop(); on++; let s = ''; const p = spawn(process.execPath, [__filename, 1, n, g + (+process.argv[4] || 0), type]); p.stdout.on('data', d => s += d); p.stderr.on('data', d => s += d);
    p.on('close', code => { on--; if (code) { broke++; console.log(s); } const m = /average ([\d.]+).*penalties ([\d.]+)/.exec(s); if (m) out[n - 1].push([+m[1], +m[2]]); if (left.length) next(); else if (!on) {
      COURSES.forEach((c, i) => { const r = out[i], k = [0, 0, 0, 0], a = f => (r.reduce((t, x) => t + x[f], 0) / r.length).toFixed(1); r.forEach(x => k[starsFor(x[0], c.par)]++); console.log(String(c.n).padStart(2), c.name.padEnd(15), 'par', c.par, ' average', a(0), ' penalties', a(1), ' stars 3/2/1:', k.slice(1).reverse().join('/'), ' strokes', r.map(x => x[0]).sort((x, y) => x - y).join(' ')); });
      console.log(broke ? broke + ' games had problems' : 'All good (plus 40 random shots in each game)'); process.exit(broke ? 1 : 0); } }); } };
  next();
}