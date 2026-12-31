(() => {
  const KEY = 'little-mahjong-1';
  const $ = id => document.getElementById(id);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const state = Object.assign({ wins: 0, clean: 0, cleared: {}, theme: 'picnic' }, load());
  const FACES = {
    picnic: ['Berry', 'Lemon', 'Leaf', 'Cheese', 'Cookie', 'Apple', 'Grape', 'Carrot', 'Pie'],
    garden: ['Bloom', 'Bee', 'Drop', 'Sprout', 'Sun', 'Gate', 'Pot', 'Kite', 'Moon'],
    night: ['Star', 'Owl', 'Key', 'Boat', 'Lantern', 'Moth', 'Crown', 'Horn', 'Flag'],
  };
  const COLORS = ['#e85d4c', '#f0c14b', '#5b8def', '#3f9d5a', '#f0c14b', '#d9a066', '#e85d4c', '#7b5ea7', '#e08a3c'];

  let layoutName = 'turtle', tiles = [], sel = null, hints = 0, won = false;

  function layout() { return MahjongLayouts.LAYOUTS.find(l => l.id === layoutName) || MahjongLayouts.LAYOUTS[0]; }
  function slots() { return layout().slots.map(s => ({ ...s })); }
  function covers(a, b) { return a.z === b.z + 1 && Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1; }
  function alive() { return tiles.filter(t => !t.gone); }
  function blockedAbove(t, list) { return list.some(o => !o.gone && covers(o, t)); }
  function sideBlocked(t, list, dx) { return list.some(o => !o.gone && o.z === t.z && o.y === t.y && o.x === t.x + dx); }
  function isFree(t, list = tiles) {
    if (t.gone || blockedAbove(t, list)) return false;
    return !sideBlocked(t, list, -1) || !sideBlocked(t, list, 1);
  }
  function unlocked(i) { return i === 0 || !!state.cleared[MahjongLayouts.LAYOUTS[i - 1].id]; }
  function themeName() {
    const n = Object.keys(state.cleared).length;
    if (n >= 16) return 'night';
    if (n >= 8) return 'garden';
    return 'picnic';
  }

  function paintLayouts() {
    const box = $('layouts');
    if (!box) return;
    box.replaceChildren();
    MahjongLayouts.LAYOUTS.forEach((lv, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.disabled = !unlocked(i);
      b.textContent = lv.name + (state.cleared[lv.id] ? ' ★' : '');
      b.onclick = () => { layoutName = lv.id; deal(); };
      box.append(b);
    });
  }

  function deal() {
    const layoutSlots = slots();
    const faces = FACES[themeName()];
    const bag = [];
    for (let i = 0; i < layoutSlots.length / 2; i++) { const f = faces[i % faces.length]; bag.push(f, f); }
    const open = layoutSlots.map((s, i) => ({ ...s, i, gone: false, face: '' }));
    while (open.some(t => !t.gone)) {
      const free = open.filter(t => !t.gone && isFree(t, open));
      if (free.length < 2) break;
      const a = free[Math.floor(Math.random() * free.length)];
      let b = free[Math.floor(Math.random() * free.length)];
      if (b === a) b = free.find(x => x !== a);
      const face = bag.pop();
      a.face = face; b.face = face; a.gone = true; b.gone = true;
    }
    tiles = layoutSlots.map((s, i) => ({ ...s, face: open[i].face, gone: false }));
    if (tiles.some(t => !t.face)) {
      const shuffled = bag.concat(tiles.filter(t => t.face).map(t => t.face));
      tiles.forEach((t, i) => { if (!t.face) t.face = faces[i % faces.length]; });
    }
    sel = null; hints = 0; won = false;
    paintLayouts(); paint();
    $('status').textContent = layout().name + ': match two free tiles with the same picture.';
    if (window.PlayPolish) PlayPolish.sound('deal');
  }

  function metrics() {
    const board = $('board');
    const w = Math.max(280, board.clientWidth || 320);
    const cols = Math.max(...tiles.map(t => t.x), 5) + 1;
    const tw = Math.floor((w - 28) / (cols + 0.4));
    const th = Math.round(tw * 1.18);
    return { tw, th, sx: tw + 3, sy: th + 4 };
  }
  function paint() {
    const board = $('board');
    board.replaceChildren();
    const m = metrics();
    const rows = Math.max(...tiles.map(t => t.y), 3) + 1;
    board.style.height = (24 + rows * m.sy + 16) + 'px';
    $('left').textContent = alive().length;
    tiles.forEach((t, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tile' + (t.gone ? ' gone' : '') + (isFree(t) ? ' free' : '') + (sel === i ? ' sel' : '');
      b.style.width = m.tw + 'px'; b.style.height = m.th + 'px';
      b.style.fontSize = Math.max(11, Math.round(m.tw * 0.22)) + 'px';
      b.style.left = (8 + t.x * m.sx + t.z * 5) + 'px';
      b.style.top = (10 + t.y * m.sy - t.z * 7) + 'px';
      b.style.zIndex = String(10 + t.z * 10 + t.y);
      b.style.background = t.gone ? '' : '#fff8e4';
      b.innerHTML = `<i style="display:block;width:46%;height:28%;border-radius:99px;background:${COLORS[Math.abs(hash(t.face)) % COLORS.length]}"></i><span>${t.face}</span>`;
      b.disabled = t.gone || !isFree(t);
      b.setAttribute('aria-label', t.gone ? 'Matched tile' : `Tile ${t.face}${isFree(t) ? ', free' : ', blocked'}`);
      b.onclick = () => pick(i);
      board.append(b);
    });
    $('wins').textContent = state.wins || 0;
    $('layoutName').textContent = layout().name;
  }
  function hash(s) { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0; return h; }

  function pick(i) {
    if (won || tiles[i].gone || !isFree(tiles[i])) return;
    if (sel == null) { sel = i; if (window.PlayPolish) PlayPolish.sound('tap'); paint(); return; }
    if (sel === i) { sel = null; paint(); return; }
    if (tiles[sel].face === tiles[i].face) {
      tiles[sel].gone = true; tiles[i].gone = true; sel = null;
      if (window.PlayPolish) { PlayPolish.sound('good'); PlayPolish.burst(innerWidth / 2, innerHeight / 2, '#ffc72e', 8); }
      if (!alive().length) finish();
      else if (!hasMove()) $('status').textContent = 'No free matches left. Shuffle or start a new board.';
      paint();
      return;
    }
    sel = i;
    if (window.PlayPolish) { PlayPolish.sound('bad'); PlayPolish.bump(); }
    paint();
  }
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
        hints++; sel = free[a];
        $('status').textContent = 'A matching pair is highlighted. Tap the other free tile with the same picture.';
        if (window.PlayPolish) PlayPolish.sound('hint');
        paint(); return;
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
    state.cleared[layoutName] = true;
    save(state);
    $('status').textContent = layout().name + ' cleared!';
    paintLayouts(); paint();
    if (window.PlayPolish) PlayPolish.win();
  }

  addEventListener('resize', () => { if (tiles.length) paint(); });
  $('turtle').onclick = () => { layoutName = 'turtle'; deal(); };
  $('tower').onclick = () => { layoutName = 'tower'; deal(); };
  $('new').onclick = deal;
  $('hint').onclick = hint;
  $('shuffle').onclick = shuffle;
  $('daily').onclick = () => {
    const d = new Date();
    const n = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
    layoutName = MahjongLayouts.LAYOUTS[n % MahjongLayouts.LAYOUTS.length].id;
    deal();
  };
  deal();
  window.LittleMahjong = {
    state: () => state,
    clearNow() { tiles.forEach(t => { t.gone = true; }); finish(); },
    freeCount() { return tiles.filter(t => isFree(t)).length; },
    layoutCount: () => MahjongLayouts.LAYOUTS.length,
    open(id) { layoutName = id; deal(); },
  };
})();
