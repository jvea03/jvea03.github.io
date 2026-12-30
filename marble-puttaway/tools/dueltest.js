/* Checks Marble Duel without a browser:  node tools/dueltest.js [matches per rival]   (stops early after 40 seconds; set SECONDS for a longer, surer run)
   A decent, average player meets every rival in their arena. Later rivals should win more often, every match must finish,
   the two sides should come out even, and going first should not decide the point. Arenas run side by side. */
require('../js/physics.js'); require('../js/rules.js'); require('../js/courses.js'); require('../js/duel.js');
const { Duel, Bot, RIVALS, ARENAS, ENVS, inPoly } = globalThis.MP, games = +process.argv[2] || 12, only = process.argv[3];
const YOU = { err: .026, tries: 60, steady: 2, hit: 1, plan: .8, safe: .6, bank: 0, soft: 0 };
if (!only) {
  let left = RIVALS.length, bad = 0; const out = [];
  RIVALS.forEach((r, i) => { let s = ''; const p = require('child_process').spawn(process.execPath, [__filename, games, r.env]); p.stdout.on('data', d => s += d); p.stderr.on('data', d => s += d); p.on('close', c => { out[i] = s; bad += c ? 1 : 0; if (!--left) { console.log(out.join('') + (bad ? bad + ' arenas had problems' : 'All good')); process.exit(bad ? 1 : 0); } }); });
} else {
  const i = RIVALS.findIndex(r => r.env === only), r = RIVALS[i], arena = ARENAS[i]; let bad = 0; const fail = t => { bad++; console.log('  FAIL ' + t); };
  function match(pair, first) {
    const g = new Duel(arena, first), st = { shots: 0, points: 0, opener: 0, side: 0, own: 0, stale: 0, ms: 0, starter: 0 }; let starter = first, opening = true;
    g.listener = (t, d) => {
      if (t === 'point') { st.points++; if (opening) st.opener++; if (d.to === starter) st.starter++; if (d.to === 0) st.side++; if (d.own) st.own++; }
      if (t === 'turn') { if (d.stale) st.stale++; if (d.round || d.stale) { starter = g.turn; opening = true; } else if (!d.again) opening = false; }
    };
    while (g.state !== 'won' && g.shots < 400) {
      const t0 = process.hrtime.bigint(), b = new Bot(g, pair[g.turn]), s = b.think(1e9); st.ms = Math.max(st.ms, Number(process.hrtime.bigint() - t0) / 1e6);
      while (g.world.t < b.fireAt) g.step();
      if (g.state === 'aim' && !g.shoot(s.angle, s.power)) { let k = 0; while (!g.world.settled && k++ < 4000) g.step(); continue; }
      let n = 0; while ((g.state === 'roll' || g.state === 'point') && n++ < 6000) g.step();
      if (n >= 6000) { fail('a shot never settled'); break; }
      for (const m of g.players) if (!isFinite(m.x + m.y) || (m.state === 'on' && !inPoly(arena.outline, m.x, m.y))) fail('a marble was lost');
    }
    if (g.state !== 'won') fail('no winner'); st.shots = g.shots; st.won = g.winner; return st;
  }
  const add = (a, b) => { for (const k in b) a[k] = k === 'ms' ? Math.max(a[k] || 0, b[k]) : (a[k] || 0) + b[k]; return a; }, pc = (a, b) => Math.round(100 * a / b) + '%', A = {}, B = {};
  const stop = Date.now() + (+process.env.SECONDS || 40) * 1000; let played = 0; for (let k = 0; k < games && Date.now() < stop; k++) { played++; const m = match([YOU, r], k % 2); m.you = m.won ? 0 : 1; add(A, m); add(B, match([YOU, YOU], k % 2)); }
  console.log(`${ENVS[r.env].host.padEnd(13)} average player wins ${pc(A.you, played)} of ${played}, ${(A.shots / played).toFixed(0)} shots a match, own goals ${pc(A.own, A.points)}, no-score restarts ${A.stale}, slowest think ${A.ms.toFixed(0)} ms\n   two equal players: left side scores ${pc(B.side, B.points)}, starter scores ${pc(B.starter, B.points)}, over before the other had a go ${pc(B.opener, B.points)}, ${(B.shots / B.points).toFixed(1)} shots a point`);
  // Wild play: nothing may get stuck, lost or trapped
  const g = new Duel(arena, 0);
  for (let k = 0; k < 250; k++) { if (g.state === 'won') { g.scores = [0, 0]; g.reset(); } let n = 0; while (!g.world.settled && n++ < 6000) g.step(); g.shoot(Math.random() * 7, Math.random()); n = 0; while (g.state !== 'aim' && g.state !== 'won' && n++ < 6000) g.step(); if (n >= 6000) { fail('random shot never settled'); break; } }
  process.exit(bad ? 1 : 0);
}
