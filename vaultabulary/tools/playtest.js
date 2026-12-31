/* Plays the real page by pressing its buttons and keys. Paste into the console, or load it, then:
     playtest.fast(10)                optional: 40 levels in about a minute
     await playtest.campaign(1, 40)   solve levels in a row, half by tapping and half by typing
     await playtest.daily()           today's vault
     await playtest.rapid(3)          open some vaults in Rapid Crack
   It uses the real save, so use a spare browser profile. */
window.playtest = (() => {
  const $ = s => document.querySelector(s), nap = ms => new Promise(r => setTimeout(r, ms)), errors = [];
  addEventListener('error', e => errors.push(e.message));
  const key = k => dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  const until = async (f, ms = 6000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) throw new Error('waited too long: ' + f); await nap(15); } };
  const press = d => { const b = $(d); if (!b || b.disabled) throw new Error('no button ' + d); b.click(); };
  const cur = () => [...document.querySelectorAll('.tab')].findIndex(t => t.getAttribute('aria-pressed') === 'true');
  async function solve(byKeys) {
    const v = VB.build(document.body.dataset.vault), done = () => !$('#result').hidden || !$('#veil').hidden || document.body.dataset.vault !== v.id;
    for (let n = 0; n <= v.n && !done(); n++) {
      const i = cur(), x = i < v.n ? v.locks[i] : v.final; if ($('#clue').textContent !== x.clue) throw new Error(v.id + ': wrong clue shown');
      for (const c of x.word) if (byKeys) key(c); else { const b = [...document.querySelectorAll('.tile')].find(t => !t.disabled && t.getAttribute('aria-label') === c); if (!b) throw new Error(v.id + ': no tile ' + c); b.click(); }
      if (byKeys) key('Enter'); else press('#submitbtn');
      await until(() => done() || cur() !== i);
    }
    return v;
  }
  return {
    errors, solve, key, nap,
    fast(x) { const real = window.setTimeout; window.setTimeout = (f, ms, ...a) => real(f, ms / x, ...a); }, // shortens the game's pauses
    async campaign(a, b) { for (let n = a; n <= b; n++) { if (n === a) { press('[data-do=worlds]'); press(`.world[data-n="${Math.floor((n - 1) / 10)}"]`); press(`#doors [data-n="${n}"]`); } if (document.body.dataset.vault !== 'c:' + n) throw new Error('expected level ' + n); await solve(n % 2); await until(() => !$('#result').hidden); if (JSON.parse(localStorage['lga-vaultabulary']).s[n] !== 3) throw new Error(n + ': not 3 stars'); if (n < b) press('#result .go'); } return errors.length ? errors : 'ok ' + a + '-' + b; },
    async daily() { press('[data-do=daily]'); await solve(true); await until(() => !$('#result').hidden); return $('#result').innerText; },
    async rapid(n) { press('#rapidbtn'); for (let i = 0; i < n; i++) { const id = document.body.dataset.vault; await solve(i % 2); await until(() => document.body.dataset.vault !== id); } return $('#vname').innerText; },
  };
})();
