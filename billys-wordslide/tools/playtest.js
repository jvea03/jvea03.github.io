/* Plays the real page by tapping tiles and pressing keys, with time sped up. Paste into the console, or load it with a script tag, then:
     await PT.mode('survival')   play one mode to the end and check the end screen
     await PT.all()              all three modes, then the pause, tab-switch and random-mashing checks
   It uses the save, so run it in a spare browser. */
(function () {
  const LL = window.LL, D = LL.debug, W = LL.words, $ = s => document.querySelector(s), bad = [];
  const ok = (c, m) => { if (!c && bad.length < 40) bad.push(m); };
  addEventListener('error', e => bad.push('error: ' + e.message));
  const key = k => dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  const tap = id => { const p = D.at(id); $('#well').dispatchEvent(new PointerEvent('pointerdown', { clientX: p[0], clientY: p[1], button: 0, bubbles: true, cancelable: true })); };
  const click = s => $(s).click(), rest = () => new Promise(r => setTimeout(r));
  const landed = () => D.g.cols.flat().filter(t => t.landed);
  function check(tag) {
    const g = D.g; g.cols.forEach(c => { ok(c.length <= 10, tag + ' column too tall'); c.forEach((t, i) => ok(t.y >= (i ? c[i - 1].y + 1 : 0) - 1e-4, tag + ' overlap')); });
    ok(new Set(g.sel.map(s => s.t.id)).size === g.sel.length, tag + ' double pick'); ok(g.sel.every(s => g.find(s.t.id)), tag + ' lost pick');
  }
  function word(min, max) { const ls = landed(); for (let n = max; n >= min; n--) { const w = W.find(ls.map(t => t.kind === 'wild' ? '?' : t.ch), n, n, 1, Math.random)[0]; if (w) return w; } return null; }
  function spell(w, touch) {
    if (!touch) return [...w].forEach(key);
    for (const ch of w) { const used = D.g.sel.map(s => s.t.id), t = landed().find(t => t.ch === ch && !used.includes(t.id)) || landed().find(t => t.kind === 'wild' && !used.includes(t.id)); if (t) tap(t.id); }
  }
  async function mode(name, opt) {
    opt = opt || {}; const pace = opt.pace || 5, max = opt.max || 6, cap = opt.cap || 150; if (D.screen === 'end') click('[data-do=menu]'); ok(D.screen === 'menu', name + ' starts from the menu, was ' + D.screen);
    const s0 = JSON.parse(localStorage.getItem('lga-billys-wordslide') || '{}'), old = s0.best && s0.best[name] ? s0.best[name].score : 0;
    click(`[data-mode=${name}]`); if ($('#lesson').hidden === false) { click('#skip'); click('[data-do=afterlesson]'); } ok(D.screen === 'play' && D.g.mode === name, name + ' did not start'); D.advance(1.5);
    const g = D.g; let i = 0, sent = 0, miss = 0;
    while (!g.over && i++ < cap) {
      const w = word(3, 3 + Math.floor(Math.random() * (max - 2)));
      if (w && !opt.lazy) { const before = g.score, n = g.stats.words; spell(w, i % 2); check(name); const sp = g.chars().join(''); if (i % 3) key('Enter'); else click('#send'); if (g.stats.words === n + 1 && g.score > before) sent++; else if (!g.over) { miss++; if (sp !== w) ok(sp.includes('?'), name + ' spelled ' + sp + ' for ' + w); else ok(false, name + ' refused ' + w); key('Escape'); } const s = g.score; key('Enter'); ok(g.score === s, name + ' Enter twice scored twice'); }
      D.advance(name === 'relaxed' ? .8 : pace); check(name); if (i % 12 === 0) await rest();
    }
    if (!g.over) { if (D.screen === 'play') key('Escape'); if (D.screen === 'play') key('Escape'); ok(D.screen === 'pause', name + ' Escape should pause'); click('[data-do=finish]'); }
    D.advance(2.5); ok(D.screen === 'end', name + ' end screen, was ' + D.screen);
    const best = JSON.parse(localStorage.getItem('lga-billys-wordslide')).best[name]; ok(best && best.score === Math.max(old, g.score), name + ' best score saved');
    return { mode: name, ended: g.over.why, score: g.score, words: g.stats.words, sent, miss, longest: g.stats.longest, slides: g.stats.slides, level: g.level, time: Math.round(g.elapsed), stats: $('#endstats').innerText.replace(/\s+/g, ' ') };
  }
  async function extras() {
    if (D.screen === 'end') click('[data-do=menu]'); click('[data-mode=survival]'); D.advance(2); const g = D.g; tap(landed()[3].id); tap(landed()[5].id); const pick = g.sel.map(s => s.t.id).join(); D.advance(6); ok(g.sel.map(s => s.t.id).join() === pick, 'picks stay put while letters land');
    tap(g.sel[0].t.id); ok(g.sel.length === 1, 'tapping again lets go'); key('Backspace'); ok(g.sel.length === 0, 'Backspace');
    dispatchEvent(new Event('blur')); ok(D.screen === 'pause', 'pauses when the window loses focus'); const e = g.elapsed, n = g.tiles(); D.advance(5); key('a'); key('Enter'); ok(D.screen === 'play', 'Enter resumes'); ok(g.elapsed === e && g.tiles() === n, 'time stands still while paused'); key('e'); ok(g.sel.length === 0, 'no typing during the countdown'); D.advance(3); ok(g.elapsed > e, 'runs again after the countdown');
    let r = LL.rng(3), pauses = 0; for (let i = 0; i < 2500; i++) { const q = r(); if (D.screen === 'end') { D.advance(1); await new Promise(z => setTimeout(z, 750)); click('[data-do=again]'); continue; } if (D.screen === 'pause') { pauses++; click('[data-do=resume]'); D.advance(2.6); } if (D.screen !== 'play') { ok(false, 'mashing led to ' + D.screen); break; } if (q < .5) key('eatrionslcdupmhgbyfvkwzxjq'[Math.floor(r() * 26)]); else if (q < .7) $('#well').dispatchEvent(new PointerEvent('pointerdown', { clientX: r() * innerWidth, clientY: r() * innerHeight, button: 0, bubbles: true, cancelable: true })); else if (q < .85) key('Enter'); else if (q < .9) key('Backspace'); else if (q < .91) key('Escape'); D.advance(.12); if (D.g) check('mash'); if (i % 100 === 0) await rest(); }
    if (D.screen === 'play') { key('Escape'); if (D.screen === 'play') key('Escape'); click('[data-do=finish]'); D.advance(1); } return { pauses };
  }
  window.PT = { bad, mode, extras, key, tap, spell, word, async all() { const out = []; for (const m of ['survival', 'relaxed', 'attack']) out.push(await mode(m)); out.push(await extras()); return { out, bad }; } };
})();
