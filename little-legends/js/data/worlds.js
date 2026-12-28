/* A world = ground art, a wave table, events, hazards and a boss. Add the next world here. */
LL.WORLDS = {
  meadows: {
    name: 'Mushroom Meadows', w: 1100, h: 850, ready: true,
    ground: ['#63b350', '#5cab4b', '#6cbc57'], tuft: '#83cf66', // bosses arrive once you have earned enough points (an enemy is worth its XP value)
    boss: 'baron', bossPoints: 3500, midBoss: 'queen', midBossPoints: 1000,
    hazard: { kind: 'ring', from: 100, every: 13, damage: 14 },
    // [from second, {enemy: weight}, spawns per second, most alive]
    waves: [
      [0, { grumpcap: 1 }, 1.3, 30],
      [40, { grumpcap: 5, buzzby: 2 }, 2.3, 60],
      [110, { grumpcap: 5, buzzby: 3, prickle: 1 }, 3.4, 90],
      [180, { grumpcap: 4, buzzby: 3, prickle: 2, spitbud: 1 }, 4.4, 120],
      [270, { grumpcap: 4, buzzby: 3, prickle: 2, spitbud: 1, puffball: 2 }, 5.4, 140],
      [360, { grumpcap: 4, buzzby: 3, prickle: 2, spitbud: 2, puffball: 2, chonk: 1 }, 6.4, 170],
      [480, { grumpcap: 3, buzzby: 4, prickle: 3, spitbud: 2, puffball: 3, chonk: 1.5 }, 8, 210],
    ],
    events: [
      { at: 65, kind: 'ring', type: 'buzzby', n: 18, text: 'Bee swarm!' },
      { at: 140, kind: 'elite', type: 'grumpcap', text: 'A very large Grumpcap' },
      { at: 225, kind: 'ring', type: 'grumpcap', n: 34, text: 'Surrounded!' },
      { at: 260, kind: 'elite', type: 'prickle', text: 'Big Prickle has arrived' },
      { at: 390, kind: 'ring', type: 'puffball', n: 16, text: 'Puffball party. Mind the fuses!' },
      { at: 450, kind: 'elite', type: 'chonk', text: 'The Chonkiest Snail' },
      { at: 540, kind: 'ring', type: 'buzzby', n: 60, text: 'Bee stampede!' },
    ],
  },
  dunes: { name: 'Dusty Dunes' },
  fortress: { name: 'Frozen Fortress' },
  molten: { name: 'Molten Mountain' },
  cosmic: { name: 'Cosmic Chaos' },
};
