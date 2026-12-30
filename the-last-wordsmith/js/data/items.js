/* Upgrades, items, equipment and special tiles. */
(function (root) {
  const LW = root.LW = root.LW || {};

  LW.UPGRADES = {
    health: { name: 'Sturdy Spine', tx: '+10 maximum health', max: 6 },
    power: { name: 'Sharper Quill', tx: '+10% word damage', max: 6 },
    spell: { name: 'Deeper Ink', tx: '+15% spell effects', max: 5 },
    defense: { name: 'Hard Cover', tx: '5% less damage taken', max: 5 },
    fortune: { name: 'Lucky Letters', tx: 'More special tiles', max: 5 },
    shuffle: { name: 'Quick Fingers', tx: 'New letters one more time each battle', max: 3 },
    healing: { name: 'Kind Words', tx: '+20% healing', max: 5 },
  };
  LW.xpFor = level => 24 + (level - 1) * 15; // experience needed to leave this level

  /* Used up when used. Prices grow a little each realm. */
  LW.ITEMS = {
    potion: { name: 'Health Potion', tx: 'Restores 40% of your health.', cost: 22 },
    charm: { name: 'Protective Charm', tx: 'Blocks the next 25 damage or so.', cost: 20 },
    blank: { name: 'Blank Tile', tx: 'Turns one of your tiles into a wildcard.', cost: 24 },
    scroll: { name: 'Fresh Page', tx: 'New letters 2 more times this battle.', cost: 16 },
  };

  /* Kept forever. One staff, one cloak and one trinket at a time.
     m: numbers the battle reads (see mods() in engine.js) */
  LW.GEAR = {
    twig: { slot: 'staff', name: 'Twig Staff', tx: 'It is a stick. You are very proud of it.', cost: 0, m: {} },
    short: { slot: 'staff', name: 'The Short Story', tx: 'Words of 3 or 4 letters do 50% more.', cost: 90, m: { shortWords: .5 } },
    ember: { slot: 'staff', name: 'Ember Staff', tx: '+10% damage. Burns last 1 turn longer.', cost: 120, m: { dmg: .1, burnT: 1 } },
    exclaim: { slot: 'staff', name: 'The Exclamation Point', tx: '+15% chance of critical hits!', cost: 170, m: { crit: .15 } },
    epic: { slot: 'staff', name: 'The Long Story', tx: 'Words of 6+ letters do 25% more.', cost: 240, m: { longWords: .25 } },
    patch: { slot: 'cloak', name: 'Patchwork Cloak', tx: 'Made of other cloaks.', cost: 0, m: {} },
    jacket: { slot: 'cloak', name: 'Dust Jacket', tx: 'Take 10% less damage.', cost: 100, m: { def: .1 } },
    thorn: { slot: 'cloak', name: 'Bramble Coat', tx: 'Enemies that hit you take damage back.', cost: 140, m: { thorns: .3 } },
    binder: { slot: 'cloak', name: 'Bookbinder\'s Coat', tx: '+20 health, and start battles with 6 block.', cost: 200, m: { hp: 20, startBlock: 6 } },
    none: { slot: 'trinket', name: 'Button', tx: 'Just a button. Still, nice button.', cost: 0, m: {} },
    comma: { slot: 'trinket', name: 'Lucky Comma', tx: 'New letters one more time each battle.', cost: 80, m: { shuffle: 1 } },
    heart: { slot: 'trinket', name: 'Ink Heart', tx: 'Words of 6+ letters heal you a little.', cost: 130, m: { longHeal: 4 } },
    nib: { slot: 'trinket', name: 'Golden Nib', tx: 'Special tiles appear more often.', cost: 160, m: { fortune: 2 } },
    tongue: { slot: 'trinket', name: 'Silver Tongue', tx: '+25% spell effects.', cost: 220, m: { spell: .25 } },
  };
  LW.STARTER_GEAR = { staff: 'twig', cloak: 'patch', trinket: 'none' };

  /* since: how many adventure levels must be open before the tile can appear.  good: can be dealt as a reward. */
  LW.TILES = {
    heal: { name: 'Healing Tile', tx: 'Use it in a word to restore some health.', since: 1, good: 5 },
    gold: { name: 'Golden Tile', tx: 'Doubles the damage of the word.', since: 2, good: 4 },
    shield: { name: 'Shield Tile', tx: 'Blocks some of the next attack.', since: 3, good: 5 },
    charge: { name: 'Charged Tile', tx: 'Adds a crackle of extra magic damage.', since: 5, good: 5 },
    wild: { name: 'Wildcard Tile', tx: 'Stands for any letter you need.', since: 7, good: 2.5 },
    legend: { name: 'Legendary Tile', tx: 'Triple damage, and it heals you. Very rare.', since: 9, good: .7 },
    frozen: { name: 'Frozen Tile', tx: 'Your words are 15% weaker until you use it. New letters will not replace it.', since: 99 },
    cursed: { name: 'Cursed Tile', tx: 'Use it before the number runs out, or it bites.', since: 99 },
  };

  LW.STATUS = {
    burn: ['Burning', 'Takes damage each turn.'], poison: ['Poisoned', 'Takes damage each turn.'], freeze: ['Frozen', 'Misses its next turn.'],
    weaken: ['Weakened', 'Attacks do 35% less.'], mark: ['Exposed', 'Takes extra damage.'], barrier: ['Barrier', 'Damage to you is halved.'],
    regen: ['Mending', 'Heals each turn.'], focus: ['Focused', 'Your next word is stronger.'], luck: ['Lucky', 'Critical hits guaranteed.'],
    reflect: ['Mirrored', 'Hits are thrown back.'], muffle: ['Muffled', 'Your words do 25% less.'], revive: ['Second Chance', 'You will get back up once.'], block: ['Block', 'Absorbs damage.'],
  };
})(typeof window === 'undefined' ? globalThis : window);
