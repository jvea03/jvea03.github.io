/* Saved progress: scrap, owned parts, loadouts, settings and achievements.
   Game save: localStorage "scrapyard-showdown-save".
   Arcade stars: "lga-scrapyard-showdown" = { g: { goalId: 1 } }, 3 stars each, 30 in all. */
(function (root) {
  const SS = root.SS;
  const KEY = 'scrapyard-showdown-save', STARS = 'lga-scrapyard-showdown';

  const fresh = () => ({
    v: 1, scrap: 100,
    owned: {},
    slot: 0,
    loadouts: [
      { ...SS.STARTER },
      { ...SS.STARTER, paint: 'blue' },
      { ...SS.STARTER, paint: 'yellow' },
    ],
    settings: { master: 0.8, sfx: 0.9, music: 0.5, quality: 'auto', shake: true, difficulty: 'rookie' },
    totals: { matches: 0, wins: 0, kos: 0, damage: 0, props: 0, earned: 0, chassisWins: {} },
    bosses: {},
  });

  const ownedCount = s => Object.values(s.owned).length;

  /* The ten arcade achievements. test(save, match) where match may be null (garage). */
  const GOALS = [
    { id: 'firstko', name: 'Scrap Happens', text: 'Wreck a rival in a derby', reward: 40, test: (s, m) => m && m.kos >= 1 },
    { id: 'shopper', name: 'Window Shopper No More', text: 'Buy your first part', reward: 30, test: s => ownedCount(s) >= 1 },
    { id: 'bonk', name: 'BONK!', text: 'Deal 40 damage with one ram', reward: 50, test: (s, m) => m && m.bigHit >= 40 },
    { id: 'air', name: 'Frequent Flyer', text: 'Stay airborne for 1 second in a derby', reward: 40, test: (s, m) => m && m.airMax >= 1 },
    { id: 'win', name: 'Last Heap Rolling', text: 'Win a Demolition Derby', reward: 100, test: (s, m) => m && m.won },
    { id: 'triple', name: 'Triple Stack', text: 'Wreck 3 rivals in one derby', reward: 100, test: (s, m) => m && m.kos >= 3 },
    { id: 'tidy', name: 'Demolition Contractor', text: 'Smash 75 pieces of junk in derbies', reward: 80, test: s => s.totals.props >= 75 },
    { id: 'collector', name: 'Pack Rat', text: 'Own 8 bought parts', reward: 120, test: s => ownedCount(s) >= 8 },
    { id: 'allthree', name: 'Jack of All Junk', text: 'Win with all three chassis', reward: 200, test: s => Object.keys(s.totals.chassisWins).length >= 3 },
    { id: 'mayhem', name: 'Mayhem Master', text: 'Win a derby on Mayhem', reward: 250, test: (s, m) => m && m.won && m.difficulty === 'mayhem' },
  ];

  const save = Object.assign(fresh(), SS.store.get(KEY, {}));
  save.settings = Object.assign(fresh().settings, save.settings);
  save.totals = Object.assign(fresh().totals, save.totals);
  save.loadouts = fresh().loadouts.map((d, i) => SS.cleanLoadout(save.loadouts[i] || d));
  save.slot = SS.clamp(save.slot | 0, 0, 2);
  const got = SS.store.get(STARS, {}).g || {};

  const write = () => SS.store.set(KEY, save);
  const price = (slot, id) => SS.PARTS[slot][id].cost;
  const owns = (slot, id) => SS.PARTS[slot][id].prize ? !!save.bosses[SS.PARTS[slot][id].prize] : price(slot, id) === 0 || !!save.owned[slot + ':' + id];

  /* Boss fights pay for damage done, so losing still earns something. The ten arcade goals are
     about derbies, so bosses give scrap and a prize part instead of stars. */
  function finishBoss(r, diff) {
    const first = r.won && !save.bosses[r.boss];
    const lines = [['Showing up', 20], ['Damage dealt', Math.round(r.damage / 12)], ['Scrap picked up', r.scrap]];
    if (r.won) lines.push(['Boss beaten', 200]);
    const base = lines.reduce((n, l) => n + l[1], 0);
    let total = Math.round(base * diff.scrap);
    if (diff.scrap !== 1) lines.push([diff.name + ' x' + diff.scrap, total - base]);
    if (first) { lines.push(['First win bonus', 300]); total += 300; }
    let record = false;
    if (r.won) {
      const b = save.bosses[r.boss] || (save.bosses[r.boss] = { wins: 0, best: 0 });
      b.wins++;
      record = !b.best || r.time < b.best;
      if (record) b.best = r.time;
    }
    save.scrap += total; save.totals.earned += total;
    write();
    return { lines, total, goals: [], prize: first ? SS.PARTS.ability[SS.BOSSES[r.boss].part].name : null, record: record && !first };
  }

  SS.progress = {
    KEY, STARS, save, got, GOALS, write, owns,
    loadout: () => save.loadouts[save.slot],
    stars: () => GOALS.filter(g => got[g.id]).length * 3,

    buy(slot, id) {
      const cost = price(slot, id);
      if (owns(slot, id) || SS.PARTS[slot][id].prize || save.scrap < cost) return false;
      save.scrap -= cost;
      save.owned[slot + ':' + id] = 1;
      write();
      return true;
    },

    equip(slot, id) {
      if (!owns(slot, id)) return false;
      save.loadouts[save.slot][slot] = id;
      write();
      return true;
    },

    /* Award any newly reached achievements. Returns them. */
    check(match) {
      const won = [];
      for (const g of GOALS) {
        if (!got[g.id] && g.test(save, match)) { got[g.id] = 1; save.scrap += g.reward; won.push(g); }
      }
      if (won.length) { SS.store.set(STARS, { g: got }); write(); }
      return won;
    },

    /* Turn a finished derby into scrap. Returns the breakdown and new achievements. */
    finish(r) {
      const diff = SS.DIFFICULTY[r.difficulty];
      if (r.mode === 'boss') return finishBoss(r, diff);
      const placeBonus = [0, 160, 100, 70, 45, 30, 20, 10, 0][r.place] || 0;
      const lines = [
        ['Showing up', 20],
        ['Finished #' + r.place, placeBonus],
        ['Wrecks x' + r.kos, r.kos * 30],
        ['Damage dealt', Math.round(r.damage / 8)],
        ['Scrap picked up', r.scrap],
      ];
      const base = lines.reduce((n, l) => n + l[1], 0);
      const total = Math.round(base * diff.scrap);
      if (diff.scrap !== 1) lines.push([diff.name + ' x' + diff.scrap, total - base]);
      const t = save.totals;
      t.matches++; t.kos += r.kos; t.damage += Math.round(r.damage); t.props += r.props; t.earned += total;
      if (r.won) { t.wins++; t.chassisWins[r.chassis] = 1; }
      save.scrap += total;
      write();
      return { lines, total, goals: SS.progress.check(r) };
    },

    reset() {
      SS.store.remove(KEY); SS.store.remove(STARS);
      Object.assign(save, fresh());
      for (const k in got) delete got[k];
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
