/* What you see and press: screens, the desk, the three modes, saving. The rules are in core.js. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), R = VB.RULES, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const WORLDS = [['The Bank', 'Everyday words and a warm welcome'], ['The Tomb', 'Myths, maps and ancient ruins'], ['The Laboratory', 'Science, space and blinking lights'], ['The Hideout', 'Riddles, puns and pirate gold']];
  const WCOL = ['#0c8f8c', '#2563cf', '#6a3fe0', '#b8501c'];

  // ---------- saving ----------
  const KEY = 'lga-vaultabulary';
  let save = {}; try { save = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { }
  save.g = save.g || {}; save.s = save.s || {}; save.day = save.day || {}; save.rapid = save.rapid || { best: 0, vaults: 0 }; save.cur = save.cur || {}; save.opt = Object.assign({ music: true, sfx: true }, save.opt);
  if (Object.keys(save.s).length) save.taught = 1; // already playing, so no need for the lesson
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };
  const won = n => !!save.s[n], wonIn = w => { let c = 0; for (let i = 1; i <= 10; i++) if (won(w * 10 + i)) c++; return c; };
  const starsIn = w => { let c = 0; for (let i = 1; i <= 10; i++) c += save.s[w * 10 + i] || 0; return c; };
  const total = f => [0, 1, 2, 3].reduce((a, w) => a + f(w), 0);
  const today = () => VB.dayKey(new Date());

  // Ten arcade goals, 3 arcade stars each. Never rename the keys.
  const GOALS = [['bank5', 'Open 5 vaults in The Bank'], ['bank10', 'Open all 10 in The Bank'], ['tomb5', 'Open 5 vaults in The Tomb'], ['tomb10', 'Open all 10 in The Tomb'], ['lab5', 'Open 5 vaults in The Laboratory'], ['lab10', 'Open all 10 in The Laboratory'], ['hide5', 'Open 5 vaults in The Hideout'], ['hide10', 'Open all 10 in The Hideout'], ['daily1', 'Open a Daily Vault'], ['rapid3', 'Open 3 vaults in one Rapid Crack']];
  function goals() { ['bank', 'tomb', 'lab', 'hide'].forEach((k, w) => { if (wonIn(w) >= 5) save.g[k + 5] = 1; if (wonIn(w) >= 10) save.g[k + 10] = 1; }); if (save.day.total) save.g.daily1 = 1; if (save.rapid.vaults >= 3) save.g.rapid3 = 1; store(); if (window.LittleGuy) LittleGuy.saveStars('vaultabulary', Math.min(30, Object.keys(save.g).length * 3)); }

  // ---------- small helpers ----------
  const snd = (n, d) => SND.play(n, d), plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
  const mid = e => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.width]; };
  let world = -1;
  function theme(w) { SND.world(w); if (w === world) return; world = w; document.body.dataset.w = w; $('bg').innerHTML = ART.bg(w); }

  // ---------- particles: drifting dust behind, sparks and coins in front ----------
  const FX = (() => {
    const back = $('motes').getContext('2d'), front = $('fx').getContext('2d'); let W, H, d, bits = [], last = 0, clean = true;
    const dust = Array.from({ length: calm ? 0 : 34 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.4, v: .004 + Math.random() * .012, p: Math.random() * 7 }));
    const size = () => { W = innerWidth; H = innerHeight; d = Math.min(2, devicePixelRatio || 1); for (const c of [back, front]) { c.canvas.width = W * d; c.canvas.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); } }; size(); addEventListener('resize', size);
    const DC = ['#ffe9a8', '#ffd9a0', '#9dfff0', '#ffd98a'];
    function frame(t) {
      requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000); last = t; if (document.hidden) return;
      back.clearRect(0, 0, W, H); back.fillStyle = DC[world] || DC[0];
      for (const m of dust) { m.y += (world === 1 ? 1 : -1) * m.v * dt * 3; if (m.y < -.02) m.y = 1.02; if (m.y > 1.02) m.y = -.02; back.globalAlpha = .25 + .3 * Math.sin(t / 900 + m.p) ** 2; back.beginPath(); back.arc((m.x + Math.sin(t / 4000 + m.p) * .012) * W, m.y * H, m.r, 0, 7); back.fill(); }
      if (!bits.length) { if (!clean) { front.clearRect(0, 0, W, H); clean = true; } return; }
      clean = false; front.clearRect(0, 0, W, H);
      bits = bits.filter(b => (b.life -= dt) > 0 && b.y < H + 40);
      for (const b of bits) {
        b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.s * dt; front.globalAlpha = Math.min(1, b.life * 2.5); front.save(); front.translate(b.x, b.y);
        if (b.coin) { front.scale(Math.cos(b.a), 1); front.fillStyle = '#ffd34f'; front.strokeStyle = '#7d4a00'; front.lineWidth = 2.5; front.beginPath(); front.arc(0, 0, b.r, 0, 7); front.fill(); front.stroke(); }
        else { front.rotate(b.a); front.fillStyle = b.c; front.fillRect(-b.r, -b.r / 2, b.r * 2, b.r); }
        front.restore();
      }
    }
    requestAnimationFrame(frame);
    const add = (x, y, n, power, o) => { if (calm) n = Math.ceil(n / 4); for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = power * (.35 + Math.random() * .8); bits.push(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * .35, g: 620, r: 3 + Math.random() * 4, a: Math.random() * 6, s: 4 + Math.random() * 9, life: .7 + Math.random() * .7, c: '#fff' }, o && o(i))); } };
    return {
      sparks: (x, y, n = 22, cols = ['#fff', '#ffd34f', '#ffb13d']) => add(x, y, n, 230, i => ({ c: cols[i % cols.length] })),
      coins: (x, y, n = 26) => add(x, y, n, 420, () => ({ coin: true, r: 6 + Math.random() * 6, life: 2, g: 900 })),
      party: () => { const c = ['#ffd34f', '#5dffd9', '#ff8fd0', '#fff', '#ff9b5e']; for (const x of [.2, .8]) add(W * x, H * .35, 45, 420, i => ({ c: c[i % 5], g: 380, life: 1.6 + Math.random() })); },
    };
  })();

  // ---------- pop-up boxes ----------
  let boxClose = null, boxFrom = null;
  function openBox(html, close, solid) {
    if ($('veil').hidden) boxFrom = document.activeElement;
    $('box').innerHTML = html; $('veil').hidden = false; $('veil').className = solid ? 'solid' : ''; $('main').inert = true; boxClose = close || null; fillToggles(); $('box').scrollTop = 0; $('box').focus();
  }
  function closeBox() { $('veil').hidden = true; $('main').inert = false; boxClose = null; if (boxFrom && boxFrom.isConnected && boxFrom.matches(':focus-visible, #hintbtn, #pausebtn')) boxFrom.focus({ preventScroll: true }); if (document.activeElement && !document.activeElement.matches(':focus-visible')) document.activeElement.blur(); }
  $('veil').addEventListener('pointerdown', e => { if (e.target === $('veil') && boxClose) boxClose(); });
  function fillToggles() {
    document.querySelectorAll('.toggles').forEach(t => { t.innerHTML = [['music', 'Music'], ['sfx', 'Sound effects']].map(([k, n]) => `<button class="round ${save.opt[k] ? '' : 'off'}" data-do="mute" data-kind="${k}" aria-pressed="${save.opt[k]}" aria-label="${n}" title="${n}: ${save.opt[k] ? 'on' : 'off'}">${ART.icon(k === 'music' ? 'music' : 'sound')}</button>`).join(''); });
  }

  // ---------- screens ----------
  let screen = 'title', lvWorld = 0, run = 0;
  // Old cartoon trick: a new scene opens from a small circle
  function iris() {
    if (calm) return; const e = el('div', 'iris'), d = Math.hypot(innerWidth, innerHeight) + 20; document.body.append(e);
    const gone = () => e.remove(); e.animate([{ width: '0px', height: '0px' }, { width: d * .16 + 'px', height: d * .16 + 'px', offset: .35 }, { width: d * .13 + 'px', height: d * .13 + 'px', offset: .5 }, { width: d + 'px', height: d + 'px' }], { duration: 560, easing: 'ease-in' }).onfinish = gone; setTimeout(gone, 800);
  }
  // A comic burst with a word in it
  function pow(word, x, y, c) {
    const e = el('div', 'pow', `<svg viewBox="-100 -70 200 140" aria-hidden="true"><path d="M-92 4L-62 -14L-74 -44L-38 -36L-22 -64L2 -40L30 -66L42 -36L78 -44L64 -14L94 2L64 18L76 46L40 38L24 64L0 42L-26 66L-38 38L-76 46L-62 20Z" fill="${c}" stroke="#1b1220" stroke-width="7" stroke-linejoin="round"/><text y="13" text-anchor="middle">${word}</text></svg>`);
    e.style.left = Math.max(75, Math.min(innerWidth - 75, x)) + 'px'; e.style.top = Math.max(55, y) + 'px'; document.body.append(e); setTimeout(() => e.remove(), 850);
  }
  function show(name) {
    if (name !== screen) iris(); run++; screen = name; if (name !== 'play') { V = null; clearInterval(clock); clock = 0; }
    for (const s of ['title', 'worlds', 'levels', 'play']) $(s).hidden = s !== name;
    if (!$('veil').hidden) closeBox();
    if (name === 'title') drawTitle(); if (name === 'worlds') drawWorlds(); if (name === 'levels') drawLevels();
  }
  const nextLevel = () => { for (let i = 1; i <= 40; i++) if (!won(i)) return i; return 0; };
  function drawTitle() {
    theme(0); if (!$('titlevault').innerHTML) $('titlevault').innerHTML = ART.vault(0, 0, 'hoard');
    if (!$('logo').innerHTML) { $('logo').innerHTML = [...'VAULTABULARY'].map((c, i) => `<b style="--c:${ART.JEWELS[i % 6]}">${ART.glyph(c)}</b>`).join(''); $('logo').querySelectorAll('.gl').forEach((g, i) => g.style.animationDelay = .1 + i * .07 + 's'); }
    const n = nextLevel(); $('playbtn').innerHTML = !save.taught ? 'Play' : n ? `Play vault ${n}` : 'All 40 cracked!';
    const k = today(), s = VB.streakNow(save.day, k), done = save.day.last === k;
    $('dailybtn').innerHTML = `<span>Daily Vault<small>${done ? 'Done today' : 'New today'}${s ? `, ${s}-day streak` : ''}</small></span>`;
    $('rapidbtn').innerHTML = `<span>Rapid Crack<small>${save.rapid.best ? 'Best: ' + save.rapid.best.toLocaleString() : 'Beat the clock'}</small></span>`;
  }
  function drawWorlds() {
    theme(lvWorld); $('allstars').innerHTML = `${ART.star(true)} ${total(starsIn)} / 120`;
    $('cards').innerHTML = WORLDS.map(([n, d], w) => { const c = wonIn(w); return `<button class="world" data-do="world" data-n="${w}" style="background:${WCOL[w]}"><span class="art">${ART.vault(w, 0)}</span><span class="info"><h3>${n}</h3><p>${d}</p><span class="meter" style="display:block"><i style="width:${c * 10}%"></i></span><span class="nums"><span>${c} of 10 vaults</span><span>${ART.star(true)} ${starsIn(w)} / 30</span></span></span></button>`; }).join('');
  }
  function drawLevels() {
    const w = lvWorld, nx = nextLevel(); theme(w); $('lvname').textContent = WORLDS[w][0]; $('lvtag').textContent = VB.isOpen(won, w * 10 + 1) ? 'Stuck on a vault? You can always skip one and come back.' : 'Open more vaults in the world before this one.'; $('lvstars').innerHTML = `${ART.star(true)} ${starsIn(w)} / 30`;
    $('doors').innerHTML = VB.campaign[w].map((p, i) => { const n = w * 10 + i + 1, open = won(n) || VB.isOpen(won, n), st = save.s[n] || 0; return `<button class="door-b${n === nx ? ' next' : ''}" data-do="level" data-n="${n}" ${open ? '' : 'disabled'} aria-label="Vault ${n}, ${p.name}${open ? st ? ', ' + plural(st, 'star') : '' : ', locked'}">${ART.mini(w, n, st ? 'won' : open ? 'open' : 'shut')}<span class="st">${open ? ART.stars3(st) : ''}</span><em>${open ? p.name : ''}</em></button>`; }).join('');
  }

  // ---------- playing ----------
  let V = null, mode = 'c', level = 0, dayK = '', cur = 0, busy = false, svg = null, rap = null, clock = 0;
  const L = () => cur < V.n ? V.locks[cur] : V.final;
  const later = (f, ms) => { const r = run; setTimeout(() => { if (r === run && V) f(); }, ms); };

  // A half-finished vault is kept, so a refresh or a phone call never loses it
  function kept(m, key, id) {
    const c = save.cur[m]; if (!c || c.key !== key || !c.v || c.v.open) return null;
    const f = VB.build(id); return c.v.pw === f.pw && c.v.locks.map(x => x.word).join() === f.locks.map(x => x.word).join() ? c.v : null;
  }
  const keep = () => { if (mode === 'c') save.cur.c = { key: level, v: V }; else if (mode === 'd') save.cur.d = { key: dayK, v: V }; else return; store(); };

  function enter(m, id, w, old) {
    show('play'); mode = m; V = old || VB.build(id); busy = false; document.body.dataset.vault = id; theme(w);
    const names = ART.DEFAULT_LOOT[w]; if (!V.art) V.art = names[VB.dayNo(today()) % names.length];
    $('vault').innerHTML = ART.vault(w, V.n, V.art); svg = $('vault').firstChild; if (m === 'r') svg.classList.add('quick');
    svg.querySelectorAll('.lock').forEach(g => g.addEventListener('click', () => { if (!busy) { snd('click'); select(+g.dataset.lock); } }));
    svg.querySelector('.hub').addEventListener('click', () => { if (!busy) select(V.n); });
    $('work').hidden = false; $('result').hidden = true;
    $('tabs').innerHTML = V.locks.map((_, i) => `<button class="tab" style="--j:${ART.JEWELS[i]}" data-do="tab" data-n="${i}"></button>`).join('') + `<button class="tab last" data-do="tab" data-n="${V.n}">${ART.icon('key')}</button>`;
    V.locks.forEach((x, i) => { if (x.done) showSolved(i); }); turnHub(); if (VB.ready(V)) svg.classList.add('final');
    head(); select(nextLock(-1)); if (m === 'c' || m === 'd') keep();
  }
  function head() {
    if (mode === 'r') { $('vname').innerHTML = `Rapid Crack<small>${plural(rap.vaults, 'vault')} open, ${rap.score.toLocaleString()} points</small>`; return tickShow(); }
    $('vname').innerHTML = mode === 'c' ? `${V.name}<small>Vault ${level}, ${WORLDS[Math.floor((level - 1) / 10)][0]}</small>` : mode === 'd' ? `Daily Vault<small>${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</small>` : 'Practice Vault';
    $('rating').innerHTML = mode === 'lesson' ? 'Practice' : ART.stars3(VB.stars(V)); $('rating').setAttribute('aria-label', mode === 'lesson' ? '' : 'On track for ' + plural(VB.stars(V), 'star'));
  }
  const nextLock = from => { for (let k = 1; k <= V.n; k++) { const i = (from + k + V.n) % V.n; if (!V.locks[i].done) return i; } return V.n; };
  function showSolved(i) {
    const g = svg.querySelector(`[data-lock="${i}"]`), x = V.locks[i]; for (const s of [`[data-lock="${i}"]`, `[data-rod="${i}"]`, `[data-bolt="${i}"]`]) { const e = svg.querySelector(s); if (e) e.classList.add('solved'); }
    g.querySelector('.got').innerHTML = ART.glyph(x.word[x.mark]); const s = g.querySelector('.got svg'); for (const [k, v] of [['x', -14], ['y', -17], ['width', 28], ['height', 35]]) s.setAttribute(k, v);
  }
  // The vault's face: it watches the lock you are on, laughs at mistakes and sweats as you get close
  function mood(m, ms) { if (!svg) return; const calmMood = VB.ready(V) ? 'panic' : V.locks.filter(x => x.done).length * 2 >= V.n ? 'worry' : 'smug'; svg.dataset.mood = m || calmMood; if (m) later(() => mood(), ms); }
  function lookAt(i) { const a = (V.n === 4 ? -135 : -90) + i * 360 / V.n, r = i < V.n ? 5 : 0, t = a * Math.PI / 180; svg.querySelector('.look').style.transform = `translate(${(Math.cos(t) * r).toFixed(1)}px, ${(Math.sin(t) * r * 1.2 + (r ? 0 : 5)).toFixed(1)}px)`; }
  const wobble = c => { svg.classList.remove('bump', 'shake'); void svg.getBoundingClientRect(); svg.classList.add(c); };
  const turnHub = () => { svg.querySelector('.leak').style.opacity = V.locks.filter(x => x.done).length / V.n; svg.querySelector('.spin').style.transform = `rotate(${V.locks.filter(x => x.done).length * 360 / V.n}deg)`; };

  function select(i) {
    if (i === V.n && !VB.ready(V)) { snd('click'); return say(`Open every small lock first. ${plural(V.locks.filter(x => !x.done).length, 'lock')} to go.`); }
    cur = i; const x = L(), last = i === V.n;
    svg.querySelectorAll('.lock').forEach(g => g.classList.toggle('active', +g.dataset.lock === i));
    $('label').textContent = last ? `Vault password, ${x.word.length} letters` : `Lock ${i + 1}, ${x.word.length} letters`;
    $('clue').textContent = x.clue; $('slots').innerHTML = ''; $('tray').innerHTML = '';
    x.slots.forEach((_, k) => { const b = el('button', 'slot'); b.dataset.do = 'slot'; b.dataset.n = k; $('slots').append(b); });
    const cols = x.tray.length <= 7 ? x.tray.length : Math.ceil(x.tray.length / 2); $('tray').style.setProperty('--c', cols);
    x.tray.forEach(t => { const b = el('button', 'tile', ART.glyph(t.c)); b.dataset.do = 'tile'; b.dataset.n = t.id; $('tray').append(b); });
    say(''); paint(); lookAt(i); mood();
  }
  function paint() {
    const x = L(), full = VB.full(x);
    [...$('slots').children].forEach((b, k) => { const id = x.slots[k], c = id === null ? '' : x.tray.find(t => t.id === id).c; if (b.dataset.c !== c) { b.dataset.c = c; b.innerHTML = ART.glyph(c); } b.className = 'slot' + (c ? ' on' : '') + (k === x.mark ? ' mark' : '') + (x.fixed[k] ? ' fixed' : ''); b.setAttribute('aria-label', `Space ${k + 1}: ${c || 'empty'}${x.fixed[k] ? ', given by a hint' : ''}${k === x.mark ? ', vault letter' : ''}`); });
    x.tray.forEach(t => { const b = $('tray').querySelector(`[data-n="${t.id}"]`), used = x.slots.includes(t.id); b.className = 'tile' + (t.gone ? ' gone' : used ? ' used' : ''); b.disabled = t.gone || used || x.done; b.setAttribute('aria-label', t.c + (t.gone ? ', not needed' : used ? ', used' : '')); });
    $('tabs').querySelectorAll('.tab').forEach((b, i) => {
      const last = i === V.n, d = !last && V.locks[i].done; b.className = 'tab' + (last ? ' last' : '') + (d ? ' done' : '') + (i === cur && !d ? ' active' : '') + (last && VB.ready(V) ? ' ready' : '');
      if (!last) { const h = d ? V.locks[i].word[V.locks[i].mark] : String(i + 1); if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = d ? ART.glyph(h) : h; } } b.setAttribute('aria-label', last ? 'Vault password' : d ? `Lock ${i + 1} open, letter ${b.dataset.h}` : `Lock ${i + 1}`); b.setAttribute('aria-pressed', i === cur);
    });
    $('extra').hidden = !x.extraShown; $('extra').textContent = x.extraShown ? 'Also: ' + x.extra : '';
    $('submitbtn').classList.toggle('ready', full && !x.done); $('submitbtn').disabled = x.done; $('submitbtn').innerHTML = cur === V.n ? 'Open vault' : 'Open lock';
    $('clearbtn').disabled = x.done || !x.slots.some((s, k) => s !== null && !x.fixed[k]); $('shufflebtn').disabled = x.done;
    $('hintbtn').innerHTML = ART.icon('hint') + `<small>Hints: ${R.hints - V.hints}</small>`; $('hintbtn').setAttribute('aria-label', `Hints, ${R.hints - V.hints} left`); $('hintbtn').disabled = x.done || !['letter', 'remove', 'extra'].some(k => VB.canHint(V, x, k));
    if (mode === 'lesson') coach();
  }
  function say(t, cls = '') { $('say').textContent = t; $('say').className = cls; }
  function coach() {
    const x = L(), full = VB.full(x), done = V.locks.filter(k => k.done).length; if (x.done) return;
    if ($('say').classList.contains('bad') && full) return;
    say(cur === V.n ? (full ? 'Now open the vault!' : 'These are the letters you recovered. Put them in order to spell the password.') : full ? 'Looks good! Press "Open lock", or Enter on a keyboard.' : done === 0 ? 'Read the clue, then tap the letters to spell the answer. You can also type.' : done === 1 ? 'The letter in the gold ring went to the vault password. Here is the next lock.' : 'Last small lock. You can pick any lock by tapping it on the vault.', 'coach');
  }

  // A letter that flies from one place to another
  function fly(c, from, to, then, ms = 190) {
    if (calm || !from || !to) return then && then();
    const f = el('div', 'fly', ART.glyph(c)), w = Math.min(from[2], 50); f.style.cssText = `left:${from[0] - w / 2}px;top:${from[1] - w / 2}px;width:${w}px;height:${w}px;font-size:${w * .5}px`; document.body.append(f);
    const a = f.animate([{ transform: 'none' }, { transform: `translate(${(to[0] - from[0]) / 2}px, ${(to[1] - from[1]) / 2 - (ms > 300 ? 60 : 12)}px) scale(1.12)` }, { transform: `translate(${to[0] - from[0]}px, ${to[1] - from[1]}px) scale(${to[2] / w * .95})` }], { duration: ms, easing: 'ease-in-out' });
    const end = () => { if (!f.isConnected) return; f.remove(); if (then) then(); }; a.onfinish = end; setTimeout(end, ms + 250);
  }
  function put(i, id) {
    if (i < 0) return; const x = L(), t = x.tray.find(k => k.id === id), from = mid($('tray').querySelector(`[data-n="${id}"]`)), slot = $('slots').children[i]; snd('tap'); if ($('say').className !== 'coach') say(''); paint(); keep();
    const g = slot.firstChild; if (g && !calm) { g.style.opacity = 0; fly(t.c, from, mid(slot), () => { g.style.opacity = ''; }); }
  }
  const can = () => V && screen === 'play' && !busy && $('veil').hidden && !L().done;
  const addTile = id => { if (can()) put(VB.place(L(), id), id); };
  function typeLetter(c) { if (!can()) return; const x = L(), i = VB.type(x, c); if (i >= 0) put(i, x.slots[i]); else if (!VB.full(x)) { say(`There is no ${c} left to use.`); snd('untap'); } }
  function undo(f) { if (can() && f(L())) { snd('untap'); say(''); paint(); keep(); } }
  function shuffle() {
    if (!can()) return; const kids = [...$('tray').children], was = new Map(kids.map(k => [k, mid(k)])); VB.shuffle(L()); L().tray.forEach(t => $('tray').append($('tray').querySelector(`[data-n="${t.id}"]`))); snd('shuffle'); keep();
    if (!calm) kids.forEach(k => { const a = was.get(k), b = mid(k); k.animate([{ transform: `translate(${a[0] - b[0]}px, ${a[1] - b[1]}px)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.3,1.4,.5,1)' }); });
  }

  function submit() {
    if (!can()) return; const x = L(), r = VB.submit(V, x);
    if (r === 'short') { snd('click'); return say(`Fill all ${x.word.length} spaces first.`); }
    if (r === 'wrong') { snd('wrong'); mood('laugh', 1400); wobble('shake'); { const [x, y, w] = mid($('vault')); pow('HA HA!', x + w * .16, y - $('vault').clientHeight * .3, '#fff'); } $('slots').classList.remove('no'); void $('slots').offsetWidth; $('slots').classList.add('no'); say(mode === 'c' || mode === 'd' ? `Not that one. Wrong tries: ${V.wrong}.` : 'Not that one. Try again!', 'bad'); head(); keep(); return; }
    if (r !== 'ok') return;
    busy = true; paint(); [...$('slots').children].forEach((b, i) => { b.classList.add('win'); b.style.animationDelay = i * .05 + 's'; });
    const fast = mode === 'r'; if (cur === V.n) return openVault(fast);
    const i = cur, left = V.locks.filter(k => !k.done).length; say(fast ? `+${R.lockPts}` : ['Click!', 'Unlocked!', 'Smooth!', 'Got it!', 'Clever!'][Math.floor(Math.random() * 5)], 'good'); snd('right');
    if (fast) { rap.score += R.lockPts; rap.locks++; head(); }
    later(() => { showSolved(i); turnHub(); mood('panic', fast ? 300 : 800); wobble('bump'); snd('unlock' + i % 4); const [a, b] = mid(svg.querySelector(`[data-lock="${i}"] .body`)); FX.sparks(a, b, 24); pow(['POP!', 'BOING!', 'CLUNK!', 'ZING!'][i % 4], a, b - 34, '#ffe14d'); }, fast ? 60 : 260);
    const tab = $('tabs').children[i], c = x.word[x.mark]; tab.style.opacity = 0; fly(c, mid($('slots').children[x.mark]), mid(tab), () => { tab.style.opacity = ''; }, fast ? 260 : 620);
    keep();
    later(() => { busy = false; if (!left) { svg.classList.add('final'); snd('ready'); } select(nextLock(i)); if (!left && mode !== 'lesson') say('All locks open. One word to go!', 'good'); }, fast ? 420 : 1150);
  }

  function openVault(fast) {
    svg.classList.remove('final'); svg.querySelector('.spin').style.transform = `rotate(${fast ? 720 : 1080}deg)`; svg.classList.add('opening'); svg.dataset.mood = 'panic'; { const [x, y] = mid($('vault')); later(() => pow('KA-CHUNK!', x, y, '#ffe14d'), fast ? 100 : 650); } snd('password'); say('Open!', 'good');
    const [a, b] = mid($('vault'));
    if (fast) { rap.score += R.vaultPts; rap.vaults++; save.rapid.vaults = Math.max(save.rapid.vaults || 0, rap.vaults); goals(); rap.hold = true; say(`Vault open! +${R.vaultPts}`, 'good'); head(); later(() => { snd('treasure'); FX.coins(a, b, 18); }, 250); later(() => { rap.hold = false; nextRapid(); }, 1150); return; }
    snd('door', .3); later(() => { snd('treasure'); FX.coins(a, b, mode === 'c' && level === 40 ? 70 : 30); }, 1500); later(result, 2350);
  }

  // ---------- results ----------
  function result() {
    const st = VB.stars(V), before = save.s[level] || 0; let html, btns;
    const why = st === 3 ? 'A perfect crack.' : `${plural(V.hints, 'hint')}, ${plural(V.wrong, 'wrong try').replace('trys', 'tries')}. For 3 stars: no hints, and no more than 1 wrong try.`;
    if (mode === 'c') {
      save.s[level] = Math.max(before, st); delete save.cur.c; const n = level < 40 ? level + 1 : nextLevel();
      html = `<h3>${level === 40 ? 'You cracked the last vault!' : 'You found: ' + V.loot}</h3>`; if (level === 40) html += `<p>Inside: ${V.loot}. ${nextLevel() ? 'A few vaults are still waiting for you.' : `All 40 vaults are open. You have ${total(starsIn)} of 120 stars.`}</p>`;
      btns = (n ? `<button class="btn go" data-do="level" data-n="${n}">${level === 40 ? 'Go to vault ' + n : 'Next vault'}</button>` : `<button class="btn go" data-do="daily">Daily Vault</button>`) + `<button class="btn dim" data-do="level" data-n="${level}">Again</button><button class="btn dim" data-do="levels">Map</button>`;
    } else if (mode === 'd') {
      const first = save.day.last !== dayK; VB.finishDay(save.day, dayK); delete save.cur.d; const s = VB.streakNow(save.day, today());
      html = `<h3>${first ? 'Daily Vault cracked!' : 'Cracked again!'}</h3><p>Streak: <b>${plural(s, 'day')}</b>. Longest: <b>${plural(save.day.best, 'day')}</b>.<br>${untilNext()}</p>`;
      btns = `<button class="btn go" data-do="play">Play the campaign</button><button class="btn dim" data-do="title">Menu</button>`;
    } else { save.taught = 1; html = '<h3>You are a vault cracker now!</h3><p>Open a vault with no hints and at most 1 wrong try to earn 3 stars.</p>'; btns = `<button class="btn go" data-do="play">${nextLevel() === 1 ? 'Start vault 1' : 'Play'}</button><button class="btn dim" data-do="title">Menu</button>`; }
    goals(); $('work').hidden = true; $('result').hidden = false; svg.classList.remove('opening'); svg.classList.add('opened');
    $('result').innerHTML = html + `<div class="pwd" aria-label="Password: ${V.pw}">${[...V.pw].map(c => `<span>${ART.glyph(c)}</span>`).join('')}</div>` + (mode === 'lesson' ? '' : `<div class="big3" role="img" aria-label="${plural(st, 'star')}">${ART.stars3(st)}</div><p>${why}</p>`) + `<div class="row">${btns}</div>`;
    if (mode !== 'lesson') { [...$('result').querySelectorAll('.big3 .star')].slice(0, st).forEach((s, i) => { s.style.animationDelay = .15 + i * .3 + 's'; later(() => { snd('star' + (i + 1)); const [x, y] = mid(s); FX.sparks(x, y, 12); }, 200 + i * 300); }); if (st === 3) later(() => { snd('perfect'); FX.party(); }, 1150); }
    const go = $('result').querySelector('.go'); later(() => go.focus({ preventScroll: true }), 300);
  }
  function untilNext() { const n = new Date(), m = Math.max(1, Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n) / 6e4)); return `Next vault in ${m >= 60 ? Math.floor(m / 60) + ' h ' : ''}${m % 60} min.`; }

  // ---------- modes ----------
  function playLevel(n, fresh) { if (!won(n) && !VB.isOpen(won, n)) return; level = n; lvWorld = Math.floor((n - 1) / 10); enter('c', 'c:' + n, lvWorld, fresh ? null : kept('c', n, 'c:' + n)); }
  function playDaily(fresh) { dayK = today(); const id = VB.dailyId(dayK); enter('d', id, VB.dayNo(dayK) % 4, fresh ? null : kept('d', dayK, id)); }
  const playLesson = () => enter('lesson', 'lesson', 0);

  function startRapid() { rap = { t: R.rapidTime, score: 0, vaults: 0, locks: 0, hold: false, turn: Math.floor(Math.random() * 4) }; nextRapid(); }
  function nextRapid() {
    let seen = (save.rapid.seen || []).filter(i => i < VB.rapid.length); if (seen.length >= VB.rapid.length - 5) seen = seen.slice(-5);
    const pool = VB.rapid.map((_, i) => i).filter(i => !seen.includes(i)), i = pool[Math.floor(Math.random() * pool.length)]; seen.push(i); save.rapid.seen = seen; store();
    enter('r', 'r:' + i, rap.turn++ % 4); let was = performance.now(); clearInterval(clock);
    clock = setInterval(() => { const now = performance.now(), d = (now - was) / 1000; was = now; if (rap.hold || !$('veil').hidden || document.hidden) return; const a = Math.ceil(rap.t); rap.t -= Math.min(d, 1); if (Math.ceil(rap.t) !== a) { if (rap.t <= 10 && rap.t > 0) snd('tock'); tickShow(); } if (rap.t <= 0) endRapid(); }, 100);
  }
  function tickShow() { const s = Math.max(0, Math.ceil(rap.t)); $('rating').innerHTML = `<span class="${s <= 10 ? 'low' : ''}">${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</span>`; $('rating').setAttribute('aria-label', `${s} seconds left`); }
  function endRapid() {
    clearInterval(clock); clock = 0; busy = true; run++; const best = rap.score > save.rapid.best; if (best) save.rapid.best = rap.score; save.rapid.vaults = Math.max(save.rapid.vaults || 0, rap.vaults); goals(); snd('over'); if (best) { snd('perfect', .9); FX.party(); }
    const miss = V.open ? [] : [...V.locks.filter(x => !x.done), V.final];
    openBox(`<h2>${best ? 'New personal best!' : 'Time is up!'}</h2><div class="grid"><div><b>${rap.score.toLocaleString()}</b>points</div><div><b>${save.rapid.best.toLocaleString()}</b>personal best</div><div><b>${rap.vaults}</b>vaults opened</div><div><b>${rap.locks}</b>locks opened</div></div>${miss.length ? `<div class="ans"><b>The vault you were on</b>${miss.map(x => `<span>${x.clue}: <b>${x.word}</b></span>`).join('')}</div>` : ''}<div class="col"><button class="btn go" data-do="rapid">Play again</button><button class="btn dim" data-do="title">Menu</button></div>`);
  }

  // ---------- pause, hints, stats ----------
  function pause() {
    if (screen !== 'play' || !$('veil').hidden) return; if (!$('result').hidden) return show(mode === 'c' ? 'levels' : 'title'); if (mode !== 'r' && V.open) return; const r = mode === 'r';
    openBox(`<h2>Paused</h2><p>${r ? 'The clock has stopped.' : mode === 'lesson' ? 'This one is just for practice.' : `So far: ${plural(V.hints, 'hint')} used, ${V.wrong} wrong. Your progress is saved.`}</p><div class="col"><button class="btn go" data-do="close">Keep going</button>${r ? '<button class="btn" data-do="skip">Skip this vault (5 seconds)</button>' : ''}<button class="btn dim" data-do="restart">${r ? 'Start a new run' : 'Restart this vault'}</button><button class="btn dim" data-do="${mode === 'c' ? 'levels' : 'title'}">${mode === 'c' ? 'Back to the map' : mode === 'lesson' ? 'Skip practice' : 'Leave'}</button><div class="row"><span class="toggles"></span><a class="home" href="/games/">Arcade</a></div></div>`, closeBox, r);
  }
  function hints() {
    if (!can()) return; const x = L(), r = mode === 'r', left = R.hints - V.hints, after = VB.stars({ hints: V.hints + 1, wrong: V.wrong });
    const b = (k, t, on, off) => { const ok = VB.canHint(V, x, k); return `<button class="btn hintb" data-do="hint" data-kind="${k}" ${ok ? '' : 'disabled'}><span>${t}<small>${ok ? on : off}</small></span></button>`; };
    openBox(`<h2>Need a hint?</h2><p>${plural(left, 'hint')} left in this vault. ${r ? `Each one costs ${R.hintCost} seconds.` : mode === 'lesson' ? 'Hints are free in practice.' : `If you use one now, the most you can earn is ${plural(after, 'star')}.`}</p><div class="col">${b('letter', 'Reveal a letter', 'Puts one correct letter in its place', 'Your letters are already right')}${b('remove', 'Remove a wrong letter', 'Crosses out a letter you do not need', 'There are no wrong letters here')}${b('extra', 'Another clue', 'Tells you a little more about the word', x.extraShown ? 'You already have it' : 'Not available in Rapid Crack')}<button class="btn go" data-do="close">No thanks</button></div>`, closeBox);
  }
  function useHint(kind) {
    closeBox(); if (!can()) return; const h = VB.hint(V, L(), kind); if (!h) return; snd('hint');
    if (mode === 'r') { rap.t -= R.hintCost; tickShow(); if (rap.t <= 0) return endRapid(); }
    say(''); paint(); head(); keep(); say(kind === 'letter' ? `${h.letter} goes in space ${h.at + 1}.` : kind === 'remove' ? `You do not need the ${h.letter}.` : 'Here is another clue.', 'good');
    if (kind === 'letter') { const [x, y] = mid($('slots').children[h.at]); FX.sparks(x, y, 10); }
  }
  function stats() {
    const perfect = Object.values(save.s).filter(x => x === 3).length, c = (n, t) => `<div><b>${n}</b>${t}</div>`; goals();
    openBox(`<h2>Your record</h2><div class="grid">${c(total(wonIn) + ' / 40', 'vaults cracked')}${c(total(starsIn) + ' / 120', 'stars')}${c(perfect, 'perfect vaults')}${c(save.rapid.best.toLocaleString(), 'Rapid Crack best')}${c(VB.streakNow(save.day, today()), 'day streak now')}${c(save.day.best || 0, 'longest streak')}</div><h3>Arcade goals</h3><p>Each one is worth 3 stars in the arcade.</p><ul class="goals">${GOALS.map(([k, t]) => `<li>${ART.star(!!save.g[k])}<span>${t}${save.g[k] ? ' (done)' : ''}</span></li>`).join('')}</ul><div class="col"><button class="btn go" data-do="close">Close</button></div>`, closeBox);
  }

  // ---------- presses ----------
  const DO = {
    title: () => show('title'), worlds: () => show('worlds'), levels: () => show('levels'), world: n => { lvWorld = n; show('levels'); }, level: n => playLevel(n),
    play: () => { if (!save.taught) return playLesson(); const n = nextLevel(); n ? playLevel(n) : show('worlds'); },
    daily: () => playDaily(), rapid: startRapid, lesson: playLesson, stats, pause, hints, submit, shuffle, close: closeBox,
    clear: () => undo(VB.clear), slot: n => undo(x => VB.take(x, n)), tile: addTile, tab: n => { if (!busy) { snd('click'); select(n); } },
    restart: () => { if (mode === 'c') playLevel(level, true); else if (mode === 'd') playDaily(true); else if (mode === 'r') startRapid(); else playLesson(); },
    skip: () => { closeBox(); rap.t -= R.skipCost; if (rap.t <= 0) return endRapid(); if (!rap.hold) nextRapid(); },
  };
  const QUIET = ['tile', 'slot', 'submit', 'shuffle', 'clear', 'tab', 'hint'];
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; SND.start(); const k = b.dataset.do; if (!QUIET.includes(k)) snd('click');
    if (k === 'mute') { const m = b.dataset.kind; save.opt[m] = !save.opt[m]; SND.set(m, save.opt[m]); store(); const again = b.matches(':focus-visible'), host = b.closest('#box') || $('title'); fillToggles(); if (again) host.querySelector(`[data-kind="${m}"]`).focus(); return; }
    if (k === 'skip' && (b.closest('#box') === null)) return;
    if (k === 'hint') useHint(b.dataset.kind); else if (k === 'levels' && mode === 'lesson') show('title'); else { if (k === 'title' && mode === 'lesson' && screen === 'play') { save.taught = 1; store(); } DO[k](+b.dataset.n); }
    if (e.detail > 0 && document.activeElement === b) b.blur(); // so Enter submits the word, not the last thing clicked
  });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; SND.start(); const k = e.key;
    if (k === 'Escape') { if (!$('veil').hidden) { if (boxClose) boxClose(); } else if (screen === 'play') pause(); else if (screen === 'levels') show('worlds'); else if (screen === 'worlds') show('title'); return; }
    if (!V || screen !== 'play' || !$('veil').hidden || !$('result').hidden) return;
    if (/^[a-z]$/i.test(k)) { if (!e.repeat) typeLetter(k.toUpperCase()); }
    else if (k === 'Backspace') { e.preventDefault(); undo(x => VB.back(x) >= 0); }
    else if (k === 'Enter') { const f = document.activeElement; if (f && f.matches('button:focus-visible, a')) return; e.preventDefault(); if (!e.repeat) submit(); }
    else if (/^[1-6]$/.test(k) && +k <= V.n) { if (!busy) { snd('click'); select(k - 1); } }
    else if ((k === 'ArrowRight' || k === 'ArrowLeft') && !busy) { const n = VB.ready(V) ? V.n + 1 : V.n; snd('click'); select((cur + (k === 'ArrowRight' ? 1 : n - 1)) % n); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'r' && clock) pause(); else if (!document.hidden && screen === 'title') drawTitle(); });

  // ---------- go ----------
  document.querySelectorAll('.bar .round').forEach(b => b.innerHTML = ART.icon(b.id === 'pausebtn' ? 'pause' : 'back'));
  $('clearbtn').innerHTML = ART.icon('clear') + '<small>Clear</small>'; $('clearbtn').setAttribute('aria-label', 'Clear'); $('clearbtn').title = 'Clear'; $('shufflebtn').innerHTML = ART.icon('shuffle') + '<small>Shuffle</small>'; $('shufflebtn').setAttribute('aria-label', 'Shuffle'); $('shufflebtn').title = 'Shuffle'; $('hintbtn').title = 'Hints';
  SND.set('music', save.opt.music); SND.set('sfx', save.opt.sfx); fillToggles(); show('title');
})();
