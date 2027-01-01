/* The rules of Billy's Wordslide. No page code: the screen reads this and listens to game.events.
   A column is a list of tiles from the floor up. A tile's y is its height in rows, so nothing can overlap or drift. */
(function (root) {
  const LL = root.LL = root.LL || {}, W = LL.words;

  /* ==== Numbers to tune ==== */
  const T = {
    cols: 7, rows: 10, minWord: 3,
    points: { 3: 30, 4: 80, 5: 150, 6: 300, 7: 500, 8: 1000 }, extraLetter: 200, // each letter past 8
    freezeLong: 5, freezeIce: 3, freezeMax: 8,
    grace: 3.5,              // seconds a tile teeters on a full column before the game ends
    survival: {
      start: 28, levelTime: 25, every: 2.4, fastest: .2, fall: 3.2, fallUp: .28, fallMax: 9,
      rockfallFrom: 5, rockfallEvery: 26, rockfallWarn: 3.4,
      /* from: first level. faster: each level's wait is this much of the last one. kind: how often a letter is chosen to help longer words */
      zones: [
        { from: 1, name: 'The foothills', faster: .96, kind: .25 },
        { from: 5, name: 'The climb', faster: .91, kind: .4 },
        { from: 11, name: 'The summit', faster: .89, kind: .2 }
      ]
    },
    attack: { start: 28, time: 120, levelTime: 30, every: 1.85, faster: .88, fastest: .9, fall: 5, fallUp: .6, fallMax: 9 },
    relaxed: { start: 28, wordsPerLevel: 8, drop: [4, 5, 5, 6, 6, 7, 7, 8, 9, 10, 11, 12, 13, 14], fall: 9, fallUp: 0, fallMax: 9, floor: 24 },
    lonely: { survival: 25, attack: 25 }, // with fewer tiles than this, letters shower in so there is always enough to build a long word
    shower: 3, showerWait: 1,   // how many at once, and the seconds between them
    thin: 6                     // a freeze lets letters in only while more than this many are missing
  };
  const ROWS = { slide: 1, slide2: 2, avalanche: 3 };
  const EFFECT = n => n >= 8 ? 'avalanche' : n === 7 ? 'slide2' : n === 6 ? 'slide' : n === 5 ? 'under' : n === 4 ? 'bonus' : 'clear';
  const basePoints = n => n >= 8 ? T.points[8] + (n - 8) * T.extraLetter : T.points[n] || 0;

  function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  const zone = l => { const z = T.survival.zones; let k = z[0]; for (const q of z) if (l >= q.from) k = q; return k; };

  let nextId = 1;
  class Game {
    /* mode: 'survival', 'relaxed', 'attack' or 'lesson' (the tutorial: nothing falls by itself) */
    constructor(mode, seed) {
      this.mode = mode; this.rng = mulberry(seed === undefined ? Math.random() * 2 ** 32 : seed);
      this.conf = T[mode] || { start: 0, fall: 9, fallUp: 0, fallMax: 9 };
      this.dealer = new W.Dealer(this.rng);
      this.cols = Array.from({ length: T.cols }, () => []);
      this.ledge = [];                 // tiles waiting above the board: { t, col, stuck, grace }
      this.sel = [];                   // { t, as } in the order they were picked
      this.events = []; this.over = null;
      this.score = 0; this.elapsed = 0; this.level = 1; this.freeze = 0; this.freezeTurns = 0; this.hold = 0;
      this.levelLeft = this.conf.levelTime || 0; this.timeLeft = this.conf.time || 0;
      this.timer = 2.2; this.rockfallIn = 12; this.rockfall = false;
      this.stats = { words: 0, longest: '', letters: 0, spelled: 0, slides: 0, avalanches: 0, bestWord: 0, bestName: '', goldLen: 0 };
      this.lastWord = null;
      if (this.conf.start) this.fillStart();
      if (mode === 'relaxed') this.stockLedge();
    }
    emit(type, data) { this.events.push(Object.assign({ type }, data)); }
    takeEvents() { const e = this.events; this.events = []; return e; }

    /* ---- letters ---- */
    letters() { const out = []; for (const c of this.cols) for (const t of c) out.push(t.kind === 'wild' ? '?' : t.ch); for (const l of this.ledge) out.push(l.t.kind === 'wild' ? '?' : l.t.ch); return out; }
    make(ch, kind) { return { id: nextId++, ch, kind: kind || null, y: T.rows, v: 0, landed: false }; }
    deal() {
      const board = this.letters().filter(c => c !== '?'), kind = this.dealer.kind();
      if (kind === 'wild') return this.make('?', 'wild');
      return this.make(this.dealer.helpful(board), kind);
    }
    fillStart() {
      const n = this.conf.start; let list;
      for (let tries = 0; tries < 60; tries++) {        // keep dealing until the start is generous
        const d = new W.Dealer(this.rng); list = [];
        for (let i = 0; i < n; i++) list.push(d.next(list));
        this.dealer = d;
        if (W.find(list, 3, 4, 25).length >= 25 && W.find(list, 5, 5, 6).length >= 6 && W.find(list, 6, 8, 3).length >= 3) break;
      }
      list.forEach((ch, i) => { const t = this.make(ch), c = i % T.cols, r = Math.floor(i / T.cols); t.y = T.rows + r * 1.6 + c * .35; t.intro = true; this.cols[c].push(t); });
    }
    /* Low columns are likelier, but any column can be hit. */
    pickCol(taken) {
      const w = this.cols.map((c, i) => taken.includes(i) ? 0 : c.length >= T.rows ? .7 : 1 + (T.rows - c.length) * .55);
      const sum = w.reduce((a, b) => a + b, 0); if (!sum) return -1;
      let r = this.rng() * sum;
      for (let i = 0; i < w.length; i++) if (w[i] && (r -= w[i]) <= 0) return i;
      return w.findIndex(x => x > 0);
    }
    addLedge(n) {
      for (let i = 0; i < n; i++) {
        const col = this.pickCol(this.ledge.map(l => l.col)); if (col < 0) return;
        this.ledge.push({ t: this.deal(), col, stuck: false, grace: 0 });
      }
    }
    release(l) { this.ledge.splice(this.ledge.indexOf(l), 1); l.t.y = T.rows; this.cols[l.col].push(l.t); }
    tiles() { let n = 0; for (const c of this.cols) n += c.length; return n; }
    find(id) { for (let c = 0; c < T.cols; c++) for (let r = 0; r < this.cols[c].length; r++) if (this.cols[c][r].id === id) return { c, r, t: this.cols[c][r] }; return null; }

    /* ---- speed ---- */
    every() { const c = this.conf; let e = c.every; for (let l = 2; l <= this.level; l++) e *= this.mode === 'survival' ? zone(l).faster : c.faster; e = Math.max(c.fastest, e); return e; }
    /* A freeze must never be a punishment: a nearly empty board still fills up to a playable one. */
    refill(dt) { if (this.mode === 'relaxed' || !this.conf.start || this.missing() <= T.thin || (this.fillT = (this.fillT || 0) - dt) > 0) return; this.fillT = .4; for (let i = 0; i < T.shower; i++) { this.sky(); } for (const c of this.cols) for (const t of c) if (!t.landed) t.intro = true; }
    missing() { return Math.max(0, (T.lonely[this.mode] || 0) - this.tiles()); }
    fallSpeed() { const c = this.conf; return Math.min(c.fallMax, c.fall + c.fallUp * (this.level - 1)); }
    dropCount(level) { const d = this.conf.drop; const n = level || this.level; return n <= d.length ? d[n - 1] : d[d.length - 1] + n - d.length; }
    rockfallSize() { return Math.min(T.cols, 3 + Math.floor((this.level - T.survival.rockfallFrom) / 3)); }
    /* Late on, letters sometimes come in pairs */
    dropSize() { return this.mode === 'survival' && this.rng() < Math.min(.5, (this.level - 10) * .06) ? 2 : 1; }

    /* ---- time ---- */
    update(dt) {
      if (this.over) return;
      const m = this.mode;
      this.elapsed += dt;
      if (m === 'attack' && (this.timeLeft -= dt) <= 0) { this.timeLeft = 0; return this.end('time'); }
      if (this.conf.levelTime && (this.levelLeft -= dt) <= 0) { this.levelLeft += this.conf.levelTime; this.level++; this.dealer.kindness = this.mode === 'survival' ? zone(this.level).kind : .3; this.emit('level', { level: this.level }); }
      if (this.hold > 0) this.hold -= dt;
      if (this.freeze > 0) { this.freeze = Math.max(0, this.freeze - dt); if (!this.freeze) this.emit('thaw'); this.refill(dt); }
      else if (m === 'survival' || m === 'attack') this.spawn(dt);
      this.fall(dt);
    }
    spawn(dt) {
      if (this.over) return;
      if (m3(this) && !this.rockfall) this.rockfallIn -= dt;
      for (const l of this.ledge.slice()) if (l.stuck) {
        if (this.cols[l.col].length < T.rows) { this.release(l); continue; }
        if ((l.grace -= dt) <= 0) return this.end('overflow', l.col);
      }
      if ((this.timer -= dt) > 0) return;
      const waiting = this.ledge.some(l => l.stuck);
      for (const l of this.ledge.slice()) if (!l.stuck) {
        if (this.cols[l.col].length < T.rows) this.release(l);
        else { l.stuck = true; l.grace = T.grace; this.emit('teeter', { col: l.col }); }
      }
      if (waiting || this.ledge.length) { this.timer = .25; return; } // nothing new until the ledge is clear
      if (this.rockfall) { this.rockfall = false; this.rockfallIn = Math.max(13, T.survival.rockfallEvery - this.level * .8); this.addLedge(1); this.timer = this.every() * 1.8; return; }
      if (m3(this) && this.rockfallIn <= 0) { this.rockfall = true; this.addLedge(this.rockfallSize()); this.timer = Math.max(T.survival.rockfallWarn, this.every() * 1.6); this.emit('rockfall', { n: this.ledge.length }); return; }
      const low = this.missing(); if (low) { this.addLedge(Math.min(T.shower, low)); this.timer = Math.min(T.showerWait, this.every()); return; }
      const k = this.dropSize(); this.addLedge(k); this.timer = this.every() * (k > 1 ? 1.45 : 1);
    }
    fall(dt) {
      const speed = this.missing() > 2 ? Math.max(8, this.fallSpeed()) : this.fallSpeed();
      for (let c = 0; c < T.cols; c++) for (let r = 0, col = this.cols[c]; r < col.length; r++) {
        const t = col[r], floor = r ? col[r - 1].y + 1 : 0;
        if (t.y > floor + 1e-6) {
          if (!t.landed) { if (this.freeze > 0 && !t.intro) { t.v = 0; continue; } t.v = t.intro ? Math.min(26, t.v + 70 * dt) : speed; }
          else { if (this.hold > 0) continue; t.v = Math.min(22, t.v + 60 * dt); }
          t.y -= t.v * dt;
        }
        if (t.y <= floor + 1e-6) {
          t.y = floor;
          const still = !r || (col[r - 1].landed && !col[r - 1].v);
          if (still) {
            if (!t.landed) { t.landed = true; t.intro = false; this.emit('land', { t, col: c, row: r }); }
            else if (t.v > 5) this.emit('thud', { col: c, row: r });
            t.v = 0;
          }
        }
      }
    }
    settled() { return this.cols.every(c => c.every(t => t.landed && !t.v)); }

    /* ---- picking letters ---- */
    toggle(id) {
      if (this.over) return null;
      const i = this.sel.findIndex(s => s.t.id === id);
      if (i >= 0) { this.sel.splice(i, 1); return 'off'; }
      const f = this.find(id); if (!f || !f.t.landed || this.sel.length >= W.MAX) return null;
      this.sel.push({ t: f.t, as: null }); return 'on';
    }
    /* Typing takes a matching tile: gold first, then ice, then the highest tile in the tallest column. A wildcard is the last resort. */
    type(ch) {
      if (this.over || this.sel.length >= W.MAX) return null;
      let best = null, rank = -1;
      this.cols.forEach(col => col.forEach((t, r) => {
        if (!t.landed || this.sel.some(s => s.t === t)) return;
        const wild = t.kind === 'wild'; if (!wild && t.ch !== ch) return;
        const k = (wild ? 0 : t.kind === 'gold' ? 3000 : t.kind === 'ice' ? 2000 : 1000) + col.length * 20 + r;
        if (k > rank) { rank = k; best = t; }
      }));
      if (!best) return null;
      this.sel.push({ t: best, as: best.kind === 'wild' ? ch : null }); return best;
    }
    back() { return this.sel.pop() || null; }
    clear() { const n = this.sel.length; this.sel = []; return n; }
    chars() { return this.sel.map(s => s.t.kind === 'wild' ? s.as || '?' : s.t.ch); }

    /* ---- sending a word ---- */
    submit() {
      if (this.over) return { ok: false, why: 'over' };
      const n = this.sel.length;
      if (n < T.minWord) return { ok: false, why: 'short' };
      if (new Set(this.sel.map(s => s.t.id)).size !== n || this.sel.some(s => !this.find(s.t.id))) { this.sel = []; return { ok: false, why: 'stale' }; }
      const chars = this.chars(), word = W.resolve(chars);
      if (!word) return { ok: false, why: 'unknown', word: chars.join('') };

      const picked = this.sel; this.sel = [];               // cleared first, so the same tiles can never score twice
      const effect = EFFECT(n), gold = picked.some(s => s.t.kind === 'gold'), ice = picked.some(s => s.t.kind === 'ice');
      const points = basePoints(n) * (gold ? 2 : 1);
      const gone = [], take = (c, r, why) => gone.push({ t: this.cols[c][r], col: c, y: this.cols[c][r].y, why });
      const ids = new Set(picked.map(s => s.t.id));
      picked.forEach(s => { const f = this.find(s.t.id); take(f.c, f.r, 'word'); });
      if (effect === 'under') for (const s of picked) {
        const f = this.find(s.t.id), under = f.r > 0 && this.cols[f.c][f.r - 1];
        if (under && !ids.has(under.id)) { ids.add(under.id); take(f.c, f.r - 1, 'under'); }
      }
      const drop = set => { this.cols = this.cols.map(c => c.filter(t => !set.has(t.id))); };
      drop(ids);
      const rows = ROWS[effect] || 0;
      if (rows) {
        const more = new Set();
        this.cols.forEach((col, c) => { for (let r = 0; r < rows && r < col.length; r++) if (col[r].landed) { more.add(col[r].id); take(c, r, 'slide'); } });
        drop(more); this.stats[effect === 'avalanche' ? 'avalanches' : 'slides']++; this.hold = .3 + rows * .14; // the rocks above hang for a moment
      } else this.hold = .1;

      let cold = 0; if (effect === 'avalanche') cold += T.freezeLong; if (ice) cold += T.freezeIce;
      if (this.mode === 'relaxed') this.freezeTurns += (effect === 'avalanche' ? 2 : 0) + (ice ? 1 : 0);
      else if (cold && this.mode !== 'lesson') this.freeze = Math.min(T.freezeMax, this.freeze + cold);

      this.score += points;
      const s = this.stats; s.words++; s.letters += gone.length; s.spelled += n; if (points > s.bestWord) { s.bestWord = points; s.bestName = word; }
      if (word.length > s.longest.length) s.longest = word;
      if (gold) s.goldLen = Math.max(s.goldLen, n);
      this.lastWord = word;
      const ev = { word, n, points, effect, gold, ice, cold, gone, picked };
      this.emit('word', ev);
      if (this.mode === 'relaxed') this.turn();
      return Object.assign({ ok: true }, ev);
    }

    /* ---- Relaxed: letters only fall after a word ---- */
    stockLedge() { this.addLedge(Math.min(T.cols, this.dropCount()) - this.ledge.length); }
    turn() {
      const frozen = this.freezeTurns > 0;
      const lost = this.ledge.find(l => l.stuck && this.cols[l.col].length >= T.rows);
      for (const l of this.ledge.slice()) if (l.stuck && this.cols[l.col].length < T.rows) this.release(l);
      const level = 1 + Math.floor(this.stats.words / this.conf.wordsPerLevel);
      if (frozen) { this.freezeTurns--; this.emit('skipdrop', { left: this.freezeTurns }); }
      else {
        if (lost) return this.end('overflow', lost.col);
        for (const l of this.ledge.slice()) { if (this.cols[l.col].length < T.rows) this.release(l); else { l.stuck = true; l.grace = Infinity; this.emit('teeter', { col: l.col }); } }
        /* Letters past seven come straight from the sky, only where there is room */
        for (let i = T.cols; i < this.dropCount(); i++) this.sky();
      }
      while (this.tiles() < T.relaxed.floor && this.sky());
      if (level > this.level) { this.level = level; this.emit('level', { level }); }
      this.stockLedge(); this.rescue();
    }
    /* Relaxed must never strand you: if no everyday word is left, a letter turns into a wildcard. */
    rescue() {
      for (let i = 0; i < 4; i++) {
        const plain = this.cols.flat().filter(t => !t.kind), all = this.cols.flat().map(t => t.kind === 'wild' ? '?' : t.ch);
        if (!plain.length || W.find(all, 3, 9, 1).length) return;
        const t = plain[Math.floor(this.rng() * plain.length)]; t.kind = 'wild'; t.ch = '?'; this.emit('rescue', { t });
      }
    }
    sky() {
      const open = this.cols.map((c, i) => c.length < T.rows ? i : -1).filter(i => i >= 0); if (!open.length) return false;
      const c = open[Math.floor(this.rng() * open.length)], t = this.deal(), top = this.cols[c][this.cols[c].length - 1];
      t.y = Math.max(T.rows + 1, top ? top.y + 1.3 : 0); this.cols[c].push(t); return true;
    }

    end(why, col) { if (this.over) return; this.over = { why, col }; this.sel = []; this.emit('over', { why, col }); }
  }
  const m3 = g => g.mode === 'survival' && g.level >= T.survival.rockfallFrom;

  LL.T = T; LL.Game = Game; LL.EFFECT = EFFECT; LL.ROWS = ROWS; LL.zone = zone; LL.basePoints = basePoints; LL.rng = mulberry;
})(typeof window === 'undefined' ? globalThis : window);
