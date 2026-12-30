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
  // Games marked `unranked` are not in the published database rules yet: their stars stay in this browser.
  const RANKED = GAMES.filter(g => !g.unranked);
  // Games marked `fresh` count as soon as the new rules are published. Until then the database turns them down, and `send` leaves them out.
  const ranked = (list = RANKED) => list.reduce((n, g) => n + (best[g.id] || 0), 0);
  // `own` is what this browser earned. `cloud` is what the account brought from elsewhere, and goes away on log out.
  let best = {}, total = 0, cloud = json('lga-cloud');
  const clamp = n => Math.max(0, Math.min(MAX, Math.floor(n) || 0));
  function count() {
    const saved = json('lga-best'), seen = read('lga-best') !== null, won = [], own = {};
    best = {}; total = 0;
    for (const g of GAMES) {
      let now = 0;
      try { now = clamp(g.stars()); } catch {}
      const had = clamp(saved[g.id]), known = Math.max(had, clamp(cloud[g.id]));
      if (now > known) won.push(`${plural(now - known)} from ${g.name}`);
      own[g.id] = Math.max(now, had);
      total += best[g.id] = Math.max(now, known);
    }
    put('lga-best', own);
    if (won.length) toast(seen ? "You earned " + won.join(", ") : `You already have ${plural(total)} from games you played`);
    return won.length > 0;
  }
  function toast(text) { const t = $('toast'); t.textContent = text; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 6000); }

  // ---------- online: Firebase over plain fetch, only after a player joins or logs in ----------
  const cfg = window.ARCADE || {}, online = !!(cfg.projectId && cfg.apiKey);
  const docs = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents`;
  let player = json('lga-player');   // { a, b, n, uid, refresh }, and `login` (the username) with an account
  if (!player.uid) player = null;
  let token = '', until = 0;
  async function call(url, body, headers = {}, method = 'POST') {
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body && JSON.stringify(body) });
    if (!r.ok) {
      const e = new Error(r.status);
      try { e.code = (await r.json()).error.message.split(' ')[0]; } catch {}
      throw e;
    }
    return r.json();
  }
  async function auth() {
    if (token && Date.now() < until) return;
    const who = player;
    let d;
    try { d = await call(`https://securetoken.googleapis.com/v1/token?key=${cfg.apiKey}`, { grant_type: 'refresh_token', refresh_token: who.refresh }); } catch (e) {
      // The account was deleted or switched off somewhere else, so this browser is logged out.
      if (player === who && ['TOKEN_EXPIRED', 'USER_NOT_FOUND', 'USER_DISABLED', 'INVALID_REFRESH_TOKEN'].includes(e.code)) signedOut();
      throw e;
    }
    if (player !== who) throw new Error('player changed');
    token = d.id_token; until = Date.now() + (d.expires_in - 60) * 1000;
    player.refresh = d.refresh_token; put('lga-player', player);
  }
  const int = v => ({ integerValue: String(v) });
  async function send() {
    if (!online || !player) return;
    await auth();
    const bearer = { Authorization: 'Bearer ' + token };
    const post = async list => {
      const g = {};
      for (const x of list) if (best[x.id]) g[x.id] = int(best[x.id]);
      await call(`${docs}/players/${player.uid}`, { fields: { a: int(player.a), b: int(player.b), n: int(player.n), stars: int(ranked(list)), g: { mapValue: { fields: g } } } }, bearer, 'PATCH');
      put('lga-sent', ranked(list));
    };
    try { await post(RANKED); } catch (e) {
      if (e.message !== '403' || !RANKED.some(x => x.fresh && best[x.id])) throw e;
      await post(RANKED.filter(x => !x.fresh));
    }
    forget();
  }
  async function join(name) {
    if (!player) {
      const d = await identity('signUp', { returnSecureToken: true });
      token = d.idToken; until = Date.now() + (d.expiresIn - 60) * 1000;
      player = { uid: d.localId, refresh: d.refreshToken };
    }
    Object.assign(player, name); put('lga-player', player);
    await send();
  }
  async function leave() {
    await auth();
    await call(`${docs}/players/${player.uid}`, null, { Authorization: 'Bearer ' + token }, 'DELETE');
    signedOut();
  }
  function signedOut() {
    try { for (const k of ['lga-player', 'lga-sent', 'lga-cloud']) localStorage.removeItem(k); } catch {}
    player = null; token = ''; cloud = {}; synced = { at: 0 };
    forget(); count();
  }

  // ---------- accounts: a private username and password that carry the stars to any browser ----------
  // Firebase signs in with emails. We never ask for one, so the username becomes an address that cannot exist.
  const identity = (what, body) => call(`https://identitytoolkit.googleapis.com/v1/accounts:${what}?key=${cfg.apiKey}`, body);
  const address = login => login + '@players.little-guy-arcade.invalid';
  let synced = { at: 0 };
  // The public `players` document has the name and the ranked stars, the private `accounts` one has every game's stars.
  async function pull(uid, bearer) {
    const get = async (path, skip) => { try { return (await call(`${docs}/${path}/${uid}`, null, bearer, 'GET')).fields || {}; } catch (e) { if (skip.includes(e.message)) return e.message; throw e; } };
    // 403 means the rules for `accounts` are not published yet. Ranked stars still follow the player.
    const [open, own] = await Promise.all([get('players', ['404']), get('accounts', ['404', '403'])]);
    const num = v => Number(v && v.integerValue) || 0, g = {};
    for (const d of [open, own]) for (const [id, v] of Object.entries(d.g && d.g.mapValue.fields || {})) g[id] = Math.max(g[id] || 0, clamp(num(v)));
    return { g, stars: num(open.stars), closed: own === '403', kept: own.g && own.g.mapValue.fields || {}, name: open.a ? { a: num(open.a), b: num(open.b), n: num(open.n) } : null };
  }
  // Takes the best of both sides, so two devices never lower each other's stars.
  function absorb(got) {
    for (const id in got.g) cloud[id] = Math.max(clamp(cloud[id]), got.g[id]);
    put('lga-cloud', cloud); count();
  }
  async function push(got) {
    const kept = id => Number(got.kept[id] && got.kept[id].integerValue) || 0;
    if (!got.closed && GAMES.some(x => best[x.id] > kept(x.id))) {
      const g = { ...got.kept };
      for (const x of GAMES) if (best[x.id]) g[x.id] = int(best[x.id]);
      await call(`${docs}/accounts/${player.uid}`, { fields: { g: { mapValue: { fields: g } } } }, { Authorization: 'Bearer ' + token }, 'PATCH');
    }
    if (!got.name || got.stars !== ranked()) await send();
    synced = { at: Date.now(), stars: total };
  }
  async function sync() {
    if (Date.now() - synced.at < 6e4 && synced.stars === total) return;
    await auth();
    const who = player, got = await pull(who.uid, { Authorization: 'Bearer ' + token });
    if (player !== who) return;
    if (got.name) { Object.assign(player, got.name); put('lga-player', player); }
    absorb(got);
    await push(got);
  }
  function enter(d, login, name) {
    token = d.idToken; until = Date.now() + (d.expiresIn - 60) * 1000;
    player = { ...name, uid: d.localId, refresh: d.refreshToken, login };
    put('lga-player', player); synced = { at: 0 };
  }
  async function create(login, password) {
    const body = { email: address(login), password, returnSecureToken: true };
    // A player who joined without an account keeps the same name and place on the leaderboard.
    if (player) { try { await auth(); body.idToken = token; } catch (e) { if (player) throw e; } }
    const d = await identity('signUp', body);
    if (player) d.localId = player.uid;
    enter(d, login, player ? { a: player.a, b: player.b, n: player.n } : newName());
    try { await sync(); } catch {}   // the account exists now, and the next visit tries again
  }
  async function login(name, password) {
    const d = await identity('signInWithPassword', { email: address(name), password, returnSecureToken: true });
    const got = await pull(d.localId, { Authorization: 'Bearer ' + d.idToken });
    // Playing without an account until now: that entry's stars move into the account, so take it off the board.
    if (player) { try { await leave(); } catch {} }
    cloud = {};
    enter(d, name, got.name || newName());
    absorb(got);
    try { await push(got); } catch {}
    forget();
  }
  async function logout() {
    synced = { at: 0 };
    try { await sync(); } catch {}
    signedOut();
  }
  async function erase(password) {
    // Firebase only deletes an account right after a login, so this asks for the password again.
    const who = player, d = await identity('signInWithPassword', { email: address(who.login), password, returnSecureToken: true });
    const bearer = { Authorization: 'Bearer ' + d.idToken };
    try { await call(`${docs}/accounts/${who.uid}`, null, bearer, 'DELETE'); } catch (e) { if (e.message !== '403') throw e; }
    await call(`${docs}/players/${who.uid}`, null, bearer, 'DELETE');
    await identity('delete', { idToken: d.idToken });
    signedOut();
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
    const id = boardId, list = $('rows'), note = $('note'), mine = id === 'all' ? ranked() : best[id];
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

  // ---------- plays: one shared counter per game, at most one a day from each browser ----------
  let plays = {}, playsAt = 0;
  async function loadPlays() {
    if (!online || Date.now() - playsAt < 3e5) return;
    try {
      const d = await (await fetch(`${docs}/plays?pageSize=100&key=${cfg.apiKey}`)).json();
      plays = {};
      for (const x of d.documents || []) plays[x.name.split('/').pop()] = Number(x.fields.n.integerValue) || 0;
      playsAt = Date.now();
    } catch {}
  }
  function played(g) {
    const today = new Date().toDateString(), days = json('lga-played');
    if (!online || g.unranked || days[g.id] === today) return;
    days[g.id] = today; put('lga-played', days);
    const name = `projects/${cfg.projectId}/databases/(default)/documents/plays/${g.id}`;
    fetch(`${docs}:commit?key=${cfg.apiKey}`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes: [{ transform: { document: name, fieldTransforms: [{ fieldPath: 'n', increment: { integerValue: '1' } }] } }] }) }).catch(() => {});
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-game]'), g = a && GAMES.find(x => x.id === a.dataset.game);
    if (g) played(g);
  });

  // ---------- page ----------
  const star = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#star'); s.setAttribute('aria-hidden', 'true'); s.append(u); return s; };
  const pic = (src, alt = '') => { const i = el('img'); i.src = `art/${src}.webp`; i.alt = alt; return i; };
  function tile(g, cls = '') {
    const a = el('a', 'tile ' + cls), got = el('span', 'got');
    a.href = g.url; a.dataset.game = g.id;
    got.append(star(), `${best[g.id]}/${MAX}`);
    a.append(pic(g.art), el('h3', '', g.name), got);
    if (g.scary) a.append(el('span', 'scary', 'Scary'));
    return a;
  }
  const ROW = 4;
  function popular() {
    const rows = GAMES.filter(g => plays[g.id] > 0).sort((a, b) => plays[b.id] - plays[a.id]).slice(0, ROW);
    $('top').replaceChildren(...rows.map((g, i) => { const t = tile(g); t.append(el('b', 'rank', i + 1)); return t; }));
    $('popular').hidden = rows.length < ROW || !!$('q').value.trim();
  }

  // Every word typed must start a word in the game's name or its `find` list.
  const words = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'\u2019]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
  function search() {
    const text = $('q').value.trim(), want = words(text);
    const hits = want.length ? GAMES.filter(g => { const has = words(`${g.name} ${g.find} ${CATS[g.cat] || ''}`); return want.every(w => has.some(h => h.startsWith(w))); }) : [];
    $('results').replaceChildren(...hits.map(g => tile(g)));
    $('results').hidden = !hits.length;
    $('found').textContent = !text ? '' : hits.length ? `${hits.length} ${hits.length === 1 ? 'game' : 'games'} found` : `No games match "${text}". Try one of these.`;
    $('lead').hidden = !!text; $('all').hidden = !!hits.length;
    popular();
    return hits;
  }
  $('q').oninput = search;
  $('q').onkeydown = e => { if (e.key === 'Escape') { $('q').value = ''; search(); } };
  $('find').onsubmit = e => {
    e.preventDefault();
    const hits = search();
    if (hits.length === 1) { played(hits[0]); location.href = hits[0].url; } else $('q').blur();
  };

  function draw() {
    $('mine').textContent = `${total} / ${GAMES.length * MAX}`;
    $('pill').textContent = total;
    $('pillname').textContent = player ? nameOf(player) : total === 1 ? 'star' : 'stars';
    $('who').textContent = player ? nameOf(player) : 'Your stars';
    const account = !!(player && player.login);
    $('login').textContent = account ? `Logged in as ${player.login}` : '';
    $('join').textContent = player ? 'Change name' : 'Join without an account';
    $('acts').hidden = !online; $('leave').hidden = !player || account;
    $('signup').hidden = $('signin').hidden = account; $('enter').hidden = account || !online;
    $('signout').hidden = $('erase').hidden = !account;
    const cats = Object.entries({ ...CATS, more: 'More games' }).map(([id, name]) => ({ id, name, games: GAMES.filter(g => (CATS[g.cat] ? g.cat : 'more') === id) })).filter(c => c.games.length);
    const dice = el('button', 'dice');
    dice.type = 'button';
    dice.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(-10 50 50)"><rect x="14" y="14" width="72" height="72" rx="16" fill="#fff" stroke="#14233f" stroke-width="6"/><path d="M20 72q30 12 60-4v6q0 9-9 9H29q-9 0-9-9z" fill="#dfe6f3"/><g fill="#e23744"><circle cx="34" cy="34" r="7"/><circle cx="66" cy="34" r="7"/><circle cx="50" cy="50" r="7"/><circle cx="34" cy="66" r="7"/><circle cx="66" cy="66" r="7"/></g></g></svg>Surprise me';
    dice.onclick = () => { const safe = GAMES.filter(g => !g.scary), g = safe[pick(safe.length)]; played(g); location.href = g.url; };
    $('jump').replaceChildren(...cats.map(c => { const a = el('a', '', c.name); a.href = '#cat-' + c.id; return a; }), dice);
    $('cats').replaceChildren(...cats.map(c => {
      const s = el('section'), h = el('h2', '', c.name), grid = el('div', 'grid');
      s.id = 'cat-' + c.id; h.id = 't-' + c.id; s.setAttribute('aria-labelledby', h.id);
      grid.append(...c.games.map(g => tile(g))); s.append(h, grid);
      return s;
    }));
    const star1 = GAMES.find(g => g.featured) || GAMES[0], big = tile(star1, 'big');
    big.append(el('span', 'play', 'Play'));
    $('featured').replaceChildren(big);
    $('new').replaceChildren(...GAMES.filter(g => g !== star1).sort((a, b) => b.added.localeCompare(a.added)).slice(0, ROW).map(g => tile(g)));
    $('counts').hidden = !online;
    search();
    $('earn').replaceChildren(...GAMES.map(g => {
      const li = el('li'), a = el('a'), meter = el('div', 'meter'), bar = el('i');
      a.href = g.url; a.dataset.game = g.id; bar.style.width = best[g.id] / MAX * 100 + '%'; meter.append(bar);
      a.append(pic(g.art), el('h3', '', g.name), meter, el('p', '', g.earn), el('p', '', g.how));
      li.append(a);
      return li;
    }));
  }
  $('which').append(new Option('All games', 'all'), ...RANKED.map(g => new Option(g.name, g.id)));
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

  // One form for all three: make an account, log in, delete the account.
  const FORMS = {
    create: { title: 'Create an account', text: 'Keep your stars on any computer, phone or tablet. Your username is private: other players see a name like Brave Otter 12.', go: 'Create account', swap: 'I already have an account', other: 'login', run: create, done: () => `Welcome! Other players will see you as ${nameOf(player)}.` },
    login: { title: 'Log in', text: 'Stars from this browser are added to your account.', go: 'Log in', swap: 'I need an account', other: 'create', run: login, done: () => `Welcome back, ${nameOf(player)}!` },
    erase: { title: 'Delete your account?', text: 'This removes your username, player name and saved stars for good. Stars earned in this browser stay here. Type your password to go ahead.', go: 'Delete account', run: (_, password) => erase(password), done: () => 'Your account is deleted.' },
  };
  const TROUBLE = {
    EMAIL_EXISTS: 'That username is taken. Try another one.',
    INVALID_LOGIN_CREDENTIALS: "That username and password don't match. Check both and try again.",
    TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many tries. Wait a few minutes and try again.',
    USER_DISABLED: 'This account is switched off.',
    OPERATION_NOT_ALLOWED: "Accounts aren't open yet. Your stars are safe in this browser.",
  };
  TROUBLE.EMAIL_NOT_FOUND = TROUBLE.INVALID_PASSWORD = TROUBLE.INVALID_LOGIN_CREDENTIALS;
  TROUBLE.PASSWORD_LOGIN_DISABLED = TROUBLE.OPERATION_NOT_ALLOWED;
  let mode = 'create';
  function form(next) {
    mode = next;
    const f = FORMS[mode], user = $('user'), pass = $('pass'), fresh = mode === 'create';
    $('acct-title').textContent = f.title; $('acct-text').textContent = f.text; $('go').textContent = f.go;
    $('swap').hidden = !f.swap; $('swap').textContent = f.swap || '';
    $('user-hint').hidden = $('pass-hint').hidden = !fresh;
    user.readOnly = mode === 'erase'; if (user.readOnly) user.value = player.login;
    // Only new passwords have to be long: an old one must always be accepted here.
    pass.minLength = fresh ? 8 : 0; pass.autocomplete = fresh ? 'new-password' : 'current-password';
    pass.value = ''; pass.type = 'password'; $('peek').checked = false; $('acct-oops').textContent = '';
    if (!$('acct').open) $('acct').showModal();
    (user.readOnly || user.value ? pass : user).focus();
  }
  $('enter').onclick = $('signin').onclick = () => form('login');
  $('signup').onclick = () => form('create');
  $('erase').onclick = () => form('erase');
  $('swap').onclick = () => form(FORMS[mode].other);
  $('peek').onchange = e => { $('pass').type = e.target.checked ? 'text' : 'password'; };
  $('acct-close').onclick = () => $('acct').close();
  $('acct').onclose = () => { $('pass').value = ''; };
  $('acct-form').onsubmit = async e => {
    e.preventDefault();
    if ($('go').disabled) return;
    const f = FORMS[mode], name = $('user').value.trim().toLowerCase(), password = $('pass').value;
    $('acct-oops').textContent = ''; $('go').disabled = $('swap').disabled = true;
    try { await f.run(name, password); $('user').value = ''; $('acct').close(); draw(); board(); toast(f.done()); }
    catch (err) { $('acct-oops').textContent = TROUBLE[err.code] || "That didn't go through. Check your connection and try again."; }
    $('go').disabled = $('swap').disabled = false;
  };
  $('signout').onclick = async () => {
    $('signout').disabled = true;
    await logout(); draw(); board(); toast('You are logged out.');
    $('signout').disabled = false;
  };

  // Runs at load, and again whenever the player comes back from a game.
  async function refresh() {
    // Some saves take a moment to read. Never hold the page up for more than a second.
    await Promise.race([Promise.all(GAMES.map(g => g.load && g.load())), new Promise(r => setTimeout(r, 1000))]);
    // Another tab may have logged in or out since.
    const now = json('lga-player');
    if ((now.uid || '') !== (player ? player.uid : '')) { player = now.uid ? now : null; token = ''; cloud = json('lga-cloud'); synced = { at: 0 }; }
    else if (player && now.login && !player.login) player = now;
    count(); draw();
    loadPlays().then(popular);
    if (online && player && player.login) { try { await sync(); } catch {} draw(); }
    else if (online && player && Number(read('lga-sent')) !== ranked()) { try { await send(); } catch {} }
    board();
  }
  refresh();
  addEventListener('pageshow', e => { if (e.persisted) refresh(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
}
