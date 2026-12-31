(() => {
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
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function puzzleNumber(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2026, 0, 1)) / 86400000) + 1;
  }
  const GIVENS = { easy: 40, medium: 32, hard: 26 };

  function shuffle(arr, rand) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  function ok(grid, i, n) {
    const r = Math.floor(i / 9), c = i % 9;
    for (let k = 0; k < 9; k++) {
      if (grid[r * 9 + k] === n || grid[k * 9 + c] === n) return false;
    }
    const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) if (grid[(br + y) * 9 + bc + x] === n) return false;
    return true;
  }
  function fill(grid, rand) {
    const i = grid.indexOf(0);
    if (i < 0) return true;
    for (const n of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rand)) {
      if (!ok(grid, i, n)) continue;
      grid[i] = n;
      if (fill(grid, rand)) return true;
      grid[i] = 0;
    }
    return false;
  }
  function countSolutions(grid, limit = 2) {
    let n = 0;
    const g = grid.slice();
    const walk = () => {
      if (n >= limit) return;
      const i = g.indexOf(0);
      if (i < 0) { n++; return; }
      for (let v = 1; v <= 9; v++) {
        if (!ok(g, i, v)) continue;
        g[i] = v; walk(); g[i] = 0;
        if (n >= limit) return;
      }
    };
    walk();
    return n;
  }
  function build(seedText, difficulty) {
    const rand = rng(hash(seedText));
    const solution = Array(81).fill(0);
    fill(solution, rand);
    const puzzle = solution.slice();
    const order = shuffle([...Array(81).keys()], rand);
    let left = 81;
    const target = GIVENS[difficulty] || 32;
    for (const i of order) {
      if (left <= target) break;
      const keep = puzzle[i];
      puzzle[i] = 0;
      if (countSolutions(puzzle, 2) !== 1) puzzle[i] = keep;
      else left--;
    }
    return { puzzle, solution, difficulty, givens: puzzle.filter(Boolean).length };
  }
  function daily(dateStr = localDate(), difficulty) {
    const day = new Date(dateStr + 'T12:00:00').getDay();
    const tier = difficulty || (day === 0 || day === 6 ? 'hard' : day === 2 || day === 4 ? 'easy' : 'medium');
    const made = build('daily-sudoku:' + dateStr + ':' + tier, tier);
    return { ...made, date: dateStr, number: puzzleNumber(dateStr), kind: 'daily' };
  }
  window.SudokuPuzzle = { localDate, puzzleNumber, daily, build, countSolutions };
})();
