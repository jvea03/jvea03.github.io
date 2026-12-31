(() => {
  const KEY = 'doodle-grid-1';
  const $ = id => document.getElementById(id);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const state = Object.assign({ solved: {}, streak: 0, last: '', practice: 0, best: {} }, load());

  let puzzle = null, marks = [], mode = 'fill', hints = 0, mistakes = 0, started = 0, timer = 0, done = false, cursor = [0, 0];

  function persist() { save(state); }
  function today() { return DoodlePuzzle.localDate(); }
  function fmt(ms) { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

  function emptyMarks() { return Array.from({ length: DoodlePuzzle.SIZE }, () => Array(DoodlePuzzle.SIZE).fill(0)); }

  function show(id) {
    for (const s of ['home', 'play', 'over']) $(s).hidden = s !== id;
  }

  function paintHome() {
    const d = today(), p = DoodlePuzzle.daily(d);
    $('dailyNo').textContent = '#' + p.number;
    $('dailyDate').textContent = d;
    $('streak').textContent = state.streak || 0;
    $('solvedN').textContent = Object.keys(state.solved).length;
    $('playDaily').textContent = state.solved[d] ? 'See today\'s result' : 'Play today\'s doodle';
    show('home');
  }

  function start(p, resume) {
    puzzle = p;
    marks = resume && resume.marks ? resume.marks : emptyMarks();
    hints = resume ? resume.hints || 0 : 0;
    mistakes = resume ? resume.mistakes || 0 : 0;
    started = resume && resume.started ? resume.started : Date.now();
    done = !!(resume && resume.done);
    mode = 'fill';
    cursor = [0, 0];
    $('modeFill').setAttribute('aria-pressed', 'true');
    $('modeMark').setAttribute('aria-pressed', 'false');
    $('titlePlay').textContent = p.kind === 'daily' ? 'Doodle Grid #' + p.number : 'Practice doodle ' + p.number;
    draw();
    show('play');
    clearInterval(timer);
    timer = setInterval(() => { if (!done) $('clock').textContent = fmt(Date.now() - started); }, 250);
    $('clock').textContent = fmt(Date.now() - started);
    if (done) finish(true);
  }

  function cellState(r, c) { return marks[r][c]; }

  function draw() {
    const n = puzzle.size, clues = puzzle.clues;
    const board = $('board');
    board.replaceChildren();
    board.style.gridTemplateColumns = `minmax(52px,auto) repeat(${n}, auto)`;
    const blank = document.createElement('div');
    board.append(blank);
    for (let c = 0; c < n; c++) {
      const el = document.createElement('div');
      el.className = 'clue col';
      el.setAttribute('aria-hidden', 'true');
      el.textContent = clues.cols[c].join('\n');
      el.style.whiteSpace = 'pre';
      board.append(el);
    }
    for (let r = 0; r < n; r++) {
      const el = document.createElement('div');
      el.className = 'clue';
      el.setAttribute('aria-hidden', 'true');
      el.textContent = clues.rows[r].join(' ');
      board.append(el);
      for (let c = 0; c < n; c++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cell';
        b.dataset.r = r; b.dataset.c = c;
        const v = marks[r][c];
        if (v === 1) b.classList.add('fill');
        if (v === 2) { b.classList.add('mark'); b.textContent = '×'; }
        b.setAttribute('aria-label', `Row ${r + 1} column ${c + 1}, ${v === 1 ? 'filled' : v === 2 ? 'marked empty' : 'blank'}`);
        b.addEventListener('click', () => tap(r, c));
        board.append(b);
      }
    }
    $('mistakes').textContent = mistakes;
    $('hints').textContent = hints;
    $('status').textContent = done ? 'Solved!' : 'Fill the squares that match the numbers.';
  }

  function tap(r, c) {
    if (done) return;
    cursor = [r, c];
    const cur = marks[r][c];
    if (mode === 'fill') marks[r][c] = cur === 1 ? 0 : 1;
    else marks[r][c] = cur === 2 ? 0 : 2;
    if (marks[r][c] === 1 && puzzle.grid[r][c] !== 1) mistakes++;
    if (marks[r][c] === 2 && puzzle.grid[r][c] === 1) mistakes++;
    if (window.PlayPolish) PlayPolish.sound(marks[r][c] ? 'tap' : 'flip');
    draw();
    checkWin();
    remember();
  }

  function checkWin() {
    for (let r = 0; r < puzzle.size; r++) for (let c = 0; c < puzzle.size; c++) {
      if (!!puzzle.grid[r][c] !== (marks[r][c] === 1)) return;
    }
    finish(false);
  }

  function remember() {
    if (puzzle.kind !== 'daily' || done) return;
    state.progress = { date: puzzle.date, marks, hints, mistakes, started };
    persist();
  }

  function finish(already) {
    done = true;
    clearInterval(timer);
    const elapsed = Date.now() - started;
    if (puzzle.kind === 'daily' && !state.solved[puzzle.date]) {
      const yest = new Date(); yest.setDate(yest.getDate() - 1);
      const y = DoodlePuzzle.localDate(yest);
      state.streak = state.last === y ? (state.streak || 0) + 1 : 1;
      state.last = puzzle.date;
      state.solved[puzzle.date] = { t: elapsed, hints, mistakes, stars: hints === 0 && mistakes === 0 ? 3 : hints <= 1 ? 2 : 1 };
      persist();
    } else if (puzzle.kind === 'practice') {
      state.practice = Math.max(state.practice || 0, puzzle.number);
      persist();
    }
    $('overTitle').textContent = puzzle.kind === 'daily' ? 'Today\'s doodle is done' : 'Practice doodle done';
    $('overText').textContent = `Time ${fmt(elapsed)}. Hints ${hints}. Mistakes ${mistakes}.`;
    $('shareBtn').hidden = puzzle.kind !== 'daily';
    $('shareBox').hidden = true;
    show('over');
    drawReveal();
    if (window.PlayPolish) PlayPolish.win();
  }

  function drawReveal() {
    const box = $('reveal');
    box.replaceChildren();
    box.style.gridTemplateColumns = `repeat(${puzzle.size}, 18px)`;
    for (let r = 0; r < puzzle.size; r++) for (let c = 0; c < puzzle.size; c++) {
      const d = document.createElement('i');
      d.style.cssText = `display:block;width:18px;height:18px;border-radius:3px;background:${puzzle.grid[r][c] ? '#1a7f8a' : '#fff'}`;
      box.append(d);
    }
  }

  function shareText() {
    const rec = state.solved[puzzle.date] || { t: Date.now() - started, hints, mistakes };
    const row = n => n <= 0 ? '🟩' : n === 1 ? '🟨' : '🟧';
    const hintMarks = Array.from({ length: 5 }, (_, i) => i < rec.hints ? '🟨' : '🟩').join('');
    const missMarks = Array.from({ length: 5 }, (_, i) => i < Math.min(5, rec.mistakes) ? '🟧' : '🟩').join('');
    return `Doodle Grid #${puzzle.number}\nHints ${hintMarks}\nMistakes ${missMarks}\nTime ${fmt(rec.t)}\nhttps://jvea03.github.io/doodle-grid/`;
  }

  async function share() {
    const text = shareText();
    $('shareBox').hidden = false;
    $('shareBox').textContent = text;
    try {
      await navigator.clipboard.writeText(text);
      $('statusOver').textContent = 'Copied a spoiler-free result.';
    } catch {
      $('statusOver').textContent = 'Copy the result below.';
    }
  }

  function hint() {
    if (done) return;
    for (let r = 0; r < puzzle.size; r++) for (let c = 0; c < puzzle.size; c++) {
      if (puzzle.grid[r][c] && marks[r][c] !== 1) {
        marks[r][c] = 1; hints++; draw(); checkWin(); remember(); return;
      }
    }
  }

  function key(e) {
    if ($('play').hidden || done) return;
    const n = puzzle.size;
    if (e.key === 'ArrowRight') cursor[1] = Math.min(n - 1, cursor[1] + 1);
    else if (e.key === 'ArrowLeft') cursor[1] = Math.max(0, cursor[1] - 1);
    else if (e.key === 'ArrowDown') cursor[0] = Math.min(n - 1, cursor[0] + 1);
    else if (e.key === 'ArrowUp') cursor[0] = Math.max(0, cursor[0] - 1);
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tap(cursor[0], cursor[1]); return; }
    else if (e.key === 'x' || e.key === 'X') { mode = mode === 'fill' ? 'mark' : 'fill'; $('modeFill').setAttribute('aria-pressed', mode === 'fill'); $('modeMark').setAttribute('aria-pressed', mode === 'mark'); return; }
    else return;
    e.preventDefault();
    const btn = document.querySelector(`.cell[data-r="${cursor[0]}"][data-c="${cursor[1]}"]`);
    if (btn) btn.focus();
  }

  $('playDaily').onclick = () => {
    const p = DoodlePuzzle.daily();
    if (state.solved[p.date]) {
      puzzle = p; started = Date.now() - (state.solved[p.date].t || 0); hints = state.solved[p.date].hints; mistakes = state.solved[p.date].mistakes; done = true;
      marks = p.grid.map(row => row.map(v => v ? 1 : 2));
      finish(true); return;
    }
    const resume = state.progress && state.progress.date === p.date ? state.progress : null;
    start(p, resume);
  };
  $('playPractice').onclick = () => start(DoodlePuzzle.practice((state.practice || 0) + 1));
  $('modeFill').onclick = () => { mode = 'fill'; $('modeFill').setAttribute('aria-pressed', 'true'); $('modeMark').setAttribute('aria-pressed', 'false'); };
  $('modeMark').onclick = () => { mode = 'mark'; $('modeFill').setAttribute('aria-pressed', 'false'); $('modeMark').setAttribute('aria-pressed', 'true'); };
  const undos = [];
  const rememberMove = () => undos.push(marks.map(r => r.slice()));
  $('undo').onclick = () => { const prev = undos.pop(); if (prev) { marks = prev; draw(); } };
  const tap0 = tap;
  tap = function(r, c) { rememberMove(); tap0(r, c); };
  $('hint').onclick = hint;
  $('homeBtn').onclick = paintHome;
  $('again').onclick = paintHome;
  $('shareBtn').onclick = share;
  addEventListener('keydown', key);
  paintHome();

  window.DoodleGrid = {
    startDaily() { $('playDaily').click(); },
    solveNow() {
      if (!puzzle) this.startDaily();
      marks = puzzle.grid.map(row => row.map(v => v ? 1 : 0));
      done = false; draw(); checkWin();
    },
    shareText,
    state: () => state,
  };
})();
