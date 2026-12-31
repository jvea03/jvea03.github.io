// Keycap Carnival campaign: five worlds, eight levels each, plus unlockable hats.
(() => {
  const WORLDS = [
    { id: 'meadow', name: 'Home Meadow', hat: '#1aa6a6', keys: 'asdfghjkl' },
    { id: 'tent', name: 'Top Tent', hat: '#e23744', keys: 'qwertyuiopasdfghjkl' },
    { id: 'booth', name: 'Bottom Booth', hat: '#6b3fa0', keys: 'zxcvbnmasdfghjklqwertyuiop' },
    { id: 'fair', name: 'Number Fair', hat: '#e0a100', keys: '1234567890asdfghjkl' },
    { id: 'parade', name: 'Grand Parade', hat: '#1a5fae', keys: 'abcdefghijklmnopqrstuvwxyz1234567890' },
  ];
  const BANK = {
    meadow: ['sad','lad','flash','salad','glad','dash','hall','falls','gala','lash','jag','half','ash','flask','salad','glass'],
    tent: ['tree','quiet','power','write','your','type','great','party','water','letter','pretty','tower','query','upper','route','paper'],
    booth: ['zebra','cabin','brave','maze','jump','vivid','box','quiz','snack','pixel','cabin','mixer','fuzzy','brave','waltz','jumbo'],
    fair: ['12','45','90','18','27','64','33','50','81','76','204','315','908','147','560','777'],
    parade: ['carnival','keyboard','popcorn','balloon','little','parade','cookie','rocket','garden','friend','ticket','music','happy','smile','light','stage'],
  };
  const MODES = ['fall', 'balloon', 'parade', 'rhythm'];
  const LEVELS = [];
  WORLDS.forEach((world, wi) => {
    for (let i = 0; i < 8; i++) {
      const words = BANK[world.id].slice(i, i + 6).concat(BANK[world.id].slice(0, Math.max(0, 6 - (BANK[world.id].length - i))));
      LEVELS.push({
        id: world.id + '-' + (i + 1),
        world: world.id,
        name: world.name + ' ' + (i + 1),
        keys: world.keys,
        mode: MODES[i % MODES.length],
        words: words.slice(0, 6),
        speed: 14 + wi * 3 + i,
        need: 80,
      });
    }
  });
  // Keep the original six ids so Teacher Pack and old saves still have a home.
  const CLASSIC = [
    { id: 'home', name: 'Home row', keys: 'asdfghjkl', words: BANK.meadow.slice(0, 8), mode: 'fall', speed: 16, need: 80, world: 'meadow' },
    { id: 'homewords', name: 'Home row words', keys: 'asdfghjkl', words: BANK.meadow.slice(2, 10), mode: 'fall', speed: 18, need: 80, world: 'meadow' },
    { id: 'top', name: 'Top row', keys: WORLDS[1].keys, words: BANK.tent.slice(0, 8), mode: 'fall', speed: 20, need: 80, world: 'tent' },
    { id: 'bottom', name: 'Bottom row', keys: WORLDS[2].keys, words: BANK.booth.slice(0, 8), mode: 'fall', speed: 22, need: 80, world: 'booth' },
    { id: 'numbers', name: 'Numbers', keys: '1234567890', words: BANK.fair.slice(0, 8), mode: 'fall', speed: 20, need: 80, world: 'fair' },
    { id: 'all', name: 'Full keyboard', keys: WORLDS[4].keys, words: BANK.parade.slice(0, 8), mode: 'fall', speed: 24, need: 80, world: 'parade' },
  ];
  window.KeycapLevels = { WORLDS, LEVELS, CLASSIC, HATS: WORLDS.map(w => ({ id: w.id, color: w.hat, name: w.name + ' hat' })) };
})();
