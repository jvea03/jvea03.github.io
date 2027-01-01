/* Monster Dominoes Pop: what you see and press. The rules are in engine.js. */
(() => {
  'use strict';
  const R = window.Rules, A = window.Art, S = window.Sound, { SIZE, EGG, THICK } = R;
  const $ = id => document.getElementById(id), rand = (a, b) => a + Math.random() * (b - a);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const NAMES = { classic: 'Classic', daily: 'Daily Puzzle', attack: 'Time Attack', teach: 'Tutorial' };

  /* ================= save =================  never rename the key or a goal id */
  const KEY = 'lga-monster-dominoes-pop';
  let save = {}; try { save = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  save = { g: {}, tops: {}, daily: null, opt: {}, taught: false, egg: false, thick: false, ...save };
  for (const m of ['classic', 'attack']) if (!Array.isArray(save.tops[m])) save.tops[m] = [];
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
  const GOALS = [
    ['combo', 'Two for one', 'Clear two groups with one domino'],
    ['match5', 'High five', 'Clear 5 monsters in one group'],
    ['match6', 'Monster mash', 'Clear 6 or more in one group'],
    ['combo3', 'Combo-saurus', 'Make 3 combos in one game'],
    ['bite200', 'Big bite', 'Score 200 or more with one domino'],
    ['clear', 'Clean plate', 'Empty the whole board'],
    ['classic1500', 'Table champion', 'Score 1,500 in Classic'],
    ['classic3500', 'Monster master', 'Score 3,500 in Classic'],
    ['attack1200', 'Fast fingers', 'Score 1,200 in Time Attack'],
    ['daily', 'Daily special', 'Finish a Daily Puzzle']
  ];
  function goal(id) {
    if (save.g[id]) return;
    save.g[id] = 1; keep(); if (window.LittleGuy) LittleGuy.saveStars('monster', Object.keys(save.g).length * 3); S.goal(); toast('Trophy: ' + GOALS.find(x => x[0] === id)[1] + '!  +3 arcade stars', 2600, true);
  }
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const num = n => n.toLocaleString('en-US');

  /* ================= state ================= */
  let screen = 'home', mode = 'classic', game = null, turn = 0, angle = 0, clock = 0, clockOn = false, day = '', lesson = 0;
  let ending = null, now = 0, shown = 0, openCard = null, started = 0, busyUntil = 0, crowded = false;
  let tiles = new Array(R.CELLS).fill(null);       // { kind, mon, link, born }
  let hand = [], dying = [], bits = [], words = [], babies = [];
  let ghost = null, input = 'mouse', press = null, ptr = null, hideTill = null;
  const paused = () => !!openCard;

  /* ================= monsters' little lives ================= */
  function mon(kind) {
    return { kind, t: rand(0, 50), seed: rand(0, 9), blink: 0, nextBlink: rand(.5, 4), wink: 0, lx: 0, ly: 0, tx: 0, ty: 0, look: rand(0, 2), mood: 'idle', want: null, till: 0, hop: 0, vy: 0, sq: 0, vs: 0, tilt: 0 };
  }
  function live(m, dt) {
    m.t += dt; m.nextBlink -= dt;
    if (m.nextBlink < 0) { m.blink = 1; if (m.nextBlink < -.12) { m.blink = 0; m.nextBlink = Math.random() < .2 ? .12 : rand(1.5, 5.5); m.wink = m.kind === 5 && Math.random() < .3 ? 1 : 0; if (m.wink) m.winkT = .3; } }
    if (m.wink) { m.winkT -= dt; if (m.winkT < 0) m.wink = 0; }
    m.look -= dt; if (m.look < 0) { m.look = rand(.6, 3.2) * (m.kind === 2 ? .5 : 1); m.tx = Math.random() < .35 ? 0 : rand(-1, 1); m.ty = Math.random() < .35 ? 0 : rand(-.8, .8); }
    const e = 1 - Math.exp(-dt * 12); m.lx += (m.tx - m.lx) * e; m.ly += (m.ty - m.ly) * e;
    if (m.hop > 0 || m.vy) { m.vy -= 620 * dt; m.hop += m.vy * dt; if (m.hop <= 0) { m.hop = 0; m.vs += Math.min(5, -m.vy * .022); m.vy = 0; } }
    m.vs += (-m.sq * 420 - m.vs * 15) * dt; m.sq = Math.max(-.3, Math.min(.3, m.sq + m.vs * dt));
    const breathe = Math.sin(m.t * (m.kind === 2 ? 5 : 2.4)) * .012; m.sq += breathe * dt * 8;
  }
  const jump = (m, v) => { if (!m.hop) { m.vy = v; m.hop = .01; } };
  const feel = (m, mood, secs) => { m.want = mood; m.till = now + secs; };
  const glance = (m, x, y, secs) => { const d = Math.hypot(x, y) || 1; m.tx = x / d; m.ty = y / d; m.look = secs || .3; };

  let gossip = 2;
  function moods(dt) {
    const lit = ghost && ghost.m ? new Set(ghost.m.groups.flatMap(g => g.cells)) : null;
    const gx = ghost ? ghost.c + (turn % 2 ? 0 : .5) : 0, gy = ghost ? ghost.r + (turn % 2 ? .5 : 0) : 0;
    tiles.forEach((q, i) => {
      if (!q) return; const m = q.mon, r = Math.floor(i / SIZE), c = i % SIZE; live(m, dt);
      if (ending) { if (now > ending.at + (r + c) * .06) { m.mood = ending.happy ? 'happy' : 'sleep'; if (ending.happy) jump(m, 190); } return; }
      if (m.till > now) { m.mood = m.want; return; }
      if (q.kind >= EGG) { m.mood = 'idle'; return; }
      if (lit && lit.has(i)) { m.mood = 'happy'; if (!m.hop && Math.random() < dt * 4) jump(m, 130); return; }
      const pal = R.near[i].find(n => tiles[n] && tiles[n].kind === q.kind);
      if (ghost && Math.hypot(gx - c, gy - r) < 2.6) glance(m, gx - c, gy - r);
      else if (pal !== undefined && m.look > .4) glance(m, pal % SIZE - c, Math.floor(pal / SIZE) - r, m.look);
      m.mood = crowded && (i * 7 + 3) % 4 ? 'worry' : pal !== undefined ? 'smile' : q.kind === 1 && Math.sin(m.t * .35 + m.seed) > .5 ? 'sleep' : 'idle';
    });
    gossip -= dt;                                     // now and then two neighbours notice each other
    if (gossip < 0 && !ending) {
      gossip = rand(1.2, 3); const list = tiles.map((q, i) => i).filter(i => tiles[i] && tiles[i].kind < EGG);
      if (list.length) {
        const i = list[Math.floor(Math.random() * list.length)], a = tiles[i].mon, n = R.near[i].find(x => tiles[x] && tiles[x].kind < EGG);
        if (n !== undefined) { const b = tiles[n].mon, dx = n % SIZE - i % SIZE, dy = Math.floor(n / SIZE) - Math.floor(i / SIZE); glance(a, dx, dy, 1.5); glance(b, -dx, -dy, 1.5); feel(a, Math.random() < .5 ? 'happy' : 'smile', 1.1); feel(b, b.kind === 4 ? 'wow' : b.kind === 3 ? 'idle' : 'smile', 1.3); jump(a, 120); }
        else feel(a, Math.random() < .5 ? 'smile' : 'happy', 1);
      }
    }
    for (const p of hand) for (const m of p.mons) { live(m, dt); m.mood = m.till > now ? m.want : p === hand[0] && ghost && ghost.m && ghost.m.groups.length ? 'happy' : 'smile'; }
  }

  /* ================= layout ================= */
  const stage = $('stage'), X = stage.getContext('2d'), soft = document.createElement('canvas'), SX = soft.getContext('2d');
  let last = 0, dpr = 1, bx = 0, by = 0, cell = 40, W = 0, H = 0; const spots = {};
  function layout() {
    dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    stage.width = Math.round(W * dpr); stage.height = Math.round(H * dpr);
    if (screen === 'home') {
      const t = $('title'), w = t.clientWidth; if (w) { t.width = Math.round(w * dpr); t.height = Math.round(w * .52 * dpr); const g = t.getContext('2d'); g.scale(dpr, dpr); A.title(g, w, { t: 1, mood: 'happy' }); }
      spots.title = t.getBoundingClientRect(); spots.cast = $('cast').getBoundingClientRect();
    } else {
      const b = $('board').getBoundingClientRect(), pad = Math.max(13, b.width * .047); cell = (b.width - pad * 2) / SIZE; bx = b.left + pad; by = b.top + pad;
      const w = $('wood'); w.width = Math.round(b.width * dpr); w.height = Math.round(b.width * dpr); const g = w.getContext('2d'); g.scale(dpr, dpr); A.board(g, b.width, pad, cell);
      for (const id of ['cur', 'n1', 'n2']) spots[id] = $(id).getBoundingClientRect();
      stamps = new Map(); soft.width = soft.height = Math.ceil(cell * 2.5 * dpr);
    }
    if (last) step(0);                       // resizing wipes the canvas, so draw again at once
  }
  addEventListener('resize', layout); if (window.ResizeObserver) new ResizeObserver(layout).observe($('play'));
  // Tiles never change, so each kind is drawn once and then copied: much lighter on old phones.
  let stamps = new Map();
  function stamp(x, y, dx, dy, a, b, back) {
    const key = back ? 'back' + dx + dy : a + '.' + b + '.' + dx + dy; let c = stamps.get(key);
    if (!c) { c = document.createElement('canvas'); c.width = Math.ceil(cell * (1.1 + dx) * dpr); c.height = Math.ceil(cell * (1.1 + dy) * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr); g.lineCap = g.lineJoin = 'round'; A.tile(g, cell * .55, cell * .55, cell, dx, dy, [a, b], { back }); stamps.set(key, c); }
    X.drawImage(c, x - cell * .55, y - cell * .55, c.width / dpr, c.height / dpr);
  }
  const px = c => bx + (c + .5) * cell, py = r => by + (r + .5) * cell;

  /* ================= starting and ending ================= */
  const LESSONS = [
    { say: '<b>Three matching monsters vanish.</b> Put the green half of your domino next to the two green Blorps.', cells: [[3, 2, 1], [3, 3, 1], [5, 5, 4]], piece: [1, 2], need: 1, mark: [[3, 4], [3, 1]] },
    { say: () => '<b>This one has to stand up.</b> ' + (input === 'touch' ? 'Tap the domino to turn it' : input === 'keys' ? 'Press Space to turn it' : 'Right-click or press Turn') + ', then slot pink into the gap.', cells: [[3, 2, 5], [3, 4, 5], [2, 3, 3], [4, 2, 2], [4, 4, 1], [2, 2, 4], [2, 4, 1]], piece: [5, 4], need: 1, mark: [[3, 3], [4, 3]] },
    { say: '<b>Now the big one.</b> Clear orange and purple with the same domino. Two groups at once pay double!', cells: [[3, 1, 2], [3, 2, 2], [3, 5, 3], [2, 4, 3], [5, 5, 1], [1, 1, 4]], piece: [2, 3], need: 2, mark: [[3, 3], [3, 4]] }
  ];
  function reset() {
    tiles = new Array(R.CELLS).fill(null); dying = []; bits = []; words = []; babies = []; hand = []; ghost = null; ptr = null; hideTill = null; press = null; ending = null; turn = 0; angle = 0; shown = 0; crowded = false;
    game.cells.forEach((k, i) => { if (k) tiles[i] = { kind: k, mon: mon(k), link: -1, born: now }; });
    for (let i = 0; i < 3; i++) deal();
  }
  function start(m) {
    if (m === 'classic' && !save.taught) m = 'teach';
    mode = m; show('play'); S.wake(); S.quiet(false); close();
    if (m === 'teach') { lesson = 0; teach(); return; }
    day = today();
    game = new R.Game(m === 'daily' ? R.hash('monster dominoes ' + day) : Math.floor(Math.random() * 4294967296));
    clock = R.ATTACK_SECONDS; clockOn = false; started = now; reset(); $('tip').hidden = true; hud(); layout();
    if (m === 'attack') toast('The clock starts when you place your first domino', 2600);
  }
  function teach() {
    const L = LESSONS[lesson], cells = new Array(R.CELLS).fill(0); for (const [r, c, k] of L.cells) cells[r * SIZE + c] = k;
    game = new R.Game(1, cells, [L.piece, [3, 1], [4, 5], [2, 1]]); reset(); tip(); hud(); layout();
  }
  function tip() { const L = LESSONS[lesson]; $('tip').hidden = false; $('tip').firstElementChild.innerHTML = typeof L.say === 'function' ? L.say() : L.say; }
  function taught() { save.taught = true; keep(); start('classic'); toast('You are ready. This is a real game now!', 2600); }
  function deal() { const k = game.next(hand.length); hand.push({ kinds: k, mons: k.map(mon), x: null, y: null, s: 0 }); }

  function record() {                     // also called when a game is left early, so no score is lost
    if (!game || game.logged || mode === 'teach' || !game.stats.placed) return {};
    game.logged = true; const out = {};
    if (mode === 'daily') {
      if (!save.daily || save.daily.date !== day) { save.daily = { date: day, first: game.score, best: game.score }; out.first = true; }
      else if (game.score > save.daily.best) { save.daily.best = game.score; out.best = true; }
    } else if (game.score) {
      const t = save.tops[mode]; out.best = !t.length || game.score > t[0]; t.push(game.score); t.sort((a, b) => b - a); t.length = Math.min(5, t.length);
    }
    keep(); return out;
  }
  function finish(why) {
    if (ending) return; ending = { at: now + (why === 'time' ? .1 : .7), happy: why === 'time', why, card: now + 2.6 }; ghost = null; press = null; S.quiet(true);
    setTimeout(() => why === 'time' ? S.done() : S.over(), why === 'time' ? 0 : 600);
    if (mode === 'daily') goal('daily');
    ending.log = record(); hud();
  }
  function results() {
    const s = game.stats, log = ending.log; ending.card = Infinity;
    $('t-over').textContent = ending.why === 'time' ? 'Time!' : 'Bedtime!';
    $('o-why').textContent = ending.why === 'time' ? 'Three minutes, all used up.' : 'No room left for this domino.';
    $('o-score').textContent = num(game.score); $('o-new').hidden = !(log.best || log.first);
    $('o-new').textContent = log.first ? 'First try today' : mode === 'daily' ? 'Best today!' : 'New high score!';
    const rows = [['Dominoes placed', s.placed], ['Combos', s.combos], ['Biggest group', s.biggest || 'None'], ['Best domino', num(s.bestMove)]];
    if (s.eggs) rows.push(['Eggs cracked', s.eggs]);
    if (mode === 'daily') rows.push(['First try today', num(save.daily.first)], ['Best today', num(save.daily.best)]); else rows.push(['High score', num(save.tops[mode][0] || 0)]);
    $('o-stats').innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); open('over');
  }

  /* ================= the domino in hand ================= */
  function cornerFrom(x, y) { const u = (x - bx) / cell, v = (y - by) / cell; return turn % 2 ? [v - 1, u - .5] : [v - .5, u - 1]; }   // exact spot, in squares
  function aim(x, y) {
    const [fr, fc] = cornerFrom(x, y), maxR = SIZE - (turn % 2 ? 2 : 1), maxC = SIZE - (turn % 2 ? 1 : 2);
    if (fr < -1.3 || fc < -1.3 || fr > maxR + 1.3 || fc > maxC + 1.3) return setGhost(null);
    const r = Math.max(0, Math.min(maxR, Math.round(fr))), c = Math.max(0, Math.min(maxC, Math.round(fc)));
    const near = R.fits(game.cells, r, c, turn) ? [r, c] : closest(fr, fc, .95); setGhost(...(near || [r, c]));
  }
  function closest(fr, fc, reach) {
    let best = null, d0 = reach; for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) { const d = Math.hypot(r - fr, c - fc); if (d < d0 && R.fits(game.cells, r, c, turn)) { d0 = d; best = [r, c]; } } return best;
  }
  function setGhost(r, c) {
    if (r === null || r === undefined) { ghost = null; button(); return; }
    if (ghost && ghost.r === r && ghost.c === c && ghost.turn === turn && ghost.no === game.turnNo) return;
    ghost = { r, c, turn, no: game.turnNo, m: game.look(r, c, turn), x: ghost ? ghost.x : null, y: ghost ? ghost.y : null }; button();
  }
  const button = () => { $('placebtn').disabled = !(ghost && ghost.m) || !!ending; };
  function rotate() {
    if (ending || !game) return; turn = (turn + 1) % 4; angle++; S.turn(); for (const m of hand[0].mons) m.vs += 1.6;
    if (press && press.lift !== undefined && ptr) aim(ptr.x, ptr.y - press.lift);
    else if (input === 'mouse' && ptr && ptr.on && !hideTill) aim(ptr.x, ptr.y);
    else if (ghost) { const r = Math.min(ghost.r, SIZE - (turn % 2 ? 2 : 1)), c = Math.min(ghost.c, SIZE - (turn % 2 ? 1 : 2)), n = R.fits(game.cells, r, c, turn) ? [r, c] : closest(r, c, 1.5); setGhost(...(n || [r, c])); }
  }
  function nope(text) { S.no(); if (hand[0]) for (const m of hand[0].mons) { feel(m, 'worry', .7); m.vs += 2; } if (ghost) ghost.shake = now; if (text) toast(text, 1700); }

  function place() {
    if (ending || paused() || !ghost || now < busyUntil) return;
    if (!ghost.m) return nope();
    if (mode === 'teach' && ghost.m.groups.length < LESSONS[lesson].need) return nope(ghost.m.groups.length ? 'So close! Match both halves at once' : 'Not there. Try the glowing squares');
    const piece = game.piece, at = ghost, before = game.cells.slice(), m = game.place(at.r, at.c, at.turn), p = hand.shift();
    busyUntil = now + .16; clockOn = mode === 'attack'; S.place(); deal();
    m.at.forEach((s, i) => { tiles[s] = { kind: piece[i], mon: p.mons[i], link: m.at[1 - i], born: now }; p.mons[i].vs += 3.5; });
    const near = new Set(m.at.flatMap(s => R.near[s]));
    for (const n of near) if (tiles[n]) { tiles[n].mon.vs += 1.4; if (Math.random() < .5) jump(tiles[n].mon, 80); }
    // clearing: the rules are already settled, this is only the show
    let order = 0; const base = .16;
    m.groups.forEach((g, gi) => {
      let sx = 0, sy = 0; const from = m.at.find(s => g.cells.includes(s));
      const list = g.cells.slice().sort((a, b) => far(a, from) - far(b, from));
      for (const s of list) {
        const wait = base + gi * .2 + order * .045, q = tiles[s]; sx += s % SIZE; sy += Math.floor(s / SIZE); feel(q.mon, 'happy', 3); q.mon.hop = 0;
        dying.push({ s, kind: q.kind, mon: q.mon, wait, t: 0 }); S.pop(order, q.kind, wait + .12); order++; lift(s);
      }
      for (const n of new Set(list.flatMap(s => R.near[s]))) if (tiles[n] && !g.cells.includes(n)) { glance(tiles[n].mon, 0, -1, .8); feel(tiles[n].mon, 'wow', .9 + Math.random() * .3); }
      words.push({ text: '+' + num(g.points * m.mult), x: sx / list.length, y: sy / list.length, wait: base + gi * .2 + .2, t: 0, size: .62 + Math.min(.5, list.length * .05), col: A.KIND[g.kind].pale });
    });
    for (const s of m.eggs) { const q = tiles[s]; dying.push({ s, kind: EGG, mon: q.mon, wait: .5, t: 0 }); lift(s); words.push({ text: '+' + R.EGG_POINTS, x: s % SIZE, y: Math.floor(s / SIZE), wait: .62, t: 0, size: .42, col: '#fff' }); }
    for (const s of m.chips) { tiles[s].kind = EGG; tiles[s].mon.vs += 4; setTimeout(() => burst(s % SIZE, Math.floor(s / SIZE), ['#ff9d2e', '#5c6488'], 9), 480); }
    if (m.eggs.length || m.chips.length) S.crack(.5);
    if (m.groups.length > 1) { words.push({ text: 'COMBO ×' + m.mult + '!', x: 3, y: at.r > 2 ? .9 : 5.1, wait: .3, t: 0, size: .74, col: '#ffd23f', boom: 1 }); S.combo(.28); tiles.forEach(q => { if (q && q.kind < EGG) { feel(q.mon, 'happy', 1.6); jump(q.mon, rand(120, 200)); } }); }
    if (m.cleared) { words.push({ text: 'CLEAN PLATE! +' + m.bonus, x: 3, y: 3, wait: .75, t: 0, size: .68, col: '#8ff07e', boom: 1, long: 1 }); S.clear(.7); for (let i = 0; i < 6; i++) setTimeout(() => burst(rand(0, 6), rand(0, 6), A.KIND.slice(1).map(k => k.body), 14), 700 + i * 110); }
    if (!m.groups.length) S.voice(piece[Math.random() < .5 ? 0 : 1] % 6, .07);

    if (input === 'keys' && !game.over) { const n = closest(at.r, at.c, 20); if (n) setGhost(...n); else setGhost(at.r, at.c); }
    else { setGhost(null); hideTill = ptr ? { x: ptr.x, y: ptr.y } : null; }
    hud(); score(m);
    if (mode === 'teach') { ending = { at: Infinity, card: Infinity }; setTimeout(() => { if (mode !== 'teach' || screen !== 'play') return; lesson++; if (lesson < LESSONS.length) teach(); else taught(); }, 1700); return; }
    if (game.over) return finish('full');
    eggNews();
  }
  const far = (a, b) => Math.abs(a % SIZE - b % SIZE) + Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE));
  function lift(s) { const q = tiles[s]; if (q && q.link >= 0 && tiles[q.link]) tiles[q.link].link = -1; tiles[s] = null; }
  function score(m) {
    if (mode === 'teach') return;
    if (m.groups.length > 1) goal('combo');
    if (game.stats.biggest >= 5) goal('match5'); if (game.stats.biggest >= 6) goal('match6');
    if (game.stats.combos >= 3) goal('combo3'); if (m.points >= 200) goal('bite200'); if (m.cleared) goal('clear');
    if (mode === 'classic') { if (game.score >= 1500) goal('classic1500'); if (game.score >= 3500) goal('classic3500'); }
    if (mode === 'attack' && game.score >= 1200) goal('attack1200');
  }
  function eggNews() {
    if (game.next(2).includes(EGG) && game.turnNo + 2 === R.TUNE.EGG_FROM) toast('Look out, a stone egg is coming up next!', 2600);
    if (game.piece.includes(EGG) && !save.egg) { save.egg = true; keep(); toast('Stone eggs never match. Clear monsters right beside one to crack it.', 5200); }
    if (game.piece.includes(THICK) && !save.thick) { save.thick = true; keep(); toast('A thick egg! This one takes two cracks.', 4200); }
  }

  /* ================= words round the edge ================= */
  function hud() {
    let room = 0; for (let t = 0; t < 2; t++) for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (R.fits(game.cells, r, c, t)) room++;
    crowded = room < 9 && mode !== 'teach';
    $('modename').textContent = NAMES[mode]; $('clock').hidden = mode !== 'attack';
    const top = mode === 'daily' ? (save.daily && save.daily.date === day ? save.daily.best : 0) : mode === 'teach' ? 0 : save.tops[mode][0] || 0;
    $('best').textContent = mode === 'teach' ? 'Practice' : (mode === 'daily' ? 'Best today ' : 'Best ') + num(Math.max(top, game.score)); time();
  }
  let lastTime = '';
  function time() {
    const s = Math.ceil(clock), text = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (text === lastTime) return; lastTime = text;
    $('time').textContent = text; const hurry = mode === 'attack' && s <= 10 && s > 0; $('clock').classList.toggle('hurry', hurry); if (hurry && clockOn && !ending) S.tick();
  }
  let toastT = 0;
  const waiting = [];
  function toast(text, ms, gold) { waiting.push([text, ms, gold]); if (waiting.length === 1) nextToast(); }
  function nextToast() {
    const t = $('toast'); if (!waiting.length) return t.classList.remove('on');
    const [text, ms, gold] = waiting[0]; t.textContent = text; t.className = gold ? 'gold on' : 'on'; clearTimeout(toastT);
    toastT = setTimeout(() => { t.classList.remove('on'); setTimeout(() => { waiting.shift(); nextToast(); }, 260); }, waiting.length > 1 ? Math.min(ms, 1800) : ms);
  }
  function hush() { waiting.length = 0; clearTimeout(toastT); $('toast').classList.remove('on'); }

  /* ================= cards and menus ================= */
  let under = null, back = null;
  function open(id) { if (openCard) { under = openCard === 'pause' ? 'pause' : null; $(openCard).hidden = true; } else back = document.activeElement; openCard = id; $(id).hidden = false; $(id).scrollTop = 0; press = null; labels(); const b = $(id).querySelector('.btn'); if (b && (input === 'keys' || id === 'over')) b.focus({ preventScroll: true }); }
  function close() { if (!openCard) return; $(openCard).hidden = true; openCard = null; if (under) { const u = under; under = null; open(u); } else if (back && back.focus && screen === 'home') back.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur(); }
  function pause() { if (screen === 'play' && !openCard && !ending) { setGhost(null); open('pause'); } }
  function show(s) { screen = s; $('home').hidden = s !== 'home'; $('play').hidden = s !== 'play'; $('bubble').hidden = true; }
  function home() { record(); under = null; close(); hush(); show('home'); S.quiet(false); $('tip').hidden = true; bests(); layout(); }
  function bests() {
    const t = save.tops; $('b-classic').textContent = t.classic.length ? 'Best\n' + num(t.classic[0]) : ''; $('b-attack').textContent = t.attack.length ? 'Best\n' + num(t.attack[0]) : '';
    $('b-daily').textContent = save.daily && save.daily.date === today() ? 'Best today\n' + num(save.daily.best) : 'New\ntoday';
  }
  function labels() {
    for (const b of document.querySelectorAll('[data-do=sfx]')) b.textContent = 'Sound effects: ' + (S.on.sfx ? 'on' : 'off');
    for (const b of document.querySelectorAll('[data-do=music]')) b.textContent = 'Music: ' + (S.on.music ? 'on' : 'off');
    const off = !S.on.sfx && !S.on.music; $('mutebtn').classList.toggle('muted', off); $('mutebtn').setAttribute('aria-label', off ? 'Unmute' : 'Mute');
  }
  function sound(k, v) { S.set(k, v); save.opt[k] = v; keep(); labels(); }
  function mute() { const v = !S.on.sfx && !S.on.music; sound('sfx', v); sound('music', v); }
  function goals() {
    const n = GOALS.filter(g => save.g[g[0]]).length; $('goalcount').textContent = `${n} of 10 trophies. Each one is worth 3 arcade stars.`;
    $('goallist').innerHTML = GOALS.map(([id, name, how]) => `<li class="${save.g[id] ? 'got' : ''}"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 4h14v8q0 7-7 8-7-1-7-8zM9 7H4q0 7 6 8M23 7h5q0 7-6 8M14 20h4v4h4v4H10v-4h4z"/></svg><div><b>${name}</b><small>${how}</small></div><span>${save.g[id] ? 'Done' : ''}</span></li>`).join('');
    $('tops').innerHTML = ['classic', 'attack'].map(m => `<div><b>${NAMES[m]}</b><ol>${save.tops[m].map(s => `<li>${num(s)}</li>`).join('')}</ol></div>`).join(''); open('goals');
  }
  const DO = {
    resume: close, restart() { record(); under = null; close(); hush(); start(mode); }, home, close, how() { open('how'); },
    teach() { record(); under = null; close(); hush(); start('teach'); }, sfx() { sound('sfx', !S.on.sfx); }, music() { sound('music', !S.on.music); }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; S.wake(); if (b.id !== 'cur' && b.id !== 'turnbtn' && b.id !== 'placebtn') S.button();
    if (b.dataset.do) DO[b.dataset.do](); if (b.dataset.mode) { hush(); start(b.dataset.mode); }
    if (!openCard && screen === 'play' && e.detail) b.blur();                      // so Space and Enter go to the board
  });
  $('pausebtn').onclick = pause; $('mutebtn').onclick = mute; $('h-how').onclick = () => open('how'); $('h-goals').onclick = goals; $('h-sound').onclick = () => open('sound'); $('skip').onclick = taught;
  $('turnbtn').onclick = rotate; $('placebtn').onclick = place;
  for (const v of document.querySelectorAll('.veil')) v.addEventListener('pointerdown', e => { if (e.target === v && v.id !== 'over') close(); });

  /* ================= mouse and touch ================= */
  const boardEl = $('board'), curEl = $('cur');
  function device(e) { const k = e.pointerType === 'mouse' ? 'mouse' : 'touch'; if (k !== input) { input = k; document.body.classList.toggle('keyboardish', k !== 'touch'); if (mode === 'teach' && screen === 'play' && !ending) tip(); } }
  const live2 = () => game && !ending && !paused();
  boardEl.addEventListener('pointerdown', e => {
    if (!live2()) return; S.wake(); device(e); e.preventDefault(); if (document.activeElement) document.activeElement.blur();
    if (e.button === 2) { ptr = { x: e.clientX, y: e.clientY, on: true }; rotate(); return; }
    if (e.button || press) return;
    const u = Math.floor((e.clientX - bx) / cell), v = Math.floor((e.clientY - by) / cell), s = ghost && R.squares(ghost.r, ghost.c, turn);
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, onGhost: !!s && u >= 0 && u < SIZE && s.includes(v * SIZE + u) };
    try { boardEl.setPointerCapture(e.pointerId); } catch (x) {}
    ptr = { x: e.clientX, y: e.clientY, on: true };
    if (input === 'touch' ? !press.onGhost : true) { hideTill = null; aim(e.clientX, e.clientY); }
  });
  boardEl.addEventListener('pointermove', e => {
    if (!live2() || (press && press.id !== e.pointerId)) return; if (e.pointerType !== 'mouse' && !press) return; device(e); ptr = { x: e.clientX, y: e.clientY, on: true };
    if (press && !press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 9) { if (input === 'touch') return; } else if (press) press.moved = true;
    if (hideTill) { if (Math.hypot(e.clientX - hideTill.x, e.clientY - hideTill.y) < 7) return; hideTill = null; }
    aim(e.clientX, e.clientY);
  });
  boardEl.addEventListener('pointerup', e => {
    if (!press || press.id !== e.pointerId) return; const p = press; press = null; if (!live2()) return;
    if (input === 'mouse' ? !!ghost : p.onGhost && !p.moved) place(); else if (ghost && ghost.m) S.move();
  });
  boardEl.addEventListener('pointercancel', () => { press = null; });
  boardEl.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !press) { if (ptr) ptr.on = false; if (input === 'mouse') setGhost(null); } });
  addEventListener('contextmenu', e => { if (screen === 'play' && !paused()) e.preventDefault(); });
  let wheelT = 0; boardEl.addEventListener('wheel', e => { e.preventDefault(); if (live2() && performance.now() - wheelT > 170) { wheelT = performance.now(); rotate(); } }, { passive: false });
  // the domino itself: tap to turn, or drag it over and let go
  curEl.addEventListener('pointerdown', e => { if (!live2() || e.button || press) return; S.wake(); device(e); e.preventDefault(); press = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, tray: true }; try { curEl.setPointerCapture(e.pointerId); } catch (x) {} });
  curEl.addEventListener('pointermove', e => {
    if (!press || press.id !== e.pointerId || !live2()) return; if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 10) return;
    press.moved = true; press.lift = input === 'touch' ? cell * 1.1 : 0; ptr = { x: e.clientX, y: e.clientY, on: false }; aim(e.clientX, e.clientY - press.lift);
  });
  curEl.addEventListener('pointerup', e => { if (!press || press.id !== e.pointerId) return; const p = press; press = null; if (!live2()) return; if (!p.moved) rotate(); else if (ghost) { if (ghost.m) place(); else { nope(); setGhost(null); } } });
  curEl.addEventListener('pointercancel', () => { press = null; setGhost(null); });
  curEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); } });

  /* ================= keys ================= */
  const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key; S.wake();
    if (k === 'm' || k === 'M') { if (!e.repeat) mute(); return; }
    if (openCard || screen === 'home') {
      if (k === 'Escape' && openCard && openCard !== 'over') { close(); return; } if ((k === 'p' || k === 'P') && openCard === 'pause') { close(); return; }
      if (ARROWS[k]) { const list = [...(openCard ? $(openCard) : $('home')).querySelectorAll('button,a')].filter(b => b.offsetParent), i = list.indexOf(document.activeElement), d = ARROWS[k][0] + ARROWS[k][1]; input = 'keys'; e.preventDefault(); if (list.length) list[i < 0 ? (openCard ? 0 : 1) : (i + d + list.length) % list.length].focus(); }
      return;
    }
    if (k === 'Escape' || k === 'p' || k === 'P') { e.preventDefault(); pause(); return; }
    if (!live2()) return;
    const f = document.activeElement; if ((k === 'Enter' || k === ' ') && f && f.tagName === 'BUTTON' && f.id !== 'cur') return;
    if (ARROWS[k] || k === 'Enter' || k === ' ') { e.preventDefault(); if (input !== 'keys') { input = 'keys'; document.body.classList.add('keyboardish'); if (mode === 'teach') tip(); } }
    if (ARROWS[k]) {
      if (!ghost) { const n = closest(3, 2.6, 20); setGhost(...(n || [3, 3])); if (!n) nudge(); }
      else { const r = Math.max(0, Math.min(SIZE - (turn % 2 ? 2 : 1), ghost.r + ARROWS[k][0])), c = Math.max(0, Math.min(SIZE - (turn % 2 ? 1 : 2), ghost.c + ARROWS[k][1])); setGhost(r, c); S.move(); }
    } else if (k === ' ' || k === 'r' || k === 'R') { if (!e.repeat) rotate(); } else if (k === 'Enter' && !e.repeat) { if (ghost) place(); else { const n = closest(3, 2.6, 20); setGhost(...(n || [3, 3])); } }
  });
  const nudge = () => toast('It only fits the other way round. Turn it!', 2000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); S.sleep(); } else S.wake(); });
  addEventListener('pagehide', () => record());

  /* ================= particles ================= */
  function burst(c, r, cols, n) {
    if (calm.matches) n = Math.ceil(n / 4);
    for (let i = 0; i < n && bits.length < 320; i++) { const a = rand(0, Math.PI * 2), v = rand(1.5, 6.5); bits.push({ x: c, y: r, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2.5, t: 0, life: rand(.45, .95), s: rand(.05, .13), col: cols[i % cols.length], star: i % 3 === 0, a: rand(0, 6), va: rand(-9, 9) }); }
  }
  function star(g, x, y, r, a) { g.beginPath(); for (let i = 0; i < 10; i++) { const q = a + i * Math.PI / 5, d = i % 2 ? r * .48 : r; g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); } g.closePath(); }

  /* ================= drawing ================= */
  const quarter = Math.PI / 2;
  function domino(g, x, y, s, p, turns, a) {
    const still = Math.abs(a - turns) < .02, q = (still ? turns : a) * quarter, cx = Math.cos(q), sy = Math.sin(q), h = s / 2;
    if (still) { const dx = Math.round(cx), dy = Math.round(sy); A.tile(g, x - dx * h, y - dy * h, s, dx, dy, p.kinds); }
    else { g.save(); g.translate(x, y); g.rotate(q); A.tile(g, -h, 0, s, 1, 0, p.kinds); g.restore(); }
    A.monster(g, p.kinds[0], x - cx * h, y - sy * h - s * .03, s * .86, p.mons[0]); A.monster(g, p.kinds[1], x + cx * h, y + sy * h - s * .03, s * .86, p.mons[1]);
  }
  let turnShown = 0;
  function drawHand(dt) {
    turnShown += (angle - turnShown) * (1 - Math.exp(-dt * 20)); if (Math.abs(angle - turnShown) < .01) turnShown = angle;
    for (let i = hand.length - 1; i >= 0; i--) {
      const p = hand[i], b = spots[['cur', 'n1', 'n2'][i]]; if (!b) continue; const s = i ? Math.min(b.width / 2.15, b.height / 1.12, 62) : Math.min(b.width / 2.1, b.height / 2.1, cell * 1.15), x = b.left + b.width / 2, y = b.top + b.height / 2;
      if (p.x === null) { p.x = x; p.y = y; p.s = 0; } const e = 1 - Math.exp(-dt * 13); p.x += (x - p.x) * e; p.y += (y - p.y) * e; p.s += (s - p.s) * e;
      if (p.s < 3) continue; const held = !i && press && press.tray && press.moved && ghost;
      if (held) X.globalAlpha = .35; domino(X, p.x, p.y, p.s, p, i ? 0 : angle, i ? 0 : turnShown); X.globalAlpha = 1;
    }
  }
  function drawBoard(dt) {
    const hidden = openCard === 'pause' || under === 'pause';                          // no planning while the clock is stopped
    // dominoes first, then the monsters, so nobody is cut off by a neighbour's tile
    tiles.forEach((q, i) => {
      if (!q) return; if (q.link >= 0 && q.link < i) return; const c = i % SIZE, r = Math.floor(i / SIZE), j = q.link, d = j < 0 ? 0 : j - i, dx = d === 1 ? 1 : 0, dy = d > 1 ? 1 : 0;
      const a = Math.min(1, (now - q.born) / .16), z = 1 + (1 - a) * (1 - a) * .28, x = px(c), y = py(r), mx = x + dx * cell / 2, my = y + dy * cell / 2;
      X.save(); X.translate(mx, my - (1 - a) * cell * .2); X.scale(z, z); X.translate(-mx, -my); stamp(x, y, dx, dy, q.kind, j < 0 ? 0 : tiles[j].kind, hidden && mode === 'attack'); X.restore();
    });
    if (mode === 'teach' && !ending) { X.setLineDash([cell * .14, cell * .1]); X.lineDashOffset = -now * 20; for (const [r, c] of LESSONS[lesson].mark) { A.box(X, px(c) - cell * .42, py(r) - cell * .42, cell * .84, cell * .84, cell * .18); X.fillStyle = `rgba(255,240,120,${.22 + Math.sin(now * 5) * .12})`; X.fill(); X.strokeStyle = '#fff36b'; X.lineWidth = Math.max(2, cell * .05); X.stroke(); } X.setLineDash([]); }
    const m = ghost && ghost.m;
    if (m) for (const g of m.groups) for (const s of g.cells) glow(s, A.KIND[g.kind].body);
    if (m) for (const s of [...m.eggs, ...m.chips]) glow(s, '#ff9d2e');
    if (!(hidden && mode === 'attack')) tiles.forEach((q, i) => { if (!q) return; const a = Math.min(1, (now - q.born) / .16); A.monster(X, q.kind, px(i % SIZE), py(Math.floor(i / SIZE)) - cell * .03 - (1 - a) * cell * .2, cell * .86 * (1 + (1 - a) * .2), q.mon); });
    if (ghost) drawGhost(dt);
  }
  function glow(s, col) {
    const x = px(s % SIZE), y = py(Math.floor(s / SIZE)), p = .5 + Math.sin(now * 8) * .5, h = cell * (.5 + p * .03);
    A.box(X, x - h, y - h, h * 2, h * 2, cell * .24); X.strokeStyle = '#fff'; X.lineWidth = cell * .11; X.stroke(); X.strokeStyle = col; X.lineWidth = cell * .055; X.stroke();
  }
  function drawGhost(dt) {
    const tall = turn % 2, tx = px(ghost.c) + (tall ? 0 : cell / 2), ty = py(ghost.r) + (tall ? cell / 2 : 0), e = 1 - Math.exp(-dt * 32);
    if (ghost.x === null) { ghost.x = tx; ghost.y = ty; } ghost.x += (tx - ghost.x) * e; ghost.y += (ty - ghost.y) * e;
    const ok = !!ghost.m, w = cell * (tall ? 1 : 2), h = cell * (tall ? 2 : 1), shake = ghost.shake && now - ghost.shake < .35 ? Math.sin((now - ghost.shake) * 60) * cell * .07 : 0, side = soft.width / dpr;
    SX.setTransform(dpr, 0, 0, dpr, 0, 0); SX.clearRect(0, 0, side, side); domino(SX, side / 2, side / 2, cell, hand[0], angle, turnShown);
    if (!ok) { SX.globalCompositeOperation = 'source-atop'; SX.fillStyle = 'rgba(225,30,50,.5)'; SX.fillRect(0, 0, side, side); SX.globalCompositeOperation = 'source-over'; }
    X.globalAlpha = ok ? .82 : .6; X.drawImage(soft, ghost.x - side / 2 + shake, ghost.y - side / 2, side, side); X.globalAlpha = 1;
    A.box(X, tx - w / 2 + 1 + shake, ty - h / 2 + 1, w - 2, h - 2, cell * .22); X.setLineDash([cell * .16, cell * .11]); X.lineDashOffset = -now * 24; X.lineWidth = Math.max(2.5, cell * .065); X.strokeStyle = ok ? '#fff' : '#ff4e55'; X.stroke(); X.setLineDash([]);
    if (ok && ghost.m.points) {
      const combo = ghost.m.mult > 1, text = (combo ? 'COMBO  ' : '') + '+' + num(ghost.m.points), f = Math.max(15, cell * .34); X.font = `900 ${f}px ${FONT}`; const tw = X.measureText(text).width + f * 1.1, th = f * 1.6;
      const rows = [...ghost.m.groups.flatMap(g => g.cells), ...ghost.m.at].map(s => Math.floor(s / SIZE));      // stay clear of everything that matches
      let y = py(Math.min(...rows)) - cell * .5 - th * .62; if (y < by - cell * .3) y = py(Math.max(...rows)) + cell * .5 + th * .62; if (y > by + cell * SIZE) y = by + cell * .2; const x = Math.max(tw / 2 + 4, Math.min(W - tw / 2 - 4, tx));
      A.box(X, x - tw / 2, y - th / 2, tw, th, th / 2); X.fillStyle = combo ? '#ffd23f' : '#fff'; X.fill(); X.strokeStyle = A.INK; X.lineWidth = 3; X.stroke(); X.fillStyle = A.INK; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(text, x, y + f * .06);
    }
  }
  const FONT = '"Arial Rounded MT Bold",ui-rounded,Nunito,"Trebuchet MS",system-ui,sans-serif';
  function drawShow(dt) {
    for (const d of dying) {
      const c = d.s % SIZE, r = Math.floor(d.s / SIZE), was = d.t; live(d.mon, dt); d.mon.mood = 'happy';
      if (d.wait > 0) { d.wait -= dt; A.tile(X, px(c), py(r), cell, 0, 0, [d.kind]); A.monster(X, d.kind, px(c), py(r) - cell * .03, cell * .86, d.mon); continue; }
      d.t += dt / .34; const t = d.t, z = t < .45 ? 1 + Math.sin(t / .45 * quarter) * .38 : Math.max(0, 1.38 * (1 - (t - .45) / .55)), up = Math.sin(Math.min(1, t) * Math.PI * .6) * cell * .34;
      if (was < .5 && t >= .5) { if (d.kind === EGG) { burst(c, r, ['#c9c6dc', '#a19cc0', '#fff36b'], 14); babies.push({ x: c, y: r, t: 0, m: mon(1 + Math.floor(Math.random() * 5)), dx: rand(-.7, .7) }); } else { const k = A.KIND[d.kind]; burst(c, r, [k.body, k.pale, '#fff', k.dark], 13); } }
      if (t < 1) { X.save(); X.translate(px(c), py(r)); const q = Math.max(0, 1 - t * 1.4); if (q > 0) { X.scale(q, q); A.tile(X, 0, 0, cell, 0, 0, [d.kind]); } X.restore(); d.mon.tilt = Math.sin(t * 14) * .22; A.monster(X, d.kind, px(c), py(r) - up, cell * .86 * z, d.mon); }
    }
    dying = dying.filter(d => d.t < 1);
    for (const b of babies) { b.t += dt; live(b.m, dt); b.m.mood = 'happy'; b.m.tilt = Math.sin(b.t * 9) * .2; X.globalAlpha = Math.max(0, Math.min(1, (1.3 - b.t) * 3)); A.monster(X, b.m.kind, px(b.x + b.dx * b.t), py(b.y - b.t * 2 + b.t * b.t * .5), cell * .5 * Math.min(1, b.t * 6), b.m); X.globalAlpha = 1; }
    babies = babies.filter(b => b.t < 1.3);
    for (const b of bits) { b.t += dt; b.vy += 13 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; const s = b.s * cell * Math.min(1, (b.life - b.t) * 4); if (s <= 0) continue; if (b.star) star(X, px(b.x), py(b.y), s * 1.5, b.a); else A.circle(X, px(b.x), py(b.y), s); X.fillStyle = b.col; X.fill(); X.strokeStyle = A.INK; X.lineWidth = Math.max(1, cell * .022); X.stroke(); }
    bits = bits.filter(b => b.t < b.life);
    X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round';
    for (const w of words) {
      if (w.wait > 0) { w.wait -= dt; continue; } w.t += dt; const life = w.boom ? 1.5 : 1.1, k = w.t / life; if (k >= 1) continue;
      const pop = w.t < .16 ? w.t / .16 * 1.25 : w.t < .26 ? 1.25 - (w.t - .16) * 2.5 : 1; X.save(); X.globalAlpha = Math.min(1, (1 - k) * 4); X.translate(px(w.x), py(w.y) - (w.boom ? 0 : k * cell * .8)); X.scale(pop, pop); if (w.boom) X.rotate(-.05);
      const f = cell * w.size; X.font = `900 ${f}px ${FONT}`;
      if (w.boom && !w.long) { X.save(); X.rotate(w.t * .5); X.scale(1, .5); X.beginPath(); for (let i = 0; i < 32; i++) { const q = i / 32 * Math.PI * 2, d = cell * (i % 2 ? 1.95 : 2.5); X.lineTo(Math.cos(q) * d, Math.sin(q) * d); } X.closePath(); X.fillStyle = '#ff4e55'; X.fill(); X.strokeStyle = A.INK; X.lineWidth = cell * .09; X.stroke(); X.restore(); }
      X.strokeStyle = A.INK; X.lineWidth = f * .3; X.strokeText(w.text, 0, 0); X.fillStyle = w.col; X.fillText(w.text, 0, 0); X.restore();
    }
    words = words.filter(w => w.t < (w.boom ? 1.5 : 1.1));
  }

  /* the cast on the front page */
  const cast = [1, 2, 3, 4, 5].map(mon); let bubbleT = 0;
  function drawCast(dt) {
    const b = spots.cast; if (!b) return; const s = Math.min(b.width / 5.2, b.height * .94);
    const h = spots.title, q = h.width / 8.5, k = Math.min(1, now / .3), z = calm.matches ? 1 : k < 1 ? k * 1.18 : 1 + Math.max(0, .18 - (now - .3)) ;       // POP! bursts in when the page opens
    X.save(); X.translate(h.left + h.width / 2, h.top + q * 3.36); X.scale(z, z); A.pop(X, 0, 0, q, calm.matches ? 0 : now); X.restore();
    cast.forEach((m, i) => { live(m, dt); m.mood = m.till > now ? m.want : m.kind === 1 && Math.sin(m.t * .5) > .6 ? 'sleep' : 'smile'; if (Math.random() < dt * (m.kind === 2 ? .8 : .16)) jump(m, m.kind === 2 ? 190 : 130); const x = b.left + b.width / 2 + (i - 2) * s * 1.03, y = b.bottom - s * .5; X.fillStyle = 'rgba(8,60,70,.28)'; X.beginPath(); X.ellipse(x, y + s * .4, s * .36, s * .07, 0, 0, 7); X.fill(); A.monster(X, m.kind, x, y, s, m); });
    if (bubbleT && now > bubbleT) { bubbleT = 0; $('bubble').hidden = true; }
  }
  $('cast').addEventListener('pointerdown', e => {
    const b = spots.cast, s = Math.min(b.width / 5.2, b.height * .94), i = Math.round((e.clientX - b.left - b.width / 2) / (s * 1.03)) + 2; if (i < 0 || i > 4) return; S.wake();
    const m = cast[i], k = A.KIND[m.kind]; jump(m, 210); feel(m, Math.random() < .3 ? 'wow' : 'happy', 1.4); S.voice(m.kind); const u = $('bubble'); u.innerHTML = ''; const n = document.createElement('b'); n.textContent = k.name; u.append(n, k.says[Math.floor(Math.random() * k.says.length)]);
    u.hidden = false; const x = b.width / 2 + (i - 2) * s * 1.03, half = u.offsetWidth / 2; u.style.left = Math.max(half, Math.min(b.width - half, x)) + 'px'; bubbleT = now + 2.4;
  });

  /* ================= the loop ================= */
  function step(real) {                    // real seconds for the clock, a gentler step for the animation
    const dt = Math.min(.05, real); now += dt;
    X.setTransform(dpr, 0, 0, dpr, 0, 0); X.clearRect(0, 0, W, H); X.lineCap = X.lineJoin = 'round';
    if (screen === 'home') return drawCast(dt);
    if (!game) return;
    if (!paused() && clockOn && !ending) { clock = Math.max(0, clock - real); time(); if (clock === 0) finish('time'); }
    moods(dt); drawBoard(dt); drawHand(dt); drawShow(dt);
    if (shown !== game.score) { shown += Math.ceil((game.score - shown) * Math.min(1, dt * 9)); $('score').textContent = num(shown); } else if (!shown) $('score').textContent = '0';
    if (ending && now > ending.card && !openCard) results();
  }
  function frame(t) { const real = last ? Math.max(0, (t - last) / 1000) : 0; last = t; if (!(window.MD && window.MD.frozen)) step(real); requestAnimationFrame(frame); }
  S.on.sfx = save.opt.sfx !== false; S.on.music = save.opt.music !== false;
  document.body.classList.toggle('keyboardish', !matchMedia('(pointer: coarse)').matches); if (matchMedia('(pointer: coarse)').matches) input = 'touch';
  labels(); bests(); layout(); requestAnimationFrame(frame);
  if (/[?&]test\b/.test(location.search)) window.MD = { frozen: false, get s() { return { screen, mode, game, turn, ghost, ending, clock, openCard, lesson, input, dying, save }; }, step, start, set clock(v) { clock = v; }, at: (r, c) => [px(c), py(r)], load(cells, pieces) { game = new R.Game(1, cells, pieces); reset(); hud(); } };
})();
