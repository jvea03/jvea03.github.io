// node cupcake-junction/tools/check.js
// Proves the game can be finished: bots of three skills work the baking line, then a simple trader plays the whole story with what they manage.
const Sim = require('../js/sim.js'), { REC, TOWN, ING, QUEST, RAIL } = Sim.D;
let bad = 0; const fail = m => { bad++; console.log('FAIL', m); };

// ---------- data ----------
const sold = new Set(Object.values(TOWN).flatMap(t => t.sells));
for (const r in REC) {
  for (const i of REC[r].need) if (!ING[i] || !sold.has(i)) fail(`${r} needs ${i}, which nobody sells`);
  const cost = REC[r].need.reduce((n, i) => n + ING[i][1], 0); if (REC[r].v < cost * 1.55) fail(`${r} barely pays: costs ${cost}, sells for ${REC[r].v}`);
  if (REC[r].from === 'secret' && !REC[r].clue) fail(`${r} has no clue`);
}
const keys = Object.values(REC).map(r => [...r.need].sort().join()); if (new Set(keys).size !== keys.length) fail('two recipes are the same mix');
for (const i in ING) if (!Object.values(REC).some(r => r.need.includes(i))) fail(`${i} is never used`);
if (Object.keys(REC).length !== 20 || Sim.D.CH.length !== 5) fail('stars count 20 recipes and 5 chapters');
// Every recipe a goal asks for is known by then, and its ingredients are on sale in towns already open.
{ const s = Sim.fresh(1), known = new Set(s.rec); const open = new Set(s.towns);
  for (const q of QUEST) { if (q.give) known.add(q.give); if (q.at && !open.has(q.at)) fail(`${q.title}: ${q.at} is shut`);
    for (const r of [...Object.keys(q.want || {}), q.r].filter(Boolean)) { if (!known.has(r)) fail(`${q.title}: ${r} unknown`); for (const i of REC[r].need) if (![...open].some(t => TOWN[t].sells.includes(i))) fail(`${q.title}: no ${i} yet`); }
    if (q.win.rec) known.add(q.win.rec); if (q.win.town) open.add(q.win.town); }
  if (open.size !== Object.keys(TOWN).length) fail('a town never opens'); }

// ---------- the line ----------
function playLine(r, seed, err, lapse) {   // err: how far off the taps are. lapse: how often one is forgotten
  let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, L = Sim.line(r, seed * 77, true), plan = new Map();
  while (!L.over) {
    for (const c of L.items) if (c.kind !== 'mouse') for (let k = 0; k < L.n; k++) {
      const id = k; if (!plan.has(c)) plan.set(c, {}); const p = plan.get(c);
      if (p[id] === undefined) p[id] = R() < lapse ? Infinity : (R() + R() - 1) * err;
      if (p[id] !== null && c.x + Sim.lineSpeed(L) * Sim.LINE.fall >= k + 1 + p[id]) { if (c.x < k + 1.5) Sim.drop(L, k); p[id] = null; }
    }
    Sim.lineStep(L, 1 / 60); L.ev.length = 0;
  }
  return L;
}
const skill = { beginner: [.42, .06], steady: [.3, .02], expert: [.1, 0] }, rate = {};
for (const k in skill) { const out = {}; for (const r of ['sprinkle', 'carrot', 'palace']) { let n = 0; for (let i = 1; i <= 20; i++) n += playLine(r, i * 31, ...skill[k]).made; out[REC[r].need.length] = Math.round(n / 20); } rate[k] = out; console.log(`line: ${k.padEnd(9)} makes ${out[3]} / ${out[4]} / ${out[5]} boxes with 3, 4 and 5 hoppers`); }
if (rate.beginner[3] < Sim.STAFF) fail('a beginner does no better than the staff'); if (rate.expert[5] <= rate.beginner[5] * 1.15) fail('skill does not pay');

// ---------- the story ----------
function play(level, seed) {
  const s = Sim.fresh(seed), log = [], seen = []; let turns = 0, broke = 0;
  const made = r => rate[level] ? rate[level][REC[r].need.length] : Sim.STAFF;
  const has = r => (s.cup[r] || 0);
  const story = () => { for (;;) { Sim.begin(s); if (!Sim.ready(s)) return; const ch = Sim.chapters(s); Sim.finish(s); if (Sim.chapters(s) !== ch) log.push(s.day); if (!Sim.quest(s)) return; } };
  const wants = () => { const q = Sim.quest(s), w = { ...(q && q.want) }; if (q && q.type === 'sell') w[q.r] = 0; return w; };
  const margin = r => REC[r].v - REC[r].need.reduce((n, i) => n + ING[i][1], 0);
  const openSells = i => s.towns.some(t => TOWN[t].sells.includes(i));
  const can = r => REC[r].need.every(openSells);
  const line = () => {   // what each bakery should make: first what the story wants, then what pays
    const w = wants(), list = Object.keys(w).filter(r => s.rec.includes(r) && has(r) < w[r]); const rest = s.rec.filter(can).sort((a, b) => margin(b) / (1 + has(b) / 80) - margin(a) / (1 + has(a) / 80)); return [...new Set([...list, ...rest])];
  };
  const visit = () => {
    story(); if (!Sim.quest(s)) return;
    for (const r of Object.keys(s.cup)) { const keep = s.money < 120 ? 0 : wants()[r] || 0, spare = has(r) - keep; if (spare > 0) { let n = spare; while (n > 5 && Sim.boxPrice(s, r) * Math.exp(-n / TOWN[s.at].size) < REC[r].v * .5) n -= 5; if (Sim.boxPrice(s, r) > REC[r].v * .5) Sim.sell(s, r, n); } }
    const q = Sim.quest(s), T = TOWN[s.at];
    if (T.bakery && !s.bak[s.at] && s.money > T.bakery * 1.25) Sim.buyBakery(s);
    if (s.bak[s.at] && Sim.OVENCOST[s.bak[s.at].lv + 1] && s.money > Sim.OVENCOST[s.bak[s.at].lv + 1] * 2) Sim.upgrade(s);
    for (const r of Sim.forSale(s)) if (s.money > REC[r].cost * 1.6) Sim.buyRecipe(s, r);
    // stock up: about six days of whatever the bakeries use or should use next
    const plan = line().slice(0, Object.keys(s.bak).length), w = wants(), need = {};
    for (const r of plan) { const short = Math.max(0, (w[r] || 0) - has(r)), n = Math.min(made(r) * 6, short ? Math.max(short + 5, 30) : Math.max(25, Math.floor(s.money * .6 / (REC[r].v / 2)))); for (const i of REC[r].need) need[i] = (need[i] || 0) + n; }
    let purse = s.money * .7;
    for (const i of T.sells) { let n = Math.max(0, (need[i] || 0) - (s.ing[i] || 0)); while (n > 0 && Sim.ingCost(s, i, n) > purse) n--; if (n > 0) purse -= Sim.buy(s, i, n); }
    if (s.bak[s.at]) {
      if (q.type === 'discover' || q.type === 'know') for (const r in REC) if (REC[r].from === 'secret' && !s.rec.includes(r) && REC[r].need.every(i => s.ing[i])) { Sim.experiment(s, REC[r].need); break; }
      const others = Object.entries(s.bak).filter(([t]) => t !== s.at).map(([, b]) => b.r);
      const r = line().find(r => !others.includes(r) && Sim.canMake(s, r) >= 10) || line().find(r => Sim.canMake(s, r) > 0);
      if (r && (s.bak[s.at].r !== r || !Sim.canMake(s, s.bak[s.at].r))) level === 'staff' ? Sim.setLine(s, r) : Sim.shift(s, r, made(r));
    }
    if (Sim.stuck(s)) { broke++; Sim.crate(s); }
    if (s.offers[s.at] && s.rec.includes(s.offers[s.at].r) && has(s.offers[s.at].r) >= s.offers[s.at].n) Sim.takeOrder(s);
    for (const o of [...s.orders]) Sim.fillOrder(s, o);
    story();
  };
  while (Sim.quest(s) && turns++ < 1500) {
    visit(); seen.push(s.at); const q = Sim.quest(s); if (!q) break;
    let to = null;
    if (q.want && Object.keys(q.want).every(r => has(r) >= q.want[r])) to = q.at;
    else {   // go where the missing thing is, or where cakes sell best
      const score = t => { if (t === s.at) return -1; const r = Sim.route(s, t); if (!r) return -1; let v = 0;
        for (const c in s.cup) { const n = Math.min(has(c) - (wants()[c] || 0), 60); if (n > 0) v += Sim.boxPrice(s, c, t) * n * .7; }
        const plan = line().slice(0, Object.keys(s.bak).length);
        for (const c of plan) for (const i of REC[c].need) if (TOWN[t].sells.includes(i) && (s.ing[i] || 0) < (wants()[c] ? Math.min(made(c) * 2, wants()[c] - has(c)) : made(c) * 2)) v += 400 + margin(c) * 8 + (wants()[c] ? 800 : 0);
        if (s.bak[t]) { const b = s.bak[t]; const idle = !b.r || Sim.canMake(s, b.r) < 5 || !plan.includes(b.r); if (idle && plan.some(c => Sim.canMake(s, c) >= 10)) v += 1500; }
        if (q.type === 'bakeries' && TOWN[t].bakery && !s.bak[t] && s.money > TOWN[t].bakery * 1.25) v += 9000;
        if (q.type === 'know') { if (Object.values(REC).some(x => x.at === t && s.money > x.cost * 1.6 && !s.rec.includes(Object.keys(REC).find(k => REC[k] === x)))) v += 4000; if (q.n > 9) v += 300; }
        if (q.type === 'discover' || q.type === 'know') for (const c in REC) if (REC[c].from === 'secret' && !s.rec.includes(c) && can(c)) for (const i of REC[c].need) if (!s.ing[i] && TOWN[t].sells.includes(i)) v += 500;
        return v / r.days / (1 + .5 * seen.slice(-3).filter(x => x === t).length); };
      to = s.towns.slice().sort((a, b) => score(b) - score(a))[0];
    }
    if (q.type === 'discover' || q.type === 'know') for (const c in REC) if (REC[c].from === 'secret' && !s.rec.includes(c)) for (const i of REC[c].need) if (!s.ing[i] && TOWN[s.at].sells.includes(i) && s.money > 200) Sim.buy(s, i, 2);
    if (!to || to === s.at || s.towns.length < 2) Sim.rest(s); else Sim.travel(s, to);
    if (!(s.money >= 0) || Object.values(s.cup).concat(Object.values(s.ing)).some(n => !(n > 0))) { fail('broken numbers'); break; }
    if (level === 'staff' && s.day > 1200) break;
  }
  return { s, log, broke, won: !Sim.quest(s) };
}
for (const level of ['staff', ...Object.keys(skill)]) {
  let days = [], lost = 0, broke = 0, logs = [], money = 0; for (let i = 1; i <= 12; i++) { const p = play(level, i * 991); p.won ? days.push(p.s.day) : (lost++, console.log('   stuck on', Sim.quest(p.s).title, 'day', p.s.day, 'money', p.s.money)); broke += p.broke; logs.push(p.log); money += p.s.money; }
  const avg = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
  console.log(`story: ${level.padEnd(9)} finishes ${days.length} of 12, about day ${avg(days)}, chapters on days ${[0, 1, 2, 3, 4].map(i => avg(logs.map(l => l[i]).filter(Boolean))).join(', ')}, crates ${broke}, money left $${Math.round(money / 12)}`);
  if (lost) fail(`${level} could not finish`);
}
console.log(bad ? `${bad} problems` : 'all good'); process.exit(bad ? 1 : 0);
