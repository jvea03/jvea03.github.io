/* Badge art, earned checks, and the five-badge showcase.
   Pages load badges.json, then call LGABadges.ready(). */
(() => {
  const IDS = ['first-star', 'puzzle-trio', 'five-lands', 'arcade-regular', 'star-collector', 'full-marks', 'word-wizard', 'classroom-hero', 'week-goal', 'week-sweep'];
  const RARE = { 'full-marks': 0, 'week-sweep': 1, 'star-collector': 2, 'arcade-regular': 3, 'puzzle-trio': 4, 'classroom-hero': 5, 'word-wizard': 6, 'five-lands': 7, 'week-goal': 8, 'first-star': 9 };
  const json = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  let catalog = [];
  let spriteReady = null;

  function sprite() {
    if (spriteReady) return spriteReady;
    spriteReady = fetch('badges.svg').then(r => r.text()).then(text => {
      if (document.getElementById('lga-badge-sprite')) return;
      const hold = document.createElement('div');
      hold.id = 'lga-badge-sprite';
      hold.hidden = true;
      hold.innerHTML = text;
      document.body.prepend(hold);
    }).catch(() => {});
    return spriteReady;
  }

  function art(id, size, locked) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 96 96');
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('badge-art');
    if (locked) svg.classList.add('locked');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#badge-' + id);
    svg.append(use);
    return svg;
  }

  function earnedOne(badge, stars, games) {
    if (badge.kind === 'stars-total') return games.reduce((n, g) => n + stars(g.id), 0) >= badge.stars;
    if (badge.kind === 'games-played') return games.filter(g => stars(g.id) > 0).length >= badge.games;
    if (badge.kind === 'categories-played') return new Set(games.filter(g => stars(g.id) > 0).map(g => g.cat)).size >= badge.categories;
    if (badge.kind === 'perfect-game') return games.some(g => stars(g.id) >= badge.stars);
    if (badge.kind === 'category-stars') {
      const hit = games.filter(g => g.cat === badge.category && stars(g.id) > 0);
      return hit.length >= badge.games && hit.reduce((n, g) => n + stars(g.id), 0) >= badge.stars;
    }
    if (badge.kind === 'weekly' || badge.kind === 'weekly-all') return !!json('lga-badge-won')[badge.id];
    return false;
  }

  function noteWeekly(rows) {
    const won = json('lga-badge-won');
    const done = (rows || []).filter(r => r.have >= r.goal).length;
    let changed = false;
    if (done >= 1 && !won['week-goal']) { won['week-goal'] = 1; changed = true; }
    if (rows && rows.length && done >= rows.length && !won['week-sweep']) { won['week-sweep'] = 1; changed = true; }
    if (changed) put('lga-badge-won', won);
  }

  function earnedIds(stars, games) {
    return catalog.filter(b => earnedOne(b, stars, games)).map(b => b.id);
  }

  function stamp(ids) {
    const at = json('lga-badge-at');
    const fresh = [];
    const now = Date.now();
    ids.forEach((id, i) => {
      if (!at[id]) { at[id] = now + i; fresh.push(id); }
    });
    put('lga-badge-at', at);
    return fresh;
  }

  function byId(id) { return catalog.find(b => b.id === id); }

  function chosen() {
    const saved = json('lga-showcase');
    return Array.isArray(saved.ids) ? saved.ids.filter(id => IDS.includes(id)).slice(0, 5) : null;
  }

  function defaultShow(earned) {
    const at = json('lga-badge-at');
    return earned.slice().sort((a, b) => (at[b] || 0) - (at[a] || 0) || (RARE[a] ?? 99) - (RARE[b] ?? 99)).slice(0, 5);
  }

  function showcase(earned) {
    const picked = chosen();
    if (picked && json('lga-showcase').custom) return picked.filter(id => earned.includes(id));
    return defaultShow(earned);
  }

  function saveShowcase(ids, custom) {
    const clean = [];
    for (const id of ids) if (IDS.includes(id) && !clean.includes(id) && clean.length < 5) clean.push(id);
    put('lga-showcase', { ids: clean, custom: !!custom });
    return clean;
  }

  function paintShowcase(root, earned, editable, onChange) {
    if (!root) return;
    const ids = showcase(earned);
    root.replaceChildren();
    root.classList.add('showcase');
    for (let i = 0; i < 5; i++) {
      const id = ids[i];
      const slot = document.createElement(editable ? 'button' : 'span');
      slot.className = 'show-slot' + (id ? '' : ' empty');
      if (editable) {
        slot.type = 'button';
        slot.setAttribute('aria-label', id ? `Featured badge ${i + 1}: ${byId(id).title}. Choose a different badge.` : `Featured badge slot ${i + 1}, empty. Choose a badge.`);
      } else if (id) {
        slot.setAttribute('aria-label', byId(id).title);
      }
      if (id) slot.append(art(id, 48, false));
      else slot.append(document.createTextNode(editable ? '+' : ''));
      if (editable) slot.addEventListener('click', () => openSwap(i, earned, ids, onChange));
      root.append(slot);
    }
  }

  function openSwap(slot, earned, current, onChange) {
    let dialog = document.getElementById('badge-swap');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'badge-swap';
      dialog.setAttribute('aria-labelledby', 'badge-swap-title');
      dialog.innerHTML = '<h2 id="badge-swap-title">Choose a badge</h2><p id="badge-swap-copy"></p><div id="badge-swap-list" class="swap-list"></div><div class="row"><button type="button" class="plain" data-clear>Clear this slot</button><button type="button" data-close>Done</button></div>';
      document.body.append(dialog);
      dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    }
    const list = dialog.querySelector('#badge-swap-list');
    dialog.querySelector('#badge-swap-copy').textContent = earned.length ? 'Pick one of the badges you have earned.' : 'Earn a badge first, then you can feature it here.';
    list.replaceChildren(...earned.map(id => {
      const b = byId(id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swap-pick';
      btn.setAttribute('aria-pressed', current[slot] === id ? 'true' : 'false');
      btn.append(art(id, 48, false), document.createTextNode(b.title));
      btn.addEventListener('click', () => {
        const next = current.slice();
        const had = next.indexOf(id);
        if (had >= 0 && had !== slot) next[had] = next[slot] || '';
        next[slot] = id;
        const saved = saveShowcase(next.filter(Boolean), true);
        dialog.close();
        if (onChange) onChange(saved);
      });
      return btn;
    }));
    dialog.querySelector('[data-clear]').onclick = () => {
      const next = current.slice();
      next[slot] = '';
      const saved = saveShowcase(next.filter(Boolean), true);
      dialog.close();
      if (onChange) onChange(saved);
    };
    dialog.showModal();
    const first = list.querySelector('button') || dialog.querySelector('[data-close]');
    first.focus();
  }

  function card(badge, on, size) {
    const li = document.createElement('li');
    li.className = 'badge-card' + (on ? ' got-badge' : ' locked-badge');
    const copy = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = badge.title;
    const detail = document.createElement('p');
    detail.textContent = on ? badge.detail : 'Locked. ' + badge.detail;
    const state = document.createElement('span');
    state.textContent = on ? 'Earned' : 'Not yet';
    copy.append(title, detail, state);
    li.append(art(badge.id, size || 96, !on), copy);
    return li;
  }

  async function ready() {
    if (!catalog.length) {
      const data = await fetch('badges.json').then(r => r.json());
      catalog = data.badges || [];
      window.LGABadges.weekly = data.weekly;
    }
    await sprite();
    return catalog;
  }

  window.LGABadges = {
    IDS, ready, art, card, earnedOne, earnedIds, noteWeekly, stamp, showcase, saveShowcase, paintShowcase, byId,
    weekly: null,
  };
})();
