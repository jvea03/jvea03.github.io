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
  // Retired ids stay in firestore.rules so old documents can still save. They are not in GAMES, so they
  // do not appear on tiles, the star total, the leaderboard list or Most popular.
  const KNOWN = new Set(GAMES.map(g => g.id));
  const RANKED = GAMES.filter(g => !g.unranked);
  const phoneOk = g => g.phone !== false;
  let phoneOnly = false;
  const shown = () => phoneOnly ? GAMES.filter(phoneOk) : GAMES;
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
  function toast(text, badge) {
    const t = $('toast');
    t.replaceChildren();
    if (badge && window.LGABadges) t.append(LGABadges.art(badge, 32, false));
    t.append(document.createTextNode(text));
    t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 6000);
  }
  function showIds() {
    if (!window.LGABadges || !badgeSpec) return [];
    const stars = id => best[id] || 0;
    return LGABadges.showcase(LGABadges.earnedIds(stars, GAMES));
  }
  function showField() {
    const ids = showIds();
    return { arrayValue: { values: ids.map(id => ({ stringValue: id })) } };
  }

  // ---------- online: Firebase over plain fetch, only after a player joins or logs in ----------
  const cfg = window.ARCADE || {}, online = !!(cfg.projectId && cfg.apiKey);
  const emu = !!cfg.emulator;
  const docs = emu
    ? `http://${cfg.storeHost || '127.0.0.1:8080'}/v1/projects/${cfg.projectId}/databases/(default)/documents`
    : `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents`;
  const idBase = emu ? `http://${cfg.authHost || '127.0.0.1:9099'}/identitytoolkit.googleapis.com` : 'https://identitytoolkit.googleapis.com';
  const tokBase = emu ? `http://${cfg.authHost || '127.0.0.1:9099'}/securetoken.googleapis.com` : 'https://securetoken.googleapis.com';
  const RETIRED = new Set(['doodle', 'keycap', 'picnic', 'mahjong', 'sudoku', 'snack']);
  let player = json('lga-player');   // { a, b, n, uid, refresh }, and with an account `login` (what they log in with) `user` (their username) and `mail` (an email that waits to be confirmed)
  if (!player.uid) player = null;
  let token = '', until = 0, moved = '';   // moved: this browser was logged out while that email was waiting
  // App Check uses the shared helper. Enforcement is off, so a failed token fetch still lets the request go out.
  async function checkToken() {
    if (window.LGAAppCheck) return LGAAppCheck.getToken();
    return '';
  }
  async function call(url, body, headers = {}, method = 'POST') {
    const extra = { ...headers };
    const tokenCheck = await checkToken();
    if (tokenCheck) extra['X-Firebase-AppCheck'] = tokenCheck;
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', ...extra }, body: body && JSON.stringify(body) });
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
    try { d = await call(`${tokBase}/v1/token?key=${cfg.apiKey}`, { grant_type: 'refresh_token', refresh_token: who.refresh }); } catch (e) {
      // The account was deleted or switched off somewhere else, so this browser is logged out.
      if (player === who && ['TOKEN_EXPIRED', 'USER_NOT_FOUND', 'USER_DISABLED', 'INVALID_REFRESH_TOKEN'].includes(e.code)) { moved = who.mail || ''; signedOut(); }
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
    const postLegacy = async (list, withShow) => {
      const g = {};
      for (const x of list) if (best[x.id]) g[x.id] = int(best[x.id]);
      const fields = { a: int(player.a), b: int(player.b), n: int(player.n), stars: int(ranked(list)), g: { mapValue: { fields: g } }, u: int(Date.now()) };
      if (withShow) fields.show = showField();
      await call(`${docs}/players/${player.uid}`, { fields }, bearer, 'PATCH');
    };
    const postScores = async (list, withShow) => {
      const fields = { a: int(player.a), b: int(player.b), n: int(player.n), stars: int(ranked(list)), u: int(Date.now()), m: int(1) };
      if (withShow) fields.show = showField();
      await call(`${docs}/players/${player.uid}`, { fields }, bearer, 'PATCH');
      for (const x of list) {
        if (!best[x.id] || RETIRED.has(x.id)) continue;
        await call(`${docs}/players/${player.uid}/scores/${x.id}`, { fields: { game: { stringValue: x.id }, stars: int(best[x.id]), a: int(player.a), b: int(player.b), n: int(player.n), u: int(Date.now()) } }, bearer, 'PATCH');
      }
    };
    try { await postScores(RANKED, true); } catch (e) {
      // Old rules have no scores collection, and still require the g map.
      // Rules that do not know `show` yet also answer 403, so the star write is retried without it.
      if (e.message !== '403' && e.message !== '404') throw e;
      try { await postScores(RANKED, false); } catch (eShow) {
        if (eShow.message !== '403' && eShow.message !== '404') throw eShow;
        try { await postLegacy(RANKED, false); } catch (e2) {
          if (e2.message !== '403' || !RANKED.some(x => x.fresh && best[x.id])) throw e2;
          await postLegacy(RANKED.filter(x => !x.fresh), false);
        }
      }
    }
    put('lga-sent', ranked(RANKED));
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
    const head = { Authorization: 'Bearer ' + token };
    try {
      const listed = await call(`${docs}/players/${player.uid}/scores?pageSize=100`, null, head, 'GET');
      const paths = (listed.documents || []).map(doc => doc.name.split('/documents/')[1]);
      if (paths.length) await call(docs + ':commit', { writes: paths.map(p => ({ delete: `projects/${cfg.projectId}/databases/(default)/documents/${p}` })) }, head);
    } catch {}
    await call(`${docs}/players/${player.uid}`, null, head, 'DELETE');
    signedOut();
  }
  function signedOut() {
    try { for (const k of ['lga-player', 'lga-sent', 'lga-cloud']) localStorage.removeItem(k); } catch {}
    player = null; token = ''; cloud = {}; synced = { at: 0 }; clashes = {}; picks = {};
    forget(); count();
  }

  // ---------- accounts: a private username and password that carry stars and saved games to any browser ----------
  // Firebase signs in with emails. An email is optional here, so without one the username becomes an address that cannot exist.
  // With one, the player logs in with the email: finding it from the username would mean letting anybody look emails up.
  const identity = (what, body) => call(`${idBase}/v1/accounts:${what}?key=${cfg.apiKey}`, body);
  const address = login => login.includes('@') ? login : login + '@players.little-guy-arcade.invalid';
  let synced = { at: 0 }, busy = null, clashes = {}, picks = {}, asked = false;
  const num = v => Number(v && v.integerValue) || 0;
  const bearer = () => ({ Authorization: 'Bearer ' + token });
  const same = who => { if (player !== who) throw new Error('player changed'); };
  // `players` is public: the name and the ranked stars. `accounts` is private: every game's stars, `g`, and which
  // version of each saved game the account holds, `v`. The saved games themselves are in `saves`, one document each,
  // so a visit reads two documents and only fetches the games that changed.
  async function pull(uid, head) {
    const get = async (path, skip) => { try { return await call(`${docs}/${path}/${uid}`, null, head, 'GET'); } catch (e) { if (skip.includes(e.message)) return { status: e.message }; throw e; } };
    // 403 means the rules for `accounts` are not published yet. Ranked stars still follow the player.
    const [pub, own] = await Promise.all([get('players', ['404']), get('accounts', ['404', '403'])]);
    const map = (d, k) => d.fields && d.fields[k] && d.fields[k].mapValue.fields || {}, g = {}, open = pub.fields || {};
    // Old maps stay a fallback until this account is marked migrated, and if the new collections are not published yet.
    for (const d of [pub, own]) for (const [id, v] of Object.entries(map(d, 'g'))) if (KNOWN.has(id)) g[id] = Math.max(g[id] || 0, clamp(num(v)));
    let scores = {}, progress = {}, listed = false;
    try {
      const listedScores = await call(`${docs}/players/${uid}/scores?pageSize=100`, null, head, 'GET');
      listed = true;
      for (const doc of listedScores.documents || []) {
        const id = doc.name.split('/').pop();
        if (KNOWN.has(id)) { g[id] = Math.max(g[id] || 0, clamp(num(doc.fields.stars))); scores[id] = doc.fields; }
      }
    } catch (e) { if (!['403', '404'].includes(e.message)) throw e; }
    try {
      const listedGames = await call(`${docs}/accounts/${uid}/games?pageSize=100`, null, head, 'GET');
      for (const doc of listedGames.documents || []) progress[doc.name.split('/').pop()] = doc.fields;
    } catch (e) { if (!['403', '404'].includes(e.message)) throw e; }
    const saves = { ...map(own, 'v') };
    for (const [id, fields] of Object.entries(progress)) if (fields.v) saves[id] = fields.v;
    const migrated = !!(own.fields && own.fields.m && Number(own.fields.m.integerValue) === 1);
    const show = ((open.show && open.show.arrayValue && open.show.arrayValue.values) || []).map(v => v.stringValue).filter(Boolean).slice(0, 5);
    return { g, stars: num(open.stars), show, closed: own.status === '403', kept: map(own, 'g'), saves, at: own.updateTime, name: open.a ? { a: num(open.a), b: num(open.b), n: num(open.n) } : null, migrated, listed, legacy: map(pub, 'g'), progress };
  }
  async function migrate(who, got) {
    if (got.closed || got.migrated || !got.listed) return got;
    const ids = new Set([...Object.keys(got.legacy || {}), ...Object.keys(got.kept || {}), ...Object.keys(got.saves || {})]);
    if (!ids.size && !Object.keys(got.g).length) {
      try {
        await call(`${docs}/accounts/${who.uid}`, { fields: { u: int(Date.now()), m: int(1) } }, bearer(), 'PATCH');
        got.migrated = true;
      } catch (e) { if (!['403', '404'].includes(e.message)) throw e; }
      return got;
    }
    try {
      for (const id of ids) {
        if (!/^[a-z][a-z0-9-]{1,31}$/.test(id)) continue;
        const stars = clamp(Math.max(num((got.legacy || {})[id]), num((got.kept || {})[id]), got.g[id] || 0));
        if (stars) await call(`${docs}/players/${who.uid}/scores/${id}`, { fields: { game: { stringValue: id }, stars: int(stars), a: int(player.a), b: int(player.b), n: int(player.n), u: int(Date.now()) } }, bearer(), 'PATCH');
        const v = got.saves[id] && got.saves[id].stringValue;
        if (v) await call(`${docs}/accounts/${who.uid}/games/${id}`, { fields: { n: int(stars), v: { stringValue: v }, u: int(Date.now()) } }, bearer(), 'PATCH');
      }
      await new Promise(r => setTimeout(r, 450));
      await call(`${docs}/accounts/${who.uid}`, { fields: { g: { mapValue: { fields: got.kept || {} } }, v: { mapValue: { fields: got.saves || {} } }, u: int(Date.now()), m: int(1) } }, bearer(), 'PATCH');
      got.migrated = true;
    } catch (e) { if (!['403', '404'].includes(e.message)) throw e; }
    return got;
  }
  // Takes the best of both sides, so two devices never lower each other's stars.
  function absorb(got) {
    for (const id in got.g) if (KNOWN.has(id)) cloud[id] = Math.max(clamp(cloud[id]), got.g[id]);
    put('lga-cloud', cloud); count();
  }
  const load = list => Promise.race([Promise.all(list.map(g => g.load && g.load())), new Promise(r => setTimeout(r, 1000))]);
  const starsNow = g => { try { return clamp(g.stars()); } catch { return 0; } };
  async function snapshot() {
    await load(GAMES);
    const here = {};
    await Promise.all(GAMES.map(async g => { try { const text = await Saves.pack(g); if (text) here[g.id] = { text, print: Saves.print(text), stars: starsNow(g) }; } catch {} }));
    return here;
  }
  // What this browser and the account last agreed on: { uid, games: { id: { v, print, stars } } }.
  const agreed = uid => { const s = json('lga-sync'); return s.uid === uid && s.games ? s : { uid, games: {} }; };
  const TOO_BIG = 7e5, BATCH = 5e6;   // a document holds 1 MB and one write 10 MB
  // Settles every game that changed on one side only. A game that changed on both sides, or went backwards here, waits for the player in `clashes`.
  async function syncSaves(who, got, here) {
    const base = agreed(who.uid), up = [], down = [], open = {};
    for (const g of GAMES) {
      const id = g.id, mine = here[id], v = got.saves[id] && got.saves[id].stringValue, was = base.games[id] || {}, pick = picks[id];
      if (!mine && !v) continue;
      if (!v) up.push(g);
      else if (!mine) down.push({ g, v });
      else if (pick && pick.v === v && pick.print === mine.print) { if (pick.side === 'here') up.push(g); else down.push({ g, v }); }
      else if (v === was.v && mine.print === was.print) continue;
      else if (v === was.v && mine.stars >= was.stars) up.push(g);
      else down.push({ g, v, ask: mine.print !== was.print });
    }
    const fetched = await Promise.all(down.map(async x => {
      try { const f = (await call(`${docs}/saves/${who.uid}/games/${x.g.id}`, null, bearer(), 'GET')).fields; return { ...x, v: f.v.stringValue, text: f.d.stringValue, stars: num(f.n), t: num(f.t) }; }
      catch (e) { if (e.message !== '404') throw e; return x; }
    }));
    same(who);
    const got2 = [];
    for (const x of fetched) {
      const mine = here[x.g.id];
      if (!x.text) { if (mine) up.push(x.g); continue; }
      const print = Saves.print(x.text);
      if (x.ask && print !== mine.print) { open[x.g.id] = { g: x.g, v: x.v, print: mine.print, here: mine.stars, there: x.stars, t: x.t }; continue; }
      if (!mine || print !== mine.print) {
        try { await Saves.put(x.g, x.text); } catch { continue; }   // storage full or blocked: try again next time
        got2.push(x.g);
      }
      base.games[x.g.id] = { v: x.v, print, stars: x.stars }; put('lga-sync', base);
    }
    clashes = open;
    if (got2.length) { await load(got2); count(); }
    // One write holds the saves and the list of their versions, and only goes through if nobody else wrote since `pull`.
    const name = path => `projects/${cfg.projectId}/databases/(default)/documents/${path}`;
    let queue = up.map(g => ({ g, ...here[g.id] })).filter(x => x.text.length < TOO_BIG);
    const kept = id => Math.max(num(got.kept[id]), got.g[id] || 0);
    while (queue.length || GAMES.some(x => best[x.id] > kept(x.id))) {
      let size = 0;
      const now = queue.filter(x => (size += x.text.length) < BATCH);
      queue = queue.slice(now.length);
      const g = { ...got.kept }, v = { ...got.saves }, t = Date.now();
      for (const x of GAMES) if (best[x.id]) g[x.id] = int(Math.max(best[x.id], kept(x.id)));
      for (const x of now) { x.v = t.toString(36) + Math.random().toString(36).slice(2, 10); v[x.g.id] = { stringValue: x.v }; }
      const accountFields = got.migrated
        ? { u: int(Date.now()), m: int(1) }
        : { g: { mapValue: { fields: g } }, v: { mapValue: { fields: v } }, u: int(Date.now()) };
      const r = await call(docs + ':commit', { writes: [
        { update: { name: name('accounts/' + who.uid), fields: accountFields }, currentDocument: got.at ? { updateTime: got.at } : { exists: false } },
        ...now.map(x => ({ update: { name: name(`saves/${who.uid}/games/${x.g.id}`), fields: { d: { stringValue: x.text }, v: { stringValue: x.v }, n: int(x.stars), t: int(t) } } })),
        ...now.map(x => ({ update: { name: name(`accounts/${who.uid}/games/${x.g.id}`), fields: { n: int(x.stars), v: { stringValue: x.v }, u: int(Date.now()) } } })),
      ] }, bearer()).catch(async e => {
        if (e.message !== '403' && e.message !== '404') throw e;
        return call(docs + ':commit', { writes: [
          { update: { name: name('accounts/' + who.uid), fields: { g: { mapValue: { fields: g } }, v: { mapValue: { fields: v } }, u: int(Date.now()) } }, currentDocument: got.at ? { updateTime: got.at } : { exists: false } },
          ...now.map(x => ({ update: { name: name(`saves/${who.uid}/games/${x.g.id}`), fields: { d: { stringValue: x.text }, v: { stringValue: x.v }, n: int(x.stars), t: int(t) } } })),
        ] }, bearer());
      });
      same(who);
      got.kept = g; got.saves = v; got.at = r.writeResults[0].updateTime || r.commitTime;
      for (const x of now) { base.games[x.g.id] = { v: x.v, print: x.print, stars: x.stars }; delete picks[x.g.id]; }
      put('lga-sync', base);
      if (queue.length || GAMES.some(x => best[x.id] > kept(x.id))) await new Promise(r => setTimeout(r, 450));
    }
  }
  function sync() { return busy || (busy = run().finally(() => { busy = null; })); }
  async function run() {
    const who = player, here = await snapshot();
    same(who);
    const mark = () => total + JSON.stringify(Object.entries(here).map(([id, x]) => id + x.print).sort());
    if (!Object.keys(picks).length && Date.now() - synced.at < 6e4 && synced.mark === mark()) return;
    await auth();
    let got = await pull(who.uid, bearer());
    same(who);
    got = await migrate(who, got);
    same(who);
    if (got.name) { Object.assign(player, got.name); put('lga-player', player); }
    absorb(got);
    if (!got.closed) await syncSaves(who, got, here);
    picks = {};
    if (got.show && got.show.length && window.LGABadges) {
      const saved = json('lga-showcase');
      if (!saved.custom) LGABadges.saveShowcase(got.show, true);
    }
    const remoteShow = (got.show || []).join();
    if (!got.name || got.stars !== ranked() || remoteShow !== showIds().join()) await send();
    synced = { at: Date.now(), mark: mark(), saved: !got.closed };
  }
  function enter(d, login, name) {
    token = d.idToken; until = Date.now() + (d.expiresIn - 60) * 1000;
    player = { ...name, uid: d.localId, refresh: d.refreshToken, login, user: d.displayName || login };
    put('lga-player', player); synced = { at: 0 }; asked = false;
  }
  async function create(user, password, email) {
    const login = email || user, body = { email: address(login), password, returnSecureToken: true };
    // A player who joined without an account keeps the same name and place on the leaderboard.
    if (player) { try { await auth(); body.idToken = token; } catch (e) { if (player) throw e; } }
    const d = await identity('signUp', body);
    if (player) d.localId = player.uid;
    d.displayName = user;
    if (email) { try { await identity('update', { idToken: d.idToken, displayName: user }); } catch {} }   // so other devices show it too
    enter(d, login, player ? { a: player.a, b: player.b, n: player.n } : newName());
    const visit = typeof lgaVisit === 'function' ? lgaVisit() : { source: 'direct', landing: location.pathname };
    if (typeof gtag === 'function') gtag('event', 'sign_up', { method: 'password', signup_source: visit.source, signup_landing: visit.landing, transport_type: 'beacon' });
    try { await sync(); } catch {}   // the account exists now, and the next visit tries again
  }
  async function login(name, password) {
    const d = await identity('signInWithPassword', { email: address(name), password, returnSecureToken: true });
    if (name.includes('@') && !d.displayName) { try { d.displayName = (await identity('lookup', { idToken: d.idToken })).users[0].displayName; } catch {} }
    const got = await pull(d.localId, { Authorization: 'Bearer ' + d.idToken });
    // Playing without an account until now: that entry's stars move into the account, so take it off the board.
    if (player) { try { await leave(); } catch {} }
    cloud = {};
    enter(d, name, got.name || newName());
    if (typeof gtag === 'function') gtag('event', 'login', { method: 'password', transport_type: 'beacon' });
    absorb(got);
    try { await sync(); } catch {}
    forget();
  }
  // An account made with only a username can get an email later. Firebase changes it once the player opens the link it sends there,
  // so a mistyped address never locks anybody out. It wants a fresh login for this, which is why the form asks for the password.
  async function addEmail(_, password, email) {
    const who = player, d = await identity('signInWithPassword', { email: address(who.login), password, returnSecureToken: true });
    await identity('update', { idToken: d.idToken, displayName: who.user || who.login });   // the username is about to stop being the login
    await identity('sendOobCode', { requestType: 'VERIFY_AND_CHANGE_EMAIL', idToken: d.idToken, newEmail: email });
    if (player === who) { player.mail = email; put('lga-player', player); }
  }
  // Has the player opened the link? Firebase then logs every device out, and visit() offers the login. If it didn't, just use the new email.
  async function confirmed() {
    const who = player;
    token = ''; await auth();
    const { users } = await identity('lookup', { idToken: token });
    if (player === who && users[0].email === who.mail) { player.login = who.mail; delete player.mail; put('lga-player', player); }
  }
  async function logout(clear) {
    try { await busy; } catch {}
    synced = { at: 0 };
    try { await sync(); } catch (e) { if (clear) throw e; }
    if (clear) {
      // Take the games off this browser only when the account surely holds every one of them.
      const here = await snapshot(), base = agreed(player.uid);
      if (!synced.saved || Object.keys(here).some(id => !base.games[id] || base.games[id].print !== here[id].print)) throw new Error('not saved');
      for (const g of GAMES) if (here[g.id]) await Saves.clear(g);
      try { localStorage.removeItem('lga-best'); localStorage.removeItem('lga-sync'); } catch {}
      await load(GAMES);
    }
    signedOut();
  }
  async function erase(password) {
    // Firebase only deletes an account right after a login, so this asks for the password again.
    const who = player, d = await identity('signInWithPassword', { email: address(who.login), password, returnSecureToken: true });
    try { await busy; } catch {}
    const head = { Authorization: 'Bearer ' + d.idToken };
    // A 403 on the private account doc used to look like "accounts are not published yet", and the login was deleted while the account and saves stayed behind.
    let own;
    try { own = await call(`${docs}/accounts/${who.uid}`, null, head, 'GET'); }
    catch (e) { if (e.message !== '404') throw e; own = { status: '404' }; }
    const got = await pull(who.uid, head);
    if (got.closed) throw new Error('account unreadable');
    const paths = ['players/' + who.uid];
    const saveIds = new Set(Object.keys((own.fields && own.fields.v && own.fields.v.mapValue.fields) || {}));
    try {
      const listed = await call(`${docs}/accounts/${who.uid}/games?pageSize=100`, null, head, 'GET');
      for (const doc of listed.documents || []) saveIds.add(doc.name.split('/').pop());
    } catch {}
    try {
      const listed = await call(`${docs}/players/${who.uid}/scores?pageSize=100`, null, head, 'GET');
      for (const doc of listed.documents || []) paths.push(`players/${who.uid}/scores/${doc.name.split('/').pop()}`);
    } catch {}
    if (own.status !== '404') paths.push('accounts/' + who.uid, ...[...saveIds].flatMap(id => [`saves/${who.uid}/games/${id}`, `accounts/${who.uid}/games/${id}`]));
    await call(docs + ':commit', { writes: paths.map(p => ({ delete: `projects/${cfg.projectId}/databases/(default)/documents/${p}` })) }, head);
    await identity('delete', { idToken: d.idToken });
    try { localStorage.removeItem('lga-sync'); } catch {}
    signedOut();
  }

  // ---------- leaderboards: top 25, kept for five minutes ----------
  const TOP = 25;
  const cache = {};
  const forget = () => { for (const k in cache) delete cache[k]; };
  async function top(id) {
    if (cache[id] && Date.now() - cache[id].at < 3e5) return cache[id].rows;
    const num = v => Number(v && v.integerValue) || 0;
    let rows;
    if (id === 'all') {
      const r = await call(docs + ':runQuery', { structuredQuery: { from: [{ collectionId: 'players' }], orderBy: [{ field: { fieldPath: 'stars' }, direction: 'DESCENDING' }], limit: TOP } });
      rows = r.filter(x => x.document).map(({ document: d }) => ({
        uid: d.name.split('/').pop(), a: num(d.fields.a), b: num(d.fields.b), n: num(d.fields.n), stars: num(d.fields.stars),
        show: ((d.fields.show && d.fields.show.arrayValue && d.fields.show.arrayValue.values) || []).map(v => v.stringValue).filter(Boolean).slice(0, 5),
      }));
    } else {
      try {
        const r = await call(docs + ':runQuery', { structuredQuery: {
          from: [{ collectionId: 'scores', allDescendants: true }],
          where: { fieldFilter: { field: { fieldPath: 'game' }, op: 'EQUAL', value: { stringValue: id } } },
          orderBy: [{ field: { fieldPath: 'stars' }, direction: 'DESCENDING' }],
          limit: TOP,
        } });
        rows = r.filter(x => x.document).map(({ document: d }) => ({
          uid: d.name.split('/').slice(-3)[0], a: num(d.fields.a), b: num(d.fields.b), n: num(d.fields.n), stars: num(d.fields.stars),
        }));
      } catch {
        const r = await call(docs + ':runQuery', { structuredQuery: { from: [{ collectionId: 'players' }], orderBy: [{ field: { fieldPath: 'g.' + id }, direction: 'DESCENDING' }], limit: TOP } });
        rows = r.filter(x => x.document).map(({ document: d }) => ({
          uid: d.name.split('/').pop(), a: num(d.fields.a), b: num(d.fields.b), n: num(d.fields.n),
          stars: num(d.fields.g && d.fields.g.mapValue && d.fields.g.mapValue.fields && d.fields.g.mapValue.fields[id]),
        }));
      }
    }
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
        const who = el('span', 'who-cell');
        who.append(document.createTextNode(nameOf(r)));
        if (r.show && r.show.length && window.LGABadges) {
          const row = el('span', 'row-badges');
          row.setAttribute('aria-label', 'Featured badges');
          for (const id of r.show) if (LGABadges.IDS.includes(id)) row.append(LGABadges.art(id, 22, false));
          who.append(row);
        }
        li.append(el('b', '', rank), who, el('strong', '', r.stars));
        return li;
      }));
      if (!rows.length) note.textContent = 'Nobody is on this board yet. Be the first.';
      else if (player && !rows.some(r => r.uid === player.uid)) {
        const need = rows.length < TOP ? 1 : rows[rows.length - 1].stars + 1 - mine;
        note.textContent = need > 0 ? `You have ${plural(mine)}. Earn ${need} more to get on this board.` : '';
      } else note.textContent = '';
    } catch { if (id === boardId) { list.replaceChildren(); note.textContent = "The leaderboard couldn't load. Your stars are safe in this browser."; } }
  }

  // ---------- plays: lifetime counter plus an ISO-week bucket, at most one a day from each browser ----------
  let plays = {}, weekPlays = {}, playsAt = 0;
  function isoWeek(d = new Date()) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    const week = Math.ceil((((t - yearStart) / 86400000) + 1) / 7);
    return t.getUTCFullYear() + '-W' + String(week).padStart(2, '0');
  }
  async function loadPlays() {
    if (!online || Date.now() - playsAt < 3e5) return;
    try {
      const headers = {};
      const tokenCheck = await checkToken();
      if (tokenCheck) headers['X-Firebase-AppCheck'] = tokenCheck;
      const d = await (await fetch(`${docs}/plays?pageSize=100&key=${cfg.apiKey}`, { headers })).json();
      plays = {}; weekPlays = {};
      const week = isoWeek();
      for (const x of d.documents || []) {
        const id = x.name.split('/').pop();
        plays[id] = Number(x.fields.n && x.fields.n.integerValue) || 0;
        const w = x.fields.w && x.fields.w.stringValue;
        weekPlays[id] = w === week ? (Number(x.fields.c && x.fields.c.integerValue) || 0) : 0;
      }
      playsAt = Date.now();
    } catch {}
  }
  function played(g) {
    remember(g.id);
    const today = new Date().toDateString(), days = json('lga-played');
    if (!online || g.unranked || days[g.id] === today) return;
    days[g.id] = today; put('lga-played', days);
    const week = isoWeek();
    checkToken().then(async tokenCheck => {
      const headers = { 'Content-Type': 'application/json' };
      if (tokenCheck) headers['X-Firebase-AppCheck'] = tokenCheck;
      let cur = null;
      try {
        const got = await fetch(`${docs}/plays/${g.id}?key=${cfg.apiKey}`, { headers });
        if (got.ok) cur = await got.json();
      } catch {}
      const n = cur && cur.fields && cur.fields.n ? Number(cur.fields.n.integerValue) || 0 : 0;
      const same = cur && cur.fields && cur.fields.w && cur.fields.w.stringValue === week;
      const c = same ? (Number(cur.fields.c && cur.fields.c.integerValue) || 0) : 0;
      const fields = n
        ? { n: { integerValue: String(n + 1) }, w: { stringValue: week }, c: { integerValue: String(c + 1) } }
        : { n: { integerValue: '1' }, w: { stringValue: week }, c: { integerValue: '1' } };
      return fetch(`${docs}/plays/${g.id}?key=${cfg.apiKey}`, { method: 'PATCH', keepalive: true, headers,
        body: JSON.stringify({ fields }) });
    }).catch(() => {});
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-game]'), g = a && GAMES.find(x => x.id === a.dataset.game);
    if (!g) return;
    played(g);
    if (window.LittleGuy) LittleGuy.event('game_open', { game_id: g.id });
    else if (typeof gtag === 'function') gtag('event', 'game_open', { game_id: g.id, transport_type: 'beacon' });
    // A game opened before its save has arrived would start a new one, so wait a moment for it.
    if (settling && player && player.login && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); go(g.url); }
  });
  let settling = null;
  async function go(url) {
    if (settling && player && player.login) { toast('Getting your saved games'); await Promise.race([settling, new Promise(r => setTimeout(r, 5000))]); }
    location.href = url;
  }

  // ---------- page ----------
  const star = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#star'); s.setAttribute('aria-hidden', 'true'); s.append(u); return s; };
  const pic = (src, alt = '', eager = false, featured = false) => {
    const i = el('img');
    i.src = featured ? `art/w800/${src}.webp` : `art/w400/${src}.webp`;
    i.srcset = `art/w400/${src}.webp 400w, art/w800/${src}.webp 800w, art/${src}.webp 1200w`;
    i.sizes = featured ? '(max-width: 760px) 92vw, 560px' : '(max-width: 760px) 46vw, 280px';
    i.alt = alt; i.width = 400; i.height = 300; i.decoding = 'async';
    i.loading = eager ? 'eager' : 'lazy';
    if (featured) i.fetchPriority = 'high';
    return i;
  };
  function tile(g, cls = '') {
    const wrap = el('div', 'card'), a = el('a', 'tile ' + cls), got = el('span', 'got'), featured = cls.includes('big');
    a.href = g.url; a.dataset.game = g.id;
    got.append(star(), `${best[g.id] || 0}/${MAX}`);
    a.append(pic(g.art, '', featured || cls.includes('eager'), featured), el('h3', '', g.name), got);
    if (g.scary) a.append(el('span', 'scary', 'Scary'));
    wrap.append(a, rateControl(g));
    wrap.tile = a;
    return wrap;
  }
  const votes = {}, voted = {};
  function rateControl(g) {
    const b = el('button', 'rate');
    b.type = 'button';
    b.dataset.rate = g.id;
    const n = votes[g.id] || 0;
    b.setAttribute('aria-pressed', voted[g.id] ? 'true' : 'false');
    b.setAttribute('aria-label', voted[g.id] ? `Remove thumbs-up for ${g.name}` : `Thumbs-up ${g.name}`);
    b.textContent = (voted[g.id] ? 'Liked · ' : 'Like · ') + n;
    b.disabled = !player;
    if (!player) b.title = 'Join the leaderboard to vote';
    b.onclick = e => { e.preventDefault(); e.stopPropagation(); toggleVote(g); };
    return b;
  }
  async function loadVotes(id) {
    if (!online) return;
    try {
      const headers = { 'Content-Type': 'application/json' };
      const tokenCheck = await checkToken();
      if (tokenCheck) headers['X-Firebase-AppCheck'] = tokenCheck;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 2500);
      // The parent collection has to be in the URL. Firestore ignores a parent field in the body.
      const r = await fetch(`${docs}/ratings/${encodeURIComponent(id)}:runAggregationQuery?key=${cfg.apiKey}`, { method: 'POST', headers, signal: ctrl.signal, body: JSON.stringify({
        structuredAggregationQuery: { aggregations: [{ alias: 'n', count: {} }], structuredQuery: { from: [{ collectionId: 'votes' }] } },
      }) });
      clearTimeout(timer);
      if (!r.ok) throw new Error('agg');
      const rows = await r.json();
      const n = rows && rows[0] && rows[0].result && rows[0].result.aggregateFields && rows[0].result.aggregateFields.n;
      votes[id] = Number(n && (n.integerValue || n.doubleValue)) || 0;
    } catch {
      try {
        const headers = {};
        const tokenCheck = await checkToken();
        if (tokenCheck) headers['X-Firebase-AppCheck'] = tokenCheck;
        const listed = await (await fetch(`${docs}/ratings/${id}/votes?pageSize=100&key=${cfg.apiKey}`, { headers })).json();
        votes[id] = (listed.documents || []).length;
      } catch { votes[id] = votes[id] || 0; }
    }
    if (player) {
      try {
        await auth();
        const got = await call(`${docs}/ratings/${id}/votes/${player.uid}`, null, bearer(), 'GET');
        voted[id] = !!(got && got.fields);
      } catch { voted[id] = false; }
    }
  }
  async function toggleVote(g) {
    if (!player) { toast('Join the leaderboard to vote.'); return; }
    try {
      await auth();
      if (voted[g.id]) {
        await call(`${docs}/ratings/${g.id}/votes/${player.uid}`, null, bearer(), 'DELETE');
        voted[g.id] = false; votes[g.id] = Math.max(0, (votes[g.id] || 1) - 1);
      } else {
        await call(`${docs}/ratings/${g.id}/votes/${player.uid}?currentDocument.exists=false`, { fields: { v: { integerValue: '1' } } }, bearer(), 'PATCH');
        voted[g.id] = true; votes[g.id] = (votes[g.id] || 0) + 1;
      }
      if (window.LittleGuy) LittleGuy.event('rate_game', { game_id: g.id, vote: voted[g.id] ? 1 : 0 });
      else if (typeof gtag === 'function') gtag('event', 'rate_game', { game_id: g.id, vote: voted[g.id] ? 1 : 0, transport_type: 'beacon' });
      document.querySelectorAll(`button[data-rate="${g.id}"]`).forEach(b => {
        b.setAttribute('aria-pressed', voted[g.id] ? 'true' : 'false');
        b.textContent = (voted[g.id] ? 'Liked · ' : 'Like · ') + (votes[g.id] || 0);
      });
    } catch { toast("The vote didn't go through. Try again in a moment."); }
  }
  const votesLoaded = {};
  function refreshRates() {
    const ids = [...new Set([...document.querySelectorAll('button[data-rate]')].map(b => b.dataset.rate))].filter(id => !votesLoaded[id]).slice(0, 8);
    ids.forEach(id => { votesLoaded[id] = 1; });
    Promise.all(ids.map(loadVotes)).then(() => {
      document.querySelectorAll('button[data-rate]').forEach(b => {
        const id = b.dataset.rate, g = GAMES.find(x => x.id === id);
        if (!g) return;
        b.disabled = !player;
        b.setAttribute('aria-pressed', voted[id] ? 'true' : 'false');
        b.textContent = (voted[id] ? 'Liked · ' : 'Like · ') + (votes[id] || 0);
      });
    });
  }
  const ROW = 4;
  function remember(id) {
    const recent = json('lga-recent');
    const list = Array.isArray(recent.ids) ? recent.ids.filter(x => x !== id) : [];
    list.unshift(id);
    put('lga-recent', { ids: list.slice(0, 8) });
  }
  function popular() {
    const rows = shown().filter(g => plays[g.id] > 0).sort((a, b) => plays[b.id] - plays[a.id]).slice(0, ROW);
    $('top').replaceChildren(...rows.map((g, i) => { const t = tile(g); t.tile.append(el('b', 'rank', i + 1)); return t; }));
    $('popular').hidden = rows.length < ROW || !!$('q').value.trim();
    weekRow();
  }
  function weekRow() {
    const box = $('week'), grid = $('week-top');
    if (!box || !grid) return;
    const rows = shown().filter(g => weekPlays[g.id] > 0).sort((a, b) => weekPlays[b.id] - weekPlays[a.id]).slice(0, ROW);
    grid.replaceChildren(...rows.map((g, i) => { const t = tile(g); t.tile.append(el('b', 'rank', i + 1)); return t; }));
    box.hidden = rows.length < 1 || !!$('q').value.trim();
  }
  function continueRow() {
    const box = $('continue'), grid = $('continue-top');
    if (!box || !grid) return;
    const ids = (json('lga-recent').ids || []).filter(id => KNOWN.has(id));
    const rows = ids.map(id => shown().find(g => g.id === id)).filter(Boolean).slice(0, ROW);
    grid.replaceChildren(...rows.map(g => tile(g, 'eager')));
    box.hidden = !rows.length || !!$('q').value.trim();
  }
  function dayFeatured() {
    const pool = shown();
    if (!pool.length) return GAMES[0];
    const key = new Date().toISOString().slice(0, 10);
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
    return pool[(h >>> 0) % pool.length];
  }
  function preloadFeatured(g) {
    if (!g) return;
    const href = 'art/w800/' + g.art + '.webp';
    if ([...document.querySelectorAll('link[rel="preload"][as="image"]')].some(l => l.getAttribute('href') === href)) return;
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = href;
    link.setAttribute('imagesrcset', 'art/w400/' + g.art + '.webp 400w, art/w800/' + g.art + '.webp 800w, art/' + g.art + '.webp 1200w');
    link.setAttribute('imagesizes', '(max-width: 760px) 92vw, 560px');
    document.head.append(link);
  }

  // Every word typed must start a word in the game's name or its `find` list.
  const words = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'\u2019]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
  function search() {
    const text = $('q').value.trim(), want = words(text);
    const hits = want.length ? shown().filter(g => { const has = words(`${g.name} ${g.find} ${CATS[g.cat] || ''}`); return want.every(w => has.some(h => h.startsWith(w))); }) : [];
    $('results').replaceChildren(...hits.map(g => tile(g)));
    $('results').hidden = !hits.length;
    $('found').textContent = !text ? '' : hits.length ? `${hits.length} ${hits.length === 1 ? 'game' : 'games'} found` : `No games match "${text}". Try one of these.`;
    $('lead').hidden = !!text; $('all').hidden = !!hits.length;
    popular(); continueRow();
    const extras = ['continue', 'week', 'challenge', 'badges-home'];
    for (const id of extras) if ($(id) && text) $(id).hidden = true;
    return hits;
  }
  $('q').oninput = search;
  $('q').onkeydown = e => { if (e.key === 'Escape') { $('q').value = ''; search(); } };
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    e.preventDefault();
    $('q').focus();
  });
  $('find').onsubmit = e => {
    e.preventDefault();
    const hits = search();
    if (hits.length === 1) { played(hits[0]); go(hits[0].url); } else $('q').blur();
  };

  function draw() {
    $('mine').textContent = `${total} / ${GAMES.length * MAX}`;
    $('pill').textContent = total;
    $('pillname').textContent = player ? nameOf(player) : total === 1 ? 'star' : 'stars';
    document.querySelector('.pill').setAttribute('aria-label', `${total} ${total === 1 ? 'star' : 'stars'}, your stars and the leaderboard`);
    $('who').textContent = player ? nameOf(player) : 'Your stars';
    const account = !!(player && player.login);
    $('login').textContent = !account ? '' : `Logged in as ${player.user || player.login}.` + (player.mail ? ` To finish adding ${player.mail}, open the link we sent there. No message? Check your spam folder and the spelling. An email that already has an account won't get one.` : '');
    $('addmail').hidden = !account || player.login.includes('@'); $('addmail').textContent = account && player.mail ? 'Send the link again' : 'Add an email';
    $('join').textContent = player ? 'Change name' : 'Join without an account';
    $('acts').hidden = !online; $('leave').hidden = !player || account;
    $('signup').hidden = $('signin').hidden = account; $('enter').hidden = account || !online;
    $('signout').hidden = $('erase').hidden = !account;
    $('settle').hidden = !account || !Object.keys(clashes).length;
    const cats = Object.entries({ ...CATS, more: 'More games' }).map(([id, name]) => ({ id, name, games: shown().filter(g => (CATS[g.cat] ? g.cat : 'more') === id) })).filter(c => c.games.length);
    const dice = el('button', 'dice');
    dice.type = 'button';
    dice.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(-10 50 50)"><rect x="14" y="14" width="72" height="72" rx="16" fill="#fff" stroke="#14233f" stroke-width="6"/><path d="M20 72q30 12 60-4v6q0 9-9 9H29q-9 0-9-9z" fill="#dfe6f3"/><g fill="#b3202c"><circle cx="34" cy="34" r="7"/><circle cx="66" cy="34" r="7"/><circle cx="50" cy="50" r="7"/><circle cx="34" cy="66" r="7"/><circle cx="66" cy="66" r="7"/></g></g></svg>Surprise me';
    dice.onclick = () => { const safe = shown().filter(g => !g.scary), g = safe[pick(safe.length)]; played(g); go(g.url); };
    $('jump').replaceChildren(...cats.map(c => { const a = el('a', '', c.name); a.href = '#cat-' + c.id; return a; }), dice);
    $('cats').replaceChildren(...cats.map(c => {
      const s = el('section'), h = el('h2', '', c.name), grid = el('div', 'grid');
      s.id = 'cat-' + c.id; h.id = 't-' + c.id; s.setAttribute('aria-labelledby', h.id);
      grid.append(...c.games.map(g => tile(g))); s.append(h, grid);
      return s;
    }));
    const pool = shown();
    const star1 = dayFeatured() || pool.find(g => g.featured) || pool[0] || GAMES[0];
    preloadFeatured(star1);
    const big = tile(star1, 'big');
    big.tile.append(el('span', 'play', 'Play'));
    $('featured').replaceChildren(big);
    const featTitle = $('t-featured');
    if (featTitle) featTitle.textContent = 'Featured game of the day';
    $('new').replaceChildren(...pool.filter(g => g !== star1).sort((a, b) => b.added.localeCompare(a.added)).slice(0, ROW).map(g => tile(g, 'eager')));
    continueRow();
    paintReturn();
    $('alldev').setAttribute('aria-pressed', phoneOnly ? 'false' : 'true');
    $('phonedev').setAttribute('aria-pressed', phoneOnly ? 'true' : 'false');
    $('counts').hidden = !online;
    search();
  }
  $('which').append(new Option('All games', 'all'), ...RANKED.map(g => new Option(g.name, g.id)));
  $('which').onchange = e => { boardId = e.target.value; $('rows').replaceChildren(); board(); };
  $('alldev').onclick = () => { phoneOnly = false; draw(); if (typeof gtag === 'function') gtag('event', 'category_filter', { filter: 'all' }); };
  $('phonedev').onclick = () => { phoneOnly = true; draw(); if (typeof gtag === 'function') gtag('event', 'category_filter', { filter: 'phone' }); };
  $('jump').addEventListener('click', e => {
    const a = e.target.closest('a[href^="#cat-"]');
    if (a && typeof gtag === 'function') gtag('event', 'category_filter', { filter: a.getAttribute('href').slice(5) });
  });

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

  // One form for all five: make an account, log in, add an email, reset the password, delete the account.
  const FORMS = {
    create: { title: 'Create an account', text: 'Keep your stars and saved games on any computer, phone or tablet. What you played in this browser goes into your account. Your username is private: other players see a name like Brave Otter 12.', go: 'Create account', swap: 'I already have an account', other: 'login', run: create, done: () => `Welcome! Other players will see you as ${nameOf(player)}.` },
    login: { title: 'Log in', text: 'Your stars and saved games come with you. What you played in this browser goes into your account.', go: 'Log in', swap: 'I need an account', other: 'create', run: login, done: () => `Welcome back, ${nameOf(player)}!` },
    email: { title: 'Add an email', text: "We'll send a link to this address. Once you open it, you log in with the email instead of your username, on every device.", go: 'Send link', run: addEmail, done: () => `Open the link we sent to ${player ? player.mail : 'your email'}.` },
    forgot: { title: 'Reset your password', text: "Type the email you added to your account and we'll send you a link. An account without an email can't be reset.", go: 'Send link', swap: 'Back to log in', other: 'login', run: email => identity('sendOobCode', { requestType: 'PASSWORD_RESET', email }), done: () => 'If that email has an account, a link is on its way. Check your spam folder too.' },
    erase: { title: 'Delete your account?', text: 'This removes your username, player name, stars and saved games from our database for good. Games saved in this browser stay here. Type your password to go ahead.', go: 'Delete account', run: (_, password) => erase(password), done: () => 'Your account is deleted.' },
  };
  const TROUBLE = {
    EMAIL_EXISTS: 'That username is taken. Try another one.',
    INVALID_LOGIN_CREDENTIALS: "That login and password don't match. If you added an email, log in with it instead of your username.",
    INVALID_EMAIL: "That email doesn't look right. Check it and try again.",
    TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many tries. Wait a few minutes and try again.',
    USER_DISABLED: 'This account is switched off.',
    OPERATION_NOT_ALLOWED: "Accounts aren't open yet. Your stars are safe in this browser.",
  };
  TROUBLE.INVALID_NEW_EMAIL = TROUBLE.INVALID_EMAIL;
  TROUBLE.EMAIL_NOT_FOUND = TROUBLE.INVALID_PASSWORD = TROUBLE.INVALID_LOGIN_CREDENTIALS;
  TROUBLE.PASSWORD_LOGIN_DISABLED = TROUBLE.OPERATION_NOT_ALLOWED;
  let mode = 'create';
  function form(next) {
    mode = next;
    const f = FORMS[mode], user = $('user'), pass = $('pass'), fresh = mode === 'create', forgot = mode === 'forgot', adding = mode === 'email', own = adding || mode === 'erase', mail = $('mail');
    $('acct-title').textContent = f.title; $('acct-text').textContent = f.text; $('go').textContent = f.go;
    $('swap').hidden = !f.swap; $('swap').textContent = f.swap || '';
    $('user-hint').hidden = $('pass-hint').hidden = !fresh; $('pass-warn').hidden = !fresh; $('mail-part').hidden = mail.disabled = !fresh && !adding;
    mail.required = adding; $('mail-label').textContent = adding ? 'Email' : 'Email (optional)'; if (adding) mail.value = player.mail || '';
    $('pass-part').hidden = pass.disabled = forgot; $('forgot').hidden = mode !== 'login';
    $('user-label').textContent = fresh ? 'Username' : forgot ? 'Email' : own ? 'Your login' : 'Username or email';
    user.type = forgot ? 'email' : 'text'; user.maxLength = fresh ? 20 : 100;
    if (fresh) { user.pattern = '\\s*[A-Za-z0-9_]{3,20}\\s*'; user.title = '3 to 20 letters, numbers or _'; } else { user.removeAttribute('pattern'); user.title = ''; }
    // Carry over what was typed, unless it doesn't fit the next form.
    if (fresh && /\W/.test(user.value.trim()) || forgot && !user.value.includes('@')) user.value = '';
    user.readOnly = own; if (user.readOnly) user.value = player.login;
    // Only new passwords have to be long: an old one must always be accepted here.
    pass.minLength = fresh ? 8 : 0; pass.autocomplete = fresh ? 'new-password' : 'current-password';
    pass.value = ''; pass.type = 'password'; $('peek').checked = false; $('acct-oops').textContent = '';
    if (!$('acct').open) $('acct').showModal();
    (!forgot && user.value ? pass : user).focus();
  }
  $('enter').onclick = $('signin').onclick = () => form('login');
  $('signup').onclick = () => form('create');
  $('erase').onclick = () => form('erase');
  $('addmail').onclick = () => form('email');
  $('forgot').onclick = () => form('forgot');
  $('swap').onclick = () => form(FORMS[mode].other);
  $('peek').onchange = e => { $('pass').type = e.target.checked ? 'text' : 'password'; };
  $('acct-close').onclick = () => $('acct').close();
  $('acct').onclose = () => { $('pass').value = ''; };
  $('acct-form').onsubmit = async e => {
    e.preventDefault();
    if ($('go').disabled) return;
    const f = FORMS[mode], name = $('user').value.trim().toLowerCase(), password = $('pass').value, email = $('mail').value.trim().toLowerCase();
    $('acct-oops').textContent = ''; $('go').disabled = $('swap').disabled = true;
    try { await f.run(name, password, email); $('user').value = $('mail').value = ''; $('acct').close(); draw(); board(); toast(f.done()); settle(); }
    catch (err) { $('acct-oops').textContent = (err.code === 'EMAIL_EXISTS' && email ? 'That email already has an account. Log in, or reset its password from there.' : TROUBLE[err.code]) || "That didn't go through. Check your connection and try again."; }
    $('go').disabled = $('swap').disabled = false;
  };
  $('signout').onclick = () => { $('bye-clear').checked = false; $('bye-oops').textContent = ''; $('bye').showModal(); };
  $('bye-close').onclick = () => $('bye').close();
  $('bye-go').onclick = async () => {
    $('bye-go').disabled = true; $('bye-oops').textContent = '';
    try { await logout($('bye-clear').checked); $('bye').close(); draw(); board(); toast('You are logged out.'); }
    catch { $('bye-oops').textContent = "Some games aren't in your account yet, so nothing was removed. Try again in a moment, or log out without removing them."; draw(); }
    $('bye-go').disabled = false;
  };

  // ---------- two saves of the same game: the player picks one ----------
  function settle(again) {
    const list = Object.values(clashes);
    if (!list.length || asked && !again || document.querySelector('dialog[open]')) return;
    asked = true;
    $('two-oops').textContent = '';
    $('two-list').replaceChildren(...list.map(c => {
      const box = el('fieldset');
      const way = (side, name, more, on) => { const l = el('label', 'check'), i = el('input'); i.type = 'radio'; i.name = c.g.id; i.value = side; i.required = true; i.checked = on; l.append(i, el('span', '', `${name}: ${more}`)); return l; };
      const day = c.t ? ', saved ' + new Date(c.t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
      box.append(el('legend', '', c.g.name), way('here', 'This device', plural(c.here), c.here > c.there), way('there', 'Your account', plural(c.there) + day, c.there > c.here));
      return box;
    }));
    $('two').showModal();
  }
  $('settle').onclick = () => settle(true);
  $('two-close').onclick = () => $('two').close();
  $('two-form').onsubmit = async e => {
    e.preventDefault();
    if ($('two-go').disabled) return;
    $('two-go').disabled = true; $('two-oops').textContent = '';
    const chosen = {};
    for (const [id, side] of new FormData(e.target)) if (clashes[id]) chosen[id] = { v: clashes[id].v, print: clashes[id].print, side };
    try { try { await busy; } catch {} picks = chosen; await sync(); $('two').close(); draw(); board(); toast('Your saved games are up to date.'); }
    catch { $('two-oops').textContent = "That didn't go through. Check your connection and try again."; }
    $('two-go').disabled = false;
  };

  // Runs at load, and again whenever the player comes back from a game.
  function refresh() { const p = visit().finally(() => { if (settling === p) settling = null; }); settling = p; }
  async function visit() {
    // Draw the grid from what this browser already knows, then fill in saves.
    count(); draw();
    // Some saves take a moment to read. Never hold the page up for more than a second.
    await load(GAMES);
    // Another tab may have logged in or out since.
    const now = json('lga-player');
    if ((now.uid || '') !== (player ? player.uid : '')) { player = now.uid ? now : null; token = ''; cloud = json('lga-cloud'); synced = { at: 0 }; clashes = {}; picks = {}; }
    else if (player && (now.login !== player.login || now.refresh !== player.refresh)) { player = now; token = ''; }
    count(); draw();
    loadPlays().then(popular);
    setTimeout(refreshRates, 1200);
    if (online && player && player.mail) { try { await confirmed(); } catch {} }
    if (online && player && player.login) { try { await sync(); } catch {} draw(); settle(); }
    else if (online && player && Number(read('lga-sent')) !== ranked()) { try { await send(); } catch {} }
    if (moved && !player) {
      draw();
      if (!document.querySelector('dialog[open]')) { $('user').value = moved; form('login'); $('acct-text').textContent = 'You were logged out. If you opened the link in your email, log in with that email now. Your password is the same.'; }
    }
    moved = '';
    board();
  }
  let badgeSpec = null, seenBadges = json('lga-badges');
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function badgeOn(badge) {
    if (badge.kind === 'stars-total') return GAMES.reduce((n, g) => n + (best[g.id] || 0), 0) >= badge.stars;
    if (badge.kind === 'games-played') return GAMES.filter(g => best[g.id] > 0).length >= badge.games;
    if (badge.kind === 'categories-played') return new Set(GAMES.filter(g => best[g.id] > 0).map(g => g.cat)).size >= badge.categories;
    if (badge.kind === 'perfect-game') return GAMES.some(g => (best[g.id] || 0) >= badge.stars);
    if (badge.kind === 'category-stars') {
      const hit = GAMES.filter(g => g.cat === badge.category && best[g.id] > 0);
      return hit.length >= badge.games && hit.reduce((n, g) => n + best[g.id], 0) >= badge.stars;
    }
    return false;
  }
  function weeklyChallenge() {
    if (!badgeSpec) return [];
    const week = isoWeek();
    let h = hash(week);
    const pool = GAMES.filter(g => !g.scary);
    const picks = [];
    while (picks.length < badgeSpec.weekly.games && pool.length) {
      h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
      picks.push(pool.splice(h % pool.length, 1)[0]);
    }
    return picks.map((g, i) => ({ game: g, goal: badgeSpec.weekly.goals[i] || 5, have: best[g.id] || 0 }));
  }
  function paintReturn() {
    if (!badgeSpec) return;
    const week = weeklyChallenge();
    if (window.LGABadges) {
      LGABadges.catalog = badgeSpec.badges || [];
      LGABadges.noteWeekly(week);
    }
    const stars = id => best[id] || 0;
    const earnedIds = window.LGABadges ? LGABadges.earnedIds(stars, GAMES) : (badgeSpec.badges || []).filter(badgeOn).map(b => b.id);
    const badges = badgeSpec.badges || [];
    const home = $('badge-list-home');
    if (home) home.replaceChildren(...badges.map(b => window.LGABadges ? LGABadges.card(b, earnedIds.includes(b.id), 48) : (() => {
      const li = el('li', earnedIds.includes(b.id) ? 'got-badge' : '');
      li.append(el('strong', '', b.title), document.createTextNode(' — ' + b.detail));
      return li;
    })()));
    const profile = $('badge-profile');
    if (profile) profile.textContent = earnedIds.length ? `${earnedIds.length} badge${earnedIds.length === 1 ? '' : 's'} earned` : 'No badges yet';
    const shelf = $('showcase-home');
    if (shelf && window.LGABadges) LGABadges.paintShowcase(shelf, earnedIds, true, () => { paintReturn(); if (player) send().catch(() => {}); });
    const list = $('challenge-list');
    if (list) list.replaceChildren(...week.map(row => {
      const li = el('li', row.have >= row.goal ? 'got-badge' : '');
      const a = el('a', '', row.game.name); a.href = row.game.url; a.dataset.game = row.game.id;
      li.append(a, document.createTextNode(` · ${Math.min(row.have, row.goal)} / ${row.goal} stars`));
      return li;
    }));
    const done = week.filter(r => r.have >= r.goal).length;
    const note = $('challenge-note');
    if (note) note.textContent = week.length ? `${done} of ${week.length} games reached this week's star goal.` : '';
    const announce = Object.keys(seenBadges).length > 0;
    if (window.LGABadges) LGABadges.stamp(earnedIds);
    for (const id of earnedIds) {
      if (!seenBadges[id]) {
        seenBadges[id] = 1;
        const badge = badges.find(b => b.id === id);
        if (announce && badge) toast('Badge earned: ' + badge.title, id);
        if (window.LittleGuy) LittleGuy.event('badge_earned', { badge_id: id, game_id: 'arcade' });
        else if (typeof gtag === 'function') gtag('event', 'badge_earned', { badge_id: id, game_id: 'arcade', transport_type: 'beacon' });
      }
    }
    put('lga-badges', seenBadges);
    const prev = Number(read('lga-challenge-' + isoWeek()) || 0);
    if (done !== prev) {
      try { localStorage.setItem('lga-challenge-' + isoWeek(), String(done)); } catch {}
      if (window.LittleGuy) LittleGuy.event('challenge_progress', { week: isoWeek(), done, game_id: 'arcade' });
      else if (typeof gtag === 'function') gtag('event', 'challenge_progress', { week: isoWeek(), done, game_id: 'arcade', transport_type: 'beacon' });
    }
  }
  const badgesReady = window.LGABadges ? LGABadges.ready() : fetch('badges.json').then(r => r.json());
  badgesReady.then(d => { badgeSpec = Array.isArray(d) ? { badges: d, weekly: LGABadges.weekly } : d; paintReturn(); }).catch(() => {});

  function installUi() {
    const btn = $('install'), hint = $('ios-hint');
    if (!btn) return;
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (standalone) { btn.hidden = true; if (hint) hint.hidden = true; return; }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (ios && hint) hint.hidden = false;
    let promptEvent = null;
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptEvent = e; btn.hidden = false; });
    btn.onclick = async () => {
      if (!promptEvent) { if (hint) hint.hidden = false; return; }
      promptEvent.prompt();
      await promptEvent.userChoice.catch(() => {});
      promptEvent = null; btn.hidden = true;
    };
    if (!ios) btn.hidden = false;
  }
  if ('serviceWorker' in navigator) {
    addEventListener('load', () => { navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {}); });
  }
  installUi();

  refresh();
  addEventListener('pageshow', e => { if (e.persisted) refresh(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
}
