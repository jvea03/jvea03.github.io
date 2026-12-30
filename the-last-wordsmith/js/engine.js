/* The battle rules. No page or drawing code: every action returns a list of events, and the scene plays them back.
   Each event carries a snapshot (s) of how things stood at that moment, so the screen never has to guess. */
(function (root) {
  const LW = root.LW = root.LW || {};
  const W = LW.words;

  const DMG = { 3: 4, 4: 7, 5: 11, 6: 17, 7: 25, 8: 36, 9: 50 };
  const BOSS_DMG = { 3: 1, 4: 3, 5: 8, 6: 15, 7: 25, 8: 40, 9: 60 };
  LW.DMG = DMG; LW.BOSS_DMG = BOSS_DMG;
  const BAD = ['frozen', 'cursed'];

  const EDICTS = [
    { tx: 'No word may use the letter E.', test: w => !w.includes('e') },
    { tx: 'No word may use the letter S.', test: w => !w.includes('s') },
    { tx: 'No word may use the letter A.', test: w => !w.includes('a') },
    { tx: 'Words must have at least 5 letters.', test: w => w.length >= 5 },
    { tx: 'Words must have an even number of letters.', test: w => w.length % 2 === 0 },
    { tx: 'Words must not start with a vowel.', test: w => !W.isVowel(w[0]) },
    { tx: 'Words must have at least 2 vowels.', test: w => w.replace(/[^aeiou]/g, '').length >= 2 },
  ];

  /* Everything upgrades and equipment add up to. */
  LW.mods = function (pl) {
    const m = { dmg: 0, spell: 0, crit: 0, def: 0, hp: 0, shuffle: 0, fortune: 0, shortWords: 0, longWords: 0, burnT: 0, thorns: 0, startBlock: 0, longHeal: 0 };
    for (const slot in pl.gear) { const g = LW.GEAR[pl.gear[slot]]; if (g) for (const k in g.m) m[k] += g.m[k]; }
    const u = pl.up || {};
    m.dmg += .1 * (u.power || 0); m.spell += .15 * (u.spell || 0); m.def += .05 * (u.defense || 0);
    m.shuffle += u.shuffle || 0; m.fortune += u.fortune || 0; m.heal = 1 + .2 * (u.healing || 0);
    return m;
  };
  LW.maxHp = pl => 52 + 3 * (pl.level - 1) + 10 * ((pl.up || {}).health || 0) + LW.mods(pl).hp;

  let uid = 1;
  class Battle {
    /* o: foes [{id, hp, atk, elite}], player {hp, level, up, gear}, known Set, trues (how many of the five magical words), opened (levels open, for tiles),
          gentle, rng, letters (fixed first tiles), snaps, bonus {shuffles, block} */
    constructor(o) {
      this.o = o; this.rng = o.rng || Math.random; this.snaps = o.snaps !== false;
      this.m = LW.mods(o.player); this.level = o.player.level;
      this.known = o.known || new Set(); this.found = [];
      this.sc = (1 + this.m.spell) * (1 + .06 * (this.level - 1)); this.hs = (1 + this.m.spell) * (1 + .025 * (this.level - 1)); // attack magic, and gentler healing magic
      this.p = { hp: o.player.hp, max: LW.maxHp(o.player), block: this.m.startBlock + ((o.bonus || {}).block || 0), st: {} };
      this.turn = 1; this.cd = {}; this.used = new Set(); this.last = ''; this.ev = [];
      this.shuffles = 2 + this.m.shuffle + ((o.bonus || {}).shuffles || 0); this.hints = o.gentle ? 6 : 4; this.itemUsed = false;
      this.stats = { longest: '', best: 0, words: 0, dealt: 0, coins: 0 };
      this.enemies = o.foes.map(f => this.make(f));
      this.boss = this.enemies.find(e => e.def.boss) || null;
      this.target = 0;
      if (this.boss) this.setupBoss(this.boss);
      this.tiles = [];
      const first = o.letters ? o.letters.split('') : W.deal(this.rng, [], 9, { min: this.minWord() });
      for (const ch of first) this.tiles.push({ id: uid++, ch, sp: null, n: 0, off: 0 });
      if (!o.letters) this.tiles.forEach(t => this.maybeSpecial(t));
      this.over = null;
    }
    make(f) {
      const def = LW.CREATURE(f.id), base = def.boss ? { hp: def.hp, atk: def.atk } : { hp: LW.BASE.hp[def.realm] * def.hp, atk: LW.BASE.atk[def.realm] * def.atk };
      const g = this.o.gentle, hp = Math.max(4, Math.round(base.hp * (f.hp || 1) * (f.elite ? 1.55 : 1) * (g ? (def.boss ? .6 : .75) : 1)));
      return { uid: uid++, id: f.id, def, elite: !!f.elite, name: (f.elite ? 'Bold ' : '') + def.name, hp, max: hp, atk: base.atk * (f.atk || 1) * (f.elite ? 1.2 : 1) * (g ? .5 : 1),
        block: 0, plates: 0, st: {}, pat: def.pat, i: def.boss || def.minion ? 0 : Math.floor(this.rng() * 2) % def.pat.length, immune: 0, phase: 0, k: f.hp || 1 };
    }
    setupBoss(e) {
      if (e.id === 'serpent') e.plates = 3;
      if (e.id === 'hollow') { e.phases = LW.HOLLOW_PHASES; e.base = e.max / LW.BOSSES.hollow.hp; this.trueLeft = LW.SPELLS.filter(s => s.true !== undefined).map(s => s.w); }
    }

    /* ---- small helpers ---- */
    alive() { return this.enemies.filter(e => e.hp > 0); }
    get tgt() { const e = this.enemies[this.target]; return e && e.hp > 0 ? e : this.alive()[0]; }
    aim(i) { if (this.enemies[i] && this.enemies[i].hp > 0) this.target = i; }
    fixAim() { if (!(this.enemies[this.target] && this.enemies[this.target].hp > 0)) this.target = Math.max(0, this.enemies.findIndex(e => e.hp > 0)); }
    emit(t, d) { const e = Object.assign({ t }, d); if (this.snaps) e.s = this.snap(); this.ev.push(e); return e; }
    flush() { const e = this.ev; this.ev = []; return e; }
    snap() {
      const st = s => { const o = {}; for (const k in s) o[k] = { n: s[k].n, t: s[k].t }; return o; };
      return {
        p: { hp: this.p.hp, max: this.p.max, block: this.p.block, st: st(this.p.st) }, target: this.target, seal: this.seal || 0, edict: this.edict ? this.edict.tx : null, clue: this.clueText(),
        foes: this.enemies.map(e => ({ uid: e.uid, id: e.id, name: e.name, elite: e.elite, hp: e.hp, max: e.max, block: e.block, plates: e.plates, st: st(e.st), intent: this.intent(e), boss: !!e.def.boss, phase: e.phase })),
        tiles: this.tiles.map(t => ({ ...t })), shuffles: this.shuffles, hints: this.hints, turn: this.turn,
      };
    }
    minWord() { return this.boss ? (this.o.gentle ? 5 : 6) : this.rng() < .6 ? 5 : 4; }
    letters(only) { return (only || this.tiles).filter(t => !t.off).map(t => t.sp === 'wild' ? '?' : t.ch); }
    active(w) { const s = LW.SPELL[w]; return !!s && (s.true === undefined || s.true < (this.o.trues || 0)) && !this.seal; }
    ready(w) { return this.active(w) && !this.cd[w]; }
    secretHere(had) { if (this.clue) return false; const L = this.letters().filter(c => c !== '?'); return Object.keys(LW.OBSCURE).some(w => !had.includes(w) && W.canSpell(w, L)); }
    /* Can the letters spell magic that the creature you are aiming at is weak to? Only words that hurt count: the weakness does nothing for the others. Only tools/simtest.js asks: the game does not announce it. */
    magicHere() { const e = this.tgt; if (!e || !e.def.weakEl || this.clue || this.seal) return false; const L = this.letters().filter(c => c !== '?'); return LW.SPELLS.some(s => s.el === e.def.weakEl && s.fx.some(f => ['dmg', 'all', 'burn', 'poison', 'drain'].includes(f[0])) && this.ready(s.w) && W.canSpell(s.w, L)); }

    /* ---- the numbers ---- */
    calc(word, tiles, e) {
      const L = word.length, why = [];
      let n = (e.def.boss ? BOSS_DMG : DMG)[L] + 2 * word.split('').filter(W.isRare).length;
      let mult = 1 + this.m.dmg;
      if (L <= 4) mult += this.m.shortWords; if (L >= 6) mult += this.m.longWords;
      const st = this.p.st, boost = this.seal ? 1.5 : 1;
      if (st.muffle) mult *= .75;
      if (st.focus) { mult *= 1 + st.focus.n; why.push('focus'); }
      const ice = this.tiles.filter(t => t.sp === 'frozen' && !tiles.includes(t)).length; mult *= Math.pow(.85, ice);
      if (this.used.has(word)) { mult *= .5; why.push('echo'); }
      for (const t of tiles) { if (t.sp === 'gold') mult *= 1 + boost; if (t.sp === 'legend') mult *= 1 + 2 * boost; }
      const S = LW.SHAPES, d = e.def;
      let tag = null;
      if (d.weak && S[d.weak].test(word)) { mult *= 1.5; tag = 'weak'; }
      if (d.resist && S[d.resist].test(word)) { mult *= .5; tag = 'resist'; }
      if (e.def.boss) {
        if (this.rooted(e)) { mult *= .5; why.push('roots'); }
        if (this.edict && !this.edict.test(word)) { mult *= .25; why.push('edict'); }
        if (e.id === 'king' && e.phase === 1 && L === this.last.length) { mult *= .5; why.push('same length'); }
      }
      if (e.plates > 0) { mult *= L >= 5 ? .6 : .25; why.push('plates'); }
      if (e.st.mark) mult *= 1 + e.st.mark.n;
      n = n * mult + tiles.filter(t => t.sp === 'charge').length * 4 * this.sc * boost;
      return { n: Math.max(1, Math.round(n)), tag, why };
    }
    rooted(e) { return (e.id === 'oak' || this.borrowed === 'roots') && this.enemies.some(x => x.def.minion && x.hp > 0); }
    preview(ids) {
      const tiles = ids.map(i => this.tiles[i]);
      if (tiles.some(t => !t || t.off)) return null;
      const chars = tiles.map(t => t.sp === 'wild' ? '?' : t.ch);
      if (ids.length < 3) return null;
      const word = W.resolve(chars, w => this.ready(w));
      if (!word) return null;
      const e = this.tgt, c = e ? this.calc(word, tiles, e) : { n: 0, why: [] };
      return { word, n: c.n, tag: c.tag, why: c.why, spell: this.ready(word) ? LW.SPELL[word] : null, cooling: this.active(word) && this.cd[word] ? this.cd[word] : 0 };
    }

    /* ---- hurting and healing ---- */
    hurt(e, n, o) {
      if (e.hp <= 0) return 0;
      o = o || {};
      if (o.el) { if (e.def.weakEl === o.el) { n *= 1.5; o.tag = 'weak'; } else if (e.def.resistEl === o.el) { n *= .5; o.tag = 'resist'; } if (e.st.mark) n *= 1 + e.st.mark.n; if (this.rooted(e)) n *= .5; if (e.plates > 0) n *= .5; }
      n = Math.max(1, Math.round(n));
      let soaked = 0;
      if (e.block && !o.dot) { soaked = Math.min(e.block, n); e.block -= soaked; }
      const real = Math.min(e.hp, n - soaked);
      e.hp -= n - soaked; if (e.hp < 0) e.hp = 0;
      if (e.id === 'hollow' && e.phase === 3 && this.trueLeft.length && !o.lock) e.hp = Math.max(e.hp, Math.round(e.max / 5 * (this.trueLeft.length - 1)) + 1); // each lock needs its own word
      this.stats.dealt += real; if (o.word) this.stats.best = Math.max(this.stats.best, n);
      this.emit('hit', { e: e.uid, n, soaked, crit: o.crit, tag: o.tag, el: o.el, dot: o.dot, word: o.word });
      if (e.hp <= 0) this.fall(e); else if (e.def.boss) this.bossCheck(e);
      return real;
    }
    fall(e) {
      if (e.id === 'hollow' && e.phase < 3) {
          e.phase++; const ph = e.phases[e.phase]; e.max = e.hp = Math.round(ph.hp * e.base); e.pat = ph.pat; e.i = 0; e.st = {}; e.block = 0; e.plates = 0; e.name = ph.name; e.immune = 1; e.fresh = true;
          this.edict = null; this.seal = 0; this.borrowed = null; this.enemies.forEach(x => { if (x !== e) x.hp = 0; });
          if (e.phase === 3) { this.tiles.forEach(t => { t.off = 0; if (BAD.includes(t.sp)) t.sp = null; }); this.nextClue(); } // ALPHABET needs eight tiles
          this.emit('phase', { e: e.uid, phase: e.phase, name: e.name, rules: ph.rules });
        return;
      }
      this.emit('die', { e: e.uid, boss: !!e.def.boss });
      if (e === this.boss) this.enemies.forEach(x => { if (x.hp > 0) { x.hp = 0; this.emit('die', { e: x.uid }); } });
    }
    bossCheck(e) {
      const f = e.hp / e.max;
      if (e.id === 'serpent' && f < .5 && !e.phase) { e.phase = 1; e.plates = 2; this.emit('phase', { e: e.uid, phase: 1, say: 'New crystal grows over the old cracks!' }); }
      if (e.id === 'king') {
        if (f < .34 && e.phase < 2) { e.phase = 2; e.block = 0; e.pat = [['multi', .62, 2], ['multi', .62, 2], ['rest', 'He stares at his own hands.'], ['charge', 'He raises the royal blade...'], ['heavy', 1.6]]; e.i = 0; this.emit('phase', { e: e.uid, phase: 2, say: 'The King throws down his shields!' }); }
        else if (f < .67 && e.phase < 1) { e.phase = 1; e.pat = [['guard', 20], ['hit', 1], ['hit', 1.1], ['rest', 'He waits to be announced.']]; e.i = 0; this.emit('phase', { e: e.uid, phase: 1, say: 'The King calls for his shields. He has heard your last trick.' }); }
      }
    }
    heal(n, raw) {
      n = Math.round(raw ? n : n * this.m.heal); const was = this.p.hp;
      this.p.hp = Math.min(this.p.max, this.p.hp + n);
      this.emit('heal', { n: this.p.hp - was });
    }
    put(who, k, n, t) { const s = who.st[k]; who.st[k] = { n: Math.max(n || 0, s ? s.n : 0), t: Math.max(t || 1, s ? s.t : 0) }; }

    /* What an enemy is about to do, with the real number after your defenses. */
    hitSize(e, k) {
      let n = e.atk * k * (1 - Math.min(.6, this.m.def));
      if (e.st.weaken) n *= .65; if (this.p.st.barrier) n *= .5;
      return Math.max(1, Math.round(n));
    }
    intent(e) {
      if (e.hp <= 0) return null;
      const m = e.pat[e.i % e.pat.length], k = m[0];
      if (e.st.freeze) return { k: 'frozen', tx: 'Frozen: it will miss this turn.' };
      const say = {
        hit: () => ({ n: this.hitSize(e, m[1]), tx: 'Attacks for ' + this.hitSize(e, m[1]) + '.' }),
        heavy: () => ({ n: this.hitSize(e, m[1]), tx: 'A heavy blow for ' + this.hitSize(e, m[1]) + '! Block, freeze or weaken it.' }),
        multi: () => ({ n: this.hitSize(e, m[1]), x: m[2], tx: 'Attacks ' + m[2] + ' times for ' + this.hitSize(e, m[1]) + '.' }),
        charge: () => ({ tx: m[1] + ' A heavy blow comes next turn.' }),
        rest: () => ({ tx: m[1] }),
        guard: () => ({ n: this.guardSize(e, m[1]), tx: 'Will block ' + this.guardSize(e, m[1]) + ' damage.' }),
        mend: () => ({ tx: 'Will heal itself.' }),
        poison: () => ({ tx: 'Will poison you.' }), muffle: () => ({ tx: 'Will muffle you: words do 25% less for ' + m[2] + ' turns.' }),
        frost: () => ({ tx: 'Will freeze ' + (m[1] > 1 ? m[1] + ' tiles.' : 'a tile.') }), curse: () => ({ tx: 'Will curse ' + (m[1] > 1 ? m[1] + ' tiles.' : 'a tile.') }),
        erase: () => ({ tx: 'Will erase ' + (m[1] > 1 ? m[1] + ' tiles' : 'a tile') + ' for ' + m[2] + ' turns.' }), swap: () => ({ tx: 'Will change ' + m[1] + ' of your letters.' }),
        call: () => ({ tx: 'Will call for help.' }), edict: () => ({ tx: 'Will write a new edict.' }), seal: () => ({ tx: 'Will seal magic words for 3 turns.' }), borrow: () => ({ tx: 'Will borrow another boss\'s trick.' }),
      }[k]();
      return Object.assign({ k }, say);
    }
    guardSize(e, n) { return Math.round(n * e.k * (this.o.gentle ? .7 : 1)); }

    strike(e, k) { // one hit on the player
      let n = this.hitSize(e, k);
      const st = this.p.st;
      if (st.reflect) { this.emit('reflect', { e: e.uid }); if (--st.reflect.t <= 0) delete st.reflect; this.hurt(e, n * 1.2, {}); return; }
      const soaked = Math.min(this.p.block, n); this.p.block -= soaked;
      this.p.hp = Math.max(0, this.p.hp - (n - soaked));
      this.emit('ouch', { e: e.uid, n: n - soaked, soaked, heavy: k >= 1.5 });
      if (this.m.thorns && n) this.hurt(e, n * this.m.thorns, {});
      this.checkFall();
    }
    checkFall() {
      if (this.p.hp > 0 || this.over) return;
      if (this.p.st.revive) { const f = this.p.st.revive.n; delete this.p.st.revive; this.p.hp = Math.round(this.p.max * Math.min(.8, f)); this.emit('revive', {}); } else { this.over = 'lose'; this.emit('lose', {}); }
    }

    /* ---- tiles ---- */
    kinds() { const T = LW.TILES; return Object.keys(T).filter(k => T[k].good && (this.o.opened || 0) >= T[k].since); }
    pickKind(better) {
      const T = LW.TILES, list = this.kinds(); if (!list.length) return null;
      const w = k => T[k].good * (better && (k === 'gold' || k === 'legend' || k === 'wild') ? 2.2 : 1);
      let r = this.rng() * list.reduce((n, k) => n + w(k), 0);
      for (const k of list) if ((r -= w(k)) <= 0) return k;
      return list[0];
    }
    maybeSpecial(t) { if (this.rng() < (.05 + .016 * this.m.fortune) * (this.boss ? 1.5 : 1)) t.sp = this.pickKind(); }
    refill(idx, word) {
      const kept = this.tiles.filter((t, i) => !idx.includes(i)), usable = this.letters(kept).filter(c => c !== '?');
      let seeds = null;
      if (this.clue) seeds = [this.clue];
      else if (!this.seal && this.rng() < .36) {
        const list = LW.SPELLS.filter(s => (s.true === undefined || s.true < (this.o.trues || 0)) && !this.cd[s.w] && s.cd < 90);
        const fresh = list.filter(s => !this.known.has(s.w)); seeds = (fresh.length && this.rng() < .6 ? fresh : list).map(s => s.w);
      }
      const got = W.deal(this.rng, usable, idx.length, { min: this.minWord(), seeds });
      const slots = idx.slice().sort((a, b) => a - b), made = [];
      slots.forEach((i, k) => { const t = { id: uid++, ch: got[k], sp: null, n: 0, off: 0 }; this.maybeSpecial(t); this.tiles[i] = t; made.push(t); });
      const L = word ? word.length : 0, gift = L >= 8 ? 2 : L >= 6 ? 1 : L === 5 && this.rng() < .3 ? 1 : 0;
      W.shuffle(made.filter(t => !t.sp), this.rng).slice(0, gift).forEach(t => { t.sp = this.pickKind(L >= 7); });
      this.playable();
    }
    /* The tiles must always spell something, whatever the enemy has done to them. */
    playable() {
      const okay = this.edict ? w => this.edict.test(w) : null;
      for (let t = 0; t < 12; t++) {
        const L = this.letters();
        if (W.findCommon(L, 3, 9, null, false, okay)) break;
        this.redeal(this.tiles.filter(x => !x.off && x.sp !== 'wild').slice(0, 3 + (t >> 1)));
      }
      if (this.clue && !W.canSpell(this.clue, this.letters())) { // Webster bends the letters toward the clue
        const spare = this.tiles.filter(t => !t.off && t.sp !== 'wild'), keep = [], need = this.clue.split('');
        for (const t of spare) { const i = need.indexOf(t.ch); if (i >= 0) need.splice(i, 1); else keep.push(t); }
        W.shuffle(keep, this.rng); while (need.length && keep.length) keep.pop().ch = need.pop();
      }
    }
    redeal(list) {
      const kept = this.letters(this.tiles.filter(t => !list.includes(t))).filter(c => c !== '?');
      const got = W.deal(this.rng, kept, list.length, { min: 4, seeds: this.clue ? [this.clue] : null });
      list.forEach((t, i) => { t.ch = got[i]; });
    }
    spoil(kind, count, turns) {
      const free = this.tiles.filter(t => !t.off && !BAD.includes(t.sp)), bad = this.tiles.filter(t => t.off || BAD.includes(t.sp)).length;
      const plain = W.shuffle(free.filter(t => !t.sp), this.rng), pick = plain.concat(W.shuffle(free.filter(t => t.sp), this.rng)).slice(0, Math.max(0, Math.min(count, 3 - bad)));
      pick.forEach(t => { if (kind === 'off') { t.off = turns; t.sp = null; } else { t.sp = kind; t.n = kind === 'cursed' ? 4 : 0; } });
      this.playable();
      return pick.map(t => t.id);
    }
    reshuffle() {
      if (this.shuffles <= 0 || this.over) return null;
      this.shuffles--;
      const list = this.tiles.filter(t => !t.off && !BAD.includes(t.sp) && t.sp !== 'wild');
      this.redeal(list); list.forEach(t => { t.id = uid++; }); this.playable();
      this.emit('shuffle', { ids: list.map(t => t.id) });
      return this.flush();
    }
    /* First press: the start of a word. Press again with the same letters: the rest of it. */
    hint() {
      if (this.hints <= 0 || this.over) return null;
      const L = this.letters(), key = this.tiles.map(t => t.id + t.ch + t.off).sort().join(), more = this.hinted && this.hinted.key === key;
      const word = more ? this.hinted.word : this.clue && W.canSpell(this.clue, L) ? this.clue : W.best(L, w => Math.min(w.length, 6) + (this.edict && !this.edict.test(w) ? -9 : 0) + (this.used.has(w) ? -3 : 0), 'easy', 6) || W.findCommon(L, 3, 9);
      if (!word) return null;
      if (!more || !this.hinted.full) this.hints--;
      this.hinted = { key, word, full: more };
      const ids = [], left = this.tiles.map((t, i) => i).filter(i => !this.tiles[i].off);
      for (const ch of word) { let k = left.findIndex(i => this.tiles[i].ch === ch && this.tiles[i].sp !== 'wild'); if (k < 0) k = left.findIndex(i => this.tiles[i].sp === 'wild'); ids.push(left.splice(k, 1)[0]); }
      return more ? ids : ids.slice(0, Math.ceil(word.length / 2));
    }
    /* Only moves the tiles around. Free, as often as you like. */
    mix() { const was = this.tiles.map(t => t.id).join(); do W.shuffle(this.tiles, Math.random); while (this.tiles.map(t => t.id).join() === was); }
    nextClue() { this.clue = this.trueLeft.length ? this.trueLeft[0] : null; this.clueAge = 0; }
    /* Webster says more each time you play something else, so nobody can get stuck. */
    clueText() { const w = this.clue; if (!w) return null; const s = w.toUpperCase(), h = LW.SPELL[w].hint; return this.clueAge < 2 ? h : this.clueAge < 4 ? h + ' It starts with ' + s.slice(0, Math.ceil(s.length / 2)) + '.' : 'Oh, fine. It is ' + s + '.'; }

    useItem(kind) {
      if (this.itemUsed || this.over) return null;
      if (kind === 'potion') { if (this.p.hp >= this.p.max) return null; this.heal(this.p.max * .4); }
      else if (kind === 'charm') { this.p.block += Math.round(18 + this.level * 1.6); this.emit('block', {}); }
      else if (kind === 'scroll') { this.shuffles += 2; this.emit('note', { tx: '+2 New letters' }); }
      else if (kind === 'blank') {
        const list = this.tiles.filter(t => !t.off && !t.sp); if (!list.length) return null;
        const rank = t => 'qzxjvkwuy'.indexOf(t.ch); list.sort((a, b) => (rank(a) < 0 ? 99 : rank(a)) - (rank(b) < 0 ? 99 : rank(b)));
        list[0].sp = 'wild'; this.emit('tiles', { ids: [list[0].id] });
      } else return null;
      this.itemUsed = true;
      return this.flush();
    }

    /* ---- magic ---- */
    cast(s, e) {
      const first = !this.known.has(s.w);
      if (first) { this.known.add(s.w); this.found.push(s.w); }
      this.cd[s.w] = s.cd + 1;
      this.emit('spell', { w: s.w, el: s.el, first, e: e ? e.uid : 0 });
      const p = this.p, sc = this.sc;
      for (const [k, n, t] of s.fx) {
        const E = e && e.hp > 0 ? e : this.alive()[0];
        const elem = E && E.def.weakEl === s.el ? 1.5 : E && E.def.resistEl === s.el ? .5 : 1;
        if (k === 'dmg') { if (E) this.hurt(E, n * sc, { el: s.el }); }
        else if (k === 'all') this.alive().forEach(x => this.hurt(x, n * sc, { el: s.el }));
        else if (k === 'burn' || k === 'poison') { if (E) { this.put(E, k, Math.round(n * sc * elem), t + (k === 'burn' ? this.m.burnT : 0)); this.emit('status', { e: E.uid, k }); } }
        else if (k === 'freeze') { if (E) { if (E.immune > 0) this.emit('note', { e: E.uid, tx: 'Still shivering: immune' }); else { this.put(E, 'freeze', 0, 1); this.emit('status', { e: E.uid, k }); } } }
        else if (k === 'weaken') { if (E) { this.put(E, k, 0, t); this.emit('status', { e: E.uid, k }); } }
        else if (k === 'mark') { if (E) { this.put(E, k, n, t + 1); this.emit('status', { e: E.uid, k }); } }
        else if (k === 'break') { if (E && (E.plates || E.block)) { E.plates = Math.max(0, E.plates - n); E.block = 0; this.emit('crack', { e: E.uid, plates: E.plates }); } }
        else if (k === 'heal') this.heal(n * this.hs);
        else if (k === 'regen') { this.put(p, k, Math.round(n * this.hs * this.m.heal), t); this.emit('status', { k }); }
        else if (k === 'block') { p.block = Math.min(p.max, p.block + Math.round(n * this.hs * 1.15)); this.emit('block', {}); }
        else if (k === 'drain') { if (E) { const got = this.hurt(E, n * sc, { el: s.el }); this.heal(got * .5); } }
        else if (k === 'cleanse') { delete p.st.poison; delete p.st.muffle; this.tiles.forEach(x => { if (BAD.includes(x.sp)) x.sp = null; x.off = 0; }); this.emit('cleanse', {}); }
        else if (k === 'revive') { if (this.revived) this.emit('note', { tx: 'Only once per battle' }); else { this.revived = true; this.put(p, k, n * (1 + this.m.spell * .5), 99); this.emit('status', { k }); } }
        else if (k === 'treasure') { this.treasure = true; this.emit('note', { tx: 'Hidden treasure revealed!' }); }
        else if (k === 'coins') { const c = Math.round(n * (1 + (this.o.realm || 0) * .5)); this.stats.coins += c; this.emit('note', { tx: '+' + c + ' coins' }); }
        else if (k === 'shuffles') { this.shuffles += n; this.emit('note', { tx: '+1 New letters' }); }
        else if (k === 'again') this.again = true;
        else if (k === 'tiles') this.gifts = (this.gifts || []).concat(Array(t).fill(n));
        else if (k === 'focus' || k === 'luck' || k === 'reflect' || k === 'barrier') { this.put(p, k, n, t || 9); this.emit('status', { k }); }
      }
    }

    /* ---- your turn ---- */
    play(ids) {
      if (this.over) return null;
      const pv = this.preview(ids); if (!pv) return null;
      const tiles = ids.map(i => this.tiles[i]), word = pv.word, e = this.tgt;
      const L = word.length, c = this.calc(word, tiles, e), st = this.p.st, rep = this.used.has(word);
      this.stats.words++; if (L > this.stats.longest.length) this.stats.longest = word;
      this.emit('word', { word, ids: tiles.map(t => t.id), e: e.uid, spell: pv.spell ? pv.spell.w : null, repeat: rep });
      const isTrue = this.clue && this.trueLeft.includes(word);
      delete st.focus;
      const crit = !!st.luck || this.rng() < .06 + this.m.crit + (L >= 7 ? .12 : 0);
      if (st.luck && --st.luck.t <= 0) delete st.luck;
      for (const t of tiles) {
        if (t.sp === 'heal') this.heal((6 + this.level) * (this.seal ? 1.5 : 1)); if (t.sp === 'legend') this.heal((10 + this.level * 1.5) * (this.seal ? 1.5 : 1));
        if (t.sp === 'shield') { this.p.block += Math.round((7 + this.level) * (this.seal ? 1.5 : 1)); this.emit('block', {}); }
      }
      if (this.m.longHeal && L >= 6) this.heal(this.m.longHeal * (1 + .06 * this.level));
      if (e.plates > 0 && L >= 5) { e.plates--; this.emit('crack', { e: e.uid, plates: e.plates }); }
      if (isTrue) {
        this.trueLeft = this.trueLeft.filter(w => w !== word); this.nextClue();
        const seg = Math.round(e.max / 5); this.emit('truth', { word, e: e.uid });
        e.block = 0; e.hp = Math.round(e.max / 5 * this.trueLeft.length) + seg; // exactly one lock, whatever was chipped away before
        this.hurt(e, seg, { word, crit: true, tag: 'true', lock: true });
      } else { if (this.clue) this.clueAge++; this.hurt(e, c.n * (crit ? 1.5 : 1), { word, crit, tag: c.tag }); }
      this.used.add(word); this.last = word;
      if (pv.spell) this.cast(pv.spell, e);
      if (this.win()) return this.flush();
      this.refill(ids, word);
      (this.gifts || []).forEach(k => { const f = W.shuffle(this.tiles.filter(t => !t.sp && !t.off), this.rng)[0]; if (f) f.sp = k; }); this.gifts = null;
      this.emit('refill', {});
      if (this.again) { this.again = false; this.emit('note', { tx: 'Time stops. Go again!' }); this.itemUsed = false; this.emit('turn', {}); } else this.enemyTurn();
      return this.flush();
    }
    win() {
      this.fixAim();
      if (this.over || this.alive().length) return !!this.over;
      this.over = 'win'; this.emit('win', {}); return true;
    }

    /* ---- their turn ---- */
    enemyTurn() {
      for (const e of this.enemies.slice()) {
        if (e.hp <= 0 || this.over) continue;
        if (e.fresh) { e.fresh = false; continue; } // a new phase starts with a breath
        const st = e.st, phase = e.phase;
        if (st.burn) { this.hurt(e, st.burn.n, { dot: 'burn' }); if (st.burn && --st.burn.t <= 0) delete st.burn; }
        if (e.hp > 0 && e.phase === phase && st.poison) { this.hurt(e, st.poison.n, { dot: 'poison' }); if (st.poison && --st.poison.t <= 0) delete st.poison; }
        if (e.hp <= 0 || this.over || (e.id === 'hollow' && e.phase !== phase)) { e.fresh = false; continue; }
        if (e.id === 'oak' && !e.st.burn && e.hp < e.max) { const n = Math.min(e.max - e.hp, this.o.gentle ? 1 : 2); e.hp += n; this.emit('mend', { e: e.uid, n }); }
        const m = e.pat[e.i % e.pat.length]; e.i++;
        if (e.st.freeze) { delete e.st.freeze; e.immune = e.def.boss ? 4 : 2; this.emit('skip', { e: e.uid }); } else { if (e.immune > 0) e.immune--; this.act(e, m); }
        for (const k of ['weaken', 'mark']) if (e.st[k] && --e.st[k].t <= 0) delete e.st[k];
      }
      if (this.win() || this.over) return;
      this.upkeep();
      if (this.over) return;
      this.turn++; this.itemUsed = false; this.fixAim(); this.playable(); this.emit('turn', {});
    }
    act(e, m) {
      const k = m[0];
      if (k !== 'hit' && k !== 'multi' && k !== 'heavy') this.emit('act', { e: e.uid, k, tx: k === 'rest' || k === 'charge' ? m[1] : null });
      switch (k) {
        case 'hit': case 'heavy': this.strike(e, m[1]); break;
        case 'multi': for (let i = 0; i < m[2] && !this.over && e.hp > 0; i++) this.strike(e, m[1]); break;
        case 'guard': e.block = this.guardSize(e, m[1]); this.emit('eblock', { e: e.uid }); break;
        case 'mend': { const n = Math.min(e.max - e.hp, Math.round(e.max * m[1])); e.hp += n; this.emit('mend', { e: e.uid, n }); break; }
        case 'poison': this.put(this.p, 'poison', Math.max(1, Math.round(e.atk * m[1])), m[2]); this.emit('status', { k: 'poison', bad: 1 }); break;
        case 'muffle': this.put(this.p, 'muffle', 0, m[2] + 1); this.emit('status', { k: 'muffle', bad: 1 }); break;
        case 'frost': this.emit('tiles', { ids: this.spoil('frozen', m[1]), k: 'frozen', bad: 1 }); break;
        case 'curse': this.emit('tiles', { ids: this.spoil('cursed', m[1]), k: 'cursed', bad: 1 }); break;
        case 'erase': this.emit('tiles', { ids: this.spoil('off', m[1], m[2] + 1), k: 'off', bad: 1 }); break;
        case 'swap': { const list = W.shuffle(this.tiles.filter(t => !t.off && !t.sp), this.rng).slice(0, m[1]); this.redeal(list); this.playable(); this.emit('tiles', { ids: list.map(t => t.id), k: 'swap', bad: 1 }); break; }
        case 'call': this.call(m[1], m[2]); break;
        case 'edict': this.newEdict(); break;
        case 'seal': this.seal = 4; this.emit('seal', {}); break;
        case 'borrow': {
          const kinds = ['roots', 'plates', 'edict', 'seal']; this.bi = (this.bi === undefined ? 0 : this.bi + 1) % 4; this.borrowed = kinds[this.bi];
          this.edict = null; e.plates = 0;
          if (this.borrowed === 'roots') this.call('rootling', 1); else if (this.borrowed === 'plates') { e.plates = 2; this.emit('crack', { e: e.uid, plates: 2, grow: 1 }); } else if (this.borrowed === 'edict') this.newEdict(); else { this.seal = 3; this.emit('seal', {}); }
        }
      }
    }
    call(id, max) {
      const minions = this.enemies.filter(x => x.def.minion && x.hp > 0).length;
      for (let i = minions; i < max; i++) {
        const f = this.make({ id, hp: this.boss && this.boss.id === 'hollow' ? 3 : this.boss.k, atk: this.boss && this.boss.id === 'hollow' ? 2 : this.boss.k }), dead = this.enemies.findIndex(x => x.def.minion && x.hp <= 0);
        if (dead >= 0) this.enemies[dead] = f; else this.enemies.push(f);
        this.emit('call', { e: f.uid });
      }
    }
    newEdict() {
      const list = W.shuffle(EDICTS.filter(x => x !== this.edict), this.rng), L = this.letters();
      this.edict = list.find(x => W.findCommon(L, 4, 9, null, false, x.test)) || list[0];
      this.playable(); this.emit('edict', { tx: this.edict.tx });
    }
    upkeep() {
      const p = this.p, st = p.st;
      if (st.regen) { this.heal(st.regen.n, true); }
      if (st.poison) { p.hp = Math.max(0, p.hp - st.poison.n); this.emit('ouch', { n: st.poison.n, soaked: 0, dot: 'poison' }); this.checkFall(); if (this.over) return; }
      for (const t of this.tiles) {
        if (t.off && --t.off <= 0) t.off = 0;
        if (t.sp === 'cursed' && --t.n <= 0) {
          t.n = 3; const n = Math.max(2, Math.round(p.max * .08 * (this.o.gentle ? .6 : 1))); p.hp = Math.max(0, p.hp - n); this.emit('ouch', { n, soaked: 0, dot: 'curse', tile: t.id }); this.checkFall(); if (this.over) return;
        }
      }
      for (const k of ['poison', 'muffle', 'barrier', 'regen']) if (st[k] && --st[k].t <= 0) delete st[k];
      if (st.focus && --st.focus.t <= 0) delete st.focus;
      for (const w in this.cd) if (--this.cd[w] <= 0) delete this.cd[w];
      if (this.seal && --this.seal <= 0) { this.seal = 0; this.emit('unseal', {}); }
      p.block = Math.floor(p.block * .75); // guards fade slowly
    }
  }
  LW.Battle = Battle;
})(typeof window === 'undefined' ? globalThis : window);
