// Little Guy Arcade starter kit. No dependencies. Include from /games/kit/littleguy.js
// Works on this site and on the other jvea03.github.io game repos (same origin).
(() => {
  if (window.LittleGuy) return;
  const MAX = 30;
  const RETIRED = new Set(['doodle', 'keycap', 'picnic', 'mahjong', 'sudoku', 'snack']);
  const ID_RE = /^[a-z][a-z0-9-]{1,31}$/;
  const PREF = 'lga-kit';
  const BEST = 'lga-best';
  const CLOUD = 'lga-cloud';
  const PLAYER = 'lga-player';
  const cfg = () => window.ARCADE || {};
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const json = k => { try { return JSON.parse(read(k)) || {}; } catch { return {}; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const clamp = n => Math.max(0, Math.min(MAX, Math.floor(n) || 0));
  const folder = () => (location.pathname.split('/').filter(Boolean)[0] || '');
  const prefs = () => ({ mute: false, paused: false, ...json(PREF) });
  const savePrefs = p => put(PREF, p);

  function gameIdFromPage() {
    const meta = document.querySelector('meta[name="lga-game"]');
    if (meta && ID_RE.test(meta.content)) return meta.content;
    const path = folder();
    const list = window.GAMES || [];
    const hit = list.find(g => g.url === '/' + path + '/');
    return hit ? hit.id : '';
  }

  function event(name, params) {
    const id = (params && params.game_id) || gameIdFromPage();
    const payload = { game_id: id, transport_type: 'beacon', ...(params || {}) };
    if (typeof gtag === 'function') gtag('event', name, payload);
    else {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push(['event', name, payload]);
    }
  }

  function loadAnalytics() {
    if (window.gtag || document.querySelector('script[src*="analytics.js"]')) return;
    const s = document.createElement('script');
    s.src = '/games/analytics.js';
    s.defer = true;
    document.head.appendChild(s);
  }

  const started = Date.now();
  let opened = false;
  function openGame(id) {
    if (opened) return;
    opened = true;
    event('game_open', { game_id: id || gameIdFromPage() });
  }

  function starsLocal(id) {
    const best = json(BEST), cloud = json(CLOUD);
    return Math.max(clamp(best[id]), clamp(cloud[id]));
  }

  function saveStars(id, n) {
    if (!ID_RE.test(id) || RETIRED.has(id)) return starsLocal(id);
    n = clamp(n);
    const best = json(BEST);
    const prev = clamp(best[id]);
    if (n > prev) {
      best[id] = n;
      put(BEST, best);
      event('game_stars', { game_id: id, stars: n, value: n });
      if (n >= MAX) event('game_complete', { game_id: id, stars: n });
    }
    cloudPush(id, Math.max(n, prev)).catch(() => {});
    return Math.max(n, prev, starsLocal(id));
  }

  function loadStars(id) {
    return starsLocal(id);
  }

  function saveProgress(id, data) {
    if (!ID_RE.test(id)) return;
    try { localStorage.setItem('lga-progress-' + id, JSON.stringify(data)); } catch {}
  }
  function loadProgress(id) {
    try { return JSON.parse(localStorage.getItem('lga-progress-' + id)); } catch { return null; }
  }

  function mute(on) {
    const p = prefs();
    if (typeof on === 'boolean') { p.mute = on; savePrefs(p); }
    document.documentElement.classList.toggle('lga-muted', !!p.mute);
    event('game_mute', { mute: p.mute ? 1 : 0 });
    return !!p.mute;
  }
  function pause(on) {
    const p = prefs();
    if (typeof on === 'boolean') { p.paused = on; savePrefs(p); }
    event(p.paused ? 'game_pause' : 'game_resume', {});
    return !!p.paused;
  }

  function backLink(text) {
    const a = document.createElement('a');
    a.href = '/games/';
    a.className = 'lga-back';
    a.textContent = text || 'Back to the arcade';
    return a;
  }
  function ensureBackLink() {
    if (document.querySelector('a[href="/games/"], a[href="https://jvea03.github.io/games/"], a.lga-back')) return;
    const a = backLink();
    a.style.cssText = 'position:fixed;z-index:40;left:max(8px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));padding:8px 12px;border-radius:10px;background:#14233f;color:#fff;font:700 14px/1.2 system-ui,sans-serif;text-decoration:none';
    document.body.appendChild(a);
  }

  // ----- cloud: same REST style as arcade.js, tolerant of old rules -----
  let token = '', until = 0;
  const docsBase = () => {
    const c = cfg();
    const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    const emu = c.emulator || (local && new URLSearchParams(location.search).get('emulator') === '1');
    if (emu) return `http://${c.storeHost || c.emulatorHost || '127.0.0.1'}:${c.emulatorPort || 8080}/v1/projects/${c.projectId}/databases/(default)/documents`;
    return `https://firestore.googleapis.com/v1/projects/${c.projectId}/databases/(default)/documents`;
  };
  function loadScript(src) {
    return new Promise((ok, no) => {
      if ([...document.scripts].some(s => s.src.includes(src.replace(/^\//, '')) || s.getAttribute('src') === src)) return ok();
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    });
  }
  async function ensureNet() {
    if (!cfg().apiKey) await loadScript('/games/config.js').catch(() => {});
    if (!window.LGAAppCheck) await loadScript('/games/appcheck.js').catch(() => {});
  }
  async function checkedFetch(url, opts = {}) {
    await ensureNet();
    if (window.LGAAppCheck) return LGAAppCheck.fetch(url, opts);
    return fetch(url, opts);
  }
  async function auth() {
    const player = json(PLAYER);
    if (!player.uid || !player.refresh || !cfg().apiKey) return null;
    if (token && Date.now() < until) return player;
    const c = cfg();
    const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    const emu = c.emulator || (local && new URLSearchParams(location.search).get('emulator') === '1');
    const tok = emu ? `http://${c.authHost || '127.0.0.1:9099'}/securetoken.googleapis.com` : 'https://securetoken.googleapis.com';
    const r = await checkedFetch(`${tok}/v1/token?key=${c.apiKey}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ grant_type: 'refresh_token', refresh_token: player.refresh }),
    });
    if (!r.ok) return null;
    const d = await r.json();
    token = d.id_token; until = Date.now() + (d.expires_in - 60) * 1000;
    player.refresh = d.refresh_token; put(PLAYER, player);
    return player;
  }
  const int = v => ({ integerValue: String(v) });
  async function cloudPush(id, stars) {
    await ensureNet();
    const c = cfg();
    if (!c.projectId || !c.apiKey || RETIRED.has(id)) return;
    const player = await auth();
    if (!player) return;
    const body = { fields: { game: { stringValue: id }, stars: int(clamp(stars)), a: int(player.a || 0), b: int(player.b || 0), n: int(player.n || 10), u: int(Date.now()) } };
    const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token };
    const url = `${docsBase()}/players/${player.uid}/scores/${id}`;
    const r = await checkedFetch(url, { method: 'PATCH', headers, body: JSON.stringify(body) });
    if (r.ok) return;
    // Old rules have no scores collection. Leave the arcade page to post the legacy map.
  }

  async function leaderboard(id, limit = 25) {
    await ensureNet();
    const c = cfg();
    if (!c.projectId) return [];
    const run = async query => {
      const r = await checkedFetch(docsBase() + ':runQuery', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredQuery: query }) });
      if (!r.ok) throw new Error(r.status);
      return r.json();
    };
    const num = v => Number(v && v.integerValue) || 0;
    try {
      if (!id || id === 'all') {
        const rows = await run({ from: [{ collectionId: 'players' }], orderBy: [{ field: { fieldPath: 'stars' }, direction: 'DESCENDING' }], limit });
        return rows.filter(x => x.document).map(({ document: d }) => ({
          uid: d.name.split('/').pop(), a: num(d.fields.a), b: num(d.fields.b), n: num(d.fields.n), stars: num(d.fields.stars),
        }));
      }
      const rows = await run({
        from: [{ collectionId: 'scores', allDescendants: true }],
        where: { fieldFilter: { field: { fieldPath: 'game' }, op: 'EQUAL', value: { stringValue: id } } },
        orderBy: [{ field: { fieldPath: 'stars' }, direction: 'DESCENDING' }],
        limit,
      });
      return rows.filter(x => x.document).map(({ document: d }) => ({
        uid: d.name.split('/').slice(-3)[0], a: num(d.fields.a), b: num(d.fields.b), n: num(d.fields.n), stars: num(d.fields.stars),
      }));
    } catch {
      // Old rules: per-game boards still live on the player map.
      if (!id || id === 'all') return [];
      const rows = await run({ from: [{ collectionId: 'players' }], orderBy: [{ field: { fieldPath: 'g.' + id }, direction: 'DESCENDING' }], limit });
      return rows.filter(x => x.document).map(({ document: d }) => ({
        uid: d.name.split('/').pop(), a: num(d.fields.a), b: num(d.fields.b), n: num(d.fields.n),
        stars: num(d.fields.g && d.fields.g.mapValue && d.fields.g.mapValue.fields && d.fields.g.mapValue.fields[id]),
      }));
    }
  }

  async function submitScore(id, stars) {
    saveStars(id, stars);
    await cloudPush(id, stars);
  }

  function reportTime() {
    const id = gameIdFromPage();
    if (!id) return;
    const seconds = Math.max(1, Math.round((Date.now() - started) / 1000));
    event('game_time', { game_id: id, seconds, value: seconds });
    const n = starsLocal(id);
    if (n) event('game_stars', { game_id: id, stars: n, value: n });
  }

  function boot() {
    loadAnalytics();
    const id = gameIdFromPage();
    if (!id || location.pathname.startsWith('/games')) return;
    openGame(id);
    mute();
    if (document.body) ensureBackLink();
    else addEventListener('DOMContentLoaded', ensureBackLink);
    addEventListener('pagehide', reportTime);
    document.addEventListener('visibilitychange', () => { if (document.hidden) reportTime(); });
    // Existing games keep writing their own localStorage saves. When the tab hides, copy stars the arcade already counted.
    addEventListener('storage', e => { if (e.key === BEST) { /* arcade owns the total */ } });
  }

  const api = {
    MAX, RETIRED, ID_RE,
    gameId: gameIdFromPage,
    saveStars, loadStars, saveProgress, loadProgress,
    submitScore, leaderboard,
    mute, pause, prefs,
    backLink, event, openGame,
    retired: id => RETIRED.has(id),
  };
  window.LittleGuy = api;
  // Back-compat names some games or tools may already look for.
  window.LGA = window.LGA || api;
  window.Arcade = window.Arcade || api;

  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot);
  else boot();
})();
