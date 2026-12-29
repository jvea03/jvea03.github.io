/* Every enemy and boss.
   hp, atk  = multiplied by the realm's base numbers (LW.BASE)
   pat      = moves, used in order and repeated. Moves: hit, multi, heavy, charge, rest, guard, mend, poison, muffle, frost, curse, erase, swap, call
   weak/resist = word shapes (LW.SHAPES)    weakEl/resistEl = magic elements
   def      = its entry in Webster */
(function (root) {
  const LW = root.LW = root.LW || {};

  const vowels = w => w.replace(/[^aeiou]/g, '').length;
  LW.SHAPES = {
    long: { tx: 'words of 6+ letters', test: w => w.length >= 6 },
    short: { tx: 'words of 3 or 4 letters', test: w => w.length <= 4 },
    tiny: { tx: '3-letter words', test: w => w.length === 3 },
    vowels: { tx: 'words with 3+ vowels', test: w => vowels(w) >= 3 },
    startV: { tx: 'words that start with a vowel', test: w => 'aeiou'.includes(w[0]) },
    endV: { tx: 'words that end with a vowel', test: w => 'aeiou'.includes(w[w.length - 1]) },
    double: { tx: 'words with a double letter', test: w => /(.)\1/.test(w) },
    endS: { tx: 'words that end in S', test: w => w.endsWith('s') },
    odd: { tx: 'words with 5 or 7 letters', test: w => w.length === 5 || w.length === 7 },
  };

  LW.BASE = { hp: [23, 38, 54, 70, 88], atk: [6, 10.5, 15.5, 21, 27] };

  LW.FOES = {
    // Whisperwood
    mumblecap: { name: 'Mumblecap', realm: 0, hp: .85, atk: .8, pat: [['hit', 1], ['rest', 'It mumbles something.'], ['hit', 1.2]], weakEl: 'fire', def: 'A mushroom that forgot how to whisper, so it mutters.' },
    glubb: { name: 'Glubb', realm: 0, hp: 1, atk: .9, pat: [['hit', 1], ['guard', 5], ['hit', 1.3]], resist: 'tiny', weakEl: 'stone', def: 'Forest slime. It ate a comma once and has not paused since.' },
    rootle: { name: 'Rootle', realm: 0, hp: 1.05, atk: 1, pat: [['charge', 'It winds up...'], ['heavy', 2], ['rest', 'It is tangled in itself.']], weak: 'endV', weakEl: 'fire', def: 'A root that got tired of waiting for legs.' },
    hushling: { name: 'Hushling', realm: 0, hp: .9, atk: 1, pat: [['hit', 1], ['muffle', 0, 2], ['hit', 1.1], ['rest', 'It drifts, looking for its name.']], weak: 'startV', weakEl: 'light', def: 'A woodland spirit who has lost its voice and would like yours.' },
    // Echo Caverns
    shardlegs: { name: 'Shardlegs', realm: 1, hp: .9, atk: 1, pat: [['hit', 1], ['frost', 1], ['hit', 1.1]], weak: 'double', weakEl: 'stone', def: 'A crystal spider. Eight legs, eight different echoes.' },
    echobat: { name: 'Echobat', realm: 1, hp: .75, atk: .9, pat: [['multi', .5, 2], ['rest', 'It listens to itself.'], ['multi', .5, 2]], weak: 'short', weakTx: 'Too quick for long words.', weakEl: 'light', def: 'Repeats everything you say, say, say.' },
    gravelgob: { name: 'Gravelgob', realm: 1, hp: 1.15, atk: 1, pat: [['guard', 9], ['hit', 1.2], ['hit', 1]], resist: 'tiny', weak: 'long', weakEl: 'water', def: 'Mostly rocks. The rest is opinions.' },
    geode: { name: 'Big Geode', realm: 1, hp: 1.35, atk: 1.1, pat: [['charge', 'It lifts both fists...'], ['heavy', 1.9], ['rest', 'It admires its own sparkle.'], ['guard', 8]], weak: 'vowels', weakEl: 'stone', def: 'A crystal golem. Plain outside, stunning inside, tells everyone.' },
    // Forgotten Library
    flapjacket: { name: 'Flapjacket', realm: 2, hp: .8, atk: .95, pat: [['multi', .4, 3], ['rest', 'It loses its page.'], ['hit', 1]], weak: 'short', weakEl: 'fire', def: 'A flying book. Judge it by its cover: the cover bites.' },
    blotch: { name: 'Blotch', realm: 2, hp: 1.05, atk: .95, pat: [['curse', 1], ['hit', 1], ['hit', 1.1], ['rest', 'It drips.']], weak: 'odd', weakEl: 'water', def: 'Spilled ink with a grudge.' },
    scritch: { name: 'Scritch', realm: 2, hp: .85, atk: 1.1, pat: [['hit', 1], ['swap', 3], ['hit', 1.2]], weak: 'vowels', weakEl: 'fire', def: 'A quill that edits people.' },
    overdue: { name: 'Miss Overdue', realm: 2, hp: 1.3, atk: 1.05, pat: [['muffle', 0, 2], ['hit', 1.1], ['charge', 'She raises one finger...'], ['heavy', 1.8]], weak: 'double', weakEl: 'light', def: 'A forgotten librarian. You owe her four hundred years of fines.' },
    // Shattered Kingdom
    vacant: { name: 'Vacant Knight', realm: 3, hp: 1.05, atk: 1, pat: [['hit', 1], ['guard', 14], ['hit', 1.3]], weak: 'long', weakEl: 'light', def: 'Nobody is in there. It salutes anyway.' },
    fletch: { name: 'Fletch', realm: 3, hp: .8, atk: 1.05, pat: [['charge', 'He takes aim...'], ['heavy', 1.8], ['curse', 1], ['hit', .9]], weak: 'startV', weakEl: 'stone', def: 'A cursed archer. He cannot remember what he was aiming for.' },
    clanker: { name: 'Clanker', realm: 3, hp: 1.1, atk: 1, pat: [['guard', 12], ['multi', .55, 2], ['rest', 'An elbow falls off.']], resist: 'short', weak: 'endS', weakEl: 'water', def: 'Armor that got up and left without its knight.' },
    whatsit: { name: 'Sir Whatsisname', realm: 3, hp: 1.35, atk: 1.1, pat: [['hit', 1], ['muffle', 0, 2], ['charge', 'He tries to recall the war cry...'], ['heavy', 1.9]], weak: 'double', weakEl: 'fire', def: 'A royal guard so forgotten that even this entry has to guess.' },
    // Silent Realm
    umbrel: { name: 'Umbrel', realm: 4, hp: .9, atk: 1, pat: [['hit', 1], ['poison', .3, 3], ['hit', 1.1]], weak: 'vowels', weakEl: 'light', def: 'A shadow with nothing standing in front of it.' },
    garble: { name: 'Garble', realm: 4, hp: .95, atk: 1, pat: [['swap', 4], ['hit', 1.1], ['muffle', 0, 2], ['hit', 1]], weak: 'odd', weakEl: 'water', def: 'Ti sdaer ouy sdrawkcab.' },
    shush: { name: 'Shush', realm: 4, hp: 1.3, atk: 1.05, pat: [['guard', 16], ['charge', 'It lifts a finger to its lips...'], ['heavy', 1.9], ['rest', 'Silence.']], weak: 'long', weakEl: 'fire', def: 'A guardian with one rule.' },
    nullmaw: { name: 'Nullmaw', realm: 4, hp: 1.15, atk: 1.1, pat: [['erase', 1, 2], ['hit', 1], ['hit', 1.2], ['mend', .08]], weak: 'endV', weakEl: 'light', def: 'A mouth. That is the whole creature.' },
    // Helpers that bosses call
    rootling: { name: 'Rootling', realm: 0, hp: .5, atk: .45, pat: [['hit', 1], ['rest', 'It digs in.']], weakEl: 'fire', def: 'A small root with a big job: standing in the way.', minion: 1 },
  };

  /* Bosses use fixed numbers, and the boss damage table. Special rules live in engine.js under their id. */
  LW.BOSSES = {
    oak: { name: 'The Silent Oak', realm: 0, boss: 1, hp: 66, atk: 8, xp: 60, coins: 60, weakEl: 'fire', resistEl: 'water', size: 1,
      pat: [['hit', 1], ['rest', 'Its leaves shiver.'], ['call', 'rootling', 2], ['hit', 1.1], ['charge', 'Every branch pulls back...'], ['heavy', 2]],
      rules: ['Heals a little each turn. Burning stops that.', 'While Rootlings stand, it takes half damage.'],
      def: 'Very old, very large, and growing teapots. It would rather not talk about the teapots.' },
    serpent: { name: 'The Crystal Serpent', realm: 1, boss: 1, hp: 110, atk: 14, xp: 90, coins: 80, weakEl: 'stone', resistEl: 'frost',
      pat: [['hit', 1], ['frost', 2], ['hit', 1.1], ['rest', 'It coils and hums.'], ['charge', 'It rears up, glittering...'], ['heavy', 1.9]],
      rules: ['Crystal plates cut damage to a quarter.', 'Words of 5+ letters break a plate. So do STONE, QUAKE and HAMMER.'],
      def: 'Long, shiny and extremely fond of the letter S. Will eat anything that looks like a mint.' },
    ink: { name: 'The Ink Guardian', realm: 2, boss: 1, hp: 175, atk: 21, xp: 130, coins: 100, weakEl: 'water', resistEl: 'shadow',
      pat: [['edict'], ['hit', 1], ['curse', 2], ['hit', 1.1], ['edict'], ['rest', 'It rereads its own rules.'], ['charge', 'It dips a claw in the inkwell...'], ['heavy', 1.8]],
      rules: ['Writes edicts. Words that break the edict do very little.', 'Spoils your tiles with curses.'],
      def: 'Sworn to protect every page. It has decided that the danger is readers.' },
    king: { name: 'The Nameless King', realm: 3, boss: 1, hp: 235, atk: 26, xp: 180, coins: 130, weakEl: 'light', resistEl: 'stone',
      pat: [['hit', 1], ['muffle', 0, 2], ['hit', 1.1], ['charge', 'He raises the royal blade...'], ['heavy', 1.8]],
      rules: ['Below two thirds health: raises shields, and shrugs off a word the same length as your last one.', 'Below one third: drops the shields and attacks twice.'],
      def: 'He is almost sure that he is in charge. He is waiting for someone to confirm it.' },
    voidkeeper: { name: 'The Voidkeeper', realm: 4, boss: 1, hp: 300, atk: 38, xp: 240, coins: 170, weakEl: 'light', resistEl: 'shadow',
      pat: [['seal'], ['hit', 1], ['erase', 1, 2], ['hit', 1.1], ['rest', 'It counts the things that are left.'], ['hit', 1.1], ['charge', 'The dark leans in...'], ['heavy', 1.8]],
      rules: ['Seals magic words for 3 turns at a time.', 'While magic is sealed, special tiles are half again as strong.'],
      def: 'It keeps the void. Nobody has ever asked for it back.' },
    hollow: { name: 'The Scrambler', realm: 5, boss: 1, hp: 120, atk: 46, xp: 500, coins: 300, resistEl: 'shadow',
      pat: [['hit', 1], ['poison', .3, 3], ['hit', 1.1], ['rest', 'He admires his own spelling.'], ['charge', 'He pulls a very long word out of his hat...'], ['heavy', 1.7]],
      rules: ['He changes his tricks as he weakens.'],
      def: 'This entry has been changed to say "Verry hansome". Webster is furious.' },
  };
  /* The Scrambler. His id is still 'hollow', from an older story, because saves and arcade stars use it. */
  LW.HOLLOW_PHASES = [
    { hp: 130, name: 'The Scrambler', pat: LW.BOSSES.hollow.pat, rules: ['Scrambled magic: poison and heavy blows.'] },
    { hp: 160, name: 'The Scrambler, Tile Thief', pat: [['erase', 2, 2], ['hit', 1], ['swap', 4], ['hit', 1], ['rest', 'He trips over a vowel.'], ['charge', 'He reaches for your letters...'], ['heavy', 1.6]], rules: ['Erases tiles for 2 turns and changes your letters.'] },
    { hp: 180, name: 'The Scrambler, Copycat', pat: [['borrow'], ['hit', 1], ['hit', 1.1], ['rest', 'He tries on another hat.']], rules: ['Borrows a trick from each boss you have beaten.'] },
    { hp: 200, name: 'The Scrambler, Undone', pat: [['hit', .7], ['rest', 'He is very dizzy.'], ['hit', .8], ['rest', 'He forgets how to spell "help".']], rules: ['His own spell has trapped him behind five locks, one for each magical word.', 'Webster gives you a clue. Spell the word it means to break a lock. Only the five words can do it.'] },
  ];
  LW.CREATURE = id => LW.FOES[id] || LW.BOSSES[id];
})(typeof window === 'undefined' ? globalThis : window);
