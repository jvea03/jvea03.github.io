/* Magic words. Add one by adding a line: it appears in the spellbook by itself.
   el  = element (colour, effect, enemy weaknesses)   cd = turns before the magic works again
   hint = what the empty spellbook slot says           fx = list of [effect, amount, turns]
   Effects: dmg, all, burn, poison, freeze, weaken, mark, heal, regen, block, barrier, drain, cleanse, revive,
            treasure, focus, luck, reflect, break, again, shuffles, tiles, coins
   true = realm number: one of the five magical words of the story. It only works once that realm's boss is beaten. */
(function (root) {
  const LW = root.LW = root.LW || {};
  const S = (w, el, cd, fx, tx, hint, more) => Object.assign({ w, el, cd, fx, tx, hint }, more);

  LW.ELEMENTS = {
    fire: { name: 'Fire', ramp: ['#5c1a10', '#b5341a', '#f0752a', '#ffc04a', '#fff0b0'] },
    frost: { name: 'Frost', ramp: ['#1d4a78', '#3a86c0', '#7cc8ea', '#c0ecfa', '#ffffff'] },
    storm: { name: 'Storm', ramp: ['#4a2a80', '#7a58d0', '#b8a0ff', '#fff48a', '#ffffff'] },
    light: { name: 'Light', ramp: ['#8a5a18', '#d8a030', '#ffdc6a', '#fff4b8', '#ffffff'] },
    nature: { name: 'Nature', ramp: ['#1e4a24', '#3a8a38', '#78c848', '#c0f078', '#f4ffc8'] },
    water: { name: 'Water', ramp: ['#14386a', '#2468a8', '#48a8d8', '#98e0f0', '#f0ffff'] },
    stone: { name: 'Stone', ramp: ['#3a2e28', '#6a5648', '#9a8468', '#ccb890', '#f4e8c8'] },
    shadow: { name: 'Shadow', ramp: ['#1a1030', '#3e2468', '#7a3ea0', '#c070d8', '#f4c8ff'] },
    arcane: { name: 'Arcane', ramp: ['#123c48', '#1f7a80', '#3cc0b0', '#98f0d8', '#f0fffa'] },
  };

  LW.SPELLS = [
    // The words Webster teaches or hints at first
    S('fire', 'fire', 3, [['burn', 4, 3]], 'Burns the enemy for 3 turns.', 'Warm, orange, and very hungry.'),
    S('heal', 'light', 4, [['heal', 14]], 'Restores your health.', 'What a good bandage does.'),
    S('shield', 'stone', 4, [['block', 20]], 'Blocks a large hit.', 'A knight carries one on the other arm.'),
    S('freeze', 'frost', 5, [['freeze', 1], ['dmg', 4]], 'The enemy misses its next turn.', 'What ponds do in winter.'),
    S('light', 'light', 4, [['dmg', 5], ['treasure']], 'Reveals hidden treasure after the battle.', 'The opposite of heavy, and of dark.'),
    S('storm', 'storm', 4, [['all', 9]], 'Strikes every enemy.', 'Wind, rain and bad manners.'),
    S('poison', 'nature', 4, [['poison', 4, 5]], 'Hurts the enemy for 5 turns.', 'Never drink from this bottle.'),
    S('thunder', 'storm', 4, [['dmg', 22]], 'A great clap of extra damage.', 'You hear it after the flash.'),
    S('drain', 'shadow', 4, [['drain', 9]], 'Steals health from the enemy.', 'Where the bathwater goes.'),
    S('purify', 'light', 4, [['cleanse'], ['heal', 10]], 'Removes every bad effect on you.', 'To make perfectly clean.'),
    S('revive', 'light', 99, [['revive', .4]], 'Once per battle: get back up if you fall.', 'To bring back to life.'),
    S('barrier', 'arcane', 6, [['barrier', 0, 3]], 'Halves damage for 3 turns.', 'A wall that will not let you pass.'),

    // Secrets
    S('flame', 'fire', 3, [['burn', 5, 3]], 'A longer burn.', 'It dances on a candle.', { secret: 1 }),
    S('ember', 'fire', 2, [['burn', 3, 4]], 'A slow, stubborn burn.', 'The last glow of a campfire.', { secret: 1 }),
    S('heat', 'fire', 3, [['dmg', 7]], 'Turn it up.', 'The oven is full of it.', { secret: 1 }),
    S('hot', 'fire', 3, [['dmg', 5]], 'Do not touch.', 'The opposite of cold.', { secret: 1 }),
    S('ash', 'fire', 3, [['dmg', 5]], 'Gray, and still warm.', 'What a fire leaves behind.', { secret: 1 }),
    S('blaze', 'fire', 4, [['all', 5], ['burn', 4, 2]], 'Burns the enemy and scorches the rest.', 'A fire with ambition.', { secret: 1 }),
    S('inferno', 'fire', 5, [['all', 14], ['burn', 7, 3]], 'Everything is on fire.', 'A fire with too much ambition.', { secret: 1 }),
    S('dragon', 'fire', 5, [['dmg', 16], ['burn', 5, 2]], 'Borrow a dragon, briefly.', 'Hoards gold. Hates knights.', { secret: 1 }),
    S('phoenix', 'fire', 99, [['heal', 25], ['revive', .5]], 'Once per battle: rise from the ashes.', 'A bird that is its own egg.', { secret: 1 }),
    S('ice', 'frost', 3, [['weaken', 0, 2]], 'Enemy attacks are weaker for 2 turns.', 'Three letters, slippery.', { secret: 1 }),
    S('frost', 'frost', 4, [['dmg', 5], ['weaken', 0, 3]], 'Chills the enemy\'s attacks for 3 turns.', 'It draws ferns on windows.', { secret: 1 }),
    S('snow', 'frost', 4, [['all', 4], ['heal', 4]], 'Soft and quiet, but cold.', 'No two pieces are the same.', { secret: 1 }),
    S('winter', 'frost', 6, [['freeze', 1], ['all', 8]], 'The enemy misses a turn, the rest shiver.', 'The season with the longest nights.', { secret: 1 }),
    S('rain', 'water', 3, [['all', 4], ['cleanse']], 'Washes bad effects away.', 'Cats and dogs, supposedly.', { secret: 1 }),
    S('water', 'water', 3, [['dmg', 7], ['regen', 2, 3]], 'Refreshing for you, not for them.', 'A fish has no word for it.', { secret: 1 }),
    S('wet', 'water', 3, [['dmg', 5]], 'Splash.', 'The opposite of dry.', { secret: 1 }),
    S('wave', 'water', 3, [['all', 6]], 'Rolls over every enemy.', 'It says hello and it knocks you down.', { secret: 1 }),
    S('ocean', 'water', 4, [['all', 9], ['regen', 3, 3]], 'Deep, wide and on your side.', 'Too big to finish, too salty to start.', { secret: 1 }),
    S('wind', 'storm', 3, [['dmg', 4], ['shuffles', 1]], 'Blows in one extra New letters.', 'You can feel it, but only leaves can see it.', { secret: 1 }),
    S('bolt', 'storm', 3, [['dmg', 8]], 'Quick, bright and rude.', 'Locks a door or splits the sky.', { secret: 1 }),
    S('stone', 'stone', 3, [['block', 9], ['break', 1]], 'Guards you and cracks armor.', 'It gathers no moss while rolling.', { secret: 1 }),
    S('rock', 'stone', 3, [['dmg', 8]], 'Simple. Heavy. It works.', 'A stone that skipped its manners.', { secret: 1 }),
    S('sand', 'stone', 3, [['dmg', 7]], 'It gets everywhere.', 'A beach is made of it.', { secret: 1 }),
    S('mud', 'stone', 3, [['dmg', 5]], 'Splat.', 'Dirt after the rain.', { secret: 1 }),
    S('dirt', 'stone', 3, [['dmg', 7]], 'Right in the eyes.', 'Worms live in it.', { secret: 1 }),
    S('earth', 'stone', 4, [['dmg', 6], ['block', 10]], 'The ground takes your side.', 'You are standing on it. Probably.', { secret: 1 }),
    S('quake', 'stone', 4, [['all', 9], ['break', 2]], 'Shakes every enemy and breaks armor.', 'When the ground has had enough.', { secret: 1 }),
    S('hammer', 'stone', 4, [['dmg', 10], ['break', 2]], 'Smashes armor to bits.', 'To it, everything looks like a nail.', { secret: 1 }),
    S('thorn', 'nature', 3, [['reflect', 0, 1], ['dmg', 4]], 'The next hit hurts the enemy too.', 'Every rose brings one.', { secret: 1 }),
    S('vine', 'nature', 3, [['weaken', 0, 2], ['poison', 2, 3]], 'Tangles and stings.', 'A plant that likes to climb.', { secret: 1 }),
    S('bloom', 'nature', 4, [['regen', 5, 4]], 'Heals you a little every turn.', 'What buds dream about.', { secret: 1 }),
    S('venom', 'nature', 4, [['poison', 6, 4]], 'Snake-approved.', 'It comes with fangs attached.', { secret: 1 }),
    S('honey', 'nature', 4, [['heal', 12], ['weaken', 0, 1]], 'Sweet for you, sticky for them.', 'Made by thousands, stolen by bears.', { secret: 1 }),
    S('sun', 'light', 4, [['burn', 3, 2], ['heal', 3]], 'Small word, big star.', 'The nearest star.', { secret: 1 }),
    S('moon', 'light', 4, [['regen', 3, 3]], 'Heals you gently for 3 turns.', 'It has phases. Do not mention them.', { secret: 1 }),
    S('star', 'light', 4, [['dmg', 6], ['luck', 0, 1]], 'Your next word is a critical hit.', 'Wish on one.', { secret: 1 }),
    S('dawn', 'light', 4, [['cleanse'], ['regen', 3, 3]], 'A fresh start.', 'Night\'s last page.', { secret: 1 }),
    S('night', 'shadow', 4, [['dmg', 6], ['weaken', 0, 2]], 'Enemies swing at the dark.', 'Day\'s other half.', { secret: 1 }),
    S('shadow', 'shadow', 4, [['dmg', 12], ['weaken', 0, 2]], 'Something behind them moves.', 'It follows you but fears the dark.', { secret: 1 }),
    S('ghost', 'shadow', 5, [['reflect', 0, 1], ['block', 8]], 'The next hit passes back to its owner.', 'Says one word, and it is "boo".', { secret: 1 }),
    S('sleep', 'shadow', 6, [['freeze', 1]], 'The enemy nods off for a turn.', 'You do this for a third of your life.', { secret: 1 }),
    S('dream', 'shadow', 5, [['focus', .5], ['heal', 6]], 'Your next word is 50% stronger.', 'You only see it with your eyes shut.', { secret: 1 }),
    S('magic', 'arcane', 4, [['dmg', 8], ['tiles', 'charge', 2]], 'Charges two of your tiles.', 'The thing this whole book is about.', { secret: 1 }),
    S('spell', 'arcane', 4, [['dmg', 8], ['focus', .5]], 'Your next word is 50% stronger.', 'You are doing it right now.', { secret: 1 }),
    S('charm', 'arcane', 4, [['weaken', 0, 3]], 'The enemy finds you delightful.', 'Lucky bracelets are full of them.', { secret: 1 }),
    S('wizard', 'arcane', 5, [['dmg', 12], ['tiles', 'gold', 1]], 'Turns one tile golden.', 'Pointy hat, long beard, longer stories.', { secret: 1 }),
    S('mirror', 'arcane', 5, [['reflect', 0, 2]], 'Throws hits back for 2 turns.', 'It always copies you.', { secret: 1 }),
    S('time', 'arcane', 6, [['again']], 'Take another turn at once.', 'It flies, and it heals, and it tells.', { secret: 1 }),
    S('magnet', 'arcane', 5, [['dmg', 8], ['shuffles', 1]], 'Pulls in one extra New letters.', 'Sticks to the fridge.', { secret: 1 }),
    S('gold', 'light', 5, [['tiles', 'gold', 1], ['coins', 10]], 'Coins, and a golden tile.', 'Dragons sleep on it.', { secret: 1 }),
    S('luck', 'light', 5, [['luck', 0, 2]], 'Your next 2 words are critical hits.', 'Clovers, horseshoes and you.', { secret: 1 }),
    S('mend', 'light', 4, [['heal', 9], ['regen', 2, 2]], 'Stitches you back together.', 'To fix a torn sock.', { secret: 1 }),
    S('cure', 'light', 4, [['cleanse'], ['heal', 7]], 'Feel better.', 'What the doctor is looking for.', { secret: 1 }),
    S('rest', 'light', 4, [['heal', 8]], 'Five quiet minutes.', 'Even music has these.', { secret: 1 }),
    S('armor', 'stone', 4, [['block', 14]], 'Clank.', 'A very serious set of clothes.', { secret: 1 }),
    S('sword', 'stone', 3, [['dmg', 10]], 'Mightier than nothing. (The pen is mightier.)', 'The pen is mightier than this.', { secret: 1 }),
    S('knight', 'stone', 4, [['dmg', 12], ['block', 12]], 'Someone brave stands in front of you.', 'Rides a horse, in chess and in stories.', { secret: 1 }),
    S('brave', 'fire', 4, [['focus', .5], ['block', 6]], 'Your next word is 50% stronger.', 'Scared, but doing it anyway.', { secret: 1 }),
    S('courage', 'fire', 5, [['focus', 1], ['block', 15]], 'Your next word is twice as strong.', 'What the lion wanted.', { secret: 1 }),
    S('truth', 'light', 4, [['mark', .35, 3]], 'The enemy takes 35% more damage for 3 turns.', 'Stranger than fiction.', { secret: 1 }),
    S('laugh', 'light', 4, [['weaken', 0, 1], ['heal', 8]], 'Contagious. Hard to attack while doing it.', 'The best medicine, they say.', { secret: 1 }),
    S('friend', 'light', 5, [['heal', 12], ['dmg', 12]], 'You did not come here alone.', 'Someone who knows the worst of you and stays.', { secret: 1 }),
    S('read', 'arcane', 4, [['mark', .25, 2]], 'You study the enemy: it takes 25% more damage.', 'What you are doing to this hint.', { secret: 1 }),
    S('write', 'arcane', 4, [['tiles', 'charge', 2]], 'Charges two of your tiles.', 'What a quill is for.', { secret: 1 }),
    S('book', 'arcane', 4, [['dmg', 5], ['tiles', 'charge', 1]], 'Webster approves loudly.', 'Webster is a very handsome one.', { secret: 1 }),

    // The five magical words, one from each boss. The hint is also Webster's clue in the last battle
    S('alphabet', 'arcane', 4, [['dmg', 12], ['cleanse']], 'Hits with all twenty-six letters, and removes bad effects.', 'Twenty-six friends, always in the same line.', { true: 0 }),
    S('echo', 'water', 4, [['all', 9], ['heal', 6]], 'Bounces off every enemy, and heals you.', 'It always gets the last word. The last word.', { true: 1 }),
    S('ink', 'arcane', 4, [['dmg', 8], ['tiles', 'gold', 1]], 'A splat of damage, and one golden tile.', 'A pen is thirsty without it.', { true: 2 }),
    S('order', 'stone', 4, [['block', 14], ['heal', 8]], 'Puts everything back in place: block, and some healing.', 'A judge asks for it. A waiter takes it.', { true: 3 }),
    S('utter', 'light', 5, [['focus', 1], ['heal', 8]], 'Say it like you mean it: your next word is twice as strong.', 'To say out loud. Also the best kind of nonsense.', { true: 4 }),
  ];
  LW.SPELL = {};
  LW.SPELLS.forEach(s => { LW.SPELL[s.w] = s; });

  /* The example word for each element. The first time a creature weak to it turns up, these letters are always dealt. */
  LW.LESSON = { fire: 'fire', frost: 'frost', storm: 'storm', light: 'light', nature: 'venom', water: 'water', stone: 'rock', shadow: 'shadow', arcane: 'magic' };

  /* Little remarks from Webster. They do nothing else. */
  LW.QUIPS = {
    thesaurus: 'How DARE you. I am a dictionary.', sorry: 'Apology accepted.', bear: 'Careful. One slip and that is a pear.', pear: 'Careful. One slip and that is a bear.', bread: 'Or a beard, if you are not careful.', beard: 'Or bread, if you are lucky.',
    jot: 'Hey, that\'s you!', word: 'Technically correct.', words: 'Technically correct, several times.', web: 'My name begins with one. The spiders are very proud.', scramble: 'Please do not encourage him.', eggs: 'Scrambled? How dare you.', sandwich: 'The King would like two.', lemonade: 'It is on its way.',
    page: 'Please do not lick your finger first.', library: 'I miss mine.', moth: 'WHERE?', moths: 'WHERE? HOW MANY?', burn: 'Careful with that near paper.',
    snail: 'Mister Ampersand will be flattered.', poem: 'Ooh, fancy.', cat: 'A classic.', the: 'My most used page.', pun: 'You called?', spelling: 'My favorite sport.', dictionary: 'Yes?',
    silence: 'Shh. Oh.', verb: 'Now that is an action.', noun: 'A person, place or thing. This one is a thing.', typo: 'I have never made one. Moving on.',
  };
})(typeof window === 'undefined' ? globalThis : window);
