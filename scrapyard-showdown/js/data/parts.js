/* Every vehicle part and what it does. To add a part: add an entry here, then draw it in
   js/models.js. A new weapon or ability also needs its behaviour in js/sim.js.

   Numbers: chassis give the base values. Other parts change them:
     mass, hp        added
     force, top, grip, turn, ram    multiplied (1 = no change)
     def             damage taken is multiplied by this (lower is tougher)            */
(function (root) {
  const SS = root.SS;

  SS.RARITY = {
    common: { name: 'Common', color: '#b9c2cc' },
    uncommon: { name: 'Uncommon', color: '#5fd068' },
    rare: { name: 'Rare', color: '#4da6ff' },
    epic: { name: 'Epic', color: '#c56bff' },
    legendary: { name: 'Legendary', color: '#ffb02e' },
  };

  SS.SLOTS = [
    ['chassis', 'Chassis'], ['engine', 'Engine'], ['wheels', 'Wheels'], ['front', 'Front weapon'],
    ['rear', 'Rear weapon'], ['armor', 'Armor'], ['ability', 'Special'], ['paint', 'Paint'],
  ];

  SS.PARTS = {
    chassis: {
      pickup: { name: 'Rusty Pickup', rarity: 'common', cost: 0, desc: 'Good at everything, great at nothing. Smells faintly of hay.',
        mass: 1400, hp: 240, force: 22000, top: 26, grip: 7, turn: 2.35, ram: 1, len: 4.4, wid: 2.3 },
      cart: { name: 'Shopping Cart', rarity: 'uncommon', cost: 350, desc: 'Featherlight and very quick to turn. Folds like one, too.',
        mass: 800, hp: 215, force: 15500, top: 29, grip: 6.4, turn: 3.0, ram: 0.9, len: 3.8, wid: 2.1 },
      monster: { name: 'Monster Truck', rarity: 'rare', cost: 900, desc: 'Huge, tough and hits like a falling fridge. Slow to get going, and hurts when hit from the side.',
        mass: 2300, hp: 280, force: 29000, top: 23.5, grip: 6.4, turn: 1.95, ram: 1.04, len: 4.8, wid: 2.9 },
      // Bosses. hidden keeps them out of the garage.
      betty: { hidden: true, name: 'Big Betty', rarity: 'legendary', cost: 0,
        mass: 9000, hp: 1200, force: 90000, top: 12, grip: 6, turn: 1.5, ram: 1, len: 9.6, wid: 6.4 },
    },
    engine: {
      stock: { name: 'Hand-me-down V6', rarity: 'common', cost: 0, desc: 'It starts most of the time.' },
      mower: { name: 'Lawnmower Motor', rarity: 'common', cost: 80, desc: 'Weighs nothing and snaps off the line, but runs out of puff early.',
        mass: -180, force: 1.02, top: 0.87, turn: 1.06, hp: -10 },
      bigblock: { name: 'Big Block Belcher', rarity: 'rare', cost: 500, desc: 'Heaps of shove and speed. Heavy, and makes steering lazy.',
        mass: 320, force: 1.34, top: 1.08, turn: 0.9 },
      hamster: { name: 'Hamster Turbine', rarity: 'epic', cost: 850, desc: 'Ridiculous top speed once the hamster gets going. Slow to spin up and fragile.',
        mass: -60, force: 0.86, top: 1.3, hp: -35 },
      jet: { name: 'Jet Toaster', rarity: 'legendary', cost: 1800, desc: 'Blistering power. The crumbs catch fire, so you take more damage.',
        mass: 60, force: 1.42, top: 1.18, grip: 0.88, def: 1.18 },
    },
    wheels: {
      stock: { name: 'Bald Tires', rarity: 'common', cost: 0, desc: 'Round. That is the nicest thing we can say.', wr: 0.55, ww: 0.42 },
      casters: { name: 'Wobbly Casters', rarity: 'uncommon', cost: 180, desc: 'Spins on a dime and drifts forever. Very little grip.',
        mass: -90, turn: 1.25, grip: 0.62, top: 1.03, wr: 0.42, ww: 0.3 },
      giant: { name: 'Giant Tires', rarity: 'rare', cost: 450, desc: 'Stand tall, shrug off bumps and shove harder. Tippy and slower to turn.',
        mass: 220, top: 1.04, turn: 0.88, ram: 1.08, hp: 15, wr: 0.95, ww: 0.7, tippy: 1.3, offroad: true },
      springs: { name: 'Spring Suspension', rarity: 'uncommon', cost: 260, desc: 'Big air and soft landings, plus a bouncy shrug when rammed. Wobbles in corners.',
        mass: 40, grip: 0.9, def: 0.94, wr: 0.58, ww: 0.44, bounce: 1.35, softLanding: true },
      tracks: { name: 'Tank Tracks', rarity: 'epic', cost: 800, desc: 'Grips anything, ignores oil and is hard to flip. Heavy and slow, with exposed sides.',
        mass: 420, top: 0.8, force: 1.06, grip: 1.7, turn: 1, ram: 1.06, hp: 10, wr: 0.55, ww: 0.6, tippy: 0.4, noDrift: true, oilProof: true },
    },
    front: {
      none: { name: 'Plain Bumper', rarity: 'common', cost: 0, desc: 'No gadgets and no extra weight.' },
      glove: { name: 'Boxing Glove Launcher', rarity: 'uncommon', cost: 220, desc: 'Punches rivals into next week. Modest damage, short reach.',
        mass: 90, weapon: 'glove', cd: 3.2 },
      cannon: { name: 'Tennis Ball Cannon', rarity: 'common', cost: 120, desc: 'Three fuzzy shots that aim a little for you. Light damage.',
        mass: 70, weapon: 'cannon', cd: 1.5 },
      spinner: { name: 'Spinning Bumper', rarity: 'rare', cost: 550, desc: 'Shreds anyone you touch. Fire to overspin. Heavy nose, lazier steering.',
        mass: 230, turn: 0.9, weapon: 'spinner', cd: 8 },
      magnet: { name: 'Magnetic Bumper', rarity: 'epic', cost: 700, desc: 'Drags rivals and pickups toward your nose. No damage on its own, but adds punch to your rams.',
        mass: 150, weapon: 'magnet', cd: 6, ram: 1.28 },
    },
    rear: {
      none: { name: 'Nothing', rarity: 'common', cost: 0, desc: 'Just a tailpipe.' },
      oil: { name: 'Oil Slick Dispenser', rarity: 'common', cost: 140, desc: 'Leaves a puddle that sends chasers spinning. Does no damage.',
        mass: 60, weapon: 'oil', cd: 5 },
      cannon: { name: 'Rear Ball Cannon', rarity: 'uncommon', cost: 260, desc: 'Pelts whoever is on your tail.',
        mass: 80, weapon: 'cannon', cd: 1.9 },
      glove: { name: 'Tail Punch', rarity: 'rare', cost: 420, desc: 'A spring glove for tailgaters. Heavy for what it does.',
        mass: 160, weapon: 'glove', cd: 3.8 },
      spinner: { name: 'Rear Spinner', rarity: 'epic', cost: 750, desc: 'Reversing into people becomes a lifestyle.',
        mass: 250, turn: 0.92, weapon: 'spinner', cd: 9 },
    },
    armor: {
      none: { name: 'Bare Metal', rarity: 'common', cost: 0, desc: 'Light and breezy.' },
      bubble: { name: 'Bubble Wrap', rarity: 'common', cost: 100, desc: 'A little protection for almost no weight. Very satisfying.',
        mass: 30, def: 0.9 },
      spikes: { name: 'Spiky Fenders', rarity: 'uncommon', cost: 300, desc: 'Hit much harder when ramming. Barely protects you.',
        mass: 140, ram: 1.25, def: 0.97 },
      plate: { name: 'Reinforced Armor', rarity: 'rare', cost: 520, desc: 'Very tough from the front. Very heavy.',
        mass: 450, hp: 45, def: 0.82, turn: 0.94 },
      vault: { name: 'Bank Vault Doors', rarity: 'legendary', cost: 1600, desc: 'Shrugs off head-on hits, if you can get it moving. Easy to outrun and outflank.',
        mass: 850, hp: 80, def: 0.76, turn: 0.82, top: 0.86 },
    },
    ability: {
      turbo: { name: 'Turbo Booster', rarity: 'common', cost: 0, desc: 'A burst of speed for the perfect ram.', cd: 7 },
      hop: { name: 'Pogo Jump', rarity: 'uncommon', cost: 240, desc: 'Leap over trouble. Land on a rival to stomp them.', cd: 5 },
      horn: { name: 'Mega Air Horn', rarity: 'rare', cost: 450, desc: 'HOOONK! Blows everyone nearby away.', cd: 10 },
      shield: { name: 'Soap Bubble Shield', rarity: 'epic', cost: 750, desc: 'Three seconds of shrugging off most damage. Long wait after.', cd: 15 },
      quake: { name: "Betty's Big Boot", rarity: 'legendary', cost: 0, prize: 'betty', prizeText: 'Beat Big Betty', desc: 'A leap with a huge shockwave when you land. Slow to recharge, and rivals can see it coming.', cd: 10 },
    },
    paint: {
      red: { name: 'Fire Engine', rarity: 'common', cost: 0, hex: 0xe8433a },
      blue: { name: 'Puddle Blue', rarity: 'common', cost: 0, hex: 0x2f8fe8 },
      yellow: { name: 'Banana', rarity: 'common', cost: 0, hex: 0xffc928 },
      green: { name: 'Pickle', rarity: 'common', cost: 50, hex: 0x4fbf46 },
      orange: { name: 'Traffic Cone', rarity: 'common', cost: 50, hex: 0xff7a1a },
      purple: { name: 'Grape Soda', rarity: 'uncommon', cost: 90, hex: 0x8b52d9 },
      pink: { name: 'Bubblegum', rarity: 'uncommon', cost: 90, hex: 0xff6fb5 },
      white: { name: 'Marshmallow', rarity: 'rare', cost: 150, hex: 0xf2efe6 },
      black: { name: 'Burnt Toast', rarity: 'rare', cost: 150, hex: 0x2b2d36 },
      gold: { name: 'Pure Gold', rarity: 'legendary', cost: 1200, hex: 0xffb51f },
    },
  };

  SS.STARTER = { chassis: 'pickup', engine: 'stock', wheels: 'stock', front: 'none', rear: 'none', armor: 'none', ability: 'turbo', paint: 'red' };

  /* A loadout with every slot filled by a part that exists. */
  SS.cleanLoadout = l => {
    const out = {};
    for (const [slot] of SS.SLOTS) out[slot] = l && SS.PARTS[slot][l[slot]] ? l[slot] : SS.STARTER[slot];
    return out;
  };

  SS.computeStats = loadout => {
    const l = SS.cleanLoadout(loadout), c = SS.PARTS.chassis[l.chassis];
    const s = { mass: c.mass, hp: c.hp, force: c.force, top: c.top, grip: c.grip, turn: c.turn, ram: c.ram, def: 1,
      len: c.len, wid: c.wid, tippy: 1, bounce: 1, softLanding: false, noDrift: false, oilProof: false, offroad: false };
    for (const slot of ['engine', 'wheels', 'front', 'rear', 'armor']) {
      const p = SS.PARTS[slot][l[slot]];
      s.mass += p.mass || 0;
      s.hp += p.hp || 0;
      for (const k of ['force', 'top', 'grip', 'turn', 'ram', 'def']) if (p[k]) s[k] *= p[k];
      for (const k of ['tippy', 'bounce', 'softLanding', 'noDrift', 'oilProof', 'offroad']) if (p[k] !== undefined) s[k] = p[k];
    }
    if (l.chassis === 'monster') s.offroad = true;
    s.accel = s.force / s.mass;
    // Extra damage taken from the side and behind: nothing up to 1700 kg, then rising with weight.
    s.soft = SS.clamp((s.mass - 1700) / 2600, 0, 0.75);
    return s;
  };

  /* The six bars in the garage, each 0 to 1, with a number to read. */
  SS.statBars = loadout => {
    const s = SS.computeStats(loadout), l = SS.cleanLoadout(loadout);
    const bar = (v, lo, hi) => SS.clamp((v - lo) / (hi - lo), 0.04, 1);
    let dmg = s.ram * Math.sqrt(s.mass / 1400) * 100;
    for (const slot of ['front', 'rear']) {
      const w = SS.PARTS[slot][l[slot]].weapon;
      dmg += { cannon: 18, glove: 16, spinner: 40 }[w] || 0;
    }
    const tough = s.hp / s.def;
    return [
      ['Max speed', bar(s.top, 17, 38), Math.round(s.top * 3.6) + ' km/h'],
      ['Acceleration', bar(s.accel, 6, 28), s.accel.toFixed(1)],
      ['Handling', bar(s.turn * Math.pow(s.grip / 7, 0.3), 1.2, 4), (s.turn * Math.pow(s.grip / 7, 0.3)).toFixed(1)],
      ['Durability', bar(tough, 100, 700), Math.round(tough)],
      ['Weight', bar(s.mass, 400, 4200), Math.round(s.mass) + ' kg'],
      ['Damage', bar(dmg, 50, 230), Math.round(dmg)],
    ];
  };
})(typeof window !== 'undefined' ? window : globalThis);
