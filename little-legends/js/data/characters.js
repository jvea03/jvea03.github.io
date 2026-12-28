/* Add a legend: add an entry here, a sprite in sprites.js and a weapon in weapons.js. */
LL.HEROES = {
  bonk: { name: 'Sir Bonk', title: 'Knight of the Round Snack Table', attack: 'Sweeping sword', color: '#ffd84a', element: 'cleave',
    perk: 'Takes less damage', stats: { hp: 130, speed: 72, armor: 2 }, evolveWith: 'hearty', legend: 'Excalibonk',
    legendText: 'Full-circle swings that throw shockwaves.', quip: 'BONK first. Questions later.' },
  sparky: { name: 'Sparky', title: 'Fully Charged Helper Bot', attack: 'Chain lightning', color: '#7ef4ff', element: 'shock',
    perk: 'More critical hits', stats: { hp: 95, speed: 76, crit: 0.08 }, evolveWith: 'haste', legend: 'Megavolt Core',
    legendText: 'Lightning forks three ways and jumps much farther.', quip: 'Beep. That means: ZAP.' },
  ember: { name: 'Ember', title: 'A Very Small, Very Warm Dragon', attack: 'Fire breath', color: '#ff8a3c', element: 'burn',
    perk: 'Fast on her claws', stats: { hp: 100, speed: 84 }, evolveWith: 'area', legend: 'Dragonheart Inferno',
    legendText: 'A huge double-ended blaze that keeps burning.', quip: 'Hiccups count as attacks.' },
  spore: { name: 'Spore', title: 'Polite but Toxic Mushroom', attack: 'Poison clouds', color: '#b77bff', element: 'poison',
    perk: 'Slowly regrows health', stats: { hp: 110, speed: 70, regen: 0.6 }, evolveWith: 'regen', legend: 'Grand Mycelium',
    legendText: 'Giant clouds that drift after enemies.', quip: 'Sorry in advance.' },
  quack: { name: 'Captain Quack', title: 'Terror of the Bathtub Seas', attack: 'Cannonballs', color: '#ff9f43', element: 'blast',
    perk: 'Collects loot from farther', stats: { hp: 110, speed: 74, magnet: 1.3 }, evolveWith: 'extra', legend: 'The Full Broadside',
    legendText: 'Cannons fire in every direction.', quip: 'Arr. And also quack.' },
  frosty: { name: 'Frosty', title: 'Chill in Every Sense', attack: 'Freezing snowballs', color: '#a9e4ff', element: 'freeze',
    perk: 'Extra huggable health', stats: { hp: 125, speed: 72 }, evolveWith: 'crit', legend: 'Absolute Zero',
    legendText: 'Snowballs pierce, shatter and freeze crowds.', quip: 'Free hugs. Very cold.' },
  nutmeg: { name: 'Nutmeg', title: 'Ninja of the Highest Branch', attack: 'Boomerang acorns', color: '#e8933c', element: 'cleave',
    perk: 'Very quick', stats: { hp: 110, speed: 86 }, evolveWith: 'boots', legend: 'The Thousand Nuts',
    legendText: 'A whirl of huge acorns in every direction.', quip: 'You did not see me. Or the nuts.' },
  ribbit: { name: 'Professor Ribbit', title: 'Wizard, Mostly Qualified', attack: 'Homing bubbles', color: '#5fd86a', element: 'shock',
    perk: 'Collects loot from farther', stats: { hp: 112, speed: 74, magnet: 1.25 }, evolveWith: 'magnet', legend: 'Grand Bubblemancy',
    legendText: 'A flood of popping bubbles that hunt enemies.', quip: 'According to my calculations: ribbit.' },
  digby: { name: 'Digby', title: 'Demolition Mole', attack: 'Buried surprises', color: '#ffc22e', element: 'blast',
    perk: 'Sturdy hard hat', stats: { hp: 120, speed: 70, armor: 1 }, evolveWith: 'armor', legend: 'The Big Dig',
    legendText: 'Clusters of mines with enormous blasts.', quip: 'I put it somewhere around here.' },
  sunny: { name: 'Sunny', title: 'A Flower With Opinions', attack: 'Sunbeam', color: '#ffe45c', element: 'burn',
    perk: 'Grows back slowly', stats: { hp: 100, speed: 70, regen: 0.4 }, evolveWith: 'might', legend: 'High Noon',
    legendText: 'Three blazing beams at once.', quip: 'Look on the bright side. Ow, not directly.' },
};
LL.STARTERS = ['bonk', 'sparky', 'ember'];

/* Names for every pair of legends. The two elements stack on your attacks while fused. */
LL.FUSIONS = {
  'bonk+ember': 'Flaming Sword', 'bonk+sparky': 'Thunder Blade', 'bonk+spore': 'Stinky Excalibur',
  'bonk+quack': 'Cannon Cutlass', 'bonk+frosty': 'Popsicle Claymore', 'ember+sparky': 'Plasma Sneeze',
  'spore+sparky': 'Static Mildew', 'quack+sparky': 'Zap Barrage', 'frosty+sparky': 'Thunder Blizzard',
  'ember+spore': 'Toxic Bonfire', 'ember+quack': 'Flaming Broadside', 'ember+frosty': 'Steam Meltdown',
  'quack+spore': 'Toxic Cannonballs', 'frosty+spore': 'Frozen Fungus', 'frosty+quack': 'Iceberg Armada',
};
/* pairs with no hand-written name are built from each legend's two words */
LL.FUSE_WORDS = {
  bonk: ['Knightly', 'Blade'], sparky: ['Electric', 'Circuit'], ember: ['Blazing', 'Sneeze'], spore: ['Toxic', 'Fungus'],
  quack: ['Pirate', 'Broadside'], frosty: ['Frozen', 'Blizzard'], nutmeg: ['Ninja', 'Acorns'], ribbit: ['Wizard', 'Bubbles'],
  digby: ['Explosive', 'Excavation'], sunny: ['Solar', 'Sunburst'],
};
LL.fusionName = (a, b) => LL.FUSIONS[a + '+' + b] || LL.FUSIONS[b + '+' + a] || LL.FUSE_WORDS[a][0] + ' ' + LL.FUSE_WORDS[b][1];
