// Everything around the fights: picking fighters and places, story mode and its little scenes, stars, unlocks and controls.
// game.js calls B.book.open(core) once and hands over what this needs.
(function (root) {
  const B = root.FTB, { art, input, stage, extra } = B, { FX, words, star } = stage, $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s)), pick = a => a[Math.random() * a.length | 0], LV = ['easy', 'normal', 'hard'];
  let C, save, S;                      // C: the core, S: the save
  const name = id => B.FIGHTERS[id].name, el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

  // ---------- what has been earned ----------
  const told = () => Object.keys(S.tale).filter(id => B.FIGHTERS[id]).length;                                 // different stories finished
  const open = id => { const d = B.FIGHTERS[id]; return d.secret ? !!S.freed : !d.locked || told() >= d.locked; };
  const cast = () => B.ROSTER.filter(open), places = () => Object.keys(B.ARENAS).filter(k => !B.ARENAS[k].secret || S.freed);
  const stars = () => B.GOALS.filter(g => S.g[g.k]).length;
  const goalName = g => g.tale ? (open(g.tale) ? B.TALES[g.tale].title : g.tale === 'goose' ? 'A torn-out page' : 'A story you haven’t unlocked yet') : g.name;
  let toasts = [], fresh = [];
  function award(k) { if (S.g[k]) return; S.g[k] = 1; save(); const g = B.GOALS.find(q => q.k === k); fresh.push(g); toasts.push('★ ' + goalName(g)); if (toasts.length === 1) toast(); }
  function toast() { const t = $('#toast'); if (!toasts.length) { t.hidden = true; return; } t.textContent = toasts[0]; t.hidden = false; t.classList.remove('in'); void t.offsetWidth; t.classList.add('in'); C.play('star'); setTimeout(() => { toasts.shift(); toast(); }, 2300); }
  const count = (k, n) => { S.n[k] = (S.n[k] || 0) + (n || 1); return S.n[k]; };

  // Watches a fight against the computer for anything worth a star.
  let ultAt = -1e9;
  function watch(e, m) {
    if (C.mode !== 'solo' && C.mode !== 'tale') return; const f = m.f[0];
    if (e.type === 'ult' && !e.side) ultAt = C.clock; if (e.type === 'round') ultAt = -1e9;
    if (e.type === 'hit' && e.by === 0) { if (e.combo >= 5) award('combo'); if (e.caught && count('counter') >= 10) award('counter'); }
    if (e.type === 'free' && e.side === 0 && count('escape') >= 3) award('escape');
    if (e.type === 'ko' && e.winner === 0) { if (e.perfect) award('perfect'); if (f.hp / f.def.hp <= .12) award('close'); if (e.how === 'ko' && C.clock - ultAt < 330) award('happy'); }
  }
  function won() { const f = C.m.f[0]; S.n.who = Object.assign({}, S.n.who, { [f.def.id]: 1 }); S.n.where = Object.assign({}, S.n.where, { [B.arena.now]: 1 }); if (Object.keys(S.n.who).length >= 8) award('cast'); if (B.OPEN.every(k => S.n.where[k])) award('tour'); if (C.mode === 'solo') { if (S.level === 'hard') award('tough'); if (S.hazards) award('weather'); } save(); }

  // ---------- picking fighters: one screen, one set of portraits, both players ----------
  const COLS = 6; let kind = 'solo', cur = [0, 1], set = [false, false], cells = [], big = [null, null];
  const grid = () => [...B.PICK, 'dice'], twoUp = () => kind === 'duo', turnOf = () => kind === 'tale' ? 0 : set[0] ? 1 : 0;
  function choose(k) {
    kind = k; set = [false, false]; const g = grid(); cur = S.picks.map((p, i) => Math.max(0, g.indexOf(open(p) ? p : ['red', 'wolf'][i])));
    const box = $('#roster'); box.innerHTML = ''; cells = g.map((id, i) => { const b = el('button', 'cell'); b.dataset.cell = i; b.tabIndex = -1; const c = el('canvas'); b.append(c, el('i', 'p1tag'), el('i', 'p2tag')); const d = B.FIGHTERS[id]; b.setAttribute('aria-label', id === 'dice' ? 'Anybody' : open(id) ? d.name : 'Locked'); if (S.tale[id]) b.append(el('s', 'medal m' + S.tale[id], '★')); box.append(b); return b; });
    $('#select').dataset.kind = k; C.show('select'); mark(); cells.forEach((b, i) => paint(b, g[i]));
  }
  function paint(b, id) {
    const c = b.firstChild, w = c.clientWidth || 80, r = Math.min(2, root.devicePixelRatio || 1); c.width = c.height = Math.round(w * r); const x = c.getContext('2d'), k = c.width / 108; x.setTransform(k, 0, 0, k, c.width / 2, c.height / 2); const look = C.LOOK[id];
    if (id === 'dice') { x.fillStyle = '#8fd8ea'; x.fillRect(-60, -60, 120, 120); x.save(); x.rotate(-.12); x.fillStyle = '#fff4e0'; x.lineWidth = 6; x.strokeStyle = art.INK; x.lineJoin = 'round'; x.beginPath(); x.rect(-27, -27, 54, 54); x.fill(); x.stroke(); x.fillStyle = '#ef4a4a'; for (const [a, d] of [[-13, -13], [13, 13], [0, 0], [13, -13], [-13, 13]]) { x.beginPath(); x.arc(a, d, 5.5, 0, 7); x.fill(); } x.restore(); return; }
    if (!open(id)) { x.fillStyle = '#6a5a72'; x.fillRect(-60, -60, 120, 120); } else { x.fillStyle = look.c; x.fillRect(-60, -60, 120, 120); x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.moveTo(-60, 60); x.lineTo(60, -60); x.lineTo(60, 60); x.fill(); }
    if (id === 'goose' && !open(id)) { x.save(); x.fillStyle = '#4a3a52'; x.beginPath(); x.moveTo(-60, -60); for (let i = 0; i < 9; i++) x.lineTo(-60 + i * 15, -44 + (i * 37 % 17)); x.lineTo(60, 44); for (let i = 8; i >= 0; i--) x.lineTo(-60 + i * 15, 42 + (i * 23 % 13)); x.closePath(); x.fill(); x.restore(); C.need('shot').then(() => { x.save(); x.rotate(.6); x.scale(.52, .52); art.stamp(x, 'shot.plume'); x.restore(); }); return; }
    C.need(id).then(() => { x.save(); if (!open(id)) x.filter = 'brightness(0) opacity(.72)'; x.translate(...[0, 6]); x.scale(look.face, look.face); x.translate(...look.at); B.mug(x, id, 'idle', 0, false, 'edge', 0, 0); B.mug(x, id, 'idle', 0, false, 'top', 0, 0); x.restore(); if (!open(id)) { x.fillStyle = '#ffd84a'; x.strokeStyle = art.INK; x.lineWidth = 5; x.beginPath(); x.arc(0, 14, 10, Math.PI, 0); x.stroke(); x.beginPath(); x.rect(-15, 14, 30, 24); x.stroke(); x.fill(); x.fillStyle = art.INK; x.fillRect(-2, 21, 4, 10); } });
  }
  const at = i => grid()[cur[i]];
  function mark() {
    cells.forEach((b, i) => { const a = cur[0] === i, z = kind !== 'tale' && cur[1] === i && (twoUp() || set[0]); b.classList.toggle('on0', a); b.classList.toggle('on1', z); b.classList.toggle('set0', a && set[0]); b.classList.toggle('set1', z && set[1]); b.querySelector('.p1tag').textContent = a ? twoUp() ? '1P' : 'You' : ''; b.querySelector('.p2tag').textContent = z ? twoUp() ? '2P' : 'Rival' : ''; });
    [0, 1].forEach(i => { const id = at(i), d = B.FIGHTERS[id], ok = d && open(id), box = $$('.who')[i]; box.hidden = kind === 'tale' && i === 1; box.classList.toggle('ready', set[i]); box.classList.toggle('later', i === 1 && !twoUp() && !set[0]); box.querySelector('b').textContent = id === 'dice' ? 'Anybody' : ok ? d.name : id === 'goose' ? '???' : 'Locked'; box.querySelector('small').textContent = id === 'dice' ? 'Lucky dip' : ok ? d.style : ''; });
    const t = twoUp() ? 0 : turnOf(), id = at(t), d = B.FIGHTERS[id]; $('#selHead').textContent = kind === 'tale' ? 'Whose story?' : twoUp() ? 'Choose your fighters' : set[0] ? 'Choose a rival' : 'Choose your fighter';
    const lock = d && !open(id); $('#selNote').textContent = lock ? d.secret ? 'This page has been torn out. There is a feather where it was.' : `Finish story mode with ${d.locked === 1 ? 'any fighter' : d.locked + ' different fighters'} to meet them. (${told()} so far)` : twoUp() ? padNote() : id === 'dice' ? 'Let the book decide.' : kind === 'tale' ? B.TALES[id].title + (S.tale[id] ? ' · Finished on ' + B.LEVELS[LV[S.tale[id] - 1]].name : '') : d.blurb;
    const go = $('#selGo'); go.disabled = !!lock; go.textContent = twoUp() ? set[0] ? 'Lock in player 2' : 'Lock in player 1' : kind === 'tale' ? 'Read this one' : set[0] ? 'Fight them' : 'Choose';
  }
  function padNote() { const n = input.pads().length, K = input.NAMES; return !n && (input.last === 'touch' || root.matchMedia('(pointer: coarse)').matches) ? 'Two players needs a keyboard, or controllers.' : n > 1 ? 'Two controllers found: one each. A to choose, B to change your mind.' : n ? `Player 1: ${K.keys.move} ${K.keys.jump} ${K.keys.crouch}, then J. Player 2: controller.` : 'Player 1: A D W S, then J. Player 2: arrow keys, then Enter.'; }
  function move(k, who) {
    const i = twoUp() ? who : turnOf(); if (set[i]) return; const n = cells.length; let c = cur[i]; const row = Math.floor(c / COLS), col = c % COLS, rows = Math.ceil(n / COLS);
    if (k === 'l') c = row * COLS + (col + COLS - 1) % COLS; if (k === 'r') c = row * COLS + (col + 1) % COLS; if (k === 'u') c = (row + rows - 1) % rows * COLS + col; if (k === 'd') c = (row + 1) % rows * COLS + col; cur[i] = Math.min(n - 1, c); C.play('move'); mark();
  }
  function lock(who) {
    const i = twoUp() ? who : turnOf(); if (set[i]) return; let id = at(i); if (id === 'dice') { const l = cast().filter(k => k !== S.picks[1 - i]); id = pick(l); cur[i] = grid().indexOf(id); } if (!open(id)) { C.play('block'); const b = cells[cur[i]]; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; }
    set[i] = true; S.picks[i] = id; C.play(i ? 'big' : 'ding'); if (big[i]) big[i].cheer = 70; mark(); if (kind === 'tale' || set[0] && set[1]) { save(); setTimeout(() => { if (C.screen === 'select' && set[0]) setup(); }, 420); }
  }
  function undo(who) { const i = twoUp() ? who : set[1] ? 1 : 0; if (set[i]) { set[i] = false; C.play('move'); mark(); } else C.act('title'); }
  function tapCell(i) { const p = twoUp() ? set[0] ? 1 : 0 : turnOf(); if (set[p]) return; if (cur[p] === i && (twoUp() || p === 0 || set[0]) && tapped === p + ':' + i) { lock(p); return; } tapped = p + ':' + i; cur[p] = i; C.play('move'); mark(); }
  let tapped = '';
  // The two big puppets either side of the portraits.
  function puppets() {
    $$('.who canvas').forEach((c, i) => {
      const id = at(i); if (!c.clientWidth || c.parentNode.hidden) return; const r = Math.min(2, root.devicePixelRatio || 1), cw = Math.round(c.clientWidth * r), ch = Math.round(c.clientHeight * r); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } const g = c.getContext('2d'), s = Math.min(ch / 500, cw / 330); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); if (id === 'dice' || i && !twoUp() && !set[0]) return;
      const same = at(0) === id && i === 1 && set[0]; if (!big[i] || big[i].id !== id || big[i].alt !== same) { C.need(id); if (same) C.need(id + '*'); big[i] = { id, alt: same, p: new B.Puppet(id, same), cheer: 0, t: 0 }; } const q = big[i], face = i ? -1 : 1, f = { def: B.FIGHTERS[id], state: q.cheer > 0 ? 'win' : 'idle', face, side: i, vx: 0, y: 0, vy: 0, t: q.t++, mv: null, tier: 0, form: 0, verse: 0, stage: { walk: 1 }, odd: 0, x: 0 }; if (q.cheer > 0 && --q.cheer === 0) q.cheer = set[i] ? 1 : 0; const p = q.p; p.face = face; p.p.turn = 1; p.update(f, C.clock); g.setTransform(s, 0, 0, s, cw / 2, ch * .95);
      const shut = !open(id); if (id === 'goose' && shut) { g.save(); g.translate(0, -190 + Math.sin(C.clock * .04) * 14); g.rotate(.5 + Math.sin(C.clock * .03) * .2); g.scale(2, 2); art.stamp(g, 'shot.plume'); g.restore(); return; } g.fillStyle = 'rgba(42,24,48,.3)'; g.beginPath(); g.ellipse(0, 4, 110, 14, 0, 0, 7); g.fill(); p.draw(g, 0, 0, face, Math.max(.4, s), shut ? { flash: 1, tint: '#3a2a44' } : undefined);
    });
  }

  // ---------- where, and how hard ----------
  let where = 'cottage'; const thumbs = {}; let snapping = Promise.resolve();
  function setup() {
    const tale = kind === 'tale', run = S.run && S.run.id === S.picks[0] ? S.run : null; where = places().includes(S.arena) ? S.arena : 'cottage';
    $('#setHead').textContent = tale ? B.TALES[S.picks[0]].title : `${name(S.picks[0])} vs ${name(S.picks[1])}`; $('#setLine').textContent = tale ? '“' + B.TALES[S.picks[0]].start + '”' : '';
    const box = $('#places'); box.hidden = tale; box.innerHTML = ''; if (!tale) for (const id of [...places(), 'dice']) { const b = el('button', 'place'); b.dataset.place = id; b.setAttribute('aria-pressed', id === where); b.append(el('canvas'), el('b', '', id === 'dice' ? 'Anywhere' : B.ARENAS[id].name)); box.append(b); snap(id, b.firstChild); }
    const lv = $('#levels'); lv.innerHTML = ''; lv.hidden = kind === 'duo'; for (const k of LV) { const b = el('button', 'tag', B.LEVELS[k].name); b.dataset.level = k; b.setAttribute('aria-pressed', S.level === k); lv.append(b); }
    $('#haz').hidden = tale || kind === 'lab'; $('#setGo').textContent = tale ? 'Start the story' : kind === 'lab' ? 'Practise' : 'Fight!'; const cont = $('#setCont'); cont.hidden = !(tale && run && run.step); if (!cont.hidden) cont.textContent = `Carry on from chapter ${run.step + 1} (${B.LEVELS[run.lv].name})`; C.show('setup');
  }
  function snap(id, c) { c.width = 224; c.height = 126; const x = c.getContext('2d'); if (id === 'dice') { x.fillStyle = '#8fd8ea'; x.fillRect(0, 0, 224, 126); words(x, '?', 112, 92, 84, '#fff4e0', { ink: 16 }); return; } snapping = snapping.then(async () => { if (!thumbs[id]) thumbs[id] = await C.snap(id, 224, 126); x.drawImage(thumbs[id], 0, 0); }).catch(() => {}); }
  function start(cont) { save(); if (kind === 'tale') { const id = S.picks[0]; if (!cont) S.run = { id, lv: S.level, step: 0 }; save(); tale(); return; } const p = where === 'dice' ? pick(places()) : where; C.launch(kind, S.picks[0], S.picks[1], S.level, { arena: p, book: S.hazards && kind !== 'lab' ? B.hazard(p) : null }); }

  // ---------- story mode ----------
  let losses = 0, stageIs = '', fin = null;                 // fin: the hidden chapter being read, never saved
  const run = () => fin || S.run, lvl = () => LV.indexOf(run().lv), hero = () => run().id, T = () => B.TALES[hero()];
  function tale() { losses = 0; fin = null; chapter(); }
  // The page before each fight.
  function chapter() {
    const n = S.run.step, [foe] = T().fights[n], h = hero(); $('#chNo').textContent = 'Chapter ' + (n + 1); $('#chHead').textContent = `${name(h)} meets ${name(foe)}`; $('#chLine').textContent = '“' + (n ? pick(B.PATIENCE[n]) : T().start) + '”'; const s = $('#chNote'); s.textContent = B.SCRIBBLES[(n * 4 + B.ROSTER.indexOf(h) * 5) % B.SCRIBBLES.length]; s.style.transform = `rotate(${n % 2 ? 2 : -2.5}deg)`;
    C.turn(() => { C.idle(); C.show('chapter'); for (let i = 0; i < 2; i++) FX.feather(500 + Math.random() * 700, 100); heads($('#chArt'), h, foe); });
  }
  function heads(c, a, b) { const w = c.clientWidth || 420, h = c.clientHeight || 150, r = Math.min(2, root.devicePixelRatio || 1); c.width = w * r; c.height = h * r; const x = c.getContext('2d'), k = h * r / 116; Promise.all([C.need(a), C.need(b)]).then(() => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); [[a, -1], [b, 1]].forEach(([id, d]) => { const L = C.LOOK[id]; x.setTransform(k, 0, 0, k, c.width / 2 + d * Math.min(c.width * .29, 108 * k), c.height / 2); x.save(); x.beginPath(); x.arc(0, 0, 50, 0, 7); x.fillStyle = L.c; x.fill(); x.lineWidth = 5; x.strokeStyle = art.INK; x.stroke(); x.clip(); x.scale(-d * L.face * .93, L.face * .93); x.translate(...L.at); B.mug(x, id, d < 0 ? 'idle' : 'idle', 0, false, 'top', 0, 0); x.restore(); }); x.setTransform(k, 0, 0, k, c.width / 2, c.height / 2 + 12 * k); words(x, 'VS', 0, 0, 34, '#ef4a4a', { ink: 9 }); }); }
  function meet() { const [foe, place, q, a] = T().fights[S.run.step]; stageIs = 'fight'; C.scene(hero(), foe, place).then(() => play(['n ' + q, 'm ' + a].map(l => ({ ...parse(l), who: l[0] === 'n' ? 1 : 0 })), () => fight())); }
  const assist = () => Math.min(.6, losses * .15);                  // the narrator takes pity: a little easier after every loss
  function fight() { const [foe, place] = T().fights[S.run.step], t = Math.max(-.8, B.CLIMB.start[lvl()] + S.run.step * B.CLIMB.step[lvl()] - assist()); C.go('tale', hero(), foe, B.skill(t), { arena: place }); }
  const bossSkill = () => Math.max(-.8, B.CLIMB.boss[lvl()] - assist());
  function duel() { C.go('tale', hero(), 'goose', B.skill(bossSkill()), { arena: 'storybook', book: B.tricks(1), boss: 1 }); }
  // After a story fight. Returns what the result panel should offer.
  function after(w) {
    if (w !== 0) { losses++; return { head: 'Not the ending we wanted', go: 'Try that again', again: 1 }; }
    if (stageIs === 'finale') return { head: 'The narrator is out of words', go: 'Turn the last page' }; const last = S.run.step === 4; if (!last) { S.run.step++; losses = 0; save(); } else S.run.done = 1; return { head: null, go: last ? 'How it ends' : 'Next chapter' };
  }
  function onward(again) { if (again) { stageIs === 'finale' ? C.wipeTo(duel) : C.wipeTo(fight); return; } if (stageIs === 'finale') { finaleEnd(); return; } if (S.run.done) ending(); else chapter(); }

  // ---------- little scenes ---------- the two puppets act, the words sit in a box at the bottom
  let beats = [], bi = 0, done = null, acts = [null, null];
  function parse(l) { const q = /^([gmo])(?:\/(\S+))? (?:\*(\w+) )?(.*)$/.exec(l) || /^(n) ()()(.*)$/.exec(l).slice(0); return { by: q[1], act: q[2] || '', fx: q[3] || '', text: q[4] }; }
  function script(lines, swap) { return lines.map(l => { const b = parse(l.replace('%dare', B.TALES[hero()].dare)); b.who = b.by === 'o' ? -1 : (b.by === 'm') === !swap ? 0 : 1; return b; }); }
  function play(list, then) { beats = list; bi = 0; done = then; C.show('talk'); beat(); }
  function act(i, s) { const f = C.m.f[i]; if (!s) return; acts[i] = null; if (s[0] === '!') { const k = s.slice(1); if (f.def.moves[k]) { f.set('attack'); f.move = k; f.mv = f.def.moves[k]; f.uid = Math.random(); } return; } if (s === 'walk') { f.set('walk'); acts[i] = { to: i ? 1050 : 550 }; return; } f.set(s); }
  function beat() {
    const b = beats[bi], m = C.m; if (!b) return; const [a, z] = b.act.split('+'); if (b.who >= 0) { m.f.forEach(f => { if (f.state !== 'win' && f.state !== 'lose') f.set('idle'); if (f.state === 'win' && !/win/.test(b.act)) f.set('idle'); }); act(b.who, a); act(1 - b.who, z); }
    const f = b.who >= 0 ? m.f[b.who] : null, t = $('#talk'), shy = b.who < 0 || f.shade; t.dataset.side = b.who; $('#talkName').textContent = shy ? 'The Narrator' : C.nameOf(b.who); $('#talkText').textContent = b.by === 'n' || b.who >= 0 && !shy ? b.text : '“' + b.text + '”'; $('#talkBox').classList.remove('in'); void $('#talkBox').offsetWidth; $('#talkBox').classList.add('in'); $('#talkText').classList.toggle('book', !!shy); C.play(b.who < 0 ? 'page' : b.who ? 'talk2' : 'talk1');
    const X = f ? f.x : 800; if (b.fx === 'sparkle') { FX.sparkle(m.f[0].x, -160, 14, 90); C.play('sparkle'); } if (b.fx === 'confetti') { FX.confetti(); C.play('party'); } if (b.fx === 'crumbs') FX.crumbs(m.f[0].x, -80, 10); if (b.fx === 'quake') { C.quake(26); C.play('thunder'); FX.dust(1050, 14, 200); } if (b.fx === 'feathers') for (let i = 0; i < 9; i++) FX.feather(X - 300 + i * 80, 60 + (i * 47 % 160)); if (b.who < 0 || f && f.def.id === 'goose' && b.fx !== 'feathers') FX.feather(X + (Math.random() - .5) * 200, 150);
  }
  function next() { if (!beats.length) return; if (++bi >= beats.length) { const d = done; beats = []; done = null; d(); } else beat(); }
  function skip() { if (!beats.length) return; const d = done; if (beats[beats.length - 1].act) { bi = beats.length - 1; const b = beats[bi], [a, z] = b.act.split('+'); if (b.who >= 0) { act(b.who, a); act(1 - b.who, z); } } beats = []; done = null; d(); }
  // One step of a scene: move the puppets along, nothing can hurt anybody.
  function actStep(m) {
    m.f.forEach((f, i) => { f.t++; const g = acts[i]; f.vx = 0; if (g) { const d = g.to - f.x; f.vx = Math.sign(d) * Math.min(7, Math.abs(d)); f.x += f.vx; f.dir = Math.sign(d); if (Math.abs(d) < 8) { acts[i] = null; f.set('idle'); } } if (f.state === 'attack' && f.t >= f.mv.s + Math.min(f.mv.a, 30) + f.mv.r) f.set('idle'); if ((f.state === 'hurt') && f.t > 34) f.set('idle'); });
  }
  // ---------- endings ---------- every story ends with a word from whoever has been telling it
  function ending() {
    const h = hero(), own = h === 'goose', place = HOME[h] || 'cottage'; stageIs = 'ending';
    C.scene(h, 'goose', place, { alt: own }).then(() => { const g = C.m.f[1]; g.shade = !S.met && !own; g.x = own ? 1050 : 1420; acts[1] = own ? null : { to: 1050 }; if (!own) g.set('walk'); C.music('menu'); play(script(T().end, own), () => theEnd(T().title, T().last)); });
  }
  const HOME = { red: 'cottage', wolf: 'cottage', humpty: 'village', ginger: 'gingerbread', queen: 'ballroom', fairy: 'ballroom', jack: 'beanstalk', giant: 'castle', goldie: 'bears', pigs: 'village', rumpel: 'forest', duck: 'village', hansel: 'gingerbread', hatter: 'teagarden', pinocchio: 'village', medusa: 'forest', goose: 'bears' };
  function theEnd(title, last, final) {
    const m = C.m, before = cast(), h = hero(); m.f.forEach(f => f.set('win')); fresh = []; toasts = [];
    if (final) { S.freed = 1; award('finale'); } else { S.tale[h] = Math.max(S.tale[h] || 0, lvl() + 1); award('T-' + h); if (lvl() >= 1) award('normal'); if (lvl() >= 2) award('hard'); S.run = null; } save();
    C.run(40); C.picture($('#endArt')); $('#endHead').textContent = title; $('#endLine').textContent = last; const got = $('#endGot'); got.innerHTML = ''; for (const g of fresh) got.append(el('div', '', '★ ' + goalName(g))); toasts = []; $('#toast').hidden = true; news = cast().filter(id => !before.includes(id)); C.play('win'); FX.confetti(); C.show('ending');
    due = !final && told() >= 3 && !S.freed && h !== 'goose'; if (final) fin = null; tellBy = h;
  }
  let news = [], due = false, tellBy = 'red';
  function endNext() { const id = news.shift(); if (id) { unlocked(id); return; } if (due) { due = false; C.turn(() => finale(tellBy)); return; } C.act('title'); }
  function unlocked(id) { const d = B.FIGHTERS[id]; $('#newHead').textContent = d.name; $('#newLine').textContent = '“' + d.line + '”'; $('#newBlurb').textContent = d.blurb; C.show('unlock'); C.play('unlock'); C.need(id).then(() => { fresher = { id, p: new B.Puppet(id, false), t: 0 }; }); }
  let fresher = null;
  function showNew() { const c = $('#newArt'), q = fresher; if (!q || !c.clientWidth) return; const r = Math.min(2, root.devicePixelRatio || 1); c.width = c.clientWidth * r; c.height = c.clientHeight * r; const x = c.getContext('2d'), s = c.height / 440, a = Math.min(1, q.t / 50); x.translate(c.width / 2, c.height * .5); x.fillStyle = C.LOOK[q.id].c; x.fillRect(-c.width, -c.height, c.width * 2, c.height * 2); x.rotate(q.t * .006); x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(-40 * s, -600 * s); x.lineTo(40 * s, -600 * s); x.fill(); } x.setTransform(s, 0, 0, s, c.width / 2, c.height * .94); q.p.face = 1; q.p.p.turn = 1; q.p.update({ def: B.FIGHTERS[q.id], state: a < 1 ? 'idle' : 'win', face: 1, side: 0, vx: 0, x: 0, y: 0, vy: 0, t: q.t++, mv: null, tier: 0, form: 0, verse: 0, stage: { walk: 1 }, odd: 0 }, C.clock); q.p.draw(x, 0, 0, 1, Math.max(.5, s), a < 1 ? { flash: 1 - a * .9, tint: '#2a1830' } : undefined); }
  // ---------- the hidden chapter ----------
  function finale(id) {
    fin = { id, lv: LV[(S.tale[id] || 1) - 1] }; losses = 0; stageIs = 'finale'; C.music('');
    C.scene(id, 'goose', 'storybook').then(() => { const g = C.m.f[1]; g.x = 1700; g.shade = 1; play(script(B.FINALE.intro), () => { S.met = 1; save(); duel(); }); });
  }
  // She steps into the light when she says her name.
  function reveal() { const b = beats[bi]; if (stageIs === 'finale' && b && /My name is/.test(b.text)) { const g = C.m.f[1]; if (g.shade) { g.shade = 0; FX.sparkle(g.x, -170, 20, 130); for (let i = 0; i < 8; i++) FX.feather(g.x - 200 + i * 60, 80 + (i * 53 % 200)); C.play('bloom'); $('#talkName').textContent = 'Mother Goose'; } } }
  function finaleEnd() { C.scene(hero(), 'goose', 'storybook').then(() => play(script(B.FINALE.end), () => theEnd('Happily Ever After, Probably', B.FINALE.last, true))); }

  // ---------- star book ----------
  function starBook() {
    $('#starHead').textContent = `Star book: ${stars()} of 30`; const box = $('#goals'); box.innerHTML = ''; for (const g of B.GOALS) { const got = !!S.g[g.k], d = g.tale && B.FIGHTERS[g.tale], lk = g.tale && !open(g.tale), hint = g.tale ? lk ? d.secret ? 'Nobody has read this far' : `Finish ${d.locked} ${d.locked > 1 ? 'different stories' : 'story'} to unlock` : got ? 'Best: ' + B.LEVELS[LV[S.tale[g.tale] - 1] || 'easy'].name : `Finish ${name(g.tale)}${/s$/.test(name(g.tale)) ? '’' : '’s'} story` : g.k === 'finale' && !S.met ? 'Finish three different stories. Then we’ll talk.' : g.k === 'counter' && !got ? g.hint + ` (${S.n.counter || 0})` : g.k === 'escape' && !got ? g.hint + ` (${S.n.escape || 0})` : g.k === 'tour' && !got ? g.hint + ` (${B.OPEN.filter(k => (S.n.where || {})[k]).length})` : g.k === 'cast' && !got ? g.hint + ` (${Object.keys(S.n.who || {}).length})` : g.hint; box.append(el('div', got ? 'got' : '', `<i>★</i><b>${goalName(g)}</b><small>${hint}</small>`)); }
    const w = S.beat; $('#records').textContent = `Quick fights won: ${LV.map(k => `${B.LEVELS[k].name} ${w[k] || 0}`).join(' · ')}. Stories finished: ${told()} of 17.`; C.show('stars');
  }
  // ---------- controls ----------
  const ACTS = [['l', 'Left'], ['r', 'Right'], ['u', 'Jump'], ['d', 'Crouch'], ['light', 'Light'], ['heavy', 'Heavy'], ['special', 'Special'], ['grab', 'Slam'], ['block', 'Block'], ['ult', 'Ultimate']];
  function controls() { C.show('options'); binds(); }
  function binds() { const box = $('#binds'); box.innerHTML = '<span></span><b>Player 1</b><b>Player 2</b><b>Controller</b>'; for (const [k, n] of ACTS) { box.append(el('span', '', n)); for (const p of [0, 1, 2]) { const fixed = p === 2 && k.length === 1, b = el(fixed ? 'em' : 'button', 'key', fixed ? 'Stick' : input.label(p, k)); if (!fixed) { b.dataset.bind = p + ':' + k; b.setAttribute('aria-label', n + ', ' + ['player 1', 'player 2', 'controller'][p] + ': ' + input.label(p, k)); } box.append(b); } } }
  function rebind(b) { const [p, k] = b.dataset.bind.split(':'); b.textContent = +p === 2 ? 'Press a button…' : 'Press a key…'; b.classList.add('wait'); input.capture(+p, ok => { if (ok !== null) { input.bind(+p, k, ok); Object.assign(S, input.saved()); save(); } binds(); const n = $(`[data-bind="${p}:${k}"]`); if (n) n.focus(); }); }

  B.book = {
    open(core) { C = core; S = core.save; save = core.store; }, choose, move, lock, undo, tapCell, mark, puppets, setup, start, chapter, meet, after, onward, next, skip, actStep, reveal, endNext, starBook, controls, rebind, binds, watch, won, award, showNew, cast, places, open_: open, stars, finale, told, ending,
    get kind() { return kind; }, get boss() { return stageIs === 'finale'; }, set place(p) { where = p; S.arena = p === 'dice' ? S.arena : p; }, get beat() { return beats[bi]; }, get side() { return twoUp() ? set[0] ? 1 : 0 : turnOf(); },
    debug: { theEnd, unlocked, finaleEnd, set(id, lv, step) { fin = null; S.run = { id, lv: lv || 'easy', step: step || 0 }; }, duel, fight, get stage() { return stageIs; } }
  };
})(window);
