(() => {
  const KEY = 'daily-sudoku-1';
  const $ = id => document.getElementById(id);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const state = Object.assign({ solved: {}, streak: 0, last: '', campaign: {}, best: {}, hintsUsed: 0 }, load());

  let puzzle = null, grid = [], sel = 0, mistakes = 0, started = 0, done = false, timer = 0, pencil = false, notes = [], hints = 0;

  function show(id) { for (const s of ['home', 'campaign', 'play', 'over']) $(s).hidden = s !== id; }
  function fmt(ms) { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function today() { return SudokuPuzzle.localDate(); }
  function campaignOpen(level) {
    const all = SudokuCampaign.levels();
    const i = all.findIndex(x => x.id === level.id);
    return i <= 0 || !!state.campaign[all[i - 1].id];
  }

  function paintHome() {
    const p = SudokuPuzzle.daily();
    $('dailyNo').textContent = '#' + p.number;
    $('tier').textContent = p.difficulty;
    $('streak').textContent = state.streak || 0;
    $('campN').textContent = Object.keys(state.campaign).length + '/' + SudokuCampaign.levels().length;
    $('playDaily').textContent = state.solved[p.date] ? "See today's result" : "Play today's sudoku";
    show('home');
  }
  function paintCampaign() {
    const box = $('campList');
    box.replaceChildren();
    SudokuCampaign.CHAPTERS.forEach(ch => {
      const h = document.createElement('h3'); h.textContent = ch.name + ' · ' + ch.difficulty; box.append(h);
      SudokuCampaign.levels().filter(lv => lv.chapter === ch.id).forEach(lv => {
        const b = document.createElement('button');
        b.type = 'button'; b.disabled = !campaignOpen(lv);
        b.textContent = lv.name + (state.campaign[lv.id] ? ' ★' : '');
        b.onclick = () => start({ ...SudokuPuzzle.build('sudoku-camp:' + lv.id, lv.difficulty), kind: 'campaign', level: lv, number: lv.index, difficulty: lv.difficulty });
        box.append(b);
      });
    });
    show('campaign');
  }

  function start(p) {
    puzzle = p;
    grid = p.puzzle.slice();
    notes = Array.from({ length: 81 }, () => new Set());
    pencil = false; hints = 0;
    sel = grid.findIndex(v => !v);
    mistakes = 0; started = Date.now(); done = false;
    $('titlePlay').textContent = (p.kind === 'daily' ? 'Daily Sudoku #' : p.kind === 'campaign' ? p.level.name + ' · ' : 'Sudoku · ') + (p.kind === 'daily' ? p.number + ' · ' : '') + p.difficulty;
    draw(); show('play');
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
    $('hints').textContent = hints;
  }

  function put(n) {
    if (done || puzzle.puzzle[sel]) return;
    if (pencil && n) { if (notes[sel].has(n)) notes[sel].delete(n); else notes[sel].add(n); draw(); return; }
    grid[sel] = n;
    notes[sel].clear();
    if (n && n !== puzzle.solution[sel]) { mistakes++; if (window.PlayPolish) { PlayPolish.sound('bad'); PlayPolish.bump(); } }
    else if (window.PlayPolish) PlayPolish.sound('tap');
    draw();
    if (grid.every((v, i) => v === puzzle.solution[i])) finish();
  }
  function hint() {
    if (done) return;
    const i = grid.findIndex((v, idx) => v !== puzzle.solution[idx]);
    if (i < 0) return;
    sel = i; grid[i] = puzzle.solution[i]; hints++;
    if (window.PlayPolish) PlayPolish.sound('hint');
    draw();
    if (grid.every((v, idx) => v === puzzle.solution[idx])) finish();
  }

  function finish() {
    done = true; clearInterval(timer);
    const elapsed = Date.now() - started;
    if (puzzle.kind === 'daily' && !state.solved[puzzle.date]) {
      const yest = new Date(); yest.setDate(yest.getDate() - 1);
      const y = SudokuPuzzle.localDate(yest);
      state.streak = state.last === y ? (state.streak || 0) + 1 : 1;
      state.last = puzzle.date;
      state.solved[puzzle.date] = { t: elapsed, mistakes, difficulty: puzzle.difficulty, hints };
      save(state);
    } else if (puzzle.kind === 'campaign' && !state.campaign[puzzle.level.id]) {
      state.campaign[puzzle.level.id] = { t: elapsed, mistakes, hints };
      state.best[puzzle.difficulty] = Math.min(state.best[puzzle.difficulty] || elapsed, elapsed);
      save(state);
    }
    $('overText').textContent = `Time ${fmt(elapsed)}. Mistakes ${mistakes}. Hints ${hints}. ${puzzle.difficulty}.`;
    $('shareBox').hidden = true;
    $('shareBtn').hidden = puzzle.kind !== 'daily';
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
    $('shareBox').hidden = false; $('shareBox').textContent = text;
    try { await navigator.clipboard.writeText(text); $('statusOver').textContent = 'Copied a spoiler-free result.'; }
    catch { $('statusOver').textContent = 'Copy the result below.'; }
  }

  $('playDaily').onclick = () => {
    const p = SudokuPuzzle.daily();
    if (state.solved[p.date]) {
      puzzle = p; done = true;
      $('overText').textContent = `Already solved. Time ${fmt(state.solved[p.date].t)}.`;
      $('shareBtn').hidden = false;
      show('over');
      return;
    }
    start(p);
  };
  $('playCampaign').onclick = paintCampaign;
  $('campHome').onclick = paintHome;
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
  $('hint').onclick = hint;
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
    startLevel(id) {
      const lv = SudokuCampaign.levels().find(x => x.id === id) || SudokuCampaign.levels()[0];
      start({ ...SudokuPuzzle.build('sudoku-camp:' + lv.id, lv.difficulty), kind: 'campaign', level: lv, number: lv.index, difficulty: lv.difficulty });
    },
    levelCount: () => SudokuCampaign.levels().length,
  };
})();
