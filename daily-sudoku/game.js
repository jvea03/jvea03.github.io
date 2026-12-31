(() => {
  const KEY = 'daily-sudoku-1';
  const $ = id => document.getElementById(id);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const state = Object.assign({ solved: {}, streak: 0, last: '' }, load());

  let puzzle = null, grid = [], sel = 0, mistakes = 0, started = 0, done = false, timer = 0, pencil = false, notes = [];

  function show(id) { for (const s of ['home', 'play', 'over']) $(s).hidden = s !== id; }
  function fmt(ms) { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function today() { return SudokuPuzzle.localDate(); }

  function paintHome() {
    const p = SudokuPuzzle.daily();
    $('dailyNo').textContent = '#' + p.number;
    $('tier').textContent = p.difficulty;
    $('streak').textContent = state.streak || 0;
    $('playDaily').textContent = state.solved[p.date] ? "See today's result" : "Play today's sudoku";
    show('home');
  }

  function start(p) {
    puzzle = p;
    grid = p.puzzle.slice();
    notes = Array.from({ length: 81 }, () => new Set());
    pencil = false;
    sel = grid.findIndex(v => !v);
    mistakes = 0; started = Date.now(); done = false;
    $('titlePlay').textContent = 'Daily Sudoku #' + p.number + ' · ' + p.difficulty;
    draw();
    show('play');
    clearInterval(timer);
    timer = setInterval(() => { if (!done) $('clock').textContent = fmt(Date.now() - started); }, 250);
  }

  function draw() {
    const box = $('grid');
    box.replaceChildren();
    grid.forEach((v, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cell' + (puzzle.puzzle[i] ? ' given' : '') + (sel === i ? ' sel' : '');
      if (v && !puzzle.puzzle[i] && v !== puzzle.solution[i]) b.classList.add('bad');
      if (i % 9 === 2 || i % 9 === 5) b.classList.add('boxr');
      if (Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5) b.classList.add('boxb');
      b.textContent = v || (notes[i] && notes[i].size ? [...notes[i]].join('') : '');
      b.setAttribute('aria-label', `Row ${Math.floor(i / 9) + 1} column ${(i % 9) + 1}${v ? ', ' + v : ', empty'}`);
      b.onclick = () => { sel = i; draw(); };
      box.append(b);
    });
    $('mistakes').textContent = mistakes;
  }

  function put(n) {
    if (done || puzzle.puzzle[sel]) return;
    if (pencil && n) { if (notes[sel].has(n)) notes[sel].delete(n); else notes[sel].add(n); draw(); return; }
    grid[sel] = n;
    notes[sel].clear();
    if (n && n !== puzzle.solution[sel]) mistakes++;
    if (window.PlayPolish) PlayPolish.sound(n && n !== puzzle.solution[sel] ? 'bad' : 'tap');
    draw();
    if (grid.every((v, i) => v === puzzle.solution[i])) finish();
  }

  function finish() {
    done = true;
    clearInterval(timer);
    const elapsed = Date.now() - started;
    if (puzzle.kind === 'daily' && !state.solved[puzzle.date]) {
      const yest = new Date(); yest.setDate(yest.getDate() - 1);
      const y = SudokuPuzzle.localDate(yest);
      state.streak = state.last === y ? (state.streak || 0) + 1 : 1;
      state.last = puzzle.date;
      state.solved[puzzle.date] = { t: elapsed, mistakes, difficulty: puzzle.difficulty };
      save(state);
    }
    $('overText').textContent = `Time ${fmt(elapsed)}. Mistakes ${mistakes}. ${puzzle.difficulty}.`;
    $('shareBox').hidden = true;
    show('over');
    if (window.PlayPolish) PlayPolish.win();
  }

  function shareText() {
    const rec = state.solved[puzzle.date] || { t: Date.now() - started, mistakes, difficulty: puzzle.difficulty };
    const marks = Array.from({ length: 5 }, (_, i) => i < Math.min(5, rec.mistakes) ? '🟧' : '🟩').join('');
    return `Daily Sudoku #${puzzle.number} · ${rec.difficulty}\nMistakes ${marks}\nTime ${fmt(rec.t)}\nhttps://jvea03.github.io/daily-sudoku/`;
  }
  async function share() {
    const text = shareText();
    $('shareBox').hidden = false;
    $('shareBox').textContent = text;
    try { await navigator.clipboard.writeText(text); $('statusOver').textContent = 'Copied a spoiler-free result.'; }
    catch { $('statusOver').textContent = 'Copy the result below.'; }
  }

  $('playDaily').onclick = () => {
    const p = SudokuPuzzle.daily();
    if (state.solved[p.date]) {
      puzzle = p; done = true;
      $('overText').textContent = `Already solved. Time ${fmt(state.solved[p.date].t)}.`;
      show('over');
      return;
    }
    start(p);
  };
  $('easy').onclick = () => start({ ...SudokuPuzzle.daily(today(), 'easy'), kind: 'practice' });
  $('medium').onclick = () => start({ ...SudokuPuzzle.daily(today(), 'medium'), kind: 'practice' });
  $('hard').onclick = () => start({ ...SudokuPuzzle.daily(today(), 'hard'), kind: 'practice' });
  for (let n = 1; n <= 9; n++) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = n; b.onclick = () => put(n);
    $('pad').append(b);
  }
  $('erase').onclick = () => put(0);
  $('pencil').onclick = () => { pencil = !pencil; $('pencil').setAttribute('aria-pressed', pencil ? 'true' : 'false'); };
  $('homeBtn').onclick = paintHome;
  $('again').onclick = paintHome;
  $('shareBtn').onclick = share;
  addEventListener('keydown', e => {
    if ($('play').hidden || done) return;
    if (e.key >= '1' && e.key <= '9') put(+e.key);
    if (e.key === 'Backspace' || e.key === '0') put(0);
    if (e.key === 'ArrowRight') sel = Math.min(80, sel + 1);
    if (e.key === 'ArrowLeft') sel = Math.max(0, sel - 1);
    if (e.key === 'ArrowDown') sel = Math.min(80, sel + 9);
    if (e.key === 'ArrowUp') sel = Math.max(0, sel - 9);
    draw();
  });
  paintHome();
  window.DailySudoku = {
    solveNow() {
      if (!puzzle) start(SudokuPuzzle.daily());
      grid = puzzle.solution.slice();
      draw(); finish();
    },
    shareText,
    current: () => puzzle,
  };
})();
