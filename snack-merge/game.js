(() => {
  const KEY = 'snack-merge-1';
  const $ = id => document.getElementById(id);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const state = Object.assign({ best: 0, bestTile: 0, wins: 0 }, load());
  const SNACKS = [
    null,
    { icon: '🍞', name: 'Crumb' },
    { icon: '🍪', name: 'Cookie' },
    { icon: '🧀', name: 'Cheese' },
    { icon: '🍓', name: 'Berry' },
    { icon: '🥪', name: 'Sandwich' },
    { icon: '🥧', name: 'Pie' },
    { icon: '🎂', name: 'Cake' },
    { icon: '🧺', name: 'Basket' },
    { icon: '🍉', name: 'Feast' },
    { icon: '🎉', name: 'Picnic' },
    { icon: '👑', name: 'Parade' },
  ];

  let board = [], score = 0, won = false, over = false;

  function empty() { return Array(16).fill(0); }
  function spawn() {
    const free = board.map((v, i) => v ? -1 : i).filter(i => i >= 0);
    if (!free.length) return;
    board[free[Math.floor(Math.random() * free.length)]] = Math.random() < 0.9 ? 1 : 2;
  }
  function start() {
    board = empty(); score = 0; won = false; over = false;
    spawn(); spawn(); paint();
    $('status').textContent = 'Swipe or use arrows. Matching snacks merge.';
  }
  function slide(line) {
    const vals = line.filter(Boolean);
    const out = [];
    let gained = 0;
    for (let i = 0; i < vals.length; i++) {
      if (vals[i] === vals[i + 1]) { const n = vals[i] + 1; out.push(n); gained += 2 ** n; i++; }
      else out.push(vals[i]);
    }
    while (out.length < 4) out.push(0);
    return { out, gained };
  }
  function move(dir) {
    if (over) return;
    const before = board.join(',');
    let gained = 0;
    const next = empty();
    for (let i = 0; i < 4; i++) {
      let line = [];
      for (let j = 0; j < 4; j++) {
        if (dir === 'left') line.push(board[i * 4 + j]);
        if (dir === 'right') line.push(board[i * 4 + (3 - j)]);
        if (dir === 'up') line.push(board[j * 4 + i]);
        if (dir === 'down') line.push(board[(3 - j) * 4 + i]);
      }
      const slid = slide(line);
      gained += slid.gained;
      for (let j = 0; j < 4; j++) {
        const v = slid.out[j];
        if (dir === 'left') next[i * 4 + j] = v;
        if (dir === 'right') next[i * 4 + (3 - j)] = v;
        if (dir === 'up') next[j * 4 + i] = v;
        if (dir === 'down') next[(3 - j) * 4 + i] = v;
      }
    }
    if (next.join(',') === before) return;
    board = next; score += gained; spawn();
    if (window.PlayPolish) PlayPolish.sound(gained ? 'good' : 'tap');
    const top = Math.max(...board);
    state.best = Math.max(state.best || 0, score);
    state.bestTile = Math.max(state.bestTile || 0, top);
    if (top >= 11 && !won) { won = true; state.wins = (state.wins || 0) + 1; $('status').textContent = 'Picnic parade! Keep going for a higher score.'; if (window.PlayPolish) PlayPolish.win(); }
    if (!canMove()) { over = true; $('status').textContent = 'No more merges. Score ' + score + '.'; }
    save(state); paint();
  }
  function canMove() {
    if (board.includes(0)) return true;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const v = board[r * 4 + c];
      if (c < 3 && board[r * 4 + c + 1] === v) return true;
      if (r < 3 && board[(r + 1) * 4 + c] === v) return true;
    }
    return false;
  }
  function paint() {
    const box = $('board');
    box.replaceChildren();
    board.forEach(v => {
      const d = document.createElement('div');
      d.className = 'cell';
      if (v) d.innerHTML = `${SNACKS[v].icon}<small>${SNACKS[v].name}</small>`;
      box.append(d);
    });
    $('score').textContent = score;
    $('best').textContent = state.best || 0;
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
    const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    if (map[e.key]) { e.preventDefault(); move(map[e.key]); }
  });
  let prev = null;
  const move0 = move;
  move = function(dir) { prev = { board: board.slice(), score }; move0(dir); };
  $('undo').onclick = () => { if (!prev) return; board = prev.board.slice(); score = prev.score; over = false; paint(); };
  $('new').onclick = start;
  $('left').onclick = () => move('left');
  $('right').onclick = () => move('right');
  $('up').onclick = () => move('up');
  $('down').onclick = () => move('down');
  start();
  window.SnackMerge = {
    state: () => state,
    setBoard(values, nextScore) { board = values.slice(); score = nextScore || 0; over = false; paint(); },
    move,
  };
})();
