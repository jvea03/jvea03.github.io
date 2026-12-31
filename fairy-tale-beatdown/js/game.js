// Ties everything together: saves, menus, the camera, the health bars and the main loop.
(function (root) {
  const B = root.FTB, { stage, art, input, audio } = B, { FX, words, star, FLOOR } = stage, INK = art.INK, KEY = 'lga-fairy-tale-beatdown';
  const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s)), cv = $('#stage'), x = cv.getContext('2d', { alpha: false }), clamp = (v, a, b) => v < a ? a : v > b ? b : v, pick = a => a[Math.random() * a.length | 0];

  // ---------- saving ----------   g: arcade stars.  tale: stories finished (1 easy, 2 normal, 3 hard).  run: the story being read.  n: small counts.  Never rename any of these.
  const save = B.save = { v: 1, g: {}, sound: true, music: true, vibrate: true, shake: true, level: 'easy', picks: ['red', 'wolf'], beat: {}, tale: {}, n: {}, run: null, arena: 'cottage', hazards: false, met: 0, freed: 0, keys: null, pad: null };
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) || {}, obj = v => v && typeof v === 'object' && !Array.isArray(v); for (const k of ['sound', 'music', 'vibrate', 'shake', 'hazards']) if (typeof s[k] === 'boolean') save[k] = s[k]; if (B.LEVELS[s.level]) save.level = s.level; if (B.ARENAS[s.arena]) save.arena = s.arena;
    if (Array.isArray(s.picks) && s.picks.length === 2 && s.picks.every(p => B.FIGHTERS[p])) save.picks = s.picks; for (const k of ['g', 'beat', 'tale', 'n']) if (obj(s[k])) save[k] = s[k]; for (const k of ['met', 'freed']) save[k] = s[k] ? 1 : 0; for (const k in save.tale) save.tale[k] = Math.min(3, Math.max(1, save.tale[k] | 0));
    if (obj(s.run) && B.TALES[s.run.id] && B.LEVELS[s.run.lv] && s.run.step >= 0 && s.run.step < 5) save.run = { id: s.run.id, lv: s.run.lv, step: s.run.step | 0 }; if (Array.isArray(s.keys)) save.keys = s.keys; if (obj(s.pad)) save.pad = s.pad; input.load(save);
  } catch (e) { /* a broken save starts fresh */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private browsing: play on */ } };

  // ---------- state ----------
  let W = 0, H = 0, dpr = 1, cap = 2, m = null, pups = [], bots = [null, null], mode = 'demo', paused = false, screen = '', clock = 0, shake = 0, cam = { x: 800, s: .5 }, wipe = null, banner = null, cap2 = null, slow = 0, combo = [null, null], ultra = null, howBack = 'title', ready = false, dummy = 0, full = true, calm = 0;
  const DUMMY = ['Stands', 'Blocks', 'Crouches', 'Jumps', 'Fights back'], still = root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LINES = {
    start: ['“Once upon a time, two very disagreeable individuals met.”', '“Chapter one. Please keep your hands to yourselves.”', '“They were supposed to have a nice chat about grandmothers.”'],
    again: ['“And then, regrettably, they did it again.”', '“The next page was meant to be a picnic.”', '“I had an illustration of a duck planned here.”'],
    ko: ['“Well, that certainly wasn’t in the original story.”', '“Do you have any idea how long these stories take to write?”', '“I shall have to fix that in the second edition.”'],
    her: ['“Are you sitting comfortably? Then I shall begin.”', '“This is MY book.”', '“Sit up. Elbows in. Fists down. No? Very well.”', '“I am going to need a bigger pen.”'],
    time: ['“They ran out of time. I am running out of patience.”'], draw: ['“Nobody won. Wonderful. Very satisfying ending.”'], perfect: ['“Not a scratch. How very one-sided of them.”']
  };
  const WINS = { red: ['“I told you it was a heavy basket.”', '“Grandma saw the whole thing.”', '“What big bruises you have.”'], wolf: ['“And I didn’t even need the disguise.”', '“All the better to beat you with.”', '“Huffed. Puffed. Won.”'], humpty: ['“Nobody pushed me THIS time.”', '“Put yourself back together.”', '“I’ve had worse falls. Well. One.”'], ginger: ['“You can’t catch me. You can’t do much else, either.”', '“That’s how the cookie crumbles YOU.”', '“Quick. Crisp. Undefeated.”'], queen: ['“Mirror, mirror, on the wall, who just watched somebody fall?”', '“I didn’t lift a finger. Well. A slap or two.”', '“You really should have left the apple.”'], fairy: ['“There! Much better. Is that how knees go?”', '“No refunds after midnight, dear.”', '“I have no idea how I did that!”'], jack: ['“Finders keepers. Losers you.”', '“The hen says well fought. I say goodbye.”', '“Honestly? I was after your shoes.”'], goldie: ['“This one was too easy.”', '“It was broken when I got here. They all say that.”', '“Somebody’s been lying on the floor. It’s you.”'], pigs: ['“A normal man has beaten you. Goodbye.”', '“Straw, sticks, bricks, beaten.”', '“Do NOT look inside the coat.”'], giant: ['“Mum! I made a friend! It’s lying down!”', '“Be he alive or be he... is he alive?”', '“And I’m the small one.”'] };
  const LOOK = { red: { c: '#f6c66a', swoosh: '#ffb43c', face: .66, at: [-10, 14] }, wolf: { c: '#8fc4bd', swoosh: '#ff8a5a', face: .52, at: [-26, 44] }, humpty: { c: '#a9d3c4', swoosh: '#ff7a5a', face: .44, at: [-12, 200] }, ginger: { c: '#f3b6c8', swoosh: '#ff9ec0', face: .72, at: [-8, 204] }, queen: { c: '#c8a6dc', swoosh: '#8fd14a', face: .6, at: [-8, 326] }, fairy: { c: '#a8dcd2', swoosh: '#ffd84a', face: .6, at: [-10, 236] }, jack: { c: '#bfe0a0', swoosh: '#8fd06a', face: .52, at: [-12, 34] }, goldie: { c: '#f3dc8e', swoosh: '#ffd84a', face: .52, at: [-14, 8] }, pigs: { c: '#f0c4b0', swoosh: '#f6a8a0', face: .54, at: [-6, 14] }, giant: { c: '#a9c4e6', swoosh: '#e9b25e', face: .5, at: [-14, 338] } };      // name colours and portrait framing
  Object.assign(LOOK, B.extra.LOOK); Object.assign(WINS, B.extra.WINS);
  const mugOf = (i, mood, pass) => B.mug(x, m.f[i].def.id, mood, B.formOf(m.f[i]), pups[i].alt, pass, clock, m.f[i].tier);
  const nameOf = i => { const f = m.f[i]; return pups[i].alt ? f.def.other : f.def.name; };
  const say = (t, n) => { cap2 = { text: t, t: 0, life: n || 150 }; }, shout = (t, n, c, size) => { banner = { text: t, t: 0, life: n, c: c || '#ffd84a', size: size || 150 }; };

  const live = () => mode !== 'demo' && mode !== 'scene', versus = () => mode === 'solo' || mode === 'tale';
  let lastGo = null;
  function begin(kind, a, b, level, o) {
    o = o || {}; mode = kind; twin = mum = null; FX.clear(); B.extra.clear(); banner = cap2 = ultra = null; combo = [null, null]; slow = 0; paused = false; calm = 0; B.arena.use(o.arena || 'cottage'); if (live()) lastGo = [kind, a, b, level, o];
    m = new B.Match(a, b, { training: kind === 'lab' || kind === 'scene', skipIntro: !live(), book: o.book, seed: 1 + Math.floor(Math.random() * 1e6) }); m.o.rounds = 2; pups = [new B.Puppet(a, false), new B.Puppet(b, a === b)];
    bots = [kind === 'demo' ? new B.Bot('normal', 0) : null, versus() ? new B.Bot(level, 1) : kind === 'demo' ? new B.Bot('normal', 1) : kind === 'lab' ? new B.Bot(save.level, 1) : null];
    pups.forEach((p, i) => { p.face = m.f[i].face; });
    if (a === b) need(a + '*');
    if (live()) { audio.music(o.boss ? 'boss' : 'fight'); input.mode(true, kind === 'duo'); } else { audio.music('menu'); input.mode(false, false); }
  }
  // Drawings are cut out in the background so the title opens quickly. A fight waits for the two fighters it needs.
  const cutting = {}; let waiting = false, fx = 1;
  const need = id => cutting[id] || (cutting[id] = id === 'shot' ? art.cutAll(art.names('shot.'), fx) : id.slice(-1) === '*' ? art.cutAll(art.names(id.slice(0, -1) + '.'), partScale(id.slice(0, -1)), art.ALT[id.slice(0, -1)]) : art.cutAll(art.names(id + '.'), partScale(id)));
  async function fill() { for (const id of ['shot', ...B.ROSTER]) for (const n of art.names(id + '.')) { while (!screen && mode !== 'demo') await new Promise(r => setTimeout(r, 400)); if (cutting[id]) break; await art.cutAll([n], id === 'shot' ? fx : partScale(id)); await new Promise(r => setTimeout(r, 12)); } }
  const ready2 = (a, b, place) => Promise.all([need('shot'), need(a), need(b), B.arena.ready(place)].concat(a === b ? need(a + '*') : []));
  const stuck = () => { waiting = false; $('#busy').hidden = true; for (const k in cutting) delete cutting[k]; if (screen) { toTitle(); } };
  function busy() { waiting = true; setTimeout(() => { if (waiting) $('#busy').hidden = false; }, 180); }
  // Gets the drawings ready, turns the page, and starts.
  function launch(kind, a, b, level, o) { if (waiting) return; busy(); ready2(a, b, o.arena || 'cottage').then(() => { waiting = false; $('#busy').hidden = true; turn(() => { audio.duck(false); begin(kind, a, b, level, o); show(''); }); }, stuck); }
  // Two puppets and a place, but nobody fights: story scenes.
  function scene(a, b, place, o) { busy(); return new Promise(ok => ready2(a, b, place).then(() => { waiting = false; $('#busy').hidden = true; turn(() => { audio.duck(false); begin('scene', a, b, 'easy', { arena: place }); camera(true); waiting = true; ok(); Promise.resolve().then(() => { waiting = false; }); }); }, stuck)); }

  // ---------- one step of the fight ----------
  const DUM = [() => B.blank(), () => Object.assign(B.blank(), { block: 1 }), () => Object.assign(B.blank(), { d: 1 }), () => Object.assign(B.blank(), { u: clock % 70 < 3 ? 1 : 0 }), () => bots[1].input(m)];
  // Each step remembers where everything was, so the picture can be drawn part-way between two steps.
  let mix = 1, sub = 0, twin = null, mum = null;
  function remember() { m.f.forEach((f, i) => { const p = pups[i]; f.was = { x: f.x, y: f.y }; p.was = { face: p.face, cl: p.cl, p: Object.assign({}, p.p) }; }); for (const s of m.shots) s.was = { x: s.x, y: s.y }; cam.was = { x: cam.x, s: cam.s }; }
  function tick() { if (slow > 0) { slow--; sub = sub % 3 + 1; if (sub !== 1) { clock++; FX.step(); return; } } else sub = 0; step(); }   // slow motion: one step spread over three
  function between(draw) {
    if (mix > .99) { draw(); return; } const undo = [], put = (o, was) => { for (const k in was) { const b = o[k], a = was[k]; if (typeof b !== 'number' || k === 'face' || Math.abs(b - a) > 150) continue; undo.push(o, k, b); o[k] = a + (b - a) * mix; } };
    m.f.forEach((f, i) => { const p = pups[i]; if (f.was) put(f, f.was); if (p.was && p.was.face === p.face) { put(p, { cl: p.was.cl }); put(p.p, p.was.p); } }); for (const s of m.shots) if (s.was) put(s, s.was); if (cam.was) put(cam, cam.was);
    draw(); for (let i = undo.length - 3; i >= 0; i -= 3) undo[i][undo[i + 1]] = undo[i + 2];
  }
  function step() {
    clock++; mix = 1; remember(); if (mode === 'scene') { B.book.actStep(m); B.book.reveal(); m.f.forEach((f, i) => pups[i].update(f, clock)); B.extra.step(m, pups, clock, play, quake); camera(); FX.step(); m.events.length = 0; return; }
    const was = m.phase, inp = [0, 1].map(i => i && mode === 'lab' ? DUM[dummy]() : bots[i] ? bots[i].input(m) : input.read(i)); m.step(inp);
    if (mode === 'lab') practise();
    m.f.forEach((f, i) => { const by = m.f[1 - i], rock = f.stone > 0 && f.state === 'dizzy' || by.victim === f && by.mv && by.mv.rock && by.t >= by.mv.rock; f.rock = rock; if ((!m.freeze || f.state !== 'attack' || ultra) && !(rock && f.set1)) pups[i].update(f, clock); f.set1 = rock; const wh = by.victim === f && by.mv && by.mv.whirl; if (wh && by.t > wh[0] && by.t < wh[1]) pups[i].p.turn = Math.cos((by.t - wh[0]) * .62); }); reflection(); B.extra.step(m, pups, clock, play, quake);
    if (!m.freeze) {                                         // breath in, breath out, and what the wind drags along with it
      for (const f of m.f) { const w = f.mv && f.mv.shots, k = w && w[0].k; if (k !== 'huff' && k !== 'puff' && k !== 'storm') continue; const [mx, my] = pups[f.side].mouth(f); if (f.phase === 'startup' && k !== 'huff') FX.suck(mx, my, f.face); else if (f.phase === 'active' || f.phase === 'startup' && f.t > f.mv.s - 4) FX.wind(mx - 60 * f.face, my, f.face); }
      for (const s of m.shots) if (s.k === 'horse' || s.k === 'knight') { if (s.t % 5 === 0) FX.dust(s.x - Math.sign(s.vx) * 60, 1, 18); if (s.t % 16 === 1) play('hooves'); } else if (/^(huff|puff|storm)$/.test(s.k) && (s.t + s.uid) % (s.k === 'huff' ? 7 : s.k === 'puff' ? 4 : 9) === 0) { FX.leaf(s.x, s.y + (Math.random() - .5) * s.ry, s.vx); if (s.k !== 'huff') FX.dust(s.x, 1, 30); }
    }
    for (const f of m.f) if ((f.move === 'spF' && f.def.id === 'red' || f.move === 'ult' && f.def.id === 'red' || f.state === 'step') && f.t % 4 === 0 && !m.freeze) FX.dust(f.x, 1, 20);
    for (const f of m.f) if (f.tier === 2 && !m.freeze && f.def.id === 'humpty' && (clock + f.side * 13) % 26 === 0 && m.phase === 'fight') FX.drip(f.x + (Math.random() - .5) * 120, f.y - 190);      // runny
    for (const f of m.f) if (!m.freeze && f.move === 'spF' && f.def.id === 'humpty' && f.phase === 'active' && f.t % 6 === 0) FX.dust(f.x - f.face * 60, 1, 14);
    for (const f of m.f) if (!m.freeze && f.def.id === 'ginger' && f.state === 'attack') { const T = f.t; if ((f.move === 'spF' && T > 7 && T < 20 || f.move === 'ult' && T < 31 || f.move === 'laps' && T < 84) && T % 3 === 0) FX.dust(f.x, 1, 16); if (f.move === 'laps' && T % 21 === 7) play('dash'); if (f.move === 'slam' && T === 45) play('roll'); }
    for (const f of m.f) if (!m.freeze && f.grounded && f.hard && (f.state === 'guard' || f.state === 'hurt') && Math.abs(f.vx) > 4 && f.t % 3 === 0) FX.dust(f.x, 1, 16);      // heels skid
    for (const f of m.f) if (!m.freeze && f.def.id === 'fairy') { if (/^(spN|spF|cH|H|ult)$/.test(f.move) && f.t > 4 && f.t < f.mv.s + 6 && f.t % 3 === 0) { const [wx, wy] = pups[f.side].tip(f); FX.sparkle(wx, wy, 1, 10); } if (f.move === 'slam') { if (f.victim && f.t > 18 && f.t % 3 === 0) FX.sparkle(f.victim.x, f.victim.y - 140, 1, 90); if (f.t === 45) play('sputter'); } }
    for (const q of m.shots) if (!m.freeze && q.k === 'quake' && q.t % 4 === 0) FX.dust(q.x - Math.sign(q.vx) * q.r, 1, 14);
    { const q = m.shots.find(s => s.k === 'foot'); if (mum && !m.shots.includes(mum)) { FX.mum(mum.x, Math.min(-90, mum.y)); quake(26); play('stomp4'); buzz(0, .9, 260); buzz(1, .9, 260); } mum = q || null; }      // his mum has arrived
    for (const f of m.f) if (!m.freeze && f.move === 'slam' && f.mv.stalk && f.t === f.mv.stalk) { play('sprout'); FX.dust(f.x + 208 * B.SIZE * f.face, 4, 40); } else if (!m.freeze && f.move === 'slam' && f.mv.stalk && f.t === 58) play('chop');
    for (const q of m.shots) if (!m.freeze && (q.k === 'star' || q.k === 'makeover') && q.t % (q.k === 'star' ? 4 : 2) === 0) FX.sparkle(q.x - Math.sign(q.vx) * 20, q.y, 1, q.k === 'star' ? 12 : 60);
    for (const f of m.f) if (f.poison > 0 && !m.freeze && clock % 14 === 0) FX.bubbles(f.x, f.y - f.tall * .7, 1);
    for (const f of m.f) if (f.shield > 0 && !m.freeze) f.shield--;
    m.f.forEach((f, i) => { pups[i].away = f.move === 'home' || m.f[1 - i].cling > 0 || m.shots.some(s => (s.k === 'cub' || s.k === 'cricket') && s.side === i); });      // Baby Bear can't be in two places
    if (!m.freeze) for (const f of m.f) {
      const T = f.t, v = f.victim, on = n => T % n === 0; if (f.mv && f.mv.charge && !f.mv.charge.nose && clock % 7 === 0) { const [wx, wy] = pups[f.side].tip(f); FX.steam(wx, wy - 30, f.heat >= f.mv.charge.at[1] ? 3 : 1); if (clock % 21 === 0) play(f.heat >= f.mv.charge.at[1] ? 'boil' : 'stir'); }
      if (/^(cold|right|hot)$/.test(f.move) && T === f.mv.s) FX.serve(f.x, f.y - 150, f.face, ['cold', 'right', 'hot'].indexOf(f.move));
      if (f.move === 'home' && v) { if (T === 16) { play('growl'); FX.dust(v.x, 10, 110); } if (T > 20 && T < 104 && on(9)) { play('scuffle'); FX.dust(v.x, 2, 130); quake(4); } if (T === 62) play('growl'); }
      if (f.move === 'build' && v) { if (T === 8 || T === 44 || T === 80) { play('build'); FX.dust(v.x, 9, 150); quake(6); } if (T > 12 && T < 112 && on(6)) play('hammer'); if (T === 10 || T === 110) FX.dust(f.x, 7, 60); }
      if (f.move === 'slam' && f.mv.prop && T === f.mv.prop.t) { play('build'); FX.dust(f.x + f.mv.prop.x * f.face, 5, 90); }
      if (f.move === 'slam' && f.def.id === 'goldie' && T === 34) { play('boing'); if (v) FX.mash(v.x, -70, 7, ['#fff', '#fffdf3', '#ffe0ea']); } if (f.move === 'slam' && f.def.id === 'pigs' && v && T > 34) { if (T === 36) { play('splat'); FX.steam(v.x, -160, 9); } if (on(9)) { play('bubble'); FX.bubbles(v.x, -150, 3); FX.steam(v.x, -170, 1); } }
    }
    for (const q of m.shots) if (!m.freeze && q.k === 'cub' && q.t % 7 === 0) FX.dust(q.x - Math.sign(q.vx) * 34, 1, 8);
    camera(); FX.step(); m.events.forEach(e => { react(e); B.book.watch(e, m); }); m.events.length = 0;
    if (m.phase === 'ko' && m.clock === 166 && m.winner < 0 && !m.freeze) turn(null);
    if (banner && ++banner.t > banner.life) banner = null; if (cap2 && ++cap2.t > cap2.life) cap2 = null; if (ultra && ++ultra.t > 50) ultra = null; combo.forEach((c, i) => { if (c && ++c.t > 70) combo[i] = null; });
    if (mode === 'demo' && m.phase === 'over' && m.clock > 200) nextDemo();
    if (was !== 'over' && m.phase === 'over' && live()) finish();
  }
  let demoing = false;
  function nextDemo() { if (demoing || waiting || wipe) return; demoing = true; const l = B.book.cast(), a = pick(l), b = pick(l), p = pick(B.OPEN); ready2(a, b, p).then(() => { demoing = false; if (mode !== 'demo') return; begin('demo', a, b, 'normal', { arena: p }); camera(true); }, () => { demoing = false; }); }
  // Fairest of Them All: the rival's own reflection steps out of the big mirror behind them and has a go.
  const TWIN = [[30, ''], [42, 'L1'], [53, 'L2'], [64, 'L1'], [76, 'H'], [90, 'L2'], [999, 'cH']];
  function reflection() {
    const f = m.f.find(q => q.mv && q.mv.twin), o = f && f.victim; if (!o) { if (twin && --twin.life < 0) twin = null; return; }
    if (!twin || twin.who !== o) { twin = { who: o, x: o.x + f.face * 226, p: new B.Puppet(o.def.id, pups[o.side].alt), f: { def: o.def, side: o.side, face: -f.face, x: 0, y: 0, vx: 0, vy: 0, tier: o.tier, stage: { walk: 1 }, state: 'idle', t: 0, mv: null, move: '', fromX: 0 } }; twin.p.face = -f.face; }
    const T = f.t, i = TWIN.findIndex(q => T < q[0]), k = TWIN[i][1], from = i ? TWIN[i - 1][0] : 0, q = twin.f, mv = k && o.def.moves[k]; twin.life = 26; twin.t = T; twin.step = Math.min(1, Math.max(0, (T - 14) / 14)); q.state = k ? 'attack' : T > 14 ? 'walk' : 'idle'; q.vx = k ? 0 : -f.face * 5; q.move = k; q.mv = mv ? Object.assign({}, mv, { go: null, shots: null }) : null; q.t = mv ? Math.max(0, mv.s - 6 + T - from) : T; if (!m.freeze) twin.p.update(q, clock);
  }
  function practise() {
    const busy = m.f.some(f => f.helpless || f.state === 'down' || f.state === 'attack' || f.state === 'guard'); calm = busy ? 0 : calm + 1;
    if (calm > 45) m.f.forEach(f => { f.hp = Math.min(f.def.hp, f.hp + f.def.hp * .03); f.ghost = f.hp; }); if (full && !m.f.some(f => f.move === 'ult')) m.f[0].meter = 100;
  }
  const quake = n => { if (save.shake && !still) shake = Math.max(shake, n); };
  const play = n => { if (mode !== 'demo') audio.play(n); }, buzz = (i, s, t) => { if (mode !== 'demo' && !bots[i]) input.rumble(i, s, t); };
  // Words go above everyone's heads and below the health bars, never over the fighters.
  const above = size => { const s = cam.s || 1, hs = Math.max(Math.min(W / 1600, H / 900), .43), top = Math.min(...m.f.map(f => FLOOR + Math.max(-120, f.y) - f.def.tall)); return Math.max(900 - H / s + 172 * hs / s + size * .85, top - 24); };
  const HELP = { play, quake, above, say, get show() { return mode !== 'demo'; } };
  function react(e) {
    if (B.extra.react(e, m, HELP)) return;
    switch (e.type) {
      case 'move': play(e.snd); break;
      case 'ult': ultra = { side: e.side, name: e.name, t: 0 }; play('ult'); buzz(e.side, .4, 180); break;
      case 'shot': if (e.kind === 'stalk') { FX.stalk(e.x, e.ry, e.r > 70); play('sprout'); quake(e.r > 70 ? 12 : 5); break; } if (e.kind === 'foot') { play('mum'); break; } if (e.kind === 'cub') { play('cub'); break; } play(e.kind === 'pumpkin' ? 'whistle' : e.kind === 'glint' ? 'mirror' : 'shot'); break;
      case 'hit':
        e.wy = above(e.big > 1 ? 88 : 64); FX.hit(e); play(e.big > 1 ? 'huge' : e.big ? 'big' : 'hit'); quake(e.big > 1 ? 17 : e.big ? 11 : 4); buzz(e.side, e.big ? .9 : .4, e.big ? 170 : 70); if (e.big) buzz(e.by, .35, 80); if (e.big) stage.mood('gasp', 46); if (e.word === 'SHATTER!') { play('shatter'); FX.glass(e.x, -150, 20); } if (e.word === 'GOURD!') FX.mash(e.x, e.y, 12, ['#ef8a3c', '#b85320', '#ffc48a', '#74ad62']); if (e.word === 'RUDE!') { play('shatter'); FX.glass(e.x + m.f[e.by].face * 226, -150, 16); } if (e.word === 'SOLD!') { play('smash'); FX.bricks(e.x, 16, 300); FX.dust(e.x, 10, 150); } if (e.word === 'BOILING!') FX.serve(e.x, -150, 0, 2); if (m.f[e.side].def.id === 'ginger') FX.crumbs(e.x, e.y, e.big ? 9 : 3);
        if (e.combo > 1 || mode === 'lab') { const c = combo[e.by]; combo[e.by] = { n: e.combo, dmg: e.combo > 1 && c && !c.over ? c.dmg + e.dmg : e.dmg, t: 0 }; } else combo[e.by] = { n: 1, dmg: e.dmg, t: 0 }; combo[e.by].tag = e.caught || e.combo > 1 && combo[e.by].tag || ''; break;
      case 'comboEnd': { const c = combo[1 - e.side]; if (c) { c.over = 1; c.t = Math.max(c.t, 20); } break; }      // they got away: the count is final and fades
      case 'build': play('build'); FX.dust(e.x, 5, 50); break; case 'smash': play('smash'); FX.bricks(e.x, 9); FX.dust(e.x, 5, 60); quake(6); break; case 'chipwall': play('chipwall'); FX.bricks(e.x, 3, 160); break;
      case 'stage': { const v = m.f[e.side]; play('egg'); FX.shell(e.x, e.y, 14); quake(8); if (mode !== 'demo') FX.word({ text: e.n > 1 ? 'RUNNY!' : 'CRACK!', x: e.x, y: above(64), size: 64, rot: -.06, life: 44, c: '#ffc93c' }); buzz(e.side, .6, 140); v.shield = 0; break; }
      case 'spill': play('squirt'); FX.icing(e.x, 10); break; case 'slip': play('slip'); FX.icing(e.x, 14); if (mode !== 'demo') FX.say('WHOOPS!', e.x, 64, '#ff9ec0'); stage.mood('gasp', 40); buzz(e.side, .5, 120); break; case 'flat': play('squash'); FX.dust(e.x, 8, 120); quake(8); buzz(e.side, .7, 140); break;
      case 'squish': play('squish'); FX.mash(e.x, -16, 9, ['#c2264e', '#8fd14a', '#fff3e0']); break;
      case 'stomp': play('stomp' + (e.n + 1)); FX.dust(e.x, 4 + e.n * 2, 60); quake(5 + e.n * 4); buzz(1 - e.side, .2 + e.n * .15, 90); if (mode !== 'demo') FX.word({ text: e.word, x: e.x, y: above(60 + e.n * 14), size: 60 + e.n * 14, rot: -.05, life: 34, c: ['#fff4e0', '#ffe9a0', '#ffd84a', '#ff8a5a'][e.n] }); break;
      case 'sow': break; case 'dug': play('squish'); FX.mash(e.x, -16, 8, ['#8a5f3c', '#74ad62', '#8fe0b8']); break; case 'ride': play('ride'); FX.sparkle(e.x, -60, 5, 40); break;
      case 'heat': play(e.n ? 'boil' : 'ding'); { const f = m.f[e.side], [wx, wy] = pups[e.side].tip(f); if (e.n) FX.steam(wx, wy - 30, 5); else FX.sparkle(wx, wy - 20, 8, 34); } break;
      case 'serve': if (mode !== 'demo' && e.n !== 1) FX.word({ text: e.n ? 'TOO HOT!' : 'TOO COLD!', x: e.x, y: above(52), size: 52, rot: -.05, life: 32, c: e.n ? '#ff8a5a' : '#8fc4f0' }); break;
      case 'cling': play('cling'); if (mode !== 'demo') FX.word({ text: 'GOTCHA!', x: e.x, y: above(58), size: 58, rot: -.05, life: 36, c: '#e6bd8a' }); buzz(e.side, .4, 120); break; case 'shaken': play('cub'); FX.dust(e.x, 5, 40); FX.mash(e.x, -20, 5, ['#a8703f', '#6f4424', '#e6bd8a']); break;
      case 'swap': play('oink'); FX.dust(e.x, 7, 90); if (mode !== 'demo') FX.word({ text: e.name.toUpperCase() + '!', x: e.x, y: above(60), size: 60, rot: -.05, life: 36, c: ['#f6d56a', '#c98a4a', '#ff7a6a'][e.n] }); break;
      case 'steal': play('steal'); if (e.n > 0) FX.mash(e.x, e.y, 6, ['#ffd84a', '#f0b23c', '#7a5ad0']); break;
      case 'poisoned': play('poison'); FX.bubbles(e.x, -90, 9); FX.mash(e.x, -16, 5, ['#c2264e', '#8fd14a']); if (mode !== 'demo') FX.word({ text: 'BAD APPLE!', x: e.x, y: above(60), size: 60, rot: -.06, life: 46, c: '#8fd14a' }); stage.mood('gasp', 40); buzz(e.side, .5, 160); break;
      case 'sting': play('sting'); FX.bubbles(e.x, e.y + 120, 2); break;
      case 'mirror': play('mirror'); FX.block({ x: e.x, y: e.y, big: 1 }); FX.sparkle(e.x, e.y, 6, 50); quake(6); buzz(e.side, .4, 90); if (mode !== 'demo') FX.word({ text: 'NO, YOU!', x: e.x, y: above(70), size: 70, rot: -.06, life: 44, c: '#bfeaf0' }); break;
      case 'frame': play('rise'); FX.dust(e.x, 6, 90); break; case 'tap': play('tink'); if (mode !== 'demo') FX.word({ text: 'tink.', x: e.x - m.f[e.side].face * 60, y: above(48), size: 48, rot: -.08, life: 16, c: '#e4f8f8' }); break;
      case 'bounce': play('bounce'); FX.dust(e.x, 1, 10); FX.sparkle(e.x, -20, 2, 14); break;
      case 'odd': play('odd'); FX.sparkle(e.x, e.y, 18, 90); FX.dust(e.x, 9, 80); stage.mood('gasp', 60); break; case 'tock': play('tock'); break; case 'twelve': play('twelve'); FX.sparkle(e.x, e.y, 14, 80); FX.dust(e.x, 7, 70); break;
      case 'clash': FX.block({ x: e.x, y: e.y, big: 1 }); play('block'); break; case 'toss': play('swing'); FX.wind(e.x, e.y, m.f[e.side].face); break;
      case 'block': m.f[e.side].shield = 7; if (e.big) quake(4); FX.block(e); play('block'); buzz(e.side, .2, 50); break;
      case 'break': FX.broke(e); play('crack'); quake(12); buzz(e.side, 1, 260); break;
      case 'jump': play('jump'); FX.dust(m.f[e.side].x, 2, 26); break; case 'land': play('land'); FX.dust(m.f[e.side].x, 3, 34); break;
      case 'thud': play('thud'); FX.dust(e.x, 7, 80); quake(6); break; case 'step': play('step'); break; case 'grab': play('grab'); buzz(1 - e.side, .5, 90); break; case 'free': play('free'); FX.say('BROKE FREE!', e.x, 60, '#8fd8ea'); break; case 'poof': if (e.kind === 'pumpkin') { play('squish'); FX.mash(e.x, -20, 12, ['#ef8a3c', '#b85320', '#ffc48a', '#74ad62']); FX.dust(e.x, 5, 60); quake(5); } else if (e.kind === 'star') FX.sparkle(e.x, -20, 7, 24); else FX.poof(e.x, e.y, e.kind); break;
      case 'round': if (mode === 'demo' || mode === 'lab') break; shout('CHAPTER ' + e.n, 72, '#fff4e0', 120); say(pick(m.f.some(f => f.def.id === 'goose') ? LINES.her : e.n > 1 ? LINES.again : LINES.start), 110); play('page'); pups.forEach((p, i) => { p.face = m.f[i].face; p.p.spin = 0; }); if (e.n > 1) FX.feather(700 + Math.random() * 300, 180); break;
      case 'fight': if (mode !== 'demo') { shout('FIGHT!', 40, '#ef4a4a', 170); play('bell'); } break;
      case 'hurry': if (mode !== 'demo') play('hurry'); break;
      case 'ko':
        if (e.how === 'ko') { slow = 54; quake(20); } if (mode === 'demo') break;
        shout(e.how === 'time' ? 'TIME’S UP!' : e.perfect ? 'PERFECT!' : e.winner < 0 ? 'DOUBLE OOPS!' : 'THE END!', 104, '#ffd84a', 140); say(pick(e.winner < 0 ? LINES.draw : e.how === 'time' ? LINES.time : e.perfect ? LINES.perfect : LINES.ko), 150); play('ko'); stage.mood('cheer', 150); break;
    }
  }
  function finish() {
    const w = m.winner, won = w === 0, tale = mode === 'tale'; FX.confetti(); play(versus() && !won ? 'lose' : 'win'); if (mode === 'solo' && won) { save.beat[save.level] = (save.beat[save.level] || 0) + 1; store(); } if (versus() && won) B.book.won();
    const s = tale ? B.book.after(w) : null; $('#resHead').textContent = s && s.head || nameOf(w) + (m.f[w].def.many ? ' win!' : ' wins!'); $('#resLine').textContent = pick(WINS[m.f[w].def.id]); $('#resGo').textContent = s ? s.go : 'Rematch'; $('#resGo').dataset.do = s ? s.again ? 'retry' : 'onward' : 'again'; $('#resChange').hidden = tale; audio.music('menu'); show('result');
  }

  // ---------- page turn ----------
  function turn(at) { if (still) { if (at) at(); return; } wipe = { t: 0, at }; if (at) audio.play('page'); }
  function drawWipe() {
    if (!wipe) return; const t = wipe.t / 46, ease = q => q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q), lead = W * (1.12 - 1.4 * ease(t * 2)), trail = W * (1.12 - 1.4 * ease(t * 2 - 1)), b = W * .1;
    const g = x.createLinearGradient(lead, 0, lead + W * .3, 0); g.addColorStop(0, '#c9a67c'); g.addColorStop(.25, '#fff6e0'); g.addColorStop(1, '#fbeccb'); x.save(); x.shadowColor = 'rgba(42,24,48,.5)'; x.shadowBlur = 26 * dpr; x.beginPath(); x.moveTo(lead + b, -20); x.lineTo(trail + b + 30, -20); x.quadraticCurveTo(trail - b * .3, H / 2, trail + b * .6, H + 20); x.lineTo(lead - b * .2, H + 20); x.quadraticCurveTo(lead - b, H / 2, lead + b, -20); x.fillStyle = g; x.fill(); x.shadowColor = 'transparent'; x.clip(); x.fillStyle = 'rgba(138,95,74,.2)'; const s = H / 14; for (let i = 1; i < 14; i++) x.fillRect(lead + W * .22, i * s, W * (.75 - (i * 37 % 5) * .07), s * .28); x.restore();
  }

  // ---------- drawing ----------
  function camera(snap) {
    const [p, q] = m.f, a = W / H, d = Math.abs(p.x - q.x), lo = a > 1.72 ? Math.max(H / 900, W / 2180) : W / 1650, hi = Math.max(lo, H / 790), s = clamp(W / (d + 660), lo, hi), k = snap ? 1 : .06; cam.s += (s - cam.s) * k; cam.s = Math.max(cam.s, lo);
    const half = W / cam.s / 2, mid = clamp((p.x + q.x) / 2, Math.min(800, half - 130), Math.max(800, 1730 - half)); cam.x += (mid - cam.x) * (snap ? 1 : .1); cam.x = clamp(cam.x, half - 290, 1890 - half); if (snap) cam.was = null;
  }
  function drawFight() {
    FX.view = [cam.x - W / cam.s / 2, cam.x + W / cam.s / 2]; const s = cam.s * dpr; let sx = 0, sy = 0; if (shake > .5) { sx = (Math.random() - .5) * shake; sy = (Math.random() - .5) * shake * .7; }
    x.setTransform(s, 0, 0, s, W * dpr / 2 - (cam.x + sx) * s, H * dpr - (900 + sy) * s); stage.back(x, cam.x - 800, clock);
    if (ultra) { x.fillStyle = `rgba(42,24,48,${Math.min(.6, ultra.t * .08) * (ultra.t > 42 ? (50 - ultra.t) / 8 : 1)})`; x.fillRect(-900, -1500, 3600, 2600); }
    for (const f of m.f) { const k = Math.max(.12, 1 + f.y / 700); x.fillStyle = 'rgba(90,42,58,.28)'; x.beginPath(); x.ellipse(f.x, FLOOR + 6, (f.state === 'down' ? 190 : f.def.half * 2.1) * k, 15 * k, 0, 0, 7); x.fill(); }
    for (const s of m.slicks) stage.slick(x, s); for (const q of m.traps) B.extra.trap(x, q, clock) || stage.trap(x, q, clock); B.extra.behind(x, m, pups, clock); FX.draw(x, 'under'); for (const q of m.beans) stage.bean(x, q, clock);
    for (const f of m.f) if (f.move === 'slam' && f.mv.stalk && f.t >= f.mv.stalk) { const T = f.t - f.mv.stalk, v = f.victim, h = v && f.t < 58 ? Math.max(20, -v.y + 30) : 250 * B.SIZE; stage.stalk(x, f.x + 208 * B.SIZE * f.face, h, Math.min(1.5, Math.max(0, f.t - 58) ** 2 * .009) * f.face, 1, Math.min(1, Math.max(0, (f.mv.s + f.mv.r - f.t) / 8))); }
    const slams = m.f.filter(f => f.move === 'slam' && f.mv.prop && f.t >= f.mv.prop.t), furnish = (f, k) => { if (B.extra.prop(x, f.mv.prop.k, f.x + f.mv.prop.x * f.face, f.t - f.mv.prop.t, f.mv.s + f.mv.r - f.t, clock, k === 'pot', f)) return; if (f.mv.prop.k === k) stage.prop(x, k, f.x + f.mv.prop.x * f.face, f.t - f.mv.prop.t, f.mv.s + f.mv.r - f.t, clock); }; for (const f of slams) furnish(f, 'bed');
    for (const w of m.walls) stage.wall(x, w.x, 252 * B.SIZE * Math.min(1, w.t / 9), { shake: w.shake, cracked: w.hp < 2, fade: w.life - w.t < 60 && w.t % 12 < 6 ? .55 : 1 });
    const order = m.f[0].state === 'attack' && m.f[1].state !== 'attack' || m.f[0].state === 'win' ? [1, 0] : [0, 1], res = Math.min(1.7, s);
    if (twin) { const k = twin.life < 26 ? twin.life / 26 : Math.min(1, twin.t / 14); if (twin.life === 26) stage.bigMirror(x, twin.x, k); if (twin.t > 14) twin.p.draw(x, twin.x - m.f[1 - twin.who.side].face * twin.step * 52, FLOOR, twin.f.face, res * .9, { alpha: .9 * twin.step * (twin.life < 26 ? twin.life / 26 : 1), flash: .34, tint: '#a8e0e4' }); }
    for (const i of order) { const f = m.f[i], p = pups[i], jit = m.freeze && f.helpless ? Math.sin(m.freeze * 2.6) * (f.hard ? 9 : 5) : 0, guard = f.shield > 0 && (f.state === 'guard' || f.state === 'block'); if (i === order[1]) FX.draw(x, 'mid'); stage.swoosh(x, p.trail, LOOK[f.def.id].swoosh); if (f.perch) stage.wall(x, f.perch.x, f.perch.h); if (f.move === 'slam' && f.def.id === 'ginger' && f.t > 42 && f.t < 66) stage.log(x, f.x, -Math.min(112, 74 + Math.max(0, 62 - f.t) * 9) * B.SIZE + 34, f.climbed * .024 * f.face); for (const g of p.ghosts) p.draw(x, g.x, FLOOR + g.y, g.face, res * .6, { alpha: g.life * .055 }); const own = m.f[1 - i], held = own.victim === f && own.mv && own.mv.glass && own.t >= own.mv.glass ? Math.min(1, (own.t - own.mv.glass) / 10) : 0; if (held) { stage.bigMirror(x, f.x, held, () => { const k = (.92 - held * .32) * Math.min(1, 335 / f.def.tall); x.scale(k, k); p.draw(x, own.t > 43 ? Math.sin(own.t * 2.2) * 3 : 0, 0, f.face, res * .8); }); continue; }
      const by = m.f[1 - f.side]; if (by.victim === f && (by.move === 'home' && by.t > 23 || by.move === 'build' && by.t > 13)) continue;      // in there somewhere
      if (by.victim === f && by.mv && by.mv.hide && by.t >= by.mv.hide[0] && by.t < by.mv.hide[1] || f.mv && f.mv.vanish && f.t >= f.mv.vanish.from && f.t < f.mv.vanish.to) continue;      // down the hole, or simply not there
      if (f.move === 'build' && f.t > 9 && f.t < 110) continue;                                    // off building something
      const pot = by.victim === f && by.move === 'slam' && by.mv.prop && by.mv.prop.k === 'pot' && by.t > 27; x.save(); if (pot) { x.beginPath(); x.rect(f.x - 600, FLOOR - 1600, 1200, 1600 - 118 * B.SIZE); x.clip(); }
      p.draw(x, f.x + jit, FLOOR + f.y, f.face, res, f.shade ? { flash: 1, tint: '#2a1830' } : { grey: f.rock, flash: f.rock ? .42 : guard ? f.shield * .08 : f.flash > 2 ? .5 : f.poison ? .2 + Math.sin(clock * .2) * .1 : 0, tint: f.rock ? '#aaa6b8' : guard ? '#8fd8ea' : f.flash <= 2 && f.poison ? '#7bc043' : '', alpha: f.inv > 0 && f.state === 'idle' && clock % 6 < 3 ? .7 : 1 }); x.restore(); if (f.state === 'dizzy' && !f.rock) for (let j = 0; j < 4; j++) { const a = clock * .1 + j * 1.57; star(x, f.x + Math.cos(a) * 74, FLOOR - f.def.tall - 34 + Math.sin(a) * 17, 14, '#ffd84a', a, 4); } if (f.odd) stage.midnight(x, f.x, FLOOR + f.y - f.tall - 52, f.odd / m.f[1 - i].def.moves.ult.shots?.[0].hit.odd || f.odd / 290); }
    for (const f of slams) furnish(f, 'pot');
    for (const f of m.f) { if (f.cling > 0) stage.hug(x, f.x, f.y, f.face, clock, f.cling); if (f.mv && f.mv.charge && !f.mv.charge.nose && f.heat > 0) stage.oven(x, f.x, FLOOR - f.def.tall - 34, f.heat, f.mv.charge, clock);
      if (f.move === 'home' && f.victim && f.t > 14) { const v = f.victim, id = v.def.id, h = B.HEADS[id]; stage.brawl(x, v.x, f.t - 14, f.face, Math.max(1, v.def.tall / 330), () => { const k = h[2] * .95; x.scale(-k, k); x.translate(-h[0], -h[1]); mugOf(1 - f.side, 'hurt'); }); }
      if (f.move === 'build' && f.victim) { const v = f.victim, id = v.def.id, h = B.HEADS[id]; stage.home(x, v.x, f.t, v.def.tall, clock, () => { const k = h[2] * .74; x.scale(-f.face * k, k); x.translate(-h[0], -h[1]); mugOf(1 - f.side, 'hurt'); }); } }
    B.extra.front(x, m, pups, clock); for (const q of m.shots) B.extra.shot(x, q, clock) || stage.shot(x, q, clock); FX.draw(x, 'over'); if (m.book && m.book.now && live()) { const q = m.book.now, t = m.book.t; if (q.roll && t < q.warn + 30 && clock % 16 < 10) { const px = m.book.dir > 0 ? Math.max(90, FX.view[0] + 90) : Math.min(1510, FX.view[1] - 90); words(x, m.book.dir > 0 ? '►' : '◄', px, FLOOR - 40, 70, '#ef4a4a', { ink: 14 }); } } for (const f of m.f) if (f.shade) { const [ex, ey] = [f.x - 30, FLOOR - 252]; for (const d of [-16, 14]) star(x, ex + d, ey, 9 + Math.sin(clock * .09 + d) * 3, '#fff4e0', clock * .01, 0); } escapeTip(); if (boxes) drawBoxes();
    x.setTransform(dpr, 0, 0, dpr, 0, 0); if (live()) hud();
  }
  // Tells a player who has been grabbed what to press, for exactly as long as it works.
  function escapeTip() { if (!live()) return; m.f.forEach((f, i) => { const o = m.f[1 - i], tech = f.state === 'held' && o.mv && o.mv.tech; if (!tech || bots[i] || f.t > tech || mode === 'lab' && i) return; const p = input.owner(i), k = p ? input.NAMES[input.kind(p)].grab : input.last === 'touch' ? 'Slam' : input.NAMES[i ? 'keys2' : 'keys'].grab, size = 50 + Math.sin(clock * .6) * 4; words(x, 'Press ' + k.replace(/^' or /, '') + '!', (f.x + o.x) / 2, above(size), size, '#8fd8ea', { ink: 14, edge: 12 }); }); }
  // Developer view (F2, or Boxes in practice): what the rules see, over what you see.
  let boxes = /[?&]boxes/.test(location.search);
  const BOX = { push: '#ffd84a', hurt: '#3f8cff', hit: '#ff2d2d', grab: '#c04dff', wind: '#ff8a1f' };
  function drawBoxes() {
    const box = (b, c) => { if (!b) return; x.fillStyle = c; x.globalAlpha = .2; x.fillRect(b[0], FLOOR + b[2], b[1] - b[0], b[3] - b[2]); x.globalAlpha = 1; x.lineWidth = 4; x.strokeStyle = c; x.strokeRect(b[0], FLOOR + b[2], b[1] - b[0], b[3] - b[2]); };
    for (const f of m.f) { box(f.pushBox(), BOX.push); if (!f.inv && f.state !== 'down') f.hurtBoxes().forEach(b => box(b, BOX.hurt)); box(f.contact ? null : f.hitBox(), BOX.hit); box(f.grabBox(), BOX.grab); words(x, (f.move || f.state) + ' ' + f.t + (f.phase ? ' ' + f.phase : ''), f.x, FLOOR + 50, 24, '#fff', { ink: 7 }); }
    for (const w of m.walls) box(m.wallBox(w), BOX.push); for (const s of m.slicks) box([s.x - s.half, s.x + s.half, -14, 14], BOX.wind); for (const q of m.beans) box([q.x - q.r, q.x + q.r, -40, 0], BOX.wind); for (const q of m.traps) box([q.x - q.r, q.x + q.r, -40, 0], BOX.wind); for (const f of m.f) if (f.mv && f.mv.mirror && f.t >= f.mv.mirror[0] && f.t < f.mv.mirror[1]) box(f.place([0, 110, -300, 0]), '#8fd8ea'); for (const s of m.shots) box(B.shotBox(s), BOX.wind); let i = 0; for (const k in BOX) words(x, k, 560 + i++ * 120, FLOOR + 80, 24, BOX[k], { ink: 7 });
  }
  addEventListener('keydown', e => { if (e.code === 'F2' && !e.repeat) { ACT.boxes(); e.preventDefault(); } });
  function face(i, px, py, r, hs) {
    const id = m.f[i].def.id, dir = i ? -1 : 1, look = LOOK[id]; x.save(); x.beginPath(); x.arc(px, py, r + 6, 0, 7); x.fillStyle = INK; x.fill(); x.beginPath(); x.arc(px, py, r, 0, 7); x.fillStyle = look.c; x.fill(); x.save(); x.clip(); x.translate(px, py); x.scale(dir * look.face, look.face); x.translate(...look.at);
    const f = m.f[i], st = f.state; mugOf(i, st === 'fly' || st === 'hurt' || f.odd || st === 'held' || st === 'thrown' ? 'hurt' : st === 'down' || st === 'dizzy' ? 'ko' : st === 'win' ? 'happy' : 'idle'); x.restore(); x.beginPath(); x.arc(px, py, r, 0, 7); x.lineWidth = 6; x.strokeStyle = '#fff4e0'; x.stroke(); x.restore();
  }
  function hud() {
    const hs = Math.max(Math.min(W / 1600, H / 900), .43), w = W / hs, bl = Math.min(500, w / 2 - 254), ml = Math.min(300, bl * .72); x.save(); x.scale(hs, hs); const topY = 4;
    x.translate(0, topY);
    for (const i of [0, 1]) {
      const f = m.f[i], d = i ? -1 : 1, X = i ? w - 166 : 166, q = (a, b, y0, y1, sk, c, ln) => { x.beginPath(); x.moveTo(X + d * a, y0); x.lineTo(X + d * b, y0); x.lineTo(X + d * (b - sk), y1); x.lineTo(X + d * a, y1); x.closePath(); if (c) { x.fillStyle = c; x.fill(); } if (ln) { x.lineWidth = ln; x.strokeStyle = INK; x.lineJoin = 'round'; x.stroke(); } };
      const hp = f.hp / f.def.hp, gh = f.ghost / f.def.hp; q(-6, bl + 10, 50, 104, 18, '#fff4e0', 5); q(0, bl, 58, 96, 14, '#5a2a3a'); if (gh > .01) q(0, Math.max(14, bl * gh), 58, 96, 14, '#fff0b0'); if (hp > 0) { q(0, Math.max(14, bl * hp), 58, 96, 14, f.poison ? (clock % 20 < 10 ? '#8fd14a' : '#5da32e') : hp > .55 ? '#5fbf6a' : hp > .28 ? '#f0a034' : clock % 20 < 10 ? '#ef4a4a' : '#ff8a6a'); q(0, Math.max(10, bl * hp - 6), 62, 71, 3, 'rgba(255,255,255,.38)'); } q(0, bl, 58, 96, 14, null, 4);
      const mt = f.meter / 100, rdy = f.meter >= 100; q(0, ml, 112, 131, 8, '#3b2350'); if (mt > .02) q(0, Math.max(8, ml * mt), 112, 131, 8, rdy ? (clock % 24 < 12 ? '#ffd84a' : '#fff0b0') : '#7a5ad0'); q(0, ml, 112, 131, 8, null, 4);
      if (f.guard < 99) { q(0, ml, 137, 145, 3, '#2a1830'); q(0, Math.max(3, ml * f.guard / 100), 138, 144, 3, f.guard < 35 ? '#ef4a4a' : '#8fd8ea'); }
      if (rdy && bl > 330) words(x, 'HAPPY ENDING READY!', X + d * (ml + 10), 129, 16, '#ffd84a', { ink: 6, align: i ? 'right' : 'left' });
      const nm = nameOf(i).toUpperCase();
      words(x, nm, X + d * 12, 40, Math.min(28, (bl + 4) / (nm.length * .76)), '#fff4e0', { ink: 9, align: i ? 'right' : 'left' });
      if (mode !== 'lab') for (let k = 0; k < 2; k++) star(x, X + d * (28 + k * 34), 164, 14, f.wins > k ? '#ffd84a' : '#5a2a3a', 0, 4);
      if (f.def.stages) words(x, f.stage.name.toUpperCase(), X + d * (mode === 'lab' ? 14 : 92), 170, 17, ['#fff4e0', '#ffd84a', '#ff8a5a'][f.tier], { ink: 7, align: i ? 'right' : 'left' });
      if (f.def.forms) words(x, 'ON TOP: ' + f.stage.name.toUpperCase(), X + d * (mode === 'lab' ? 14 : 92), 170, 17, ['#f6d56a', '#e0a868', '#ff8a7a'][f.form], { ink: 7, align: i ? 'right' : 'left' });
      const ch = f.def.moves.spN.chant; if (ch) words(x, 'NEXT: ' + ch.waves[f.chant].word, X + d * (mode === 'lab' ? 14 : 92), 170, 17, ['#fff4e0', '#ffe9a0', '#ffd84a', '#ff8a5a'][f.chant], { ink: 7, align: i ? 'right' : 'left' });
      const vs = f.def.moves.spF.verse; if (vs) words(x, 'NEXT: ' + ['CLOCK', 'COW', 'BLACKBIRDS'][f.verse], X + d * (mode === 'lab' ? 14 : 92), 170, 17, '#f0c8e8', { ink: 7, align: i ? 'right' : 'left' });
      face(i, i ? w - 98 : 98, 92, 54, hs);
      const c = combo[i]; if (c && (c.n > 1 || c.tag || mode === 'lab')) { const pop = c.t < 5 ? 1.35 - c.t * .07 : 1; x.save(); x.translate(X + d * 60, 246); x.scale(pop, pop); words(x, c.n > 1 ? c.n + ' HITS' : 'HIT', 0, 0, 46, '#ffd84a', { ink: 13 }); words(x, c.dmg + ' damage', 0, 30, 21, '#fff4e0', { ink: 8 }); if (c.tag) words(x, c.tag, 0, 62, 26, c.tag[0] === 'C' ? '#8fd8ea' : '#ff8a5a', { ink: 9 }); x.restore(); }
    }
    const c = w / 2; x.beginPath(); x.moveTo(c - 62, 34); x.quadraticCurveTo(c - 24, 22, c, 36); x.quadraticCurveTo(c + 24, 22, c + 62, 34); x.lineTo(c + 62, 122); x.quadraticCurveTo(c + 24, 110, c, 124); x.quadraticCurveTo(c - 24, 110, c - 62, 122); x.closePath(); x.fillStyle = '#fff4e0'; x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.moveTo(c, 38); x.lineTo(c, 122); x.lineWidth = 3; x.strokeStyle = '#d9b98f'; x.stroke();
    const left = Math.ceil(m.time / 60); words(x, mode === 'lab' ? '∞' : String(left), c, 97, 58, left <= 10 && clock % 30 < 15 && mode !== 'lab' ? '#ef4a4a' : '#8e1236'); x.restore();
    const u = Math.min(W / 1600, H / 700);
    if (ultra) { const t = ultra.t, f = nameOf(ultra.side), k = Math.max(u, .3), slide = t < 8 ? (1 - t / 8) : t > 42 ? -(t - 42) / 8 : 0, d = ultra.side ? -1 : 1; x.save(); x.translate(W / 2 - slide * W * d, H * .36); x.rotate(-.05); x.fillStyle = INK; x.fillRect(-W, -84 * k, W * 2, 168 * k); x.fillStyle = '#ef4a4a'; x.fillRect(-W, -72 * k, W * 2, 144 * k); x.fillStyle = 'rgba(255,255,255,.14)'; for (let i = -9; i < 10; i++) x.fillRect(i * 150 * k + (t * 9 * d) % 150, -72 * k, 40 * k, 144 * k); words(x, f.toUpperCase(), 0, -26 * k, 30 * k, '#fff4e0', { ink: 9 * k }); words(x, ultra.name.toUpperCase() + '!', 0, 44 * k, Math.min(82 * k, W / (ultra.name.length * .78)), '#ffd84a', { ink: 18 * k }); x.restore(); }
    if (banner) { const b = banner, t = b.t, z = Math.min(b.size * Math.max(u, .32), W / (b.text.length * .74)), sc = t < 7 ? 1.9 - t * .13 : 1; x.save(); x.globalAlpha = t < 4 ? t / 4 : t > b.life - 8 ? Math.max(0, (b.life - t) / 8) : 1; x.translate(W / 2, H * .44); x.rotate(-.035); x.scale(sc, sc); words(x, b.text, 0, 0, z, b.c, { ink: z * .19, edge: z * .19 }); words(x, b.text, 0, 0, z, b.c); x.restore(); }
    if (cap2) { const t = cap2.t, sc = Math.max(u, .43), e = t < 12 ? 1 - t / 12 : t > cap2.life - 12 ? 1 - (cap2.life - t) / 12 : 0; x.font = `italic 700 ${23 * sc}px ${stage.FONT}`; const all = x.measureText(cap2.text).width, fit = Math.min(1, (W - 70 * sc) / all), w2 = all * fit / 2 + 34 * sc, y = H - 34 * sc + e * 90 * sc; x.save(); x.translate(W / 2, y); x.beginPath(); x.moveTo(-w2, -25 * sc); x.lineTo(w2, -25 * sc); x.lineTo(w2 - 14 * sc, 0); x.lineTo(w2, 25 * sc); x.lineTo(-w2, 25 * sc); x.lineTo(-w2 + 14 * sc, 0); x.closePath(); x.lineJoin = 'round'; x.lineWidth = 13 * sc; x.strokeStyle = '#fffaf0'; x.stroke(); x.lineWidth = 4 * sc; x.strokeStyle = INK; x.stroke(); x.fillStyle = '#fff4e0'; x.fill(); x.scale(fit, fit); words(x, cap2.text, 0, 8 * sc, 23 * sc, '#5a2a3a', { italic: 1, weight: 700 }); x.restore(); }
  }

  // ---------- menus ----------
  const label = () => { const t = { sound: ['Sound on', 'Sound off'], music: ['Music on', 'Music off'], vibrate: ['Rumble on', 'Rumble off'], shake: ['Shake on', 'Shake off'], hazards: ['Hazards on', 'Hazards off'] }; for (const k in t) $$(`[data-do=${k}]`).forEach(b => { b.textContent = t[k][save[k] ? 0 : 1]; b.classList.toggle('off', !save[k]); }); $('[data-do=dummy]').textContent = 'Rival: ' + DUMMY[dummy]; $('[data-do=boxes]').textContent = 'Boxes: ' + (boxes ? 'on' : 'off'); $('[data-do=full]').textContent = 'Full bar: ' + (full ? 'on' : 'off'); };
  function show(id) {
    screen = id; $$('.screen').forEach(s => { s.hidden = s.id !== id; }); const fight = !id && live(); $('#pauseBtn').hidden = !fight; $('#lab').hidden = !(fight && mode === 'lab'); if (id === 'title') titlePage(); touchUI();
    input.mode(!id, mode === 'duo'); if (id) { const b = $$('#' + id + ' .main').find(q => q.offsetParent); if (b && id !== 'select') b.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur(); $('#' + id).scrollTop = 0; } else if (document.activeElement) document.activeElement.blur(); label();
  }
  // Marks the one button you are on. With nothing picked out, that is the screen's main button.
  let lit = null;
  function light() { const a = document.activeElement, b = !screen || screen === 'select' || screen === 'talk' ? null : a && a !== document.body && a.closest('#' + screen) ? a : $$('#' + screen + ' .main').find(q => q.offsetParent) || null; if (b === lit && (!b || b.classList.contains('here'))) return; if (lit) lit.classList.remove('here'); lit = b; if (b) b.classList.add('here'); }
  const coarse = root.matchMedia && matchMedia('(pointer: coarse)').matches;
  function touchUI() { const on = !screen && live() && mode !== 'duo' && (input.last === 'touch' || coarse && input.last === 'keys' && !input.pads().length); const el = $('#touch'); if (el.hidden === on) { el.hidden = !on; layout(); } }
  function titlePage() { $('#starTag').textContent = '★ ' + B.book.stars() + ' / 30'; $('#hidden').hidden = !(B.book.told() >= 3 && !save.freed); }
  function howTo() {
    const k = input.NAMES[input.last] || input.NAMES.keys, rows = [['Move', k.move], ['Jump', k.jump], ['Crouch', k.crouch], ['Light', k.light], ['Heavy', k.heavy], ['Special', k.special], ['Slam', k.grab], ['Step', k.move === 'Stick' ? '→ → or ← ←' : k.move === 'Slide' ? 'Slide twice' : 'Tap twice'], ['Block', k.block], ['Ultimate', k.ult], ['Pause', k.pause]];
    $('.keys').innerHTML = rows.map(r => `<div>${r[0]}<b>${r[1]}</b></div>`).join(''); $('.moves').innerHTML = B.book.cast().sort((a, b) => live() ? (m.f.some(f => f.def.id === b) ? 1 : 0) - (m.f.some(f => f.def.id === a) ? 1 : 0) : 0).map(id => { const d = B.FIGHTERS[id], v = d.moves; return `<div><b>${d.name}</b>: ${d.blurb}<br>Special: ${v.spN.name}<br>${v.shove ? `Special again: ${v.shove.name}<br>` : ''}Toward + special: ${v.spF.name}<br>Slam: ${v.slam.name}<br>Ultimate: ${v.ult.name}</div>`; }).join('');
  }
  function pause(why) { if (paused || screen || !live() || !m || wipe && wipe.at) return; paused = true; $('#pauseChange').hidden = mode === 'tale'; $('#pauseNote').textContent = why || ''; audio.duck(true); show('pause'); }
  const toTitle = () => turn(() => { paused = false; audio.duck(false); begin('demo', 'red', 'wolf'); show('title'); });
  const ACT = {
    solo() { B.book.choose('solo'); }, duo() { B.book.choose('duo'); }, lab() { B.book.choose('lab'); }, tale() { B.book.choose('tale'); }, how() { howBack = screen; howTo(); show('how'); }, back() { if (paused && screen === 'options') { show('pause'); return; } if (screen === 'how') { show(howBack); return; } show('title'); },
    go() { B.book.lock(B.book.side); }, set() { B.book.start(false); }, cont() { B.book.start(true); }, repick() { B.book.choose(B.book.kind); }, meet() { B.book.meet(); }, onward() { B.book.onward(false); }, retry() { B.book.onward(true); }, next() { B.book.next(); }, skip() { B.book.skip(); }, endnext() { B.book.endNext(); }, hidden() { const l = Object.keys(save.tale); B.book.finale(l.includes(save.picks[0]) ? save.picks[0] : l[0]); },
    stars() { B.book.starBook(); }, options() { B.book.controls(); }, resetkeys() { input.reset(); Object.assign(save, input.saved()); store(); B.book.binds(); }, hazards() { save.hazards = !save.hazards; store(); label(); },
    title() { if (mode === 'demo') show('title'); else toTitle(); }, pause() { pause(); }, resume() { paused = false; audio.duck(false); show(''); },
    again() { audio.duck(false); turn(() => { begin(...lastGo); show(''); }); }, change() { const k = mode; turn(() => { paused = false; audio.duck(false); begin('demo', 'red', 'wolf'); B.book.choose(k); }); },
    boxes() { boxes = !boxes; label(); }, dummy() { dummy = (dummy + 1) % DUMMY.length; label(); }, full() { full = !full; label(); }, reset() { const f = m.f; f.forEach(q => q.reset()); m.shots = []; m.walls = []; m.slicks = []; m.traps = []; m.beans = []; pups.forEach((p, i) => { p.face = f[i].face; }); }
  };
  for (const k of ['sound', 'music', 'vibrate', 'shake']) ACT[k] = () => { save[k] = !save[k]; if (k === 'sound' || k === 'music') audio.set(k, save[k]); store(); label(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-do],[data-cell],[data-level],[data-place],[data-bind]'); if (!b || !ready || waiting || wipe && wipe.at) return; audio.wake(); if (b.dataset.do !== 'next') audio.play('click');
    if (b.dataset.cell) B.book.tapCell(+b.dataset.cell); else if (b.dataset.bind) B.book.rebind(b); else if (b.dataset.place) { B.book.place = b.dataset.place; $$('.place').forEach(c => c.setAttribute('aria-pressed', c === b)); store(); } else if (b.dataset.level) { save.level = b.dataset.level; $$('#levels .tag').forEach(c => c.setAttribute('aria-pressed', c === b)); store(); } else ACT[b.dataset.do]();
    if (!screen && document.activeElement) document.activeElement.blur();
  });
  // The mouse lights up what it is over, so there is never one button lit by the mouse and another by the controller.
  document.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !screen || screen === 'select' || screen === 'talk' || !e.movementX && !e.movementY) return; const b = e.target.closest && e.target.closest('#' + screen + ' button, #' + screen + ' a'); if (b && !b.disabled && b !== document.activeElement && !b.classList.contains('wait') && !$('.wait')) b.focus({ preventScroll: true }); });
  ['pointerdown', 'keydown'].forEach(n => addEventListener(n, audio.wake, { passive: true }));
  const BACK = { pause: () => ACT.resume(), how: () => ACT.back(), options: () => ACT.back(), stars: () => ACT.title(), setup: () => ACT.repick(), chapter: () => ACT.title() };
  input.on('menu', (k, who) => {
    if (!ready || waiting || wipe && wipe.at) return false; audio.wake();
    const card = document.activeElement && document.activeElement.shadowRoot && document.activeElement.shadowRoot.querySelector('dialog[open]');      // the arcade's star card (/games/info.js) is on top: a controller can only close it
    if (card) { if (k === 'ok' || k === 'back' || k === 'pause') card.close(); return true; }
    if (screen === 'select') { if (k === 'pause') ACT.title(); else if (k === 'back') B.book.undo(who); else if (k === 'ok' || k === 'enter') B.book.lock(who); else if (k !== 'held') B.book.move(k, who); return true; }
    if (screen === 'talk') { if (k === 'pause') ACT.skip(); else if (k === 'ok' || k === 'enter' || k === 'r') ACT.next(); return true; }
    if (k === 'enter' || k === 'held') return false; if (k === 'pause') { if (BACK[screen]) BACK[screen](); else pause(); return; } if (!screen) return;
    if (k === 'back') { if (BACK[screen]) BACK[screen](); return; } const list = $$('#' + screen + ' button, #' + screen + ' a').filter(b => b.offsetParent && !b.disabled), cur = document.activeElement; if (!list.includes(cur)) { const b = list.find(b => b.classList.contains('main')) || list[0]; if (b) { b.focus(); if (k === 'ok') b.click(); else audio.play('move'); } return; } if (k === 'ok') { cur.click(); return; }
    const c = cur.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2; let best = null, score = 1e9; for (const b of list) { if (b === cur) continue; const r = b.getBoundingClientRect(), dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy, along = { u: -dy, d: dy, l: -dx, r: dx }[k], off = Math.abs(k === 'u' || k === 'd' ? dx : dy); if (along < 8) continue; const v = along + off * 2; if (v < score) { score = v; best = b; } } if (best) { best.focus(); audio.play('move'); } else if (screen === 'stars' || screen === 'how') $('#' + screen).scrollBy({ top: k === 'd' ? 160 : k === 'u' ? -160 : 0, behavior: 'smooth' });
  });
  input.on('pad', e => { if (!ready) return; touchUI(); if (screen === 'how') howTo(); if (screen === 'select') B.book.mark(); if (screen === 'options') B.book.binds(); if (e && !e.on && !screen && live()) pause('Controller unplugged. Plug it back in, or carry on with the keyboard.'); });
  document.addEventListener('visibilitychange', () => { audio.sleep(document.hidden); if (document.hidden) pause(); }); addEventListener('blur', () => pause());

  // ---------- size and loop ----------
  function layout() {
    const w = innerWidth, h = innerHeight, port = w / h < .95 && !$('#touch').hidden; document.body.classList.toggle('port', port); W = w; H = port ? Math.round(Math.max(h * .5, Math.min(h - 250, w * 1.05))) : h; document.documentElement.style.setProperty('--cut', H + 'px');
    dpr = Math.min(cap, root.devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; const hs = Math.max(Math.min(W / 1600, H / 900), .43); $('#pauseBtn').style.top = 134 * hs + 6 + 'px'; $('#lab').style.top = 134 * hs + 50 + 'px'; if (m) camera(true); 
  }
  const partScale = id => clamp(Math.max(W / 1600, H / 900) * dpr * 1.12, .55, 1.7) * B.RIG[id].scale;
  let prev = 0, acc = 0, sum = 0, cnt = 0, before = 0, tuned = false;
  // Slow device? Try a softer picture. If that doesn't speed things up (some screens just run at 30), put it back and leave it.
  function tune(d) {
    if (tuned || document.hidden) return; sum += d; if (++cnt < 120) return; const avg = sum / cnt; sum = cnt = 0;
    if (before) { if (avg > before * .85) { cap = 2; tuned = true; layout(); return; } before = 0; }
    if (avg > 22 && dpr > 1) { before = avg; cap = dpr > 1.5 ? 1.5 : 1; layout(); }
  }
  function frame(t) {
    requestAnimationFrame(frame); let d = t - prev; prev = t; if (d > 200) d = 16.7; tune(d); const lock = [16.667, 33.333].find(q => Math.abs(d - q) < 2); acc = lock && acc < 3 ? lock : acc + d;   // a steady screen gets exactly one step per picture
    input.poll(); light(); let n = 0;
    while (acc >= 16.6 && n++ < 4) { acc -= 16.667; if (!paused && !(mode === 'demo' && /^(how|stars|options|select|setup)$/.test(screen))) tick(); else clock++; if (shake > 0) shake *= .86; if (wipe) { wipe.t++; if (wipe.t === 23 && wipe.at) { const f = wipe.at; wipe.at = null; f(); camera(true); } if (wipe.t > 46) wipe = null; } } if (n > 4) acc = 0;
    const part = acc < 1 ? 1 : acc / 16.667; mix = paused ? 1 : sub ? (sub - 1 + part) / 3 : part; between(drawFight); drawWipe(); if (screen === 'select') B.book.puppets(); if (screen === 'unlock') B.book.showNew(); if (!$('#touch').hidden) $('#touch .ult').classList.toggle('ready', m.f[0].meter >= 100);
  }
  async function boot() {
    audio.set('sound', save.sound); audio.set('music', save.music); layout(); input.bindTouch($('#touch')); const sc = clamp(H / 900 * dpr, .5, 1.4); fx = clamp(Math.max(W / 1600, H / 900) * dpr, .5, 1.6);
    try { await Promise.all([need('red'), need('wolf'), art.cutAll(art.names('odd.'), partScale('red') / B.RIG.red.scale * B.SIZE), art.cutAll(art.names('set.'), sc), art.cutAll(art.names('gran.'), sc * 1.1)]); stage.prepare(sc); B.arena.scale(sc); B.book.open(CORE); } catch (e) { $('#load').textContent = 'The book would not open. Please reload the page.'; throw e; }
    begin('demo', 'red', 'wolf'); camera(true); ready = true; show('title'); addEventListener('resize', layout); requestAnimationFrame(t => { prev = t; frame(t); }); const l = $('#load'); l.style.opacity = 0; setTimeout(() => l.remove(), 450); fill().catch(() => {});
  }
  const CORE = {
    save, store, show, turn, need, LOOK, play: n => audio.play(n), quake, nameOf, scene, go: launch, launch, wipeTo: f => f(), music: k => audio.music(k), act: k => ACT[k](), snap: (id, w, h) => B.arena.thumb(id, w, h),
    idle() { mode = 'scene'; paused = false; m.shots = []; m.traps = []; m.walls = []; m.slicks = []; m.beans = []; m.freeze = 0; banner = cap2 = ultra = null; m.f.forEach(f => { f.victim = null; f.spin = f.y = 0; f.odd = f.poison = f.cling = 0; f.shade = 0; f.set('idle'); }); input.mode(false, false); },
    run(n) { for (let i = 0; i < n; i++) step(); }, picture(c) { const w = c.clientWidth || 480, h = c.clientHeight || 220, r = Math.min(2, root.devicePixelRatio || 1); const s0 = shake; shake = 0; drawFight(); shake = s0; c.width = w * r; c.height = h * r; const k = Math.max(c.width / cv.width, c.height / (cv.height * .8)), sw = c.width / k, sh = c.height / k; c.getContext('2d').drawImage(cv, (cv.width - sw) / 2, cv.height - sh, sw, sh, 0, 0, c.width, c.height); },
    get m() { return m; }, get mode() { return mode; }, get screen() { return screen; }, get clock() { return clock; }
  };
  B.debug = { act: k => ACT[k](), core: CORE, get wipe() { return wipe; }, frameOnce() { if (wipe) { wipe.t++; if (wipe.t >= 23 && wipe.at) { const f = wipe.at; wipe.at = null; f(); camera(true); } if (wipe.t > 46) wipe = null; } step(); drawFight(); drawWipe(); }, load: () => Promise.all(['shot', ...B.ROSTER].map(need)), get m() { return m; }, get pups() { return pups; }, get screen() { return screen; }, get mode() { return mode; }, get cam() { return cam; }, begin, show, step, drawFight, boxes: () => ACT.boxes(), setPaused(v) { paused = v; }, get clock() { return clock; } };
  boot();
})(window);
