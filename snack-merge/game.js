(() => {
  const KEY = 'snack-merge-1';
  const $ = id => document.getElementById(id);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const state = Object.assign({ best: 0, bestTile: 0, wins: 0, cleared: {}, skin: 'classic' }, load());
  const SNACKS = [
    null,
    { name: 'Crumb', color: '#e8c39a' },
    { name: 'Cookie', color: '#d9a066' },
    { name: 'Cheese', color: '#f0c14b' },
    { name: 'Berry', color: '#e85d4c' },
    { name: 'Sandwich', color: '#f3d2a2' },
    { name: 'Pie', color: '#e08a3c' },
    { name: 'Cake', color: '#f4a6c1' },
    { name: 'Basket', color: '#c9844a' },
    { name: 'Feast', color: '#7dbe6a' },
    { name: 'Picnic', color: '#6fc3fb' },
    { name: 'Parade', color: '#ffc72e' },
  ];

  let board = [], score = 0, won = false, over = false, size = 4, moves = 0, limit = 0, goal = 0, mode = 'endless', allowUndo = true, rushLeft = 0, rushTimer = 0;
  let prev = null;

  function empty() { return Array(size * size).fill(0); }
  function spawn() {
    const free = board.map((v, i) => v ? -1 : i).filter(i => i >= 0);
    if (!free.length) return;
    board[free[Math.floor(Math.random() * free.length)]] = Math.random() < 0.9 ? 1 : 2;
  }
  function show(id) { for (const s of ['home', 'play']) $(s).hidden = s !== id; }

  function paintHome() {
    const box = $('levels');
    box.replaceChildren();
    SnackLevels.LEVELS.forEach((lv, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.disabled = i > 0 && !state.cleared[SnackLevels.LEVELS[i - 1].id];
      b.textContent = lv.name + (state.cleared[lv.id] ? ' ★' : '');
      b.title = lv.blurb;
      b.onclick = () => startLevel(lv);
      box.append(b);
    });
    const ch = $('challenges');
    ch.replaceChildren();
    SnackLevels.CHALLENGES.forEach(c => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = c.name; b.title = c.blurb;
      b.onclick = () => startChallenge(c.id);
      ch.append(b);
    });
    const skins = $('skins');
    skins.replaceChildren();
    SnackLevels.SKINS.forEach(s => {
      const b = document.createElement('button');
      b.type = 'button';
      b.disabled = Object.keys(state.cleared).length < s.need;
      b.textContent = s.name;
      b.onclick = () => { state.skin = s.id; save(state); document.body.dataset.skin = s.id; };
      skins.append(b);
    });
    $('best').textContent = state.best || 0;
    show('home');
  }

  function startLevel(lv) {
    mode = 'level'; size = 4; goal = lv.goal; limit = lv.moves; allowUndo = true;
    begin(lv.name + ': ' + lv.blurb);
    window._snackLevel = lv;
  }
  function startChallenge(id) {
    mode = id; goal = id === 'daily' ? 7 : 0; limit = 0; allowUndo = id !== 'noundo'; size = id === 'tiny' ? 3 : 4;
    rushLeft = id === 'rush' ? 90 : 0;
    begin(SnackLevels.CHALLENGES.find(c => c.id === id).blurb);
  }
  function begin(text) {
    board = empty(); score = 0; won = false; over = false; moves = 0; prev = null;
    spawn(); spawn(); show('play'); paint();
    $('status').textContent = text || 'Swipe or use arrows. Matching snacks merge.';
    clearInterval(rushTimer);
    if (mode === 'rush') rushTimer = setInterval(() => { rushLeft--; $('clock').textContent = rushLeft; if (rushLeft <= 0) { over = true; clearInterval(rushTimer); $('status').textContent = 'Time! Score ' + score; if (window.PlayPolish) PlayPolish.lose(); } }, 1000);
    $('clock').textContent = mode === 'rush' ? rushLeft : (limit ? limit : '∞');
  }

  function slide(line) {
    const vals = line.filter(Boolean);
    const out = [];
    let gained = 0;
    for (let i = 0; i < vals.length; i++) {
      if (vals[i] === vals[i + 1]) { const n = vals[i] + 1; out.push(n); gained += 2 ** n; i++; }
      else out.push(vals[i]);
    }
    while (out.length < size) out.push(0);
    return { out, gained };
  }
  function move(dir) {
    if (over) return;
    const before = board.join(',');
    let gained = 0;
    const next = empty();
    for (let i = 0; i < size; i++) {
      let line = [];
      for (let j = 0; j < size; j++) {
        if (dir === 'left') line.push(board[i * size + j]);
        if (dir === 'right') line.push(board[i * size + (size - 1 - j)]);
        if (dir === 'up') line.push(board[j * size + i]);
        if (dir === 'down') line.push(board[(size - 1 - j) * size + i]);
      }
      const slid = slide(line);
      gained += slid.gained;
      for (let j = 0; j < size; j++) {
        const v = slid.out[j];
        if (dir === 'left') next[i * size + j] = v;
        if (dir === 'right') next[i * size + (size - 1 - j)] = v;
        if (dir === 'up') next[j * size + i] = v;
        if (dir === 'down') next[(size - 1 - j) * size + i] = v;
      }
    }
    if (next.join(',') === before) return;
    prev = { board: board.slice(), score, moves };
    board = next; score += gained; moves++; spawn();
    if (window.PlayPolish) PlayPolish.sound(gained ? 'merge' : 'tap');
    if (gained && window.PlayPolish) PlayPolish.burst(innerWidth / 2, innerHeight / 2, '#ffc72e', 6);
    const top = Math.max(...board);
    state.best = Math.max(state.best || 0, score);
    state.bestTile = Math.max(state.bestTile || 0, top);
    if (limit) $('clock').textContent = Math.max(0, limit - moves);
    if (goal && top >= goal && !won) {
      won = true;
      if (mode === 'level' && window._snackLevel) state.cleared[window._snackLevel.id] = true;
      state.wins = (state.wins || 0) + 1;
      $('status').textContent = 'Goal reached!';
      if (window.PlayPolish) PlayPolish.win();
    } else if (top >= 11 && !won) {
      won = true; state.wins = (state.wins || 0) + 1;
      $('status').textContent = 'Picnic parade! Keep going for a higher score.';
      if (window.PlayPolish) PlayPolish.win();
    }
    if (limit && moves >= limit && !won) { over = true; $('status').textContent = 'Out of moves.'; if (window.PlayPolish) PlayPolish.lose(); }
    if (!canMove()) { over = true; $('status').textContent = 'No more merges. Score ' + score + '.'; }
    save(state); paint();
  }
  function canMove() {
    if (board.includes(0)) return true;
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      const v = board[r * size + c];
      if (c < size - 1 && board[r * size + c + 1] === v) return true;
      if (r < size - 1 && board[(r + 1) * size + c] === v) return true;
    }
    return false;
  }
  function paint() {
    const box = $('board');
    box.replaceChildren();
    box.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
    board.forEach(v => {
      const d = document.createElement('div');
      d.className = 'cell' + (v ? ' filled' : '');
      if (v) {
        d.style.background = SNACKS[v].color;
        d.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="22" r="12" fill="#fff8e4" stroke="#14233f" stroke-width="2"/><circle cx="16" cy="20" r="2" fill="#14233f"/><circle cx="24" cy="20" r="2" fill="#14233f"/><path d="M15 26q5 4 10 0" fill="none" stroke="#a33" stroke-width="2"/></svg><b>${SNACKS[v].name}</b>`;
      }
      box.append(d);
    });
    $('score').textContent = score;
    $('bestPlay').textContent = state.best || 0;
  }

  let sx = 0, sy = 0;
  $('board').addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
  $('board').addEventListener('pointerup', e => {
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.hypot(dx, dy) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
    else move(dy > 0 ? 'down' : 'up');
  });
  addEventListener('keydown', e => {
    if ($('play').hidden) return;
    const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    if (map[e.key]) { e.preventDefault(); move(map[e.key]); }
  });
  $('undo').onclick = () => { if (!allowUndo || !prev) return; board = prev.board.slice(); score = prev.score; moves = prev.moves; over = false; paint(); };
  $('new').onclick = () => begin();
  $('homeBtn').onclick = paintHome;
  $('endless').onclick = () => { mode = 'endless'; size = 4; goal = 0; limit = 0; allowUndo = true; begin(); };
  $('left').onclick = () => move('left');
  $('right').onclick = () => move('right');
  $('up').onclick = () => move('up');
  $('down').onclick = () => move('down');
  paintHome();
  window.SnackMerge = {
    state: () => state,
    setBoard(values, nextScore) { size = 4; board = values.slice(); score = nextScore || 0; over = false; show('play'); paint(); },
    move,
    startLevel(id) { const lv = SnackLevels.LEVELS.find(x => x.id === id) || SnackLevels.LEVELS[0]; startLevel(lv); },
    levelCount: () => SnackLevels.LEVELS.length,
  };
})();
