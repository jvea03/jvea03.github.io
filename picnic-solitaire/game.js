(() => {
  const KEY = 'picnic-solitaire-1';
  const $ = id => document.getElementById(id);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const state = Object.assign({ wins: 0, draw3wins: 0, cleanWins: 0, byMode: {}, daily: {}, theme: 'meadow', streak: 0, lastDaily: '' }, load());
  const SUITS = [
    { id: 'strawberry', mark: 'S', warm: true, color: '#c2185b' },
    { id: 'lemon', mark: 'L', warm: true, color: '#c48a00' },
    { id: 'blueberry', mark: 'B', warm: false, color: '#1a4d8f' },
    { id: 'leaf', mark: 'F', warm: false, color: '#1f7a4d' },
  ];
  const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const THEMES = [
    { id: 'meadow', name: 'Meadow', need: 0 },
    { id: 'sunset', name: 'Sunset', need: 3 },
    { id: 'night', name: 'Night market', need: 8 },
    { id: 'snow', name: 'Snow picnic', need: 15 },
  ];

  let mode = 'klondike', draw = 1, stock = [], waste = [], found = [[],[],[],[]], tab = [];
  let free = [null, null, null, null], sel = null, history = [], peekUsed = false, undos = 0, won = false, daily = false;

  function rng(seed) {
    let a = seed >>> 0;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; }
  function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }

  function deck(seed) {
    const cards = [];
    for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) cards.push({ s, r, up: false });
    const rand = seed == null ? Math.random : rng(seed);
    for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
    return cards;
  }
  function snapshot() {
    history.push(JSON.stringify({ stock, waste, found, tab, free, peekUsed, won, mode, draw }));
    if (history.length > 80) history.shift();
  }
  function restore() {
    if (!history.length || (mode && $('noundo') && false)) return;
    const s = JSON.parse(history.pop());
    ({ stock, waste, found, tab, free, peekUsed, won, mode, draw } = s);
    undos++; sel = null; paint();
  }

  function deal(seed) {
    const cards = deck(seed);
    stock = []; waste = []; found = [[],[],[],[]]; tab = []; free = [null, null, null, null];
    history = []; sel = null; peekUsed = false; undos = 0; won = false;
    if (mode === 'klondike') {
      tab = [[],[],[],[],[],[],[]];
      for (let i = 0; i < 7; i++) for (let j = i; j < 7; j++) { const c = cards.pop(); c.up = j === i; tab[j].push(c); }
      stock = cards;
      $('status').textContent = 'Klondike: build down in alternating picnic colors. Aces start the four baskets.';
    } else if (mode === 'freecell') {
      tab = Array.from({ length: 8 }, () => []);
      cards.forEach((c, i) => { c.up = true; tab[i % 8].push(c); });
      $('status').textContent = 'FreeCell: every card is face up. Use the four picnic plates as spare spots.';
    } else if (mode === 'pyramid') {
      tab = [];
      let k = 0;
      for (let r = 0; r < 7; r++) { const row = []; for (let i = 0; i <= r; i++) { const c = cards[k++]; c.up = true; c.row = r; c.col = i; row.push(c); } tab.push(row); }
      stock = cards.slice(k);
      $('status').textContent = 'Pyramid: match two open cards that add to 13. Kings leave on their own.';
    } else if (mode === 'tripeaks') {
      tab = [];
      let k = 0;
      for (let r = 0; r < 4; r++) {
        const row = [];
        const n = r === 0 ? 3 : r === 1 ? 6 : r === 2 ? 9 : 10;
        for (let i = 0; i < n; i++) { const c = cards[k++]; c.up = r === 3; c.row = r; c.col = i; row.push(c); }
        tab.push(row);
      }
      stock = cards.slice(k);
      const first = stock.pop(); first.up = true; waste = [first];
      $('status').textContent = 'TriPeaks: play a card one rank above or below the waste card.';
    }
    applyTheme(); paint(); paintStats();
    if (window.PlayPolish) PlayPolish.sound('deal');
  }

  function color(c) { return SUITS[c.s].warm; }
  function canTab(card, pile) {
    if (mode === 'freecell') {
      if (!pile.length) return true;
      const top = pile[pile.length - 1];
      return color(top) !== color(card) && top.r === card.r + 1;
    }
    if (!pile.length) return card.r === 12;
    const top = pile[pile.length - 1];
    return top.up && color(top) !== color(card) && top.r === card.r + 1;
  }
  function canFound(card, pile) {
    if (!pile.length) return card.r === 0;
    const top = pile[pile.length - 1];
    return top.s === card.s && card.r === top.r + 1;
  }
  function flip(pile) { if (pile.length && !pile[pile.length - 1].up) pile[pile.length - 1].up = true; }

  function drawStock() {
    snapshot();
    if (mode === 'pyramid' || mode === 'tripeaks') {
      if (!stock.length) { stock = waste.slice(0, -1).reverse().map(c => ({ ...c, up: false })); waste = waste.slice(-1); paint(); return; }
      const c = stock.pop(); c.up = true; waste.push(c); sel = null; paint(); return;
    }
    if (!stock.length) { stock = waste.reverse().map(c => ({ ...c, up: false })); waste = []; paint(); return; }
    for (let i = 0; i < draw && stock.length; i++) { const c = stock.pop(); c.up = true; waste.push(c); }
    sel = null; paint();
  }

  function pyramidOpen(card) {
    if (!card || card.gone) return false;
    if (card.row === 6) return true;
    const below = tab[card.row + 1];
    const left = below && below[card.col], right = below && below[card.col + 1];
    return (!left || left.gone) && (!right || right.gone);
  }
  function peakOpen(card) {
    if (card.gone) return false;
    if (card.row === 3) return true;
    const below = tab[card.row + 1];
    if (card.row === 2) return !below[card.col] && !below[card.col + 1];
    if (card.row === 1) return !below[card.col * 1] ; // repaired below
    return false;
  }
  function triOpen(card) {
    if (!card || card.gone) return false;
    if (card.row === 3) return true;
    const below = tab[card.row + 1] || [];
    const gone = c => !c || c.gone;
    if (card.row === 2) return gone(below[card.col]) && gone(below[card.col + 1]);
    if (card.row === 1) return gone(below[card.col]) && gone(below[card.col + 1]);
    return gone(tab[1][card.col * 2]) && gone(tab[1][card.col * 2 + 1]);
  }

  function clickPyramid(card) {
    if (!pyramidOpen(card) && card.row < 6) return;
    if (card.r === 12) { snapshot(); card.gone = true; checkWin(); paint(); return; }
    if (!sel) { sel = { card }; paint(); return; }
    if (sel.card === card) { sel = null; paint(); return; }
    if (sel.card.r + card.r === 11) { snapshot(); sel.card.gone = true; card.gone = true; sel = null; checkWin(); paint(); if (window.PlayPolish) PlayPolish.sound('good'); return; }
    sel = { card }; paint();
  }
  function clickTri(card) {
    if (!triOpen(card) || !waste.length) return;
    const top = waste[waste.length - 1];
    const d = Math.abs(card.r - top.r);
    if (d === 1 || d === 12) {
      snapshot(); card.gone = true; waste.push(card); checkWin(); paint();
      if (window.PlayPolish) PlayPolish.sound('good');
    } else if (window.PlayPolish) { PlayPolish.sound('bad'); PlayPolish.bump(); }
  }

  function takeSelected() {
    if (!sel) return null;
    if (sel.where === 'waste') return waste.length ? [waste[waste.length - 1]] : null;
    if (sel.where === 'found') return found[sel.i].length ? [found[sel.i][found[sel.i].length - 1]] : null;
    if (sel.where === 'free') return free[sel.i] ? [free[sel.i]] : null;
    if (sel.where === 'tab') return tab[sel.i].slice(sel.k);
    return null;
  }
  function removeSelected() {
    if (sel.where === 'waste') waste.pop();
    else if (sel.where === 'found') found[sel.i].pop();
    else if (sel.where === 'free') free[sel.i] = null;
    else { tab[sel.i].splice(sel.k); flip(tab[sel.i]); }
  }

  function clickPile(where, i, k) {
    if (won) return;
    if (where === 'stock') { drawStock(); return; }
    if (mode === 'pyramid' || mode === 'tripeaks') return;
    if (!sel) {
      if (where === 'waste' && waste.length) sel = { where, i: 0, k: waste.length - 1 };
      else if (where === 'found' && found[i].length) sel = { where, i, k: found[i].length - 1 };
      else if (where === 'free' && free[i]) sel = { where, i, k: 0 };
      else if (where === 'tab' && tab[i][k] && tab[i][k].up) sel = { where, i, k };
      paint(); return;
    }
    const cards = takeSelected();
    if (!cards || !cards.length) { sel = null; paint(); return; }
    const head = cards[0];
    let moved = false;
    if (where === 'found' && cards.length === 1 && canFound(head, found[i])) {
      snapshot(); removeSelected(); found[i].push(head); moved = true;
    } else if (where === 'tab' && canTab(head, tab[i]) && (mode !== 'freecell' || cards.length === 1 || freecellRun(cards))) {
      snapshot(); removeSelected(); tab[i].push(...cards); moved = true;
    } else if (where === 'free' && cards.length === 1 && !free[i]) {
      snapshot(); removeSelected(); free[i] = head; moved = true;
    } else if (where === sel.where && i === sel.i) { sel = null; paint(); return; }
    sel = null;
    if (moved) { if (window.PlayPolish) PlayPolish.sound('good'); checkWin(); }
    else if (window.PlayPolish) PlayPolish.sound('tap');
    paint();
  }
  function freecellRun(cards) {
    for (let i = 0; i < cards.length - 1; i++) if (!(color(cards[i]) !== color(cards[i + 1]) && cards[i].r === cards[i + 1].r + 1)) return false;
    return true;
  }

  function autoFound() {
    if (mode !== 'klondike' && mode !== 'freecell') return;
    let moved = false; snapshot();
    const tryCard = (card, remove) => {
      for (let i = 0; i < 4; i++) if (canFound(card, found[i])) { remove(); found[i].push(card); return true; }
      return false;
    };
    if (waste.length && tryCard(waste[waste.length - 1], () => waste.pop())) moved = true;
    free.forEach((card, i) => { if (card && tryCard(card, () => { free[i] = null; })) moved = true; });
    for (let t = 0; t < tab.length; t++) {
      const pile = tab[t];
      if (pile.length && pile[pile.length - 1].up && tryCard(pile[pile.length - 1], () => { pile.pop(); flip(pile); })) moved = true;
    }
    if (!moved) history.pop();
    checkWin(); paint();
  }

  function peek() {
    if (mode !== 'klondike') { $('status').textContent = 'Picnic peek is for Klondike deals.'; return; }
    if (peekUsed) { $('status').textContent = 'The picnic peek is already used this deal.'; return; }
    for (const pile of tab) {
      const hidden = pile.find(c => !c.up);
      if (hidden) { peekUsed = true; $('status').textContent = `Picnic peek: a hidden card is ${RANKS[hidden.r]} ${SUITS[hidden.s].id}.`; return; }
    }
    $('status').textContent = 'No hidden cards left to peek.';
  }

  function checkWin() {
    let done = false;
    if (mode === 'klondike' || mode === 'freecell') done = found.every(p => p.length === 13);
    if (mode === 'pyramid') done = tab.flat().every(c => c.gone);
    if (mode === 'tripeaks') done = tab.flat().every(c => c.gone);
    if (!done) return;
    won = true;
    state.wins = (state.wins || 0) + 1;
    state.byMode[mode] = (state.byMode[mode] || 0) + 1;
    if (draw === 3) state.draw3wins = (state.draw3wins || 0) + 1;
    if (!undos) state.cleanWins = (state.cleanWins || 0) + 1;
    if (daily) {
      const d = today();
      state.daily[d] = true;
      const yest = new Date(); yest.setDate(yest.getDate() - 1);
      const y = `${yest.getFullYear()}-${String(yest.getMonth()+1).padStart(2,'0')}-${String(yest.getDate()).padStart(2,'0')}`;
      state.streak = state.lastDaily === y ? (state.streak || 0) + 1 : 1;
      state.lastDaily = d;
    }
    THEMES.forEach(t => { if (state.wins >= t.need) state.theme = state.theme || t.id; });
    save(state);
    $('status').textContent = 'Picnic complete!';
    if (window.PlayPolish) PlayPolish.win();
    paintStats();
  }

  function cardEl(c, where, i, k) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'card' + (c.up ? '' : ' back') + (c.gone ? ' gone' : '');
    if (sel && ((sel.card && sel.card === c) || (sel.where === where && sel.i === i && k >= sel.k))) b.classList.add('sel');
    if (c.up) {
      b.innerHTML = `<span>${RANKS[c.r]}</span><svg class="suit" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="7" fill="${SUITS[c.s].color}"/><circle cx="12" cy="6" r="2.2" fill="#3f9d5a"/></svg>`;
      b.setAttribute('aria-label', `${RANKS[c.r]} of ${SUITS[c.s].id}`);
    } else b.setAttribute('aria-label', 'Face-down card');
    b.style.top = (where === 'tab' && mode !== 'pyramid' && mode !== 'tripeaks' ? k * 22 : 0) + 'px';
    b.onclick = e => {
      e.stopPropagation();
      if (mode === 'pyramid') clickPyramid(c);
      else if (mode === 'tripeaks') clickTri(c);
      else clickPile(where, i, k);
    };
    return b;
  }

  function paint() {
    const top = $('toprow');
    top.replaceChildren();
    if (mode === 'pyramid' || mode === 'tripeaks') {
      const stockP = pileBox('stock', 0, stock.length ? [{ up: false }] : []);
      top.append(stockP);
      const wasteP = document.createElement('div'); wasteP.className = 'pile';
      if (waste.length) wasteP.append(cardEl(waste[waste.length - 1], 'waste', 0, 0));
      top.append(wasteP);
    } else {
      top.append(pileBox('stock', 0, stock.length ? [{ up: false }] : []));
      const wasteP = document.createElement('div'); wasteP.className = 'pile';
      wasteP.onclick = () => clickPile('waste', 0, 0);
      if (waste.length) wasteP.append(cardEl(waste[waste.length - 1], 'waste', 0, 0));
      top.append(wasteP);
      if (mode === 'freecell') free.forEach((c, i) => {
        const box = document.createElement('div'); box.className = 'pile';
        box.onclick = () => clickPile('free', i, 0);
        if (c) box.append(cardEl(c, 'free', i, 0));
        top.append(box);
      });
      else top.append(document.createElement('div'));
      found.forEach((p, i) => {
        const box = document.createElement('div'); box.className = 'pile';
        box.onclick = () => clickPile('found', i, 0);
        if (p.length) box.append(cardEl(p[p.length - 1], 'found', i, 0));
        top.append(box);
      });
    }
    const board = $('tableau');
    board.replaceChildren();
    board.style.gridTemplateColumns = mode === 'freecell' ? 'repeat(8,minmax(0,1fr))' : mode === 'pyramid' || mode === 'tripeaks' ? '1fr' : 'repeat(7,minmax(0,1fr))';
    if (mode === 'pyramid' || mode === 'tripeaks') {
      tab.forEach(row => {
        const line = document.createElement('div');
        line.className = 'peak';
        row.forEach(c => { if (!c.gone) line.append(cardEl(c, 'tab', c.col, 0)); });
        board.append(line);
      });
    } else {
      tab.forEach((pile, i) => {
        const box = document.createElement('div');
        box.className = 'pile';
        box.style.minHeight = (88 + Math.max(0, pile.length - 1) * 22) + 'px';
        box.onclick = () => clickPile('tab', i, Math.max(0, pile.length - 1));
        pile.forEach((c, k) => box.append(cardEl(c, 'tab', i, k)));
        board.append(box);
      });
    }
    $('wins').textContent = state.wins || 0;
  }
  function pileBox(where, i, cards) {
    const box = document.createElement('div');
    box.className = 'pile';
    box.onclick = () => clickPile(where, i, 0);
    if (cards.length) box.append(cardEl(cards[0], where, i, 0));
    return box;
  }
  function paintStats() {
    $('stats').textContent = `Wins ${state.wins || 0} · streak ${state.streak || 0} · Klondike ${state.byMode.klondike || 0} · FreeCell ${state.byMode.freecell || 0} · Pyramid ${state.byMode.pyramid || 0} · TriPeaks ${state.byMode.tripeaks || 0}`;
    const box = $('themes');
    if (!box) return;
    box.replaceChildren();
    THEMES.forEach(t => {
      const b = document.createElement('button');
      b.type = 'button'; b.disabled = (state.wins || 0) < t.need;
      b.textContent = t.name;
      b.onclick = () => { state.theme = t.id; save(state); applyTheme(); };
      box.append(b);
    });
  }
  function applyTheme() {
    document.body.dataset.theme = state.theme || 'meadow';
  }

  function startMode(next, drawN, isDaily) {
    mode = next; draw = drawN || 1; daily = !!isDaily;
    deal(isDaily ? hash('picnic:' + today() + ':' + mode) : null);
  }
  $('new1').onclick = () => startMode('klondike', 1, false);
  $('new3').onclick = () => startMode('klondike', 3, false);
  $('freecell').onclick = () => startMode('freecell', 1, false);
  $('pyramid').onclick = () => startMode('pyramid', 1, false);
  $('tripeaks').onclick = () => startMode('tripeaks', 1, false);
  $('daily').onclick = () => startMode(mode || 'klondike', draw, true);
  $('undo').onclick = restore;
  $('auto').onclick = autoFound;
  $('peek').onclick = peek;
  startMode('klondike', 1, false);
  window.PicnicSolitaire = {
    state: () => state,
    winNow() {
      mode = 'klondike';
      found = SUITS.map((_, s) => RANKS.map((_, r) => ({ s, r, up: true })));
      tab = [[],[],[],[],[],[],[]]; stock = []; waste = [];
      checkWin(); paint();
    },
    setMode(name) { startMode(name, 1, false); },
  };
})();
