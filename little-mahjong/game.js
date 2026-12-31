(() => {
  const KEY = 'little-mahjong-1';
  const $ = id => document.getElementById(id);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const state = Object.assign({ wins: 0, clean: 0 }, load());
  const FACES = ['🍓', '🍋', '🫐', '🍃', '🧀', '🍪', '🍎', '🍇', '🥕'];

  let layoutName = 'turtle';
  function slots() {
    const out = [];
    if (layoutName === 'tower') {
      for (let z = 0; z < 3; z++) for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) out.push({ x, y, z });
      return out;
    }
    for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) out.push({ x, y, z: 0 });
    for (let y = 1; y < 3; y++) for (let x = 1; x < 5; x++) out.push({ x, y, z: 1 });
    for (let y = 1; y < 3; y++) for (let x = 2; x < 4; x++) out.push({ x, y, z: 2 });
    return out;
  }

  let tiles = [], sel = null, hints = 0, won = false;

  function covers(a, b) { return a.z === b.z + 1 && Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1; }
  function alive() { return tiles.filter(t => !t.gone); }
  function blockedAbove(t, list) { return list.some(o => !o.gone && covers(o, t)); }
  function sideBlocked(t, list, dx) {
    return list.some(o => !o.gone && o.z === t.z && o.y === t.y && o.x === t.x + dx);
  }
  function isFree(t, list = tiles) {
    if (t.gone || blockedAbove(t, list)) return false;
    return !sideBlocked(t, list, -1) || !sideBlocked(t, list, 1);
  }

  function deal() {
    const layout = slots();
    const faces = [];
    const n = slots().length;
    for (let i = 0; i < n / 4; i++) { const f = FACES[i % FACES.length]; faces.push(f, f, f, f); }
    // Build a solvable deal: repeatedly assign a pair to two currently free slots, filling from the top down in reverse.
    const open = layout.map((s, i) => ({ ...s, i, gone: false, face: '' }));
    const order = [];
    const bag = faces.slice();
    while (order.length < open.length) {
      const free = open.filter(t => !t.gone && isFree(t, open));
      if (free.length < 2) break;
      const a = free[Math.floor(Math.random() * free.length)];
      let b = free[Math.floor(Math.random() * free.length)];
      if (b === a) b = free.find(x => x !== a);
      const face = bag.pop();
      a.face = face; b.face = face; a.gone = true; b.gone = true;
      order.push(a, b);
    }
    tiles = layout.map((s, i) => ({ ...s, face: open[i].face, gone: false }));
    // If reverse fill failed, fall back to a simple paired fill.
    if (tiles.some(t => !t.face)) {
      const shuffled = faces.sort(() => Math.random() - 0.5);
      tiles.forEach((t, i) => { t.face = shuffled[i]; });
    }
    sel = null; hints = 0; won = false;
    paint();
    $('status').textContent = 'Match two free tiles with the same picture.';
  }

  function metrics() {
    const board = $('board');
    const w = Math.max(280, board.clientWidth || 320);
    const tw = Math.floor((w - 28) / 6.35);
    const th = Math.round(tw * 1.18);
    return { tw, th, sx: tw + 3, sy: th + 4 };
  }
  function paint() {
    const board = $('board');
    board.replaceChildren();
    const m = metrics();
    board.style.height = (24 + 4 * m.sy + 16) + 'px';
    const left = alive().length;
    $('left').textContent = left;
    tiles.forEach((t, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tile' + (t.gone ? ' gone' : '') + (isFree(t) ? ' free' : '') + (sel === i ? ' sel' : '');
      b.style.width = m.tw + 'px';
      b.style.height = m.th + 'px';
      b.style.fontSize = Math.max(16, Math.round(m.tw * 0.48)) + 'px';
      b.style.left = (8 + t.x * m.sx + t.z * 5) + 'px';
      b.style.top = (10 + t.y * m.sy - t.z * 7) + 'px';
      b.style.zIndex = String(10 + t.z * 10 + t.y);
      b.textContent = t.face;
      b.disabled = t.gone || !isFree(t);
      b.setAttribute('aria-label', t.gone ? 'Matched tile' : `Tile ${t.face}${isFree(t) ? ', free' : ', blocked'}`);
      b.onclick = () => pick(i);
      board.append(b);
    });
    $('wins').textContent = state.wins || 0;
  }

  function pick(i) {
    if (won || tiles[i].gone || !isFree(tiles[i])) return;
    if (sel == null) { sel = i; paint(); return; }
    if (sel === i) { sel = null; paint(); return; }
    if (tiles[sel].face === tiles[i].face) {
      tiles[sel].gone = true; tiles[i].gone = true; sel = null;
      if (window.PlayPolish) PlayPolish.sound('good');
      if (!alive().length) finish();
      else if (!hasMove()) $('status').textContent = 'No free matches left. Shuffle or start a new board.';
      paint();
      return;
    }
    sel = i;     paint();
  }
  $('undo')?.addEventListener('click', () => {});

  function hasMove() {
    const free = tiles.map((t, i) => isFree(t) ? i : -1).filter(i => i >= 0);
    for (let a = 0; a < free.length; a++) for (let b = a + 1; b < free.length; b++) {
      if (tiles[free[a]].face === tiles[free[b]].face) return true;
    }
    return false;
  }

  function hint() {
    const free = tiles.map((t, i) => isFree(t) ? i : -1).filter(i => i >= 0);
    for (let a = 0; a < free.length; a++) for (let b = a + 1; b < free.length; b++) {
      if (tiles[free[a]].face === tiles[free[b]].face) {
        hints++;
        sel = free[a];
        $('status').textContent = 'A matching pair is highlighted. Tap the other free tile with the same picture.';
        paint();
        return;
      }
    }
    $('status').textContent = 'No free match right now.';
  }

  function shuffle() {
    const live = alive();
    const faces = live.map(t => t.face).sort(() => Math.random() - 0.5);
    live.forEach((t, i) => { t.face = faces[i]; });
    sel = null; paint();
    $('status').textContent = 'Tiles shuffled.';
  }

  function finish() {
    won = true;
    state.wins = (state.wins || 0) + 1;
    if (!hints) state.clean = (state.clean || 0) + 1;
    save(state);
    $('status').textContent = 'Board cleared!';
    paint();
    if (window.PlayPolish) PlayPolish.win();
  }

  addEventListener('resize', () => { if (tiles.length) paint(); });
  $('turtle').onclick = () => { layoutName = 'turtle'; deal(); };
  $('tower').onclick = () => { layoutName = 'tower'; deal(); };
  $('new').onclick = deal;
  $('hint').onclick = hint;
  $('shuffle').onclick = shuffle;
  deal();
  window.LittleMahjong = {
    state: () => state,
    clearNow() { tiles.forEach(t => { t.gone = true; }); finish(); },
    freeCount() { return tiles.filter(t => isFree(t)).length; },
  };
})();
