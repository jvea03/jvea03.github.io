/* Arenas, rival drivers, difficulty levels and game modes.
   Arena layouts are plain data: js/sim.js collides with them and js/arena.js draws them,
   so a new arena is a new entry in SS.ARENAS (plus any new scenery in arena.js). */
(function (root) {
  const SS = root.SS;

  SS.ARENAS = {
    rusty: {
      name: 'Rusty Acres', half: 55, ground: 'dirt',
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
    },
  };

  /* Rivals. style drives the decisions in js/ai.js. */
  SS.DRIVERS = [
    { name: 'Brutus', style: 'rammer', quip: 'Always aims for the biggest dent.',
      load: { chassis: 'monster', engine: 'bigblock', wheels: 'giant', front: 'spinner', armor: 'spikes', ability: 'turbo', paint: 'purple' } },
    { name: 'Nervous Nellie', style: 'coward', quip: 'Shoots from far away and runs.',
      load: { chassis: 'cart', engine: 'mower', wheels: 'casters', front: 'cannon', rear: 'oil', ability: 'turbo', paint: 'pink' } },
    { name: 'Magpie Mo', style: 'collector', quip: 'Cannot leave a shiny thing alone.',
      load: { chassis: 'pickup', engine: 'bigblock', front: 'magnet', rear: 'cannon', armor: 'spikes', ability: 'hop', paint: 'green' } },
    { name: 'Grudge Gary', style: 'revenge', quip: 'Remembers everything.',
      load: { chassis: 'pickup', front: 'glove', armor: 'bubble', ability: 'horn', paint: 'black' } },
    { name: 'Sneaky Pete', style: 'sneak', quip: 'Waits until you look away.',
      load: { chassis: 'cart', engine: 'hamster', front: 'spinner', rear: 'oil', armor: 'bubble', ability: 'turbo', paint: 'orange' } },
    { name: 'Daredevil Dot', style: 'showoff', quip: 'Never met a ramp she did not like.',
      load: { chassis: 'pickup', engine: 'bigblock', wheels: 'springs', front: 'glove', ability: 'hop', paint: 'yellow' } },
    { name: 'Tank Tilda', style: 'hunter', quip: 'Picks on whoever is limping.',
      load: { chassis: 'monster', engine: 'bigblock', wheels: 'tracks', front: 'cannon', rear: 'spinner', armor: 'plate', ability: 'shield', paint: 'blue' } },
  ];

  SS.DIFFICULTY = {
    rookie: { name: 'Rookie', dealt: 0.42, taken: 1.25, think: 0.55, aim: 0.2, scrap: 0.8, keep: ['front', 'ability'] },
    regular: { name: 'Regular', dealt: 0.72, taken: 1, think: 0.3, aim: 0.09, scrap: 1, keep: ['front', 'rear', 'ability', 'armor', 'wheels', 'engine'] },
    mayhem: { name: 'Mayhem', dealt: 0.95, taken: 0.9, think: 0.14, aim: 0.02, scrap: 1.5, keep: ['front', 'rear', 'ability', 'armor', 'wheels', 'engine'] },
  };

  /* Rules for each mode. New modes (Scrap Rush, King of the Junkyard, bosses, championship)
     add an entry with rivals and the hooks sim.js calls: update(sim, dt) and over(sim). */
  SS.MODES = {
    derby: {
      name: 'Demolition Derby', rivals: 7, rewards: true, storm: { after: 100, over: 60, from: 80, to: 16, dps: 9 },
      over: sim => sim.vehicles.filter(v => v.alive).length <= 1,
    },
    boss: { name: 'Boss Battle', rivals: 0, rewards: true, boss: 'betty', over: sim => !sim.boss.alive },
    test: { name: 'Test Drive', rivals: 2, rewards: false, dummies: true, over: () => false },
  };
})(typeof window !== 'undefined' ? window : globalThis);
