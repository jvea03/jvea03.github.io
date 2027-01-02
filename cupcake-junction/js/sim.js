// The rules: days, prices, baking, selling, orders and the story. No drawing, so tools/check.js can play it in Node.
const Sim = (() => {
  const D = typeof DATA !== 'undefined' ? DATA : require('./data.js');
  const { ING, REC, TOWN, RAIL, QUEST } = D;
  const OVEN = [1, 1.6, 2.5], OVENCOST = [0, 1200, 6000], MAXORD = 3, STAFF = 12;

  const rnd = s => { s.seed = (s.seed + 0x6D2B79F5) | 0; let t = Math.imul(s.seed ^ s.seed >>> 15, 1 | s.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const add = (o, k, n) => { o[k] = (o[k] || 0) + n; if (o[k] <= 0) delete o[k]; };

  function fresh(seed) {
    const s = { v: 1, seed: seed | 0, day: 1, money: 150, at: 'puddle', towns: ['puddle'], ing: { batter: 40, butter: 40, sprinkles: 40 }, cup: {}, rec: ['sprinkle'],
      bak: { puddle: bakery() }, sat: {}, px: {}, hag: {}, orders: [], offers: {}, news: null, q: 0, qn: 0, told: -1, sold: 0, earned: 0, found: 0, baked: {} };
    for (const t in TOWN) { s.sat[t] = {}; s.px[t] = {}; for (const i of TOWN[t].sells) s.px[t][i] = 1; }
    return s;
  }
  const bakery = () => ({ lv: 0, r: null, rate: 0, best: {}, last: 0 });
  const quest = s => QUEST[s.q] || null;

  // ---------- getting about ----------
  function route(s, to) {   // shortest way along open stations: { days, path }
    const open = new Set(s.towns), best = { [s.at]: 0 }, via = {}, todo = [s.at];
    while (todo.length) {
      todo.sort((a, b) => best[a] - best[b]); const a = todo.shift();
      for (const [x, y, d] of RAIL) { const b = x === a ? y : y === a ? x : null; if (!b || !open.has(b)) continue; if (best[b] === undefined || best[a] + d < best[b]) { best[b] = best[a] + d; via[b] = a; todo.push(b); } }
    }
    if (best[to] === undefined) return null;
    const path = [to]; while (path[0] !== s.at) path.unshift(via[path[0]]);
    return { days: best[to], path, fare: best[to] * 12 };
  }
  function travel(s, to) {
    const r = route(s, to); if (!r || !r.days) return null;
    s.money -= Math.min(s.money, r.fare);   // the guard lets a broke baker ride for what they have
    s.at = to; const log = passDays(s, r.days); arrive(s); return log;
  }
  const rest = s => { const log = passDays(s, 1); arrive(s); return log; };
  function passDays(s, n) { const log = { made: {}, out: {}, late: [] }; for (let i = 0; i < n; i++) newDay(s, log); return log; }

  function newDay(s, log) {
    s.day++;
    for (const t in s.bak) {
      const b = s.bak[t]; if (!b.r) continue;
      const n = bake(s, b); if (n) log.made[b.r] = (log.made[b.r] || 0) + n;
      if (n < perDay(b)) log.out[t] = REC[b.r].need.filter(i => !s.ing[i]);
    }
    for (const t in s.sat) for (const r in s.sat[t]) { s.sat[t][r] *= .84; if (s.sat[t][r] < 1) delete s.sat[t][r]; }
    for (const t in s.px) for (const i in s.px[t]) s.px[t][i] = clamp(1 + (s.px[t][i] - 1) * .8 + (rnd(s) - .5) * .28, .7, 1.4);
    s.orders = s.orders.filter(o => { if (o.due >= s.day) return true; log.late.push(o); return false; });
    for (const t in s.offers) if (s.offers[t].until < s.day) delete s.offers[t];
    if (s.news && s.news.until < s.day) s.news = null;
    if (!s.news && s.towns.length > 1 && rnd(s) < .3) headline(s);
  }
  function headline(s) {
    const k = pick(s, ['craze', 'craze', 'glut', 'short']);
    if (k === 'craze') { const t = pick(s, s.towns), r = pick(s, s.rec); s.news = { k, t, r, m: 1.6, until: s.day + 5 }; return; }
    const seen = [...new Set(s.towns.flatMap(t => TOWN[t].sells))].filter(i => i !== 'batter' && i !== 'butter');
    s.news = { k, i: pick(s, seen), m: k === 'glut' ? .55 : 1.6, until: s.day + 5 };
  }
  function arrive(s) {   // somebody at the cafe may want something
    const t = s.at; if (s.q < 3 || s.offers[t] || s.orders.some(o => o.t === t) || rnd(s) > .6) return;
    const r = pick(s, s.rec), n = Math.round((20 + rnd(s) * 20 + s.q * 4) / 5) * 5, days = 7 + Math.floor(rnd(s) * 5);
    s.offers[t] = { t, r, n, pay: Math.round(n * REC[r].v * 1.55 / 10) * 10, days, until: s.day + 2 };
  }

  // ---------- market ----------
  const haggled = (s, k) => s.hag[k] && s.hag[k].d === s.day && s.hag[k].t === s.at ? s.hag[k].m : null;
  const haggle = (s, k, m) => { if (haggled(s, k) === null) s.hag[k] = { d: s.day, t: s.at, m }; };
  function ingPrice(s, i, t = s.at) { const n = s.news; return Math.max(1, ING[i][1] * s.px[t][i] * (n && n.i === i ? n.m : 1) * (t === s.at ? haggled(s, 'market') || 1 : 1)); }
  const ingCost = (s, i, n) => Math.ceil(ingPrice(s, i) * n);
  function buy(s, i, n) { const c = ingCost(s, i, n); if (n < 1 || c > s.money || !TOWN[s.at].sells.includes(i)) return 0; s.money -= c; add(s.ing, i, n); return c; }
  const forSale = s => Object.keys(REC).filter(r => REC[r].at === s.at && !s.rec.includes(r));
  function buyRecipe(s, r) { if (!forSale(s).includes(r) || s.money < REC[r].cost) return false; s.money -= REC[r].cost; learn(s, r); return true; }
  function learn(s, r) { if (s.rec.includes(r)) return false; s.rec.push(r); return true; }

  // ---------- cafe ----------
  const taste = (t, r) => { const T = TOWN[t], g = REC[r].tag; let h = 7; for (const c of t + r) h = h * 31 + c.charCodeAt(0) | 0; return (T.likes === g ? 1.28 : T.dislikes === g ? .78 : 1) * (1 + ((h >>> 3) % 13 - 6) / 100); };
  function boxPrice(s, r, t = s.at) { const n = s.news; return REC[r].v * TOWN[t].rich * taste(t, r) * (n && n.k === 'craze' && n.r === r && n.t === t ? n.m : 1) * (t === s.at ? haggled(s, 'cafe') || 1 : 1) * Math.exp(-(s.sat[t][r] || 0) / TOWN[t].size); }
  function sellValue(s, r, n) { const K = TOWN[s.at].size, q = Math.exp(-1 / K); return Math.floor(boxPrice(s, r) * (1 - q ** n) / (1 - q)); }
  function sell(s, r, n) {
    n = Math.min(n, s.cup[r] || 0); if (n < 1) return 0;
    const v = sellValue(s, r, n); s.money += v; s.earned += v; s.sold += n; add(s.cup, r, -n); s.sat[s.at][r] = (s.sat[s.at][r] || 0) + n;
    const q = quest(s); if (q && q.type === 'sell' && q.r === r) s.qn += n;
    return v;
  }
  function takeOrder(s) { const o = s.offers[s.at]; if (!o || s.orders.length >= MAXORD) return false; s.orders.push({ t: o.t, r: o.r, n: o.n, pay: o.pay, due: s.day + o.days }); delete s.offers[s.at]; return true; }
  function fillOrder(s, o) { if (o.t !== s.at || !s.orders.includes(o) || (s.cup[o.r] || 0) < o.n) return false; add(s.cup, o.r, -o.n); s.money += o.pay; s.earned += o.pay; s.sold += o.n; s.orders.splice(s.orders.indexOf(o), 1); return true; }

  // ---------- bakery ----------
  const perDay = b => Math.round(b.rate * OVEN[b.lv]);
  const canMake = (s, r) => Math.min(...REC[r].need.map(i => s.ing[i] || 0));
  function bake(s, b) { const n = Math.min(perDay(b), canMake(s, b.r)); if (n < 1) return 0; for (const i of REC[b.r].need) add(s.ing, i, -n); add(s.cup, b.r, n); s.baked[b.r] = 1; b.last = s.day; return n; }
  // A shift sets what the staff bake each day. The first one of the day bakes straight away.
  function shift(s, r, made) {
    const b = s.bak[s.at]; b.best[r] = Math.max(b.best[r] || 0, made, STAFF); return setLine(s, r, b.best[r]);
  }
  function setLine(s, r, rate) {
    const b = s.bak[s.at]; b.r = r; b.rate = rate || b.best[r] || STAFF;
    const q = quest(s); if (q && q.type === 'shift') s.qn = 1;
    return b.last === s.day ? 0 : bake(s, b);
  }
  function buyBakery(s) { const c = TOWN[s.at].bakery; if (!c || s.bak[s.at] || s.money < c) return false; s.money -= c; s.bak[s.at] = bakery(); return true; }
  function upgrade(s) { const b = s.bak[s.at], c = b && OVENCOST[b.lv + 1]; if (!c || s.money < c) return false; s.money -= c; b.lv++; return true; }
  const usePerDay = (s, i) => Object.values(s.bak).reduce((n, b) => n + (b.r && REC[b.r].need.includes(i) ? perDay(b) : 0), 0);

  // Test kitchen: mix batter with what you own. Uses one of each.
  function experiment(s, list) {
    const set = [...new Set(['batter', ...list])]; if (set.length < 3 || set.some(i => !s.ing[i])) return null;
    for (const i of set) add(s.ing, i, -1);
    const same = r => REC[r].need.length === set.length && REC[r].need.every(i => set.includes(i));
    const r = Object.keys(REC).find(same);
    if (r) { const isNew = learn(s, r); if (isNew) s.found++; return { r, isNew }; }
    // The nearest cake still unknown, by how many of these belong in it. Batter and frosting do not count.
    const plain = i => i === 'batter' || i === 'butter' || i === 'cheese';
    const near = Math.max(0, ...Object.keys(REC).filter(r => !s.rec.includes(r)).map(r => set.filter(i => !plain(i) && REC[r].need.includes(i)).length));
    return { r: null, near, odd: set.filter(i => !plain(i)).length };
  }

  // A baker with no cakes, no stock and no money gets a crate from the railway.
  const stuck = s => s.money < 60 && !Object.keys(s.cup).length && !s.rec.some(r => canMake(s, r) > 0);
  function crate(s) { if (!stuck(s)) return false; for (const i of ['batter', 'butter', 'sprinkles']) s.ing[i] = Math.max(s.ing[i] || 0, 25); return true; }

  // ---------- story ----------
  function progress(s) {   // [have, need] for the goal now
    const q = quest(s); if (!q) return [1, 1];
    switch (q.type) {
      case 'shift': return [s.qn, 1]; case 'sell': return [Math.min(s.qn, q.n), q.n];
      case 'discover': return [Math.min(s.found, q.n), q.n]; case 'bakeries': return [Object.keys(s.bak).length, q.n];
      case 'know': return [Math.min(s.rec.length, q.n), q.n]; case 'sold': return [Math.min(s.sold, q.n), q.n];
      default: return Object.entries(q.want).reduce(([a, b], [r, n]) => [a + Math.min(s.cup[r] || 0, n), b + n], [0, 0]);
    }
  }
  // True when the goal can be handed in. Deliveries also need the right town.
  function ready(s) { const q = quest(s); if (!q) return false; const [a, b] = progress(s); return a >= b && (q.type !== 'deliver' || s.at === q.at); }
  function begin(s) { const q = quest(s); if (!q || s.told === s.q) return null; s.told = s.q; s.qn = 0; const got = q.give && learn(s, q.give) ? q.give : null; return { q, got }; }
  function finish(s) {
    if (!ready(s)) return null;
    const q = quest(s), w = q.win;
    if (q.want) for (const r in q.want) { add(s.cup, r, -q.want[r]); s.sold += q.want[r]; }
    s.money += w.money; s.earned += w.money;
    const got = w.rec && learn(s, w.rec) ? w.rec : null;
    if (w.town && !s.towns.includes(w.town)) s.towns.push(w.town);
    s.q++; s.qn = 0;
    const next = quest(s);
    return { q, money: w.money, rec: got, town: w.town, chapter: !next || next.ch !== q.ch ? q.ch : -1, end: !next };
  }
  const chapters = s => QUEST[s.q] ? QUEST[s.q].ch : D.CH.length;

  // ---------- the baking line: one shift ----------
  // Cakes ride a belt under one hopper per ingredient, in order. Positions are in hopper gaps: hopper k stands at k + 1.
  const LINE = { time: 45, ok: .3, perfect: .12, fall: .1, gap: [.85, 1.25, 1.7, 2.1] };
  function line(r, seed, mice) {
    const need = REC[r].need, L = { r, need, n: need.length, t: 0, x: 0, items: [], next: 0, drops: [], made: 0, streak: 0, top: 0, lost: 0, perfect: 0, over: false, seed: seed | 0, mice, ev: [] };
    L.end = L.n + 1.2; return L;
  }
  const lineSpeed = L => (.78 + Math.min(L.streak, 40) * .0125 + (L.t / LINE.time) * .12) * (L.n > 3 ? 1.06 : 1);
  function lineStep(L, dt) {
    if (L.over) return; L.t += dt;
    const v = lineSpeed(L) * dt; for (const c of L.items) c.x += v;
    L.next -= v;
    if (L.next <= 0 && L.t < LINE.time) {
      const q = rnd(L), kind = L.mice && L.t > 8 && q < .1 ? 'mouse' : q > .93 ? 'gold' : 'cake';
      L.items.push({ x: -.2, kind, has: 0, good: 0 }); L.next = L.t < 8 ? 1.7 : LINE.gap[Math.floor(rnd(L) * 4)];
    }
    for (const d of L.drops) { d.t -= dt; if (d.t <= 0) land(L, d.k); }
    L.drops = L.drops.filter(d => d.t > 0);
    L.items = L.items.filter(c => {
      if (c.x < L.end) return true;
      if (c.kind === 'mouse') return false;
      if (c.has === (1 << L.n) - 1) { const n = c.kind === 'gold' ? 3 : 1; L.made += n; L.ev.push({ k: 'done', n, gold: c.kind === 'gold' }); }
      else { L.lost++; L.streak = 0; L.ev.push({ k: 'eaten' }); }
      return false;
    });
    if (L.t >= LINE.time && !L.items.length) L.over = true;
  }
  function drop(L, k) { if (L.over || k < 0 || k >= L.n || L.drops.some(d => d.k === k)) return false; L.drops.push({ k, t: LINE.fall }); return true; }
  function land(L, k) {
    let c = null, off = LINE.ok; for (const i of L.items) { const d = Math.abs(i.x - k - 1); if (d <= off) { off = d; c = i; } }
    if (!c) { L.streak = 0; L.ev.push({ k: 'splat', at: k }); return; }
    if (c.kind === 'mouse') { L.streak = 0; L.ev.push({ k: 'mouse', at: k, c }); return; }
    if (c.has >> k & 1) { L.streak = 0; L.ev.push({ k: 'splat', at: k, c }); return; }
    c.has |= 1 << k; L.streak++; L.top = Math.max(L.top, L.streak); const p = off <= LINE.perfect; if (p) { L.perfect++; c.good++; } L.ev.push({ k: 'hit', at: k, c, p });
  }

  return { D, OVEN, OVENCOST, MAXORD, STAFF, LINE, fresh, quest, route, travel, rest, ingPrice, ingCost, buy, forSale, buyRecipe, haggle, haggled, taste, boxPrice, sellValue, sell, takeOrder, fillOrder, perDay, canMake, shift, setLine, buyBakery, upgrade, usePerDay, experiment, stuck, crate, progress, ready, begin, finish, chapters, line, lineStep, lineSpeed, drop };
})();
if (typeof module !== 'undefined') module.exports = Sim;
