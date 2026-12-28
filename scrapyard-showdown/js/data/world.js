/* Arenas, rival drivers, difficulty levels and game modes.
   Arena layouts are plain data: js/sim.js collides with them and js/arena.js draws them,
   so a new arena is a new entry in SS.ARENAS (plus any new scenery in arena.js). */
(function (root) {
  const SS = root.SS;

  SS.ARENAS = {
    rusty: {
      name: 'Rusty Acres', half: 55, text: 'Ramps, scrap piles and a swinging tire.', sign: ['RUSTY ACRES', 'No refunds. No survivors (they are fine).'],
      look: { sky: [0x4aa8ef, 0xd9f1ff], fog: 0xbfe6ff, light: [0xdff2ff, 0x8a6a44, 1.9], sun: [0xfff0d0, 2], dust: 0xd8b27c,
        ground: '#b98a54', blobs: ['rgba(140,96,52,.18)', 'rgba(214,170,112,.2)', 'rgba(120,88,54,.14)', 'rgba(110,140,60,.1)'], specks: ['#8d6439', '#d8b27c', '#776050', '#c99a62'], far: 0x9c7a48, hills: [0xc7895a, 0xa9764f, 0xd29d68] },
      // Solid things. h is how high you must jump to clear them.
      circles: [
        { x: -24, z: -20, r: 5.2, h: 4, kind: 'pile' }, { x: 26, z: 22, r: 5.2, h: 4, kind: 'pile' },
        { x: -30, z: 27, r: 4, h: 3.2, kind: 'pile' }, { x: 31, z: -28, r: 4, h: 3.2, kind: 'pile' },
        { x: 0, z: 0, r: 2.2, h: 9, kind: 'mast' },
      ],
      boxes: [
        { x: -38, z: -2, hx: 3.2, hz: 6, rot: 0.15, h: 3.4, kind: 'press' },
        { x: 39, z: 4, hx: 3, hz: 5.5, rot: -0.2, h: 3, kind: 'digger' },
        { x: 6, z: 39, hx: 6.5, hz: 2, rot: 0.05, h: 2.6, kind: 'bus' },
      ],
      // Wedges you drive up. rot points from the low end to the high end.
      ramps: [
        { x: 0, z: -30, rot: Math.PI / 2, len: 11, wid: 8, h: 3 },
        { x: -12, z: 24, rot: -2.4, len: 9, wid: 7, h: 2.4 },
        { x: 24, z: -6, rot: 0.25, len: 9, wid: 6, h: 2.4 },
      ],
      mounds: [
        { x: -18, z: 6, r: 7, h: 1.1 }, { x: 16, z: -18, r: 6, h: 0.9 }, { x: 14, z: 12, r: 8, h: 1.3 },
        { x: -40, z: 40, r: 11, h: 2.4 }, { x: 40, z: -44, r: 10, h: 2.2 },
      ],
      // A tire wrecking ball swinging around the crane mast.
      sweepers: [{ x: 0, z: 0, len: 12, r: 1.7, speed: 0.8 }],
      // Breakable clutter: [kind, x, z, how many, spread]
      props: [
        ['barrel', -9, -12, 4, 2.4], ['barrel', 18, 32, 3, 2], ['barrel', -34, 14, 3, 2],
        ['crate', 12, -36, 5, 3], ['crate', -28, -40, 4, 2.6], ['crate', 34, 36, 4, 2.6],
        ['tires', -6, 14, 3, 2.6], ['tires', 30, 10, 3, 2], ['tires', -20, -32, 3, 2],
        ['cone', -4, -44, 6, 6], ['cone', 44, -12, 4, 4], ['potty', -46, -30, 1, 0], ['potty', 47, 30, 1, 0],
        ['fence', -14, 46, 5, 7], ['fence', 20, -46, 5, 7], ['duck', 10, 24, 1, 0], ['duck', -44, 20, 1, 0],
        ['fridge', 45, -28, 2, 2], ['fridge', -10, -48, 2, 2],
      ],
      pickups: [[-14, -6], [14, 6], [0, 22], [0, -18], [-34, -30], [34, 30], [-40, 22], [40, -16], [20, 44], [-20, -46]],
      crowns: [[-14, 8], [20, 4], [2, 24], [-6, -20], [36, -40], [-26, 41]],
    },

    frost: {
      name: 'Frostbite Dump', half: 52, grip: 0.45, text: 'Slippery ice. Brake early, slide a lot.', sign: ['FROSTBITE DUMP', 'Lick nothing.'],
      look: { sky: [0x5d86d8, 0xf5dcea], fog: 0xdfe6f7, light: [0xeaf2ff, 0x8aa0c8, 1.75], sun: [0xffe2cf, 1.7], dust: 0xffffff, snow: true,
        ground: '#dbe9f5', blobs: ['rgba(150,190,225,.28)', 'rgba(255,255,255,.4)', 'rgba(120,170,215,.2)', 'rgba(190,215,240,.3)'], specks: ['#ffffff', '#bcd4ea', '#f4faff', '#a9c6e0'], far: 0xe8f0f8, hills: [0xdce8f4, 0xb9cce2, 0xf6fafe] },
      circles: [
        { x: 0, z: 0, r: 5, h: 4.5, kind: 'igloo' }, { x: -22, z: 20, r: 4.6, h: 5, kind: 'berg' }, { x: 24, z: -22, r: 4.6, h: 5, kind: 'berg' },
        { x: -30, z: -28, r: 4.4, h: 3.6, kind: 'pile' }, { x: 30, z: 30, r: 4.4, h: 3.6, kind: 'pile' },
        { x: -14, z: -40, r: 1.1, h: 9, kind: 'pine' }, { x: -44, z: 12, r: 1.1, h: 9, kind: 'pine' }, { x: 45, z: -6, r: 1.1, h: 9, kind: 'pine' },
        { x: 10, z: 44, r: 1.1, h: 9, kind: 'pine' }, { x: -40, z: 44, r: 1.1, h: 9, kind: 'pine' }, { x: 42, z: -44, r: 1.1, h: 9, kind: 'pine' },
      ],
      boxes: [{ x: 2, z: -30, hx: 6.5, hz: 2, rot: 0.2, h: 2.6, kind: 'bus' }, { x: -34, z: -2, hx: 3, hz: 5.5, rot: 0.3, h: 3, kind: 'digger' }],
      ramps: [
        { x: 18, z: 14, rot: -0.8, len: 10, wid: 7, h: 2.8 }, { x: -14, z: -16, rot: 2.3, len: 9, wid: 7, h: 2.4 }, { x: -4, z: 34, rot: Math.PI / 2, len: 10, wid: 7, h: 2.6 },
      ],
      mounds: [{ x: 34, z: 8, r: 8, h: 1.4 }, { x: -10, z: 14, r: 6, h: 1 }, { x: 12, z: -14, r: 6, h: 1 }, { x: -44, z: -44, r: 11, h: 2.4 }],
      sweepers: [],
      props: [
        ['snowman', -8, -8, 1, 0], ['snowman', 12, 4, 1, 0], ['snowman', 36, -34, 2, 3], ['snowman', -34, 32, 2, 3], ['snowman', 20, 40, 2, 3],
        ['crate', -20, 2, 4, 2.5], ['crate', 40, 20, 4, 2.6], ['barrel', 20, -8, 3, 2], ['barrel', -24, 40, 4, 2.4], ['fridge', 14, -40, 3, 3], ['fridge', -46, -16, 2, 2],
        ['tires', 0, 20, 3, 2.4], ['duck', -4, -44, 1, 0], ['duck', 46, 44, 1, 0], ['fence', -26, -44, 5, 7], ['potty', 46, 10, 1, 0],
      ],
      pickups: [[-10, 2], [10, -4], [0, 12], [0, -14], [-38, -38], [38, 40], [-38, 24], [36, -14], [22, 46], [-22, -36]],
      crowns: [[-14, 4], [12, -6], [36, -6], [-34, 34], [30, -38], [8, 24]],
    },

    neon: {
      name: 'Midnight Carnival', half: 50, text: 'Bouncy bumpers and boost arrows, open all night.', sign: ['MIDNIGHT CARNIVAL', 'You must be THIS dented to ride.'],
      look: { sky: [0x140f38, 0x6a3a8c], fog: 0x3b2a66, light: [0xb7a8ff, 0x5a3d78, 1.9], sun: [0xcfd8ff, 1.5], dust: 0xb79ad8, night: true,
        ground: '#54447a', blobs: ['rgba(90,70,150,.3)', 'rgba(40,28,80,.25)', 'rgba(150,90,170,.16)', 'rgba(60,110,160,.14)'], specks: ['#7a66ab', '#ff8bd0', '#3d3163', '#66d9ff'], far: 0x3a2c5e, hills: [0x33265c, 0x43306f, 0x281d4c] },
      circles: [
        { x: 0, z: 0, r: 4.6, h: 6, kind: 'carousel' }, { x: -31, z: 0, r: 4, h: 5, kind: 'tent' }, { x: 31, z: 0, r: 4, h: 5, kind: 'tent' },
        { x: 15, z: 15, r: 1.9, h: 3, kind: 'bumper' }, { x: -15, z: 15, r: 1.9, h: 3, kind: 'bumper' }, { x: 15, z: -15, r: 1.9, h: 3, kind: 'bumper' }, { x: -15, z: -15, r: 1.9, h: 3, kind: 'bumper' },
        { x: 40, z: 40, r: 1.9, h: 3, kind: 'bumper' }, { x: -40, z: -40, r: 1.9, h: 3, kind: 'bumper' },
      ],
      boxes: [{ x: 0, z: 37, hx: 5, hz: 2, rot: 0, h: 3.4, kind: 'booth' }, { x: 0, z: -37, hx: 5, hz: 2, rot: 0, h: 3.4, kind: 'booth' }],
      ramps: [{ x: 26, z: -24, rot: 2.35, len: 10, wid: 7, h: 2.8 }, { x: -26, z: 24, rot: -0.8, len: 10, wid: 7, h: 2.8 }],
      mounds: [{ x: -26, z: -20, r: 7, h: 1.2 }, { x: 26, z: 20, r: 7, h: 1.2 }],
      sweepers: [{ x: 0, z: 0, len: 10.5, r: 1.6, speed: -0.9 }],
      // Drive over these for a push. rot is the way they send you.
      pads: [{ x: 21, z: 0, rot: 0 }, { x: -21, z: 0, rot: Math.PI }, { x: 38, z: -34, rot: -0.75 }, { x: -38, z: 34, rot: 2.4 }],
      props: [
        ['teddy', 8, 30, 2, 2.4], ['teddy', -10, -31, 2, 2.4], ['teddy', 42, 14, 2, 2], ['popcorn', -20, 38, 2, 3], ['popcorn', 20, -40, 2, 3], ['popcorn', -42, -12, 1, 0],
        ['barrel', 24, 40, 4, 2.4], ['barrel', -30, -34, 4, 2.4], ['crate', 42, -14, 4, 2.4], ['crate', -42, 16, 4, 2.4], ['duck', 10, 22, 2, 3], ['duck', -12, -22, 2, 3],
        ['cone', 8, -20, 4, 3], ['cone', -8, 20, 4, 3], ['potty', 45, -44, 1, 0], ['fence', -24, 45, 5, 7],
      ],
      pickups: [[-10, 6], [10, -6], [0, 24], [0, -24], [-36, -26], [36, 28], [-24, 36], [26, -38], [44, 4], [-44, -4]],
      crowns: [[0, 22], [0, -24], [-24, -12], [24, 10], [36, 30], [-36, -28]],
    },
  };

  SS.ARENAS.works = {
    name: 'Crusher Works', half: 50, text: 'Conveyor belts and stamping presses. Mind the red circles.', sign: ['CRUSHER WORKS', '0 days since last incident.'],
    look: { sky: [0x3a2f45, 0xe08a4a], fog: 0x8a5a4a, light: [0xffe0c4, 0x5a4a55, 1.9], sun: [0xffc890, 1.9], dust: 0xa89a94,
      ground: '#857d7c', blobs: ['rgba(60,54,58,.2)', 'rgba(170,160,155,.18)', 'rgba(120,70,40,.16)', 'rgba(50,46,52,.16)'], specks: ['#5f595c', '#a29a96', '#8a5a3c', '#6f686a'], far: 0x5a5055, hills: [0x4a4050, 0x5c4a52, 0x3d3444] },
    circles: [
      { x: 0, z: 0, r: 5, h: 7, kind: 'furnace' }, { x: 21, z: 21, r: 1.6, h: 10, kind: 'chimney' }, { x: -21, z: 21, r: 1.6, h: 10, kind: 'chimney' },
      { x: 21, z: -21, r: 1.6, h: 10, kind: 'chimney' }, { x: -21, z: -21, r: 1.6, h: 10, kind: 'chimney' },
      { x: -37, z: 32, r: 4.2, h: 3.4, kind: 'pile' }, { x: 37, z: -32, r: 4.2, h: 3.4, kind: 'pile' },
    ],
    boxes: [{ x: -36, z: -14, hx: 2, hz: 5, rot: 0.1, h: 3, kind: 'crates' }, { x: 36, z: 14, hx: 2, hz: 5, rot: 0.1, h: 3, kind: 'crates' }],
    ramps: [{ x: 0, z: 27, rot: Math.PI / 2, len: 10, wid: 7, h: 2.8 }, { x: 0, z: -27, rot: -Math.PI / 2, len: 10, wid: 7, h: 2.8 }],
    mounds: [], sweepers: [],
    pads: [{ x: 11, z: 0, rot: Math.PI, long: 9, wide: 2.4, belt: true }, { x: -11, z: 0, rot: 0, long: 9, wide: 2.4, belt: true },
      { x: 0, z: 41, rot: Math.PI / 2, long: 12, wide: 2.4, belt: true }, { x: 0, z: -41, rot: -Math.PI / 2, long: 12, wide: 2.4, belt: true }],
    stampers: [{ x: 25, z: 0, r: 4, every: 5, at: 0 }, { x: -25, z: 0, r: 4, every: 5, at: 2.5 }, { x: 0, z: 14, r: 4, every: 5, at: 1.2 }, { x: 0, z: -14, r: 4, every: 5, at: 3.7 }],
    props: [
      ['barrel', 30, 34, 5, 3], ['barrel', -30, -34, 5, 3], ['barrel', 12, 12, 2, 2], ['crate', -30, 6, 4, 2.6], ['crate', 30, -8, 4, 2.6], ['crate', 14, -44, 4, 2.6],
      ['tires', -14, -12, 3, 2], ['tires', -14, 36, 4, 3], ['cone', 25, 7, 3, 2], ['cone', -25, -7, 3, 2], ['fridge', 44, 0, 3, 3], ['fridge', -44, 2, 3, 3],
      ['duck', -12, 14, 1, 0], ['duck', 44, 44, 1, 0], ['potty', -45, -44, 1, 0], ['fence', -24, -45, 5, 7],
    ],
    pickups: [[-16, 6], [16, -6], [0, 20], [0, -20], [-30, -26], [32, 28], [-28, 40], [28, -40], [44, 14], [-44, -26]],
    crowns: [[15, 10], [-15, -10], [34, 4], [-32, 18], [14, 34], [-14, -34]],
  };

  /* Rivals. style drives the decisions in js/ai.js; id matches their entry in SS.PARTS.driver,
     which holds their looks and perk (and lets you play as them). */
  SS.DRIVERS = [
    { id: 'brutus', name: 'Brutus', style: 'rammer',
      load: { chassis: 'dozer', engine: 'bigblock', front: 'spinner', armor: 'spikes', ability: 'turbo', paint: 'purple' } },
    { id: 'nellie', name: 'Nervous Nellie', style: 'coward',
      load: { chassis: 'cart', engine: 'mower', wheels: 'casters', front: 'cannon', rear: 'bees', ability: 'turbo', paint: 'pink' } },
    { id: 'mo', name: 'Magpie Mo', style: 'collector',
      load: { chassis: 'pickup', engine: 'bigblock', front: 'magnet', rear: 'cannon', armor: 'spikes', ability: 'hop', paint: 'green' } },
    { id: 'gary', name: 'Grudge Gary', style: 'revenge',
      load: { chassis: 'pickup', front: 'glove', armor: 'bubble', ability: 'horn', paint: 'black' } },
    { id: 'pete', name: 'Sneaky Pete', style: 'sneak',
      load: { chassis: 'cart', engine: 'hamster', front: 'spinner', rear: 'oil', armor: 'bubble', ability: 'turbo', paint: 'orange' } },
    { id: 'dot', name: 'Daredevil Dot', style: 'showoff',
      load: { chassis: 'pickup', engine: 'bigblock', wheels: 'springs', front: 'glove', ability: 'hop', paint: 'yellow' } },
    { id: 'tilda', name: 'Tank Tilda', style: 'hunter',
      load: { chassis: 'monster', engine: 'bigblock', wheels: 'tracks', front: 'cannon', rear: 'spinner', armor: 'plate', ability: 'shield', paint: 'blue' } },
    { id: 'chef', name: 'Chef Scorch', style: 'hunter',
      load: { chassis: 'garbage', engine: 'bigblock', front: 'flame', rear: 'cannon', armor: 'spikes', ability: 'horn', paint: 'white' } },
    { id: 'zap', name: 'Professor Zap', style: 'sneak',
      load: { chassis: 'sports', front: 'rocket', rear: 'oil', armor: 'bubble', ability: 'zap', paint: 'gold' } },
    { id: 'quack', name: 'Captain Quack', style: 'collector',
      load: { chassis: 'tub', front: 'saw', rear: 'mine', ability: 'hop', paint: 'white' } },
  ];

  SS.DIFFICULTY = {
    rookie: { name: 'Rookie', dealt: 0.42, taken: 1.25, think: 0.55, aim: 0.2, scrap: 0.8, keep: ['front', 'ability'] },
    regular: { name: 'Regular', dealt: 0.72, taken: 1, think: 0.3, aim: 0.09, scrap: 1, keep: ['front', 'rear', 'ability', 'armor', 'wheels', 'engine'] },
    mayhem: { name: 'Mayhem', dealt: 0.95, taken: 0.9, think: 0.14, aim: 0.02, scrap: 1.5, keep: ['front', 'rear', 'ability', 'armor', 'wheels', 'engine'] },
  };

  /* Rules for each mode. rules names an entry in SS.rules (js/modes.js) that runs every step.
     timed modes end on the clock, bring wrecks back, and rank by score.points. */
  const timeUp = sim => sim.time >= sim.mode.timed;
  SS.MODES = {
    derby: {
      name: 'Demolition Derby', rivals: 7, rewards: true, storm: { after: 100, over: 60, from: 80, to: 16, dps: 9 },
      over: sim => sim.vehicles.filter(v => v.alive).length <= 1,
    },
    rush: { name: 'Scrap Rush', rivals: 5, rewards: true, rules: 'rush', timed: 100, unit: 'scrap', over: timeUp },
    king: { name: 'King of the Heap', rivals: 5, rewards: true, rules: 'king', timed: 100, unit: 'points', over: timeUp },
    boss: { name: 'Boss Fight', rivals: 0, rewards: true, boss: 'betty', over: sim => !sim.boss.alive },
    test: { name: 'Test Drive', rivals: 2, rewards: false, dummies: true, over: () => false },
  };

  /* The Junkyard Cup: the same five rivals over four events, then the Junk King. */
  SS.CUP = {
    name: 'Junkyard Cup', rivals: 5, points: [10, 7, 5, 3, 2, 1], qualify: 3,
    events: [{ mode: 'derby', arena: 'rusty' }, { mode: 'rush', arena: 'frost' }, { mode: 'king', arena: 'neon' }, { mode: 'derby', arena: 'works' }, { mode: 'boss', boss: 'junkking' }],
  };
})(typeof window !== 'undefined' ? window : globalThis);
