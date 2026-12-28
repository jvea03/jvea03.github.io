/*
 * A world = ground art (theme), a wave table, events, a hazard and two bosses.
 * Bosses arrive once you have defeated enough enemies: midBossAt, then bossAt (both counted from the start).
 * hazard.kind: ring | roll | icicle | lava | rift  (handled in game.js)
 */
(function () {
  // [from second, {enemy: weight}, spawns per second, most alive]
  const waves = ([a, b, c, d, e, f]) => [
    [0, { [a]: 1 }, 1.3, 30],
    [40, { [a]: 5, [b]: 2 }, 2.3, 60],
    [110, { [a]: 5, [b]: 3, [c]: 1 }, 3.4, 90],
    [180, { [a]: 4, [b]: 3, [c]: 2, [d]: 1 }, 4.4, 120],
    [270, Object.assign({ [a]: 4, [b]: 3, [c]: 2, [d]: 1 }, f && { [f]: 2 }), 5.4, 140],
    [360, Object.assign({ [a]: 4, [b]: 3, [c]: 2, [d]: 2, [e]: 1 }, f && { [f]: 2 }), 6.4, 170],
    [480, Object.assign({ [a]: 3, [b]: 4, [c]: 3, [d]: 2, [e]: 1.5 }, f && { [f]: 3 }), 8, 210],
  ];
  const events = ([a, b, c, , e, f], t) => [
    { at: 65, kind: 'ring', type: b, n: 18, text: t[0] },
    { at: 140, kind: 'elite', type: a, text: t[1] },
    { at: 225, kind: 'ring', type: a, n: 34, text: 'Surrounded!' },
    { at: 260, kind: 'elite', type: c, text: t[2] },
    { at: 390, kind: 'ring', type: f || c, n: 16, text: t[3] },
    { at: 450, kind: 'elite', type: e, text: t[4] },
    { at: 540, kind: 'ring', type: b, n: 60, text: t[5] },
  ];
  const world = (id, o, mobs, texts) => Object.assign({ id, w: 1100, h: 850, waves: waves(mobs), events: events(mobs, texts) }, o);

  LL.WORLDS = {
    meadows: world('meadows', {
      name: 'Mushroom Meadows', level: 1, tough: 1, theme: 'meadow', boss: 'baron', midBoss: 'queen', midBossAt: 400, bossAt: 1000,
      ground: ['#63b350', '#5cab4b', '#6cbc57'], tuft: '#83cf66', edge: '#1f4a2a',
      hazard: { kind: 'ring', from: 100, every: 13, damage: 14, color: '#ffd23c' },
      winTitle: 'The meadow is saved!', winText: 'The Baron has agreed to lawn-sharing terms.',
    }, ['grumpcap', 'buzzby', 'prickle', 'spitbud', 'chonk', 'puffball'],
    ['Bee swarm!', 'A very large Grumpcap', 'Big Prickle has arrived', 'Puffball party. Mind the fuses!', 'The Chonkiest Snail', 'Bee stampede!']),

    dunes: world('dunes', {
      name: 'Dusty Dunes', level: 2, tough: 1.12, theme: 'desert', boss: 'sheriff', midBoss: 'pete', midBossAt: 400, bossAt: 1000,
      ground: ['#e0bd72', '#d8b266', '#e8c880'], tuft: '#c99a52', edge: '#6a4a2a',
      hazard: { kind: 'roll', from: 80, every: 11, damage: 16, color: '#d98a2a' },
      winTitle: 'The dunes are safe!', winText: 'The Sheriff has retired to run a lemonade stand.',
    }, ['cactus', 'scorp', 'tumble', 'lizard', 'mummy'],
    ['Scorpion scuttle!', 'A very tall Cactus', 'Giant Tumblegrump', 'Tumbleweed derby!', 'The Family-Size Mummy', 'Scorpion stampede!']),

    fortress: world('fortress', {
      name: 'Frozen Fortress', level: 3, tough: 1.25, theme: 'snow', boss: 'jarl', midBoss: 'waddles', midBossAt: 600, bossAt: 1200,
      ground: ['#cfe6f5', '#c2ddf0', '#dcf0fb'], tuft: '#a8cce8', edge: '#2a4468',
      hazard: { kind: 'icicle', from: 80, every: 10, damage: 14, color: '#4fa8e8' },
      winTitle: 'The fortress has thawed!', winText: 'Jarl Brrr has agreed to wear a sweater.',
    }, ['snowling', 'penguin', 'ramling', 'icespit', 'golem'],
    ['Penguin parade!', 'An extra-large Snowling', 'Big Ramling', 'Head-butt club!', 'The Biggest Ice Block', 'Penguin avalanche!']),

    molten: world('molten', {
      name: 'Molten Mountain', level: 4, tough: 1.38, theme: 'lava', boss: 'magmama', midBoss: 'rocco', midBossAt: 800, bossAt: 1600,
      ground: ['#5a3a44', '#52343e', '#63414a'], tuft: '#7a4a4a', edge: '#2a1018',
      hazard: { kind: 'lava', from: 90, every: 10, damage: 10, color: '#ff5a1f' },
      winTitle: 'The mountain is calm!', winText: 'Magmama has sent everyone home with leftovers.',
    }, ['cinder', 'firebat', 'boulder', 'lavaspit', 'boulder', 'magboom'],
    ['Bat flap!', 'A very warm Cinder Kid', 'Boulder on the loose', 'Magma popcorn!', 'Grandpa Boulder', 'Bat stampede!']),

    cosmic: world('cosmic', {
      name: 'Cosmic Chaos', level: 5, tough: 1.5, theme: 'space', boss: 'nebula', midBoss: 'zorp', midBossAt: 1000, bossAt: 2000,
      ground: ['#2a2458', '#251f50', '#312a66'], tuft: '#5a4aa0', edge: '#0c0820',
      hazard: { kind: 'rift', from: 70, every: 11, damage: 18, color: '#d86bff' },
      winTitle: 'The cosmos is tidy!', winText: 'The Nebula Nanny has tucked the stars back in.',
    }, ['blip', 'wisp', 'asteroid', 'saucerette', 'gloop'],
    ['Wisp flicker!', 'A very large Blip', 'Extremely Rude Asteroid', 'Asteroid shower!', 'The Mega Gloop', 'Wisp storm!']),
  };
})();
