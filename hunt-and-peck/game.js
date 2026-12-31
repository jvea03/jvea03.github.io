// Screens, keyboard, pictures. The rules are in sim.js.
(() => {
  const { Words, Sim, Art, Sound } = window, $ = id => document.getElementById(id), KEY = 'hunt-and-peck-1', OWN = 'hunt-and-peck-words';
  let save = {}; try { save = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  save = { st: [], pace: 'hen', vol: .7, mus: .35, guide: true, board: true, calm: matchMedia('(prefers-reduced-motion:reduce)').matches, keys: {}, best: {}, ...save };
  if (!Array.isArray(save.st)) save.st = []; if (!Sim.PACE[save.pace]) save.pace = 'hen';
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
  const touch = matchMedia('(pointer:coarse)').matches; document.body.classList.toggle('touch', touch);
  const star = on => `<svg class="star${on ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.8 7.2.7-5.5 4.9 1.7 7.300L12 17.8 5.6 21.700l1.7-7.300L1.8 9.5 9 8.800z"/></svg>`;
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

  // ---------- keyboard ----------
  const FINGER = ['left little finger', 'left ring finger', 'left middle finger', 'left pointer', 'right pointer', 'right middle finger', 'right ring finger', 'right little finger', 'thumb'];
  const TINT = ['#ff9f9f', '#ffc27a', '#ffe36e', '#a9e39a', '#8fe0d2', '#9ecbff', '#c5b3ff', '#ffb3e0', '#fff3dc'];
  const TALL = [14, 20, 24, 21, 21, 24, 20, 14];
  const OF = {}; [['1qaz', 0], ['2wsx', 1], ['3edc', 2], ['45rtfgvb', 3], ['67yuhjnm', 4], ['8ik,', 5], ['9ol.', 6], ["0p-'", 7], [' ', 8]].forEach(([k, f]) => [...k].forEach(c => { OF[c] = f; }));
  const fingerOf = c => OF[c] ?? OF[Sim.bare(c)] ?? 7;
  let keyEl = {}, shift = false, hands = [];
  document.querySelectorAll('.hand').forEach((h, s) => { for (let i = 0; i < 4; i++) { const e = document.createElement('i'), f = s * 4 + i; e.style.height = TALL[f] / 24 * 100 + '%'; e.style.setProperty('--c', TINT[f]); h.append(e); hands[f] = e; } });
  function deck(used, taught) {
    const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']; let has = new Set([...used].map(c => c.toLowerCase()));
    if (/[0-9]/.test(used)) rows.unshift('1234567890');
    if (/[,.]/.test(used) && !touch) rows[rows.length - 1] += ',.'; if (/['-]/.test(used)) rows[rows.length - 2] += used.includes("'") ? "'" : ''; 
    const flat = rows.join('') + ' ' + (touch ? ',.' : ''), more = [...has].filter(c => !flat.includes(c) && c.trim()); if (more.length) rows.unshift(more.slice(0, 11).join(''));
    keyEl = {}; const box = $('keys'); box.textContent = '';
    const make = (c, cls, label) => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.className = 'key ' + (cls || ''); b.textContent = label || c; b.dataset.k = c; b.style.setProperty('--c', TINT[fingerOf(c)]); if (c === 'f' || c === 'j') b.classList.add('bump'); keyEl[c] = b; return b; };
    const caps = /[A-Z]/.test(used);
    rows.forEach((r, i) => { const row = document.createElement('div'); row.className = 'krow'; const last = i === rows.length - 1;
      if (caps && last && !touch) { const s = make('shift', 'wide', 'Shift'); row.append(s); }
      [...r].forEach(c => row.append(make(c, taught && !taught.includes(c) ? 'dim' : '')));
      if (caps && last && !touch) { const s = make('shift2', 'wide', 'Shift'); s.dataset.k = 'shift'; row.append(s); }
      // Slide the rows so every key sits where it does on a real keyboard.
      const from = { 1: -5, q: -4.5, a: -4.25, z: -3.75 }[r[0]]; if (from != null && (!touch || innerWidth > 700)) row.style.transform = `translateX(calc(var(--u) * ${from + (r.length - 1) / 2}))`;
      box.append(row); });
    if (used.includes(' ')) { const row = document.createElement('div'); row.className = 'krow'; if (touch && caps) row.append(make('shift', 'wide', 'Shift')); if (touch && /[,.]/.test(used)) row.append(make(','), make(' ', 'space short', 'space'), make('.')); else row.append(make(' ', 'space', 'space')); box.append(row); }
  }
  let lit = [], litC = null;
  function light(c, text) {
    if (c === litC && !text) return; litC = c; lit.forEach(e => e.classList.remove('next', 'on')); lit = [];
    if (c == null) { $('say').textContent = text || ''; return; }
    const low = c.toLowerCase(), f = fingerOf(low), up = c !== low, name = c === ' ' ? 'Space' : c;
    const add = e => { if (e) lit.push(e); }; const k = keyEl[low]; if (k) { k.classList.add('next'); add(k); }
    if (up) { const s = keyEl[f < 4 && keyEl.shift2 ? 'shift2' : 'shift']; if (s) { s.classList.add('next'); add(s); } const h = hands[f < 4 ? 7 : 0]; h.classList.add('on'); add(h); }
    if (f < 8) { hands[f].classList.add('on'); add(hands[f]); }
    $('say').textContent = text || `${up ? 'Shift and ' : ''}${name}: ${FINGER[f]}`;
  }
  $('deck').addEventListener('pointerdown', e => { const b = e.target.closest('.key'); if (!b) return; e.preventDefault(); Sound.wake(); const k = b.dataset.k;
    if (k === 'shift') { shift = !shift; keyEl.shift.classList.toggle('lock', shift); return; }
    press(shift ? k.toUpperCase() : k, true); if (shift) { shift = false; keyEl.shift.classList.remove('lock'); } });
  function flash(c, cls) { const k = keyEl[String(c).toLowerCase()]; if (k) { k.classList.add(cls); setTimeout(() => k.classList.remove(cls), 120); } }

  // ---------- state ----------
  let S = null, opt = null, mode = 'menu', lesson = null, T = 0, over = 0;
  const fxs = [], hen = { peck: 0, crow: 0, sad: 0, key: 0, car: 0 }; let hudOld = '', shake = 0, noteT = 0, jumpT = 0, combo = 0;
  const add = o => { if (fxs.length < 220) fxs.push({ t: 0, ...o }); };
  const show = (id, on) => { $(id).hidden = !on; };
  function note(big, small, time = 1.7) { $('note').innerHTML = esc(big) + (small ? `<small>${esc(small)}</small>` : ''); noteT = time; }
  function screen(m) {
    mode = m; const game = m !== 'menu' && m !== 'list' && m !== 'yard';
    show('menu', m === 'menu'); show('list', m === 'list'); show('yard', m === 'yard'); show('hud', game); show('deck', game); show('pause', m === 'pause'); show('over', m === 'over'); show('lesson', m === 'lesson');
    $('deck').classList.toggle('off', !touch && !save.board); $('deck').classList.toggle('quiet', !save.guide);
    Sound.music(m === 'play' || m === 'lesson'); size(); if (m !== 'play') Sound.hush();
    const first = { menu: 'go', pause: 'resume' }[m]; if (first && !touch) $(first).focus();
  }
  const weakMap = k => { const w = {}; for (const c in save.keys) { const [a, b] = save.keys[c]; if (a + b >= 6) w[c] = b / (a + b) * k; } return w; };
  const weakest = () => Object.entries(weakMap(1)).filter(e => e[1] > .03).sort((a, b) => b[1] - a[1]).slice(0, 5).map(e => e[0]);
  function begin(o) {
    opt = o; S = Sim.start({ ...o, pace: save.pace, weak: o.level == null ? weakMap(o.drill ? 14 : 4) : null }); fxs.length = 0; hen.sad = 0; hen.crow = 0; shake = jumpT = combo = 0; scene = o.level ?? [1, 2, 3, 0][Math.floor(Math.random() * 4)];
    const L = S.lv, texts = L ? [...S.pool, ...(L.warm || []), ...(L.boss ? L.boss.says : [])] : S.pool.map(x => x.text || x), used = texts.join('') + (L && L.keys || '');
    deck(used, L ? Words.keysTo(o.level) : null); hudOld = ''; hud(); $('prog').querySelector('b').textContent = L ? L.name : o.name; show('bSay', !!o.spell); litC = undefined; $('note').textContent = ''; noteT = 0; document.activeElement?.blur?.();
    // A new key is met before it is needed: find it, press it, go on.
    const meet = L ? (o.level === 7 ? [',', '.', 'A', 'L'] : [...L.keys]) : [];
    if (meet.length) { lesson = { q: meet, i: 0 }; screen('lesson'); teach(); } else ready();
  }
  function teach() { const c = lesson.q[lesson.i], f = fingerOf(c.toLowerCase()), up = c !== c.toLowerCase(), L = $('lesson'); L.querySelector('h2').textContent = lesson.i ? 'And this one' : 'New keys. Press this one'; const cap = L.querySelector('.cap'); cap.textContent = c.length && !up && /[a-z]/.test(c) ? c.toUpperCase() : c; cap.style.setProperty('--c', TINT[f]); L.querySelector('p').textContent = up ? `Hold Shift with your ${f < 4 ? 'right' : 'left'} little finger, then press ${c}.` : `Use your ${FINGER[f]}.`; light(c); }
  function ready() { lesson = null; screen('play'); if (S.lv) note(S.lv.name, S.lv.tip, 4.5); else note(opt.name, opt.spell ? 'Listen, look, then type it from memory' : 'How long can you hold out?', 3); }
  $('lesson').querySelector('button').onclick = e => { e.currentTarget.blur(); ready(); };

  function press(c, tapped) {
    if (mode === 'lesson') { const want = lesson.q[lesson.i]; if (c === want || (want === want.toLowerCase() && c.toLowerCase() === want)) { flash(c, 'down'); Sound.play('peck', lesson.i); hen.peck = 1; hen.key++; if (++lesson.i >= lesson.q.length) ready(); else teach(); } else { flash(c, 'bad'); Sound.play('oops'); } return; }
    if (mode !== 'play' || !S) return;
    const r = Sim.type(S, c); flash(c, r === 'miss' ? 'bad' : 'down'); if (tapped && r === 'hit' && navigator.vibrate && !save.calm) try { navigator.vibrate(8); } catch {}
    events();
  }
  const pause = () => { if (mode !== 'play' && mode !== 'lesson') return; $('pTip').textContent = S.lv ? S.lv.tip : 'Backspace lets go of a word so you can switch to a closer fox.'; $('redo').textContent = S.endless ? 'Stop and see results' : 'Start over'; screen('pause'); };
  const resume = () => { document.activeElement?.blur?.(); if (lesson) { screen('lesson'); teach(); } else screen('play'); };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || (e.altKey && e.key.length > 1)) return; Sound.wake();
    if (e.key === 'Escape') { if (mode === 'play' || mode === 'lesson') pause(); else if (mode === 'pause') resume(); else if (mode === 'list' || mode === 'yard') screen('menu'); return; }
    if (mode !== 'play' && mode !== 'lesson') return;
    if (e.key === 'Enter') { if (e.target.closest?.('button')) return; e.preventDefault(); if (mode === 'play' && !e.repeat) { Sim.crow(S); events(); } return; }
    if (e.key === 'Backspace') { e.preventDefault(); if (mode === 'play') Sim.drop(S); return; }
    if (e.key.length !== 1) return; if (e.key === ' ' && e.target.closest?.('button')) e.target.blur();
    e.preventDefault(); if (!e.repeat) press(e.key);
  });
  addEventListener('pointerdown', () => Sound.wake());
  addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  // ---------- what the rules report ----------
  function events() {
    for (const e of S.ev.splice(0)) {
      const f = e.f;
      if (e.type === 'peck') { hen.peck = 1; hen.key = e.ch.charCodeAt(0); hen.car = f.at / f.text.length; Sound.play('peck', combo++); const p = spot(f); add({ k: 'egg', f, x0: G.hx, y0: G.hy, x: p.x, y: p.y - 48 * G.s, life: .16, big: f.at >= f.text.length }); }
      else if (e.type === 'oops') { combo = 0; hen.sad = .5; Sound.play('oops'); }
      else if (e.type === 'case') { note(/[A-Z]/.test(f0() || '') ? 'Hold Shift for a capital' : 'Small letter: let go of Shift or Caps Lock', '', 1.3); }
      else if (e.type === 'jam') { note('Keys jammed!', 'Slow down and find the right one', 1.6); Sound.play('jam'); }
      else if (e.type === 'egged') { Sound.play(f.corn ? 'corn' : 'egged'); combo = f.corn ? combo : 0; const p = spot(f); for (let i = 0; i < (save.calm ? 3 : 9); i++) add({ k: f.corn ? 'pop' : 'bit', x: p.x, y: p.y - (f.corn ? 0 : 60) * G.s, vx: (Math.random() - .4) * 260, vy: -80 - Math.random() * 220, life: .7, wait: f.corn ? 0 : .16, c: ['#ffbf1f', '#fffdf4', '#ffe9b0'][i % 3] }); if (!f.corn && !f.pie && !save.calm) shake = .15; if (f.text.length > 6 && !f.boss) add({ k: 'word', x: p.x, y: p.y - 120 * G.s, text: ['Eggcellent!', 'Splat!', 'Cracked it!', 'Over easy!'][f.id % 4], life: 1, wait: .15 }); }
      else if (e.type === 'steal') { Sound.play('steal'); hen.sad = 1.3; note(S.eggs ? 'An egg is gone!' : 'The nest is empty', '', 1.2); }
      else if (e.type === 'spawn') { if (opt.spell) Sound.speak(f.text); }
      else if (e.type === 'wave' && e.n) { note(S.lv ? (e.n === S.lv.waves.length - 1 && !S.lv.boss ? 'Last wave' : 'More foxes!') : 'Wave ' + (e.n + 1), '', 1.4); Sound.play('wave'); }
      else if (e.type === 'egg') note('Dot laid a new egg!', '', 1.5);
      else if (e.type === 'corn') { note('Corn break!', 'Catch the letters. Nothing to lose.', 1.8); Sound.play('ready'); }
      else if (e.type === 'boss') { note(e.b.name, 'Type what it says', 2.4); Sound.play('bossin'); }
      else if (e.type === 'bossout') { jumpT = .01; note(S.opt.level === 9 ? 'He jumped over the lazy dog!' : 'The fox ran off!', '', 3); Sound.play('won'); }
      else if (e.type === 'throw') Sound.play('throw');
      else if (e.type === 'ready') Sound.play('ready');
      else if (e.type === 'crow') { hen.crow = 1; Sound.play('crow'); note('Cock-a-doodle-doo!', '', 1.2); }
      else if (e.type === 'won' || e.type === 'lost') { over = e.type === 'won' ? .9 : 1.3; if (!S.boss || e.type === 'lost') Sound.play(e.type); }
    }
  }
  const nearest = () => Sim.live(S).filter(f => !f.boss || true).sort((a, b) => (b.pie && b.x < .35 ? 1 : 0) - (a.pie && a.x < .35 ? 1 : 0) || a.x - b.x)[0];
  const f0 = () => { const f = S.lock || nearest(); return f && Sim.next(f); };

  function ended() {
    const L = S.lv, bits = Sim.stars(S), acc = Sim.acc(S), wpm = Math.round(Sim.wpm(S)), n = opt.level;
    for (const c of new Set([...Object.keys(S.hits), ...Object.keys(S.miss)])) { const k = save.keys[c] || [0, 0]; k[0] += S.hits[c] || 0; k[1] += S.miss[c] || 0; if (k[0] + k[1] > 200) { k[0] /= 2; k[1] /= 2; } save.keys[c] = k.map(v => Math.round(v * 10) / 10); }
    if (L) save.st[n] = (save.st[n] || 0) | bits;
    const old = save.best[opt.pack] || 0, rec = !L && opt.pack && S.score > old; if (rec) save.best[opt.pack] = S.score; keep();
    const won = S.state === 'won';
    $('oHead').textContent = L ? (won ? 'The eggs are safe' : 'The foxes got the eggs') : `You held out for ${S.wave + 1} wave${S.wave ? 's' : ''}`;
    $('oText').textContent = L ? (won ? '' : save.pace === 'chick' ? 'Watch the closest fox, and take your time over each key.' : 'You can slow the foxes down on the title screen.') : `${S.score.toLocaleString()} points${rec && old ? '. A new record!' : old && !rec ? `. Your best is ${old.toLocaleString()}` : ''}`;
    $('stars').innerHTML = L ? [['Finish the level', 1], ['Get 92% of the keys right', 2], ['Keep all five eggs', 4]].map(([t, b]) => `<li>${star(bits & b)}<span>${t}</span></li>`).join('') : '';
    $('nW').textContent = wpm; $('nA').textContent = Math.floor(acc * 100) + '%'; $('nS').textContent = S.best;
    const bad = Object.entries(S.miss).sort((a, b) => b[1] - a[1]).slice(0, 4).map(e => e[0]);
    $('tricky').innerHTML = bad.length ? 'Keys to practice: ' + bad.map(c => `<kbd style="--c:${TINT[fingerOf(c)]}">${c === ' ' ? 'space' : esc(c)}</kbd>`).join('') : S.right ? 'You did not miss a single key.' : '';
    const nx = $('next'); nx.textContent = L ? (won ? (n < 9 ? 'Next level' : 'Practice yard') : 'Try again') : 'Play again'; nx.onclick = () => L && won ? (n < 9 ? begin({ level: n + 1 }) : (packs(), screen('yard'))) : begin(opt); $('again').hidden = !(L && won);
    // Fingers are still typing when this opens, so the buttons wait a moment and nothing is focused but the heading.
    screen('over'); $('over').inert = true; setTimeout(() => { $('over').inert = false; if (mode === 'over') $('oHead').focus({ preventScroll: true }); }, 700); S = null;
  }

  // ---------- menus ----------
  const firstOpen = () => { let n = 0; while (n < 9 && save.st[n] & 1) n++; return n; };
  function title() { const n = firstOpen(); $('go').textContent = save.st.some(Boolean) ? `Play level ${n + 1}` : 'Start typing'; S = null; lesson = null; scene = Math.min(9, n); document.querySelectorAll('[name=pace]').forEach(r => { r.checked = r.value === save.pace; }); screen('menu'); }
  document.querySelectorAll('[name=pace]').forEach(r => { r.onchange = () => { save.pace = r.value; keep(); }; });
  $('go').onclick = () => begin({ level: firstOpen() });
  $('pick').onclick = () => { $('levels').innerHTML = Words.LEVELS.map((L, i) => `<button data-n="${i}"><b>${i + 1}. ${L.name}</b><span>${i === 7 ? 'Capitals , .' : i === 8 ? '1 2 3 to 0' : i === 9 ? 'Sentences' : [...L.keys.toUpperCase()].join(' ')}</span><span class="mini" role="img" aria-label="${[1, 2, 4].filter(b => save.st[i] & b).length} of 3 stars">${[1, 2, 4].map(b => star(save.st[i] & b)).join('')}</span></button>`).join(''); screen('list'); };
  $('levels').onclick = e => { const b = e.target.closest('button'); if (b) begin({ level: +b.dataset.n }); };
  function packs() {
    const weak = weakest(), card = (k, name, about, off) => `<button data-p="${k}"${off ? ' disabled' : ''}><b>${name}</b><span>${about}</span>${save.best[k] ? `<span class="mini">Best ${save.best[k].toLocaleString()}</span>` : ''}</button>`;
    $('packs').innerHTML = card('drill', 'My tricky keys', weak.length ? 'Extra work for ' + weak.map(c => c === ' ' ? 'space' : esc(c.toUpperCase())).join(' ') : 'Play a few levels first', !weak.length) + Object.entries(Words.PACKS).map(([k, p]) => card(k, p.name, p.about)).join('');
    let own = ''; try { own = localStorage.getItem(OWN) || ''; } catch {} $('own').value = own; $('ownMsg').textContent = '';
  }
  $('prac').onclick = () => { packs(); screen('yard'); };
  $('packs').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.p; if (k === 'drill') return begin({ pack: 'drill', name: 'My tricky keys', list: Words.PACKS.mix.list, drill: true }); const p = Words.PACKS[k], spell = $('test').checked && !p.math; begin({ pack: k, name: p.name, list: p.list, math: p.math, spell }); };
  $('ownGo').onclick = () => { const list = Words.clean($('own').value); if (!list.length) { $('ownMsg').textContent = 'Add at least one word first.'; $('own').focus(); return; } try { localStorage.setItem(OWN, $('own').value); } catch {} begin({ pack: '', name: 'My words', list, spell: $('test').checked }); };
  document.querySelectorAll('[data-close]').forEach(b => { b.onclick = title; });
  for (const k of ['vol', 'mus']) { $(k).value = save[k]; $(k).oninput = () => { save[k] = +$(k).value; Sound.level(save.vol, save.mus); keep(); }; }
  for (const k of ['guide', 'board', 'calm']) { $(k).checked = save[k]; $(k).onchange = () => { save[k] = $(k).checked; keep(); $('deck').classList.toggle('off', !touch && !save.board); $('deck').classList.toggle('quiet', !save.guide); litC = undefined; size(); }; }
  Sound.level(save.vol, save.mus);
  $('tPause').onclick = pause; $('resume').onclick = resume; $('redo').onclick = () => { if (S.endless && S.right) { S.state = 'stopped'; ended(); } else begin(opt); }; $('quit').onclick = title; $('home').onclick = title; $('again').onclick = () => begin(opt);
  $('bCrow').onclick = e => { e.currentTarget.blur(); if (mode === 'play') { Sim.crow(S); events(); } };
  $('bSay').onclick = e => { e.currentTarget.blur(); const f = S && (S.lock || nearest()); if (f) Sound.speak(f.text); };

  // ---------- the picture ----------
  const cv = $('view'), c = cv.getContext('2d'), back = document.createElement('canvas'); let W = 0, H = 0, D = 1, scene = 0, drawn = ''; const G = {};
  function size() {
    const r = $('field').getBoundingClientRect(); W = Math.round(r.width); H = Math.round(r.height); if (!W || !H) return; D = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== W * D || cv.height !== H * D) { cv.width = W * D; cv.height = H * D; }
    const menu = mode === 'menu' || mode === 'list' || mode === 'yard', tall = W < H * 1.1; G.s = Math.max(.5, Math.min(1.7, Math.min(W / (tall ? 620 : 960), H / 500))); const s = G.s;
    G.ox = menu && !tall ? Math.min(440, W * .5) : 0; G.oy = 0; G.top = H * (tall && !menu ? .4 : .42); if (menu && tall) { G.top = H * .13; }
    G.floor = menu && tall ? H * .28 : H; G.henX = G.ox + 118 * s; G.henY = G.floor - (G.floor - G.top) * .24; G.hx = G.henX; G.hy = G.henY - 100 * s; G.x0 = G.ox + 250 * s; G.font = Math.max(18, Math.round(24 * Math.min(1.25, s + .1)));
  }
  addEventListener('resize', size);
  const bossX = () => G.x0 + 90 * G.s + S.boss.x * (W - G.x0 - 230 * G.s);
  const laneY = l => G.top + (G.floor - G.top) * (.3 + l * .21);
  function spot(f) {
    if (f.corn) return { x: G.ox + 60 * G.s + f.x * (W - G.ox - 120 * G.s), y: f.y * (G.floor - 30) }; const x = G.x0 + f.x * (W - G.x0 - 14 * G.s);
    if (f.boss) return { x: bossX(), y: laneY(1.9) }; const y = laneY(f.lane); return { x, y: f.pie ? y - 60 * G.s - Math.sin(Math.min(1, f.x / .8) * Math.PI) * 50 * G.s : y };
  }
  function label(f, p, lock) {
    const fs = f.corn || f.pie ? G.font * 1.25 : G.font * (lock ? 1.15 : 1); c.font = `700 ${fs}px "Courier Prime","Courier New",monospace`; const cw = c.measureText('m').width, sum = f.show ? f.show + ' = ' : '', secret = f.hide && f.t > 2.4 && !f.done;
    if (f.corn || f.pie) { c.textAlign = 'center'; c.fillStyle = Art.INK; c.textBaseline = 'middle'; c.fillText(f.text, p.x, p.y + 2); return; }
    const chars = [...f.text], w = (sum.length + chars.length) * cw + 18, h = fs * 1.5, x = Math.max(G.ox + 6, Math.min(W - w - 6, p.x - w / 2 - 8 * G.s) - (p.y - 128 * G.s - h < 50 && p.x + w > W - 130 ? 110 : 0)), y = Math.max(4, p.y - 128 * G.s - h);
    c.fillStyle = lock ? '#fffdf4' : '#fff3dcf2'; c.strokeStyle = lock ? '#d8342c' : Art.INK; c.lineWidth = lock ? 5 : 3; c.beginPath(); c.roundRect(x, y, w, h, 5); c.fill(); c.stroke();
    c.textBaseline = 'middle'; c.textAlign = 'left'; let q = x + 9; const m = y + h / 2 + 2; if (sum) { c.fillStyle = Art.INK; c.fillText(sum, q, m); q += sum.length * cw; }
    chars.forEach((ch, i) => { const done = i < f.at, hint = !secret || done || i === 0 || (f.slip && i === f.at); let t = ch; if (f.show && !done && !(f.slip && i === f.at) && !(f.t > 9 && i === 0)) t = '_'; else if (!hint) t = ch === ' ' ? ' ' : '_'; else if (ch === ' ' && i === f.at) t = '␣';
      if (lock && i === f.at) { c.fillStyle = '#ffc72e'; c.beginPath(); c.roundRect(q - 1, y + 4, cw + 2, h - 8, 3); c.fill(); } c.fillStyle = done ? '#a39482' : Art.INK; if (t === '␣') { c.fillStyle = '#8d7a68'; c.fillRect(q + 2, m + fs * .28, cw - 4, 3); } else c.fillText(t, q, m); q += cw; });
  }
  function speech(f) {   // what the boss says, across the top
    const flat = H < 270, fs = flat ? 19 : Math.max(20, Math.min(34, W / 26)); c.font = `700 ${fs}px "Courier Prime","Courier New",monospace`; const cw = c.measureText('m').width, max = Math.floor((W - 40) / cw), lines = [[]]; let n = 0;
    f.text.split(' ').forEach((w, i, a) => { const t = w + (i < a.length - 1 ? ' ' : ''); if (n + w.length > Math.min(max, flat ? 48 : 32) && n) { lines.push([]); n = 0; } lines[lines.length - 1].push(t); n += t.length; });
    const rows = lines.map(l => l.join('')), w = Math.max(...rows.map(r => r.length)) * cw + 28, h = rows.length * fs * 1.3 + 14, x = flat ? 66 + Math.max(0, (W - 196 - w) / 2) : (W - w) / 2, y = flat ? 8 : Math.max(62, H * .13); let i = 0;
    c.fillStyle = '#fffdf4'; c.strokeStyle = Art.INK; c.lineWidth = 5; c.beginPath(); c.roundRect(x, y, w, h, 8); c.fill(); c.stroke(); c.textAlign = 'left'; c.textBaseline = 'middle';
    rows.forEach((r, k) => [...r].forEach((ch, j) => { const q = x + 14 + j * cw, m = y + 9 + fs * 1.3 * (k + .5); if (i === f.at) { c.fillStyle = '#ffc72e'; c.beginPath(); c.roundRect(q - 1, m - fs * .6, cw + 2, fs * 1.1, 3); c.fill(); } c.fillStyle = i < f.at ? '#b3a594' : Art.INK; if (ch === ' ') { if (i === f.at) c.fillRect(q + 3, m + fs * .3, cw - 6, 2); } else c.fillText(ch, q, m); i++; }));
  }
  function foe(f) {
    const p = spot(f), s = G.s, wait = f.done === 'egged' && f.t < .16;
    if (f.boss) return; if (f.corn) { if (f.done) return; Art.put(p.x, p.y, Math.max(.8, s), Art.kernel, Math.sin(T * 3 + f.id) * .15); return; }
    if (f.pie) { if (f.done && !wait) return; Art.put(p.x, p.y, Math.max(.8, s), () => Art.pie(T)); return; }
    const gone = f.done && !wait, out = gone ? (f.t - (f.done === 'egged' ? .16 : 0)) * 520 * s : 0, x = p.x + out; if (x > W + 90 * s) return;
    c.fillStyle = '#0002'; c.beginPath(); c.ellipse(x, p.y, 34 * s, 7 * s, 0, 0, 7); c.fill(); const back = gone || f.push > 0;
    c.save(); c.translate(x, p.y); c.scale(back ? -s : s, s); Art.thief(f.kind, { t: T + f.id, look: f.look, run: back, egged: f.done === 'egged' && gone, loot: f.done === 'stole' }); c.restore();
  }
  const demo = [0, 1, 2].map(i => ({ id: i + 1, kind: ['fox', 'raccoon', 'badger'][i], look: [1, 3, 2][i], lane: [1, 2, 3][i], x: .3 + i * .3, t: 0, at: 0, push: 0 }));
  function draw(dt) {
    if (!W || !H) return; const s = G.s, key = [W, H, D, scene, G.top, s, G.ox].join(); Art.at(c); c.setTransform(D, 0, 0, D, 0, 0); c.lineJoin = c.lineCap = 'round';
    if (key !== drawn) { drawn = key; back.width = W * D; back.height = H * D; const b = back.getContext('2d'); b.setTransform(D, 0, 0, D, G.ox * D, 0); Art.farm(b, W - G.ox, H, scene, s, G.top); Art.at(c); }
    if (shake > 0) { shake -= dt; c.translate((Math.random() - .5) * 7, (Math.random() - .5) * 7); } c.drawImage(back, 0, 0, W, H);
    // the lazy dog, asleep through all of it
    const dx = G.ox + (W - G.ox) * .55, dy = G.top + 26 * s; Art.put(dx, dy, s * .72, () => Art.dog(T, jumpT > .5 && jumpT < 1.6)); c.font = `400 ${16 * s + 4}px "Alfa Slab One",serif`; c.textAlign = 'center'; c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const q = (T * .3 + i / 3) % 1; c.globalAlpha = Math.sin(q * Math.PI); c.fillText('z', dx - 40 * s + q * 24 * s, dy - 34 * s - q * 34 * s); } c.globalAlpha = 1;
    if (Art.SKIES[scene][7] === 'sheep') for (let i = 0; i < 3; i++) { const q = (T * .06 + i / 3) % 1, x = G.ox + (W - G.ox) * (1.05 - q * .8), j = Math.max(0, Math.sin(q * 25)) * 26 * s; Art.put(x, G.top - 2 * s - j, s * .6, () => Art.sheep(T * 2 + i)); }
    const act = S ? S.foes : demo; if (!S) for (const f of demo) { f.x -= dt * .03; if (f.x < .12) f.x = 1.15; }
    for (let l = 0; l < 4; l++) {
      for (const f of act) if (f.lane === l && !f.corn && !f.pie) foe(f);
      if (l === 1) { // Dot at her typewriter
        c.fillStyle = '#0002'; c.beginPath(); c.ellipse(G.henX, G.henY, 96 * s, 12 * s, 0, 0, 7); c.fill(); const big = s * 1.05;
        c.save(); c.translate(G.henX, G.henY); c.scale(big, big); c.save(); c.translate(-38, -52); Art.hen({ t: T, peck: hen.peck, crow: hen.crow, sad: hen.sad > 0 }); c.restore(); Art.typewriter({ car: hen.car, hit: hen.peck, key: hen.key }); c.restore();
      }
      if (l === 2) { Art.put(G.x0 - 40 * s, laneY(2.9), s, () => Art.nest(S ? Math.max(0, S.eggs) : 5, T)); }
    }
    if (S && S.boss) { const b = S.boss, x = bossX(), y = laneY(1.9), k = s * 1.55; if (jumpT > 0) jumpT += dt; c.fillStyle = '#0003'; c.beginPath(); c.ellipse(x, y, 80 * k, 8 * k, 0, 0, 7); c.fill(); Art.put(x, y, k, () => Art[b.kind]({ t: T, hurt: b.hurt > 0 || b.done }));
      if (jumpT > 0 && jumpT < 2.6) { const q = jumpT / 1.8, fx = x + (dx - 150 * s - x) * q, fy = y + (dy - y) * Math.min(1, q) - Math.sin(Math.min(1, q) * Math.PI) * 170 * s; if (S.opt.level === 9) Art.put(fx, fy, s, () => Art.thief('fox', { t: T, run: true, look: 0 })); } }
    for (const f of act) if (f.corn || f.pie) foe(f);
    if (scene === 6) Art.fog(c, W, G.top, s, save.calm ? 0 : T);
    // eggs in the air, bits, words
    for (let i = fxs.length - 1; i >= 0; i--) { const o = fxs[i]; if (o.wait > 0) { o.wait -= dt; continue; } o.t += dt; if (o.t >= o.life) { fxs.splice(i, 1); continue; } const q = o.t / o.life;
      if (o.k === 'egg') { Art.egg(o.x0 + (o.x - o.x0) * q, o.y0 + (o.y - o.y0) * q - Math.sin(q * Math.PI) * 46 * s, s * (o.big ? 1 : .62), q * 9); }
      else if (o.k === 'word') { c.globalAlpha = 1 - q * q; c.font = `400 ${22 * s + 6}px "Alfa Slab One",serif`; c.textAlign = 'center'; c.lineWidth = 7; c.strokeStyle = Art.INK; const x = Math.min(W - 90, o.x), y = o.y - q * 30; c.strokeText(o.text, x, y); c.fillStyle = '#ffc72e'; c.fillText(o.text, x, y); c.globalAlpha = 1; }
      else { o.vy += 620 * dt; o.x += o.vx * dt; o.y += o.vy * dt; c.fillStyle = o.c; c.strokeStyle = Art.INK; c.lineWidth = 2; c.beginPath(); c.arc(o.x, o.y, (o.k === 'pop' ? 7 : 5) * s, 0, 7); c.fill(); c.stroke(); } }
    if (hen.crow > 0) { c.strokeStyle = '#fff'; c.lineWidth = 7 * s; for (let i = 0; i < 3; i++) { const r = ((1 - hen.crow) * 1.5 - i * .14) * W; if (r > 0) { c.globalAlpha = hen.crow * .8; c.beginPath(); c.arc(G.hx + 20 * s, G.hy - 40 * s, r, -1.1, 1.1); c.stroke(); } } c.globalAlpha = 1; }
    if (S) { const on = act.filter(f => !f.boss && (!f.done || (f.done === 'egged' && f.t < .16 && !f.corn))).sort((a, b) => b.x - a.x); for (const f of on) if (f !== S.lock) label(f, spot(f)); if (S.lock && !S.lock.boss) label(S.lock, spot(S.lock), true); $('prog').hidden = H < 270 && !!(S.boss && S.boss.f); if (S.boss && S.boss.f) speech(S.boss.f); }
  }
  function hud() {
    const ready = S.crow >= Sim.CROW, a = [S.score, S.streak, S.crow, Math.round(Sim.progress(S) * 200)].join(); if (a === hudOld) return; hudOld = a;
    $('score').innerHTML = `${S.score.toLocaleString()}<small>${S.streak >= 10 ? S.streak + ' in a row' : ''}</small>`; $('bCrow').style.setProperty('--p', Math.min(100, S.crow / Sim.CROW * 100) + '%'); $('bCrow').classList.toggle('full', ready); $('bCrow').disabled = !ready;
    $('prog').querySelector('div').hidden = !S.lv; $('prog').querySelector('i').style.transform = `scaleX(${Sim.progress(S)})`;
  }
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (mode === 'pause') return; T += dt;
    hen.peck = Math.max(0, hen.peck - dt * 9); hen.crow = Math.max(0, hen.crow - dt * .85); hen.sad = Math.max(0, hen.sad - dt);
    if (S && mode === 'play') { Sim.step(S, dt); events(); hud(); if (noteT > 0 && (noteT -= dt) <= 0) $('note').textContent = ''; if (S.state !== 'play' && (over -= dt) <= 0) { ended(); } else { const f = S.state === 'play' && (S.lock || nearest()), n = f ? Sim.next(f) : null, quiz = f && (f.show || f.hide) && !f.slip;   // a sum or a spelling test keeps its answer secret until a wrong key
      if (n == null) light(null); else if (quiz) light(null, f.show ? 'Type the answer' : 'Spell the word'); else light(save.guide ? n : null, save.guide ? '' : ' '); } }
    draw(dt);
  }
  // Test and cover-art hook: tools and checks read the run through this.
  window.HuntAndPeck = { get S() { return S; }, get mode() { return mode; }, begin, press };
  title(); document.fonts?.load('700 20px "Courier Prime"').then(size).catch(() => {}); document.fonts?.load('400 20px "Alfa Slab One"').catch(() => {}); requestAnimationFrame(frame);
})();
