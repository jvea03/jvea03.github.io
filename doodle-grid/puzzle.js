// Deterministic daily nonograms. The same local date always builds the same puzzle.
(() => {
  const SIZE = 8;
  const EPOCH = Date.UTC(2026, 0, 1);

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function localDate(d = new Date()) {
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  function puzzleNumber(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return Math.round((Date.UTC(y, m - 1, d) - EPOCH) / 86400000) + 1;
  }

  function cluesOf(line) {
    const out = [];
    let n = 0;
    for (const v of line) {
      if (v) n++;
      else if (n) { out.push(n); n = 0; }
    }
    if (n) out.push(n);
    return out.length ? out : [0];
  }
  function gridClues(grid) {
    const n = grid.length;
    const rows = grid.map(cluesOf);
    const cols = [];
    for (let c = 0; c < n; c++) cols.push(cluesOf(grid.map(r => r[c])));
    return { rows, cols };
  }

  function lineFits(line, clue) {
    const got = cluesOf(line.map(v => v === 1 ? 1 : 0));
    if (line.some(v => v === -1)) return true;
    return got.length === clue.length && got.every((n, i) => n === clue[i]);
  }

  function possibilities(known, clue) {
    const n = known.length, opts = [];
    const rec = (i, left, run, acc) => {
      if (opts.length > 80) return;
      if (i === n) {
        const done = run ? left.length === 1 && left[0] === run : left.length === 0 || (left.length === 1 && left[0] === 0);
        if (done) opts.push(acc.slice());
        return;
      }
      const cell = known[i];
      if (cell !== 0) {
        acc.push(1);
        rec(i + 1, left, run + 1, acc);
        acc.pop();
      }
      if (cell !== 1) {
        if (run) {
          if (left[0] === run) {
            acc.push(0);
            rec(i + 1, left.slice(1), 0, acc);
            acc.pop();
          }
        } else {
          acc.push(0);
          rec(i + 1, left, 0, acc);
          acc.pop();
        }
      }
    };
    rec(0, clue[0] === 0 ? [] : clue.slice(), 0, []);
    return opts;
  }

  function solve(clues, limit = 2) {
    const known = Array.from({ length: SIZE }, () => Array(SIZE).fill(-1));
    let solutions = 0, first = null;
    const paint = () => {
      let changed = true, guard = 0;
      while (changed && guard++ < 40) {
        changed = false;
        for (let r = 0; r < SIZE; r++) {
          const opts = possibilities(known[r], clues.rows[r]);
          if (!opts.length) return false;
          for (let c = 0; c < SIZE; c++) {
            const ones = opts.every(o => o[c] === 1), zeros = opts.every(o => o[c] === 0);
            const next = ones ? 1 : zeros ? 0 : -1;
            if (next !== -1 && known[r][c] === -1) { known[r][c] = next; changed = true; }
            else if (next !== -1 && known[r][c] !== next) return false;
          }
        }
        for (let c = 0; c < SIZE; c++) {
          const col = known.map(row => row[c]);
          const opts = possibilities(col, clues.cols[c]);
          if (!opts.length) return false;
          for (let r = 0; r < SIZE; r++) {
            const ones = opts.every(o => o[r] === 1), zeros = opts.every(o => o[r] === 0);
            const next = ones ? 1 : zeros ? 0 : -1;
            if (next !== -1 && known[r][c] === -1) { known[r][c] = next; changed = true; }
            else if (next !== -1 && known[r][c] !== next) return false;
          }
        }
      }
      return true;
    };
    const search = () => {
      if (solutions >= limit) return;
      if (!paint()) return;
      let br = -1, bc = -1;
      for (let r = 0; r < SIZE && br < 0; r++) for (let c = 0; c < SIZE; c++) if (known[r][c] === -1) { br = r; bc = c; break; }
      if (br < 0) {
        solutions++;
        if (!first) first = known.map(row => row.slice());
        return;
      }
      const snap = known.map(row => row.slice());
      known[br][bc] = 1; search();
      for (let r = 0; r < SIZE; r++) known[r] = snap[r].slice();
      known[br][bc] = 0; search();
      for (let r = 0; r < SIZE; r++) known[r] = snap[r].slice();
    };
    search();
    return { solutions, grid: first };
  }

  function stamp(grid, rand) {
    const kind = Math.floor(rand() * 6);
    const cx = 2 + Math.floor(rand() * 4), cy = 2 + Math.floor(rand() * 4);
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
      const dx = c - cx, dy = r - cy;
      let on = false;
      if (kind === 0) on = dx * dx + dy * dy <= 6 + rand() * 3; // blob
      else if (kind === 1) on = Math.abs(dx) + Math.abs(dy) <= 3; // diamond
      else if (kind === 2) on = r >= cy - 1 && r <= cy + 2 && c >= 1 && c <= 6 && (r > cy - 1 || (c > 1 && c < 6)); // house-ish
      else if (kind === 3) on = (Math.abs(dx) <= 1 || Math.abs(dy) <= 1) && Math.abs(dx) + Math.abs(dy) <= 4; // plus
      else if (kind === 4) on = dy >= -2 && dy <= 2 && Math.abs(dx) <= 2 - Math.abs(dy) + 1; // heart-ish
      else on = rand() > 0.42;
      if (on) grid[r][c] = 1;
    }
    // Keep a readable picture: not empty, not full.
    let filled = grid.flat().filter(Boolean).length;
    if (filled < 16) for (let i = 0; i < 18; i++) grid[Math.floor(rand() * SIZE)][Math.floor(rand() * SIZE)] = 1;
    if (filled > 46) for (let i = 0; i < 12; i++) grid[Math.floor(rand() * SIZE)][Math.floor(rand() * SIZE)] = 0;
  }

  function build(seedText) {
    const base = hash(seedText);
    for (let n = 0; n < 80; n++) {
      const rand = rng(base + n * 9973);
      const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
      stamp(grid, rand);
      const clues = gridClues(grid);
      const solved = solve(clues, 2);
      if (solved.solutions === 1) {
        return { size: SIZE, grid, clues, seed: seedText };
      }
    }
    // Fallback heart, still deterministic.
    const grid = [
      [0, 1, 1, 0, 0, 1, 1, 0],
      [1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 1, 0],
      [0, 0, 1, 1, 1, 1, 0, 0],
      [0, 0, 0, 1, 1, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0],
    ];
    return { size: SIZE, grid, clues: gridClues(grid), seed: seedText };
  }

  function daily(dateStr = localDate()) {
    const puzzle = build('doodle-grid:' + dateStr);
    puzzle.date = dateStr;
    puzzle.number = puzzleNumber(dateStr);
    puzzle.kind = 'daily';
    return puzzle;
  }
  function practice(n) {
    const puzzle = build('doodle-practice:' + n);
    puzzle.kind = 'practice';
    puzzle.number = n;
    return puzzle;
  }

  window.DoodlePuzzle = { SIZE, localDate, puzzleNumber, daily, practice, cluesOf, gridClues, solve, lineFits };
})();
