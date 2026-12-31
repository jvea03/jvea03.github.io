// Daily Sudoku campaign chapters. Puzzles are built from the level id, so they stay the same on every visit.
(() => {
  const CHAPTERS = [
    { id: 'meadow', name: 'Meadow', difficulty: 'easy', count: 15 },
    { id: 'garden', name: 'Garden', difficulty: 'medium', count: 15 },
    { id: 'orchard', name: 'Orchard', difficulty: 'hard', count: 15 },
    { id: 'night', name: 'Night market', difficulty: 'hard', count: 15 },
  ];
  function levels() {
    const out = [];
    CHAPTERS.forEach((ch, ci) => {
      for (let i = 1; i <= ch.count; i++) out.push({ id: ch.id + '-' + i, chapter: ch.id, name: ch.name + ' ' + i, difficulty: ch.difficulty, index: ci * ch.count + i });
    });
    return out;
  }
  window.SudokuCampaign = { CHAPTERS, levels };
})();
