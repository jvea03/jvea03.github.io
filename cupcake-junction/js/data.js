// Everything in the world of Cupcake Junction: ingredients, recipes, towns, people and the story. No rules here; those are in sim.js.
const DATA = (() => {
  // name, usual price
  const ING = {
    batter: ['Cake batter', 4], butter: ['Buttercream', 4], sprinkles: ['Sprinkles', 3], straw: ['Strawberries', 6],
    lemon: ['Lemons', 5], blue: ['Blueberries', 7], salt: ['Sea salt', 2], coffee: ['Coffee', 9], caramel: ['Caramel', 8],
    cheese: ['Cream cheese', 7], carrot: ['Carrots', 3], walnut: ['Walnuts', 8], honey: ['Honey', 7], cherry: ['Cherries', 9],
    cocoa: ['Cocoa', 7], mint: ['Mint', 7], mallow: ['Marshmallows', 6], coconut: ['Coconut', 9], banana: ['Bananas', 5],
    vanilla: ['Vanilla', 12], ginger: ['Ginger', 9], chilli: ['Chillies', 8], pist: ['Pistachios', 14], saffron: ['Saffron', 26], rose: ['Rose petals', 15],
  };
  // need: in the order the hoppers stand. v: what a box usually sells for. tag: what kind of cake it is, for town tastes.
  // from: 'start', 'story', 'buy' (with town and cost) or 'secret' (found in the test kitchen, with a clue).
  // look: case, cake, frosting, topping
  const REC = {
    sprinkle: { name: 'Sprinkle Classic', need: ['batter', 'butter', 'sprinkles'], v: 24, tag: 'sweet', from: 'start', look: ['#d6275b', '#e9b872', '#fff3f6', 'sprinkles'] },
    straw: { name: 'Strawberry Swirl', need: ['batter', 'butter', 'straw'], v: 31, tag: 'fruity', from: 'story', look: ['#7cc6a4', '#e9b872', '#ff9fb8', 'straw'] },
    lemon: { name: 'Harbour Lemon', need: ['batter', 'butter', 'lemon'], v: 32, tag: 'fruity', from: 'story', look: ['#2f7fb8', '#f2cf74', '#ffe98a', 'lemon'] },
    blue: { name: 'Blueberry Bonnet', need: ['batter', 'butter', 'blue'], v: 38, tag: 'fruity', from: 'secret', clue: 'One Pip Harbour berry, and the two things every cake starts with.', look: ['#f4b740', '#d9a566', '#a9a4ef', 'blue'] },
    coffee: { name: 'Night Shift', need: ['batter', 'butter', 'coffee', 'caramel'], v: 54, tag: 'rich', from: 'story', look: ['#4b2a3c', '#9a6238', '#c99a6b', 'bean'] },
    salty: { name: 'Salty Sailor', need: ['batter', 'butter', 'caramel', 'salt'], v: 50, tag: 'rich', from: 'secret', clue: 'Clattergate makes it sticky. Pip Harbour makes it thirsty.', look: ['#1f4e79', '#d9a566', '#f0c27a', 'drizzle'] },
    carrot: { name: 'Carrot Top', need: ['batter', 'carrot', 'walnut', 'cheese'], v: 56, tag: 'earthy', from: 'story', look: ['#5d9c59', '#c9782f', '#fff6e0', 'carrot'] },
    honey: { name: "Bee's Knees", need: ['batter', 'butter', 'honey', 'lemon'], v: 56, tag: 'sweet', from: 'secret', clue: 'A sore throat would love it: something from a hive, something sour.', look: ['#4b2a3c', '#e9b04c', '#ffd25e', 'bee'] },
    cocoa: { name: 'Double Cocoa', need: ['batter', 'cocoa', 'butter'], v: 42, tag: 'rich', from: 'buy', at: 'custard', cost: 700, look: ['#e06b4f', '#5b3222', '#7d4a33', 'shavings'] },
    campfire: { name: 'Campfire', need: ['batter', 'cocoa', 'caramel', 'mallow'], v: 64, tag: 'rich', from: 'story', look: ['#d9482b', '#5b3222', '#fff6ea', 'flame'] },
    mint: { name: 'Minty Avalanche', need: ['batter', 'cocoa', 'mint', 'butter'], v: 62, tag: 'fresh', from: 'secret', clue: 'Everything you need but the frosting grows cold on Mount Custard. Leave out the fluffy one.', look: ['#ffffff', '#5b3222', '#a5e5cf', 'mint'] },
    forest: { name: 'Black Forest Express', need: ['batter', 'cocoa', 'butter', 'cherry'], v: 68, tag: 'rich', from: 'buy', at: 'honey', cost: 1200, look: ['#7a1430', '#4a2619', '#fff3f6', 'cherry'] },
    coconut: { name: 'Coconut Cloud', need: ['batter', 'vanilla', 'cheese', 'coconut'], v: 80, tag: 'fresh', from: 'story', look: ['#22a7a0', '#f2dca5', '#ffffff', 'coconut'] },
    split: { name: 'Banana Split', need: ['batter', 'banana', 'butter', 'straw', 'cherry'], v: 78, tag: 'sweet', from: 'secret', clue: 'A sundae in a paper case: one yellow, two reds, plenty of cream.', look: ['#f4b740', '#f2cf74', '#ffd3df', 'split'] },
    hummer: { name: 'Hummingbird', need: ['batter', 'banana', 'walnut', 'cheese', 'coconut'], v: 92, tag: 'earthy', from: 'buy', at: 'tumble', cost: 2500, look: ['#d6275b', '#d9a566', '#fff6e0', 'bird'] },
    ginger: { name: 'Ginger Snap', need: ['batter', 'ginger', 'honey', 'cheese'], v: 78, tag: 'spicy', from: 'story', look: ['#8a3f1c', '#a9602b', '#fbe3bd', 'cookie'] },
    dragon: { name: "Dragon's Lunch", need: ['batter', 'cocoa', 'chilli', 'butter'], v: 76, tag: 'spicy', from: 'secret', clue: 'Dark as Mount Custard at midnight, hot as Sandwhistle at noon.', look: ['#2b1a24', '#4a2619', '#e8452c', 'chilli'] },
    palace: { name: 'Pistachio Palace', need: ['batter', 'vanilla', 'pist', 'butter', 'rose'], v: 138, tag: 'fancy', from: 'buy', at: 'meringue', cost: 6000, look: ['#e0a92e', '#e8cf8e', '#bcd88a', 'pist'] },
    rose: { name: 'Rose Duchess', need: ['batter', 'straw', 'vanilla', 'butter', 'rose'], v: 120, tag: 'fancy', from: 'story', look: ['#6b2d73', '#f2cf9a', '#f6a8c4', 'rose'] },
    gold: { name: 'The Golden Crumb', need: ['batter', 'saffron', 'honey', 'cheese', 'pist'], v: 168, tag: 'fancy', from: 'secret', clue: 'Aunt Plum\'s last page: "Gold from the desert, gold from the hive, green for luck. No buttercream, dear. Cheese."', look: ['#3b1633', '#f0a92a', '#ffd76a', 'crown'] },
  };
  // pos: on the wide map and on the tall map, 0 to 1. size: how many boxes the cafe takes before the price falls far.
  const TOWN = {
    puddle: { name: 'Puddlebrook', line: 'Home. Mostly meadow, partly puddle.', pos: [.15, .60, .22, .84], rich: .95, size: 110, likes: 'sweet', dislikes: 'spicy', sells: ['batter', 'butter', 'sprinkles', 'straw'], cafe: 'The Soggy Biscuit', bakery: 0 },
    pip: { name: 'Pip Harbour', line: 'Fishing boats, gulls and very strong opinions about lemons.', pos: [.30, .85, .74, .86], rich: 1, size: 120, likes: 'fruity', dislikes: 'earthy', sells: ['batter', 'butter', 'lemon', 'blue', 'salt'], cafe: 'The Salty Spoon' },
    clatter: { name: 'Clattergate', line: 'The city that never stops hammering.', pos: [.41, .50, .46, .67], rich: 1.06, size: 200, likes: 'rich', dislikes: 'fancy', sells: ['batter', 'butter', 'sprinkles', 'coffee', 'caramel'], cafe: 'Cog and Kettle', bakery: 1500 },
    honey: { name: 'Honeyfold', line: 'Orchards, beehives and a slow pace.', pos: [.30, .26, .20, .50], rich: 1.04, size: 130, likes: 'earthy', dislikes: 'rich', sells: ['batter', 'cheese', 'carrot', 'walnut', 'honey', 'cherry', 'straw'], cafe: 'The Nectar Rooms' },
    custard: { name: 'Mount Custard', line: 'Top of the line. Bring a second sweater.', pos: [.54, .17, .36, .28], rich: 1.1, size: 130, likes: 'rich', dislikes: 'fresh', sells: ['batter', 'butter', 'cocoa', 'mint', 'mallow'], cafe: 'The Frozen Fork' },
    tumble: { name: 'Tumble Isle', line: 'The train goes under the sea. Nobody asks how.', pos: [.64, .84, .82, .60], rich: 1.15, size: 140, likes: 'fresh', dislikes: 'rich', sells: ['batter', 'butter', 'coconut', 'banana', 'vanilla'], cafe: 'The Lazy Coconut', bakery: 9000 },
    sand: { name: 'Sandwhistle', line: 'A spice town in a sea of dunes.', pos: [.70, .47, .78, .36], rich: 1.14, size: 150, likes: 'spicy', dislikes: 'fruity', sells: ['batter', 'cheese', 'ginger', 'chilli', 'pist', 'saffron'], cafe: 'The Hot Cushion' },
    meringue: { name: 'Grand Meringue', line: 'The capital. Even the pigeons wear collars.', pos: [.87, .25, .70, .13], rich: 1.32, size: 240, likes: 'fancy', dislikes: 'earthy', sells: ['batter', 'butter', 'cheese', 'vanilla', 'rose', 'cherry'], cafe: 'The Gilded Crumb', bakery: 25000 },
  };
  const RAIL = [['puddle', 'pip', 1], ['puddle', 'clatter', 1], ['pip', 'clatter', 1], ['clatter', 'honey', 1], ['puddle', 'honey', 1], ['honey', 'custard', 1], ['clatter', 'custard', 1], ['pip', 'tumble', 2], ['clatter', 'sand', 2], ['tumble', 'sand', 2], ['sand', 'meringue', 1], ['custard', 'meringue', 2]];
  const WHO = {
    penny: 'Mr Pennywhistle', plum: 'Great-Aunt Plum', marrow: 'Captain Marrow', olive: 'Mayor Olive Gasket', bram: 'Bram Bumble', ingrid: 'Coach Ingrid Frost',
    wanda: 'Wanda Wick', zafira: 'Professor Dune', otto: 'Duchess Ottoline', beige: 'Sir Reginald Beige',
  };
  const CH = ['Aunt Plum\'s Oven', 'The Beige Menace', 'Uphill', 'Under the Sea and Over the Sand', 'The Golden Whisk'];
  // One goal at a time. type: shift, sell, deliver, discover, bakeries, know, sold. give: recipes handed over when it starts.
  // win: what finishing it brings. say: how it starts. done: what is said at the end, by the same people.
  const QUEST = [
    { ch: 0, title: 'First batch', type: 'shift', goal: 'Work a shift in your bakery', at: 'puddle',
      say: [['penny', 'You must be Plum\'s great-niece. Or nephew. Or a very determined burglar. Welcome to Puddlebrook!'], ['penny', 'Your Great-Aunt Plum has retired to a lighthouse. She left you the bakery, one recipe and her cat, Biscuit. I have left a crate of supplies inside.'], ['penny', 'Pop into the bakery and work a shift. However many boxes you finish is what the staff will bake every day after.']],
      done: [['penny', 'Still warm! I have eaten one for safety reasons. And another to be thorough.']], win: { money: 60 } },
    { ch: 0, title: 'Open for business', type: 'sell', r: 'sprinkle', n: 20, goal: 'Sell 20 boxes of Sprinkle Classic',
      say: [['penny', 'Now sell them. The cafe buys by the box. Sell too many of one cake at once and the price sinks, then climbs back over a few days.'], ['penny', 'The market has more ingredients. The bakery works every night, as long as the cupboards are full.']],
      done: [['penny', 'You have a talent! Plum kept a second recipe in the cash register. She said you would find it if you ever had cash.']], win: { money: 80, rec: 'straw', town: 'pip' } },
    { ch: 0, title: 'The captain is hungry', type: 'deliver', at: 'pip', who: 'marrow', want: { straw: 25 }, goal: 'Bring 25 boxes of Strawberry Swirl to Pip Harbour',
      say: [['penny', 'A telegram! Captain Marrow in Pip Harbour wants 25 boxes of Strawberry Swirl. The crew has eaten nothing but fish since spring.'], ['penny', 'Bake them, then take the train from the station. It is one day down the line.']],
      done: [['marrow', 'Pink! On a boat! The lads are weeping, and for once it is not the onions.'], ['marrow', 'Here is my mother\'s lemon recipe. She would want it used. She would also want you to sit up straight.']], win: { money: 300, rec: 'lemon', town: 'clatter' } },
    { ch: 1, title: 'Lemons for the city', type: 'deliver', at: 'clatter', who: 'olive', want: { lemon: 40 }, goal: 'Bring 40 boxes of Harbour Lemon to Clattergate',
      say: [['olive', 'Mayor Gasket, Clattergate. I will be brief. My workers run on stale toast and noise. Send 40 boxes of something yellow.']],
      done: [['olive', 'Output is up nine percent. One man whistled. Take our night shift recipe. It is mostly coffee.'], ['beige', 'How quaint. Colour. Sir Reginald Beige, of Beige Bakes. One cake. One flavour. The flavour is "cake".'], ['beige', 'I supply every town on this line, and I do not care for competition. Or sprinkles.']], win: { money: 500, rec: 'coffee' } },
    { ch: 1, title: 'Aunt Plum writes', type: 'discover', n: 1, goal: 'Invent a recipe in the test kitchen',
      say: [['plum', 'Darling! I hear Reggie Beige is bothering you. He once asked me to take the cherry off a cherry cake.'], ['plum', 'You will not beat him with my old recipes. Use the test kitchen in the bakery and invent some. I left clues in the recipe book. I left them in gravy, but they are legible.']],
      done: [['plum', 'I felt that from the lighthouse! A brand new cake. I am so proud, and only a little jealous.']], win: { money: 250 } },
    { ch: 1, title: 'A second oven', type: 'bakeries', n: 2, goal: 'Own 2 bakeries. One is for sale in Clattergate',
      say: [['olive', 'There is an empty bakery on Rivet Street. Beige wants it for a beige warehouse. I would rather sell it to you.'], ['olive', 'Two bakeries, two cakes at once. It costs $1,500. I would offer a discount, but I am the mayor.']],
      done: [['beige', 'You bought it? I had already ordered the paint! Do you know how long it takes to choose a beige?'], ['olive', 'Ignore him. The line to Honeyfold is open again. Go north and be charming.']], win: { money: 400, town: 'honey' } },
    { ch: 2, title: 'Root and branch', type: 'deliver', at: 'honey', who: 'bram', give: 'carrot', want: { carrot: 50 }, goal: 'Bring 50 boxes of Carrot Top to Honeyfold',
      say: [['bram', 'Hello. Bram. Bees. I grew rather a lot of carrots this year. Well. The bees did. I supervised.'], ['bram', 'Here is a recipe that uses them. Could you make 50 boxes for the harvest supper? No rush. It is tomorrow. I mean, whenever.']],
      done: [['bram', 'The bees like you. They do not like most people. They are still following Sir Reginald.'], ['bram', 'The mountain line is clear. Go up and see Ingrid. She shouts, but warmly.']], win: { money: 900, town: 'custard' } },
    { ch: 2, title: 'Snowed in', type: 'deliver', at: 'custard', who: 'ingrid', give: 'campfire', want: { campfire: 50 }, goal: 'Bring 50 boxes of Campfire to Mount Custard',
      say: [['ingrid', 'YOU! BAKER! My ski team has been snowed in for a week and they have started eating the trophies!'], ['ingrid', 'I need 50 boxes of CAMPFIRE! It is a cake AND a morale strategy! Here is the recipe! Why are you not running?']],
      done: [['ingrid', 'MAGNIFICENT! The team skied down the mountain, up it again, and through a small shop!']], win: { money: 1300 } },
    { ch: 2, title: 'A proper menu', type: 'know', n: 9, goal: 'Know 9 recipes',
      say: [['beige', 'Still here? I have bought a billboard. It says "Beige: You Know What You Are Getting".'], ['plum', 'Ignore the billboard, darling. Learn more cakes. Some towns sell recipes at the market, and the test kitchen has more to find.']],
      done: [['penny', 'Nine recipes! The railway is so pleased that it has reopened the undersea tunnel. It is only slightly damp.']], win: { money: 1000, town: 'tumble' } },
    { ch: 3, title: 'Island time', type: 'deliver', at: 'tumble', who: 'wanda', give: 'coconut', want: { coconut: 70 }, goal: 'Bring 70 boxes of Coconut Cloud to Tumble Isle',
      say: [['wanda', 'Hiya! Wanda Wick, surf school, candle shop, post office. Small island. I have a beach party and no cake, which makes it just a beach.'], ['wanda', 'Here is how to make Coconut Cloud. Seventy boxes? There are forty of us. We know what we are like.']],
      done: [['wanda', 'Best party ever. Someone rode a wave while eating two. That someone was the vicar.']], win: { money: 2500, town: 'sand' } },
    { ch: 3, title: 'A controlled experiment', type: 'deliver', at: 'sand', who: 'zafira', give: 'ginger', want: { ginger: 70 }, goal: 'Bring 70 boxes of Ginger Snap to Sandwhistle',
      say: [['zafira', 'Professor Dune, Department of Spice. My theory is that ginger cake improves everything. I require 70 boxes and a great many volunteers.']],
      done: [['zafira', 'Conclusive! Exam results rose, two feuds ended, and a camel smiled. I am publishing at once.'], ['beige', 'I have a study too. It proves that beige is the most popular colour of carpet.']], win: { money: 3000 } },
    { ch: 3, title: 'Talk of the line', type: 'sold', n: 1500, goal: 'Sell 1,500 boxes in all',
      say: [['penny', 'The Grand Meringue Gala invites only the most popular baker on the railway. That has been Sir Reginald for eleven years.'], ['penny', 'Sell 1,500 boxes in all and they will have to let you in. I have been keeping count on my cap.']],
      done: [['otto', 'One has received a cupcake. One was told it would be beige. It was not beige. One has questions. Do come to the capital.']], win: { money: 3000, town: 'meringue' } },
    { ch: 4, title: 'The entry form', type: 'know', n: 14, goal: 'Know 14 recipes',
      say: [['otto', 'Duchess Ottoline. Charmed. The Gala awards the Golden Whisk, and entrants must know 14 recipes. Sir Reginald wrote "cake" fourteen times.']],
      done: [['otto', 'Fourteen different cakes. With names. How refreshing. One\'s own family recipe is enclosed. Guard it.']], win: { money: 4000 } },
    { ch: 4, title: 'Tea with the Duchess', type: 'deliver', at: 'meringue', who: 'otto', give: 'rose', want: { rose: 80 }, goal: 'Bring 80 boxes of Rose Duchess to Grand Meringue',
      say: [['otto', 'Before the Gala, one gives a small tea. Eighty boxes of Rose Duchess. One is the Rose Duchess. Do not make it weird.']],
      done: [['otto', 'Exquisite. Three barons fainted and one proposed. Not to anyone in particular.'], ['beige', 'The Gala is mine! I have prepared my finest work. It is a slightly larger beige cake.']], win: { money: 8000 } },
    { ch: 4, title: 'The Golden Whisk', type: 'deliver', at: 'meringue', who: 'otto', want: { rose: 60, ginger: 60, coconut: 60 }, goal: 'Gala entry: 60 boxes each of Rose Duchess, Ginger Snap and Coconut Cloud',
      say: [['otto', 'The Gala table awaits. Sixty boxes each of Rose Duchess, Ginger Snap and Coconut Cloud. Win, and the Golden Whisk is yours.'], ['plum', 'I am coming by boat, darling! Save me one of everything!']],
      done: [['otto', 'The judges are unanimous. They are also covered in frosting. The Golden Whisk goes to Cupcake Junction!'], ['beige', 'I... tried one. The pink one. Is this what everyone has been feeling? All this time?'], ['beige', 'May I have the recipe? I would like to paint my house.'], ['plum', 'I knew it the day I left you the cat. Now go home and put the kettle on. There are still cakes in the book that nobody has baked.']], win: { money: 15000 } },
  ];
  return { ING, REC, TOWN, RAIL, WHO, CH, QUEST };
})();
if (typeof module !== 'undefined') module.exports = DATA;
