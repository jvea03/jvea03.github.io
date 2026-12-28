/* ai: chase | weave | charge | spit | burst  (handled in game.js) */
LL.ENEMIES = {
  grumpcap: { name: 'Grumpcap', sprite: 'grumpcap', hp: 13, speed: 29, damage: 8, r: 6, xp: 1, ai: 'chase', puff: '#e0473f' },
  buzzby: { name: 'Buzzby', sprite: 'buzzby', hp: 8, speed: 54, damage: 6, r: 5, xp: 1, ai: 'weave', puff: '#ffcf2e' },
  prickle: { name: 'Prickle', sprite: 'prickle', hp: 30, speed: 30, damage: 14, r: 7, xp: 2, ai: 'charge', puff: '#9b6335' },
  spitbud: { name: 'Spitbud', sprite: 'spitbud', hp: 22, speed: 20, damage: 9, r: 7, xp: 2, ai: 'spit', puff: '#ff6fb0' },
  chonk: { name: 'Chonk Snail', sprite: 'chonk', hp: 110, speed: 16, damage: 18, r: 11, xp: 6, ai: 'chase', puff: '#8a6ad0', heavy: true },
  puffball: { name: 'Puffball', sprite: 'puffball', hp: 20, speed: 40, damage: 18, r: 7, xp: 2, ai: 'burst', puff: '#ffb3c8' },
};
