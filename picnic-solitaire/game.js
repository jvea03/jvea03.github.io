(() => {
  const KEY = 'picnic-solitaire-1';
  const $ = id => document.getElementById(id);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const state = Object.assign({ wins: 0, draw3wins: 0, cleanWins: 0 }, load());
  const SUITS = [
    { id: 'strawberry', icon: '🍓', warm: true },
    { id: 'lemon', icon: '🍋', warm: true },
    { id: 'blueberry', icon: '🫐', warm: false },
    { id: 'leaf', icon: '🍃', warm: false },
  ];
  const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];

  let draw = 1, stock = [], waste = [], found = [[],[],[],[]], tab = [[],[],[],[],[],[],[]];
  let sel = null, history = [], peekUsed = false, undos = 0, won = false;

  function deck() {
    const cards = [];
    for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) cards.push({ s, r, up: false });
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
  }
  function snapshot() {
    history.push(JSON.stringify({ stock, waste, found, tab, peekUsed, won }));
    if (history.length > 80) history.shift();
  }
  function restore() {
    if (!history.length) return;
    const s = JSON.parse(history.pop());
    ({ stock, waste, found, tab, peekUsed, won } = s);
    undos++; sel = null; paint();
  }
  function deal() {
    const cards = deck();
    stock = []; waste = []; found = [[],[],[],[]]; tab = [[],[],[],[],[],[],[]];
    history = []; sel = null; peekUsed = false; undos = 0; won = false;
    for (let i = 0; i < 7; i++) for (let j = i; j < 7; j++) {
      const c = cards.pop();
      c.up = j === i;
      tab[j].push(c);
    }
    stock = cards;
    paint();
    $('status').textContent = 'Build down in alternating picnic colors. Aces start the baskets.';
  }
  function color(c) { return SUITS[c.s].warm; }
  function canTab(card, pile) {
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
    if (!stock.length) { stock = waste.reverse().map(c => ({ ...c, up: false })); waste = []; paint(); return; }
    for (let i = 0; i < draw && stock.length; i++) { const c = stock.pop(); c.up = true; waste.push(c); }
    sel = null; paint();
  }

  function takeSelected() {
    if (!sel) return null;
    if (sel.where === 'waste') return waste.length ? [waste[waste.length - 1]] : null;
    if (sel.where === 'found') return found[sel.i].length ? [found[sel.i][found[sel.i].length - 1]] : null;
    if (sel.where === 'tab') return tab[sel.i].slice(sel.k);
    return null;
  }
  function removeSelected() {
    if (sel.where === 'waste') waste.pop();
    else if (sel.where === 'found') found[sel.i].pop();
    else { tab[sel.i].splice(sel.k); flip(tab[sel.i]); }
  }

  function clickPile(where, i, k) {
    if (won) return;
    if (where === 'stock') { drawStock(); return; }
    if (!sel) {
      if (where === 'waste' && waste.length) sel = { where, i: 0, k: waste.length - 1 };
      else if (where === 'found' && found[i].length) sel = { where, i, k: found[i].length - 1 };
      else if (where === 'tab' && tab[i][k] && tab[i][k].up) sel = { where, i, k };
      paint(); return;
    }
    // try move
    const cards = takeSelected();
    if (!cards || !cards.length) { sel = null; paint(); return; }
    const head = cards[0];
    let moved = false;
    if (where === 'found' && cards.length === 1 && canFound(head, found[i])) {
      snapshot(); removeSelected(); found[i].push(head); moved = true;
    } else if (where === 'tab' && canTab(head, tab[i])) {
      snapshot(); removeSelected(); tab[i].push(...cards); moved = true;
    } else if (where === sel.where && i === sel.i) {
      sel = null; paint(); return;
    }
    sel = null;
    if (moved) { if (window.PlayPolish) PlayPolish.sound('good'); checkWin(); }
    else if (window.PlayPolish) PlayPolish.sound('tap');
    paint();
  }

  function autoFound() {
    let moved = false;
    snapshot();
    const tryCard = (card, remove) => {
      for (let i = 0; i < 4; i++) if (canFound(card, found[i])) { remove(); found[i].push(card); return true; }
      return false;
    };
    if (waste.length && tryCard(waste[waste.length - 1], () => waste.pop())) moved = true;
    for (let t = 0; t < 7; t++) {
      const pile = tab[t];
      if (pile.length && pile[pile.length - 1].up && tryCard(pile[pile.length - 1], () => { pile.pop(); flip(pile); })) moved = true;
    }
    if (!moved) history.pop();
    checkWin(); paint();
  }

  function peek() {
    if (peekUsed) { $('status').textContent = 'The picnic peek is already used this deal.'; return; }
    for (const pile of tab) {
      const hidden = pile.find(c => !c.up);
      if (hidden) {
        peekUsed = true;
        $('status').textContent = `Picnic peek: a hidden card is ${RANKS[hidden.r]} ${SUITS[hidden.s].icon}.`;
        return;
      }
    }
    $('status').textContent = 'No hidden cards left to peek.';
  }

  function checkWin() {
    if (found.every(p => p.length === 13)) {
      won = true;
      state.wins = (state.wins || 0) + 1;
      if (draw === 3) state.draw3wins = (state.draw3wins || 0) + 1;
      if (!undos) state.cleanWins = (state.cleanWins || 0) + 1;
      save(state);
      $('status').textContent = 'Picnic complete! Every basket is full.';
      if (window.PlayPolish) PlayPolish.win();
      $('wins').textContent = state.wins;
    }
  }

  function cardEl(c, where, i, k) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'card' + (c.up ? '' : ' back');
    if (sel && sel.where === where && sel.i === i && k >= sel.k) b.classList.add('sel');
    if (c.up) {
      b.innerHTML = `<span>${RANKS[c.r]}</span><span class="suit ${SUITS[c.s].warm ? 'warm' : 'cool'}">${SUITS[c.s].icon}</span>`;
      b.setAttribute('aria-label', `${RANKS[c.r]} of ${SUITS[c.s].id}`);
    } else b.setAttribute('aria-label', 'Face-down card');
    b.style.top = (where === 'tab' ? k * 22 : 0) + 'px';
    b.onclick = e => { e.stopPropagation(); clickPile(where, i, k); };
    return b;
  }

  function paint() {
    const top = $('toprow');
    top.replaceChildren();
    const stockP = pileBox('stock', 0, stock.length ? [{ up: false }] : []);
    top.append(stockP);
    const wasteP = document.createElement('div');
    wasteP.className = 'pile';
    wasteP.onclick = () => clickPile('waste', 0, 0);
    if (waste.length) wasteP.append(cardEl(waste[waste.length - 1], 'waste', 0, 0));
    top.append(wasteP);
    const spacer = document.createElement('div');
    top.append(spacer);
    found.forEach((p, i) => {
      const box = document.createElement('div');
      box.className = 'pile';
      box.onclick = () => clickPile('found', i, 0);
      if (p.length) box.append(cardEl(p[p.length - 1], 'found', i, 0));
      top.append(box);
    });
    const board = $('tableau');
    board.replaceChildren();
    tab.forEach((pile, i) => {
      const box = document.createElement('div');
      box.className = 'pile';
      box.style.minHeight = (88 + Math.max(0, pile.length - 1) * 22) + 'px';
      box.onclick = () => clickPile('tab', i, Math.max(0, pile.length - 1));
      pile.forEach((c, k) => box.append(cardEl(c, 'tab', i, k)));
      board.append(box);
    });
    $('wins').textContent = state.wins || 0;
  }
  function pileBox(where, i, cards) {
    const box = document.createElement('div');
    box.className = 'pile';
    box.onclick = () => clickPile(where, i, 0);
    if (cards.length) box.append(cardEl(cards[0], where, i, 0));
    return box;
  }

  $('new1').onclick = () => { draw = 1; deal(); };
  $('new3').onclick = () => { draw = 3; deal(); };
  $('undo').onclick = restore;
  $('auto').onclick = autoFound;
  $('peek').onclick = peek;
  deal();
  window.PicnicSolitaire = {
    state: () => state,
    winNow() {
      // Test helper: place a finished foundation state.
      found = SUITS.map((_, s) => RANKS.map((_, r) => ({ s, r, up: true })));
      tab = [[],[],[],[],[],[],[]]; stock = []; waste = [];
      checkWin(); paint();
    },
  };
})();
