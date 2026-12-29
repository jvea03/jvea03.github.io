/* ai: chase | weave | charge | spit | burst | hop | blink  (handled in game.js) */
(function () {
  const E = {};
  // five jobs every world fills with its own creatures
  const KINDS = {
    walker: { hp: 13, speed: 29, damage: 8, r: 6, xp: 1, ai: 'chase' },
    fast: { hp: 8, speed: 54, damage: 6, r: 5, xp: 1, ai: 'weave' },
    charger: { hp: 30, speed: 30, damage: 14, r: 7, xp: 2, ai: 'charge' },
    spitter: { hp: 22, speed: 20, damage: 9, r: 7, xp: 2, ai: 'spit' },
    heavy: { hp: 110, speed: 16, damage: 18, r: 11, xp: 6, ai: 'chase', heavy: true },
    bomber: { hp: 20, speed: 40, damage: 18, r: 7, xp: 2, ai: 'burst' },
  };
  const add = (id, name, kind, puff, extra) => { E[id] = Object.assign({ name, sprite: id, puff }, KINDS[kind], extra); };

  add('grumpcap', 'Grumpcap', 'walker', '#e0473f');
  add('buzzby', 'Buzzby', 'fast', '#ffcf2e', { fly: true });
  add('prickle', 'Prickle', 'charger', '#9b6335');
  add('spitbud', 'Spitbud', 'spitter', '#ff6fb0');
  add('chonk', 'Chonk Snail', 'heavy', '#8a6ad0');
  add('puffball', 'Puffball', 'bomber', '#ffb3c8');

  add('cactus', 'Grumbly Cactus', 'walker', '#4fa84a');
  add('scorp', 'Scoot Scorpion', 'fast', '#e0803a');
  add('tumble', 'Tumblegrump', 'charger', '#b98a4a');
  add('lizard', 'Sun Lizard', 'spitter', '#d9c23a');
  add('mummy', 'Snack Mummy', 'heavy', '#e8dcb8');

  add('snowling', 'Snowling', 'walker', '#dff1ff');
  add('penguin', 'Hop Penguin', 'fast', '#3a4a72', { ai: 'hop' });
  add('ramling', 'Ice Ramling', 'charger', '#a9c4e8');
  add('icespit', 'Frost Sprite', 'spitter', '#7fd8ff', { fly: true });
  add('golem', 'Ice Block Bruiser', 'heavy', '#9ed8ff');

  add('cinder', 'Cinder Kid', 'walker', '#ff7a2a');
  add('firebat', 'Toasty Bat', 'fast', '#c8394a', { fly: true });
  add('magboom', 'Magma Pop', 'bomber', '#ff5a1f');
  add('lavaspit', 'Lava Newt', 'spitter', '#ff9a2a');
  add('boulder', 'Grumpy Boulder', 'heavy', '#6a5560', { ai: 'charge' });

  add('blip', 'Blip', 'walker', '#7dff8f');
  add('wisp', 'Blink Wisp', 'fast', '#c99bff', { ai: 'blink', fly: true, hp: 11 });
  add('saucerette', 'Saucerette', 'spitter', '#59e1ff', { fly: true });
  add('asteroid', 'Rude Asteroid', 'charger', '#8d7ca8');
  add('gloop', 'Void Gloop', 'heavy', '#8a46c8');

  LL.ENEMIES = E;
})();
