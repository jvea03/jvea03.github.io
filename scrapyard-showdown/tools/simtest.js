/* Headless checks for driving, collisions, loadouts and full derbies.  node tools/simtest.js */
const path = require('path');
for (const f of ['util', 'data/parts', 'data/world', 'sim', 'ai', 'boss', 'progress']) require(path.join(__dirname, '..', 'js', f + '.js'));
const SS = globalThis.SS;
const DT = 1 / 60;
let fails = 0;
const ok = (cond, label, info = '') => { if (!cond) fails++; console.log((cond ? 'PASS ' : 'FAIL ') + label + (info ? '  ' + info : '')); };
const run = (sim, secs, each) => { for (let i = 0; i < secs / DT; i++) { if (each) each(); sim.step(DT); sim.events.length = 0; } };

/* An empty arena for measuring one thing at a time. */
SS.ARENAS.flat = { name: 'Flat', half: 500, circles: [], boxes: [], ramps: [], mounds: [], sweepers: [], props: [], pickups: [[0, 400]] };
SS.MODES.lab = { name: 'Lab', rivals: 1, dummies: false, over: () => false };
const lab = (a, b) => {
  const sim = SS.createSim({ arena: 'flat', mode: 'lab', difficulty: 'regular', seed: 5, loadout: a });
  const [p, q] = sim.vehicles;
  q.ai = null; q.loadout = SS.cleanLoadout(b); q.stats = SS.computeStats(q.loadout); q.hp = q.maxHp = q.stats.hp;
  q.r = q.stats.wid / 2;
  Object.assign(p, { x: 0, y: 0, z: 0, h: 0 }); Object.assign(q, { x: 0, y: 0, z: 200, h: 0 });
  return [sim, p, q];
};

console.log('--- driving');
const measure = load => {
  const [sim, p, q] = lab(load);
  q.x = 300;
  p.input.throttle = 1;
  run(sim, 1); const early = p.speed;
  run(sim, 7); const top = p.speed;
  p.input.steer = 1; const h0 = p.h; run(sim, 0.5);
  return { early, top, turned: SS.wrap(p.h - h0) };
};
const res = {};
for (const c of ['cart', 'pickup', 'monster']) {
  res[c] = measure({ chassis: c });
  console.log(c.padEnd(8), 'after 1s', res[c].early.toFixed(1), 'm/s  top', res[c].top.toFixed(1), ' turn', res[c].turned.toFixed(2), 'rad');
}
ok(res.cart.early > res.pickup.early && res.pickup.early > res.monster.early, 'lighter accelerates faster');
ok(res.cart.top > res.monster.top, 'cart outruns monster truck');
ok(res.pickup.turned < -0.5, 'steering right turns right (heading decreases)');

{
  const slide = brake => {
    const [sim, p, q] = lab({}); q.x = 300;
    p.input.throttle = 1; run(sim, 4);
    p.input.steer = 1; p.input.brake = brake;
    let max = 0;
    run(sim, 0.8, () => { max = Math.max(max, Math.abs(p.vx * -Math.cos(p.h) + p.vz * Math.sin(p.h))); });
    return max;
  };
  const grip = slide(false), drift = slide(true);
  ok(drift > grip * 1.6, 'handbrake drifts', `side speed ${grip.toFixed(1)} vs ${drift.toFixed(1)}`);
}

console.log('--- collisions');
const crash = (a, b, qh) => {
  const [sim, p, q] = lab(a, b);
  Object.assign(q, { z: 22, h: qh }); p.vz = 22; p.input.throttle = 1;
  run(sim, 1.6);
  return { dealt: q.maxHp - q.hp, took: p.maxHp - p.hp, moved: q.z - 22, p, q };
};
{
  const nose = crash({}, {}, Math.PI), flank = crash({}, {}, Math.PI / 2), heavy = crash({ chassis: 'monster', armor: 'plate' }, {}, Math.PI / 2), light = crash({ chassis: 'cart' }, {}, Math.PI / 2);
  console.log('into flank: dealt', flank.dealt.toFixed(0), 'took', flank.took.toFixed(0), '| head-on: dealt', nose.dealt.toFixed(0), 'took', nose.took.toFixed(0));
  console.log('heavy into flank', heavy.dealt.toFixed(0), 'light into flank', light.dealt.toFixed(0));
  ok(flank.dealt > nose.dealt, 'side hits hurt more than head-on');
  ok(flank.dealt > flank.took * 2, 'the rammer comes off better than the rammed');
  ok(heavy.dealt > flank.dealt && flank.dealt > light.dealt, 'weight adds damage');
  ok(heavy.moved > light.moved, 'heavy vehicles shove further');
  ok(flank.dealt < 120, 'one hit is not a knockout', flank.dealt.toFixed(0));
}

console.log('--- ramps, flips, walls');
{
  const sim = SS.createSim({ mode: 'derby', seed: 2 });
  for (const v of sim.vehicles.slice(1)) { v.alive = false; v.x = 50; v.z = 50 - v.id * 6; }
  const p = sim.player, r = sim.arena.ramps[0];
  Object.assign(p, { x: r.x - Math.sin(r.rot) * 14, z: r.z - Math.cos(r.rot) * 14, y: 0, h: r.rot, vx: Math.sin(r.rot) * 22, vz: Math.cos(r.rot) * 22 });
  p.input.throttle = 1;
  let air = 0, peak = 0;
  run(sim, 2, () => { if (!p.grounded) air += DT; peak = Math.max(peak, p.y); });
  ok(air > 0.4 && peak > 3, 'ramp launches the car', `air ${air.toFixed(2)}s peak ${peak.toFixed(1)}m`);
  ok(p.t.flip === 0 && Math.abs(p.roll) < 0.5, 'and it lands upright');
  Object.assign(p, { y: 5, grounded: false, roll: 2.9, vy: 0, vx: 0, vz: 0, rv: 0, t: { ...p.t, air: 0.5 } });
  p.input.throttle = 0;
  run(sim, 0.8); ok(p.t.flip > 0, 'landing on the roof flips you');
  run(sim, 4); ok(p.t.flip === 0 && Math.abs(p.roll) < 0.2 && p.grounded, 'flip recovers by itself', 'roll ' + p.roll.toFixed(2));
  Object.assign(p, { x: 40, z: 0, y: 0, h: Math.PI / 2 }); p.input.throttle = 1;
  run(sim, 4); ok(Math.abs(p.x) <= 55 && Math.abs(p.z) <= 55, 'walls keep you in');
}

console.log('--- full derbies (the spare car is computer-driven)');
const winners = {};
let total = 0, longest = 0, how = {};
const N = 24;
for (let seed = 1; seed <= N; seed++) {
  const sim = SS.createSim({ mode: 'derby', difficulty: 'regular', seed: seed * 977, player: false });
  let bad = false;
  for (let i = 0; i < 240 / DT && !sim.over; i++) {
    sim.step(DT);
    for (const e of sim.events) if (e.type === 'damage') how[e.how] = (how[e.how] || 0) + e.amount;
    sim.events.length = 0;
    if (i % 60 === 0) for (const v of sim.vehicles) if (![v.x, v.y, v.z, v.hp, v.roll].every(Number.isFinite) || Math.abs(v.x) > 58) bad = true;
  }
  const w = sim.vehicles.find(v => v.alive);
  if (!sim.over || bad) { ok(false, 'derby ' + seed + ' finishes cleanly', JSON.stringify({ over: sim.over, bad })); continue; }
  winners[w ? w.name : 'nobody'] = (winners[w ? w.name : 'nobody'] || 0) + 1;
  total += sim.time; longest = Math.max(longest, sim.time);
}
console.log('average length', (total / N).toFixed(0), 's, longest', longest.toFixed(0), 's');
console.log('winners', winners);
console.log('damage by cause', Object.fromEntries(Object.entries(how).map(([k, v]) => [k, Math.round(v)])));
ok(total / N > 45 && total / N < 180, 'derbies last a sensible time');
ok(Object.keys(winners).length >= 4, 'several different drivers can win');

console.log('--- Big Betty');
{
  const fight = () => { const s = SS.createSim({ mode: 'boss', difficulty: 'regular', seed: 4 }); return [s, s.player, s.boss]; };
  let [sim, p, b] = fight();
  const hit = (dx, dz) => { b.h = 0; Object.assign(p, { x: b.x + dx, z: b.z + dz }); const h = b.hp; sim.damage(b, 20, p, 'glove'); return h - b.hp; };
  ok(hit(0, -8) > hit(8, 0) * 3 && hit(8, 0) > hit(0, 8) * 2, 'tail hurts most, nose least');
  [sim, p, b] = fight();
  Object.assign(b, { x: 30, z: 0, h: Math.PI / 2 }); Object.assign(p, { x: 10, z: 40 });
  Object.assign(b.brain, { state: 'charge', t: 0, dir: Math.PI / 2 });
  run(sim, 1.5); ok(b.brain.state === 'daze', 'charging into something solid dazes her');
  const wave = y => {
    const [s, q, v] = fight();
    Object.assign(v, { x: 30, z: 40 }); v.brain.state = 'daze'; v.brain.t = 0;
    Object.assign(q, { x: -14, z: -14, y, vy: y ? 3 : 0, grounded: !y });
    s.waves.push({ id: 1, x: -14, z: -22, y: 0, r: 6, max: 17, hit: false });
    run(s, 0.4); return q.maxHp - q.hp;
  };
  ok(wave(0) > 5 && wave(3) === 0, 'shockwave hits on the ground, not in the air');
  [sim, p, b] = fight();
  let bad = false;
  run(sim, 90, () => { p.hp = p.maxHp; if (![b.x, b.y, b.z].every(Number.isFinite) || Math.abs(b.x) > 58 || Math.abs(b.z) > 58) bad = true; });
  ok(!bad, 'she stays in the arena');
  sim.damage(b, 99999, p, 'bonk'); sim.step(DT); ok(sim.over, 'beating her ends the fight');
}

console.log('--- progression');
{
  const P = SS.progress;
  P.reset();
  ok(!P.equip('chassis', 'monster'), 'cannot equip what you do not own');
  ok(!P.buy('chassis', 'monster'), 'cannot buy without scrap');
  ok(P.buy('front', 'cannon') === false || P.save.scrap >= 0, 'scrap never goes negative');
  P.save.scrap = 5000;
  ok(P.buy('chassis', 'cart') || P.owns('chassis', 'cart'), 'can buy');
  ok(P.equip('chassis', 'cart') && P.loadout().chassis === 'cart', 'can equip');
  const r = P.finish({ difficulty: 'regular', place: 1, kos: 3, damage: 600, scrap: 16, props: 10, bigHit: 50, airMax: 1.2, won: true, chassis: 'cart' });
  ok(r.total > 300 && r.goals.length >= 5, 'winning pays scrap and achievements', `${r.total} scrap, ${r.goals.length} goals`);
  ok(!P.owns('ability', 'quake') && !P.buy('ability', 'quake'), 'the prize part cannot be bought');
  const w = P.finish({ mode: 'boss', boss: 'betty', difficulty: 'regular', won: true, damage: 1200, scrap: 0, time: 80 });
  ok(P.owns('ability', 'quake') && w.prize && P.finish({ mode: 'boss', boss: 'betty', difficulty: 'regular', won: true, damage: 1200, scrap: 0, time: 90 }).prize === null, 'beating Betty wins it, once', w.total + ' scrap');
  ok(P.GOALS.length * 3 === 30, 'exactly 30 arcade stars');
}
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
