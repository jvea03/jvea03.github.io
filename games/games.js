// Per-game star counting and save locations. Catalog fields (title, SEO, category) live in games.json.
// games/tools/build.py merges this file with games.json into games.js.
// Every game in the arcade. All games live on this site, so the arcade can read the saves they leave
// in localStorage. `stars` turns a save into 0 to 30 stars, and `keep` says where the save is, so accounts can carry it. See README.md to add a game.
const MAX = 30;
const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
const json = k => { try { return JSON.parse(read(k)) || {}; } catch { return {}; } };
// Godot games keep their save as a file in the browser's database instead. This reads one, or gives '' if there is none.
const godotSave = path => new Promise(done => {
  try {
    const q = indexedDB.open('/userfs');
    q.onupgradeneeded = () => q.transaction.abort();   // no Godot game played here yet: leave nothing behind
    q.onerror = () => done('');
    q.onsuccess = () => {
      const db = q.result, end = t => { db.close(); done(t); };
      try {
        const r = db.transaction('FILE_DATA').objectStore('FILE_DATA').get('/userfs/godot/app_userdata/' + path);
        r.onsuccess = () => end(r.result && r.result.contents ? new TextDecoder().decode(r.result.contents) : '');
        r.onerror = () => end('');
      } catch { end(''); }
    };
  } catch { done(''); }
});
// Legends of the Fallen Kingdom keeps each save slot as text in its own browser database. This reads every slot, or gives [] if there are none.
const fallenSaves = () => new Promise(done => {
  try {
    const q = indexedDB.open('lofk');
    q.onupgradeneeded = () => q.transaction.abort();   // not played here yet: leave nothing behind
    q.onerror = () => done([]);
    q.onsuccess = () => {
      const db = q.result, end = v => { db.close(); done(v); };
      try {
        const st = db.transaction('saves').objectStore('saves'), r = ['auto', 'slot1', 'slot2', 'slot3'].map(k => st.get(k));
        st.transaction.oncomplete = () => end(r.map(x => { try { return JSON.parse(JSON.parse(x.result).data); } catch { return {}; } }));
        st.transaction.onerror = st.transaction.onabort = () => end([]);
      } catch { end([]); }
    };
  } catch { done([]); }
});
// The arcade's sections, in order. Each game names one in `cat`; a game without one goes under More games.
const RUNTIME = [
  { id: 'peck', cat: 'learn', name: 'Hunt and Peck', url: '/hunt-and-peck/', art: 'peck', fresh: true,
    keep: ['hunt-and-peck-1'],   // a player's own word list, hunt-and-peck-words, stays on the device
    added: '2026-12-31', find: 'typing type typer keyboard touch typing home row learn school learning education educational spelling words letters math times tables chicken hen fox egg eggs farm animals kids',
    how: 'Computer or tablet with a keyboard. Phones get keys on screen',
    earn: '3 stars for each of the 10 levels: finish it, get 92% of the keys right and keep all five eggs.',
    stars() { const s = json('hunt-and-peck-1').st; return Array.isArray(s) ? Math.min(30, s.slice(0, 10).reduce((n, b) => n + (b & 1) + (b >> 1 & 1) + (b >> 2 & 1), 0)) : 0; } },
  { id: 'launch', cat: 'racing', name: 'Launch Legends', url: '/launch-legends/', art: 'launch', fresh: true,
    keep: { godot: 'Launch Legends' },
    added: '2026-12-29', find: 'car cars driving racing race stunt stunts jump flip ramp slingshot truck monster kart garage upgrade 3d',
    how: 'Phone or tablet held sideways, keyboard or controller',
    earn: '1 star for each medal: 5 kinds of run on each of the 6 maps. Bronze is enough.',
    save: '',
    async load() { this.save = await godotSave('Launch Legends/save.json'); },
    stars() { try { const r = JSON.parse(this.save).records || {}; return Math.min(30, Object.keys(r).filter(k => k.endsWith(':medal') && r[k] > 0).length); } catch { return 0; } } },
  { id: 'hotel', cat: 'jump', name: 'Hotel Nope', url: '/hotel-nope/', art: 'hotel', fresh: true,
    keep: ['hotel-nope-1'],
    added: '2026-12-28', find: 'trap traps troll rage funny comedy platformer jump doors rooms puzzle hard 2d',
    how: 'Phone, tablet, keyboard or controller',
    earn: '1 star for each room you finish without skipping, up to 30. There are 100 rooms.',
    stars() { const s = json('hotel-nope-1').s; return Array.isArray(s) ? Math.min(30, s.filter(Boolean).length) : 0; } },
  { id: 'holdout', cat: 'action', name: 'Holdout Highway', url: '/holdout-highway/', art: 'holdout', fresh: true,
    keep: ['holdout-highway-1'],
    added: '2026-12-28', find: 'toy tin soldier windup zombie zombies army squad soldiers shooter gates runner survival war base building upgrade heroes boss last stand 3d',
    how: 'Phone, tablet, mouse, keyboard or controller',
    earn: '1 star for each of the 30 stages you clear.',
    stars() { return Math.min(30, +json('holdout-highway-1').s || 0); } },
  { id: 'fallen', cat: 'adventure', name: 'Legends of the Fallen Kingdom', url: '/legends-of-the-fallen-kingdom/', art: 'fallen', fresh: true,
    keep: { fallen: true },
    added: '2026-12-28', find: 'rpg fantasy pixel adventure quest warrior wizard rogue cleric turn based battle dungeon village party boss',
    how: 'Phone, tablet, keyboard or controller',
    earn: '6 stars for each of the 4 quests you finish and 2 for each of the 3 companions in your party. Your best save counts.',
    saves: [],
    async load() { this.saves = await fallenSaves(); },
    stars() { return Math.max(0, ...this.saves.map(s => Math.min(4, Object.values(s.quests || {}).filter(q => q && q.done).length) * 6 + Math.min(3, Math.max(0, (s.party || []).length - 1)) * 2)); } },
  { id: 'grudge', cat: 'jump', name: 'Grudgewood', url: '/grudgewood/', art: 'grudge', fresh: true,
    keep: ['grudgewood-1'],
    added: '2026-12-28', find: 'trees hate you forest traps troll rage funny comedy platformer jump hike obstacle course 3d',
    how: 'Phone, tablet, keyboard or controller',
    earn: '1 star for each of the 30 trail sections you finish without skipping, and 1 for each of the 15 golden acorns you carry to a flag, up to 30.',
    stars() { const s = json('grudgewood-1'), n = (a, m) => Array.isArray(a) ? Math.min(m, a.filter(Boolean).length) : 0; return Math.min(30, n(s.s, 30) + n(s.a, 15)); } },
  { id: 'fern', cat: 'puzzle', name: 'Fern Fixes It From Afar', url: '/fern-fixes-it/', art: 'fern', fresh: true,
    keep: ['fern-afar-1'],
    added: '2026-12-27', find: 'sniper hidden object puzzle seek search shooting scope aim funny cozy town farm harbour acorns 3d',
    how: 'Phone, tablet, or keyboard and mouse',
    earn: '2 arcade stars for every star you win in each of the 3 places, and 4 more for finding all five golden acorns in a place.',
    stars() { const lv = json('fern-afar-1').lv || {}; return ['park', 'harbour', 'farm'].reduce((n, k) => { const p = lv[k] || {}; return n + Math.min(3, +p.stars || 0) * 2 + (Array.isArray(p.ac) && p.ac.length >= 5 ? 4 : 0); }, 0); } },
  { id: 'ember', cat: 'adventure', name: 'Ember Camp', url: '/ember-camp/', art: 'ember', fresh: true,
    keep: ['ember-camp-1'],
    added: '2026-12-27', find: 'survival forest night camp campfire fire monster spooky craft crafting chop trees explore rescue 3d',
    how: 'Keyboard and mouse, phone or tablet',
    earn: '1 star for each night you survive, up to 20. 2 for each of the 4 lost campers you bring home, and 2 more for seeing dawn after night 20 with everyone in camp.',
    stars() { const s = json('ember-camp-1'), c = Array.isArray(s.c) ? s.c : []; return Math.min(20, +s.n || 0) + Math.min(4, c.filter(Boolean).length) * 2 + (s.win ? 2 : 0); } },
  { id: 'lantern', cat: 'adventure', name: 'Lantern Legends', url: '/lantern-legends/', art: 'lantern', fresh: true,
    keep: ['lantern-legends-1'],
    added: '2026-12-27', find: 'anime pixel heroes squad team rpg summon collect idle auto battle boss raid waves lanterns',
    how: 'Phone, tablet or computer',
    earn: '1 star for each of the 30 story stages.',
    stars() { const s = json('lantern-legends-1').st; return Array.isArray(s) ? Math.min(30, s.filter(Boolean).length) : 0; } },
  { id: 'windup', cat: 'action', name: 'Windup Showdown', url: '/windup-showdown/', art: 'windup', fresh: true,
    keep: ['windup-showdown-1'],
    added: '2026-12-27', find: 'shooter blaster arena duel fps first person 3d toys robots battle 1v1 cork',
    how: 'Keyboard and mouse, phone or tablet',
    earn: 'Win a match in any of the 6 arenas: 2 stars on Easy, 3 on Normal and 5 on Hard, once each, up to 30.',
    stars() { const w = json('windup-showdown-1').w || {}; let n = 0; for (const a of [0, 1, 2, 3, 4, 5]) [2, 3, 5].forEach((v, l) => { if (w[a + '-' + l]) n += v; }); return Math.min(30, n); } },
  { id: 'boot', cat: 'sports', name: 'Boot Brawl', url: '/boot-brawl/', art: 'boot', featured: true,
    keep: ['lga-boot'],
    added: '2026-12-23', find: 'soccer football sports ball 3d robots cartoon kick goal',
    how: 'Phone, tablet, keyboard and mouse, or controller',
    earn: 'Win at 3v3, 4v4 and 5v5: 2 stars on Easy, 3 on Normal and 5 on Hard, once each.',
    stars() { const w = json('lga-boot'); let n = 0; for (const s of [0, 1, 2]) [2, 3, 5].forEach((v, l) => { if (w[s + '-' + l]) n += v; }); return n; } },
  { id: 'sprout', cat: 'jump', name: 'Sprout and Jared Ultra', url: '/sprout-and-jared-ultra/', art: 'sprout', phone: false,
    keep: ['sprout-unlocked', 'sprout-best-6lands'],
    added: '2026-12-23', find: 'platformer jumping running adventure sword knight powers',
    how: 'Tablet or keyboard',
    earn: '5 stars for each land. The last 5 are for finishing all six in one run.',
    stars() { return (Math.min(6, Math.max(1, +read('sprout-unlocked') || 1)) - 1) * 5 + (+read('sprout-best-6lands') > 0 ? 5 : 0); } },
  { id: 'front', cat: 'puzzle', name: 'Frontline Command', url: '/frontline-command/', art: 'front',
    keep: ['flc2'],
    added: '2026-12-23', find: 'strategy battle cards papercraft army war tower dinosaur dragon',
    how: 'Phone, tablet or computer',
    earn: '1 arcade star for every 3 stars you win in the campaign.',
    stars() { const c = json('flc2').camp || {}; let n = 0; for (let i = 0; i < 32; i++) n += Math.min(3, +c[i] || 0); return Math.floor(n / 3); } },
  { id: 'clob', cat: 'sports', name: 'Clobberball', url: '/clobberball/', art: 'clob', phone: false,
    keep: ['lga-clob'],
    added: '2026-12-08', find: 'soccer football sports pixel retro two player 2 player cup',
    how: 'Tablet or computer, 1 or 2 players',
    earn: 'Beat the computer at each difficulty for 4, 6 and 8 stars. Reach the Clobber Cup final for 4, win it for 8.',
    stars() { const w = json('lga-clob'); return (w.d0 ? 4 : 0) + (w.d1 ? 6 : 0) + (w.d2 ? 8 : 0) + (w.final ? 4 : 0) + (w.cup ? 8 : 0); } },
  { id: 'team', cat: 'learn', name: "Team Oliver's Classroom Adventure", url: '/team-olivers-classroom-adventure/', art: 'team', phone: false,
    keep: ['ctpq-unlocked', 'ctpq-scores', 'ctpq-v'],
    // Players type a name for the score list. It never leaves the browser.
    scrub(s) { try { s['ctpq-scores'] = JSON.stringify(JSON.parse(s['ctpq-scores']).map(e => ({ ...e, n: 'Player' }))); } catch { delete s['ctpq-scores']; } },
    added: '2026-12-23', find: 'school learning math spelling geography science spooky escape coach stars',
    how: 'Tablet or keyboard',
    earn: '3 stars for each of the ten levels you escape.',
    stars() { const s = json('ctpq-scores'); const last = Array.isArray(s) && s.some(e => e && e.l === 10 && e.w); return (Math.min(10, Math.max(1, +read('ctpq-unlocked') || 1)) - 1) * 3 + (last ? 3 : 0); } },
  { id: 'derby', cat: 'racing', name: "Wacky Derby", url: "/wacky-derby/", art: "derby",
    keep: ['wacky-derby-1'],
    added: '2026-12-27', find: 'racing race horse animals funny duck snail coins 3d',
    how: "Phone, tablet or computer",
    earn: "5 stars each for reaching 5,000, 10,000, 25,000, 50,000, 75,000 and 100,000 coins.",
    stars() { const c = +json('wacky-derby-1').bal || 0; return [5000, 10000, 25000, 50000, 75000, 100000].filter(x => c >= x).length * 5; } },
  { id: 'cheese', cat: 'learn', name: 'Cheese Moon Rocket', url: '/cheese-moon-rocket/', art: 'cheese', phone: false,
    keep: ['cheeseRocket', 'cheeseRocketZone', 'cheeseRocket1', 'cheeseRocket1Zone', 'cheeseRocket2', 'cheeseRocket2Zone'],
    added: '2026-12-23', find: 'space mouse mice learning math counting letters shapes kindergarten kids school',
    how: 'Tablet or computer, kindergarten to 2nd grade',
    earn: '1 star for each of the 8 activities in every grade, and 2 more for finishing a grade.',
    stars() {
      let n = 0;
      for (const g of ['', '1', '2']) {
        const a = json('cheeseRocket' + g), z = json('cheeseRocket' + g + 'Zone');
        const done = ['count', 'letter', 'shape', 'add'].filter(k => a[k] > 0).length + ['fly', 'match', 'build', 'dots'].filter(k => z[k] > 0).length;
        n += done + (done === 8 ? 2 : 0);
      }
      return n;
    } },
  { id: 'pickle', cat: 'sports', name: 'Pickle Brawl', url: '/pickle-brawl-website/', art: 'pickle', fresh: true,
    keep: { godot: 'Pickle Brawl' },
    added: '2026-12-27', find: 'pickleball tennis paddle sports ball court animals cat 3d online multiplayer friend two player 2 player tournament',
    how: 'Phone, tablet or computer, alone or online with a friend',
    earn: '2 stars for each round of your first tournament, then 5 for every tournament you win after that.',
    save: '',
    async load() { this.save = await godotSave('Pickle Brawl/save.cfg'); },
    stars() { const n = k => +(this.save.match(new RegExp('^' + k + '=(\\d+)', 'm')) || [])[1] || 0, won = n('trophies'); return won ? Math.min(30, 5 + won * 5) : Math.min(10, n('stage') * 2); } },
  { id: 'legends', cat: 'action', name: 'Little Legends', url: '/little-legends/', art: 'legends', fresh: true,
    keep: ['little-legends-save', 'lga-little-legends'],
    added: '2026-12-27', find: 'survivors survival roguelite pixel action hero knight dragon robot mushroom boss fight',
    how: 'Phone, tablet, keyboard or controller',
    earn: '3 stars for each of the 10 legend goals: survive, level up, fuse, evolve and beat the Baron.',
    stars() { return Object.keys(json('lga-little-legends').g || {}).length * 3; } },
  { id: 'parade', cat: 'arcade', name: 'Pop Parade', url: '/pop-parade/', art: 'parade', fresh: true,
    keep: ['pop-parade-30', 'lga-pop-parade'],
    added: '2026-12-27', find: 'balloons balloon pop shapes tap reflex parade goose comic boss',
    how: 'Phone, tablet or computer',
    earn: '1 star for each of the 30 levels you pass.',
    stars() { return Object.keys(json('lga-pop-parade').g || {}).filter(k => /^L\d+$/.test(k)).length; } },
  { id: 'scrapyard', cat: 'action', name: 'Scrapyard Showdown', url: '/scrapyard-showdown/', art: 'scrapyard', fresh: true,
    keep: ['scrapyard-showdown-save', 'lga-scrapyard-showdown'],
    added: '2026-12-27', find: 'demolition derby cars trucks vehicle combat crash smash build garage 3d monster truck',
    how: 'Phone, tablet, keyboard or controller',
    earn: '3 stars for each of the 10 achievements: wreck rivals, fly, win derbies and collect parts.',
    stars() { return Object.keys(json('lga-scrapyard-showdown').g || {}).length * 3; } },
  { id: 'museum', cat: 'arcade', name: 'Midnight Museum', url: '/midnight-museum/', art: 'museum', fresh: true,
    keep: ['midnight-museum-save', 'lga-midnight-museum'],
    added: '2026-12-28', find: 'pixel arcade night guard flashlight ghost mummy dinosaur skeleton treasure maze spooky sneak collect',
    how: 'Phone, tablet or keyboard',
    earn: '1 star for each of the 30 levels you finish.',
    stars() { return Object.keys(json('lga-midnight-museum').g || {}).filter(k => /^L\d+$/.test(k)).length; } },
  { id: 'wordsmith', cat: 'word', name: 'The Last Wordsmith', url: '/the-last-wordsmith/', art: 'wordsmith', fresh: true,
    keep: ['the-last-wordsmith-save', 'lga-the-last-wordsmith'],
    added: '2026-12-29', find: 'word words letters spelling rpg fantasy magic spell adventure story boss dungeon paper book',
    how: 'Phone, tablet or keyboard',
    earn: '3 stars for each of the 5 realm bosses, 5 each for beating the Scrambler and clearing floor 10 of the Endless Archive, 4 for finding 20 magic words and 1 for spelling 5 truly obscure words.',
    stars() { const g = json('lga-the-last-wordsmith').g || {}; return ['boss1', 'boss2', 'boss3', 'boss4', 'boss5'].filter(k => g[k]).length * 3 + ['hollow', 'archive10'].filter(k => g[k]).length * 5 + (g.words20 ? 4 : 0) + (g.obscure5 ? 1 : 0); } },
  { id: 'kettle', cat: 'action', name: 'Kettle Corps', url: '/kettle-corps/', art: 'kettle', fresh: true,
    keep: ['kettle-corps-1'],
    added: '2026-12-29', find: 'tank tanks battle war army steam kettle armor armour team shooter shooting cannon boss upgrade garage vehicle 3d',
    how: 'Phone, tablet, mouse and keyboard or controller',
    earn: '3 stars for each of the 10 battles: win, stay in one piece and reach the goal.',
    stars() { const s = json('kettle-corps-1').st; return Array.isArray(s) ? Math.min(30, s.reduce((n, b) => n + (b & 1) + (b >> 1 & 1) + (b >> 2 & 1), 0)) : 0; } },
  { id: 'tugs', cat: 'action', name: 'Thunder Tugs', url: '/thunder-tugs/', art: 'tugs', fresh: true,
    keep: ['thunder-tugs-1'],
    added: '2026-12-29', find: 'ship ships boat boats warship warships navy naval sea ocean water battle war torpedo cannon tug tugboat team shooter boss upgrade harbour 3d submarine submarines aircraft carrier planes bomber',
    how: 'Phone, tablet, mouse and keyboard or controller',
    earn: '3 stars for each of the 10 battles: win, stay afloat and reach the goal.',
    stars() { const s = json('thunder-tugs-1').st; return Array.isArray(s) ? Math.min(30, s.reduce((n, b) => n + (b & 1) + (b >> 1 & 1) + (b >> 2 & 1), 0)) : 0; } },
  { id: 'capes', cat: 'adventure', name: 'Capes of Comet Bay', url: '/capes-of-comet-bay/', art: 'capes', fresh: true,
    keep: ['capes-of-comet-bay-1'],
    added: '2026-12-30', find: 'superhero super hero heroes suit suits armor armour evolve evolution fly flying city open world speed strength magic weather robot boss power upgrade 3d',
    how: 'Phone, tablet, mouse and keyboard or controller',
    earn: 'Evolve all five heroes, beat the 3 bosses, win the 5 races, finish jobs and find comet shards.',
    stars() {
      const s = json('capes-of-comet-bay-1'), a = k => (Array.isArray(s[k]) ? s[k] : []), n = (k, f) => a(k).filter(f).length, gold = [28, 28, 26, 33, 33], par = [75, 90, 105], as = new Set(a('baron')).size;
      return Math.min(30, n('forms', f => f >= 2) + n('forms', f => f >= 4) + n('boss', t => t > 0) + n('boss', (t, i) => t > 0 && t <= par[i]) + [10, 25, 50, 80].filter(q => s.jobs >= q).length + Math.floor(new Set(a('shards')).size / 10) + n('race', (t, i) => t > 0 && t <= gold[i]) + (as >= 3) + (as >= 5));
    } },
  { id: 'drivein', cat: 'action', name: 'Drive-In Doomsday', url: '/drive-in-doomsday/', art: 'drivein', fresh: true,
    keep: ['drive-in-doomsday-1'],
    added: '2026-12-30', find: 'boss bosses boss rush run and gun shooter shooting monster monsters movie film retro 1950s cartoon old hard dodge popcorn alien robot eye eyeball television tv plus t-pose 3d',
    how: 'Phone, tablet, mouse and keyboard or controller',
    earn: '1 star for each goal, up to 30. There are 10 films with 6 goals each: finish each reel, keep 3 hearts, beat the clock and win the Late Show.',
    stars() { const g = json('drive-in-doomsday-1').g; return Array.isArray(g) ? Math.min(30, g.slice(0, 10).reduce((n, b) => n + [0, 1, 2, 3, 4, 5].filter(i => b >> i & 1).length, 0)) : 0; } },
  { id: 'crow', cat: 'action', name: 'Bearhelm', url: '/bearhelm/', art: 'bearhelm', fresh: true,
    keep: ['scarecrow-skirmish-1'],
    added: '2026-12-30', find: 'sword swords shield medieval knight knights melee battle war army team fight fighting castle siege champion hero bear bears scarecrow skirmish fantasy magic kingdom third person boss upgrade 3d',
    how: 'Phone, tablet, mouse and keyboard or controller',
    earn: '3 stars for each of the 10 battles: win, don’t fall too often and reach the goal.',
    stars() { const s = json('scarecrow-skirmish-1').st; return Array.isArray(s) ? Math.min(30, s.reduce((n, b) => n + (b & 1) + (b >> 1 & 1) + (b >> 2 & 1), 0)) : 0; } },
  { id: 'gnomes', cat: 'sports', name: 'Gnarly Gnomes', url: '/gnarly-gnomes/', art: 'gnomes', fresh: true,
    keep: ['gnarly-gnomes-1'],
    added: '2026-12-30', find: 'skate skating skateboard skateboarding skater board gnome garden trick tricks combo grind rail ramp half pipe halfpipe kickflip ollie extreme sports 3d',
    how: 'Phone, tablet, keyboard or controller',
    earn: '1 star for each goal: 6 in each of the 5 parks.',
    stars() { const g = json('gnarly-gnomes-1').g; return Array.isArray(g) ? Math.min(30, g.slice(0, 5).reduce((n, b) => n + [0, 1, 2, 3, 4, 5].filter(i => b >> i & 1).length, 0)) : 0; } },
  { id: 'haymaker', cat: 'fight', name: 'Haymaker Hall', url: '/haymaker-hall/', art: 'haymaker', fresh: true,
    keep: ['haymaker-hall-1'],
    added: '2026-12-30', find: 'boxing boxer box punch punching fight fighting fighter glove gloves knockout ko tko arcade retro dodge duck pattern boss bosses champion belt ring 2d',
    how: 'Phone, tablet, keyboard or controller',
    earn: '3 stars for each of the 10 fights: win, never get knocked down and beat the clock.',
    stars() { const s = json('haymaker-hall-1').st; return Array.isArray(s) ? Math.min(30, s.slice(0, 10).reduce((n, b) => n + (b & 1) + (b >> 1 & 1) + (b >> 2 & 1), 0)) : 0; } },
  { id: 'after', cat: 'adventure', name: 'After Hours', url: '/after-hours/', art: 'after-hours', fresh: true,
    keep: { godot: 'After Hours' },
    added: '2026-12-29', find: 'rpg role playing story mystery spooky night radio signal town quests battle pixel adventure demo',
    how: 'Phone, tablet, keyboard or controller',
    earn: '1 star for each of the 14 story steps, and 4 for each of the 4 side quests you finish.',
    saves: [],
    async load() { this.saves = await Promise.all(['auto', '1', '2', '3'].map(k => godotSave(`After Hours/save_${k}.json`))); },
    stars() {
      return Math.max(0, ...this.saves.map(t => {
        try {
          const q = JSON.parse(t).quests || {}, m = q.midnight || {};
          return (m.done ? 14 : Math.min(14, m.stage | 0)) + 4 * ['dog', 'gnomes', 'jax_line', 'cold_call'].filter(k => q[k] && q[k].done).length;
        } catch { return 0; }
      }));
    } },
  { id: 'below', cat: 'adventure', name: 'The Hollow Below', url: '/the-hollow-below/', art: 'hollow-below', fresh: true, scary: true,
    keep: { godot: 'The Hollow Below' },
    added: '2026-12-30', find: 'horror scary survival dark creepy monster bunker underground flashlight stealth hide first person fps story germany',
    how: 'Computer, controller, or a phone or tablet held sideways. A horror game with sudden sounds, flashing lights and medical horror: not for young children.',
    earn: '1 star for each of 21 story steps, and 1 for every 3 papers you find, up to 9. Counted from your best save.',
    saves: [],
    async load() { this.saves = await Promise.all([0, 1, 2, 3, 4, 5].map(n => godotSave(`The Hollow Below/save_${n}.json`))); },
    // Left out: has_flashlight and escaped, which starting from a later chapter gives for free, and left (the ending), which is never saved.
    steps: ['saw_lift', 'saw_generator', 'has_dispensary_key', 'fuse_fitted', 'generator_fuelled', 'generator_started', 'lab_clear', 'has_lift_key', 'lift_called', 'lift_arrived',
      'saw_stair', 'saw_wireless', 'valve_fitted', 'radio_done', 'has_key_command', 'has_key_armoury', 'has_interlock', 'lift_primed', 'went_down', 'saw_gate', 'sluice_done'],
    stars() {
      return Math.max(0, ...this.saves.map(t => {
        try { const s = JSON.parse(t); return this.steps.filter(k => s.flags[k]).length + Math.min(9, Math.floor(s.journal.length / 3)); } catch { return 0; }
      }));
    } },
  { id: 'marble', cat: 'sports', name: 'Marble Puttaway', url: '/marble-puttaway/', art: 'marble', fresh: true,
    keep: ['lga-marble-puttaway'],
    added: '2026-12-29', find: 'marbles marble mini golf minigolf putt putting pool billiards physics aim playground glass courses duel battle versus two player',
    how: 'Phone, tablet, mouse or keyboard',
    earn: '1 star for each of the 30 courses you finish.',
    stars() { return Math.min(30, Object.keys(json('lga-marble-puttaway').g || {}).filter(k => /^L\d+$/.test(k)).length); } },
  { id: 'fairytale', cat: 'fight', name: 'Fairy Tale Beatdown', url: '/fairy-tale-beatdown/', art: 'fairytale', fresh: true,
    keep: ['lga-fairy-tale-beatdown'],
    added: '2026-12-30', find: 'fighting fighter fight versus two player story red riding hood wolf humpty dumpty gingerbread queen giant pigs storybook combo',
    how: 'Phone, tablet, keyboard or controller',
    earn: '1 star for each fighter’s story you finish, and 13 more for tricky goals in the star book.',
    stars() { return Math.min(30, Object.keys(json('lga-fairy-tale-beatdown').g || {}).length); } },
  { id: 'gumboot', cat: 'action', name: 'Gumboot Commandos', url: '/gumboot-commandos/', art: 'gumboot', fresh: true,
    keep: ['gumboot-commandos-1'],
    added: '2026-12-31', find: 'run and gun shooter shoot soldier army arcade retro pixel two player co-op coop duck hedgehog walrus tank boss bosses platform commando war gritty machine gun shotgun rpg flamethrower grenade',
    how: 'Phone, tablet, keyboard or controller',
    earn: '5 stars in each of the 6 missions: finish it, free 3 captives, free all 5, find the golden gumboot and never lose a life.',
    stars() { const s = json('gumboot-commandos-1').st; return Array.isArray(s) ? Math.min(30, s.slice(0, 6).reduce((n, b) => n + [0, 1, 2, 3, 4].filter(i => b >> i & 1).length, 0)) : 0; } },
  { id: 'vaultabulary', cat: 'word', name: 'Vaultabulary', url: '/vaultabulary/', art: 'vaultabulary', fresh: true,
    keep: ['lga-vaultabulary'],
    added: '2027-01-01', find: 'word words letters vocabulary riddle riddles clue clues vault lock safe treasure escape room anagram unscramble daily bank tomb laboratory pirate puzzle',
    how: 'Phone, tablet, mouse or keyboard',
    earn: '3 stars for each of the 10 goals: open 5 and then all 10 vaults in each world, open a Daily Vault, and open 3 vaults in one Rapid Crack.',
    stars() { return Math.min(30, Object.keys(json('lga-vaultabulary').g || {}).length * 3); } },
  { id: 'billy', cat: 'word', name: "Billy's Wordslide", url: '/billys-wordslide/', art: 'billy', fresh: true,
    keep: ['lga-billys-wordslide'],
    added: '2027-01-01', find: 'word words letters spelling falling tiles blocks goat mountain wordslide landslide arcade survival relaxed time attack high score vocabulary',
    how: 'Phone, tablet, mouse or keyboard',
    earn: '3 stars for each of the 10 word goals: long words, landslides, high scores and lasting to level 10.',
    stars() { return Math.min(30, Object.keys(json('lga-billys-wordslide').g || {}).length * 3); } },
  { id: 'monster', cat: 'puzzle', name: 'Monster Dominoes Pop!', url: '/monster-dominoes-pop/', art: 'monster', fresh: true,
    keep: ['lga-monster-dominoes-pop'],
    added: '2027-01-01', find: 'monster monsters domino dominoes match matching three tiles board strategy combo daily puzzle time attack high score cute',
    how: 'Phone, tablet, mouse or keyboard',
    earn: '3 stars for each of the 10 trophies: combos, big groups, an empty board, high scores and finishing a Daily Puzzle.',
    stars() { return Math.min(30, Object.keys(json('lga-monster-dominoes-pop').g || {}).length * 3); } },
  { id: 'bounce', cat: 'arcade', name: 'Perfect Bounce', url: '/perfect-bounce/', art: 'bounce', fresh: true,
    keep: ['lga-perfect-bounce', 'perfect-bounce'],
    added: '2027-01-01', find: 'pinball flipper ball bumper multiball neon arcade high score one button timing combo',
    how: 'Phone, tablet, mouse or keyboard',
    earn: '3 stars for each of the 10 pinball goals: high scores, perfect bounce streaks, clearing the lights and reaching the x9 multiplier.',
    stars() { return Math.min(30, Object.keys(json('lga-perfect-bounce').g || {}).length * 3); } },
  { id: 'nuvella', cat: 'puzzle', name: 'Nuvella', url: '/nuvella/', art: 'nuvella', fresh: true,
    keep: { godot: 'Nuvella' },
    added: '2027-01-01', find: 'nuvella interior design decorate furniture room house career sandbox cozy home studio',
    how: 'Phone, tablet, mouse or keyboard',
    earn: '1 star for each career client you finish, up to 30.',
    saves: [],
    async load() { this.saves = await Promise.all([0, 1, 2, 3, 4, 5].map(n => godotSave(`Nuvella/saves/slot_${n}.json`))); },
    stars() {
      return Math.max(0, ...this.saves.map(t => {
        try {
          const raw = JSON.parse(t);
          const s = typeof raw.data === 'string' ? JSON.parse(raw.data) : raw;
          const done = s.career && s.career.done || {};
          return Math.min(30, Object.keys(done).length);
        } catch { return 0; }
      }));
    } },
  { id: 'panda', cat: 'racing', name: 'Panda Pandemonium', url: '/panda-pandemonium/', art: 'panda', fresh: true,
    keep: { godot: 'Panda Pandemonium' },
    added: '2027-01-01', find: 'panda pandemonium race racing kart bamboo track championship characters',
    how: 'Phone or tablet held sideways, keyboard, mouse or gamepad',
    earn: 'Arcade stars are not counted yet. The game keeps its own race records.',
    stars() { return 0; } },
  { id: 'realms', cat: 'puzzle', name: 'Hidden Realms', url: '/hidden-realms/', art: 'realms', fresh: true,
    keep: { godot: 'Hidden Realms' },
    added: '2027-01-01', find: 'hidden realms search photograph library hidden object puzzle cinematic mystery',
    how: 'Phone, tablet, mouse or keyboard',
    earn: 'Arcade stars are not counted yet. The game keeps its own stars and collection.',
    stars() { return 0; } },
  { id: 'cupcake', cat: 'puzzle', name: 'Cupcake Junction', url: '/cupcake-junction/', art: 'cupcake', fresh: true,
    keep: ['cupcake-junction-1'],   // sound settings, cupcake-junction-sound, stay on the device
    added: '2027-01-01', find: 'cupcake cupcakes cake bakery baking bake cooking food shop store tycoon business trading trade sell money management simulation chocolate recipes ingredients factory train railway travel towns story cat cozy',
    how: 'Phone, tablet, mouse or keyboard',
    earn: '1 star for each of the 20 recipes you bake, and 2 for each of the 5 chapters you finish.',
    stars() { const s = json('cupcake-junction-1'); return Math.min(30, Math.min(20, Object.keys(s.b || {}).length) + 2 * Math.min(5, s.c || 0)); } },
  { id: 'squeeze', cat: 'action', name: 'The Big Squeeze', url: '/the-big-squeeze/', art: 'squeeze', fresh: true,
    keep: ['the-big-squeeze-2'],
    added: '2027-01-02', find: 'lemonade stand mob mobster mafia gangster tycoon idle clicker builder building business money upgrade crew hire shooter shooting tommy gun raid waves boss duck new york city 3d',
    how: 'Phone, tablet, or mouse and keyboard',
    earn: '2 stars for each of the 12 hideouts you take, and 1 for each worker you hire, up to 6.',
    stars() { const s = json('the-big-squeeze-2'), n = (a, f) => Array.isArray(a) ? a.filter(f).length : 0; return Math.min(12, n(s.won, Boolean)) * 2 + Math.min(6, n(s.crew, c => c && c.l > 0)); } },
];
const CATALOG = [
  { id: "peck", cat: "learn", name: "Hunt and Peck", url: "/hunt-and-peck/", art: "peck", fresh: true, added: "2026-12-31", find: "typing type typer keyboard touch typing home row learn school learning education educational spelling words letters math times tables chicken hen fox egg eggs farm animals kids", how: "Computer or tablet with a keyboard. Phones get keys on screen", earn: "3 stars for each of the 10 levels: finish it, get 92% of the keys right and keep all five eggs." },
  { id: "launch", cat: "racing", name: "Launch Legends", url: "/launch-legends/", art: "launch", fresh: true, added: "2026-12-29", find: "car cars driving racing race stunt stunts jump flip ramp slingshot truck monster kart garage upgrade 3d", how: "Phone or tablet held sideways, keyboard or controller", earn: "1 star for each medal: 5 kinds of run on each of the 6 maps. Bronze is enough." },
  { id: "hotel", cat: "jump", name: "Hotel Nope", url: "/hotel-nope/", art: "hotel", fresh: true, added: "2026-12-28", find: "trap traps troll rage funny comedy platformer jump doors rooms puzzle hard 2d", how: "Phone, tablet, keyboard or controller", earn: "1 star for each room you finish without skipping, up to 30. There are 100 rooms." },
  { id: "holdout", cat: "action", name: "Holdout Highway", url: "/holdout-highway/", art: "holdout", fresh: true, added: "2026-12-28", find: "toy tin soldier windup zombie zombies army squad soldiers shooter gates runner survival war base building upgrade heroes boss last stand 3d", how: "Phone, tablet, mouse, keyboard or controller", earn: "1 star for each of the 30 stages you clear." },
  { id: "fallen", cat: "adventure", name: "Legends of the Fallen Kingdom", url: "/legends-of-the-fallen-kingdom/", art: "fallen", fresh: true, added: "2026-12-28", find: "rpg fantasy pixel adventure quest warrior wizard rogue cleric turn based battle dungeon village party boss", how: "Phone, tablet, keyboard or controller", earn: "6 stars for each of the 4 quests you finish and 2 for each of the 3 companions in your party. Your best save counts." },
  { id: "grudge", cat: "jump", name: "Grudgewood", url: "/grudgewood/", art: "grudge", fresh: true, added: "2026-12-28", find: "trees hate you forest traps troll rage funny comedy platformer jump hike obstacle course 3d", how: "Phone, tablet, keyboard or controller", earn: "1 star for each of the 30 trail sections you finish without skipping, and 1 for each of the 15 golden acorns you carry to a flag, up to 30." },
  { id: "fern", cat: "puzzle", name: "Fern Fixes It From Afar", url: "/fern-fixes-it/", art: "fern", fresh: true, added: "2026-12-27", find: "sniper hidden object puzzle seek search shooting scope aim funny cozy town farm harbour acorns 3d", how: "Phone, tablet, or keyboard and mouse", earn: "2 arcade stars for every star you win in each of the 3 places, and 4 more for finding all five golden acorns in a place." },
  { id: "ember", cat: "adventure", name: "Ember Camp", url: "/ember-camp/", art: "ember", fresh: true, added: "2026-12-27", find: "survival forest night camp campfire fire monster spooky craft crafting chop trees explore rescue 3d", how: "Keyboard and mouse, phone or tablet", earn: "1 star for each night you survive, up to 20. 2 for each of the 4 lost campers you bring home, and 2 more for seeing dawn after night 20 with everyone in camp." },
  { id: "lantern", cat: "adventure", name: "Lantern Legends", url: "/lantern-legends/", art: "lantern", fresh: true, added: "2026-12-27", find: "anime pixel heroes squad team rpg summon collect idle auto battle boss raid waves lanterns", how: "Phone, tablet or computer", earn: "1 star for each of the 30 story stages." },
  { id: "windup", cat: "action", name: "Windup Showdown", url: "/windup-showdown/", art: "windup", fresh: true, added: "2026-12-27", find: "shooter blaster arena duel fps first person 3d toys robots battle 1v1 cork", how: "Keyboard and mouse, phone or tablet", earn: "Win a match in any of the 6 arenas: 2 stars on Easy, 3 on Normal and 5 on Hard, once each, up to 30." },
  { id: "boot", cat: "sports", name: "Boot Brawl", url: "/boot-brawl/", art: "boot", featured: true, added: "2026-12-23", find: "soccer football sports ball 3d robots cartoon kick goal", how: "Phone, tablet, keyboard and mouse, or controller", earn: "Win at 3v3, 4v4 and 5v5: 2 stars on Easy, 3 on Normal and 5 on Hard, once each." },
  { id: "sprout", cat: "jump", name: "Sprout and Jared Ultra", url: "/sprout-and-jared-ultra/", art: "sprout", phone: false, added: "2026-12-23", find: "platformer jumping running adventure sword knight powers", how: "Tablet or keyboard", earn: "5 stars for each land. The last 5 are for finishing all six in one run." },
  { id: "front", cat: "puzzle", name: "Frontline Command", url: "/frontline-command/", art: "front", added: "2026-12-23", find: "strategy battle cards papercraft army war tower dinosaur dragon", how: "Phone, tablet or computer", earn: "1 arcade star for every 3 stars you win in the campaign." },
  { id: "clob", cat: "sports", name: "Clobberball", url: "/clobberball/", art: "clob", phone: false, added: "2026-12-08", find: "soccer football sports pixel retro two player 2 player cup", how: "Tablet or computer, 1 or 2 players", earn: "Beat the computer at each difficulty for 4, 6 and 8 stars. Reach the Clobber Cup final for 4, win it for 8." },
  { id: "team", cat: "learn", name: "Team Oliver's Classroom Adventure", url: "/team-olivers-classroom-adventure/", art: "team", phone: false, added: "2026-12-23", find: "school learning math spelling geography science spooky escape coach stars", how: "Tablet or keyboard", earn: "3 stars for each of the ten levels you escape." },
  { id: "derby", cat: "racing", name: "Wacky Derby", url: "/wacky-derby/", art: "derby", added: "2026-12-27", find: "racing race horse animals funny duck snail coins 3d", how: "Phone, tablet or computer", earn: "5 stars each for reaching 5,000, 10,000, 25,000, 50,000, 75,000 and 100,000 coins." },
  { id: "cheese", cat: "learn", name: "Cheese Moon Rocket", url: "/cheese-moon-rocket/", art: "cheese", phone: false, added: "2026-12-23", find: "space mouse mice learning math counting letters shapes kindergarten kids school", how: "Tablet or computer, kindergarten to 2nd grade", earn: "1 star for each of the 8 activities in every grade, and 2 more for finishing a grade." },
  { id: "pickle", cat: "sports", name: "Pickle Brawl", url: "/pickle-brawl-website/", art: "pickle", fresh: true, added: "2026-12-27", find: "pickleball tennis paddle sports ball court animals cat 3d online multiplayer friend two player 2 player tournament", how: "Phone, tablet or computer, alone or online with a friend", earn: "2 stars for each round of your first tournament, then 5 for every tournament you win after that." },
  { id: "legends", cat: "action", name: "Little Legends", url: "/little-legends/", art: "legends", fresh: true, added: "2026-12-27", find: "survivors survival roguelite pixel action hero knight dragon robot mushroom boss fight", how: "Phone, tablet, keyboard or controller", earn: "3 stars for each of the 10 legend goals: survive, level up, fuse, evolve and beat the Baron." },
  { id: "parade", cat: "arcade", name: "Pop Parade", url: "/pop-parade/", art: "parade", fresh: true, added: "2026-12-27", find: "balloons balloon pop shapes tap reflex parade goose comic boss", how: "Phone, tablet or computer", earn: "1 star for each of the 30 levels you pass." },
  { id: "scrapyard", cat: "action", name: "Scrapyard Showdown", url: "/scrapyard-showdown/", art: "scrapyard", fresh: true, added: "2026-12-27", find: "demolition derby cars trucks vehicle combat crash smash build garage 3d monster truck", how: "Phone, tablet, keyboard or controller", earn: "3 stars for each of the 10 achievements: wreck rivals, fly, win derbies and collect parts." },
  { id: "museum", cat: "arcade", name: "Midnight Museum", url: "/midnight-museum/", art: "museum", fresh: true, added: "2026-12-28", find: "pixel arcade night guard flashlight ghost mummy dinosaur skeleton treasure maze spooky sneak collect", how: "Phone, tablet or keyboard", earn: "1 star for each of the 30 levels you finish." },
  { id: "wordsmith", cat: "word", name: "The Last Wordsmith", url: "/the-last-wordsmith/", art: "wordsmith", fresh: true, added: "2026-12-29", find: "word words letters spelling rpg fantasy magic spell adventure story boss dungeon paper book", how: "Phone, tablet or keyboard", earn: "3 stars for each of the 5 realm bosses, 5 each for beating the Scrambler and clearing floor 10 of the Endless Archive, 4 for finding 20 magic words and 1 for spelling 5 truly obscure words." },
  { id: "kettle", cat: "action", name: "Kettle Corps", url: "/kettle-corps/", art: "kettle", fresh: true, added: "2026-12-29", find: "tank tanks battle war army steam kettle armor armour team shooter shooting cannon boss upgrade garage vehicle 3d", how: "Phone, tablet, mouse and keyboard or controller", earn: "3 stars for each of the 10 battles: win, stay in one piece and reach the goal." },
  { id: "tugs", cat: "action", name: "Thunder Tugs", url: "/thunder-tugs/", art: "tugs", fresh: true, added: "2026-12-29", find: "ship ships boat boats warship warships navy naval sea ocean water battle war torpedo cannon tug tugboat team shooter boss upgrade harbour 3d submarine submarines aircraft carrier planes bomber", how: "Phone, tablet, mouse and keyboard or controller", earn: "3 stars for each of the 10 battles: win, stay afloat and reach the goal." },
  { id: "capes", cat: "adventure", name: "Capes of Comet Bay", url: "/capes-of-comet-bay/", art: "capes", fresh: true, added: "2026-12-30", find: "superhero super hero heroes suit suits armor armour evolve evolution fly flying city open world speed strength magic weather robot boss power upgrade 3d", how: "Phone, tablet, mouse and keyboard or controller", earn: "Evolve all five heroes, beat the 3 bosses, win the 5 races, finish jobs and find comet shards." },
  { id: "drivein", cat: "action", name: "Drive-In Doomsday", url: "/drive-in-doomsday/", art: "drivein", fresh: true, added: "2026-12-30", find: "boss bosses boss rush run and gun shooter shooting monster monsters movie film retro 1950s cartoon old hard dodge popcorn alien robot eye eyeball television tv plus t-pose 3d", how: "Phone, tablet, mouse and keyboard or controller", earn: "1 star for each goal, up to 30. There are 10 films with 6 goals each: finish each reel, keep 3 hearts, beat the clock and win the Late Show." },
  { id: "crow", cat: "action", name: "Bearhelm", url: "/bearhelm/", art: "bearhelm", fresh: true, added: "2026-12-30", find: "sword swords shield medieval knight knights melee battle war army team fight fighting castle siege champion hero bear bears scarecrow skirmish fantasy magic kingdom third person boss upgrade 3d", how: "Phone, tablet, mouse and keyboard or controller", earn: "3 stars for each of the 10 battles: win, don’t fall too often and reach the goal." },
  { id: "gnomes", cat: "sports", name: "Gnarly Gnomes", url: "/gnarly-gnomes/", art: "gnomes", fresh: true, added: "2026-12-30", find: "skate skating skateboard skateboarding skater board gnome garden trick tricks combo grind rail ramp half pipe halfpipe kickflip ollie extreme sports 3d", how: "Phone, tablet, keyboard or controller", earn: "1 star for each goal: 6 in each of the 5 parks." },
  { id: "haymaker", cat: "fight", name: "Haymaker Hall", url: "/haymaker-hall/", art: "haymaker", fresh: true, added: "2026-12-30", find: "boxing boxer box punch punching fight fighting fighter glove gloves knockout ko tko arcade retro dodge duck pattern boss bosses champion belt ring 2d", how: "Phone, tablet, keyboard or controller", earn: "3 stars for each of the 10 fights: win, never get knocked down and beat the clock." },
  { id: "after", cat: "adventure", name: "After Hours", url: "/after-hours/", art: "after-hours", fresh: true, added: "2026-12-29", find: "rpg role playing story mystery spooky night radio signal town quests battle pixel adventure demo", how: "Phone, tablet, keyboard or controller", earn: "1 star for each of the 14 story steps, and 4 for each of the 4 side quests you finish." },
  { id: "below", cat: "adventure", name: "The Hollow Below", url: "/the-hollow-below/", art: "hollow-below", fresh: true, scary: true, added: "2026-12-30", find: "horror scary survival dark creepy monster bunker underground flashlight stealth hide first person fps story germany", how: "Computer, controller, or a phone or tablet held sideways. A horror game with sudden sounds, flashing lights and medical horror: not for young children.", earn: "1 star for each of 21 story steps, and 1 for every 3 papers you find, up to 9. Counted from your best save." },
  { id: "marble", cat: "sports", name: "Marble Puttaway", url: "/marble-puttaway/", art: "marble", fresh: true, added: "2026-12-29", find: "marbles marble mini golf minigolf putt putting pool billiards physics aim playground glass courses duel battle versus two player", how: "Phone, tablet, mouse or keyboard", earn: "1 star for each of the 30 courses you finish." },
  { id: "fairytale", cat: "fight", name: "Fairy Tale Beatdown", url: "/fairy-tale-beatdown/", art: "fairytale", fresh: true, added: "2026-12-30", find: "fighting fighter fight versus two player story red riding hood wolf humpty dumpty gingerbread queen giant pigs storybook combo", how: "Phone, tablet, keyboard or controller", earn: "1 star for each fighter’s story you finish, and 13 more for tricky goals in the star book." },
  { id: "gumboot", cat: "action", name: "Gumboot Commandos", url: "/gumboot-commandos/", art: "gumboot", fresh: true, added: "2026-12-31", find: "run and gun shooter shoot soldier army arcade retro pixel two player co-op coop duck hedgehog walrus tank boss bosses platform commando war gritty machine gun shotgun rpg flamethrower grenade", how: "Phone, tablet, keyboard or controller", earn: "5 stars in each of the 6 missions: finish it, free 3 captives, free all 5, find the golden gumboot and never lose a life." },
  { id: "vaultabulary", cat: "word", name: "Vaultabulary", url: "/vaultabulary/", art: "vaultabulary", fresh: true, added: "2027-01-01", find: "word words letters vocabulary riddle riddles clue clues vault lock safe treasure escape room anagram unscramble daily bank tomb laboratory pirate puzzle", how: "Phone, tablet, mouse or keyboard", earn: "3 stars for each of the 10 goals: open 5 and then all 10 vaults in each world, open a Daily Vault, and open 3 vaults in one Rapid Crack." },
  { id: "billy", cat: "word", name: "Billy's Wordslide", url: "/billys-wordslide/", art: "billy", fresh: true, added: "2027-01-01", find: "word words letters spelling falling tiles blocks goat mountain wordslide landslide arcade survival relaxed time attack high score vocabulary", how: "Phone, tablet, mouse or keyboard", earn: "3 stars for each of the 10 word goals: long words, landslides, high scores and lasting to level 10." },
  { id: "monster", cat: "puzzle", name: "Monster Dominoes Pop!", url: "/monster-dominoes-pop/", art: "monster", fresh: true, added: "2027-01-01", find: "monster monsters domino dominoes match matching three tiles board strategy combo daily puzzle time attack high score cute", how: "Phone, tablet, mouse or keyboard", earn: "3 stars for each of the 10 trophies: combos, big groups, an empty board, high scores and finishing a Daily Puzzle." },
  { id: "bounce", cat: "arcade", name: "Perfect Bounce", url: "/perfect-bounce/", art: "bounce", fresh: true, added: "2027-01-01", find: "pinball flipper ball bumper multiball neon arcade high score one button timing combo", how: "Phone, tablet, mouse or keyboard", earn: "3 stars for each of the 10 pinball goals: high scores, perfect bounce streaks, clearing the lights and reaching the x9 multiplier." },
  { id: "nuvella", cat: "puzzle", name: "Nuvella", url: "/nuvella/", art: "nuvella", fresh: true, added: "2027-01-01", find: "nuvella interior design decorate furniture room house career sandbox cozy home studio", how: "Phone, tablet, mouse or keyboard", earn: "1 star for each career client you finish, up to 30." },
  { id: "panda", cat: "racing", name: "Panda Pandemonium", url: "/panda-pandemonium/", art: "panda", fresh: true, added: "2027-01-01", find: "panda pandemonium race racing kart bamboo track championship characters", how: "Phone or tablet held sideways, keyboard, mouse or gamepad", earn: "Arcade stars are not counted yet. The game keeps its own race records." },
  { id: "realms", cat: "puzzle", name: "Hidden Realms", url: "/hidden-realms/", art: "realms", fresh: true, added: "2027-01-01", find: "hidden realms search photograph library hidden object puzzle cinematic mystery", how: "Phone, tablet, mouse or keyboard", earn: "Arcade stars are not counted yet. The game keeps its own stars and collection." },
  { id: "cupcake", cat: "puzzle", name: "Cupcake Junction", url: "/cupcake-junction/", art: "cupcake", fresh: true, added: "2027-01-01", find: "cupcake cupcakes cake bakery baking bake cooking food shop store tycoon business trading trade sell money management simulation chocolate recipes ingredients factory train railway travel towns story cat cozy", how: "Phone, tablet, mouse or keyboard", earn: "1 star for each of the 20 recipes you bake, and 2 for each of the 5 chapters you finish." },
  { id: "squeeze", cat: "action", name: "The Big Squeeze", url: "/the-big-squeeze/", art: "squeeze", fresh: true, added: "2027-01-02", find: "lemonade stand mob mobster mafia gangster tycoon idle clicker builder building business money upgrade crew hire shooter shooting tommy gun raid waves boss duck new york city 3d", how: "Phone, tablet, or mouse and keyboard", earn: "2 stars for each of the 12 hideouts you take, and 1 for each worker you hire, up to 6." },
];
const CATS = { action: "Action", adventure: "Adventure", jump: "Jump and run", racing: "Racing", sports: "Sports", fight: "Fighting", arcade: "Arcade", puzzle: "Puzzle and strategy", word: "Word games", learn: "Learning" };
const GAMES = CATALOG.map(meta => {
  const run = RUNTIME.find(r => r.id === meta.id);
  if (!run) throw new Error('No star runtime for ' + meta.id);
  return Object.assign({}, run, meta);
});
