/* The screen: draws the board, takes taps and keys, runs the menus, the tutorial and the save. The rules are in engine.js. */
(function () {
  const LL = window.LL, W = LL.words, A = LL.art, S = LL.audio, T = LL.T, $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
  W.unpack();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = n => Math.round(n).toLocaleString('en-US'), clock = s => { s = Math.max(0, s); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };

  /* ==== Save ==== */
  const KEY = 'lga-billys-wordslide', OLD = ['lga-billys-landslide', 'lga-lexi-landslide']; // names it had while it was being made
  try { const was = OLD.map(k => localStorage.getItem(k)).find(Boolean); if (was && !localStorage.getItem(KEY)) localStorage.setItem(KEY, was); } catch (e) { }
  let save = {}; try { save = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { }
  if (typeof save !== 'object' || Array.isArray(save)) save = {};
  save.g = save.g || {}; save.best = save.best || {}; save.opt = Object.assign({ sfx: true, music: true }, save.opt);
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };
  S.on.sfx = save.opt.sfx; S.on.music = save.opt.music;

  const MODES = {
    survival: { name: 'Survival', line: 'It speeds up. Hang on!', c: '#ff8a5c' },
    relaxed: { name: 'Relaxed', line: 'No clock. Take your time.', c: '#35d6b4' },
    attack: { name: 'Time Attack', line: 'Two minutes. Score all you can.', c: '#b79bff' }
  };
  /* Never rename these ids: players would lose stars. */
  const GOALS = [
    ['freeze', 'Spell a 6-letter word', g => g.stats.longest.length >= 6],
    ['slide', 'Set off a Double Landslide (7 letters)', g => g.stats.longest.length >= 7],
    ['double', 'Set off an Avalanche (8 or more letters)', g => g.stats.longest.length >= 8],
    ['gold', 'Use gold in a word of 5 or more letters', g => g.stats.goldLen >= 5],
    ['words40', 'Spell 40 words in one run', g => g.stats.words >= 40],
    ['survive5', 'Reach level 5 in Survival', g => g.mode === 'survival' && g.level >= 5],
    ['survive10', 'Reach level 10 in Survival', g => g.mode === 'survival' && g.level >= 10],
    ['survival4k', 'Score 4,000 in Survival', g => g.mode === 'survival' && g.score >= 4000],
    ['relaxed4k', 'Score 4,000 in Relaxed', g => g.mode === 'relaxed' && g.score >= 4000],
    ['attack2k', 'Score 2,000 in Time Attack', g => g.mode === 'attack' && g.score >= 2000]
  ];

  /* ==== State ==== */
  let g = null, screen = 'menu', count = 0, acc = 0, last = 0, clockT = 0, raf = 0, freshGoals = [], endAt = 0, endLock = 0, lesson = null, thenMode = null, asleep = false;
  let mood = 'idle', moodT = 0, sayT = 0, shake = 0, banner = null, press = null, strain = 0, beatT = 0, wrongT = 0, flashT = 0, hover = null, wasTight = false, lastWordAt = 0, bestPassed = false;
  const ghosts = [], bits = [], pops = [], lift = new Map(), rocks = [], shards = [], met = new Set();
  const feel = (m, t) => { mood = m; moodT = t; };
  const any = a => a[Math.floor(Math.random() * a.length)];

  /* Billy's lines: every list is shuffled and used up before it repeats, and chatter waits its turn.
     gap: how many quiet seconds must have passed since the last line (0 = say it now) */
  const bags = {}, used = {}; let spokeAt = -99;
  function line(cat) { const mix = a => a.sort(() => Math.random() - .5), past = used[cat] || (used[cat] = []); if (!bags[cat] || !bags[cat].length) { const late = past.slice(-Math.floor(LL.LINES[cat].length / 2)); past.length = 0; bags[cat] = [...mix(late), ...mix(LL.LINES[cat].filter(s => !late.includes(s)))]; } const s = bags[cat].pop(); past.push(s); return s; }
  function chat(cat, gap, secs) { if (lesson && cat !== 'slide' || g && g.sel.length && gap > 0 || clockT - spokeAt < gap) return false; speak(line(cat), secs || 2.800); return true; }

  /* ==== Layout ==== */
  const bg = $('#bg'), fx = $('#fx'), b = bg.getContext('2d'), c = fx.getContext('2d');
  let vw, vh, dpr, cell = 44, wx = 0, wy = 0, px = 96, kind = 'port', perch = { x: 0, y: 0, k: .4 };
  function layout() {
    vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    kind = vh < 540 && vw > vh * 1.25 ? 'land' : vw >= 960 ? 'desk' : 'port';
    document.body.classList.remove('port', 'desk', 'land'); document.body.classList.add(kind);
    const probe = getComputedStyle(document.body), sat = parseFloat(probe.getPropertyValue('--sat')) || 0, sab = parseFloat(probe.getPropertyValue('--sab')) || 0;
    const game = $('#game'), was = game.hidden; game.hidden = false;
    const dock = $('#dock'), hud = $('#hud'), lad = $('#ladder'), well = $('#well');
    for (const e of [dock, hud, lad]) e.removeAttribute('style');
    if (kind === 'port') {
      const top = hud.offsetTop + hud.offsetHeight + 6, dh = dock.offsetHeight || 140; cell = Math.floor(Math.min((vw - 22) / 7, (vh - top - dh - sab - 22) / 11, 66));
      wx = (vw - cell * 7) / 2; wy = top + Math.max(0, (vh - top - dh - sab - 22 - cell * 11) * .4);
      if (vw > 560) { hud.style.left = hud.style.right = Math.max(10, (vw - 540) / 2) + 'px'; }
    } else if (kind === 'desk') {
      const dh = 90; cell = Math.floor(Math.min((vw - 560) / 7, (vh - dh - 34) / 11, 74)); const bh = cell * 11; wx = (vw - cell * 7) / 2; wy = Math.max(12, (vh - bh - dh - 12) / 2);
      const side = Math.max(12, Math.min(wx - 262 - cell * .4, wx - 262)); hud.style.left = side + 'px'; hud.style.top = wy + 'px';
      lad.style.left = Math.min(vw - 262, wx + cell * 7 + 26) + 'px'; lad.style.top = wy + 'px';
      dock.style.left = (vw - Math.max(620, cell * 7 + 20)) / 2 + 'px'; dock.style.top = wy + bh + 14 + 'px';
    } else {
      cell = Math.floor(Math.min((vh - 14) / 11, (vw - 380) / 7)); wx = (vw - cell * 7) / 2 - 10; wy = (vh - cell * 11) / 2;
      const side = wx - 28; hud.style.left = '14px'; hud.style.width = Math.min(190, side) + 'px'; dock.style.left = wx + cell * 7 + 18 + 'px'; dock.style.width = Math.min(320, vw - wx - cell * 7 - 32) + 'px';
    }
    document.documentElement.style.setProperty('--cell', cell + 'px'); well.style.left = wx + 'px'; well.style.top = wy + 'px';
    const p = $('#perch').getBoundingClientRect(); perch = { x: p.left + p.width / 2, y: p.bottom - 3, k: Math.min(p.height / 126, p.width / 100) };
    const les = $('#lesson'); les.style.top = (kind === 'port' ? wy - 2 : wy + 6) + 'px';
    game.hidden = was;
    const say = $('#say'); say.style.top = kind === 'port' ? dock.getBoundingClientRect().top - hud.getBoundingClientRect().top - 9 + 'px' : '';
    for (const k of [bg, fx]) { k.width = Math.round(vw * dpr); k.height = Math.round(vh * dpr); }
    px = Math.max(24, Math.round(cell * dpr)); paintBg(); chips(); if (screen !== 'play') draw(0);
  }
  function paintBg() { b.setTransform(dpr, 0, 0, dpr, 0, 0); A.backdrop(b, vw, vh); if (screen !== 'menu' && screen !== 'stars') A.shaft(b, wx, wy, cell); }
  const colX = k => wx + k * cell, rowY = y => wy + (T.rows - y) * cell;        // left and top of a tile

  /* ==== Effects ==== */
  function spark(x, y, n, color, power) { if (bits.length > 420) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = (.3 + Math.random()) * power; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * .4, r: cell * (.04 + Math.random() * .07), t: .5 + Math.random() * .4, life: .9, color: Array.isArray(color) ? any(color) : color, grav: 600 }); } }
  function dust(x, y, n, colors) { if (bits.length > 420) return; for (let i = 0; i < n; i++) bits.push({ x: x + (Math.random() - .5) * cell, y: y - Math.random() * cell * .3, vx: (Math.random() - .5) * 130, vy: -20 - Math.random() * 60, r: cell * (.12 + Math.random() * .24), t: .7 + Math.random() * .6, life: 1.300, color: any(colors || ['#8d6aa8', '#6d4f94', '#b79acb']), grav: -20, soft: true }); }
  function ghost(o, delay, vx, vy, spin, sel) { ghosts.push({ ch: o.t.ch, kind: o.t.kind, sel, x: colX(o.col) + cell / 2, y: rowY(o.y) + cell / 2, vx, vy, a: 0, va: spin, delay, t: 0 }); }
  const pop = (txt, x, y, h, color, hold) => pops.push({ txt, x: Math.max(A.widthOf(txt) * h / 14.6 + 8, Math.min(vw - A.widthOf(txt) * h / 14.6 - 8, x)), y, h, color, t: 0, life: hold || 1.200 });
  /* A tile of the slide cracks, holds for a moment, then breaks into rolling pieces */
  function rock(o, delay) { rocks.push({ ch: o.t.ch, kind: o.t.kind, x: colX(o.col), y: rowY(o.y), k: o.t.id % 3, delay, full: delay }); }
  function smash(o) { const col = A.colorOf(o.ch === '?' ? 'a' : o.ch), mx = o.x + cell / 2, my = o.y + cell / 2; for (const b of A.BREAKS[o.k].bits) shards.push({ ch: o.ch, kind: o.kind, b, x: o.x + b.cx / 100 * cell, y: o.y + b.cy / 100 * cell, vx: (b.cx - 50) * 4.500 + (Math.random() - .35) * 170, vy: (b.cy - 50) * 3 - 90 - Math.random() * 190, a: 0, va: (Math.random() - .5) * 14, t: 0, life: .95 + Math.random() * .5, hops: 0 }); dust(mx, my + cell * .3, 2); spark(mx, my, 3, [col[0], col[2], '#fff'], 170); }
  const shout = (txt, color, sub) => { banner = { txt, color, sub, t: 0, life: 1.500 }; };
  const boom = (n, word) => { banner = { big: n, lines: n === 2 ? ['Double', 'Landslide!'] : [n === 3 ? 'Avalanche!' : 'Landslide!'], color: ['', '#ffd23f', '#ff9a4d', '#c4f1ff'][n], sub: word, t: 0, life: 1.500 + n * .25 }; };
  function speak(txt, secs) { const s = $('#say'); s.textContent = txt; s.classList.add('on'); sayT = secs || 2.200; spokeAt = clockT; }

  /* ==== Things the rules tell us about ==== */
  function hear(e) {
    if (e.type === 'land') { S.play('land'); if (e.t.kind && !lesson && !met.has(e.t.kind)) { met.add(e.t.kind); pop({ gold: 'Gold: points ×2', wild: 'Star: any letter', ice: 'Ice: 3s freeze' }[e.t.kind], colX(e.col) + cell / 2, rowY(e.row) - cell * .15, cell * .4, { gold: '#ffd23f', wild: '#fff', ice: '#9be8ff' }[e.t.kind], 2.600); } if (e.row > 6) dust(colX(e.col) + cell / 2, rowY(e.row) + cell, 1); }
    else if (e.type === 'thud') S.play('land');
    else if (e.type === 'word') onWord(e);
    else if (e.type === 'level') { S.play('level'); const z = LL.zone(e.level), fresh = g.mode === 'survival' && z.from === e.level; shout(fresh ? z.name : 'Level ' + e.level, '#2bd9bd', g.mode === 'relaxed' ? g.dropCount() + ' letters after each word now' : fresh ? (e.level === T.survival.rockfallFrom ? 'Rockfalls ahead. Go for longer words!' : 'It gets wild up here!') : 'A little faster'); if (fresh || Math.random() < .3) chat('level', 5); S.heat((e.level - 1) / 14); }
    else if (e.type === 'rockfall') { S.play('warn'); shout('Rockfall!', '#ff8a5c', e.n + ' letters are about to drop'); if (g.freeze <= 0) feel('worry', 1.500); chat('rockfall', 6); }
    else if (e.type === 'teeter') { S.play('teeter'); speak(g.mode === 'relaxed' ? 'Next word must clear that column!' : 'Clear that column! Quick!', 2.600); feel('panic', 3); }
    else if (e.type === 'rescue') { S.play('wild'); speak("No words left? Here's a star.", 3); }
    else if (e.type === 'skipdrop') shout('Frozen', '#9be8ff', 'No letters fall this turn');
    else if (e.type === 'over') onOver(e);
  }
  function onWord(e) {
    let x = 0, y = 0; for (const o of e.picked) { const q = e.gone.find(k => k.t === o.t); x += colX(q.col) + cell / 2; y += rowY(q.y) + cell / 2; } x /= e.n; y /= e.n;
    S.play('word', e.n); if (e.gold) S.play('gold'); if (e.cold || e.ice) S.play('ice'); if (e.picked.some(s => s.t.kind === 'wild')) S.play('wild');
    let i = 0;
    for (const o of e.gone) {
      const cx = colX(o.col) + cell / 2, cy = rowY(o.y) + cell / 2;
      if (o.why === 'word') { ghost(o, i * .025, (Math.random() - .5) * 260, -330 - Math.random() * 190, (Math.random() - .5) * 9, true); spark(cx, cy, 7, o.t.kind === 'gold' ? ['#ffd23f', '#fff3b0'] : [...A.colorOf(o.t.ch === '?' ? 'a' : o.t.ch), '#fff'], 190); i++; }
      else if (o.why === 'under') { ghost(o, .12, (Math.random() - .5) * 120, 40, (Math.random() - .5) * 7); dust(cx, cy, 3); spark(cx, cy, 4, ['#8d6aa8', '#fff'], 130); }
      else rock(o, .2 + o.col * .035 + Math.min(3, o.y) * .11 + Math.random() * .04);
    }
    pop('+' + fmt(e.points), x, y, cell * Math.min(1.250, .6 + e.n * .08), e.gold ? '#ffd23f' : ['#fff', '#fff', '#fff', '#fff', '#a5fff0', '#ffb491', '#ffd23f', '#ffd23f', '#c4f1ff'][Math.min(8, e.n)], 1.200 + e.n * .06); if (e.gold) pop('Gold ×2', x, y + cell * .95, cell * .5, '#ffd23f'); spark(x, y, 4 + e.n * 2, ['#ffd23f', '#fff3b0'], 150 + e.n * 25); S.play('cash', e.n - 2);
    const sb = $('#score'); sb.classList.remove('up'); void sb.offsetWidth; sb.classList.add('up'); lastWordAt = clockT;
    const rows = LL.ROWS[e.effect];
    if (rows) {
      S.play('slide', rows); shake = calm ? 0 : [0, .6, .85, 1.150][rows]; for (let k = 0; k < 7; k++) dust(colX(k) + cell / 2, rowY(0) + cell, 3 + rows * 2, rows === 3 ? ['#ffffff', '#cfeeff', '#b79acb'] : null);
      if (rows === 3) { flashT = calm ? 0 : .5; for (let k = 0; k < 70; k++) bits.push({ x: wx + Math.random() * cell * 7, y: wy - Math.random() * cell * 3, vx: 30 + Math.random() * 90, vy: 180 + Math.random() * 420, r: cell * (.05 + Math.random() * .1), t: 1.600, life: 1.600, color: any(['#fff', '#dff6ff', '#a9dcff']), grav: 260 }); }
      boom(rows, e.word); feel(rows === 1 ? 'cheer' : 'star', 2 + rows * .5); chat(['', 'slide', 'double', 'avalanche'][rows], rows === 1 ? 5 : 0, 2.600 + rows * .3);
    } else if (e.effect === 'under') { S.play('crack'); shake = Math.max(shake, calm ? 0 : .22); feel('cheer', 1); chat(e.gold ? 'gold' : 'nice', 7); }
    else { feel('cheer', .6); if (e.ice) { feel('cold', 2); chat('cold', 3); } else if (e.gold) chat('gold', 6); else if (e.picked.some(s => s.t.kind === 'wild')) chat('wild', 8); else if (e.n === 4 && Math.random() < .35) chat('nice', 12); }
    const old = save.best[g.mode]; if (!lesson && !bestPassed && old && old.score > 0 && g.score > old.score) { bestPassed = true; pops.push({ txt: 'New best!', x: vw / 2, y: wy + cell * 1.700, h: cell * .8, color: '#ffd23f', t: banner && banner.big ? -banner.life : 0, life: 2.200 }); S.play('gold'); if (!rows) chat('best', 0, 3); feel('star', 2.500); }
    const box = $('#chips'); box.classList.remove('good'); void box.offsetWidth; box.classList.add('good');
    if (!lesson) checkGoals(); chips();
  }
  function checkGoals() {
    for (const [id, name, test] of GOALS) if (!save.g[id] && test(g)) { save.g[id] = 1; freshGoals.push(name); store(); if (window.LittleGuy) LittleGuy.saveStars('billy', starCount()); pops.push({ txt: 'Star goal!', x: vw / 2, y: wy + cell * (2.500 + .9 * pops.filter(q => q.txt === 'Star goal!').length), h: cell * .6, color: '#ffd23f', t: banner && banner.big ? -banner.life : 0, life: 1.800 }); }
  }
  function onOver(e) {
    strain = 0; hover = null;
    if (e.why !== 'quit') { S.play(e.why === 'time' ? 'level' : 'over'); shout(e.why === 'time' ? "Time's up!" : 'Buried!', e.why === 'time' ? '#2bd9bd' : '#ff6b5e'); }
    S.stop(); feel(e.why === 'time' ? 'cheer' : 'worry', 5); chips();
    if (e.why === 'overflow') { shake = calm ? 0 : .9; g.cols.forEach((col, k) => col.forEach((t, r) => ghost({ t, col: k, y: t.y }, .35 + Math.abs(k - e.col) * .06 + r * .012, (Math.random() - .5) * 300, -60 - Math.random() * 160, (Math.random() - .5) * 9))); g.cols = g.cols.map(() => []); for (let k = 0; k < 7; k++) dust(colX(k) + cell / 2, rowY(0) + cell, 7); }
    endAt = e.why === 'quit' ? .01 : 1.700;
  }
  function showEnd() {
    const s = g.stats, m = MODES[g.mode], old = save.best[g.mode], rec = g.score > 0 && (!old || g.score > old.score);
    if (rec) { save.best[g.mode] = { score: g.score, words: s.words, bestWord: s.bestWord, bestName: s.bestName, longest: s.longest, level: g.level, time: Math.round(g.elapsed) }; }
    store();
    $('#endtitle').innerHTML = A.svg(g.over.why === 'time' ? "Time's up" : g.over.why === 'quit' ? 'Run over' : 'Buried!'); $('#endscore').innerHTML = A.svg(fmt(g.score)); $('#endscore').setAttribute('aria-label', 'Score ' + fmt(g.score));
    const eb = $('#endbest'); eb.classList.toggle('new', rec); eb.textContent = rec ? (old ? `New best! ${fmt(g.score - old.score)} more than your old ${fmt(old.score)}` : 'Your first ' + m.name + ' record!') : old ? g.score === old.score ? 'You matched your best!' : `${fmt(old.score - g.score)} short of your best, ${fmt(old.score)}` : 'No record yet';
    $('#endcompare').hidden = !old; if (old) $('#endcompare i').style.width = Math.min(100, g.score / Math.max(1, rec ? g.score : old.score) * 100) + '%';
    $('#endquip').textContent = line(rec && old ? 'record' : { time: 'time', quit: 'quit' }[g.over.why] || 'over');
    $('#endgoals').textContent = freshGoals.length ? '★ New: ' + freshGoals.join(' · ') : '';
    const rows = [['Longest word', s.longest ? s.longest.toUpperCase() : 'None yet', 1], ['Highest-scoring word', s.bestName ? `${s.bestName.toUpperCase()} <em>+${fmt(s.bestWord)}</em>` : 'None yet', 1], ['Landslides', s.slides], ['Avalanches', s.avalanches], ['Words', s.words], ['Average length', s.words ? (s.spelled / s.words).toFixed(1) : '0'], ['Letters cleared', fmt(s.letters)], [g.mode === 'survival' ? 'Survived' : 'Time', clock(g.elapsed)], ['Top level', g.level + (g.mode === 'survival' ? ` <em>${LL.zone(g.level).name}</em>` : ''), 1]];
    $('#endstats').innerHTML = rows.map(r => `<div${r[2] ? ' class="wide"' : ''}><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('');
    show('end'); endLock = performance.now() + 700; if (rec) S.play('record');
  }

  /* ==== Your word ==== */
  const SAY = { clear: '', bonus: 'bonus points', under: 'undercut', slide: 'landslide!', slide2: 'double landslide!', avalanche: 'AVALANCHE!' };
  let chipKey = '';
  function chips() {
    const box = $('#chips'), sel = g ? g.sel : [], n = sel.length, key = sel.map(s => s.t.id + (s.as || '')).join() + cell + kind; if (key === chipKey && n) { ready(n); return; } chipKey = key;
    const room = (box.clientWidth || 340) - 22, w = Math.min(44, Math.floor(room / Math.max(1, n)) - 3); box.style.setProperty('--chip', w + 'px');
    box.textContent = '';
    if (!n) { const s = document.createElement('span'); s.textContent = kind === 'desk' ? 'Click letters or type' : 'Tap letters to spell'; box.append(s); }
    sel.forEach(s => { const q = document.createElement('button'), im = new Image(); im.src = chipArt(s); im.alt = ''; q.append(im); q.setAttribute('aria-label', 'Remove ' + (s.as || s.t.ch)); q.onclick = () => { pick(s.t.id); }; q.tabIndex = -1; box.append(q); });
    if (n && kind === 'port') $('#say').classList.remove('on');
    ready(n);
  }
  const chipCache = {}; const chipArt = s => { const ch = s.as || s.t.ch, k = ch + s.t.kind; return chipCache[k] || (chipCache[k] = A.tileURL(ch, s.t.kind)); };
  function ready(n) {
    $('#send').classList.toggle('ready', n >= 3); const h = $('#hint');
    if (!g || g.over) h.textContent = '';
    else if (n < 3) h.textContent = n ? (3 - n) + ' more to go' : g.mode === 'relaxed' ? g.freezeTurns ? 'Frozen: next word adds no letters' : 'Each word drops ' + g.dropCount() + ' letters' : g.stats.words < 4 ? 'Letters do not need to touch' : '';
    else { const gold = g.sel.some(s => s.t.kind === 'gold'), e = SAY[LL.EFFECT(n)]; h.innerHTML = `${n} letters: <b>${fmt(LL.basePoints(n) * (gold ? 2 : 1))}</b>${e ? ' · ' + e : ''}${gold ? ' · gold ×2' : ''}${g.sel.some(s => s.t.kind === 'ice') ? ' · ice' : ''}`; }
    all('#ladder div').forEach((d, i) => d.classList.toggle('on', n >= 3 && Math.min(8, n) === i + 3));
  }
  const canPlay = () => screen === 'play' && g && !g.over && count <= 0;
  function pick(id) { if (!canPlay()) return; const r = g.toggle(id); if (r === 'on') { S.play('pick', g.sel.length); lift.set(id, 1); } else if (r === 'off') S.play('drop'); chips(); lessonTick(); }
  function typed(ch) {
    if (!canPlay()) return; const t = g.type(ch); if (t) { S.play('pick', g.sel.length); lift.set(t.id, 1); chips(); lessonTick(); }
    else { S.play('none'); if (g.sel.length < W.MAX) speak(g.cols.some(q => q.some(o => !o.landed && o.ch === ch)) ? 'Wait for that ' + ch.toUpperCase() + ' to land!' : 'No ' + ch.toUpperCase() + ' to use right now.', 1.300); }
  }
  function back() { if (canPlay() && g.back()) { S.play('drop'); chips(); lessonTick(); } }
  function wipe() { if (canPlay() && g.clear()) { S.play('clear'); chips(); lessonTick(); return true; } return false; }
  function send() {
    if (!canPlay()) return;
    if (lesson && !lessonAllows()) return;
    const r = g.submit();
    if (r.ok) { g.takeEvents().forEach(hear); if (lesson) lessonNext(); return; }
    const box = $('#chips'); box.classList.remove('bad'); void box.offsetWidth; box.classList.add('bad'); S.play('bad'); wrongT = .45;
    if (r.why === 'short') $('#hint').textContent = 'Words need 3 letters or more'; else if (r.why === 'unknown') { $('#hint').innerHTML = `<b>${r.word.toUpperCase().replace(/\?/g, '★')}</b> is not in the word list`; feel('puzzled', 1.300); if (kind !== 'port' && clockT - spokeAt > 5) speak(line('bad'), 1.800); } else chips();
  }

  /* ==== Tutorial ==== */
  const LESSON = [
    { word: 'cat', text: 'Spell <b>CAT</b>. Tap the letters or type them, then send it. They do not need to touch!', rows: ['..l.s..', 'c.b.a.m', 'rpehdty'] },
    { word: 'stone', text: 'Longer words do more. <b>STONE</b> also clears the tile under each letter, and gold doubles it.', rows: ['S.t..o.', 'mbp.n.e', 'rlkgdfh', 'cwyimvp'] },
    { word: 'tumble', text: 'Six letters set off a <b>LANDSLIDE</b>, and longer is even bigger! Spell <b>TUMBLE</b>. The star stands in for the E.', rows: ['t.m.l.?', 'fu.b.rc', 'akgpnsh', 'syfcwok'] }
  ];
  function lessonStart(next) { thenMode = next || null; lesson = { i: 0, wait: 0 }; begin('lesson'); lessonLoad(); }
  function lessonLoad() {
    const L = LESSON[lesson.i]; g.sel = []; g.cols = g.cols.map(() => []);
    [...L.rows].reverse().forEach((r, y) => [...r].forEach((ch, k) => { if (ch === '.') return; const t = g.make(ch.toLowerCase(), ch === '?' ? 'wild' : ch !== ch.toLowerCase() ? 'gold' : null); t.y = T.rows + y * 1.200 + k * .3; t.intro = true; g.cols[k].push(t); }));
    $('#lesson').hidden = false; $('#lessontext').innerHTML = L.text; lesson.wait = 0; chips(); lessonTick();
  }
  /* Which tiles glow: the ones still needed for the lesson's word */
  function lessonTick() {
    if (!lesson) return; const L = LESSON[lesson.i], used = new Set(g.sel.map(s => s.t.id)), have = g.chars(); lesson.glow = new Set(); const need = [...L.word]; have.forEach(h => { const k = need.indexOf(h === '?' ? 'e' : h); if (k >= 0) need.splice(k, 1); });
    for (const n of need) { let f = null; for (const col of g.cols) for (const t of col) if (!f && !used.has(t.id) && !lesson.glow.has(t.id) && t.ch === n) f = t; if (!f) for (const col of g.cols) for (const t of col) if (t.kind === 'wild' && !used.has(t.id)) f = t; if (f) lesson.glow.add(f.id); }
  }
  function lessonAllows() {
    const L = LESSON[lesson.i]; if (lesson.wait) return false;
    if (g.sel.length === L.word.length && W.resolve(g.chars()) === L.word) return true;
    S.play('bad'); $('#hint').innerHTML = 'For now, spell <b>' + L.word.toUpperCase() + '</b>'; return false;
  }
  function lessonNext() { lesson.wait = 1.900; lesson.glow = null; }
  function lessonDone() { lesson = null; save.taught = 1; store(); $('#lesson').hidden = true; show('ready'); S.stop(); }

  /* ==== Screens ==== */
  function show(name) {
    const from = screen; screen = name; for (const id of ['menu', 'pause', 'end', 'stars', 'ready']) $('#' + id).hidden = id !== name;
    $('#game').hidden = name === 'menu' || name === 'stars'; if (name !== 'play') { $('#lesson').hidden = true; $('#say').classList.remove('on'); }
    if ((from === 'menu' || from === 'stars') !== (name === 'menu' || name === 'stars')) paintBg();
    if (name === 'menu') { g = null; ghosts.length = bits.length = pops.length = rocks.length = shards.length = 0; banner = null; menu(); }
    const v = $('#' + name + ' .card'); if (v) { v.tabIndex = -1; v.style.outline = 'none'; v.focus({ preventScroll: true }); $('#' + name).scrollTop = 0; } else if (document.activeElement) document.activeElement.blur();
    kick();
  }
  function begin(mode) {
    S.wake(); g = new LL.Game(mode); freshGoals = []; ghosts.length = bits.length = pops.length = rocks.length = shards.length = 0; lift.clear(); met.clear(); banner = null; strain = wrongT = flashT = 0; hover = null; wasTight = bestPassed = false; lastWordAt = clockT; dangerSaid = -9; count = 0; acc = 0; endAt = 0; shake = 0; chipKey = ''; $('#chips').classList.remove('good', 'bad'); feel('idle', 0);
    if (mode !== 'lesson') { lesson = null; $('#modename').textContent = MODES[mode].name; const q = save.best[mode]; $('#best').textContent = q ? 'Best ' + fmt(q.score) : 'No best yet'; shout(mode === 'attack' ? '2 minutes!' : mode === 'relaxed' ? 'Take your time' : LL.zone(1).name, '#ffd23f', mode === 'survival' ? 'Dig in! Nice and steady' : ''); setTimeout(() => { if (screen === 'play' && g && g.elapsed < 3) chat(mode === 'relaxed' ? 'calm' : 'start', 1); }, 900); }
    else { $('#modename').textContent = 'How to play'; $('#best').textContent = 'Practice'; }
    hudKeys = {}; show('play'); $('#lesson').hidden = mode !== 'lesson'; hud(0); layout(); chips(); S.heat(0); S.start();
  }
  const play = mode => save.taught ? begin(mode) : lessonStart(mode);
  function pause() {
    if (screen !== 'play' || !g || g.over) return; const timed = g.mode !== 'relaxed' && !lesson; $('#pausenote').textContent = timed ? 'The letters are hidden until you are back.' : 'The mountain can wait.';
    $('#pause [data-do=finish]').hidden = !!lesson; press = null; S.sleep(); show('pause'); draw(0);
  }
  function resume() { if (screen !== 'pause') return; S.wake(); show('play'); if (lesson) $('#lesson').hidden = false; count = g.mode === 'relaxed' || lesson ? 0 : 2.400; lastTock = 9; last = 0; }
  const DO = {
    lesson: () => lessonStart(null), stars: () => { goalsList(); show('stars'); }, closestars: () => show('menu'), resume, again: () => { if (performance.now() > endLock - 350) begin(g.mode); }, menu: () => { S.stop(); show('menu'); },
    restart: () => { S.wake(); lesson ? lessonStart(thenMode) : begin(g.mode); }, finish: () => { S.wake(); screen = 'play'; g.end('quit'); show('play'); g.takeEvents().forEach(hear); }, afterlesson: () => begin(thenMode || 'survival'),
    music: () => flip('music'), sfx: () => flip('sfx')
  };
  function flip(k) { save.opt[k] = !save.opt[k]; S.set(k, save.opt[k]); store(); toggles(); if (k === 'music' && save.opt.music) S.wake(); }
  function toggles() {
    const I = { music: 'M9 18V6l10-2v12M9 18a3 2.500 0 1 1-6 0a3 2.500 0 0 1 6 0ZM19 16a3 2.500 0 1 1-6 0a3 2.500 0 0 1 6 0Z', sfx: 'M4 9.500v5h4l5 4v-13l-5 4ZM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11' };
    all('.toggles').forEach(t => t.innerHTML = ['music', 'sfx'].map(k => `<button class="round${save.opt[k] ? '' : ' off'}" data-do="${k}" aria-pressed="${save.opt[k]}" aria-label="${k === 'music' ? 'Music' : 'Sound effects'}" title="${k === 'music' ? 'Music' : 'Sound effects'}"><svg viewBox="0 0 24 24"><path d="${I[k]}"/>${save.opt[k] ? '' : '<path d="M3 3l18 18" stroke="#ff6b5e"/>'}</svg></button>`).join(''));
  }
  const starCount = () => GOALS.filter(q => save.g[q[0]]).length * 3;
  function goalsList() { $('#goals').innerHTML = GOALS.map(q => `<li class="${save.g[q[0]] ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500-5.900-3.200-5.900 3.200 1.200-6.500L2.500 9.400l6.600-.9z"/></svg><span>${q[1]}</span></li>`).join(''); }
  function menu() {
    $('#starbtn').textContent = '★ ' + starCount() + ' of 30';
    $('#modes').innerHTML = Object.entries(MODES).map(([id, m]) => { const q = save.best[id]; return `<button data-mode="${id}" style="--c:${m.c}" aria-label="${m.name}. ${m.line}"><span class="n">${A.svg(m.name)}</span><span class="d">${m.line}</span>${q ? `<span class="r">Best${A.svg(fmt(q.score))}</span>` : ''}</button>`; }).join('');
  }

  /* ==== Numbers at the top ==== */
  let hudKeys = {}, shown = 0;
  const put = (k, v, f) => { if (hudKeys[k] !== v) { hudKeys[k] = v; f(v); } };
  function hud(dt) {
    if (!g) return; shown = g.score < shown ? g.score : Math.min(g.score, shown + Math.max(1, (g.score - shown) * dt * 9)); if (g.score - shown < 1) shown = g.score;
    put('score', Math.floor(shown), v => $('#score').innerHTML = A.svg(fmt(v)));
    let title = 'Level ' + g.level, note = '', part = 0, hot = false;
    if (lesson) { title = 'Lesson ' + (lesson.i + 1); note = 'of ' + LESSON.length; part = lesson.i / LESSON.length; }
    else if (g.mode === 'survival') { const s = Math.ceil(g.levelLeft); part = 1 - g.levelLeft / g.conf.levelTime; hot = s <= 5; note = g.freeze > 0 ? 'Frozen ' + Math.ceil(g.freeze) : hot ? 'Speeding up in ' + s : 'Faster in ' + s + 's'; }
    else if (g.mode === 'attack') { title = clock(Math.ceil(g.timeLeft)); part = g.timeLeft / g.conf.time; hot = g.timeLeft <= 15; note = g.freeze > 0 ? 'Frozen ' + Math.ceil(g.freeze) : 'Level ' + g.level; }
    else { const per = g.conf.wordsPerLevel, w = g.stats.words % per; part = w / per; const more = g.dropCount(g.level + 1) > g.dropCount(); note = (more ? g.dropCount(g.level + 1) + ' letters in ' : 'Next in ') + (per - w) + (per - w === 1 ? ' word' : ' words'); }
    put('lv', title, v => $('#lv').innerHTML = A.svg(v)); put('note', note, v => $('#lvnote').textContent = v); put('part', Math.round(part * 200), v => $('#lvbar').style.width = v / 2 + '%'); put('hot', hot, v => $('#levelbox').classList.toggle('hot', v));
    if (g.mode === 'attack' && g.timeLeft <= 10 && !g.over) put('tick', Math.ceil(g.timeLeft), () => S.play('tock'));
  }

  /* ==== Drawing ==== */
  function drawTileAt(t, x, y, state, extra) {
    const im = A.tile(t.kind === 'wild' && extra ? extra : t.ch, t.kind, state, px); c.drawImage(im, x, y, cell, cell);
  }
  function draw(dt) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, vw, vh); clockT += dt; const t = clockT;
    if (screen === 'menu' || screen === 'stars') { if (screen === 'menu') drawLogo(t); return; }
    if (!g) return;
    c.save(); if (shake > 0) { const m = shake * shake * 13; c.translate((Math.random() - .5) * m, (Math.random() - .5) * m); }
    const hide = screen === 'pause' && g.mode !== 'relaxed' && !lesson || count > 0 && screen === 'play';
    /* the danger line */
    const tall = g.over ? 0 : Math.max(...g.cols.map(q => q.length)), stuck = g.ledge.some(l => l.stuck), alarm = tall >= 8, flash = alarm ? .5 + .5 * Math.sin(t * (4 + strain * 5)) : 0, ly = rowY(T.rows) + cell;
    if (alarm) g.cols.forEach((q, k) => { if (q.length < 8) return; const gr = c.createLinearGradient(0, ly, 0, ly + cell * 4); gr.addColorStop(0, `rgba(255,70,80,${.2 + flash * .3})`); gr.addColorStop(1, 'rgba(255,70,80,0)'); c.fillStyle = gr; c.fillRect(colX(k), ly, cell, cell * 4); });
    c.strokeStyle = alarm ? `rgba(255,${50 + flash * 45 | 0},70,${.7 + flash * .3})` : 'rgba(255,110,110,.6)'; c.lineWidth = alarm ? 3 + flash * (2 + strain * 3) : 2.500; if (strain > .1) { c.save(); c.setLineDash([]); for (let i = 6; i >= 0; i--) { A.rr(c, wx - cell * .1, wy - cell * .02, cell * 7.200, cell * 11.100, cell * .3); c.lineWidth = cell * (.06 + i * .13); c.strokeStyle = `rgba(255,50,75,${strain * (.03 + .08 * (.4 + .6 * flash)) })`; c.stroke(); } c.restore(); c.lineWidth = 3 + flash * (2 + strain * 3); c.strokeStyle = `rgba(255,${50 + flash * 45 | 0},70,${.7 + flash * .3})`; } c.setLineDash([cell * .22, cell * .16]); c.lineCap = 'round'; c.beginPath(); c.moveTo(wx + 5, ly); c.lineTo(wx + cell * 7 - 5, ly); c.stroke(); c.setLineDash([]);
    /* tiles: only draw inside the shaft, so they slide in from behind its top edge */
    c.save(); c.beginPath(); c.rect(wx - 6, wy - 1, cell * 7 + 12, cell * 12); c.clip();
    const picked = new Map(g.sel.map((s, i) => [s.t.id, [i, s.as]])), centre = [];
    for (const l of g.ledge) {
      const x = colX(l.col), y = rowY(T.rows); c.save();
      if (l.stuck) { c.translate(x + cell / 2, y + cell * .9); c.rotate(Math.sin(t * 16) * .09); drawTileAt(l.t, -cell / 2, -cell * .9, hide ? 'blank' : ''); c.restore(); if (l.grace < 99) { c.strokeStyle = '#ff5f5f'; c.lineWidth = cell * .1; c.beginPath(); c.arc(x + cell / 2, y + cell / 2, cell * .42, -1.571, -1.571 + 6.283 * l.grace / T.grace); c.stroke(); } }
      else { const near = g.mode === 'relaxed' ? 0 : Math.max(0, 1 - g.timer / .6); c.globalAlpha = .62 + .38 * near; const q = .8 + near * .2; drawTileScaled(l.t, x, y + Math.sin(t * 3 + l.col) * cell * .02 * (1 - near), q, hide ? 'blank' : ''); c.restore(); }
    }
    g.cols.forEach((col, k) => {
      for (const tl of col) {
        const y = rowY(tl.y), x = colX(k); if (y < wy - cell) continue; const p = picked.get(tl.id); let up = lift.get(tl.id) || 0;
        if (p) centre[p[0]] = [x + cell * .16, y + cell * .13];
        c.globalAlpha = tl.landed || tl.intro ? 1 : g.sel.length ? .72 : .92;
        if (p || up) drawTileScaled(tl, x + (p && wrongT > 0 && !calm ? Math.sin(wrongT * 55) * cell * .07 : 0), y - up * cell * .1, 1 + up * .12 + (p && p[0] === g.sel.length - 1 ? .03 + Math.sin(t * 6) * .025 : 0), hide ? 'blank' : p ? 'sel' : '', p && p[1]); else drawTileAt(tl, x, y, hide ? 'blank' : '');
        if (p && wrongT > 0) { A.rr(c, x + 1, y, cell - 2, cell - 4, cell * .25); c.strokeStyle = '#ff3f55'; c.lineWidth = cell * .09; c.stroke(); }
        else if (!p && !hide && hover === tl.id) { A.rr(c, x + 1, y, cell - 2, cell - 4, cell * .25); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); }
        if (!tl.landed && g.freeze > 0 && !tl.intro) { A.rr(c, x + 2, y + 2, cell - 4, cell - 4, cell * .24); c.fillStyle = 'rgba(190,240,255,.5)'; c.fill(); }
        if (lesson && lesson.glow && lesson.glow.has(tl.id)) { const w = .5 + .5 * Math.sin(t * 6); A.rr(c, x + 1, y, cell - 2, cell - 4, cell * .25); c.strokeStyle = `rgba(255,255,255,${.45 + w * .55})`; c.lineWidth = 3 + w * 2; c.stroke(); }
      }
    }); c.globalAlpha = 1;
    /* Billy's climbing rope ties the picked letters together, in order */
    if (!hide && centre.length > 1) {
      for (const pass of [['rgba(30,5,50,.35)', .1], ['rgba(43,217,189,.8)', .055]]) { c.strokeStyle = pass[0]; c.lineWidth = cell * pass[1]; c.beginPath(); centre.forEach((q, i) => { if (!i) return c.moveTo(q[0], q[1]); const o = centre[i - 1], d = Math.hypot(q[0] - o[0], q[1] - o[1]); c.quadraticCurveTo((q[0] + o[0]) / 2, (q[1] + o[1]) / 2 + Math.min(cell * .5, d * .14), q[0], q[1]); }); c.stroke(); }
    }
    if (!hide) centre.forEach((q, i) => { c.beginPath(); c.arc(q[0], q[1], cell * .19, 0, 7); c.fillStyle = '#1d0f3d'; c.fill(); c.strokeStyle = '#2bd9bd'; c.lineWidth = cell * .045; c.stroke(); A.text(c, i + 1, q[0], q[1], cell * (i > 8 ? .19 : .23), '#fff'); });
    if (g.freeze > 0) { const f = Math.min(1, g.freeze); c.fillStyle = `rgba(150,225,255,${.1 * f})`; c.fillRect(wx, wy, cell * 7, cell * 11); c.strokeStyle = `rgba(210,245,255,${.75 * f})`; c.lineWidth = 2; for (let i = 0; i < 9; i++) A.flake(c, wx + cell * (.4 + i * .78), wy + ((i * 2.900 + t * .9) % 11) * cell, cell * .13); }
    c.restore();
    /* the slide: cracking tiles, then rolling pieces */
    for (const o of rocks) { const q = 1 - o.delay / o.full, j = calm ? 0 : q * cell * .05, x = o.x + (Math.random() - .5) * j, y = o.y + (Math.random() - .5) * j; c.drawImage(A.tile(o.ch, o.kind, '', px), x, y, cell, cell); A.cracks(c, o.k, x, y, cell, q * 1.300); }
    for (const o of shards) { c.save(); c.globalAlpha = Math.min(1, (1 - o.t / o.life) * 3); c.translate(o.x, o.y); c.rotate(o.a); A.shard(c, A.tile(o.ch, o.kind, '', px), o.b, cell * (1 - o.t / o.life * .25)); c.restore(); } c.globalAlpha = 1;
    /* flying tiles, dust and points */
    for (const o of ghosts) { if (o.delay > 0 && o.y > 0) { c.drawImage(A.tile(o.ch, o.kind, o.sel ? 'sel' : '', px), o.x - cell / 2, o.y - cell / 2, cell, cell); continue; } c.save(); c.translate(o.x, o.y); c.rotate(o.a); const k = o.sel ? Math.max(0, 1 - o.t * 1.300) : 1; c.globalAlpha = o.sel ? Math.min(1, k * 2) : 1; c.scale(k, k); c.drawImage(A.tile(o.ch, o.kind, o.sel ? 'sel' : '', px), -cell / 2, -cell / 2, cell, cell); c.restore(); }
    for (const p of bits) { c.globalAlpha = Math.min(1, p.t / p.life * (p.soft ? .55 : 1.600)); c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.r * (p.soft ? 1.600 - p.t / p.life * .6 : 1), 0, 7); c.fill(); } c.globalAlpha = 1;
    const lookAt = g.sel.length ? (kind === 'port' ? .8 : 1) : Math.sin(t * .5);
    const m = moodT > 0 && mood !== 'idle' ? mood : g.freeze > 0 ? 'cold' : stuck || strain > .9 ? 'panic' : strain > .6 ? 'worry' : strain > .25 ? 'uneasy' : 'idle'; A.billy(c, perch.x, perch.y, perch.k, m, t, lookAt);
    c.restore();
    for (const p of pops) { if (p.t < 0) continue; const q = p.t / p.life, k = Math.min(1, p.t * 9) * (1 + Math.max(0, .15 - p.t) * 2); c.globalAlpha = Math.min(1, (1 - q) * 3); A.text(c, p.txt, p.x, p.y - q * cell * 1.300, p.h * k, p.color, { edge: '#1d0f3d', edgeW: 2.200 }); } c.globalAlpha = 1;
    if (flashT > 0) { c.fillStyle = `rgba(235,248,255,${flashT * .9})`; c.fillRect(wx, wy, cell * 7, cell * 11); }
    if (banner && banner.big && screen === 'play') drawBoom(banner);
    else if (banner && screen === 'play') { const q = banner, k = Math.min(1, q.t * 7), out = Math.min(1, (q.life - q.t) * 4), W0 = cell * 6.500, h = Math.min(cell * (/slide/i.test(q.txt) || !q.sub ? 1.050 : .72), W0 * 7.300 / A.widthOf(q.txt)), x = wx + cell * 3.500, y = wy + cell * (q.sub && !/slide/i.test(q.txt) ? 2.100 : 3.600); const busy = g.sel.length > 0 || strain > .4; c.globalAlpha = out * (busy ? .5 : 1); const s = (busy ? .8 : 1) * (.6 + .4 * k) + Math.sin(k * 3.140) * .16; A.text(c, q.txt, x, y, h * s, q.color, { edge: '#1d0f3d', edgeW: 2.600 }); if (q.sub) { c.font = `800 ${Math.round(Math.max(14, cell * .33))}px ui-rounded,"Segoe UI",system-ui,sans-serif`; c.textAlign = 'center'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = '#1d0f3d'; c.strokeText(q.sub, x, y + h * .95 + 6); c.fillStyle = '#fff'; c.fillText(q.sub, x, y + h * .95 + 6); } c.globalAlpha = 1; }
    if (count > 0 && screen === 'play') A.text(c, Math.ceil(count / .8), wx + cell * 3.500, wy + cell * 5, cell * 2.200, '#ffd23f', { edge: '#1d0f3d', edgeW: 2 });
  }
  /* Landslide, Double Landslide, Avalanche: the letters drop in one by one, rattle, then fall away */
  const GAPW = A.widthOf('AA') - 2 * A.widthOf('A');
  function drawBoom(q) {
    const wide = Math.max(...q.lines.map(A.widthOf)), h = Math.min(cell * (q.big === 1 ? 1.050 : 1.250), cell * 6.700 * 7.300 / wide), k = h / 7.300, end = q.life - q.t, y0 = wy + cell * (q.big === 2 ? 2.600 : 3.100); for (const pass of [0, 1]) { let n = 0; q.lines.forEach((ln, r) => { let x = wx + cell * 3.500 - A.widthOf(ln) * k / 2; for (const ch of ln) { const w = A.widthOf(ch) * k, a = Math.max(0, Math.min(1, (q.t - n * .03) * 6)), hit = 1 - (1 - a) ** 3, out = calm ? 0 : Math.max(0, .3 - end + n * .012) * 3.300, rattle = calm ? 0 : Math.max(0, .75 - q.t) * cell * .07 * q.big; n++;
      if (a > 0) { c.globalAlpha = Math.min(1, a * 2) * Math.max(0, 1 - out * .9) * (calm ? Math.min(1, end * 4) : 1); c.save(); c.translate(x + w / 2 + Math.sin(q.t * 91 + n * 2) * .5 * rattle, y0 + r * h * 1.250 - (1 - hit) * cell * 3 + out * out * cell * 3 + Math.cos(q.t * 83 + n * 3) * .5 * rattle); c.rotate(((n % 2) - .5) * (.1 + out * .9)); A.text(c, ch, 0, 0, h, pass ? q.color : q.big === 3 ? '#1b4a86' : '#1d0f3d', pass ? null : { pen: 3.900 }); c.restore(); } x += w + GAPW * k; } }); }
    c.globalAlpha = Math.max(0, Math.min(1, q.t * 4 - 1.200, end * 4)); A.text(c, q.sub, wx + cell * 3.500, y0 + (q.lines.length - 1) * h * 1.250 + h * .98, cell * .5, '#fff', { edge: '#1d0f3d', edgeW: 2.600 }); c.globalAlpha = 1;
  }
  function drawTileScaled(t, x, y, k, state, as) { const s = cell * k; c.drawImage(A.tile(as || t.ch, t.kind, state, px), x + (cell - s) / 2, y + (cell - s) / 2, s, s); }
  /* The title: letters that tumbled down and settled, with Billy on top of the pile */
  function drawLogo(t, box, ctx) {
    const r = box || $('#logo').getBoundingClientRect(), k = ctx || c, big = Math.min(r.width / 6.700, r.height / 2.900), sm = Math.min(r.width / 9.300, big * .8), mid = r.left + r.width / 2, base = r.top + r.height;
    const row = (word, y, s, gap, seed) => [...word].forEach((ch, i) => { const q = LL.rng(seed + i), a = (q() - .5) * .22, drop = calm || box ? 1 : Math.min(1, Math.max(0, t * 1.700 - i * .09 - (seed > 50 ? 0 : .5))), e = 1 - (1 - drop) ** 3, bob = box ? 0 : Math.sin(t * 1.800 + i) * s * .012; k.save(); k.translate(mid + ((i - (word.length - 1) / 2) * gap + (seed > 50 ? 0 : i === 5 ? .16 : -.16)) * s, y - (1 - e) * r.height * 1.300 + bob + (q() - .5) * s * .1); k.rotate(a + (1 - e) * 3); k.scale(s / 100, s / 100); k.translate(-50, -50); A.drawTile(k, ch, seed < 50 && i === 0 ? 'gold' : null, ''); if (seed < 50 && i === 5) A.tick(k, -15, 16, 40); k.restore(); });
    row('wordslide', base - sm * .6, sm, 1, 60); row('billys', base - sm * 1.150 - big * .5, big * .98, 1.020, 20);
    A.billy(k, mid, base - sm * 1.150 - big * .98, Math.max(.3, (r.height - sm * 1.150 - big) / 124), t > 1.300 && t < 2.600 ? 'cheer' : 'idle', t, Math.sin(t * .7));
  }

  /* ==== The clock ==== */
  let lastTock = 9;
  function stepFx(dt) {
    shake = Math.max(0, shake - dt * 1.250); wrongT -= dt; flashT -= dt;
    for (let i = rocks.length; i--;) if ((rocks[i].delay -= dt) <= 0) { smash(rocks[i]); rocks.splice(i, 1); }
    for (let i = shards.length; i--;) { const o = shards[i], floor = rowY(0) + cell * .86; if ((o.t += dt) > o.life) { shards.splice(i, 1); continue; } o.vy += 1500 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.va * dt; if (o.y > floor && o.vy > 0 && o.hops < 3) { o.y = floor; o.vy *= -.36; o.vx *= .75; o.va *= -.6; o.hops++; } } moodT -= dt; if (sayT > 0 && (sayT -= dt) <= 0) $('#say').classList.remove('on');
    for (const [id, v] of lift) v - dt * 6 > 0 ? lift.set(id, v - dt * 6) : lift.delete(id);
    for (let i = ghosts.length; i--;) { const o = ghosts[i]; if ((o.delay -= dt) > 0) continue; o.t += dt; o.vy += 1500 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.va * dt; if (o.y > vh + cell || o.sel && o.t > .77) ghosts.splice(i, 1); }
    for (let i = bits.length; i--;) { const p = bits[i]; if ((p.t -= dt) <= 0) { bits.splice(i, 1); continue; } p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    for (let i = pops.length; i--;) if ((pops[i].t += dt) > pops[i].life) pops.splice(i, 1);
    if (banner && (banner.t += dt) > banner.life) banner = null;
  }
  let dangerSaid = 0;
  function advance(dt) {
    if (count > 0) { count -= dt; const n = Math.ceil(count / .8); if (n < lastTock) { lastTock = n; S.play('tock'); } if (count <= 0) chips(); }
    else if (!g.over) {
      acc += dt; let level = g.level, frozen = g.freezeTurns; while (acc >= 1 / 60) { acc -= 1 / 60; g.update(1 / 60); if (g.over) break; } g.takeEvents().forEach(hear);
      if (g.level !== level || g.freezeTurns !== frozen) chips();
      /* Pressure: 0 is calm, 1 is a full column. Everything nervous (glow, heartbeat, Billy) follows it. */
      if (!g.over && !lesson) {
        const tall = Math.max(...g.cols.map(q => q.filter(t => t.landed).length)), want = g.ledge.some(l => l.stuck) ? 1 : Math.max(0, Math.min(1, (tall - 6.500) / 3.500)); strain += (want - strain) * Math.min(1, dt * 3);
        if (g.mode !== 'relaxed' && strain > .4 && (beatT -= dt) <= 0) { S.play('beat', strain); beatT = 1.700 - strain * .85; }
        if (want >= .7 && !wasTight) wasTight = true; if (wasTight && want < .2) { wasTight = false; S.play('relief'); chat('relief', 3); }
        if (strain > .3 && g.elapsed - dangerSaid > 14 && chat(strain > .65 ? 'danger' : 'uneasy', 6)) dangerSaid = g.elapsed;
        if (strain < .2 && clockT - lastWordAt > 15 && chat('idle', 26, 3.600)) lastWordAt = clockT;
      }
      if (!lesson && g.level > level) checkGoals();
      if (lesson && lesson.wait && (lesson.wait -= dt) <= 0) { if (++lesson.i >= LESSON.length) return lessonDone(); lessonLoad(); }
    } else if (endAt > 0 && (endAt -= dt) <= 0) { endAt = 0; showEnd(); }
    hud(dt);
  }
  function frame(now) {
    raf = 0; const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now;
    if (screen === 'play' && g) advance(dt); stepFx(dt); draw(dt);
    if (screen !== 'pause' && !asleep) raf = requestAnimationFrame(frame); else last = 0;
  }
  function kick() { if (!raf && !asleep) { last = 0; raf = requestAnimationFrame(frame); } }

  /* ==== Taps and keys ==== */
  const well = $('#well');
  function tileAt(x, y) {
    const k = Math.floor((x - wx) / cell); if (k < 0 || k >= T.cols) return null; let best = null, near = cell * .62;
    for (const t of g.cols[k]) { if (!t.landed) continue; const d = Math.abs(y - (rowY(t.y) + cell / 2)); if (d < near) { near = d; best = t; } } return best;
  }
  well.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const t = canPlay() && tileAt(e.clientX, e.clientY); hover = t ? t.id : null; });
  well.addEventListener('pointerleave', () => hover = null);
  well.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); if (!canPlay()) return; S.wake(); const t = tileAt(e.clientX, e.clientY); if (t) pick(t.id); });
  document.addEventListener('contextmenu', e => { if (screen === 'play') e.preventDefault(); });
  $('#chips').addEventListener('animationend', e => { if (e.target === e.currentTarget) e.target.classList.remove('good', 'bad'); });
  $('#send').onclick = send; $('#clear').onclick = wipe; $('#pausebtn').onclick = pause; $('#skip').onclick = () => lessonDone();
  document.addEventListener('click', e => {
    const q = e.target.closest('button'); if (!q) return; S.wake(); if (q.dataset.mode) { S.play('ui'); play(q.dataset.mode); } else if (q.dataset.do) { S.play('ui'); DO[q.dataset.do](); }
    if (e.detail && q.isConnected) q.blur();          // so Enter goes back to sending words
  });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key, onBtn = document.activeElement && /^(BUTTON|A)$/.test(document.activeElement.tagName);
    if (screen === 'play') {
      if (k === 'Tab') return; S.wake();
      if (/^[a-z]$/i.test(k)) { e.preventDefault(); if (!e.repeat) typed(k.toLowerCase()); }
      else if (k === 'Enter') { if (onBtn && !(g && g.sel.length)) return; e.preventDefault(); if (!e.repeat) send(); }
      else if (k === 'Backspace') { e.preventDefault(); back(); }
      else if (k === 'Escape') { e.preventDefault(); if (!e.repeat && !wipe()) pause(); }
    } else if (k === 'Escape' && !e.repeat) { if (screen === 'pause') resume(); else if (screen === 'stars') show('menu'); else if (screen === 'end' && performance.now() > endLock) DO.menu(); }
    else if (k === 'Enter' && !onBtn && !e.repeat) { if (screen === 'pause') resume(); else if (screen === 'end' && performance.now() > endLock) begin(g.mode); else if (screen === 'ready') DO.afterlesson(); else if (screen === 'stars') show('menu'); }
  });
  addEventListener('blur', () => { if (screen === 'play') pause(); });
  document.addEventListener('visibilitychange', () => { asleep = document.hidden; if (document.hidden) { pause(); S.sleep(); } else { if (screen !== 'pause') S.wake(); kick(); } });
  addEventListener('resize', () => { layout(); kick(); });

  /* ==== Start ==== */
  const NAMES = ['Quick clear', 'Bonus points', 'Undercut', 'Landslide', 'Double landslide', 'Avalanche'], WHAT = ['', '', 'Clears the tiles underneath', 'Clears the bottom row', 'Clears the bottom two rows', 'Three rows, and a 5s freeze'];
  $('#ladder').innerHTML = `<h3>${A.svg('Word power')}</h3>` + NAMES.map((n, i) => `<div><i>${A.svg(i === 5 ? '8+' : String(i + 3))}</i><b>${n}</b><em>${fmt(LL.basePoints(i + 3))}</em>${WHAT[i] ? `<small style="grid-column:2/4;font-size:13px;line-height:1.25">${WHAT[i]}</small>` : ''}</div>`).join('') + $('#pause .legend').outerHTML;
  all('[data-g]').forEach(e => { e.setAttribute('aria-label', e.dataset.g); e.innerHTML = A.svg(e.dataset.g); });
  all('[data-tile]').forEach(e => { const [ch, k] = e.dataset.tile.split(','); e.src = A.tileURL(ch, k); });
  toggles(); menu(); layout(); show('menu');
  LL.debug = { line, get g() { return g; }, get screen() { return screen; }, advance(s) { for (let i = 0; i < s * 30; i++) { if (screen === 'play' && g) advance(1 / 30); stepFx(1 / 30); } draw(0); }, drawLogo, cell: () => cell, at: id => { const f = g.find(id); return [colX(f.c) + cell / 2, rowY(f.t.y) + cell / 2]; } };
})();
