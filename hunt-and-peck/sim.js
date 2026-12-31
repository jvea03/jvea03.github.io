// The rules of Hunt and Peck, with no drawing, so tools/check.js can play it.
// x is how far a fox still has to go: 1 is the far fence, 0 is the nest.
(function (root) {
  const W = (typeof module === 'object' ? require('./words.js') : window).Words;
  const PACE = { chick: 9, hen: 18, rooster: 34 };   // words a minute the farm expects. A word is five letters.
  const EGGS = 5, CROW = 40;
  const bare = c => c.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const KINDS = ['fox', 'fox', 'raccoon', 'badger'];
  // opt: { level } or { list, math, spell }, and pace, weak {key: weight}, rnd
  function start(opt) {
    const lv = opt.level != null ? W.LEVELS[opt.level] : null;
    const S = { opt, lv, wpm: PACE[opt.pace] || opt.pace || 18, rnd: opt.rnd || Math.random, t: 0, foes: [], lock: null, eggs: EGGS, crow: 0, streak: 0, best: 0, score: 0,
      right: 0, wrong: 0, miss: {}, hits: {}, busy: 0, wave: -1, left: 0, gap: 0, rest: 1, state: 'play', ev: [], id: 0, slips: 0, jam: 0, boss: null, corn: 0, out: 0, recent: [] };
    S.strict = !!(lv && lv.caps);
    if (lv) S.pool = W.levelWords(opt.level); else { S.pool = opt.list; S.endless = true; }
    return S;
  }
  const say = (S, type, o) => S.ev.push(Object.assign({ type }, o));
  const same = (S, a, b) => a === b || (!S.strict && bare(a) === bare(b));
  const perChar = S => 12 / S.wpm;
  const live = S => S.foes.filter(f => !f.done);
  const next = f => f.text[f.at];

  function pick(S) {
    const lv = S.lv, busy = live(S).map(f => bare(f.text[f.at] || f.text[0]));
    const src = lv && S.wave === 0 && lv.warm ? lv.warm : S.pool;
    let best = null, top = -1e9;
    for (let i = 0; i < 14; i++) {
      const raw = src[Math.floor(S.rnd() * src.length)], it = typeof raw === 'string' ? { text: raw } : raw;
      let v = S.rnd();
      if (busy.includes(bare(it.text[0]))) v -= 20;            // two foxes should not start with the same letter
      const ago = S.recent.lastIndexOf(it.show || it.text); if (ago >= 0) v -= 3 + ago * .3;
      const weak = S.opt.weak; if (weak) v += [...it.text].reduce((n, c) => n + (weak[bare(c)] || 0), 0) / Math.sqrt(it.text.length) * 1.5;
      if (S.endless && !S.opt.math) v -= Math.max(0, it.text.length - 5 - S.wave * 1.3) * .6;   // long words wait for later waves
      if (v > top) { top = v; best = it; }
    }
    S.recent.push(best.show || best.text); if (S.recent.length > Math.min(14, src.length - 1)) S.recent.shift();
    return best;
  }
  const work = (S, it) => (it.text.length + 1 + (it.show ? 4 : 0)) * perChar(S);
  function send(S) {
    const it = pick(S), lanes = [0, 1, 2, 3].map(l => ({ l, x: Math.max(-1, ...live(S).filter(f => f.lane === l).map(f => f.x)) }));
    const low = Math.min(...lanes.map(a => a.x)), lane = lanes.filter(a => a.x < low + .12), at = lane[Math.floor(S.rnd() * lane.length)].l;
    const kind = it.text.length > 9 ? 'badger' : it.text.length < 4 ? 'raccoon' : KINDS[Math.floor(S.rnd() * KINDS.length)];
    const need = work(S, it), queue = live(S).reduce((n, f) => n + (f.text.length - f.at + 1) * perChar(S), 0);
    // Slow enough to type everything already on the field and this word twice over.
    const time = Math.max(9, (queue + need) * 1.5 + 5);
    const f = { id: ++S.id, text: it.text, show: it.show || '', at: 0, x: 1, v: 1 / time, lane: at, kind, look: Math.floor(S.rnd() * 6), t: 0, push: 0, slip: false };
    if (S.opt.spell) f.hide = true;
    S.foes.push(f); S.left--; S.gap = need * (S.endless ? Math.max(.75, 1.05 - S.wave * .04) : 1.05) + .4; say(S, 'spawn', { f });
  }
  function nextWave(S) {
    S.wave++;
    const lv = S.lv, w = lv && lv.waves;
    if (lv && S.wave >= w.length) {
      if (lv.boss && !S.boss) return bossIn(S);
      return finish(S, 'won');
    }
    S.left = lv ? w[S.wave] : 8 + Math.min(8, S.wave); S.gap = 0; S.rest = 0; say(S, 'wave', { n: S.wave });
    if (S.endless && S.wave && S.wave % 3 === 0 && S.eggs < EGGS) { S.eggs++; say(S, 'egg'); }
  }
  function finish(S, how) { S.state = how; S.lock = null; say(S, how); }

  // ---------- the boss: types a line at a time, and throws single letters ----------
  function bossIn(S) {
    const B = S.lv.boss;
    S.boss = { ...B, k: -1, x: 1.5, v: 0, throwIn: 4, hurt: 0, t: 0 }; say(S, 'boss', { b: S.boss }); line(S);
  }
  function line(S) {
    const b = S.boss; b.k++;
    if (b.k >= b.says.length) { b.done = true; b.f = null; S.foes.filter(f => f.pie && !f.done).forEach(f => { f.done = 'fled'; f.t = 0; }); say(S, 'bossout'); return; }
    const text = b.says[b.k], f = { id: ++S.id, text, show: '', at: 0, x: Math.min(.95, b.x), lane: 1, kind: 'boss', t: 0, push: 0, boss: true, look: 0 };
    f.v = .5 / (text.length * perChar(S) * 1.9 + 6); b.f = f; S.foes.push(f); S.lock = null;
  }
  const PIE = 'fjdkslaeirughtyowpqcvnmbxz';
  function pie(S) {
    const keys = [...PIE].filter(c => W.keysTo(S.opt.level).includes(c) || S.opt.level === 9), taken = live(S).map(f => bare(next(f) || ''));
    const free = keys.filter(c => !taken.includes(c)), c = free[Math.floor(S.rnd() * free.length)];
    S.foes.push({ id: ++S.id, text: c, show: '', at: 0, x: S.boss.x - .08, v: S.boss.x / Math.max(6, perChar(S) * 7), lane: S.rnd() < .5 ? 0 : 3, kind: 'pie', pie: true, look: 0, t: 0, push: 0 });
    say(S, 'throw');
  }

  // ---------- corn: a short bonus between waves with nothing to lose ----------
  function corn(S) { S.corn = 9; S.cornGap = 0; say(S, 'corn'); }
  function kernel(S) {
    const keys = S.lv ? [...W.keysTo(S.opt.level)].filter(c => /[a-z0-9]/.test(c)) : [...'asdfghjkleiourtnmcvbpwyqxz'], taken = live(S).map(f => f.text);
    const fresh = S.lv ? [...S.lv.keys].filter(c => /[a-z0-9]/.test(c)) : [], from = (fresh.length && S.rnd() < .6 ? fresh : keys).filter(c => !taken.includes(c));
    if (!from.length) return;
    S.foes.push({ id: ++S.id, text: from[Math.floor(S.rnd() * from.length)], show: '', at: 0, x: .12 + S.rnd() * .8, y: 0, v: 1 / Math.max(3.2, perChar(S) * 6), kind: 'corn', corn: true, lane: 0, look: 0, t: 0, push: 0 });
  }

  function lose(S, f) {
    f.done = 'stole'; f.t = 0; if (S.lock === f) S.lock = null;
    S.eggs--; S.streak = 0; S.out++; say(S, 'steal', { f });
    if (S.eggs <= 0) finish(S, 'lost');
  }
  function step(S, dt) {
    S.t += dt; for (const f of S.foes) f.t += dt;
    S.foes = S.foes.filter(f => !f.done || f.t < 1.6);
    if (S.state !== 'play') return;
    const on = live(S); if (on.length) S.busy += dt;
    const b = S.boss;
    for (const f of on) {
      if (f.corn) { f.y += f.v * dt; if (f.y >= 1) { f.done = 'fell'; f.t = 0; } continue; }
      if (f.push > 0) { const d = Math.min(f.push, dt * .5); f.push -= d; f.x = Math.min(1, f.x + d); }
      f.x -= f.v * dt;
      if (f.boss) { b.x += (f.x - b.x) * Math.min(1, dt * 3); if (f.x <= .12) { f.x = .62; f.push = 0; S.eggs--; S.streak = 0; S.out++; say(S, 'steal', { f }); if (S.eggs <= 0) return finish(S, 'lost'); } continue; }
      if (f.x <= 0) { lose(S, f); if (S.state !== 'play') return; }
    }
    if (b) {
      b.t += dt; b.hurt = Math.max(0, b.hurt - dt);
      if (b.done) { b.x += dt * .12; if (b.t > b.end) finish(S, 'won'); return; }
      if ((b.throwIn -= dt) < 0) { b.throwIn = Math.max(4.5, perChar(S) * 14); if (live(S).filter(f => f.pie).length < 2) pie(S); }
      return;
    }
    if (S.corn > 0) {
      S.corn -= dt; S.cornGap -= dt;
      if (S.corn > 2.5 && S.cornGap <= 0) { kernel(S); S.cornGap = Math.max(.35, perChar(S) * 1.4); }
      if (S.corn <= 0 || (S.corn < 2.4 && !live(S).length)) { S.corn = 0; S.foes.forEach(f => { if (f.corn && !f.done) { f.done = 'fell'; f.t = 0; } }); if (S.lock) S.lock = null; nextWave(S); }
      return;
    }
    if (S.rest > 0) { S.rest -= dt; if (S.rest <= 0) nextWave(S); return; }
    S.gap -= dt;
    if (S.left > 0) { if (S.gap <= 0 && live(S).length < (S.opt.spell ? 2 : 7) || !live(S).length) send(S); }
    else if (!live(S).length) {
      if (S.lv ? S.wave === 0 : S.wave % 3 === 1) corn(S); else S.rest = 1.6;
    }
  }

  // Type one character. Returns what happened, for sound and pictures.
  function type(S, ch) {
    if (S.state !== 'play' || S.t < S.jam) return null;
    let f = S.lock;
    if (!f) {
      // Closest first. Corn and pies are quick, so they win a tie.
      const on = live(S).filter(x => same(S, ch, next(x))).sort((a, b) => (b.pie ? 1 : 0) - (a.pie ? 1 : 0) || a.x - b.x);
      f = on[0];
      if (!f && S.strict && live(S).some(x => bare(next(x)) === bare(ch))) { say(S, 'case'); return 'case'; }
      if (!f) { if (!live(S).length || S.corn) return null; return oops(S, null); }
      if (!f.pie && !f.corn) S.lock = f;
    } else if (!same(S, ch, next(f))) {
      const p = live(S).find(x => x.pie && same(S, ch, next(x)));   // a pie in the air can be hit in the middle of a line
      if (p) f = p; else {
        if (S.strict && bare(next(f)) === bare(ch)) { say(S, 'case'); return 'case'; }
        return oops(S, f);
      }
    }
    const want = bare(next(f)); f.at++; f.slip = false; S.slips = 0; S.right++; S.hits[want] = (S.hits[want] || 0) + 1;
    S.streak++; S.best = Math.max(S.best, S.streak); S.crow = Math.min(CROW, S.crow + 1); if (S.crow === CROW) { S.crow++; say(S, 'ready'); }
    S.score += 10 + Math.min(40, Math.floor(S.streak / 10) * 5);
    say(S, 'peck', { f, ch: want });
    if (f.at >= f.text.length) clear(S, f); else if (!f.boss) f.x = Math.min(1, f.x + .004);
    return 'hit';
  }
  function oops(S, f) {
    S.wrong++; S.streak = 0; if (++S.slips >= 5) { S.slips = 0; S.jam = S.t + 1.6; say(S, 'jam'); }   // mashing jams the typewriter
    if (f) { const k = bare(next(f)); S.miss[k] = (S.miss[k] || 0) + 1; f.slip = true; }
    say(S, 'oops', { f }); return 'miss';
  }
  function clear(S, f) {
    f.done = 'egged'; f.t = 0; if (S.lock === f) S.lock = null; S.out++;
    S.score += f.corn ? 40 : f.text.length * 10; say(S, 'egged', { f });
    if (f.boss) { const b = S.boss; b.hurt = 1; b.x = Math.min(1, b.x + .1); b.t = 0; b.end = 3.4; line(S); if (!b.done) b.f.x = Math.min(.95, Math.max(.6, b.x + .12)); }
  }
  // Let go of the word being typed, to deal with a closer fox. Its letters stay typed.
  function drop(S) { if (S.lock) { S.lock = null; say(S, 'drop'); } }
  function crow(S) {
    if (S.state !== 'play' || S.crow < CROW) return false;
    S.crow = 0; for (const f of live(S)) if (!f.corn) { if (f.pie) { f.done = 'fled'; f.t = 0; } else f.push += f.boss ? .2 : .45; }
    say(S, 'crow'); return true;
  }
  const acc = S => S.right + S.wrong ? S.right / (S.right + S.wrong) : 1;
  const wpm = S => S.busy > 3 ? S.right / 5 / (S.busy / 60) : 0;
  // Three stars: finish, keep all the eggs, type with care. Speed never costs a star.
  const stars = S => S.state === 'won' ? 1 | (acc(S) >= .92 ? 2 : 0) | (S.eggs === EGGS ? 4 : 0) : 0;
  const total = S => S.lv ? S.lv.waves.length + (S.lv.boss ? 1 : 0) : 0;
  function progress(S) {
    if (!S.lv) return 0; const n = total(S); if (S.state === 'won') return 1;
    if (S.boss) return (S.lv.waves.length + S.boss.k / S.boss.says.length) / n;
    const w = Math.max(0, S.wave), size = S.lv.waves[w] || 1; return (w + (S.wave < 0 ? 0 : (size - S.left - live(S).filter(f => !f.corn).length) / size)) / n;
  }
  root.Sim = { start, step, type, crow, drop, acc, wpm, stars, progress, live, next, bare, EGGS, CROW, PACE };
})(typeof module === 'object' ? module.exports : window);
