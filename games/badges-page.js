(() => {
  const json = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
  const best = { ...json('lga-best'), ...json('lga-cloud') };
  const stars = id => Math.max(0, Math.min(30, Math.floor(best[id]) || 0));

  function isoWeek(d = new Date()) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    const week = Math.ceil((((t - yearStart) / 86400000) + 1) / 7);
    return t.getUTCFullYear() + '-W' + String(week).padStart(2, '0');
  }
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function weekly(games, spec) {
    const week = isoWeek();
    let h = hash(week);
    const pool = games.slice();
    const picks = [];
    while (picks.length < spec.games && pool.length) {
      h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
      picks.push(pool.splice(h % pool.length, 1)[0]);
    }
    return picks.map((g, i) => ({ game: g, goal: spec.goals[i] || 5, have: stars(g.id) }));
  }
  function earned(badge, games) {
    if (badge.kind === 'stars-total') return games.reduce((n, g) => n + stars(g.id), 0) >= badge.stars;
    if (badge.kind === 'games-played') return games.filter(g => stars(g.id) > 0).length >= badge.games;
    if (badge.kind === 'categories-played') return new Set(games.filter(g => stars(g.id) > 0).map(g => g.cat)).size >= badge.categories;
    if (badge.kind === 'perfect-game') return games.some(g => stars(g.id) >= badge.stars);
    if (badge.kind === 'category-stars') {
      const hit = games.filter(g => g.cat === badge.category && stars(g.id) > 0);
      const total = hit.reduce((n, g) => n + stars(g.id), 0);
      return hit.length >= badge.games && total >= badge.stars;
    }
    return false;
  }

  Promise.all([
    fetch('badges.json').then(r => r.json()),
    Promise.resolve(window.GAMES || []),
  ]).then(([data, games]) => {
    const week = weekly(games, data.weekly);
    document.getElementById('week-copy').textContent = 'Week ' + isoWeek() + '. Stars count from this browser.';
    document.getElementById('week-list').replaceChildren(...week.map(row => {
      const li = document.createElement('li');
      li.textContent = `${row.game.name}: ${Math.min(row.have, row.goal)} / ${row.goal} stars`;
      if (row.have >= row.goal) li.className = 'got-badge';
      return li;
    }));
    document.getElementById('badge-list').replaceChildren(...data.badges.map(b => {
      const li = document.createElement('li');
      const on = earned(b, games);
      li.className = on ? 'got-badge' : '';
      li.innerHTML = `<strong>${b.title}</strong> — ${b.detail} <span>${on ? 'Earned' : 'Not yet'}</span>`;
      return li;
    }));
  });
})();
