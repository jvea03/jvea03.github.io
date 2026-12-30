/* The save. The arcade counts the keys in `g`: L1 to L30, one for each finished course. Never rename them.
   m: medal stars (1 to 3) for each course. best: fewest strokes. beat: rivals beaten in Marble Duel. */
(function (root) {
  const MP = root.MP = root.MP || {}, KEY = 'lga-marble-puttaway', N = MP.COURSES.length;
  const fresh = () => ({ g: {}, m: {}, best: {}, beat: {}, marble: 'bluejay', on: true, vol: .8 });
  let d = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) || {}, obj = v => v && typeof v === 'object' ? v : {}, whole = (v, a, b) => { v = Math.floor(+v); return v >= a && v <= b ? v : 0; };
    for (let n = 1; n <= N; n++) { const m = whole(obj(s.m)[n], 1, 3); if (obj(s.g)['L' + n] || m) { d.g['L' + n] = 1; d.m[n] = m || 1; } const b = whole(obj(s.best)[n], 1, 1e6); if (b && d.m[n] && s.m) d.best[n] = b; }
    // The first test version had ten courses and kept keys like L2-3
    [1, 4, 7, 10, 13, 15, 19, 22, 26, 30].forEach((n, i) => { for (let k = 3; k; k--) if (obj(s.g)['L' + (i + 1) + '-' + k]) { d.g['L' + n] = 1; d.m[n] = Math.max(d.m[n] || 0, k); } });
    for (const r of MP.RIVALS) if (obj(s.beat)[r.env]) d.beat[r.env] = 1;
    if (typeof s.marble === 'string') d.marble = s.marble;
    if (s.on === false) d.on = false;
    if (typeof s.vol === 'number' && s.vol >= 0 && s.vol <= 1) d.vol = s.vol;
  } catch (e) { d = fresh(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* private browsing: play on without saving */ } };
  const owned = () => MP.DESIGNS.filter(m => P.owned(m)), gained = f => { const had = owned(); f(); save(); return owned().filter(m => !had.includes(m)); };

  const P = MP.progress = {
    data: d, save, max: N * 3,
    stars: n => d.m[n] || 0,
    get total() { return Object.values(d.m).reduce((a, b) => a + b, 0); },
    get done() { return Object.keys(d.g).length; },
    best: n => d.best[n] || 0,
    // Course 1 is always open; the rest open when the one before is finished
    open: n => n === 1 || P.stars(n) > 0 || P.stars(n - 1) > 0,
    get next() { for (let n = 1; n <= N; n++) if (!P.stars(n)) return n; return 0; },
    // Which bag marbles are ready, by courses finished
    has: t => P.done >= t.after,
    beaten: env => !!d.beat[env],
    rivalOpen: i => !i || P.beaten(MP.RIVALS[i - 1].env) || P.beaten(MP.RIVALS[i].env),
    owned: m => m.beat ? P.beaten(m.beat) : m.perfect ? MP.COURSES.every(c => c.env !== m.perfect || P.stars(c.n) === 3) : P.total >= m.need,
    get marble() { const m = MP.designById(d.marble); return P.owned(m) ? m : MP.DESIGNS[0]; },
    pick(id) { d.marble = id; save(); },
    // Records a finished course, or a beaten rival. Says what is new.
    finish(n, strokes) {
      const stars = MP.starsFor(strokes, MP.COURSES[n - 1].par), old = P.best(n), first = !P.stars(n), bag = MP.TYPES.filter(t => P.has(t));
      const marbles = gained(() => { d.g['L' + n] = 1; d.m[n] = Math.max(P.stars(n), stars); if (!old || strokes < old) d.best[n] = strokes; });
      return { stars, old, record: !!old && strokes < old, first, marbles, types: MP.TYPES.filter(t => P.has(t) && !bag.includes(t)) };
    },
    beat: env => gained(() => { d.beat[env] = 1; })
  };
})(typeof window === 'undefined' ? globalThis : window);
