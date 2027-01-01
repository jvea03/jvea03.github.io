/* Checks the rules, then lets pretend players play every mode.
     node tools/simtest.js            everything (rules, then the three modes side by side)
     node tools/simtest.js rules      just the rules
     node tools/simtest.js survival   just one mode (also: attack, relaxed)   */
const path = require('path'), { spawn } = require('child_process');
const what = process.argv[2] || 'all';
if (what === 'all') {
  let bad = 0, left = 4;
  for (const w of ['rules', 'survival', 'attack', 'relaxed']) {
    const p = spawn(process.execPath, [__filename, w]); let out = '';
    p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d);
    p.on('close', c => { console.log(out.trimEnd()); if (c) bad++; if (!--left) { console.log(bad ? 'FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0); } });
  }
  return;
}
for (const f of ['dictionary', 'words', 'engine']) require(path.join(__dirname, '../js', f + '.js'));
const { LL } = globalThis, { Game, T, words: W } = LL; W.unpack();
let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; console.log('  FAIL:', msg); } };
const run = (g, s) => { for (let i = 0; i < s * 60; i++) g.update(1 / 60); };

/* Things that must be true at every moment of every game */
function sane(g, tag) {
  const ids = new Set();
  g.cols.forEach((c, k) => {
    if (c.length > T.rows) ok(false, tag + ' column ' + k + ' holds ' + c.length);
    c.forEach((t, r) => {
      if (ids.has(t.id)) ok(false, tag + ' same tile twice'); ids.add(t.id);
      const floor = r ? c[r - 1].y + 1 : 0;
      if (t.y < floor - 1e-4) ok(false, tag + ' tiles overlap ' + t.y + ' < ' + floor);
    });
  });
  for (const s of g.sel) if (!ids.has(s.t.id)) ok(false, tag + ' picked tile vanished');
  checks++;
}

if (what === 'rules') {
  /* a board from rows of text, bottom row last; '.' is empty, capital = gold, '?' = wild, digits mark nothing */
  const board = (...rows) => { const g = new Game('lesson', 1); rows.reverse().forEach(r => [...r].forEach((ch, c) => { if (ch === '.') return; const t = g.make(ch.toLowerCase(), ch === '?' ? 'wild' : ch !== ch.toLowerCase() ? 'gold' : null); t.y = g.cols[c].length; t.landed = true; g.cols[c].push(t); })); return g; };
  const say = (g, w) => { for (const c of w) if (!g.type(c)) return { ok: false, why: 'missing ' + c }; return g.submit(); };
  let g, r;
  for (const w of ['cat', 'cats', 'running', 'jumped', 'boxes', 'stories', 'happiest', 'landslide', 'avalanche', 'quiz', 'children', 'mountains', 'extraordinary']) ok(W.has(w), 'should know ' + w);
  for (const w of ['london', 'xqz', 'nasa', 'usa', 'tv', 'zzz', 'germany', 'fbi', 'asdf']) ok(!W.has(w), 'should not know ' + w);
  const lens = {}; for (const w of W.all.keys()) lens[w.length] = (lens[w.length] || 0) + 1; ok(!lens[2] && lens[15] > 0, 'word lengths');

  g = board('dogsxyz', 'catbirb'); r = say(g, 'cat'); ok(r.ok && r.points === 30 && r.gone.length === 3 && g.tiles() === 11, '3 letters'); run(g, 2);
  ok(g.settled() && g.cols[0][0].ch === 'd' && g.cols[0][0].y === 0, 'tiles above fall to the floor'); ok(g.sel.length === 0 && g.submit().why === 'short' && g.score === 30, 'pressing Enter again scores nothing');
  g = board('catsbbb'); r = say(g, 'cats'); ok(r.points === 80 && r.effect === 'bonus', '4 letters');
  g = board('ab'); ok(say(g, 'ab').why === 'short', '2 letters refused');
  g = board('bcdfghj'); ok(say(g, 'bcd').why === 'unknown' && g.tiles() === 7 && g.sel.length === 3 && g.score === 0, 'nonsense keeps tiles and picks');
  g = board('stonekk', 'xxxxxxx', 'zzzzzzz'); r = say(g, 'stone'); ok(r.points === 150 && r.gone.length === 10 && g.tiles() === 11, '5 letters undercut: ' + r.gone.length);
  g = board('s..n...', 't..e...', 'o..k...'); r = say(g, 'stone'.slice(0, 5)); ok(r.ok && r.gone.length === 6, 'undercut skips picked tiles: ' + (r.gone && r.gone.length));
  g = board('stonekk'); r = say(g, 'stone'); ok(r.ok && r.gone.length === 5, 'undercut on the floor clears only the word');
  g = new Game('survival', 3); g.cols = board('mountai', 'ns.....', 'bcdfghj', 'klmnpqr', 'bcdfghj', 'klmnpqr', 'bcdfghj', 'klmnpqr').cols; r = say(g, 'mountains'); ok(r.points === 1200 && r.effect === 'avalanche' && g.freeze === 5 && g.stats.avalanches === 1 && !g.stats.slides, '9 letters: avalanche, freeze 5s, 1200 points: ' + r.points);
  { const n = g.ledge.length, tl = g.timer; run(g, 4.9); ok(g.ledge.length === n && g.timer === tl && g.tiles() === 21, 'nothing arrives while frozen'); run(g, 6); ok(g.tiles() + g.ledge.length > 1, 'letters return after the freeze'); }
  g = new Game('survival', 3); g.cols = board('avalanc', 'he.....').cols; g.ledge = []; r = say(g, 'avalanche'); run(g, 3); ok(g.freeze > 0 && g.tiles() >= 18 && g.tiles() <= 24, 'an avalanche on a low board still leaves letters to play: ' + g.tiles());
  g = board('boulder', 'abcdefg', 'hijklmn', 'opqrstu'); r = say(g, 'boulder'); ok(r.points === 500 && r.gone.length === 21 && g.tiles() === 7 && r.effect === 'slide2' && g.stats.slides === 1, '7 letters clear two rows: ' + r.gone.length);
  g = board('planetz', 'abcdfgh', 'hijkmno', 'opqrsuv'); r = say(g, 'planet'); ok(r.points === 300 && r.gone.length === 13 && g.tiles() === 15 && r.effect === 'slide', '6 letters clear the bottom row: ' + r.gone.length); ok(g.cols[0][0].ch === 'h', 'the bottom row is the one that goes');
  ok(g.stats.spelled === 6 && g.stats.bestName === 'planet', 'stats for the end screen');
  g = board('mountai', 'nsbcdfg', 'hijklmn', 'opqrstu', 'bcdfghj'); r = say(g, 'mountains'); ok(r.gone.filter(x => x.why === 'slide').length === 21 && g.tiles() === 5, 'an avalanche clears three rows');
  g = board('Catsbbb'); r = say(g, 'cat'); ok(r.points === 60 && r.gold, 'gold doubles'); g = board('CATsbbb'); r = say(g, 'cat'); ok(r.points === 60, 'several golds still only double');
  g = board('?at....'); r = say(g, 'cat'); ok(r.ok && r.word === 'cat', 'typing uses a wildcard');
  g = board('q?zk...'); g.cols.forEach(c => c[0] && g.toggle(c[0].id)); ok(g.submit().why === 'unknown', 'a wildcard cannot save nonsense');
  g = board('c?tc...'); g.cols.forEach((c, i) => i < 3 && g.toggle(c[0].id)); r = g.submit(); ok(r.ok && /^c.t$/.test(r.word), 'a tapped wildcard finds a word: ' + r.word);
  g = board('cct....'); ok(g.type('t') && !g.type('t'), 'one tile cannot be used twice'); const id = g.cols[0][0].id; g.toggle(id); g.toggle(id); ok(g.sel.length === 1, 'tapping again puts it back');
  g.sel.push(g.sel[0], g.sel[0]); ok(g.submit().why === 'stale' && g.score === 0, 'a forged double pick is refused');
  g = new Game('survival', 5); run(g, 3); { const t = g.cols[2][0]; g.toggle(t.id); run(g, 6); ok(g.sel.length === 1 && g.sel[0].t === t, 'picks survive new letters'); }
  { const f = new Game('survival', 5); f.cols[0][0].landed = false; ok(f.toggle(f.cols[0][0].id) === null, 'falling letters cannot be picked'); }
  g = new Game('survival', 9); run(g, 400); ok(g.over && g.over.why === 'overflow', 'doing nothing ends in overflow'); { const s = g.score; ok(g.submit().why === 'over' && g.type('e') === null && g.score === s, 'no scoring after the end'); }
  g = new Game('attack', 9); let n = 0; while (!g.over && n++ < 60 * 200) { g.update(1 / 60); if (n % 200 === 0) { const w = W.find(landed(g), 3, 5, 1, g.rng)[0]; if (w) say(g, w); } } ok(g.over.why === 'time' && Math.abs(g.elapsed - 120) < .1, 'time attack stops at two minutes');
  g = new Game('relaxed', 9); run(g, 60); ok(g.tiles() === 28 && g.ledge.length === 4 && !g.over, 'relaxed waits for you');

  /* Letters: 40 thousand dealt onto a moving board */
  const rng = LL.rng(4), d = new W.Dealer(rng), count = {}, b = []; let runC = 0, worst = 0, sp = 0, N = 40000;
  for (let i = 0; i < N; i++) { const c = d.next(b); if (d.kind()) sp++; count[c] = (count[c] || 0) + 1; b.push(c); if (b.length > 34) b.splice(Math.floor(rng() * 34), 1); runC = W.isVowel(c) ? 0 : runC + 1; worst = Math.max(worst, runC); }
  const v = [...'aeiou'].reduce((a, c) => a + count[c], 0) / N, rare = [...'jqxz'].reduce((a, c) => a + (count[c] || 0), 0) / N;
  ok(v > .36 && v < .44, 'vowel share ' + v); ok(rare > .005 && rare < .03, 'rare share ' + rare); ok(worst <= 3, 'consonants in a row ' + worst); ok(sp / N > .04 && sp / N < .1, 'special share ' + sp / N);
  console.log('letters: vowels ' + (v * 100).toFixed(1) + '%, j/q/x/z ' + (rare * 100).toFixed(1) + '%, special ' + (sp / N * 100).toFixed(1) + '%, most consonants in a row ' + worst);
  /* What a player faces: a 32-letter board that keeps changing, dealt the way the game deals */
  { const q = new W.Dealer(LL.rng(8)); let bd = [], sh = [], lo = [], twin = 0; for (let i = 0; i < 3000; i++) { bd.push(q.helpful(bd)); if (bd.length > 32) bd.splice(Math.floor(rng() * 32), 1); if (i > 60 && i % 10 === 0) { sh.push(W.countEasy(bd, 3, 5, 9999)); lo.push(W.countEasy(bd, 6, 8, 9999)); const k = {}; bd.forEach(c => k[c] = (k[c] || 0) + 1); if ([...'jqxzvkw'].some(c => k[c] > 2)) twin++; } }
    const m = a => a.sort((x, y) => x - y)[a.length >> 1]; console.log('boards: everyday words of 3-5 letters ' + m(sh) + ' (worst ' + sh[0] + '), of 6-8 letters ' + m(lo) + ' (worst ' + lo[0] + ')'); ok(sh[0] >= 40, 'poorest board ' + sh[0]); ok(!twin, 'too many awkward letters ' + twin); }
  let low = 99; for (let s = 0; s < 150; s++) for (const m of ['survival', 'attack', 'relaxed']) { const q = new Game(m, s); low = Math.min(low, W.find(q.cols.flat().map(t => t.ch), 3, 8, 40).length); } ok(low >= 30, 'fewest words on a starting board ' + low);
  console.log('rules: ' + checks + ' checks, ' + fails + ' failed'); process.exit(fails ? 1 : 0);
}
function landed(g) { return g.cols.flatMap(c => c.filter(t => t.landed).map(t => t.kind === 'wild' ? '?' : t.ch)); }

/* Pretend players: how long they take over a word and how long their words are */
const PLAYERS = {
  beginner: { think: 6.5, perLetter: .5, lens: [3, 3, 3, 4, 4] },
  regular: { think: 4.2, perLetter: .35, lens: [3, 4, 4, 5, 5, 6] },
  expert: { think: 3.4, perLetter: .25, lens: [4, 5, 5, 6, 6, 7, 8] },
  shorty: { think: 1.9, perLetter: .25, lens: [3] }
};
function play(mode, p, seed) {
  const g = new Game(mode, seed), rng = LL.rng(seed + 99), cap = mode === 'relaxed' ? 400 : 20 * 60; let wait = 2;
  while (!g.over && (mode === 'relaxed' ? g.stats.words : g.elapsed) < cap) {
    g.update(1 / 60); g.takeEvents(); if (g.over) break;
    if (!(++play.n % 30)) sane(g, mode);
    if ((wait -= 1 / 60) > 0) continue;
    const want = p.lens[Math.floor(rng() * p.lens.length)], ls = landed(g); let w;
    for (let n = want; n >= 3 && !w; n--) w = W.find(ls, n, n, 1, rng)[0];
    if (!w) { wait = 1; if (mode === 'relaxed' && g.settled()) { g.stuckWords = true; break; } continue; }
    for (const c of w) g.type(c);
    const r = g.submit(); if (!r.ok) ok(false, mode + ' refused ' + w + ' ' + r.why);
    wait = mode === 'relaxed' ? .6 : (p.think + p.perLetter * w.length) * (.6 + rng() * .8);
  }
  if (!g.over && g.stuckWords) ok(false, mode + ' ran out of words, seed ' + seed);
  return g;
}
play.n = 0;
const mid = a => a.sort((x, y) => x - y)[Math.floor(a.length / 2)], GAMES = +process.argv[3] || 24;
for (const [name, p] of Object.entries(PLAYERS)) {
  const gs = []; for (let s = 0; s < GAMES; s++) gs.push(play(what, p, s * 7 + 1));
  const m = f => mid(gs.map(f));
  console.log(what.padEnd(9) + name.padEnd(9) + ' score ' + String(m(g => g.score)).padStart(6) + '  words ' + String(m(g => g.stats.words)).padStart(4) + '  level ' + String(m(g => g.level)).padStart(3) + '  slides ' + String(m(g => g.stats.slides)).padStart(3) + '  avalanches ' + String(m(g => g.stats.avalanches)).padStart(2) + '  time ' + (m(g => g.elapsed) / 60).toFixed(1) + 'm  (' + (Math.min(...gs.map(g => g.elapsed)) / 60).toFixed(1) + ' to ' + (Math.max(...gs.map(g => g.elapsed)) / 60).toFixed(1) + ')  ended ' + gs.filter(g => g.over).length + '/' + GAMES + '  on overflow ' + gs.filter(g => g.over && g.over.why === 'overflow').length);
}
process.exit(fails ? 1 : 0);
