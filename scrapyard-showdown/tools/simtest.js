/* Headless checks for driving, collisions, loadouts and full derbies.  node tools/simtest.js */
const path = require('path');
for (const f of ['util', 'data/parts', 'data/world', 'arsenal', 'modes', 'sim', 'ai', 'boss', 'progress']) require(path.join(__dirname, '..', 'js', f + '.js'));
const SS = globalThis.SS;
const DT = 1 / 60;
let fails = 0;
const ok = (cond, label, info = '') => { if (!cond) fails++; console.log((cond ? 'PASS ' : 'FAIL ') + label + (info ? '  ' + info : '')); };
const run = (sim, secs, each) => { for (let i = 0; i < secs / DT; i++) { if (each) each(); sim.step(DT); sim.events.length = 0; } };

/* An empty arena for measuring one thing at a time. */
const REAL = Object.keys(SS.ARENAS);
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
for (const c of Object.keys(SS.PARTS.chassis).filter(c => !SS.PARTS.chassis[c].hidden)) {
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
const N = 16;
for (let seed = 1; seed <= N; seed++) {
  const sim = SS.createSim({ mode: 'derby', arena: REAL[seed % REAL.length], difficulty: 'regular', seed: seed * 977, player: false });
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
ok(total / N > 40 && total / N < 180, 'derbies last a sensible time');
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

console.log('--- the other bosses');
for (const boss of ['compactor', 'sergeant', 'junkking']) {
  const fight = () => { const s = SS.createSim({ mode: 'boss', boss, difficulty: 'regular', seed: 4 }); return [s, s.player, s.boss]; };
  let [sim, p, b] = fight(), bad = false; const seen = new Set();
  run(sim, 80, () => { p.hp = p.maxHp; b.hp = b.maxHp * (sim.time < 25 ? 1 : sim.time < 50 ? 0.6 : 0.3); seen.add(b.brain.state); if (![b.x, b.y, b.z, p.x].every(Number.isFinite) || Math.abs(b.x) > 56 || Math.abs(b.z) > 56) bad = true; });
  const own = { compactor: ['suck', 'rest', 'rain'], sergeant: ['dig', 'erupt', 'rain'], junkking: ['call', 'wind', 'rest'] }[boss];
  ok(!bad && own.every(s => seen.has(s)), SS.BOSSES[boss].name + ' stays put and uses its own moves', [...seen].join(' '));
  b.buried = false; for (const m of sim.vehicles) if (m.minion) m.alive = false;
  sim.damage(b, 99999, p, 'bonk'); sim.step(DT); ok(sim.over && sim.won(p), 'and beating it wins');
}
{
  const s = SS.createSim({ mode: 'boss', boss: 'junkking', seed: 4 }), p = s.player, b = s.boss;
  const hit = () => { const h = b.hp; s.damage(b, 20, p, 'glove'); return h - b.hp; };
  const open = hit(); s.addMinion(0, b); ok(hit() < open * 0.3, 'a henchman shields the King');
  s.vehicles.find(v => v.minion).alive = false; ok(hit() > open * 0.9, 'and wrecking him drops the shield');
  const d = SS.createSim({ mode: 'boss', boss: 'sergeant', seed: 4 }); d.boss.buried = true; ok(d.damage(d.boss, 50, d.player, 'ram') === 0, 'nothing can be hit underground');
}

console.log('--- weapons, drivers, timed modes');
{
  const shoot = (slot, id, z, secs) => {
    const [sim, p, q] = lab({ front: 'none', [slot]: id });
    Object.assign(q, { z, h: 0 }); p.input[slot === 'front' ? 'fire' : 'fireRear'] = true;
    run(sim, secs); return q.maxHp - q.hp;
  };
  for (const [slot, id, z, secs] of [['front', 'cannon', 12, 2], ['front', 'glove', 7, 1], ['front', 'saw', 14, 2], ['front', 'rocket', 20, 2.5], ['front', 'flame', 9, 3], ['rear', 'bees', -10, 5], ['rear', 'cannon', -12, 2]]) {
    const dealt = shoot(slot, id, z, secs); ok(dealt > 5 && dealt < 130, id + ' (' + slot + ') hurts', dealt.toFixed(0));
  }
  const [sim, p, q] = lab({ rear: 'mine' }); p.input.fireRear = true; run(sim, 0.1); p.input.fireRear = false; run(sim, 1);
  const m = sim.mines[0]; Object.assign(q, { x: m.x, z: m.z }); p.z = 40; run(sim, 0.2); ok(q.hp < q.maxHp && !sim.mines.length, 'mine goes off under a rival');
  for (const id of Object.keys(SS.PARTS.ability)) {
    const [s, a, b] = lab({ ability: id }); b.z = 8; a.input.ability = true;
    let fine = true; run(s, 3, () => { a.input.ability = s.time < 0.1; if (![a.x, a.y, b.x, b.y].every(Number.isFinite)) fine = false; });
    ok(fine && a.cd.ability > 0 && !a.buried, 'special works: ' + id, 'dealt ' + (b.maxHp - b.hp).toFixed(0));
  }
  const base = SS.computeStats({});
  ok(Object.keys(SS.PARTS.driver).filter(d => d !== 'guy').every(d => { const s = SS.computeStats({ driver: d }); return ['hp', 'top', 'force', 'turn', 'grip', 'ram', 'def', 'arm', 'cool', 'acool', 'loot', 'mass'].some(k => s[k] !== base[k]); }), 'every driver changes something');
  ok(SS.DRIVERS.every(d => SS.PARTS.driver[d.id] && Object.entries(d.load).every(([k, v]) => SS.PARTS[k][v])), 'every rival uses parts that exist');
  for (const mode of ['rush', 'king']) for (const arena of REAL) {
    const s = SS.createSim({ mode, arena, seed: 12, player: false }); let bad = false;
    while (!s.over && s.time < 130) { s.step(DT); s.events.length = 0; if (s.vehicles.some(v => !Number.isFinite(v.x + v.y + v.z) || Math.abs(v.x) > 58)) bad = true; }
    const top = Math.max(...s.vehicles.map(v => v.score.points));
    ok(s.over && !bad && top > 8, SS.MODES[mode].name + ' in ' + s.arena.name, 'top score ' + top.toFixed(0));
  }
  for (const id of REAL) {
    const a = SS.ARENAS[id], s = SS.createSim({ mode: 'derby', arena: id, seed: 3 });
    const stuck = [...a.pickups, ...a.crowns].filter(([x, z]) => SS.blocked(s, { r: 1.2, y: 0 }, x, z));
    ok(!stuck.length && s.vehicles.every(v => !SS.blocked(s, { r: 0.5, y: v.y }, v.x, v.z)), a.name + ': pickups and start spots are clear', JSON.stringify(stuck));
  }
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
  for (const [id, b] of Object.entries(SS.BOSSES)) ok(SS.PARTS.ability[b.part].prize === id, b.name + ' gives a prize part');
  const t = P.finish({ mode: 'rush', difficulty: 'regular', won: true, place: 1, kos: 2, damage: 200, scrap: 80, points: 31.4, time: 100 });
  ok(t.record && P.save.records.rush.best === 31 && t.goals.length === 0, 'Scrap Rush keeps a record and gives no stars', t.total + ' scrap');
  P.cup.start('guy');
  const ids = P.save.cup.rivals; ok(ids.length === 5 && new Set(ids).size === 5, 'the cup draws five different rivals');
  const play = SS.createSim({ mode: 'rush', arena: 'frost', rivals: ids, seed: 2 }); ok(play.vehicles.length === 6 && ids.every(i => play.vehicles.some(v => v.who === i)), 'and they are the ones who turn up');
  let c; for (let i = 0; i < 4; i++) c = P.cup.record({ table: [{ id: 'me', place: 1 }, ...ids.map((d, k) => ({ id: d, place: k + 2 }))] });
  ok(c.qualified && c.rank === 1 && P.save.cup.event === 4, 'winning four events reaches the Junk King');
  ok(!P.cup.record({ won: false }).champion && P.save.cup, 'losing to him lets you try again');
  ok(P.cup.record({ won: true }).champion && !P.save.cup && P.owns('paint', 'trophy'), 'beating him wins the cup and the paint');
  P.cup.start('guy'); for (let i = 0; i < 4; i++) c = P.cup.record({ table: [{ id: 'me', place: 6 }, ...P.save.cup.rivals.map((d, k) => ({ id: d, place: k + 1 }))] });
  ok(c.out && !P.save.cup, 'finishing last ends the cup');
  ok(P.GOALS.length * 3 === 30, 'exactly 30 arcade stars');
}
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
