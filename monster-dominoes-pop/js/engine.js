/* Monster Dominoes Pop: the rules. No page code in here, so tools/simtest.js can check it.
   A board is an array of 49 numbers: 0 is empty, 1 to 5 is a monster, 6 is a stone egg, 7 is a thick egg. */
(function (root) {
  'use strict';

  /* ---- numbers to tune ---- */
  const SIZE = 7;
  const KINDS = 5, EGG = 6, THICK = 7;
  const MIN_MATCH = 3;
  const COMBO_MULT = 2;         // two groups with one domino: both are worth double
  const CLEAR_BONUS = 500;      // the whole board is empty
  const ATTACK_SECONDS = 180;
  // Chance that both halves are the same monster. Twins are the easy dominoes,
  // so a game starts with plenty and slowly gets fewer.
  // Stone eggs never match. They crack when a group clears right beside them. Without them
  // a sensible player can go on for ever. None before domino EGG_FROM, then slowly more.
  // From THICK_FROM some are thick: the first crack turns them into a plain egg.
  const EGG_POINTS = 20;
  const TUNE = { TWINS_START: 0.30, TWINS_END: 0.04, TWINS_FADE: 120, EGG_FROM: 25, EGG_STEP: 0.008, EGG_MAX: 0.9, THICK_FROM: 70, THICK_STEP: 0.01 };

  const CELLS = SIZE * SIZE;
  const near = [];
  for (let i = 0; i < CELLS; i++) {
    const r = Math.floor(i / SIZE), c = i % SIZE, n = [];
    if (r > 0) n.push(i - SIZE);
    if (c < SIZE - 1) n.push(i + 1);
    if (r < SIZE - 1) n.push(i + SIZE);
    if (c > 0) n.push(i - 1);
    near.push(n);
  }

  /* 3 = 30, 4 = 60, 5 = 100, 6 = 150, 7 = 210, 8 = 280, 9 = 360 and so on: each extra monster adds more than the last */
  const groupPoints = n => n < MIN_MATCH ? 0 : 5 * n * (n - 1);

  /* ---- dealing: the same seed always gives the same dominoes ---- */
  function random(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  class Dealer {
    constructor(seed) { this.rnd = random(seed); this.list = []; }
    piece(i) {
      while (this.list.length <= i) {
        const n = this.list.length, fade = Math.min(1, n / TUNE.TWINS_FADE);
        const twins = TUNE.TWINS_START + (TUNE.TWINS_END - TUNE.TWINS_START) * fade;
        const x = this.rnd(), y = this.rnd(), z = this.rnd(), e = this.rnd(), side = this.rnd(), th = this.rnd();
        const a = 1 + Math.floor(x * KINDS);
        const b = y < twins ? a : 1 + (a - 1 + 1 + Math.floor(z * (KINDS - 1))) % KINDS;
        // the first egg always comes at EGG_FROM, so it can be introduced properly
        const egg = n === TUNE.EGG_FROM || (n > TUNE.EGG_FROM && e < Math.min(TUNE.EGG_MAX, (n - TUNE.EGG_FROM) * TUNE.EGG_STEP));
        const shell = th < (n - TUNE.THICK_FROM) * TUNE.THICK_STEP ? THICK : EGG;
        this.list.push(!egg ? [a, b] : side < .5 ? [shell, b] : [a, shell]);
      }
      return this.list[i];
    }
  }

  /* ---- placing. r, c is always the top-left square the domino covers.
     turn 0: A B across    1: A above B    2: B A across    3: B above A  (each step is a clockwise turn) ---- */
  function squares(r, c, turn) {
    const tall = turn % 2 === 1;
    const r2 = tall ? r + 1 : r, c2 = tall ? c : c + 1;
    if (r < 0 || c < 0 || r2 >= SIZE || c2 >= SIZE) return null;
    const one = r * SIZE + c, two = r2 * SIZE + c2;
    return turn < 2 ? [one, two] : [two, one];      // [where A goes, where B goes]
  }
  function fits(cells, r, c, turn) {
    const s = squares(r, c, turn);
    return !!s && !cells[s[0]] && !cells[s[1]];
  }
  function anyFit(cells) {
    for (let i = 0; i < CELLS; i++) {
      if (cells[i]) continue;
      if (i % SIZE < SIZE - 1 && !cells[i + 1]) return true;
      if (i + SIZE < CELLS && !cells[i + SIZE]) return true;
    }
    return false;
  }
  function group(cells, start) {
    const kind = cells[start], seen = new Set([start]), out = [start];
    for (let q = 0; q < out.length; q++)
      for (const n of near[out[q]]) if (cells[n] === kind && !seen.has(n)) { seen.add(n); out.push(n); }
    return out;
  }

  /* What would happen? Used for the preview AND for the real move, so they can never disagree. */
  function tryMove(cells, piece, r, c, turn) {
    if (!fits(cells, r, c, turn)) return null;
    const at = squares(r, c, turn), after = cells.slice(), groups = [];
    after[at[0]] = piece[0]; after[at[1]] = piece[1];
    const placed = after.slice();
    for (const s of at) {
      if (placed[s] >= EGG || groups.some(g => g.cells.includes(s))) continue;
      const found = group(placed, s);
      if (found.length >= MIN_MATCH) groups.push({ kind: placed[s], cells: found, points: groupPoints(found.length) });
    }
    for (const g of groups) for (const s of g.cells) after[s] = 0;
    const eggs = [], chips = [];           // eggs that broke, thick eggs that got their first crack
    for (const n of new Set(groups.flatMap(g => g.cells.flatMap(s => near[s])))) {
      if (after[n] === EGG) { after[n] = 0; eggs.push(n); }
      else if (after[n] === THICK) { after[n] = EGG; chips.push(n); }
    }
    const mult = groups.length > 1 ? COMBO_MULT : 1;
    const cleared = groups.length > 0 && after.every(v => !v);
    const bonus = cleared ? CLEAR_BONUS : 0;
    const points = groups.reduce((sum, g) => sum + g.points, 0) * mult + eggs.length * EGG_POINTS + bonus;
    return { at, groups, eggs, chips, mult, cleared, bonus, points, after };
  }

  class Game {
    constructor(seed, cells, pieces) {
      this.cells = cells ? cells.slice() : new Array(CELLS).fill(0);
      this.dealer = new Dealer(seed);
      if (pieces) this.dealer.list = pieces.map(p => p.slice());
      this.turnNo = 0; this.score = 0; this.over = false;
      this.stats = { placed: 0, groups: 0, combos: 0, biggest: 0, bestMove: 0, clears: 0, eggs: 0 };
    }
    get piece() { return this.dealer.piece(this.turnNo); }
    next(n) { return this.dealer.piece(this.turnNo + n); }
    look(r, c, turn) { return this.over ? null : tryMove(this.cells, this.piece, r, c, turn); }
    place(r, c, turn) {
      const m = this.look(r, c, turn);
      if (!m) return null;
      this.cells = m.after; this.score += m.points; this.turnNo++;
      const s = this.stats;
      s.placed++; s.groups += m.groups.length; s.bestMove = Math.max(s.bestMove, m.points);
      if (m.groups.length > 1) s.combos++;
      if (m.cleared) s.clears++;
      s.eggs += m.eggs.length;
      for (const g of m.groups) s.biggest = Math.max(s.biggest, g.cells.length);
      if (!anyFit(this.cells)) this.over = true;
      return m;
    }
  }

  const api = { SIZE, KINDS, EGG, THICK, EGG_POINTS, TUNE, CELLS, MIN_MATCH, COMBO_MULT, CLEAR_BONUS, ATTACK_SECONDS, near, groupPoints, hash, random, Dealer, squares, fits, anyFit, group, tryMove, Game };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
