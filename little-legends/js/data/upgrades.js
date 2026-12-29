/* Level-up cards. apply(s, p, game) changes the run's stats; abilities are read by weapons.js. */
LL.UPGRADES = [
  { id: 'might', name: 'Mighty Snacks', max: 6, color: '#ff8a8a', text: '+22% attack damage', apply: s => { s.damage += 0.22; } },
  { id: 'haste', name: 'Fizzy Juice', max: 6, color: '#ffe45c', text: '+15% attack speed', apply: s => { s.haste += 0.15; } },
  { id: 'boots', name: 'Zoomy Boots', max: 4, color: '#ffb05c', text: '+12% movement speed', apply: s => { s.move += 0.12; } },
  { id: 'regen', name: 'Sandwich Break', max: 5, color: '#f0c070', text: 'Regain 1 health every second', apply: s => { s.regen += 1; } },
  { id: 'crit', name: 'Lucky Clover', max: 5, color: '#7dff8f', text: '+10% critical hit chance', apply: s => { s.crit += 0.1; } },
  { id: 'extra', name: 'Extra Oomph', max: 3, color: '#a9c4ff', text: '+1 projectile, bolt, cloud or swing', apply: s => { s.extra += 1; } },
  { id: 'area', name: 'Big Energy', max: 5, color: '#ff9a3c', text: '+18% attack area', apply: s => { s.area += 0.18; } },
  { id: 'magnet', name: 'Crumb Magnet', max: 4, color: '#ff8aa0', text: '+45% crystal pickup radius', apply: s => { s.magnet *= 1.45; } },
  { id: 'hearty', name: 'Big Heart', max: 5, color: '#ff6d88', text: '+30 max health and heal 30', apply: (s, p) => { p.maxHp += 30; p.hp = Math.min(p.maxHp, p.hp + 30); } },
  { id: 'armor', name: 'Pot Lid', max: 4, color: '#c8d2e6', text: 'Take 2 less damage from every hit', apply: s => { s.armor += 2; } },
  { id: 'shield', name: 'Bubble Shield', max: 3, color: '#6fd3ff', text: 'A bubble blocks one hit and regrows', ability: true },
  { id: 'orbit', name: 'Twinkle Orbit', max: 5, color: '#ffe45c', text: 'Stars circle you and bop enemies', ability: true },
  { id: 'skyzap', name: 'Sky Zap', max: 5, color: '#cfd8ff', text: 'Lightning strikes random enemies', ability: true },
  { id: 'trail', name: 'Hot Feet', max: 5, color: '#ff6a2a', text: 'Leave a trail of flames', ability: true },
  { id: 'nova', name: 'Frost Ring', max: 5, color: '#bdeaff', text: 'A chilly ring pulses out and freezes', ability: true },
  { id: 'disc', name: 'Flying Saucers', icon: 'disc', max: 5, color: '#ff8aa0', text: 'Dinner plates ricochet around you', ability: true },
  { id: 'hive', name: 'Pocket Hive', icon: 'hive', max: 5, color: '#ffcf2e', text: 'Friendly bees chase enemies down', ability: true },
  { id: 'meteor', name: 'Snack Meteors', icon: 'meteor', max: 5, color: '#ff9a2a', text: 'Meteors crash onto enemies', ability: true },
  { id: 'beam', name: 'Rainbow Ray', icon: 'beam', max: 5, color: '#c99bff', text: 'A beam sweeps out in a new direction', ability: true },
];
/* most different abilities one run can carry, so a build stays focused */
LL.ABILITY_SLOTS = 5;

/* A maxed ability plus its partner upgrade unlocks a legendary card. */
LL.EVOLUTIONS = [
  { id: 'galaxy', base: 'orbit', need: 'magnet', level: 4, name: 'Galaxy Halo', text: 'A double ring of huge stars.' },
  { id: 'stormcrown', base: 'skyzap', need: 'might', level: 4, name: 'Storm Crown', text: 'Twice the strikes, each one explodes.' },
  { id: 'comet', base: 'trail', need: 'boots', level: 4, name: 'Comet Sneakers', text: 'A wide blazing road that melts crowds.' },
  { id: 'winter', base: 'nova', need: 'armor', level: 4, name: 'Winter Fortress', text: 'Vast freezing rings, twice as often.' },
  { id: 'dinner', base: 'disc', need: 'area', level: 4, name: 'Dinner Service', text: 'A whole cupboard of giant plates.' },
  { id: 'royal', base: 'hive', need: 'crit', level: 4, name: 'Royal Swarm', text: 'A cloud of stronger bees that sting twice.' },
  { id: 'doomsnack', base: 'meteor', need: 'extra', level: 4, name: 'Meteor Buffet', text: 'Bigger meteors that leave fires.' },
  { id: 'prism', base: 'beam', need: 'regen', level: 4, name: 'Prism Burst', text: 'Six rays at once.' },
];
LL.WEAPON_MAX = 5;
