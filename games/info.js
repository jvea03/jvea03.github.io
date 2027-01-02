// The "How to earn stars" button inside every game. A game's page loads this file, and that is all it has to do:
//   <script src="/games/info.js" defer></script>
// The words and the star count come from games.js. WHERE says which part of each game's settings or pause menu gets the button.
(() => {
  const PLAIN = 'How to earn stars';
  const sheet = [{ in: '#sheet:has(input[type=range]) .row', cls: 'alt' }], paused = [{ in: '#pause .row', cls: 'plain' }];
  // `in` adds the button at the end of an element, `after` right behind one. `cls` is the game's own button style, `css` places it.
  // `corner` is for games drawn on a canvas whose menus a page cannot reach: a small round button over the game, on the right unless it says `left`.
  const WHERE = {
    'hotel-nope': paused, 'grudgewood': paused, 'ember-camp': paused, 'windup-showdown': paused, 'haymaker-hall': paused, 'gumboot-commandos': paused, 'hunt-and-peck': paused, 'cupcake-junction': paused,
    'kettle-corps': sheet, 'thunder-tugs': sheet, 'capes-of-comet-bay': sheet, 'drive-in-doomsday': sheet, 'bearhelm': sheet, 'gnarly-gnomes': sheet,
    'the-big-squeeze': [{ in: '#list .row-set', cls: 'go alt' }],
    'holdout-highway': [{ after: '#sheet #mus', cls: 'alt' }],
    'fern-fixes-it': [{ after: '#bmus' }, { after: '[data-a=music]' }],
    'lantern-legends': [{ before: '[data-a=wipe]', cls: 'alt' }],
    'wacky-derby': [{ after: '#sound' }],
    'pop-parade': [{ in: '.btns:has(#res)', cls: 'alt' }],
    'midnight-museum': [{ in: '#paused .stack' }],
    'marble-puttaway': [{ after: '#pause .sound', cls: 'btn plain' }],
    'fairy-tale-beatdown': [{ in: '#pause .row:has([data-do=shake])', cls: 'tag' }, { in: '#options .row:has([data-do=shake])', cls: 'tag' }],
    'billys-wordslide': [{ in: '#pauserow', cls: 'btn dim small' }],
    'monster-dominoes-pop': [{ before: '#pause [data-do=home]', cls: 'btn plain' }],
    'perfect-bounce': [{ after: '#pm #again' }],
    'little-legends': [{ in: '#screen [data-toggles]', cls: 'btn' }],
    'scrapyard-showdown': [{ in: '.form .row:has([data-act=full])', cls: 'btn' }],
    'the-last-wordsmith': [{ in: '[data-settings]', cls: 'btn' }],
    'vaultabulary': [{ after: '#box .toggles', cls: 'btn dim' }],
    'frontline-command': [{ after: '#paused .mix', cls: 'btn' }],
    'team-olivers-classroom-adventure': [{ after: '#pause .togs', cls: 'big alt' }],
    'sprout-and-jared-ultra': [{ in: '#screen', css: '#screen>[data-arcade-info]{display:none;position:absolute;left:50%;bottom:4%;transform:translateX(-50%);z-index:2;min-height:44px;padding:8px 20px;border-radius:999px;border:2px solid #ffffffb3;background:#4b3a86;color:#fff;font:700 clamp(14px,1.7vw,20px) system-ui,sans-serif;cursor:pointer}#screen.paused>[data-arcade-info]{display:block}' }],
    'cheese-moon-rocket': [{ in: 'body', cls: 'icon', icon: true, css: 'body>.icon[data-arcade-info]{display:none;top:auto;bottom:12px;left:12px}body:has(#start.on,#menu.on)>.icon[data-arcade-info]{display:grid}' }],
    'boot-brawl': 'corner', 'clobberball': 'corner', 'launch-legends': 'corner left', 'pickle-brawl-website': 'corner', 'after-hours': 'corner', 'the-hollow-below': 'corner', 'legends-of-the-fallen-kingdom': 'corner',
    'nuvella': 'corner', 'panda-pandemonium': 'corner', 'hidden-realms': 'corner',
  };
  const folder = location.pathname.split('/')[1], places = WHERE[folder];
  if (!places) return;
  const el = (tag, text) => { const e = document.createElement(tag); if (text != null) e.textContent = text; return e; };
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:1.25em;height:1.25em;vertical-align:-.25em;flex:none"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 11v6M12 6.800v.4" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>';

  // ---------- the card ----------
  const host = el('div'), root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    dialog { box-sizing: border-box; width: min(420px, calc(100vw - 32px)); max-height: calc(100dvh - 24px); overflow-y: auto; border: 0; border-radius: 24px; padding: 24px; background: #fff8e4; color: #14233f; font: 700 17px/1.45 Nunito, system-ui, "Segoe UI", sans-serif; text-align: left; user-select: text; touch-action: auto; }
    dialog::backdrop { background: #14233fb8; }
    h2 { margin: 0 0 4px; font-size: 25px; line-height: 1.15; } p { margin: 12px 0 0; }
    .count { font-size: 19px; font-weight: 900; margin: 0; }
    .bar { height: 14px; margin-top: 8px; border-radius: 7px; background: #dfd6bb; overflow: hidden; } .bar i { display: block; height: 100%; background: #ffc72e; }
    small { display: block; margin-top: 12px; font-size: 14px; color: #4d5c7a; }
    button { margin-top: 18px; min-height: 48px; padding: 8px 26px; border: 0; border-radius: 14px; background: #ffc72e; color: #14233f; font: inherit; font-weight: 900; cursor: pointer; }
    button:focus-visible { outline: 4px solid #e23744; outline-offset: 3px; }
  </style><dialog aria-labelledby="t"><h2 id="t">How to earn stars</h2><p class="count"></p><div class="bar"><i></i></div><p class="earn"></p><small></small><button type="button">Got it</button></dialog>`;
  const card = root.querySelector('dialog'), part = s => root.querySelector(s);
  part('button').onclick = () => card.close();
  // The game underneath must not hear keys or taps meant for the card.
  for (const t of ['keydown', 'keyup', 'keypress']) addEventListener(t, e => { if (card.open) e.stopImmediatePropagation(); }, true);
  for (const t of ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchmove', 'touchend', 'click', 'wheel', 'contextmenu']) host.addEventListener(t, e => e.stopPropagation());
  card.addEventListener('click', e => { if (e.target === card) card.close(); });

  // games.js is written for the arcade's page. Run it in its own function, so its names cannot clash with the game's.
  let list;
  const game = () => (list ||= fetch('/games/games.js', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(t => new Function(t + '\nreturn { GAMES, MAX };')()).catch(e => { list = null; throw e; }))
    .then(({ GAMES, MAX }) => ({ g: GAMES.find(x => x.url === `/${folder}/`), MAX }));
  const saved = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
  async function open() {
    if (card.open) return;
    if (document.pointerLockElement) document.exitPointerLock();
    if (!host.isConnected) document.body.append(host);
    part('.count').textContent = part('small').textContent = ''; part('.bar').hidden = true; part('.earn').textContent = 'Loading';
    card.showModal();
    try {
      const { g, MAX } = await game();
      if (g.load) await Promise.race([g.load(), new Promise(r => setTimeout(r, 1000))]);
      let n = 0;
      try { n = Math.floor(g.stars()) || 0; } catch {}
      n = Math.max(0, Math.min(MAX, Math.max(n, +saved('lga-best')[g.id] || 0, +saved('lga-cloud')[g.id] || 0)));
      part('.count').textContent = `You have ${n} of ${MAX} stars`;
      part('.bar').hidden = false; part('.bar i').style.width = n / MAX * 100 + '%';
      part('.earn').textContent = g.earn;
      part('small').textContent = `Stars count in the Little Guy Arcade. Play with: ${g.how[0].toLowerCase() + g.how.slice(1)}${/[.!]$/.test(g.how) ? '' : '.'}`;
    } catch { part('.earn').textContent = "This couldn't load. Check your connection and try again."; }
  }

  // ---------- the button ----------
  function make(p) {
    const b = el('button');
    b.type = 'button'; b.dataset.arcadeInfo = ''; b.className = p.cls || '';
    b.innerHTML = ICON; b.setAttribute('aria-label', PLAIN);
    if (!p.icon) { b.firstChild.style.marginRight = '.35em'; b.append(PLAIN); }
    b.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); open(); });
    return b;
  }
  function place() {
    for (const p of places) for (const at of document.querySelectorAll(p.in || p.after || p.before)) {
      if (p.in ? at.querySelector(':scope > [data-arcade-info]') : (p.after ? at.nextElementSibling : at.previousElementSibling)?.matches('[data-arcade-info]')) continue;
      if (p.in) at.append(make(p)); else at[p.after ? 'after' : 'before'](make(p));
    }
  }
  function start() {
    if (typeof places === 'string') {
      const side = places.endsWith('left') ? 'left' : 'right';
      const b = make({ icon: true });
      b.style.cssText = `position:fixed;z-index:50;${side}:max(8px,env(safe-area-inset-${side}));bottom:max(8px,env(safe-area-inset-bottom));width:40px;height:40px;margin:0;padding:0;display:grid;place-items:center;border:0;border-radius:50%;background:#14233f;color:#ffc72e;font-size:21px;opacity:.6;cursor:pointer;touch-action:manipulation`;
      b.title = PLAIN;
      document.body.append(b);
      document.addEventListener('pointerlockchange', () => { b.style.visibility = document.pointerLockElement ? 'hidden' : ''; });
      return;
    }
    const css = places.map(p => p.css || '').join('');
    if (css) { const s = el('style', css); document.head.append(s); }
    place();
    // Many menus are built when they open. Look again soon after the page changes, a few times a second at most.
    let due = 0;
    new MutationObserver(() => { due ||= setTimeout(() => { due = 0; place(); }, 120); }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
  // External game repos already load this file. Pull in the starter kit so they keep analytics and cloud stars without a rewrite.
  if (!window.LittleGuy && !document.querySelector('script[src*="kit/littleguy.js"]')) {
    const s = document.createElement('script');
    s.src = '/games/kit/littleguy.js';
    s.defer = true;
    document.head.appendChild(s);
  }
})();
