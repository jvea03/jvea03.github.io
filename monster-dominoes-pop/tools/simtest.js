/* Checks the rules, then has pretend players play whole games to see how long they last and what they score.
   node tools/simtest.js              the rules, then every player at the same time
   node tools/simtest.js rules        just the rules
   node tools/simtest.js careful 100  one player, 100 games.  Add EGG_STEP=0.006 and so on to try other numbers */
const R = require('../js/engine.js'), assert = require('assert');
const { SIZE, CELLS } = R;
const empty = () => new Array(CELLS).fill(0);
const at = (r, c) => r * SIZE + c;
const board = rows => rows.join('').split('').map(x => x === '.' ? 0 : +x);
const words = process.argv.slice(2).filter(a => !a.includes('=')), only = words[0];
for (const a of process.argv.slice(2)) if (a.includes('=')) { const [k, v] = a.split('='); assert(k in R.TUNE, k); R.TUNE[k] = +v; }
let checks = 0;
const test = (name, fn) => { fn(); checks++; console.log('  ok  ' + name); };

if (!only || only === 'rules') {
console.log('Rules');
test('points: 30, 60, 100, 150, then growing jumps', () => {
  assert.deepStrictEqual([2, 3, 4, 5, 6, 7, 8, 9].map(R.groupPoints), [0, 30, 60, 100, 150, 210, 280, 360]);
});
test('four turns cover the right squares, A and B swap', () => {
  assert.deepStrictEqual([0, 1, 2, 3].map(t => R.squares(2, 3, t)), [[17, 18], [17, 24], [18, 17], [24, 17]]);
});
test('edges and taken squares are refused', () => {
  const e = empty();
  assert(!R.fits(e, 0, 6, 0)); assert(R.fits(e, 0, 6, 1)); assert(!R.fits(e, 6, 0, 1)); assert(R.fits(e, 6, 0, 0));
  assert(!R.fits(e, -1, 0, 1)); assert(!R.fits(e, 0, -1, 0));
  e[at(3, 3)] = 1; assert(!R.fits(e, 3, 2, 0)); assert(!R.fits(e, 3, 3, 0)); assert(R.fits(e, 3, 4, 0));
});
test('three in a line clears, and the other half stays put', () => {
  const b = empty(); b[at(0, 0)] = b[at(0, 1)] = 1;
  const m = R.tryMove(b, [1, 2], 0, 2, 0);
  assert.strictEqual(m.points, 30); assert.strictEqual(m.groups.length, 1);
  assert.strictEqual(m.after[at(0, 3)], 2); assert.strictEqual(m.after.filter(Boolean).length, 1);
});
test('bent shapes count, diagonals do not', () => {
  let b = empty(); b[at(1, 1)] = b[at(2, 1)] = 3;
  assert.strictEqual(R.tryMove(b, [3, 4], 2, 2, 0).groups.length, 1);
  b = empty(); b[at(1, 1)] = b[at(2, 2)] = 3;
  assert.strictEqual(R.tryMove(b, [3, 4], 3, 3, 0).groups.length, 0);
});
test('no wrapping from one row to the next', () => {
  const b = empty(); b[at(0, 5)] = b[at(0, 6)] = 1;
  assert.strictEqual(R.tryMove(b, [1, 2], 1, 0, 0).groups.length, 0);
});
test('nothing falls: monsters over a hole stay', () => {
  const b = empty(); b[at(4, 0)] = b[at(4, 1)] = 1; b[at(3, 0)] = 5;
  const m = R.tryMove(b, [1, 2], 4, 2, 0);
  assert.strictEqual(m.after[at(3, 0)], 5); assert.strictEqual(m.after[at(4, 0)], 0);
});
test('two groups with one domino are a x2 combo', () => {
  const b = empty(); b[at(0, 0)] = b[at(0, 1)] = 1; b[at(0, 4)] = b[at(0, 5)] = b[at(1, 3)] = 2; b[at(6, 6)] = 4;
  const m = R.tryMove(b, [1, 2], 0, 2, 0);
  assert.strictEqual(m.groups.length, 2); assert.strictEqual(m.mult, 2); assert.strictEqual(m.points, (30 + 60) * 2);
});
test('twins joining two groups make one big group, not a combo', () => {
  const b = empty(); b[at(0, 0)] = b[at(0, 1)] = b[at(0, 4)] = b[at(0, 5)] = 1; b[at(6, 6)] = 4;
  const m = R.tryMove(b, [1, 1], 0, 2, 0);
  assert.strictEqual(m.groups.length, 1); assert.strictEqual(m.points, 150);
});
test('an empty board pays the bonus', () => {
  const b = empty(); b[at(0, 0)] = 1;
  const m = R.tryMove(b, [1, 1], 0, 1, 0);
  assert(m.cleared); assert.strictEqual(m.points, 30 + R.CLEAR_BONUS);
});
test('the game ends exactly when no two empty squares touch', () => {
  assert(!R.anyFit(board(['1.2.3.4', '.1.2.3.', '1.2.3.4', '.1.2.3.', '1.2.3.4', '.1.2.3.', '1.2.3.4'])));
  assert(R.anyFit(board(['1.2.3.4', '.1.2.3.', '1.2.3.4', '.1.2.3.', '1.2.3.4', '.1.2.3.', '1.2.3..'])));
  const g = new R.Game(1, board(['1212121', '2121212', '1212121', '2121212', '1212121', '2121212', '12121..']), [[3, 4], [1, 1]]);
  assert(!g.over); g.place(6, 5, 0); assert(g.over); assert.strictEqual(g.place(0, 0, 0), null);
});
test('same seed, same dominoes; different day, different dominoes', () => {
  const deal = s => { const d = new R.Dealer(R.hash(s)); return Array.from({ length: 200 }, (_, i) => d.piece(i).join('')).join(' '); };
  assert.strictEqual(deal('day 2027-01-01'), deal('day 2027-01-01')); assert.notStrictEqual(deal('day 2027-01-01'), deal('day 2027-01-02'));
});
test('all five monsters turn up about equally', () => {
  const n = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let s = 0; s < 1000; s++) { const d = new R.Dealer(s * 31 + 5); for (let i = 0; i < 20; i++) for (const k of d.piece(i)) n[k]++; }
  for (let k = 1; k <= 5; k++) assert(Math.abs(n[k] / 40000 - .2) < .015);
});
test('2,000 random moves (eggs too) agree with a second, slower way of finding groups', () => {
  const rnd = R.random(9); let g = new R.Game(77), n = 0;
  while (n < 2000) {
    if (g.over) g = new R.Game(1000 + n);
    const r = Math.floor(rnd() * 7), c = Math.floor(rnd() * 7), t = Math.floor(rnd() * 4), before = g.cells.slice(), p = g.piece, m = g.place(r, c, t);
    if (!m) continue;
    n++;
    // label spreading instead of flood fill
    const b = before.slice(); b[m.at[0]] = p[0]; b[m.at[1]] = p[1];
    const lab = b.map((v, i) => v ? i : -1);
    for (let go = true; go;) { go = false; for (let i = 0; i < CELLS; i++) for (const j of R.near[i]) if (b[i] && b[i] === b[j] && lab[j] < lab[i]) { lab[i] = lab[j]; go = true; } }
    const size = {}; lab.forEach((l, i) => { if (l >= 0 && b[i] < 6) size[l] = (size[l] || 0) + 1; });
    const gone = b.map((v, i) => v > 0 && v < 6 && size[lab[i]] >= 3);
    assert.deepStrictEqual(g.cells, b.map((v, i) => gone[i] ? 0 : v >= 6 && R.near[i].some(j => gone[j]) ? (v === 7 ? 6 : 0) : v));
  }
});

test('eggs never match, crack beside a clear, and crack once', () => {
  const b = empty(); b[at(0, 0)] = b[at(0, 1)] = 1; b[at(1, 0)] = b[at(1, 1)] = b[at(1, 2)] = R.EGG; b[at(3, 3)] = R.EGG;
  let m = R.tryMove(b, [1, 2], 0, 2, 0);
  assert.strictEqual(m.eggs.length, 3); assert.strictEqual(m.points, 30 + 3 * R.EGG_POINTS); assert.strictEqual(m.after[at(3, 3)], R.EGG);
  const e = empty(); e[0] = e[1] = R.EGG; m = R.tryMove(e, [R.EGG, 2], 0, 2, 0); assert.strictEqual(m.groups.length, 0);
});
test('a thick egg takes two clears, one crack per clear even when several monsters touch it', () => {
  const b = empty(); b[at(0, 0)] = b[at(0, 1)] = 1; b[at(1, 1)] = R.THICK; b[at(1, 0)] = 1;
  const m = R.tryMove(b, [1, 2], 0, 2, 0);
  assert.strictEqual(m.after[at(1, 1)], R.EGG); assert.deepStrictEqual([m.eggs.length, m.chips.length, m.points], [0, 1, 60]);
});
test('no eggs early, first one on time, never two on one domino', () => {
  for (let s = 0; s < 50; s++) { const d = new R.Dealer(s), F = R.TUNE.EGG_FROM;
    for (let i = 0; i < 400; i++) { const n = d.piece(i).filter(k => k >= R.EGG).length; assert(n < 2); if (i < F) assert(!n); if (i === F) assert(n); } }
});
console.log(checks + ' rule checks passed');
}

/* ---- pretend players ---- */
const moves = cells => { const out = []; for (let t = 0; t < 4; t++) for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if (R.fits(cells, r, c, t)) out.push([r, c, t]); return out; };
function worth(cells) {            // how healthy a board looks
  let v = 0;
  for (let i = 0; i < CELLS; i++) {
    if (cells[i]) { v -= 8; for (const n of R.near[i]) if (cells[n] === cells[i]) v += 5; else if (!cells[n]) v += 1; }
    else if (!R.near[i].some(n => !cells[n])) v -= 6;
  }
  return v;
}
const players = {
  random: (g, rnd) => { const m = moves(g.cells); return m[Math.floor(rnd() * m.length)]; },
  casual: (g, rnd) => {            // takes the best clear it spots, looks at only some of the board
    let best = null, top = -1e9;
    for (const m of moves(g.cells)) { if (rnd() < .45 && best) continue; const x = R.tryMove(g.cells, g.piece, ...m), v = x.points + worth(x.after) * .5 + rnd() * 12; if (v > top) { top = v; best = m; } }
    return best;
  },
  beginner: (g, rnd) => {          // glances at a dozen places, takes a clear if one is there, otherwise puts like near like
    let best = null, top = -1e9; const list = moves(g.cells);
    for (let i = 0; i < 12; i++) { const m = list[Math.floor(rnd() * list.length)], x = R.tryMove(g.cells, g.piece, ...m), v = x.points + worth(x.after) * .5 + rnd() * 20; if (v > top) { top = v; best = m; } }
    return best;
  },
  careful: g => {
    let best = null, top = -1e9;
    for (const m of moves(g.cells)) { const x = R.tryMove(g.cells, g.piece, ...m), v = x.points * .3 + worth(x.after); if (v > top) { top = v; best = m; } }
    return best;
  },
  planner: g => {                  // uses the next domino too
    const list = moves(g.cells).map(m => { const x = R.tryMove(g.cells, g.piece, ...m); return { m, x, v: x.points * .3 + worth(x.after) }; }).sort((a, b) => b.v - a.v).slice(0, 12);
    let best = null, top = -1e9;
    for (const o of list) {
      let v = -500;
      for (const m of moves(o.x.after)) { const y = R.tryMove(o.x.after, g.next(1), ...m); v = Math.max(v, o.x.points * .3 + y.points * .3 + worth(y.after)); }
      if (v > top) { top = v; best = o.m; }
    }
    return best;
  }
};
const LIMIT = 600, COUNT = { random: 200, beginner: 200, casual: 100, careful: 60, planner: 8 };
const pick = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
/* plays every step-th game, so several processes can share one player's games */
function play(name, games, first, step) {
  const move = players[name], out = { len: [], score: [], at60: [], big: [], combos: 0, clears: 0, capped: 0 };
  for (let i = first; i < games; i += step) {
    const g = new R.Game(i * 7919 + 3), rnd = R.random(i + 1); let mark = null;
    while (!g.over && g.stats.placed < LIMIT) { g.place(...move(g, rnd)); if (g.stats.placed === 60) mark = g.score; }
    out.len.push(g.stats.placed); out.score.push(g.score); out.at60.push(mark === null ? g.score : mark); out.big.push(g.stats.biggest);
    out.combos += g.stats.combos; out.clears += g.stats.clears; if (!g.over) out.capped++;
  }
  return out;
}
function report(name, games, parts) {
  const sum = k => parts.reduce((n, p) => n + p[k], 0);
  const f = k => { const a = parts.flatMap(p => p[k]).sort((x, y) => x - y); return [.1, .5, .9].map(p => pick(a, p)).join(' / '); };
  console.log(`  ${name.padEnd(8)} (${games}) dominoes ${f('len')}   score ${f('score')}   by 60 ${f('at60')}   biggest ${f('big')}   combos/game ${(sum('combos') / games).toFixed(1)}   clears/game ${(sum('clears') / games).toFixed(2)}   never ended ${sum('capped')}`);
}
if (process.send && only) process.send(play(only, +words[1], +words[2], +words[3]));      // a helper process
else if (!only || players[only]) {
  const names = only ? [only] : Object.keys(players), jobs = [], parts = {}, tune = process.argv.slice(2).filter(a => a.includes('='));
  console.log('\nPretend players: unlucky / usual / lucky game');
  for (const n of names) { const games = +words[1] || COUNT[n], step = n === 'random' ? 1 : Math.min(8, games); parts[n] = { games, step, got: [] }; for (let i = 0; i < step; i++) jobs.push([n, games, i, step]); }
  const helpers = Math.max(1, Math.min(8, require('os').cpus().length - 3));               // leave the computer some room
  const next = () => {
    const j = jobs.pop(); if (!j) return;
    const c = require('child_process').fork(__filename, [...j.map(String), ...tune]);
    let ok = false; c.on('message', m => { ok = true; const p = parts[j[0]]; p.got.push(m); if (p.got.length === p.step) report(j[0], p.games, p.got); });
    c.on('exit', () => { if (!ok) { console.log('  a helper failed: ' + j); process.exitCode = 1; } next(); });
  };
  for (let i = 0; i < helpers; i++) next();
}
