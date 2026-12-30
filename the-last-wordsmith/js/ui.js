/* Shared page pieces: elements, windows, dialogue, toasts, keyboard, and the letter puzzle used in rooms. */
(function (root) {
  const LW = root.LW = root.LW || {}, G = LW.game, $ = id => document.getElementById(id);
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* h('div', {cls, on..., attributes}, children...) */
  function h(tag, o, ...kids) {
    const e = document.createElement(tag);
    for (const k in o || {}) { const v = o[k]; if (v === undefined || v === null || v === false) continue; if (k === 'cls') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else if (k === 'disabled' || k === 'checked') e[k] = !!v; else e.setAttribute(k, v); }
    kids.flat(9).forEach(c => { if (c !== null && c !== undefined && c !== false) e.append(c); }); return e;
  }
  const copy = (src, cls, style) => { const c = LW.paper.mk(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0); if (cls) c.className = cls; if (style) c.style.cssText = style; c.setAttribute('aria-hidden', 'true'); return c; };
  const icon = (id, size) => copy(LW.icon(id), 'ic ' + (size || ''));
  const sprite = (id, k) => { const s = LW.sprite(id, 0); return copy(s, 'sprite', 'width:' + s.w * (k || 2) + 'px'); };
  const btn = (label, fn, o) => { o = o || {}; const b = h('button', { cls: 'btn ' + (o.cls || ''), type: 'button', 'aria-label': o.aria, disabled: o.disabled, onclick: e => { LW.audio.wake(); LW.audio.play('click'); fn && fn(e); } }, o.icon ? icon(o.icon) : null, label ? h('span', { cls: 't' }, label) : null, o.n !== undefined ? h('span', { cls: 'n' }, o.n) : null, o.badge ? h('span', { cls: 'badge' }, o.badge) : null); return b; };

  function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); const s = $(id); s.classList.remove('fadein'); void s.offsetWidth; s.classList.add('fadein'); LW.screen = id; if (id !== 'battle') tip(null); }

  /* ---- windows ---- */
  const stack = [];
  /* o: title, body, buttons [{label, fn, cls, icon, stay}], close (true = has an X), cls, key(e) */
  function modal(o) {
    const back = document.activeElement, veil = h('div', { cls: 'veil' }), w = h('div', { cls: 'win ' + (o.cls || ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title });
    const m = { el: w, o, shut(r) { if (m.gone) return; m.gone = true; veil.remove(); stack.splice(stack.indexOf(m), 1); if (o.onclose) o.onclose(r); if (back && back.isConnected) back.focus({ preventScroll: true }); m.done(r); } };
    m.result = new Promise(r => { m.done = r; });
    if (o.title) w.append(h('header', {}, o.icon ? icon(o.icon, 'lg') : null, h('h2', {}, o.title), o.close ? btn('X', () => m.shut(), { cls: 'x small', aria: 'Close' }) : null));
    if (o.tabs) w.append(o.tabs); const body = h('div', { cls: 'body' }, o.body); w.append(body); m.body = body;
    if (o.buttons) w.append(h('footer', {}, o.buttons.map(b => btn(b.label, () => { if (!b.stay) m.shut(b.value); b.fn && b.fn(m); }, b))));
    if (o.close) veil.addEventListener('pointerdown', e => { if (e.target === veil) m.shut(); });
    veil.append(w); $('modals').append(veil); stack.push(m); const f = w.querySelector('footer .btn') || w.querySelector('.btn'); if (f) f.focus({ preventScroll: true }); return m;
  }
  const ask = (title, text, yes, no, cls) => modal({ title, body: h('p', { cls: 'mid' }, text), cls: 'slim', buttons: [{ label: no || 'No', cls: 'dim', value: false }, { label: yes || 'Yes', cls: cls || 'red', value: true }] }).result;

  /* ---- toasts, tips and stars ---- */
  function toast(text, o) { o = o || {}; const t = h('div', { cls: 'toast', style: '--stay:' + (o.stay || 2.8) + 's' }, o.icon ? icon(o.icon, 'lg') : null, h('div', {}, o.head ? h('b', {}, o.head) : null, o.head ? h('br') : null, text)); $('toasts').append(t); setTimeout(() => t.remove(), (o.stay || 2.8) * 1000 + 450); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); }
  function goals(ids) { (ids || []).forEach((id, i) => { const g = LW.GOALS.find(x => x.id === id); setTimeout(() => { LW.audio.play('star'); toast('+' + g.stars + ' arcade star' + (g.stars > 1 ? 's' : '') + ': ' + g.tx, { head: g.name, icon: 'star', stay: 4.5 }); }, 400 + i * 900); }); }
  /* Webster speaks without stopping the game */
  let tipTimer = 0;
  function tip(text, ms) { const s = $('say'); clearTimeout(tipTimer); if (!text) { s.classList.add('hide'); return; } s.classList.toggle('fight', LW.screen === 'battle'); s.textContent = ''; s.append(sprite('webster', 1), h('span', {}, text)); s.classList.remove('hide'); if (ms !== 0) tipTimer = setTimeout(() => s.classList.add('hide'), ms || Math.max(4200, text.length * 75)); }
  function once(id, text) { const s = G.save; if (!s || s.tips[id]) return false; s.tips[id] = 1; G.write(); if (text) tip(text); return true; }

  /* ---- dialogue ---- */
  const WHO = { jot: ['Jot', 'jot', 72], webster: ['Webster', 'webster', 55], amp: ['Mister Ampersand', 'amp', 58], scrambler: ['The Scrambler', 'hollow0', 62], oak: ['The Silent Oak', 'oak', 45], serpent: ['The Crystal Serpent', 'serpent', 50], ink: ['The Ink Guardian', 'ink', 46], king: ['The Nameless King', 'king', 42], voidkeeper: ['The Voidkeeper', 'voidkeeper', 50] };
  /* A close-up for the talking box: which part of the puppet to frame, in units */
  const FACE = { jot: [7, 5, 36], webster: [0, 0, 58], amp: [0, 0, 40], hollow0: [34, 4, 56], oak: [32, 42, 70], serpent: [6, 6, 64], ink: [36, 4, 62], king: [36, 0, 62], voidkeeper: [36, 4, 62] };
  function face(id) { const art = WHO[id][1], s = LW.sprite(art, 0), [x, y, z] = FACE[art], q = LW.SPRITE_K, c = LW.paper.mk(220, 220); c.getContext('2d').drawImage(s, x * q, y * q, z * q, z * q, 0, 0, 220, 220); return c; }
  let talking = null;
  function talk(lines) {
    if (!lines || !lines.length) return Promise.resolve();
    return new Promise(done => {
      const box = $('talk'); let i = -1, full = '', at = 0, timer = 0, p, b; box.textContent = ''; box.hidden = false;
      const end = () => { clearInterval(timer); box.hidden = true; box.onclick = null; talking = null; done(); };
      const next = () => {
        if (at < full.length) { at = full.length; p.textContent = full; clearInterval(timer); return; }
        if (++i >= lines.length) return end();
        const [who, text] = lines[i]; if (b) b.remove(); p = h('p'); const narr = who === 'narr'; b = h('div', { cls: 'bubble' + (narr ? ' narr' : '') }, narr ? null : face(who), h('div', { style: 'flex:1' }, narr ? null : h('b', {}, WHO[who][0]), p), h('span', { cls: 'more' }, i === lines.length - 1 && !(narr && lines.length === 1) ? 'Done' : 'Next')); box.append(b);
        full = text; at = 0; const calm = G.settings.calm; if (calm) { at = full.length; p.textContent = full; return; }
        clearInterval(timer); timer = setInterval(() => { at += 1; p.textContent = full.slice(0, at); if (at % 3 === 0 && !narr) LW.audio.play('talk', WHO[who][2]); if (at >= full.length) clearInterval(timer); }, 22);
      };
      box.append(btn('Skip', e => { e.stopPropagation(); end(); }, { cls: 'dim small skip' })); box.onclick = () => { LW.audio.wake(); next(); }; talking = { next, end }; next();
    });
  }

  /* ---- a word puzzle: spell something from loose letters ----
     o: letters, blanks, test(word) -> true if it wins, clue, hint word, tries */
  function puzzle(o) {
    return new Promise(done => {
      const tiles = o.letters.map((ch, i) => ({ id: i + 7, ch })), picks = []; let hints = o.hints === undefined ? 1 : o.hints, m;
      const rack = h('div', { cls: 'rack' }), grid = h('div', { cls: 'tiles' }), msg = h('div', { cls: 'info', role: 'status', style: 'color:#6a4838' }, ' ');
      const els = tiles.map((t, i) => { const c = LW.tile(t); const b = h('button', { cls: 'tile', type: 'button', 'aria-label': 'Letter ' + t.ch, onclick: () => toggle(i) }, c); grid.append(b); return b; });
      const word = () => picks.map(i => tiles[i].ch).join('');
      function draw() { rack.textContent = ''; picks.forEach(i => { const c = LW.tile(tiles[i]); rack.append(h('button', { type: 'button', 'aria-label': 'Remove ' + tiles[i].ch, onclick: () => toggle(i) }, c)); }); for (let k = picks.length; k < (o.blanks || 0); k++) rack.append(h('span', { cls: 'blank' })); els.forEach((e, i) => e.classList.toggle('used', picks.includes(i))); }
      function toggle(i) { const k = picks.indexOf(i); if (k >= 0) { picks.splice(k, 1); LW.audio.play('untile'); } else if (picks.length < 9) { picks.push(i); LW.audio.play('tile', picks.length - 1); } msg.textContent = ' '; draw(); if (o.blanks && picks.length === o.blanks) setTimeout(submit, 160); }
      function submit() { const w = word(); if (w.length < 3) return; if (o.test(w)) { LW.audio.play('discover'); m.shut(); done({ win: true, word: w }); } else { LW.audio.play('no'); msg.textContent = o.wrong ? o.wrong(w) : 'Not that one. Try again.'; if (o.blanks && picks.length === o.blanks) { picks.length = 0; draw(); } } }
      const hint = () => { if (hints <= 0) return; hints--; hb.disabled = hints <= 0; picks.length = 0; const a = o.answer, n = Math.ceil(a.length / 2); for (let k = 0; k < n; k++) { const i = tiles.findIndex((t, j) => t.ch === a[k] && !picks.includes(j)); if (i >= 0) picks.push(i); } draw(); };
      const hb = btn('Hint', hint, { cls: 'teal', disabled: !hints || !o.answer });
      m = modal({ title: o.title, icon: o.icon, cls: 'pz', body: h('div', {}, o.intro ? h('p', { cls: 'mid' }, o.intro) : null, o.clue ? h('p', { cls: 'clue' }, '“' + o.clue + '”') : null, rack, msg, grid), buttons: [] });
      m.o.key = e => { if (/^[a-z]$/i.test(e.key)) { const i = tiles.findIndex((t, j) => t.ch === e.key.toLowerCase() && !picks.includes(j)); if (i >= 0) toggle(i); return true; } if (e.key === 'Backspace') { if (picks.length) toggle(picks[picks.length - 1]); return true; } if (e.key === 'Enter' && !(e.target.closest && e.target.closest('footer'))) { submit(); return true; } };
      m.el.append(h('footer', {}, btn('Walk away', () => { m.shut(); done({ win: false }); }, { cls: 'dim' }), hb, o.blanks ? null : btn('Answer', submit, { cls: 'go' }))); draw(); m.el.querySelector('.tile').focus({ preventScroll: true });
    });
  }

  /* ---- keyboard ---- */
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; LW.audio.wake();
    if (talking) { if (e.key === 'Escape') { talking.end(); e.preventDefault(); } else if (e.key === 'Enter' || e.key === ' ') { talking.next(); e.preventDefault(); } return; }
    const f = document.querySelector('.found'); if (f && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { f.click(); e.preventDefault(); return; }
    const m = stack[stack.length - 1]; if (m) { if (m.o.key && m.o.key(e)) { e.preventDefault(); return; } if (e.key === 'Escape' && m.o.close) m.shut(); if (e.key === 'Tab') { const q = [...m.el.querySelectorAll('button,input,a')].filter(x => !x.disabled && x.offsetParent); if (q.length) { const i = q.indexOf(document.activeElement), n = e.shiftKey ? (i <= 0 ? q.length - 1 : i - 1) : (i + 1) % q.length; q[n].focus(); e.preventDefault(); } } return; }
    if (LW.screen === 'battle' && LW.fight) LW.fight.key(e); else if (e.key === 'Escape' && (LW.screen === 'dungeon' || LW.screen === 'world')) { LW.screens.pauseMenu(); e.preventDefault(); }
  });
  document.addEventListener('pointerdown', () => LW.audio.wake(), { passive: true });

  LW.ui = { $, h, btn, icon, sprite, copy, show, modal, ask, toast, goals, tip, once, talk, puzzle, wait, busy: () => stack.length > 0 || !!talking };
})(typeof window === 'undefined' ? globalThis : window);
