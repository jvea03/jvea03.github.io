/* Saves: unlocks, settings and records in "little-legends-save"; arcade stars in "lga-little-legends". */
(function () {
  const KEY = 'little-legends-save', STARS = 'lga-little-legends';
  const fresh = () => ({ unlocked: [], settings: { sfx: true, music: true, shake: true, numbers: true }, scores: [], wins: [], best: { time: 0, kills: 0, level: 0 }, runs: 0, last: 'bonk', world: 'meadows', cleared: [] });
  const save = Object.assign(fresh(), LL.store.get(KEY, {}));
  save.settings = Object.assign(fresh().settings, save.settings);
  save.best = Object.assign(fresh().best, save.best);
  const got = LL.store.get(STARS, {}).g || {};

  // Ten goals worth 3 arcade stars each: 30 in all, each awarded once.
  const GOALS = [
    ['survive3', 'Survive for 3 minutes', r => r.time >= 180],
    ['fuse', 'Rescue a legend and fuse', r => r.fused],
    ['level15', 'Reach level 15', r => r.level >= 15],
    ['evolve', 'Forge a legendary weapon', r => r.evolved],
    ['survive7', 'Survive for 5 minutes', r => r.time >= 300],
    ['kills750', 'Defeat 750 enemies in one run', r => r.kills >= 750],
    ['level25', 'Reach level 18', r => r.level >= 18],
    ['friends', 'Unlock six legends', () => Object.keys(LL.HEROES).filter(isOpen).length >= 6],
    ['baron', 'Defeat Baron Von Toadstool', r => r.won && r.world === 'meadows'],
    ['champions', 'Beat a final boss with 3 different legends', () => save.wins.length >= 3],
  ];
  function isOpen(id) { return LL.STARTERS.includes(id) || save.unlocked.includes(id); }
  function write() { LL.store.set(KEY, save); }

  LL.progress = {
    save, write, GOALS, got, isOpen,
    stars: () => GOALS.filter(g => got[g[0]]).length * 3,
    unlock(id) { if (isOpen(id)) return false; save.unlocked.push(id); write(); return true; },
    /* Pass the run's numbers at any time; returns the goals newly reached. */
    check(run) {
      const won = [];
      for (const [id, text, test] of GOALS) if (!got[id] && test(run)) { got[id] = 1; won.push(text); }
      if (won.length) LL.store.set(STARS, { g: got });
      return won;
    },
    record(run) {
      save.runs++;
      const best = save.best, news = [];
      if (run.time > best.time) { best.time = run.time; news.push('Longest survival'); }
      if (run.kills > best.kills) { best.kills = run.kills; news.push('Most enemies defeated'); }
      if (run.level > best.level) { best.level = run.level; news.push('Highest level'); }
      if (run.won && !save.wins.includes(run.hero)) save.wins.push(run.hero);
      if (run.won && !save.cleared.includes(run.world)) save.cleared.push(run.world);
      const entry = { score: run.score, world: run.world, hero: run.hero, time: Math.floor(run.time), kills: run.kills, level: run.level, won: run.won };
      save.scores.push(entry);
      save.scores.sort((a, b) => b.score - a.score);
      if (save.scores[0] === entry && save.runs > 1) news.unshift('New high score');
      save.scores = save.scores.slice(0, 5);
      write();
      return news;
    },
  };
})();
