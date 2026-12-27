{
  const $ = id => document.getElementById(id);
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const plural = n => n + (n === 1 ? ' star' : ' stars');

  // Names are picked from these lists, never typed. The database stores only positions in them:
  // add words at the end, never reorder, and raise the limits in firestore.rules to match.
  const FIRST = ['Brave', 'Sunny', 'Speedy', 'Fuzzy', 'Mighty', 'Lucky', 'Jolly', 'Sneaky', 'Bouncy', 'Clever', 'Cosmic', 'Turbo', 'Wiggly', 'Golden', 'Snowy', 'Zippy', 'Happy', 'Wild', 'Tiny', 'Royal'];
  const LAST = ['Otter', 'Fox', 'Panda', 'Rocket', 'Tiger', 'Penguin', 'Dragon', 'Koala', 'Badger', 'Falcon', 'Turtle', 'Wizard', 'Robot', 'Gecko', 'Moose', 'Shark', 'Yeti', 'Llama', 'Pirate', 'Comet'];
  const pick = n => Math.floor(Math.random() * n);
  const newName = () => ({ a: pick(FIRST.length), b: pick(LAST.length), n: 10 + pick(90) });
  const nameOf = p => `${FIRST[p.a] || 'Mystery'} ${LAST[p.b] || 'Player'} ${Number(p.n) || 0}`;

  // ---------- stars ----------
  let best = {}, total = 0;
  function count() {
    const saved = json('lga-best'), seen = read('lga-best') !== null, won = [];
    best = {}; total = 0;
    for (const g of GAMES) {
      let now = 0;
      try { now = Math.max(0, Math.min(MAX, Math.floor(g.stars()) || 0)); } catch {}
      const had = Math.max(0, Math.min(MAX, Math.floor(saved[g.id]) || 0));
      if (now > had) won.push(`${plural(now - had)} from ${g.name}`);
      total += best[g.id] = Math.max(now, had);
    }
    put('lga-best', best);
    if (won.length) toast(seen ? "You earned " + won.join(", ") : `You already have ${plural(total)} from games you played`);
    return won.length > 0;
  }
  function toast(text) { const t = $('toast'); t.textContent = text; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 6000); }

  // ---------- online: Firebase over plain fetch, only after a player joins ----------
  const cfg = window.ARCADE || {}, online = !!(cfg.projectId && cfg.apiKey);
  const docs = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents`;
  let player = json('lga-player');   // { a, b, n, uid, refresh }
  if (!player.uid) player = null;
  let token = '', until = 0;
  async function call(url, body, headers = {}, method = 'POST') {
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body && JSON.stringify(body) });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }
  async function auth() {
    if (token && Date.now() < until) return;
    const d = await call(`https://securetoken.googleapis.com/v1/token?key=${cfg.apiKey}`, { grant_type: 'refresh_token', refresh_token: player.refresh });
    token = d.id_token; until = Date.now() + (d.expires_in - 60) * 1000;
    player.refresh = d.refresh_token; put('lga-player', player);
  }
  const int = v => ({ integerValue: String(v) });
  async function send() {
    if (!online || !player) return;
    await auth();
    const g = {};
    for (const x of GAMES) if (best[x.id]) g[x.id] = int(best[x.id]);
    await call(`${docs}/players/${player.uid}`, { fields: { a: int(player.a), b: int(player.b), n: int(player.n), stars: int(total), g: { mapValue: { fields: g } } } }, { Authorization: 'Bearer ' + token }, 'PATCH');
    put('lga-sent', total);
    forget();
  }
  async function join(name) {
    if (!player) {
      const d = await call(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${cfg.apiKey}`, { returnSecureToken: true });
      token = d.idToken; until = Date.now() + (d.expiresIn - 60) * 1000;
      player = { uid: d.localId, refresh: d.refreshToken };
    }
    Object.assign(player, name); put('lga-player', player);
    await send();
  }
  async function leave() {
    await auth();
    await call(`${docs}/players/${player.uid}`, null, { Authorization: 'Bearer ' + token }, 'DELETE');
    try { localStorage.removeItem('lga-player'); localStorage.removeItem('lga-sent'); } catch {}
    player = null; token = ''; forget();
  }

  // ---------- leaderboards: top 25, kept for five minutes ----------
  const TOP = 25;
  const cache = {};
  const forget = () => { for (const k in cache) delete cache[k]; };
  async function top(id) {
    if (cache[id] && Date.now() - cache[id].at < 3e5) return cache[id].rows;
    const path = id === 'all' ? 'stars' : 'g.' + id;
    const r = await call(docs + ':runQuery', { structuredQuery: { from: [{ collectionId: 'players' }], orderBy: [{ field: { fieldPath: path }, direction: 'DESCENDING' }], limit: TOP } });
    const num = v => Number(v && v.integerValue) || 0;
    const rows = r.filter(x => x.document).map(({ document: d }) => ({
      uid: d.name.split('/').pop(), a: num(d.fields.a), b: num(d.fields.b), n: num(d.fields.n),
      stars: id === 'all' ? num(d.fields.stars) : num(d.fields.g.mapValue.fields[id]),
    }));
    cache[id] = { at: Date.now(), rows };
    return rows;
  }
  let boardId = 'all';
  async function board() {
    const id = boardId, list = $('rows'), note = $('note'), mine = id === 'all' ? total : best[id];
    if (!online) { list.replaceChildren(); note.textContent = 'The global leaderboard opens soon. Stars you earn now are saved in this browser and will count.'; return; }
    note.textContent = list.children.length ? '' : 'Loading';
    try {
      const rows = await top(id);
      if (id !== boardId) return;
      let rank = 0;
      list.replaceChildren(...rows.map((r, i) => {
        if (!i || r.stars !== rows[i - 1].stars) rank = i + 1;
        const li = el('li', player && r.uid === player.uid ? 'me' : '');
        li.append(el('b', '', rank), el('span', '', nameOf(r)), el('strong', '', r.stars));
        return li;
      }));
      if (!rows.length) note.textContent = 'Nobody is on this board yet. Be the first.';
      else if (player && !rows.some(r => r.uid === player.uid)) {
        const need = rows.length < TOP ? 1 : rows[rows.length - 1].stars + 1 - mine;
        note.textContent = need > 0 ? `You have ${plural(mine)}. Earn ${need} more to get on this board.` : '';
      } else note.textContent = '';
    } catch { if (id === boardId) { list.replaceChildren(); note.textContent = "The leaderboard couldn't load. Your stars are safe in this browser."; } }
  }

  // ---------- page ----------
  const star = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#star'); s.setAttribute('aria-hidden', 'true'); s.append(u); return s; };
  const pic = (src, alt = '') => { const i = el('img'); i.src = `art/${src}.webp`; i.alt = alt; return i; };
  function draw() {
    $('mine').textContent = `${total} / ${GAMES.length * MAX}`;
    $('pill').textContent = total;
    $('pillname').textContent = player ? nameOf(player) : total === 1 ? 'star' : 'stars';
    $('who').textContent = player ? nameOf(player) : 'Your stars';
    $('join').textContent = player ? 'Change name' : 'Join';
    $('join').hidden = !online; $('leave').hidden = !player || !online;
    const tiles = GAMES.map(g => {
      const a = el('a', 'tile ' + (g.size || '')), got = el('span', 'got');
      a.href = g.url;
      got.append(star(), `${best[g.id]}/${MAX}`);
      a.append(pic(g.art), el('h2', '', g.name), got);
      return a;
    });
    const dice = el('button', 'tile dice');
    dice.type = 'button';
    dice.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(-10 50 50)"><rect x="14" y="14" width="72" height="72" rx="16" fill="#fff" stroke="#14233f" stroke-width="6"/><path d="M20 72q30 12 60-4v6q0 9-9 9H29q-9 0-9-9z" fill="#dfe6f3"/><g fill="#e23744"><circle cx="34" cy="34" r="7"/><circle cx="66" cy="34" r="7"/><circle cx="50" cy="50" r="7"/><circle cx="34" cy="66" r="7"/><circle cx="66" cy="66" r="7"/></g></g></svg><h2>Surprise me</h2>';
    dice.onclick = () => { location.href = GAMES[pick(GAMES.length)].url; };
    $('grid').replaceChildren(...tiles, dice);
    $('earn').replaceChildren(...GAMES.map(g => {
      const li = el('li'), a = el('a'), meter = el('div', 'meter'), bar = el('i');
      a.href = g.url; bar.style.width = best[g.id] / MAX * 100 + '%'; meter.append(bar);
      a.append(pic(g.art), el('h3', '', g.name), meter, el('p', '', g.earn), el('p', '', g.how));
      li.append(a);
      return li;
    }));
  }
  $('which').append(new Option('All games', 'all'), ...GAMES.map(g => new Option(g.name, g.id)));
  $('which').onchange = e => { boardId = e.target.value; $('rows').replaceChildren(); board(); };

  let draft;
  const show = () => { $('draft').textContent = nameOf(draft); $('oops').textContent = ''; };
  $('join').onclick = () => { draft = player ? { a: player.a, b: player.b, n: player.n } : newName(); show(); $('pick').showModal(); };
  $('again').onclick = () => { draft = newName(); show(); };
  $('close').onclick = () => $('pick').close();
  $('use').onclick = async () => {
    $('use').disabled = true;
    try { await join(draft); $('pick').close(); draw(); board(); } catch { $('oops').textContent = "That didn't go through. Check your connection and try again."; }
    $('use').disabled = false;
  };
  $('leave').onclick = async () => {
    if (!confirm('Take your name and stars off the leaderboard? The stars in this browser stay.')) return;
    try { await leave(); draw(); board(); } catch { toast("That didn't go through. Try again in a moment."); }
  };

  // Runs at load, and again whenever the player comes back from a game.
  async function refresh() {
    count(); draw();
    if (online && player && Number(read('lga-sent')) !== total) { try { await send(); } catch {} }
    board();
  }
  refresh();
  addEventListener('pageshow', e => { if (e.persisted) refresh(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
}
