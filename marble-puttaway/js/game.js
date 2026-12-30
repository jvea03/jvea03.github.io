/* The page: menus, aiming, drawing and the main loop. */
(function () {
  const MP = window.MP, { art, audio, progress: save, COURSES, ENVS, STEP, Ball, TARGET } = MP, TAU = Math.PI * 2;
  const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], cv = $('#view'), g = cv.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const STAR = on => `<svg class="star${on ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.200 6.700.8-5 4.600 1.300 6.700L12 17.500l-5.900 3.300 1.300-6.700-5-4.600 6.700-.8z"/></svg>`;
  const LOCK = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3h1.500v10h-13V11zM9.500 11h5V8a2.500 2.500 0 0 0-5 0z"/></svg>';
  const QUIPS = {
    dirt: { win: ['In it goes! I have carried heavier, but still.', 'Lovely. The colony will hear about this.'], oops: ['Splash. I do not float either.', 'That one is on you. And in the puddle.'], hole: ['Wrong marble! Right hole, though.'], long: ['No rush. Ants live for years. Some of us.'], hello: 'One marble each. One hole. I lift with my legs, you know.', caught: ['Down you go! Heavy, was it?', 'Point to the ant!'], ouch: ['Hey! I was standing there!', 'Fine. I will climb out myself.'], lost: 'Beaten by someone with two arms. Embarrassing.', won: 'Three! And I could lift all of them.' },
    sand: { win: ['Snip snap, all wrapped up!', 'Gorgeous. I would clap, but, you know. Claws.'], oops: ['My moat now. My marble now. Fine, have it back.', 'You have fed the moat.'], hole: ['Your own marble? Bold.'], long: ['Take as long as you like. Tide is not till six.'], hello: 'I never come at a marble straight. Watch the walls, dear.', caught: ['Snip! Off the side and in.', 'Sideways works every time.'], ouch: ['Pinched! Well played.', 'Oh, right in the bucket.'], lost: 'Outpinched! Fair play.', won: 'Snip snap, that is the match!' },
    yard: { win: ['Too fast for me! Everything is.', 'Marvellous. I will tell everyone by spring.'], oops: ['Plop. The pond says thank you.', 'I could have warned you, but I am slow.'], hole: ['Ah. Other marble, friend.'], long: ['A slow and steady round. I approve.'], hello: 'No hurry. I will be the one hiding behind a toadstool.', caught: ['Patience. It pays.', 'Did you see that? Lightning.'], ouch: ['Oh dear. That was quick.', 'I had only just got comfy.'], lost: 'Well done. You were very, very quick.', won: 'I won something! In under a week!' },
    toys: { win: ['Quack! Superb! Simply super', 'Bravo! Somebody wind me up so I can'], oops: ['Oh dear oh dear oh'], hole: ['Incorrect marble, old bean. Do try the'], long: ['Still going? So am I, for about four more'], hello: 'En garde! I am fully wound and utterly unbeat', caught: ['Quack! One for the', 'Splendid shot, if I say so my'], ouch: ['Unhand my marble, you absolute', 'A lucky shot! Pure'], lost: 'Defeat! I blame my key. It was only half', won: 'Victory! Tell the bath toys I' },
    site: { win: ['That is what I call groundwork!', 'Signed off! Best putt on site.'], oops: ['That cement was fresh, that was.', 'Right. Who left the marble in the cement?'], hole: ['Wrong marble down the hole. Fill in a form.'], long: ['Behind schedule? Welcome to construction.'], hello: 'I measure twice and knock once. Mind the gates.', caught: ['Straight down. Textbook.', 'That one was up to code.'], ouch: ['Hole in my plan, that.', 'Right. Back to the drawing board.'], lost: 'Fair and square. You can have my hat.', won: 'Job done. Three down, all paperwork filed.' }
  };

  let W = 0, H = 0, D = 1, view = null, pics = null, mode = 'title', screen = 'title', paused = false, course = null, game = null, clock = 0, spare = 0, prev = 0;
  let aim = null, keys = null, guide = null, fx = [], balls = [], attract = null, shown = {}, nagged = false, wonAt = 0, hostTimer = 0, toastTimer = 0, demo = false, starTimers = [], thumbs = [], spin = null, heldKeys = {};
  let who = 'dirt', battle = null, rival = null, bot = null, botShot = null; // battle: what was asked for, a rival's place or 'two:0' to 'two:4'
  const TEAM = ['#2f78d8', '#e0363c'];

  // ---------- Layout ----------
  function layout() {
    W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    const cs = getComputedStyle(document.documentElement), px = n => parseFloat(cs.getPropertyValue(n)) || 0, st = px('--st'), sb = px('--sb'), short = H < 500 && W > H;
    const top = 66 + st, low = (short ? 4 : 84) + sb; const box = { x: 4 * D, y: top * D, w: (W - 8) * D, h: (H - top - low) * D };
    if (mode === 'title') { view = art.view(cv.width, cv.height, { x: 0, y: 0, w: cv.width, h: cv.height }); makeAttract(); } else view = art.view(cv.width, cv.height, box, course.size);
    pics = art.build(mode === 'title' ? attract.course : course, view); drawLogo(); guide = null; aim = null;
  }
  function makeAttract() { // marbles rolling about behind the title
    const A = view.from(0, 0), B = view.from(cv.width, cv.height), x1 = Math.min(A[0], B[0]), x2 = Math.max(A[0], B[0]), y1 = Math.min(A[1], B[1]), y2 = Math.max(A[1], B[1]);
    const c = { n: 11, env: 'dirt', friction: 90, outline: [[x1, y1], [x2, y1], [x2, y2], [x1, y2]], hole: { x: -9e3, y: -9e3 }, target: [-9e3, 0], zones: [], solids: [] }, w = new MP.World(c); c.outline = [[x1 - 90, y1 - 90], [x2 + 90, y1 - 90], [x2 + 90, y2 + 90], [x1 - 90, y2 + 90]]; // the drawn edge is off screen
    attract = { course: c, world: w, next: .4 }; balls = [];
    [TARGET, ...MP.DESIGNS].forEach((d, i) => { if (i > 8) return; const m = w.add({}); w.place(m, x1 + (x2 - x1) * ((i * .37 + .12) % 1), y1 + (y2 - y1) * ((i * .61 + .2) % 1)); balls.push(new Ball(d)); });
    w.onEvent = null; shown = {};
  }
  function drawLogo() { const c = $('#logo'), k = 2, q = c.getContext('2d'); c.width = 620 * k; c.height = 290 * k; q.scale(k, k); q.translate(310, 0); q.rotate(-.025); art.word(q, 'MARBLE', 0, 32, 104, art.LOGO, 600); art.word(q, 'PUTTAWAY', 0, 186, 80, ['#f0882e', '#46b36b', '#8a63d2', '#e5484d', '#3f8ae0'], 600); }

  // ---------- Screens ----------
  function show(id) {
    screen = id; $$('.screen').forEach(s => s.classList.toggle('on', s.id === id)); $('#hud').hidden = mode !== 'play'; if (id) { $('#bagbtn').hidden = $('#bag').hidden = true; bagOpen = false; } else bagView(); spin = null; thumbs = []; if (id) $('#host').classList.add('gone');
    if (id) { const s = $('#' + id); s.scrollTop = 0; const f = s.querySelector('.btn:not(:disabled), .round'); if (f) f.focus({ preventScroll: true, focusVisible: false }); } else if (document.activeElement) document.activeElement.blur();
  }
  const totals = () => $$('.total').forEach(t => { t.innerHTML = STAR(1) + `<span>${save.total} / ${save.max}</span>`; });
  function toTitle() { mode = 'title'; game = null; paused = false; fx = []; layout(); totals(); const n = save.next; $('#playbtn').textContent = !save.total ? 'Play' : n ? 'Play course ' + n : 'Play again'; show('title'); }
  function openCourses() {
    totals(); show('courses'); const grid = $('#courses .grid'); grid.innerHTML = '';
    COURSES.forEach((c, i) => { if (!i || COURSES[i - 1].env !== c.env) { const h = document.createElement('h3'); h.textContent = ENVS[c.env].name; grid.append(h); } const open = save.open(c.n), b = document.createElement('button'), best = save.best(c.n), n = save.stars(c.n); b.className = 'tile'; b.disabled = !open; b.dataset.course = c.n;
      b.innerHTML = `<canvas width="384" height="216"></canvas>${open ? '' : LOCK}<b>${c.n}. ${c.name}</b><span class="foot"><span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => STAR(i <= n)).join('')}</span><span>${best ? 'Best ' + best + ' / par ' + c.par : 'Par ' + c.par}</span></span>`; grid.append(b); thumbs.push([c, b.querySelector('canvas')]); });
  }
  const thumbCache = {};
  function thumb([c, k]) {
    const q = k.getContext('2d'); if (!thumbCache[c.n]) { const v = art.view(384, 216, { x: 0, y: 0, w: 384, h: 216 }, c.size), p = art.build(c, v), t = document.createElement('canvas'), o = t.getContext('2d'); t.width = 384; t.height = 216; o.drawImage(p.base, 0, 0); o.setTransform(...v.m); c.solids.forEach(s => s.move && art.mover(o, v, s, 0, c)); o.setTransform(1, 0, 0, 1, 0, 0);
      const put = (d, at) => { const b = new Ball(d), [x, y] = v.to(...at); b.shadow(o, x, y, 9); b.draw(o, x, y, 9); }; if (c.starts) ['bluejay', 'minty'].forEach((id, i) => put(MP.designById(id), c.starts[i])); else put(TARGET, c.target); o.drawImage(p.top, 0, 0); art.flag(o, v, c, 0, 1); thumbCache[c.n] = t; }
    q.drawImage(thumbCache[c.n], 0, 0);
  }
  function still(k, design, R) { const q = k.getContext('2d'), b = new Ball(design); k.width = k.height = 200; b.shadow(q, 92, 88, R || 66); b.draw(q, 92, 88, R || 66); return { k, q, b }; }
  function openMarbles() {
    totals(); show('marbles'); const grid = $('#marbles .grid'); grid.innerHTML = '';
    MP.DESIGNS.forEach(d => { const own = save.owned(d), b = document.createElement('button'); b.className = 'tile' + (own && save.marble === d ? ' sel' : ''); b.disabled = !own; b.dataset.marble = d.id; if (own) b.setAttribute('aria-pressed', save.marble === d);
      b.innerHTML = `<canvas></canvas>${own ? '' : LOCK}<b>${own ? d.name : '???'}</b><small>${own ? d.bio + (d.id === 'duckie' ? '... *click*' : '') : d.beat ? 'Beat ' + ENVS[d.beat].host + ' in a Marble Duel' : d.perfect ? 'Get 3 stars on every ' + ENVS[d.perfect].name + ' course' : 'Get ' + d.need + ' stars'}</small>`; grid.append(b); const s = still(b.querySelector('canvas'), d); if (own && save.marble === d) spin = s; });
  }

  function openBattles() {
    totals(); show('battles'); const grid = $('#battles .grid'); grid.innerHTML = '';
    MP.RIVALS.forEach((r, i) => { const open = save.rivalOpen(i), b = document.createElement('button'), e = ENVS[r.env]; b.className = 'tile'; b.disabled = !open; b.dataset.rival = r.env; b.innerHTML = `<canvas width="200" height="200"></canvas>${open ? '' : LOCK}<b>${e.host}</b><small>${open ? r.style : 'Beat ' + ENVS[MP.RIVALS[i - 1].env].host + ' first'}</small>${save.beaten(r.env) ? '<em>Beaten</em>' : ''}`; grid.append(b); const q = b.querySelector('canvas').getContext('2d'); q.scale(2, 2); art.HOSTS[r.env](q); });
    const h = document.createElement('h3'); h.textContent = 'Two players, one screen'; grid.append(h);
    MP.ARENAS.forEach((a, i) => { const b = document.createElement('button'); b.className = 'tile arena'; b.dataset.rival = 'two:' + i; b.innerHTML = `<canvas width="384" height="216"></canvas><b>${a.name}</b>`; grid.append(b); thumbs.push([a, b.querySelector('canvas')]); });
  }

  // ---------- Playing ----------
  // The marble bag: what the current shooter is, and what else is ready
  let skin = null, bagOpen = false;
  function useType(id) { const t = MP.TYPES.find(q => q.id === id); if (!t || battle || !save.has(t) || !ready()) return; game.useType(id); wear(); aim = guide = null; bagOpen = false; bagView(); audio.play('knock', { peewee: .25, regular: .4, steely: .6, boulder: .8 }[id]); }
  function wear() { balls[0].design = MP.dress(skin, game.shooter.type); balls[0].old = true; shown[0] = null; }
  function bagView() {
    const any = mode === 'play' && !battle && save.has(MP.TYPES[1]), now = game && (game.shooter.type || 'regular'); $('#bagbtn').hidden = !any; $('#bag').hidden = !any || !bagOpen; if (!any) return;
    const pic = (k, t) => { const q = k.getContext('2d'); k.width = k.height = 120; new Ball(MP.dress(skin, t.id)).draw(q, 60, 60, t.r * 1.75); }; const T = MP.TYPES.find(t => t.id === now); pic($('#bagbtn canvas'), T); $('#bagbtn span').textContent = T.name;
    if (!bagOpen) return; const box = $('#bag'); box.innerHTML = ''; MP.TYPES.forEach((t, n) => { const own = save.has(t), b = document.createElement('button'); b.disabled = !own; b.dataset.type = t.id; b.className = t.id === now ? 'sel' : ''; b.innerHTML = `<canvas></canvas><span><b>${t.name}</b><small>${own ? t.note : 'Finish ' + t.after + ' courses'}</small></span>`; box.append(b); pic(b.querySelector('canvas'), t); });
  }
  function reset(c, rules) { bagOpen = false; course = c; mode = 'play'; paused = false; game = rules; game.listener = onEvent; shown = {}; fx = []; keys = bot = botShot = null; nagged = demo = false; wonAt = 0; spare = 0; starTimers.forEach(clearTimeout); clearTimeout(toastTimer); $('#toast').classList.add('gone'); meter(0); }
  function beginBattle(ask) {
    const i = MP.RIVALS.findIndex(r => r.env === ask), arena = MP.ARENAS[i < 0 ? +ask.slice(4) : i]; battle = ask; rival = MP.RIVALS[i] || null; who = arena.env; reset(arena, new MP.Duel(arena, Math.random() < .5 ? 0 : 1, 1.6)); $('#hud').className = 'duel';
    const mine = save.marble, other = rival ? MP.designById(rival.marble) : MP.designById(mine.id === 'minty' ? 'bluejay' : 'minty'); balls = [new Ball(mine), new Ball(rival && other === mine ? MP.designById('hothead') : other)];
    layout(); score(); show(null); if (rival) say(QUIPS[who].hello, 5); else say('Two shots at most, then you change over. Hit the other marble to earn the second. Knock it down the hole for a point. First to ' + MP.DUEL_GOAL + '!', 7);
  }
  const cpu = () => battle && rival && game.turn === 1, names = () => rival ? ['You', ENVS[rival.env].host] : ['Blue', 'Red'], turnOf = i => rival && !i ? 'Your turn' : names()[i] + '\'s turn';
  function begin(n) {
    battle = rival = null; course = COURSES[n - 1]; who = course.env; reset(course, new MP.StrokePlay(course)); $('#hud').className = ''; skin = save.marble; balls = [new Ball(skin), new Ball(TARGET)]; demo = n === 1 && !save.stars(1);
    layout(); $('#hname').textContent = course.name; $('#henv').textContent = ENVS[course.env].name; score(); show(null); bagView(); say(course.tip, 9);
  }
  function score() {
    if (battle) { // while the toss is in the air the names flicker
      const n = names(), toss = game.state === 'toss', i = toss ? (clock * 9 | 0) % 2 : game.state === 'won' ? game.winner : game.turn; $('#hud').dataset.turn = i; $('#hname').textContent = toss ? 'Who goes first? ' + n[i] : game.state === 'won' ? n[i] + (rival && !i ? ' win!' : ' wins!') : turnOf(i);
      $('#henv').textContent = game.state === 'aim' || game.state === 'roll' ? 'Shot ' + Math.min(MP.DUEL_SHOTS, game.streak + (game.state === 'aim' ? 1 : 0)) + ' of ' + MP.DUEL_SHOTS : n[0] + ' v ' + n[1]; $('#hstrokes').innerHTML = `<i>${game.scores[0]}</i> - <i>${game.scores[1]}</i>`; $('#hpar').textContent = 'first\nto ' + MP.DUEL_GOAL; return; }
    $('#hstrokes').textContent = game.strokes; $('#hpar').textContent = (game.strokes === 1 ? 'stroke' : 'strokes') + '\npar ' + course.par; }
  function say(text, secs) {
    const h = $('#host'), q = h.querySelector('canvas').getContext('2d'); q.setTransform(2, 0, 0, 2, 0, 0); q.clearRect(0, 0, 100, 100); art.HOSTS[who](q); h.querySelector('b').textContent = ENVS[who].host; h.querySelector('span').textContent = text + (who === 'toys' && !/[.!?]$/.test(text) ? '... *click*' : '');
    h.classList.remove('gone'); const c = h.querySelector('canvas'); c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; hostTimer = secs;
  }
  const quip = k => { const l = [].concat(QUIPS[who][k]); say(l[Math.random() * l.length | 0], 4.500); };
  function toast(t, colour) { const e = $('#toast'); e.textContent = t; e.style.background = colour || ''; e.classList.toggle('loud', !!colour); e.classList.remove('gone'); e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.add('gone'), 1700); }
  const ready = () => mode === 'play' && !paused && !screen && (battle ? game.ready : game.state === 'aim') && !cpu();
  function shoot(angle, power) { if (!ready() || power <= 0) return; fire(angle, power); }
  function fire(angle, power) { bagOpen = false; $('#bag').hidden = true; bot = botShot = null; demo = false; if (game.shoot(angle, power) === false) return; audio.play('shoot', power); score(); aim = keys = guide = null; meter(0); $('#host').classList.add('gone'); hostTimer = 0; }

  // A computer rival: think for a moment, show the aim, then shoot at the moment it planned for
  function rivalTurn(dt) {
    if (!cpu() || screen) return; if (!game.ready) { bot = botShot = null; return; } if (!bot) bot = new MP.Bot(game, rival); const left = bot.fireAt - game.world.t;
    if (!bot.shot) bot.shot = bot.think(5); if (!bot.shot || left > .95) return; botShot = bot.shot; meter(botShot.power * Math.min(1, (.95 - left) * 2.5)); if (left <= 0) fire(botShot.angle, botShot.power);
  }
  function onEvent(type, d) {
    if (type === 'hit') { fx.push({ ring: 1, x: d.x, y: d.y, t: 0, life: .5, c: '#ffd24a' }); }
    if (type === 'point') pointTo(d);
    if (type === 'turn') {
      const i = game.turn, c = TEAM[i]; if (d.round || d.stale) { shown = {}; game.players.forEach(m => puff(m.x, m.y, '#ffffff', 8, 90, 4)); } score(); aim = keys = guide = null; meter(0);
      if (d.again) { toast(rival && i ? names()[i] + ': Extra Shot!' : 'Extra Shot!', '#d98200'); audio.play('caught'); } else toast(d.first ? (rival && !i ? 'You go first!' : names()[i] + ' goes first!') : d.stale ? 'Showdown! ' + turnOf(i) : (d.capped ? 'Change over! ' : '') + turnOf(i), c);
    }
    if (type === 'knock') { audio.play('knock', Math.min(1, d.v / 900)); if (d.v > 60) puff(d.x, d.y, '#ffffff', Math.min(9, 2 + d.v / 120), 130, 2.6); }
    if (type === 'wall') { audio.wall(d.mat, course.env, d.v); if (d.v > 160) puff(d.x, d.y, { dirt: '#e8c79a', sand: '#fff0c4', yard: '#d8f0a0', toys: '#fff3dc', site: '#e4e8ee' }[course.env], Math.min(7, d.v / 130), 80, 4); if (d.src) d.src.hitAt = clock; }
    if (type === 'tube') audio.play('tube'); if (type === 'exit') { audio.play('exit'); puff(d.x, d.y, '#ffffff', 6, 120, 4); }
    if (type === 'sink') { audio.play('drop'); if (!battle && d.m === game.target) win(); }
    if (type === 'out') { audio.play(d.how === 'water' ? 'splash' : 'oops'); if (d.how === 'water') { for (let i = 0; i < 3; i++) fx.push({ ring: 1, x: d.x, y: d.y, t: -i * .16, life: .8, c: '#ffffff' }); puff(d.x, d.y, course.env === 'site' ? '#c4c8cf' : '#bfeaff', 14, 190, 5); } }
    if (type === 'penalty') { audio.play('oops'); toast('+1 stroke'); score(); quip(d.how === 'hole' ? 'hole' : 'oops'); }
    if (type === 'back') { shown[d.m.id] = null; puff(d.m.x, d.m.y, '#ffffff', 8, 90, 4); }
    if (type === 'ready' && !nagged && game.strokes >= course.par + 3) { nagged = true; quip('long'); }
  }
  function confetti(x, y, cols) { if (!calm.matches) for (let i = 0; i < 70; i++) { const a = Math.random() * TAU, v = 150 + Math.random() * 420, l = cols || art.LOGO; fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 1 + Math.random() * .9, c: l[i % l.length], s: 6 + Math.random() * 6, conf: Math.random() * 6 }); } }
  // A marble went down in a duel
  function pointTo({ to, own, won }) {
    const { x, y } = course.hole, n = names(), c = TEAM[to]; score(); for (let i = 0; i < 4; i++) fx.push({ ring: 3, x, y, t: -i * .13, life: .9, c: i % 2 ? '#ffffff' : c }); confetti(x, y, [c, '#ffd24a', '#ffffff']); fx.push({ text: '+1', x, y, t: 0, life: 1.7, c });
    const e = $$('#hstrokes i')[to]; e.className = 'bump'; toast((own ? 'Own goal! ' : '') + (own ? 'Point to ' + (rival && !to ? 'you' : n[to]) : n[to] + (rival && !to ? ' score!' : ' scores!')), c);
    if (won) boutOver(to); else { audio.play(rival && to ? 'oops' : 'star', to); if (rival) quip(to ? 'caught' : 'ouch'); }
  }
  function boutOver(w) {
    const won = !rival || !w, marbles = rival && won ? save.beat(rival.env) : [], g0 = game; if (won) { audio.play('win'); confetti(course.hole.x, course.hole.y); } else audio.play('oops'); if (rival) quip(w ? 'won' : 'lost');
    starTimers = [setTimeout(() => { if (game !== g0) return; const n = names(); $('#rstars').innerHTML = ''; $('#rhead').textContent = rival && !w ? 'You win!' : n[w] + ' wins!'; $('#rline').textContent = `${n[0]} ${game.scores[0]}, ${n[1]} ${game.scores[1]}`; $('#rnote').textContent = won ? (rival && MP.RIVALS.every(r => save.beaten(r.env)) ? 'That is every rival beaten. The playground is yours.' : '') : 'Tip: before you shoot, think where your marble will stop. Never leave it between their marble and the hole.'; prizes(marbles); $('#rnext').textContent = rival ? 'All rivals' : 'All arenas'; $('#result [data-do=courses]').hidden = false; show('result'); }, 2100)];
  }
  function prizes(list, types) { const nw = $('#rnew'); nw.innerHTML = ''; (types || []).forEach(t => { const e = document.createElement('div'); e.className = 'prize bag'; e.innerHTML = `<canvas></canvas><span>New in your marble bag!<b>${t.name}</b>${t.note}</span>`; nw.append(e); still(e.querySelector('canvas'), MP.dress(save.marble, t.id), t.r * 2.3); }); list.slice(types && types.length ? -1 : -2).forEach(d => { const e = document.createElement('div'); e.className = 'prize'; e.innerHTML = `<canvas></canvas><span>New marble!<b>${d.name}</b></span><button data-use="${d.id}">Use</button>`; nw.append(e); still(e.querySelector('canvas'), d); }); if (list.length) starTimers.push(setTimeout(() => audio.play('unlock'), 1400)); }
  function win() {
    wonAt = clock; audio.play('win'); quip('win'); const r = save.finish(course.n, game.strokes);
    confetti(course.hole.x, course.hole.y);
    const at = course.n; starTimers = [setTimeout(() => { if (mode === 'play' && course.n === at && game.state === 'won') result(r); }, 1500)];
  }
  function result(r) {
    const s = game.strokes, p = course.par, last = course.n === COURSES.length;
    $('#rhead').textContent = s === 1 ? 'One-shot wonder!' : s <= p - 2 ? 'What a show-off!' : s < p ? 'Under par!' : s === p ? 'Right on par!' : s <= p + 2 ? 'Nicely put away!' : 'Got there!';
    $('#rline').textContent = `${s} ${s === 1 ? 'stroke' : 'strokes'}, par ${p}` + (r.record ? '. New best!' : r.old ? `. Best ${Math.min(r.old, s)}` : '');
    $('#rnote').textContent = last && r.first ? 'That is all thirty courses. The marbles are very proud.' : r.stars === 3 ? '' : r.stars === 2 ? `Finish in ${p} or fewer for all 3 stars.` : `Finish in ${p + 2} or fewer for 2 stars, ${p} for 3.`;
    const box = $('#rstars'); box.innerHTML = STAR(0).repeat(3); box.setAttribute('role', 'img'); box.setAttribute('aria-label', r.stars + ' of 3 stars');
    for (let i = 0; i < r.stars; i++) starTimers.push(setTimeout(() => { if (screen !== 'result') return; box.children[i].outerHTML = STAR(1); audio.play('star', i); }, 260 + i * 330));
    prizes(r.marbles, r.types);
    $('#rnext').textContent = last ? 'All courses' : 'Next course'; $('#result [data-do=courses]').hidden = last; show('result');
  }
  function pause() { if (mode !== 'play' || screen || game.state === 'won') return; paused = true; aim = null; meter(0); $('#rerack').hidden = battle; $('#rerack').disabled = game.state !== 'aim'; $('#vol').value = Math.round(save.data.vol * 100); show('pause'); }
  function sound() { document.body.classList.toggle('muted', !save.data.on); audio.set(save.data.on, save.data.vol); }

  const DO = {
    play: () => begin(save.next || 1), courses: () => { if (mode === 'play') toTitle(); openCourses(); }, marbles: openMarbles, battles: openBattles, bag: () => { bagOpen = !bagOpen && ready(); bagView(); }, title: toTitle, pause, resume: () => { paused = false; show(null); }, restart: () => battle ? beginBattle(battle) : begin(course.n),
    rerack: () => { paused = false; show(null); if (game.rerack()) { shown = {}; toast('+1 stroke'); score(); audio.play('exit'); } }, sound: () => { save.data.on = !save.data.on; save.save(); sound(); }, next: () => battle ? (toTitle(), openBattles()) : course.n === COURSES.length ? DO.courses() : begin(course.n + 1)
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; audio.start();
    if (b.dataset.do) { DO[b.dataset.do](); audio.play('click'); }
    else if (b.dataset.type) useType(b.dataset.type);
    else if (b.dataset.course) { audio.play('click'); begin(+b.dataset.course); }
    else if (b.dataset.rival) { audio.play('click'); beginBattle(b.dataset.rival); }
    else if (b.dataset.marble) { save.pick(b.dataset.marble); audio.play('knock', .7); const y = $('#marbles').scrollTop; openMarbles(); $('#marbles').scrollTop = y; const s = $('#marbles .sel'); if (s) s.focus({ preventScroll: true, focusVisible: false }); }
    else if (b.dataset.use) { save.pick(b.dataset.use); audio.play('knock', .7); $$('[data-use]').forEach(x => { x.textContent = x === b ? 'Using' : 'Use'; }); }
  });
  $('#vol').addEventListener('input', e => { save.data.vol = e.target.value / 100; save.data.on = save.data.vol > 0; save.save(); sound(); }); $('#vol').addEventListener('change', () => audio.play('knock', .8));
  $('.sound .round').innerHTML = $('#hud [data-do=sound]').innerHTML;

  // ---------- Aiming ----------
  const LEAST = 12, reach = () => Math.max(105, Math.min(190, Math.min(W, H) * .33));
  function meter(p) { const i = $('#power i'); i.style.transform = `scaleX(${p})`; i.style.background = tint(p); $('#power').setAttribute('aria-valuenow', Math.round(p * 100)); }
  const tint = p => p < .5 ? '#3fa862' : p < .8 ? '#f0a51e' : '#e5484d';
  function pull() { // the current shot, from a drag or from the keys
    if (botShot) return botShot;
    if (keys) return { angle: keys.angle, power: keys.power };
    if (!aim) return null; const dx = aim.x0 - aim.x, dy = aim.y0 - aim.y, l = Math.hypot(dx, dy); if (l < LEAST) return null; const [x, y] = view.undir(dx, dy); return { angle: Math.atan2(y, x), power: Math.max(.03, Math.min(1, (l - LEAST) / (reach() - LEAST))) };
  }
  // A drag may start anywhere on the table, so a thumb never has to cover the marble
  cv.addEventListener('pointerdown', e => { audio.start(); if (aim && e.pointerId !== aim.id) { aim = null; meter(0); return; } if (!ready() || e.button) return; if (bagOpen) { bagOpen = false; bagView(); } keys = null; aim = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* a made-up pointer */ } $('#host').classList.add('gone'); hostTimer = 0; });
  cv.addEventListener('pointermove', e => { if (aim && e.pointerId === aim.id) { aim.x = e.clientX; aim.y = e.clientY; const p = pull(); meter(p ? p.power : 0); } });
  cv.addEventListener('pointerup', e => { if (!aim || e.pointerId !== aim.id) return; aim.x = e.clientX; aim.y = e.clientY; const p = pull(); aim = null; meter(0); if (p) shoot(p.angle, p.power); });
  cv.addEventListener('pointercancel', () => { aim = null; meter(0); }); cv.addEventListener('contextmenu', e => { e.preventDefault(); aim = null; meter(0); });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; audio.start(); const k = e.key.toLowerCase();
    if (k === 'm' && !e.repeat) return DO.sound();
    if (k === 'escape' || k === 'p') { if (e.repeat) return; if (aim || keys) { aim = keys = null; meter(0); if (k === 'escape') return; } if (screen === 'pause') DO.resume(); else if (!screen) pause(); else if (['courses', 'marbles', 'battles'].includes(screen)) toTitle(); return; }
    if (screen || mode !== 'play') return;
    if (k === 'b' && !e.repeat) return DO.bag();
    if (/^[1-4]$/.test(k)) return useType(MP.TYPES[k - 1].id);
    if (k === 'r' && !e.repeat) return DO.restart();
    if (k.startsWith('arrow')) { e.preventDefault(); heldKeys[k] = 1; heldKeys.fine = e.shiftKey; if (ready() && !keys) { aim = null; const s = game.shooter, t = game.target; keys = { angle: Math.atan2(t.y - s.y, t.x - s.x), power: .5 }; meter(.5); } }
    if (k === ' ' || k === 'enter') { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); if (keys && !e.repeat) shoot(keys.angle, keys.power); }
  });
  addEventListener('keyup', e => { delete heldKeys[e.key.toLowerCase()]; if (e.key === 'Shift') heldKeys.fine = false; });
  function holdKeys(dt) { if (!keys || !ready()) return; const f = heldKeys.fine ? .15 : 1, t = (heldKeys.arrowright ? 1 : 0) - (heldKeys.arrowleft ? 1 : 0), p = (heldKeys.arrowup ? 1 : 0) - (heldKeys.arrowdown ? 1 : 0); if (t || p) { keys.angle += t * dt * 1.300 * f; keys.power = Math.max(.05, Math.min(1, keys.power + p * dt * .55 * f)); meter(keys.power); } }

  // ---------- Drawing ----------
  function puff(x, y, c, n, v, s) { if (calm.matches) n /= 3; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (.3 + Math.random()); fx.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, life: .25 + Math.random() * .35, c, s: s * (.6 + Math.random() * .8) }); } }
  function drawFx(dt) {
    fx = fx.filter(p => (p.t += dt) < p.life); const s = view.s;
    for (const p of fx) { if (p.t < 0) continue; const k = p.t / p.life; if (!p.ring && !p.text) { const f = Math.exp(-dt * 3.2); p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= f; p.vy *= f; } const [x, y] = view.to(p.x, p.y); g.globalAlpha = 1 - k * k;
      if (p.text) { const z = Math.min(1, k * 7), f = 74 * s * (z < 1 ? z * 1.25 : 1.05), up = (50 + k * 60) * s; g.font = `900 ${f}px ui-rounded, "Trebuchet MS", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 16 * s; g.strokeStyle = '#231a3d'; g.strokeText(p.text, x, y - up); g.lineWidth = 7 * s; g.strokeStyle = '#fff6e2'; g.strokeText(p.text, x, y - up); g.fillStyle = p.c; g.fillText(p.text, x, y - up); }
      else if (p.ring) { g.strokeStyle = p.c; g.lineWidth = 3.500 * p.ring * s * (1 - k); art.oval(g, x, y, (12 + k * 46 * p.ring) * s); g.stroke(); } else if (p.conf !== undefined) { g.fillStyle = p.c; g.save(); g.translate(x, y); g.rotate(p.conf + p.t * 5); g.scale(1, Math.cos(p.t * 9 + p.conf)); g.fillRect(-p.s * s, -p.s * .6 * s, p.s * 2 * s, p.s * 1.200 * s); g.restore(); } else { g.fillStyle = p.c; art.oval(g, x, y, p.s * s * (1 - k * .6)); g.fill(); } }
    g.globalAlpha = 1;
  }
  function drawMarbles(world) {
    const s = view.s, list = [];
    world.marbles.forEach((m, i) => {
      const b = balls[i], q = shown[i]; if (m.state === 'tube') { shown[i] = null; return; }
      if (q && m.state === 'on') { const dx = m.x - q[0], dy = m.y - q[1]; if (dx * dx + dy * dy < 14400) { const [a, c] = view.dir(dx / m.r, dy / m.r); if (a || c) b.roll(a, c); } }
      shown[i] = [m.x, m.y]; let R = m.r * s, x = m.x, y = m.y, al = 1;
      if (m.state !== 'on') { const k = Math.min(1, (world.t - m.at) / (m.state === 'sunk' ? .32 : .4)); if (k >= 1) return; if (m.state === 'sunk') { const e = Math.min(1, k * 2.200); x += (course.hole.x - x) * e; y += (course.hole.y - y) * e; R *= 1 - k * .5; al = 1 - Math.max(0, k - .4) / .6; } else { R *= 1 - k * .7; al = 1 - k; } }
      const [X, Y] = view.to(x, y); list.push([b, X, Y, R, al, m]);
    });
    for (const [b, X, Y, R, al, m] of list) if (m.state === 'on') b.shadow(g, X, Y, R, al);
    for (const [b, X, Y, R, al] of list) b.draw(g, X, Y, R, al);
  }
  function drawAim() {
    const s = view.s, sh = game.shooter, [x, y] = view.to(sh.x, sh.y), p = pull();
    if (!p) { const k = .5 + .5 * Math.sin(clock * 4); g.strokeStyle = `rgba(255,255,255,${.5 + k * .45})`; g.lineWidth = 3.500 * s; art.oval(g, x, y, (sh.r + 9 + k * 5) * s); g.stroke(); if (demo) hand(x, y); return; }
    const sig = p.angle + '|' + p.power + '|' + (game.world.live.length ? clock : 0); if (!guide || guide.sig !== sig) guide = Object.assign(game.preview(p.angle, p.power, 460), { sig });
    const c = tint(p.power), dots = guide.pts.map(q => view.to(q[0], q[1])), d = view.dir(Math.cos(p.angle), Math.sin(p.angle));
    // Dotted path, evenly spaced and sliding forward
    const gap = 19 * s; let need = 30 * s + (clock * 40 * s) % gap; for (let i = 1, gone = 0; i < dots.length; i++) { const a = dots[i - 1], b = dots[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (l && need <= gone + l) { const k = (need - gone) / l; g.fillStyle = 'rgba(30,18,50,.55)'; art.oval(g, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 5.600 * s); g.fill(); g.fillStyle = '#fff'; art.oval(g, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 3.800 * s); g.fill(); need += gap; } gone += l; }
    const end = dots[dots.length - 1]; g.lineCap = g.lineJoin = 'round'; g.setLineDash([7 * s, 7 * s]); g.strokeStyle = '#fff'; g.lineWidth = 3 * s; art.oval(g, end[0], end[1], sh.r * s); g.stroke(); g.setLineDash([]);
    if (guide.push) { const q = guide.push, [a, b] = view.to(q.x, q.y), [u, v] = view.dir(q.dx, q.dy), l = (46 + Math.min(1, q.v / 1100) * 74) * s, tipx = a + u * l, tipy = b + v * l; for (const [w, k] of [[11, '#231a3d'], [6, '#ffd24a']]) { g.strokeStyle = k; g.lineWidth = w * s; g.beginPath(); g.moveTo(a + u * 28 * s, b + v * 28 * s); g.lineTo(tipx, tipy); g.moveTo(tipx - (u * 13 - v * 11) * s, tipy - (v * 13 + u * 11) * s); g.lineTo(tipx, tipy); g.lineTo(tipx - (u * 13 + v * 11) * s, tipy - (v * 13 - u * 11) * s); g.stroke(); } }
    // Pull-back band and power ring
    const L = (sh.r + 12 + p.power * 74) * s, bx = x - d[0] * L, by = y - d[1] * L; for (const [w, k] of [[13, '#231a3d'], [7.500, c]]) { g.strokeStyle = k; g.lineWidth = w * s; g.beginPath(); g.moveTo(x - d[0] * (sh.r + 5) * s, y - d[1] * (sh.r + 5) * s); g.lineTo(bx, by); g.stroke(); } g.fillStyle = '#231a3d'; art.oval(g, bx, by, 11 * s); g.fill(); g.fillStyle = c; art.oval(g, bx, by, 7.500 * s); g.fill();
    g.strokeStyle = 'rgba(35,26,61,.75)'; g.lineWidth = 11 * s; art.oval(g, x, y, (sh.r + 10) * s); g.stroke(); g.strokeStyle = c; g.lineWidth = 6.500 * s; g.beginPath(); g.arc(x, y, (sh.r + 10) * s, -Math.PI / 2, -Math.PI / 2 + TAU * p.power); g.stroke();
    // Percentage, beside the marble
    const f = Math.max(13 * D, 21 * s), side = d[0] > 0 ? 1 : -1, tx = Math.max(f * 2, Math.min(cv.width - f * 2, x + d[1] * side * -62 * s)), ty = y + d[0] * side * 62 * s, w = f * 2.900; g.font = `900 ${f}px ui-rounded, "Trebuchet MS", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; art.rr(g, tx - w / 2, ty - f * .78, w, f * 1.560, f); g.fillStyle = '#231a3d'; g.fill(); g.fillStyle = '#fff6e2'; g.fillText(Math.round(p.power * 100) + '%', tx, ty + f * .06);
  }
  function hand(x, y) { // shows the drag before the very first shot
    const s = view.s, k = (clock % 2.400) / 2.400, [dx, dy] = view.dir(-1, 0), pull = k < .2 ? 0 : k < .7 ? (k - .2) / .5 : 1, e = pull * pull * (3 - 2 * pull) * 120 * s, al = k < .1 ? k * 10 : k > .82 ? Math.max(0, (.95 - k) * 7.700) : 1, X = x + dx * e, Y = y + dy * e;
    g.globalAlpha = al; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 6 * s; g.setLineDash([1, 13 * s]); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); g.setLineDash([]);
    g.save(); g.translate(X, Y); g.scale(s * 1.250, s * 1.250); g.lineJoin = 'round'; const P = new Path2D('M-7 2a7 7 0 0 1 14 0V24l18 5q9 3 7 12l-4 21H-4L-20 40q-4-8 4-9l9 4z'); g.lineWidth = 5; g.strokeStyle = '#231a3d'; g.stroke(P); g.fillStyle = '#fff6e2'; g.fill(P); g.restore(); g.globalAlpha = 1;
  }
  function draw(dt) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(pics.base, 0, 0);
    if (mode === 'title') { drawMarbles(attract.world); return; }
    const w = game.world; g.setTransform(...view.m);
    for (const s of course.solids) { if (s.move) art.mover(g, view, s, w.t, course); else if ((s.mat === 'mushroom' || s.mat === 'tire') && clock - s.hitAt < .35) { const k = (clock - s.hitAt) / .35; g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.lineWidth = 7 * (1 - k); art.oval(g, s.x, s.y, s.r + 4 + k * 22); g.stroke(); } }
    g.setTransform(1, 0, 0, 1, 0, 0); if (battle) game.players.forEach((m, i) => { if (m.state !== 'on') return; const [x, y] = view.to(m.x, m.y); g.strokeStyle = TEAM[i]; g.lineWidth = 5 * view.s; art.oval(g, x, y, (m.r + 5) * view.s); g.stroke(); });
    drawMarbles(w); g.drawImage(pics.top, 0, 0);
    if (battle && game.state === 'aim' && !screen) { const m = game.shooter, [x, y] = view.to(m.x, m.y), s = view.s, b = y - (44 + (calm.matches ? 0 : 7 * Math.abs(Math.sin(clock * 4)))) * s; g.beginPath(); g.moveTo(x - 15 * s, b - 20 * s); g.lineTo(x + 15 * s, b - 20 * s); g.lineTo(x, b); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 9 * s; g.strokeStyle = '#fff6e2'; g.stroke(); g.fillStyle = TEAM[game.turn]; g.fill(); } // whose go it is
    // The flag fades when a marble is close, so it never hides the hole
    { const near = Math.min(...w.marbles.map(m => m.state === 'on' ? Math.hypot(m.x - course.hole.x, m.y - course.hole.y) : 999)); art.flag(g, view, course, clock, game.state === 'won' ? 1 : Math.max(.3, Math.min(1, (near - 40) / 130))); }
    if (ready() || (botShot && !screen)) drawAim(); drawFx(dt);
  }

  // ---------- Main loop ----------
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, Math.max(0, (now - prev) / 1000)); prev = now; if (!pics) return; clock += dt; tick(dt); draw(paused ? 0 : dt);
  }
  function tick(dt) {
    if (thumbs.length) thumb(thumbs.shift());
    if (spin) { spin.b.roll(dt * 1.200, dt * .5); spin.q.clearRect(0, 0, 200, 200); spin.b.shadow(spin.q, 92, 88, 66); spin.b.draw(spin.q, 92, 88, 66); }
    let fast = 0;
    if (mode === 'title') { const w = attract.world; for (spare += dt; spare >= STEP; spare -= STEP) w.step(); attract.next -= dt; if (attract.next < 0) { attract.next = 1.300 + Math.random(); const m = w.marbles[Math.random() * w.marbles.length | 0], o = w.marbles[Math.random() * w.marbles.length | 0]; if (m !== o && m.state === 'on' && o.state === 'on') w.shoot(m, Math.atan2(o.y - m.y, o.x - m.x) + (Math.random() - .5) * .1, .32 + Math.random() * .25); } }
    else if (!paused) {
      holdKeys(dt); if (battle) { rivalTurn(dt); if (game.state === 'toss') score(); } for (spare += dt; spare >= STEP; spare -= STEP) game.step();
      for (const m of game.world.marbles) if (m.state === 'on') fast = Math.max(fast, Math.hypot(m.vx, m.vy));
      if (hostTimer > 0 && (hostTimer -= dt) <= 0) $('#host').classList.add('gone');
    }
    audio.rolling(fast, course ? course.env : 'dirt');
  }
  let sizing = 0; addEventListener('resize', () => { cancelAnimationFrame(sizing); sizing = requestAnimationFrame(layout); });
  addEventListener('blur', () => { heldKeys = {}; aim = null; });
  document.addEventListener('visibilitychange', () => { audio.sleep(document.hidden); if (document.hidden) pause(); });

  sound(); toTitle(); requestAnimationFrame(t => { prev = t; frame(t); });
  MP.app = { get game() { return game; }, get view() { return view; }, get screen() { return screen; }, begin, beginBattle, shoot, tick, draw, D: () => D }; // for tools/ and the console
})();
