/* Saves, arcade stars, dungeon maps and rewards. No page code, so the simulator can use it.
   Game save:    localStorage "the-last-wordsmith-save"
   Arcade stars: localStorage "lga-the-last-wordsmith" = { g: { goal: 1 } }. Each goal is written once and never removed. */
(function (root) {
  const LW = root.LW = root.LW || {};
  const KEY = 'the-last-wordsmith-save', STARS = 'lga-the-last-wordsmith';
  const mem = {};
  const store = {
    get(k) { try { return JSON.parse(root.localStorage.getItem(k)) || null; } catch (e) { return mem[k] || null; } },
    set(k, v) { mem[k] = v; try { root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private window: keep playing without saving */ } },
  };
  const R = Math.random, pick = a => a[Math.floor(R() * a.length)], clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  /* Nine goals, 30 stars. Do not rename the ids: players would lose stars. */
  LW.GOALS = [
    { id: 'boss1', stars: 3, name: 'Alphabet', tx: 'Beat the Silent Oak' }, { id: 'boss2', stars: 3, name: 'Echo', tx: 'Beat the Crystal Serpent' },
    { id: 'boss3', stars: 3, name: 'Ink', tx: 'Beat the Ink Guardian' }, { id: 'boss4', stars: 3, name: 'Order', tx: 'Beat the Nameless King' },
    { id: 'boss5', stars: 3, name: 'Utter', tx: 'Beat the Voidkeeper' }, { id: 'hollow', stars: 5, name: 'The Last Word', tx: 'Beat the Scrambler and finish the story' },
    { id: 'words20', stars: 4, name: 'Well Read', tx: 'Discover 20 magical words' }, { id: 'archive10', stars: 5, name: 'Archivist', tx: 'Clear floor 10 of the Endless Archive' },
    { id: 'obscure5', stars: 1, name: 'Lexicographer', tx: 'Spell 5 truly obscure words' },
  ];
  const got = (store.get(STARS) || {}).g || {};
  function award(id) { if (got[id] || !LW.GOALS.some(g => g.id === id)) return false; got[id] = 1; store.set(STARS, { g: got }); return true; }
  const stars = () => LW.GOALS.reduce((n, g) => n + (got[g.id] ? g.stars : 0), 0);

  const settings0 = { sfx: .7, music: .4, mute: false, shake: true, calm: false, fast: false };
  const fresh = gentle => ({
    v: 1, started: false, gentle: !!gentle, level: 1, xp: 0, points: 0, coins: 20, up: {}, gear: { ...LW.STARTER_GEAR }, owned: Object.values(LW.STARTER_GEAR),
    items: { potion: 1 }, known: [], stage: 0, trues: 0, done: {}, won: false, run: null, tips: {}, longest: '', notes: [], obscure: [], chats: {},
    archive: { floor: 0, score: 0, scores: [] },
  });
  const file = store.get(KEY) || {};
  let save = file.game ? Object.assign(fresh(), file.game) : null;
  if (save) { save.gear = Object.assign({ ...LW.STARTER_GEAR }, save.gear); save.archive = Object.assign(fresh().archive, save.archive); // the five words of the older story became these
    const now = { voice: 'alphabet', song: 'echo', story: 'ink', home: 'order', hope: 'utter' }; save.known = [...new Set(save.known.map(w => now[w] || w))]; }
  const settings = Object.assign({ ...settings0 }, file.settings);
  const write = () => store.set(KEY, { game: save, settings });

  const hero = () => ({ level: save.level, up: save.up, gear: save.gear });
  const maxHp = () => LW.maxHp(hero());

  /* stage: 0-19 = four per realm (three levels and a boss), 20 = the Scrambler ('hollow' in saves), 21 = finished */
  const stageOf = (realm, lvl) => realm * 4 + lvl;
  const adventures = () => Math.floor(save.stage / 4) * 3 + Math.min(save.stage % 4, 3); // adventure levels finished: decides which tiles exist

  /* ---- maps ---- */
  function foesFor(realm, lvl, col, last, elite) {
    const L = LW.REALMS[realm].levels[lvl], pow = (1 + .07 * lvl + .02 * col) * (realm === 0 && lvl === 0 ? .8 : 1);
    if (elite) return [{ id: pick(L.foes), hp: pow, atk: 1 + .04 * lvl, elite: true }];
    const n = col === 0 ? 1 : last ? 2 : realm === 0 && lvl === 0 ? 1 : R() < .5 ? 1 : R() < .75 ? 2 : 3, hpk = [1, .66, .48][n - 1], atk = [1, .66, .5][n - 1];
    const out = [];
    for (let i = 0; i < n; i++) out.push({ id: i === 0 && (last || col === 0) ? L.fresh : pick(L.foes), hp: +(pow * hpk).toFixed(3), atk: +(atk * (1 + .04 * lvl)).toFixed(3) });
    if (last && lvl > 0) { out[0].elite = true; }
    return out;
  }
  function weighted(list) { let r = R() * list.reduce((n, x) => n + x[1], 0); for (const x of list) if ((r -= x[1]) <= 0) return x[0]; return list[0][0]; }
  function makeMap(realm, lvl) {
    const steps = LW.REALMS[realm].levels[lvl].steps, cols = [];
    for (let c = 0; c < steps; c++) {
      const last = c === steps - 1;
      if (c === 0 || last) { cols.push([{ k: last ? 'guard' : 'battle', foes: foesFor(realm, lvl, c, last) }]); continue; }
      const fight = c % 2 === 0, n = R() < .55 ? 2 : 3, kinds = [];
      if (fight) { kinds.push('battle', realm + lvl > 0 ? 'elite' : 'battle'); if (n === 3) kinds.push(R() < .5 ? 'puzzle' : 'battle'); } else {
        const bag = [['treasure', 1.3], ['merchant', realm + lvl > 0 ? 1.6 : 0], ['shrine', c > 1 ? 1.8 : 1], ['puzzle', 1.4], ['word', 1.6]];
        while (kinds.length < n) { const k = weighted(bag); if (!kinds.includes(k)) kinds.push(k); }
      }
      kinds.sort(() => R() - .5);
      cols.push(kinds.map(k => ({ k, foes: k === 'battle' || k === 'elite' ? foesFor(realm, lvl, c, false, k === 'elite') : undefined })));
    }
    // A merchant and a shrine should turn up somewhere in every level after the first.
    if (realm + lvl > 0) for (const k of ['shrine', 'merchant']) if (!cols.some(c => c.some(n => n.k === k))) { const c = cols[steps > 4 ? 3 : 1], i = c.findIndex(n => n.k !== 'shrine' && n.k !== 'merchant'); if (i >= 0) c[i] = { k }; }
    link(cols); return cols;
  }
  function link(cols) {
    for (let c = 0; c < cols.length - 1; c++) {
      const A = cols[c], B = cols[c + 1], a = A.length, b = B.length;
      A.forEach((n, i) => {
        n.to = [];
        if (a === 1 || b === 1) { n.to = B.map((x, j) => j); return; }
        const j = Math.round(i * (b - 1) / (a - 1)); n.to.push(j);
        const j2 = clamp(j + (R() < .5 ? -1 : 1), 0, b - 1); if (j2 !== j && R() < .7) n.to.push(j2);
      });
      B.forEach((x, j) => { if (!A.some(n => n.to.includes(j))) { const i = a === 1 ? 0 : Math.round(j * (a - 1) / Math.max(1, b - 1)); A[i].to.push(j); } });
    }
    cols[cols.length - 1].forEach(n => { n.to = []; });
  }
  function begin(realm, lvl) { // lvl 3 = the boss; realm 5 = the Scrambler, saved as 'hollow'
    const boss = realm === 5 ? 'hollow' : lvl === 3 ? LW.REALMS[realm].boss : null;
    let map;
    if (boss) { map = [[{ k: 'shrine' }, { k: 'merchant' }], [{ k: 'boss', foes: [{ id: boss }] }]]; if (realm < 5) map[0].push({ k: 'word' }); link(map); } else map = makeMap(realm, lvl);
    save.run = { realm, lvl, boss: boss || undefined, map, col: -1, row: 0, hp: maxHp(), bonus: {}, longest: '', trail: [], replay: save.stage > stageOf(realm, lvl) };
    write(); return save.run;
  }
  function choices() {
    const r = save.run; if (!r) return [];
    if (r.col < 0) return r.map[0].map((n, i) => i);
    return r.map[r.col][r.row].to;
  }
  function step(row) { const r = save.run; r.col++; r.row = row; r.trail.push(row); r.clear = false; write(); return r.map[r.col][row]; }
  /* Leaving a battle: stand where you were before it, with everything still ahead of you. */
  function stepBack() { const r = save.run; if (!r) return; r.bonus = r.bonusWas || r.bonus; if (!r.archive && r.col >= 0) { r.trail.pop(); r.col--; r.row = r.trail.length ? r.trail[r.trail.length - 1] : 0; r.clear = true; } write(); }
  const node = () => { const r = save.run; return r && r.col >= 0 ? r.map[r.col][r.row] : null; };
  const atEnd = () => save.run.col === save.run.map.length - 1;

  /* LIGHT found something: add a secret room to the next stop on the map. */
  function revealSecret() {
    const r = save.run; if (!r || r.archive || r.col < 0 || r.col + 1 >= r.map.length - 1) return false;
    const next = r.map[r.col + 1]; if (next.some(n => n.k === 'secret') || next.length > 3) return false;
    next.push({ k: 'secret', to: r.map[r.col + 2].map((n, i) => i) }); r.map[r.col][r.row].to = r.map[r.col][r.row].to.concat(next.length - 1);
    return true;
  }

  /* ---- battles ---- */
  function battleFor(foes, extra) {
    const r = save.run, bonus = r ? r.bonus : {}; extra = extra || {};
    // The first meeting with each weakness comes with a word that uses it. It counts as taught once the battle is won.
    const el = f => LW.CREATURE(f.id).weakEl, at = foes.findIndex(f => el(f) && !save.tips['el_' + el(f)]), lesson = at < 0 ? null : { el: el(foes[at]), w: LW.LESSON[el(foes[at])] };
    if (lesson && !extra.letters) { const L = lesson.w.split(''); extra = Object.assign({}, extra, { letters: LW.words.shuffle(L.concat(LW.words.deal(Math.random, L, 9 - L.length, { min: 5 })), Math.random).join('') }); }
    const b = new LW.Battle(Object.assign({
      foes, player: Object.assign({ hp: r ? r.hp : maxHp() }, hero()), known: new Set(save.known), trues: save.trues, opened: adventures(), gentle: save.gentle, realm: r ? Math.min(4, r.realm) : 0, bonus,
    }, extra));
    if (lesson) { b.lesson = lesson; b.aim(at); }
    if (r) { r.bonusWas = bonus; r.bonus = {}; }
    return b;
  }
  function gainXp(n) {
    save.xp += n; let ups = 0;
    while (save.xp >= LW.xpFor(save.level)) { save.xp -= LW.xpFor(save.level); save.level++; save.points++; ups++; }
    return ups;
  }
  function learn(words) {
    const news = words.filter(w => !save.known.includes(w)); save.known.push(...news);
    if (save.known.length >= 20) return award('words20') ? ['words20'] : [];
    return [];
  }
  /* A word from the hidden list. Each counts once, and is kept even if the battle is lost. Returns null, or the goals it finished. */
  function obscure(w) {
    if (!Object.prototype.hasOwnProperty.call(LW.OBSCURE, w) || save.obscure.includes(w)) return null;
    save.obscure.push(w); write(); return save.obscure.length >= 5 && award('obscure5') ? ['obscure5'] : [];
  }
  /* Take the winnings from a finished battle. */
  function collect(b) {
    const r = save.run, cut = r && r.replay && !r.archive ? .6 : 1; let xp = 0, coins = b.stats.coins;
    for (const f of b.enemies) {
      const d = f.def; if (d.minion) continue;
      if (d.boss) { xp += d.xp * (r && r.archive ? .5 : 1); coins += d.coins * (r && r.archive ? .5 : 1); } else { const k = f.k * d.hp * (f.elite ? 1.8 : 1), re = r && r.archive ? 3 : d.realm; xp += (8 + 4.4 * re) * Math.min(2, k); coins += (5 + 2 * re) * Math.min(2, k); }
    }
    xp = Math.round(xp * cut); coins = Math.round(coins * cut);
    const out = { xp, coins, treasure: 0, secret: false, ups: 0, words: b.found.slice(), longest: b.stats.longest, best: b.stats.best };
    if (b.treasure) { out.treasure = Math.round(10 + 7 * (r ? Math.min(4, r.realm) : 0)); out.secret = revealSecret(); }
    if (b.lesson) save.tips['el_' + b.lesson.el] = 1;
    save.coins += coins + out.treasure; out.ups = gainXp(xp); out.goals = learn(b.found);
    if (r) { r.hp = Math.min(maxHp(), b.p.hp + 3 * out.ups); r.clear = true; if (b.stats.longest.length > r.longest.length) r.longest = b.stats.longest; }
    if (b.stats.longest.length > save.longest.length) save.longest = b.stats.longest;
    write(); return out;
  }
  /* Losing keeps everything already earned, even words found in the lost battle. */
  function lose(b) { const goals = learn(b.found); if (save.run && !save.run.archive && !save.run.boss) save.run = null; else if (save.run && save.run.boss) { save.run.hp = maxHp(); save.run.col = save.run.map.length - 2; save.run.row = Math.min(save.run.row, save.run.map[save.run.col].length - 1); save.run.retry = true; save.run.clear = true; } write(); return goals; }

  /* The level is done. Ribbons: finished, healthy (half your health left), wordy (a word of 7+ letters). */
  function finish() {
    const r = save.run, st = stageOf(r.realm, r.lvl), id = r.realm === 5 ? 'hollow' : (r.realm + 1) + '-' + (r.lvl + 1), was = save.done[id] || {}, goals = [];
    const rib = { done: 1, hale: r.hp >= maxHp() / 2 ? 1 : was.hale || 0, wordy: r.longest.length >= 7 ? 1 : was.wordy || 0, longest: r.longest.length > (was.longest || '').length ? r.longest : was.longest || '' };
    const out = { id, first: !was.done, ribbons: { done: 1, hale: r.hp >= maxHp() / 2, wordy: r.longest.length >= 7 }, longest: r.longest, coins: 0, ups: 0, xp: 0, boss: r.boss, realm: r.realm, lvl: r.lvl };
    const newRib = (rib.hale && !was.hale ? 1 : 0) + (rib.wordy && !was.wordy ? 1 : 0);
    out.coins = (out.first ? 15 + 10 * Math.min(4, r.realm) : 0) + newRib * (8 + 4 * Math.min(4, r.realm)); out.xp = out.first ? 12 + 8 * Math.min(4, r.realm) : 0;
    save.coins += out.coins; out.ups = gainXp(out.xp); save.done[id] = rib;
    if (r.realm === 5) { save.stage = 21; save.won = true; if (award('hollow')) goals.push('hollow'); } else {
      if (st === save.stage) save.stage++;
      if (r.lvl === 3) { save.trues = Math.max(save.trues, r.realm + 1); goals.push(...learn([LW.REALMS[r.realm].word])); if (award('boss' + (r.realm + 1))) goals.push('boss' + (r.realm + 1)); }
    }
    save.run = null; write(); out.goals = goals; return out;
  }

  /* ---- shops, chests and puzzles ---- */
  const price = k => Math.round(LW.ITEMS[k].cost * (1 + .22 * (save.run ? Math.min(4, save.run.realm) : 2)));
  const newGear = realm => Object.keys(LW.GEAR).filter(k => LW.GEAR[k].cost && !save.owned.includes(k) && LW.GEAR[k].cost <= 110 + realm * 50);
  function stock() {
    const n = node() || {}; if (n.stock) return n.stock;
    const gear = newGear(save.run ? Math.min(4, save.run.realm) : 4).sort(() => R() - .5).slice(0, 2);
    const s = ['potion'].concat(['charm', 'blank', 'scroll'].sort(() => R() - .5).slice(0, 2)).map(k => ({ item: k, cost: price(k), left: 2 })).concat(gear.map(k => ({ gear: k, cost: LW.GEAR[k].cost, left: 1 })));
    s.push({ quill: 1, cost: 60 + 35 * (save.quills || 0), left: 1 });
    n.stock = s; write(); return s;
  }
  function buy(s) {
    if (s.left < 1 || save.coins < s.cost) return false;
    save.coins -= s.cost; s.left--;
    if (s.quill) { save.points++; save.quills = (save.quills || 0) + 1; } else if (s.item) save.items[s.item] = (save.items[s.item] || 0) + 1; else own(s.gear);
    write(); return true;
  }
  function own(g) { if (!save.owned.includes(g)) save.owned.push(g); const s = LW.GEAR[g].slot; if (!LW.GEAR[save.gear[s]].cost) equip(g); }
  function equip(g) { const was = maxHp(); save.gear[LW.GEAR[g].slot] = g; if (save.run) save.run.hp = clamp(save.run.hp + Math.max(0, maxHp() - was), 1, maxHp()); write(); }
  function chest(secret) {
    const realm = Math.min(4, save.run.realm), out = { coins: Math.round((14 + 9 * realm) * (secret ? 1.6 : 1) * (.85 + R() * .3)) };
    const g = newGear(realm);
    if (g.length && R() < (secret ? .75 : .3)) { out.gear = pick(g); own(out.gear); } else { out.item = pick(['potion', 'charm', 'blank', 'scroll']); save.items[out.item] = (save.items[out.item] || 0) + 1; }
    save.coins += out.coins; write(); return out;
  }
  function note() { const left = LW.NOTES.map((n, i) => i).filter(i => !save.notes.includes(i)); const i = left.length ? pick(left) : Math.floor(R() * LW.NOTES.length); if (left.length) save.notes.push(i); write(); return LW.NOTES[i]; }
  function unknownWord(maxLen) {
    const list = LW.SPELLS.filter(s => s.true === undefined && !save.known.includes(s.w) && s.w.length <= maxLen);
    const taught = list.filter(s => !s.secret && s.w.length <= 6); return list.length ? pick(taught.length && R() < .6 ? taught : list) : null;
  }
  function upgrade(k) { const u = LW.UPGRADES[k], n = save.up[k] || 0; if (save.points < 1 || n >= u.max) return false; save.points--; const was = maxHp(); save.up[k] = n + 1; if (save.run) save.run.hp += Math.max(0, maxHp() - was); write(); return true; }

  /* ---- The Endless Archive ---- */
  function beginArchive() { save.run = { archive: true, realm: 2, floor: 1, hp: maxHp(), bonus: {}, longest: '', score: 0, boons: {}, map: [], col: 0, row: 0 }; write(); return save.run; }
  function archiveFoes(floor) {
    if (floor % 5 === 0) { const id = LW.REALMS[(floor / 5 - 1) % 5].boss, d = LW.BOSSES[id], k = (130 * Math.pow(1.08, floor)) / d.hp, a = (16 * Math.pow(1.065, floor)) / d.atk; return [{ id, hp: +k.toFixed(3), atk: +a.toFixed(3) }]; }
    const n = floor < 3 ? 1 : R() < .4 ? 1 : R() < .7 ? 2 : 3, hp = 56 * Math.pow(1.085, floor), atk = 15 * Math.pow(1.07, floor), ids = Object.keys(LW.FOES).filter(k => !LW.FOES[k].minion), out = [];
    for (let i = 0; i < n; i++) { const id = pick(ids), re = LW.FOES[id].realm; out.push({ id, hp: +(hp / LW.BASE.hp[re] * [1, .66, .48][n - 1]).toFixed(3), atk: +(atk / LW.BASE.atk[re] * [1, .66, .5][n - 1]).toFixed(3), elite: n === 1 && floor > 3 && R() < .3 }); }
    return out;
  }
  function archiveWin(b) {
    const r = save.run, floor = r.floor, out = collect(b);
    out.points = 100 + floor * 10 + b.stats.longest.length * 10 + (floor % 5 === 0 ? 250 : 0); r.score += out.points; out.floor = floor;
    if (floor > save.archive.floor) save.archive.floor = floor; if (r.score > save.archive.score) save.archive.score = r.score;
    if (floor >= 10 && award('archive10')) out.goals.push('archive10');
    r.floor++; r.realm = Math.floor(R() * 5); write(); return out;
  }
  function archiveEnd() { const r = save.run, e = { floor: r.floor - 1, score: r.score, longest: r.longest }; save.archive.scores.push(e); save.archive.scores.sort((a, b) => b.score - a.score); save.archive.scores = save.archive.scores.slice(0, 5); save.run = null; write(); return e; }
  LW.BOONS = {
    rest: { name: 'Comma', tx: 'Heal 40% of your health.', go: r => { r.hp = Math.min(maxHp(), r.hp + Math.round(maxHp() * .4)); } },
    shuffle: { name: 'Page Turner', tx: 'New letters 3 more times next battle.', go: r => { r.bonus.shuffles = (r.bonus.shuffles || 0) + 3; } },
    block: { name: 'Thick Cover', tx: 'Start the next battle with 40 block.', go: r => { r.bonus.block = (r.bonus.block || 0) + 40; } },
    potion: { name: 'Two Potions', tx: 'Two health potions.', go: () => { save.items.potion = (save.items.potion || 0) + 2; } },
    blank: { name: 'Two Blanks', tx: 'Two blank tiles.', go: () => { save.items.blank = (save.items.blank || 0) + 2; } },
    coins: { name: 'Royalties', tx: '60 coins for your trouble.', go: () => { save.coins += 60; } },
  };
  function boon(k) { LW.BOONS[k].go(save.run); write(); }

  LW.game = {
    get save() { return save; }, settings, write, stars, got, award, store, hero, maxHp, stageOf, adventures,
    newGame(gentle) { save = fresh(gentle); save.started = true; write(); return save; }, has: () => !!(save && save.started),
    begin, choices, step, stepBack, node, atEnd, battleFor, collect, lose, finish, learn, obscure, stock, buy, own, equip, chest, note, unknownWord, upgrade, gainXp,
    beginArchive, archiveFoes, archiveWin, archiveEnd, boon, quit() { save.run = null; write(); },
    nextXp: () => LW.xpFor(save.level),
  };
})(typeof window === 'undefined' ? globalThis : window);
