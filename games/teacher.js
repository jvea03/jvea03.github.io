// Shared Teacher Pack client. Games and the For teachers page load this file.
// Entitlements live in Firestore at entitlements/{uid}. Clients may read their own document and never write it.
(() => {
  const PACK = () => window.TEACHER_PACK || { checkoutUrl: '', priceLabel: 'Price coming soon', productName: 'Teacher Pack' };
  const cfg = () => window.ARCADE || {};
  const KEY = 'lga-player';
  const CLASS = id => 'lga-class-' + id;
  const RESULTS = id => 'lga-class-results-' + id;
  const json = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const localHost = () => /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const params = () => new URLSearchParams(location.search);

  function mockOn() {
    if (!localHost()) return false;
    if (params().get('teacherMock') === '1') { try { sessionStorage.setItem('lga-teacher-mock', '1'); } catch {} return true; }
    try { return sessionStorage.getItem('lga-teacher-mock') === '1' || localStorage.getItem('lga-teacher-mock') === '1'; } catch { return false; }
  }

  function player() { const p = json(KEY, null); return p && p.uid && p.login ? p : null; }

  function loadScript(src) {
    return new Promise((ok, no) => {
      if ([...document.scripts].some(s => (s.getAttribute('src') || '').includes(src.replace(/^\//, '')))) return ok();
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    });
  }
  async function checkedFetch(url, opts = {}) {
    if (!window.LGAAppCheck) await loadScript('/games/appcheck.js').catch(() => {});
    if (window.LGAAppCheck) return LGAAppCheck.fetch(url, opts);
    return fetch(url, opts);
  }

  async function refreshToken(who) {
    const c = cfg();
    if (!c.apiKey || !who || !who.refresh) throw new Error('offline');
    const r = await checkedFetch(`https://securetoken.googleapis.com/v1/token?key=${c.apiKey}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ grant_type: 'refresh_token', refresh_token: who.refresh }),
    });
    const d = await r.json();
    if (!r.ok) throw new Error((d.error && d.error.message) || r.status);
    who.refresh = d.refresh_token; put(KEY, { ...json(KEY, {}), ...who, refresh: d.refresh_token });
    return d.id_token;
  }

  async function login(name, password) {
    const c = cfg();
    if (!c.apiKey) throw new Error('Accounts are not set up on this site.');
    const email = name.includes('@') ? name : name + '@players.little-guy-arcade.invalid';
    const r = await checkedFetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${c.apiKey}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    const d = await r.json();
    if (!r.ok) throw new Error('That login and password do not match.');
    const prev = json(KEY, {}) || {};
    put(KEY, { ...prev, uid: d.localId, refresh: d.refreshToken, login: name, user: d.displayName || name });
    if (typeof gtag === 'function') gtag('event', 'login', { method: 'password', transport_type: 'beacon' });
    return player();
  }

  function logout() {
    try { localStorage.removeItem(KEY); } catch {}
  }

  async function entitled() {
    if (mockOn()) return { ok: true, mock: true, uid: 'mock-teacher' };
    const who = player();
    if (!who) return { ok: false, reason: 'login' };
    const c = cfg();
    if (!c.projectId) return { ok: false, reason: 'offline' };
    try {
      const token = await refreshToken(who);
      const url = `https://firestore.googleapis.com/v1/projects/${c.projectId}/databases/(default)/documents/entitlements/${who.uid}`;
      const r = await checkedFetch(url, { headers: { Authorization: 'Bearer ' + token } });
      if (r.status === 404) return { ok: false, reason: 'none', uid: who.uid };
      if (!r.ok) return { ok: false, reason: 'error', uid: who.uid };
      const d = await r.json();
      const pack = d.fields && d.fields.pack && d.fields.pack.stringValue;
      const on = pack === 'teacher' || (d.fields && d.fields.active && d.fields.active.booleanValue === true);
      return { ok: !!on, reason: on ? '' : 'none', uid: who.uid, pack };
    } catch {
      return { ok: false, reason: 'error', uid: who.uid };
    }
  }

  function startCheckout() {
    const url = (PACK().checkoutUrl || '').trim();
    if (!url) return { ok: false, message: 'Buying is coming soon. The Teacher Pack is not on sale yet.' };
    location.href = url;
    return { ok: true };
  }

  function classState(id) { return json(CLASS(id), null); }
  function classOn(id) { const s = classState(id); return !!(s && s.on); }
  function classSettings(id) { const s = classState(id); return (s && s.settings) || {}; }
  function startClass(id, settings, student) {
    put(CLASS(id), { on: true, settings: settings || {}, student: student || '', started: Date.now() });
  }
  function endClass(id) { try { localStorage.removeItem(CLASS(id)); } catch {} }
  function results(id) { const r = json(RESULTS(id), []); return Array.isArray(r) ? r : []; }
  function record(id, row) {
    const list = results(id);
    list.push({ t: Date.now(), student: (classState(id) && classState(id).student) || '', ...row });
    put(RESULTS(id), list.slice(-500));
  }
  function clearResults(id) { try { localStorage.removeItem(RESULTS(id)); } catch {} }

  function csv(id, columns) {
    const cols = columns || ['time', 'student', 'item', 'correct', 'answer'];
    const rows = results(id).map(r => cols.map(c => {
      const v = c === 'time' ? new Date(r.t).toISOString() : r[c];
      const s = v == null ? '' : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(','));
    return cols.join(',') + '\n' + rows.join('\n');
  }
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/csv' }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function printHtml(title, body) {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
      <style>body{font:16px/1.4 Georgia,serif;padding:24px;color:#14233f} h1{font-size:22px} table{border-collapse:collapse;width:100%} td,th{border:1px solid #14233f;padding:6px 8px;text-align:left} .key{page-break-before:always}</style>
      </head><body>${body}</body></html>`);
    w.document.close(); w.focus(); w.print();
  }

  function encodeClass(settings) {
    return btoa(unescape(encodeURIComponent(JSON.stringify(settings)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }
  function decodeClass(text) {
    try {
      const pad = text.replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(decodeURIComponent(escape(atob(pad + '==='.slice((pad.length + 3) % 4)))));
    } catch { return null; }
  }
  function readClassLink() {
    const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
    const raw = hash.get('class') || params().get('class');
    return raw ? decodeClass(raw) : null;
  }
  function classLink(path, settings) {
    return location.origin + path + '#class=' + encodeClass(settings);
  }

  const el = (tag, attrs, kids) => {
    const n = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (k === 'cls') n.className = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2).toLowerCase(), v);
      else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
    }
    for (const c of [].concat(kids || [])) if (c != null) n.append(c.nodeType ? c : document.createTextNode(c));
    return n;
  };

  function styles() {
    if (document.getElementById('lga-teacher-css')) return;
    const s = document.createElement('style');
    s.id = 'lga-teacher-css';
    s.textContent = `
      #lga-teacher{position:fixed;inset:0;z-index:80;display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow:auto;background:#14233fb8;font:700 16px/1.4 Nunito,system-ui,sans-serif;color:#14233f}
      #lga-teacher .card{width:min(720px,100%);background:#fff8e4;border-radius:22px;padding:22px;margin:auto}
      #lga-teacher h2{margin:0 0 8px;font:400 28px/1.1 "Titan One",system-ui,sans-serif}
      #lga-teacher p,#lga-teacher label{margin:8px 0}
      #lga-teacher label{display:block}
      #lga-teacher input,#lga-teacher textarea,#lga-teacher select{width:100%;min-height:44px;margin-top:4px;padding:8px 10px;border:3px solid #14233f;border-radius:12px;font:inherit;background:#fff;color:#14233f}
      #lga-teacher textarea{min-height:110px}
      #lga-teacher .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
      #lga-teacher button,#lga-teacher .btn{min-height:46px;padding:8px 16px;border:0;border-radius:14px;background:#fff;color:#14233f;font:inherit;font-weight:900;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
      #lga-teacher .solid{background:#ffc72e}
      #lga-teacher .plain{background:none;text-decoration:underline}
      #lga-teacher [role=alert]{color:#b3202c;min-height:1.3em}
      #lga-teacher [role=status]{color:#1b6b3a;min-height:1.3em}
      #lga-teacher .hint{font-size:14px;color:#4d5c7a}
      .lga-teacher-open{position:fixed;z-index:45;right:12px;bottom:12px;min-height:44px;padding:8px 14px;border:0;border-radius:14px;background:#14233f;color:#fff;font:700 15px/1.2 system-ui,sans-serif;cursor:pointer}
    `;
    document.head.append(s);
  }

  function field(label, input) { return el('label', {}, [label, input]); }

  async function openDashboard(game) {
    styles();
    document.getElementById('lga-teacher')?.remove();
    const root = el('div', { id: 'lga-teacher', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'lga-teacher-title' });
    const card = el('div', { cls: 'card' });
    root.append(card);
    document.body.append(root);
    const close = () => root.remove();
    root.addEventListener('click', e => { if (e.target === root) close(); });

    const paintLocked = (state) => {
      card.replaceChildren(
        el('h2', { id: 'lga-teacher-title' }, 'Teacher mode'),
        el('p', {}, `${game.name} stays free to play. Teacher tools need the Teacher Pack.`),
        el('p', { cls: 'hint' }, 'Students do not need accounts or emails. A teacher logs in here.'),
      );
      const alert = el('p', { role: 'alert' });
      if (state.reason === 'login' || !player()) {
        const user = el('input', { name: 'username', autocomplete: 'username', 'aria-label': 'Username or email' });
        const pass = el('input', { name: 'password', type: 'password', autocomplete: 'current-password', 'aria-label': 'Password' });
        const go = el('button', { cls: 'solid', type: 'button' }, 'Log in');
        go.onclick = async () => {
          go.disabled = true; alert.textContent = '';
          try { await login(user.value.trim(), pass.value); openDashboard(game); }
          catch (e) { alert.textContent = e.message || 'Could not log in.'; go.disabled = false; }
        };
        card.append(field('Username or email', user), field('Password', pass), alert, el('div', { cls: 'row' }, [
          go,
          el('a', { cls: 'btn', href: '/games/teachers.html' }, 'For teachers'),
          el('button', { cls: 'plain', type: 'button', onClick: close }, 'Close'),
        ]));
      } else {
        const buy = el('button', { cls: 'solid', type: 'button' }, PACK().checkoutUrl ? 'Buy the Teacher Pack' : PACK().priceLabel);
        buy.onclick = () => { const r = startCheckout(); if (!r.ok) alert.textContent = r.message; };
        card.append(
          el('p', {}, 'This account does not have the Teacher Pack yet.'),
          el('p', { cls: 'hint' }, 'One pack unlocks every learning game. Price: ' + PACK().priceLabel + '.'),
          alert,
          el('div', { cls: 'row' }, [
            buy,
            el('a', { cls: 'btn', href: '/games/teachers.html' }, 'For teachers'),
            el('button', { cls: 'plain', type: 'button', onClick: close }, 'Close'),
          ]),
        );
      }
    };

    const state = await entitled();
    if (!state.ok) { paintLocked(state); return; }

    const saved = classSettings(game.id);
    const settings = { ...game.defaults, ...saved };
    card.append(
      el('h2', { id: 'lga-teacher-title' }, game.name + ' · Teacher mode'),
      el('p', {}, state.mock ? 'Test entitlement is on for this local visit.' : 'Teacher Pack is active. These tools do not change free play unless you start a class session.'),
    );
    const form = {};
    if (game.fields) for (const f of game.fields) {
      let input;
      if (f.type === 'textarea') { input = el('textarea', { id: 'tf-' + f.key }); input.value = settings[f.key] || ''; }
      else if (f.type === 'select') {
        input = el('select', { id: 'tf-' + f.key });
        for (const [v, n] of f.options) input.append(el('option', { value: v }, n));
        input.value = settings[f.key] ?? f.options[0][0];
      } else if (f.type === 'checkbox') {
        input = el('input', { id: 'tf-' + f.key, type: 'checkbox' });
        input.checked = !!settings[f.key];
        input.style.width = '22px';
      } else { input = el('input', { id: 'tf-' + f.key, type: f.type || 'text' }); input.value = settings[f.key] ?? ''; }
      form[f.key] = input;
      card.append(field(f.label, input));
      if (f.hint) card.append(el('p', { cls: 'hint' }, f.hint));
    }
    const student = el('input', { id: 'tf-student', maxlength: '20', autocomplete: 'off' });
    student.value = (classState(game.id) && classState(game.id).student) || '';
    card.append(field('Student nickname for this device (optional, stays in this browser)', student));
    const alert = el('p', { role: 'status' });
    const readForm = () => {
      const out = { ...settings };
      for (const f of game.fields || []) out[f.key] = f.type === 'checkbox' ? form[f.key].checked : form[f.key].value;
      return out;
    };
    const start = el('button', { cls: 'solid', type: 'button' }, classOn(game.id) ? 'Update class session' : 'Start class session');
    start.onclick = () => {
      const next = game.normalize ? game.normalize(readForm()) : readForm();
      startClass(game.id, next, student.value.trim());
      if (game.apply) game.apply(next);
      alert.textContent = 'Class session is on for this device. Free play returns when you end the session.';
    };
    const end = el('button', { type: 'button' }, 'End class session');
    end.onclick = () => { endClass(game.id); if (game.apply) game.apply(null); alert.textContent = 'Class session ended. Free play is unchanged.'; };
    const copy = el('button', { type: 'button' }, 'Copy class link');
    copy.onclick = async () => {
      const next = game.normalize ? game.normalize(readForm()) : readForm();
      const url = classLink(game.path, next);
      try { await navigator.clipboard.writeText(url); alert.textContent = 'Class link copied. Students open it; they do not log in.'; }
      catch { alert.textContent = url; }
    };
    const exp = el('button', { type: 'button' }, 'Export CSV');
    exp.onclick = () => download(game.id + '-class-results.csv', csv(game.id, game.csvColumns));
    const print = el('button', { type: 'button' }, 'Print results');
    print.onclick = () => {
      const rows = results(game.id).map(r => `<tr><td>${new Date(r.t).toLocaleString()}</td><td>${r.student || ''}</td><td>${r.item || ''}</td><td>${r.correct ? 'Yes' : 'No'}</td><td>${r.answer || ''}</td></tr>`).join('');
      printHtml(game.name + ' results', `<h1>${game.name} class results</h1><table><thead><tr><th>Time</th><th>Student</th><th>Item</th><th>Correct</th><th>Answer</th></tr></thead><tbody>${rows || '<tr><td colspan="5">No results yet.</td></tr>'}</tbody></table>`);
    };
    const sheet = el('button', { type: 'button' }, 'Print worksheet');
    sheet.onclick = () => game.worksheet && game.worksheet(game.normalize ? game.normalize(readForm()) : readForm(), false);
    const key = el('button', { type: 'button' }, 'Print answer key');
    key.onclick = () => game.worksheet && game.worksheet(game.normalize ? game.normalize(readForm()) : readForm(), true);
    const practice = game.practice ? el('button', { cls: 'solid', type: 'button' }, 'Open classroom practice') : null;
    if (practice) practice.onclick = () => { close(); game.practice(game.normalize ? game.normalize(readForm()) : readForm()); };
    card.append(alert, el('div', { cls: 'row' }, [start, end, copy, practice, exp, print, game.worksheet ? sheet : null, game.worksheet ? key : null, el('a', { cls: 'btn', href: '/games/teachers.html' }, 'For teachers'), el('button', { cls: 'plain', type: 'button', onClick: close }, 'Close')].filter(Boolean)));
  }

  function addButton(game) {
    styles();
    if (document.querySelector('.lga-teacher-open')) return;
    const b = el('button', { cls: 'lga-teacher-open', type: 'button' }, 'For teachers');
    b.addEventListener('click', () => openDashboard(game));
    document.body.append(b);
    if (params().get('teacher') === '1' || location.hash.includes('teacher')) openDashboard(game);
  }

  function applyClassLink(game) {
    const linked = readClassLink();
    if (!linked) return false;
    startClass(game.id, game.normalize ? game.normalize(linked) : linked, '');
    if (game.apply) game.apply(classSettings(game.id));
    return true;
  }

  window.TeacherPack = {
    PACK, player, login, logout, entitled, startCheckout, mockOn,
    classOn, classSettings, classState, startClass, endClass, results, record, clearResults,
    csv, download, printHtml, classLink, readClassLink, applyClassLink, openDashboard, addButton,
  };
})();
