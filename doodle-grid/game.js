(() => {
  const KEY = 'doodle-grid-1';
  const $ = id => document.getElementById(id);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const state = Object.assign({ solved: {}, streak: 0, last: '', practice: 0, campaign: {}, best: {} }, load());

  let puzzle = null, marks = [], mode = 'fill', hints = 0, mistakes = 0, started = 0, timer = 0, done = false, cursor = [0, 0];
  const undos = [];

  function persist() { save(state); }
  function today() { return DoodlePuzzle.localDate(); }
  function fmt(ms) { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function emptyMarks(n) { return Array.from({ length: n }, () => Array(n).fill(0)); }
  function show(id) { for (const s of ['home', 'packs', 'play', 'over']) $(s).hidden = s !== id; }
  function clearedCount() { return Object.keys(state.campaign || {}).length; }
  function packOpen(i) { return i === 0 || DoodlePictures.PICTURES.filter(p => p.pack === DoodlePictures.PACKS[i - 1].id).every(p => state.campaign[p.pack + ':' + p.name]); }

  function paintHome() {
    const d = today(), p = DoodlePuzzle.daily(d);
    $('dailyNo').textContent = '#' + p.number;
    $('dailyDate').textContent = d;
    $('streak').textContent = state.streak || 0;
    $('solvedN').textContent = Object.keys(state.solved).length;
    $('campN').textContent = clearedCount() + '/' + DoodlePictures.PICTURES.length;
    $('playDaily').textContent = state.solved[d] ? "See today's result" : "Play today's doodle";
    show('home');
  }

  function paintPacks() {
    const box = $('packList');
    box.replaceChildren();
    DoodlePictures.PACKS.forEach((pack, i) => {
      const open = packOpen(i);
      const pics = DoodlePictures.PICTURES.filter(p => p.pack === pack.id);
      const doneN = pics.filter(p => state.campaign[p.pack + ':' + p.name]).length;
      const card = document.createElement('div');
      card.className = 'pack';
      card.innerHTML = `<h3>${pack.name}</h3><p>${pack.size}×${pack.size} · ${doneN}/${pics.length}</p>`;
      pics.forEach(pic => {
        const b = document.createElement('button');
        b.type = 'button';
        b.disabled = !open;
        b.textContent = pic.name + (state.campaign[pic.pack + ':' + pic.name] ? ' ★' : '');
        b.onclick = () => start(fromPicture(pic));
        card.append(b);
      });
      box.append(card);
    });
    show('packs');
  }

  function fromPicture(pic) {
    const grid = pic.rows.map(r => r.split('').map(Number));
    return { size: pic.size, grid, clues: DoodlePuzzle.gridClues(grid), kind: 'campaign', pack: pic.pack, name: pic.name, number: pic.name };
  }

  function start(p, resume) {
    puzzle = p;
    marks = resume && resume.marks ? resume.marks : emptyMarks(p.size);
    hints = resume ? resume.hints || 0 : 0;
    mistakes = resume ? resume.mistakes || 0 : 0;
    started = resume && resume.started ? resume.started : Date.now();
    done = !!(resume && resume.done);
    mode = 'fill'; cursor = [0, 0]; undos.length = 0;
    $('modeFill').setAttribute('aria-pressed', 'true');
    $('modeMark').setAttribute('aria-pressed', 'false');
    $('titlePlay').textContent = p.kind === 'daily' ? 'Doodle Grid #' + p.number : p.kind === 'campaign' ? p.name : 'Practice doodle ' + p.number;
    draw(); show('play');
    clearInterval(timer);
    timer = setInterval(() => { if (!done) $('clock').textContent = fmt(Date.now() - started); }, 250);
    $('clock').textContent = fmt(Date.now() - started);
    if (done) finish(true);
  }

  function draw() {
    const n = puzzle.size, clues = puzzle.clues;
    const board = $('board');
    board.replaceChildren();
    board.style.gridTemplateColumns = `minmax(42px,auto) repeat(${n}, auto)`;
    board.append(document.createElement('div'));
    for (let c = 0; c < n; c++) {
      const el = document.createElement('div');
      el.className = 'clue col'; el.setAttribute('aria-hidden', 'true');
      el.textContent = clues.cols[c].join('\n'); el.style.whiteSpace = 'pre';
      board.append(el);
    }
    const cell = n >= 15 ? 15 : n >= 12 ? 17 : n >= 10 ? 18 : n >= 8 ? 24 : 34;
    for (let r = 0; r < n; r++) {
      const el = document.createElement('div');
      el.className = 'clue'; el.setAttribute('aria-hidden', 'true');
      el.textContent = clues.rows[r].join(' ');
      board.append(el);
      for (let c = 0; c < n; c++) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'cell';
        b.style.width = b.style.height = cell + 'px';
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
    undos.push(marks.map(row => row.slice()));
    cursor = [r, c];
    const cur = marks[r][c];
    if (mode === 'fill') marks[r][c] = cur === 1 ? 0 : 1;
    else marks[r][c] = cur === 2 ? 0 : 2;
    const wrong = (marks[r][c] === 1 && puzzle.grid[r][c] !== 1) || (marks[r][c] === 2 && puzzle.grid[r][c] === 1);
    if (wrong) { mistakes++; if (window.PlayPolish) { PlayPolish.sound('bad'); PlayPolish.bump(); } }
    else if (window.PlayPolish) PlayPolish.sound(marks[r][c] ? 'tap' : 'flip');
    draw(); checkWin(); remember();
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
    done = true; clearInterval(timer);
    const elapsed = Date.now() - started;
    if (puzzle.kind === 'daily' && !state.solved[puzzle.date]) {
      const yest = new Date(); yest.setDate(yest.getDate() - 1);
      const y = DoodlePuzzle.localDate(yest);
      state.streak = state.last === y ? (state.streak || 0) + 1 : 1;
      state.last = puzzle.date;
      state.solved[puzzle.date] = { t: elapsed, hints, mistakes, stars: hints === 0 && mistakes === 0 ? 3 : hints <= 1 ? 2 : 1 };
      persist();
    } else if (puzzle.kind === 'practice') {
      state.practice = Math.max(state.practice || 0, puzzle.number); persist();
    } else if (puzzle.kind === 'campaign') {
      const id = puzzle.pack + ':' + puzzle.name;
      if (!state.campaign[id]) { state.campaign[id] = { t: elapsed, hints, mistakes }; persist(); if (window.PlayPolish) PlayPolish.sound('unlock'); }
    }
    $('overTitle').textContent = puzzle.kind === 'daily' ? "Today's doodle is done" : puzzle.name ? puzzle.name + ' is done' : 'Practice doodle done';
    $('overText').textContent = `Time ${fmt(elapsed)}. Hints ${hints}. Mistakes ${mistakes}.`;
    $('shareBtn').hidden = puzzle.kind !== 'daily';
    $('shareBox').hidden = true;
    show('over'); drawReveal();
    if (window.PlayPolish) PlayPolish.win();
  }

  function drawReveal() {
    const box = $('reveal');
    box.replaceChildren();
    const cell = puzzle.size >= 12 ? 12 : 16;
    box.style.gridTemplateColumns = `repeat(${puzzle.size}, ${cell}px)`;
    for (let r = 0; r < puzzle.size; r++) for (let c = 0; c < puzzle.size; c++) {
      const d = document.createElement('i');
      d.style.cssText = `display:block;width:${cell}px;height:${cell}px;border-radius:3px;background:${puzzle.grid[r][c] ? '#1a7f8a' : '#fff'}`;
      box.append(d);
    }
  }

  function shareText() {
    const rec = state.solved[puzzle.date] || { t: Date.now() - started, hints, mistakes };
    const hintMarks = Array.from({ length: 5 }, (_, i) => i < rec.hints ? '🟨' : '🟩').join('');
    const missMarks = Array.from({ length: 5 }, (_, i) => i < Math.min(5, rec.mistakes) ? '🟧' : '🟩').join('');
    return `Doodle Grid #${puzzle.number}\nHints ${hintMarks}\nMistakes ${missMarks}\nTime ${fmt(rec.t)}\nhttps://jvea03.github.io/doodle-grid/`;
  }
  async function share() {
    const text = shareText();
    $('shareBox').hidden = false; $('shareBox').textContent = text;
    try { await navigator.clipboard.writeText(text); $('statusOver').textContent = 'Copied a spoiler-free result.'; }
    catch { $('statusOver').textContent = 'Copy the result below.'; }
  }
  function hint() {
    if (done) return;
    for (let r = 0; r < puzzle.size; r++) for (let c = 0; c < puzzle.size; c++) {
      if (puzzle.grid[r][c] && marks[r][c] !== 1) {
        marks[r][c] = 1; hints++;
        if (window.PlayPolish) PlayPolish.sound('hint');
        draw(); checkWin(); remember(); return;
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
    start(p, state.progress && state.progress.date === p.date ? state.progress : null);
  };
  $('playPractice').onclick = () => start(DoodlePuzzle.practice((state.practice || 0) + 1));
  $('playCampaign').onclick = paintPacks;
  $('packHome').onclick = paintHome;
  $('modeFill').onclick = () => { mode = 'fill'; $('modeFill').setAttribute('aria-pressed', 'true'); $('modeMark').setAttribute('aria-pressed', 'false'); };
  $('modeMark').onclick = () => { mode = 'mark'; $('modeFill').setAttribute('aria-pressed', 'false'); $('modeMark').setAttribute('aria-pressed', 'true'); };
  $('undo').onclick = () => { const prev = undos.pop(); if (prev) { marks = prev; draw(); } };
  $('hint').onclick = hint;
  $('homeBtn').onclick = paintHome;
  $('again').onclick = paintHome;
  $('shareBtn').onclick = share;
  addEventListener('keydown', key);
  paintHome();

  window.DoodleGrid = {
    startDaily() { $('playDaily').click(); },
    startPicture(name) { const pic = DoodlePictures.PICTURES.find(p => p.name === name) || DoodlePictures.PICTURES[0]; start(fromPicture(pic)); },
    solveNow() {
      if (!puzzle) this.startDaily();
      marks = puzzle.grid.map(row => row.map(v => v ? 1 : 0));
      done = false; draw(); checkWin();
    },
    shareText,
    state: () => state,
    pictureCount: () => DoodlePictures.PICTURES.length,
  };
})();
