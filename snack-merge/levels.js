// Snack Merge goals, challenges and unlockable snack skins.
(() => {
  const LEVELS = [];
  const goals = [3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11];
  goals.forEach((tile, i) => LEVELS.push({
    id: 'goal-' + (i + 1),
    name: 'Picnic ' + (i + 1),
    goal: tile,
    moves: 40 + i * 4,
    blurb: 'Make a ' + ['', 'crumb', 'cookie', 'cheese', 'berry', 'sandwich', 'pie', 'cake', 'basket', 'feast', 'picnic', 'parade'][tile] + ' in ' + (40 + i * 4) + ' moves.',
  }));
  const CHALLENGES = [
    { id: 'daily', name: 'Daily picnic', blurb: 'One seeded board each day. Reach a cake.' },
    { id: 'rush', name: 'Time rush', blurb: 'Score as much as you can in 90 seconds.' },
    { id: 'tiny', name: 'Tiny blanket', blurb: 'Play on a 3 by 3 board.' },
    { id: 'noundo', name: 'No undo', blurb: 'One picnic, no taking moves back.' },
  ];
  const SKINS = [
    { id: 'classic', name: 'Classic picnic', need: 0 },
    { id: 'berry', name: 'Berry basket', need: 3 },
    { id: 'night', name: 'Night market', need: 8 },
    { id: 'gold', name: 'Gold parade', need: 15 },
  ];
  window.SnackLevels = { LEVELS, CHALLENGES, SKINS };
})();
