// Drive-In Doomsday: the save, the front page, controls, the display while playing, sound, music and the loop.
(() => {
  const $ = id => document.getElementById(id), S = Sim, { clamp } = S, KEY = 'drive-in-doomsday-1';
  const save = Object.assign({ g: [], best: [], film: 0, snack: 0, vol: .8, mus: .5, auto: true, tut: 0 }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })()), keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window */ } };
  const bits = n => { let c = 0; for (n |= 0; n; n >>= 1) c += n & 1; return c; }, stars = () => S.FILMS.reduce((n, _, i) => n + bits(save.g[i]), 0), clockT = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const filmOpen = i => i === 0 || (save.g[i - 1] & 4) > 0, snackOpen = i => stars() >= S.SNACKS[i].open;
  if (!filmOpen(save.film)) save.film = 0; if (!S.SNACKS[save.snack] || !snackOpen(save.snack)) save.snack = 0;
  let mode = 'home', B = null, acc = 0, last = 0, over = 0, intro = 0, msgT = 0, tipT = 0, touch = matchMedia('(pointer: coarse)').matches, padOn = false, padOld = [], had = 0, tut = 0, mouse = false, drawn = {};
  const held = new Set(), taps = new Set(), stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }; let axis = { x: 0, y: 0 }, swap = false;

  // Sound: everything is made from noise and tones.
  const Snd = (() => {
    let A, out, mus, noise, step = 0, nextT = 0, song = 0, playing = false, wail = null; const ok = () => A && A.state === 'running', hz = m => 440 * 2 ** ((m - 69) / 12);
    const start = () => { if (!A) { try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } const c = A.createDynamicsCompressor(), warm = A.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 5200; out = A.createGain(); mus = A.createGain(); out.connect(c); mus.connect(warm).connect(c); c.connect(A.destination); vol(); noise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (A.state !== 'running') A.resume(); };
    const vol = () => { if (A) { out.gain.value = save.vol; mus.gain.value = save.mus * .55; } };
    const env = (v, a, d, t, to) => { const g = A.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(to || out); return g; };
    const hiss = (v, d, type, f0, f1, q = .7, w = 0, to) => { if (!ok()) return; const s = A.createBufferSource(), l = A.createBiquadFilter(), t = to ? w : A.currentTime + w; s.buffer = noise; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f0, t); l.frequency.exponentialRampToValueAtTime(f1, t + d); s.connect(l).connect(env(v, .003, d, t, to)); s.start(t, Math.random()); s.stop(t + d + .1); };
    const tone = (v, d, type, f0, f1, w = 0, to) => { if (!ok()) return; const o = A.createOscillator(), t = to ? w : A.currentTime + w; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(env(v, .004, d, t, to)); o.start(t); o.stop(t + d + .1); };
    // The band: brushed drums, walking bass, a tremolo guitar and an eerie wailing lead. Each film has its own key, chords, tune and speed.
    const SONGS = [
      { bpm: 158, key: 40, ch: [0, 0, 5, 7], sw: .62, tune: [7, 0, 8, 7, 0, 3, 0, 2, 0, 3, 0, 5, 7, 0, 0, 0] },
      { bpm: 184, key: 38, ch: [0, 10, 8, 7], sw: .5, tune: [12, 0, 0, 10, 8, 0, 7, 0, 5, 7, 8, 0, 7, 0, 0, 0] },
      { bpm: 150, key: 43, ch: [0, 9, 2, 7], sw: .64, tune: [4, 7, 0, 9, 0, 10, 9, 7, 0, 4, 0, 6, 7, 0, 0, 0] },
      { bpm: 170, key: 41, ch: [0, 1, 0, 6], sw: .55, tune: [0, 6, 0, 7, 0, 0, 6, 0, 1, 0, 0, 4, 0, 1, 0, 0] },
      { bpm: 176, key: 36, ch: [0, 8, 5, 7], sw: .6, tune: [12, 11, 12, 0, 8, 0, 7, 0, 3, 0, 5, 0, 2, 0, 0, 0] },
    ], WALK = [0, 4, 7, 9, 10, 9, 7, 4], DARK = [0, 3, 7, 8, 10, 8, 7, 3];
    const strum = (r, t, d, v) => { for (const n of [0, 4, 7, 10]) { const o = A.createOscillator(), g = env(v, .004, d, t, mus), l = A.createOscillator(), lg = A.createGain(); o.type = 'triangle'; o.frequency.value = hz(r + n); l.frequency.value = 9; lg.gain.value = v * .4; l.connect(lg).connect(g.gain); o.connect(g); o.start(t); l.start(t); o.stop(t + d + .1); l.stop(t + d + .1); } };
    // One voice that slides from note to note, like an old science fiction film.
    const glide = (n, t, d, on) => { if (!wail) { const o = A.createOscillator(), v = A.createOscillator(), vg = A.createGain(), g = A.createGain(); o.type = 'sine'; v.frequency.value = 6.2; vg.gain.value = 9; v.connect(vg).connect(o.frequency); g.gain.value = 0; o.connect(g).connect(mus); o.start(); v.start(); wail = { o, g }; } if (on) { wail.o.frequency.setTargetAtTime(hz(n), t, .045); wail.g.gain.setTargetAtTime(.13, t, .04); } else wail.g.gain.setTargetAtTime(.0, t, .09); };
    const beat = (n, t0) => { // n counts eighth notes
      const q = SONGS[song], e = 30 / q.bpm, k = n & 7, bar = n >> 3, t = t0 + (n & 1 ? e * (q.sw * 2 - 1) : 0), part = (bar >> 2) % 4, r = q.key + q.ch[bar & 3], low = r > q.key + 6 ? r - 12 : r, reel = B && mode === 'play' ? B.b.reel : 0, minor = song === 1 || song === 4 || song === 0;
      if (k === 0 || k === 4 || reel > 1 && k === 3) tone(.8, .12, 'sine', 130, 45, t, mus); if (k === 2 || k === 6) { hiss(.26, .13, 'bandpass', 2600, 1700, .6, t, mus); tone(.16, .07, 'triangle', 210, 140, t, mus); } if (!(k & 1) || k === 3 || k === 7) hiss(.08, .05, 'highpass', 6500, 6000, .5, t, mus); if (!(n & 63)) hiss(.2, 1.1, 'highpass', 4500, 3500, .4, t, mus);
      if (!(k & 1) || reel) tone(.5, e * (k & 1 ? .7 : 1.5), 'triangle', hz(low + (minor ? DARK : WALK)[k]), hz(low + (minor ? DARK : WALK)[k]), t, mus);
      if (k === 2 || k === 6 || part === 2 && k === 5) strum(r + 24 - (r > q.key + 6 ? 12 : 0), t, e * 1.1, .05);
      const m = q.tune[n & 15]; if (part !== 0 || mode === 'home') { if (m) glide(q.key + 24 + m + (part === 3 ? 12 : 0), t, e, true); else if (!q.tune[n + 1 & 15]) glide(0, t, e, false); } else glide(0, t, e, false);
    };
    return {
      start, vol, music(on, k) { if (k !== undefined && k !== song) { song = k; step = 0; } if (on && !playing && A) nextT = A.currentTime + .06; playing = on; if (!on && wail && A) wail.g.gain.setTargetAtTime(0, A.currentTime, .04); },
      play() { if (!playing || !ok() || save.mus <= 0) return; if (nextT < A.currentTime - .5) nextT = A.currentTime + .05; const e = 30 / SONGS[song].bpm; while (nextT < A.currentTime + .2) { beat(step++, nextT); nextT += e; } }, hush() { if (A) A.suspend(); }, wake() { if (A) A.resume(); },
      fire(k) { if (k === 0) { tone(.1, .05, 'square', 620 + Math.random() * 200, 280); hiss(.12, .04, 'bandpass', 2600, 1400, 1); } else if (k === 1) hiss(.24, .12, 'bandpass', 3400, 1500, .8); else { tone(.4, .14, 'sine', 240, 90); hiss(.15, .08, 'lowpass', 900, 300); } },
      hit(n) { if (n > 5) { tone(.35, .2, 'square', 300, 80); hiss(.35, .2, 'lowpass', 2400, 300); } else tone(.05, .04, 'triangle', 330, 200); }, tink() { tone(.04, .05, 'sine', 1900, 1600); }, burst() { hiss(.4, .25, 'lowpass', 1800, 200); tone(.3, .18, 'sine', 200, 60); },
      jump() { tone(.16, .16, 'sine', 260, 620); }, dash() { hiss(.3, .18, 'bandpass', 700, 2800, 1.2); }, swing() { hiss(.16, .12, 'bandpass', 1500, 600, 2); }, swat() { tone(.35, .4, 'triangle', 1250, 1180); tone(.25, .3, 'sine', 1870, 1800); hiss(.3, .06, 'highpass', 2000, 1500); }, ouch() { tone(.4, .28, 'sawtooth', 320, 90); hiss(.3, .12, 'lowpass', 1500, 300); },
      slam() { tone(.9, .4, 'sine', 110, 32); hiss(.55, .35, 'lowpass', 900, 90); }, leap() { tone(.2, .4, 'sine', 160, 480); }, boom(k) { if (k === 'bolt') { hiss(.35, .22, 'highpass', 3500, 900); tone(.15, .12, 'sawtooth', 900, 90); } else if (k !== 'land') { hiss(.3, .2, 'lowpass', 1300, 160); tone(.35, .16, 'sine', 140, 50); } }, spit() { tone(.17, .12, 'square', 190, 420); }, tick() { tone(.07, .06, 'triangle', 700, 480); }, splat() { hiss(.16, .1, 'lowpass', 1000, 250); },
      fiddle(n) { const f = hz(64 + [0, 3, 7, 10, 12, 7, 3, 0][n % 8]); tone(.16, .55, 'sawtooth', f, f * 1.06); tone(.12, .5, 'sawtooth', f * 1.5, f * 1.58); }, hum() { tone(.2, .9, 'sawtooth', 70, 190); }, zap() { tone(.18, .3, 'sawtooth', 1200, 120); }, ding() { tone(.35, .9, 'sine', 1760, 1755); tone(.15, .9, 'sine', 3520, 3510); }, pop() { tone(.3, .1, 'square', 180, 520); }, charge() { hiss(.4, .4, 'bandpass', 400, 1800, 1); }, mobs() { [0, 4, 7].forEach((n, i) => tone(.13, .1, 'square', hz(55 + n), hz(57 + n), i * .07)); },
      reel() { tone(.6, .9, 'sawtooth', 400, 50); hiss(.6, .8, 'lowpass', 3000, 100); }, show() { [0, 4, 7, 12, 16].forEach((n, i) => tone(.2, .5, 'triangle', hz(64 + n), hz(64 + n), i * .05)); }, win() { [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => { tone(.24, .3, 'triangle', hz(60 + n), hz(60 + n), i * .13); tone(.1, .3, 'square', hz(48 + n), hz(48 + n), i * .13); }); }, lose() { [7, 6, 5, 4].forEach((n, i) => tone(.25, .4, 'sawtooth', hz(48 + n), hz(47.6 + n), i * .3)); }, click() { tone(.12, .05, 'triangle', 700, 900); }, no() { tone(.15, .12, 'square', 160, 120); },
    };
  })();

  // --- sheets
  let onClose = null; const shut = () => { $('veil').hidden = true; onClose = null; }, sheet = (html, close) => { $('sheet').innerHTML = html; $('veil').hidden = false; $('sheet').scrollTop = 0; $('sheet').focus(); onClose = close; }, act = m => $('sheet').querySelectorAll('[data-a]').forEach(b => { b.onclick = () => { Snd.start(); Snd.click(); m[b.dataset.a](); }; });
  $('veil').addEventListener('pointerdown', e => { if (e.target === $('veil') && onClose) onClose(); });
  const KEYS = { move: ['W A S D or arrows', 'Left thumb', 'Left stick'], jump: ['Space', 'Jump', 'A'], dash: ['Shift', 'Dash', 'B or a bumper'], swat: ['K or right click', 'Swat', 'Y'], fire: ['J or left click', 'Always on', 'X or right trigger'], show: ['E', 'Showstopper', 'Left trigger'], swap: ['Q', 'Tap its name', 'D-pad up'] }, name = k => KEYS[k][padOn ? 2 : touch ? 1 : 0];
  const keysList = () => `<div class="keys">${[['Move', 'move'], ['Shoot', 'fire'], ['Jump', 'jump'], ['Dash', 'dash'], ['Swat', 'swat'], ['Showstopper', 'show'], ['Change snack', 'swap']].map(([t, k]) => `<b>${t}</b><span>${name(k)}</span>`).join('')}</div><p>Nothing can hurt you in the middle of a dash. Swat <b>yellow</b> things back at the monster to hurt it and fill your showstopper.</p>`;
  const options = () => `<label><span>Sounds</span><input type="range" min="0" max="1" step=".05" value="${save.vol}" id="oV"></label><label><span>Music</span><input type="range" min="0" max="1" step=".05" value="${save.mus}" id="oM"></label>${touch ? '' : `<label><span>Auto fire</span><input type="checkbox" id="oA" ${save.auto ? 'checked' : ''}></label>`}`, wire = () => { $('oV').oninput = e => { save.vol = +e.target.value; Snd.vol(); keep(); }; $('oM').oninput = e => { save.mus = +e.target.value; Snd.vol(); keep(); }; if ($('oA')) $('oA').onchange = e => { save.auto = e.target.checked; keep(); }; };
  const goals = (f, done, fresh = 0) => `<ul id="goals">${S.GOALS(S.FILMS[f]).map((t, i) => `<li class="${fresh >> i & 1 ? 'new' : ''}"><i class="star ${done >> i & 1 ? 'on' : ''}"></i><span>${t}</span></li>`).join('')}</ul>`;
  const menu = () => { sheet(`<h2>Menu</h2>${options()}${keysList()}<div class="row"><button class="go" data-a="x">Done</button><button class="alt" data-a="arcade">More games</button></div>`, shut); wire(); act({ x: shut, arcade: () => { location.href = '/games/'; } }); };
  const pause = () => { if (mode !== 'play' || over) return; mode = 'pause'; release(); Snd.music(false); sheet(`<h2>Intermission</h2>${options()}${keysList()}<div class="row"><button class="go" data-a="x">Keep going</button><button class="alt" data-a="re">Start again</button><button class="alt" data-a="out">Leave</button></div>`, resume); wire(); act({ x: resume, re: () => begin(B.late), out: home }); };
  const resume = () => { shut(); mode = 'play'; last = performance.now(); Snd.music(true, B.film); }, release = () => { held.clear(); taps.clear(); mouse = false; stick.id = null; stick.x = stick.y = 0; $('stick').hidden = true; $('pad').querySelectorAll('.held').forEach(b => b.classList.remove('held')); };

  // --- front page
  const home = () => { mode = 'home'; B = null; shut(); release(); $('home').hidden = false; $('play').hidden = true; Snd.music(true, save.film); draw(); };
  const draw = () => {
    const i = save.film, F = S.FILMS[i], g = save.g[i] | 0; $('total').innerHTML = `<i class="star"></i>${stars()} of 30`;
    $('bill').innerHTML = `<span class="tag">${F.star} in</span><h2>${F.title}</h2><div id="card"><b>${F.tag}</b>${goals(i, g)}${save.best[i] ? `<div>Best time ${clockT(save.best[i])}</div>` : ''}</div>`;
    $('films').innerHTML = S.FILMS.map((f, k) => `<button data-i="${k}" aria-pressed="${k === i}" class="${filmOpen(k) ? '' : 'no'}">${f.star}<small>${filmOpen(k) ? `<i class="star ${save.g[k] ? 'on' : ''}"></i> ${bits(save.g[k])} of 6` : 'Coming soon'}</small></button>`).join('');
    $('snacks').innerHTML = S.SNACKS.map((s, k) => `<button data-i="${k}" aria-pressed="${k === save.snack}" class="${snackOpen(k) ? '' : 'no'}" title="${s.say}">${s.name}<small>${snackOpen(k) ? ['Quick', 'Close up', 'Heavy'][k] : `<i class="star"></i> ${s.open} to open`}</small></button>`).join('');
    $('lateB').classList.toggle('no', !(g & 4)); $('lateB').style.opacity = g & 4 ? 1 : .7;
    $('films').querySelectorAll('button').forEach(b => { b.onclick = () => { Snd.start(); const k = +b.dataset.i; if (!filmOpen(k)) { Snd.no(); b.querySelector('small').textContent = `Beat ${S.FILMS[k - 1].star} first`; return; } save.film = k; keep(); Snd.click(); Snd.music(true, k); draw(); }; });
    $('snacks').querySelectorAll('button').forEach(b => { b.onclick = () => { Snd.start(); const k = +b.dataset.i; if (!snackOpen(k)) { Snd.no(); const n = S.SNACKS[k].open - stars(); b.querySelector('small').textContent = `${n} more star${n === 1 ? '' : 's'}`; return; } save.snack = k; keep(); Snd.click(); draw(); }; });
    const a = $('films').querySelector('[aria-pressed=true]'); if (a) $('films').scrollLeft = a.offsetLeft - $('films').offsetLeft - 60;
  };
  $('goB').onclick = () => { Snd.start(); begin(false); }; $('lateB').onclick = () => { Snd.start(); if (!((save.g[save.film] | 0) & 4)) { Snd.no(); return sheet(`<h2>The Late Show</h2><p>Faster, meaner and only 3 hearts. Beat ${S.FILMS[save.film].star} once to get in.</p><div class="row"><button class="go" data-a="x">All right</button></div>`, shut), act({ x: shut }); } begin(true); }; $('menuB').onclick = () => { Snd.start(); menu(); }; $('stop').onclick = pause;

  // --- a fight
  const begin = late => { shut(); release(); B = S.begin(save.film, late, save.snack, 1 + Math.floor(Math.random() * 1e6)); mode = 'play'; over = 0; acc = 0; intro = 2.6; had = save.g[B.film] | 0; msgT = tipT = 0; drawn = {}; tut = save.tut ? 9 : 0; $('home').hidden = true; $('play').hidden = false; $('msg').innerHTML = ''; $('tip').hidden = true; $('boss').querySelector('b').textContent = B.F.star; $('hearts').innerHTML = '<i></i>'.repeat(B.p.top); View.play(); View.start(B); Snd.music(true, B.film); last = performance.now(); if (save.tut) tip(B.F.tip, 6); };
  const say = (t, d = 1.4) => { $('msg').innerHTML = `<div>${t}</div>`; msgT = d; }, tip = (t, d) => { $('tip').textContent = t; $('tip').hidden = false; tipT = d; };
  // The first fight teaches one move at a time.
  const LESSON = [['move', () => `Move with ${{ 0: 'W A S D', 1: 'your left thumb', 2: 'the left stick' }[padOn ? 2 : touch ? 1 : 0]}`], ['jump', () => `Jump over the ripples: ${name('jump')}`], ['dash', () => `Dash through danger: ${name('dash')}`], ['swat', () => `Swat yellow things back: ${name('swat')}`]];
  const events = () => {
    for (const e of B.events.splice(0)) {
      View.event(e); const n = e.e; if (n === 'fire') Snd.fire(e.k); else if (n === 'hit') Snd.hit(e.n); else if (n === 'boom') Snd.boom(e.k); else if (n === 'fiddle') Snd.fiddle(e.n); else if (n === 'landed') continue; else if (n === 'swap') { save.snack = B.p.snack; keep(); Snd.click(); } else if (Snd[n]) Snd[n](n === 'slam' ? 1 : undefined);
      if (tut < 4 && (n === LESSON[tut][0] || tut === 0 && n === 'jump')) { tut++; if (tut === 4) { save.tut = 1; keep(); tip('You’ve got it. Send that monster packing!', 3); } }
      if (n === 'reel') { say(`Reel ${e.n + 1}`, 1.7); bank(); } else if (n === 'win') { say('The End', 2.4); Snd.music(false); bank(); } else if (n === 'lose') { say('Cut!', 2); Snd.music(false); bank(); } else if (n === 'show') say('Showstopper!', 1);
    }
  };
  const bank = () => { save.g[B.film] = (save.g[B.film] | 0) | B.bits; for (let i = 0; i < 5; i++) save.g[i] |= 0; if (B.won && (!save.best[B.film] || B.end < save.best[B.film])) save.best[B.film] = Math.floor(B.end * 10) / 10; keep(); };
  const result = () => {
    mode = 'done'; const f = B.film, now = save.g[f] | 0, fresh = now & ~had, before = stars() - bits(fresh), after = stars(), news = []; if (fresh & 4 && f < 4) news.push(`Now showing: ${S.FILMS[f + 1].title}`); S.SNACKS.forEach(s => { if (before < s.open && after >= s.open) news.push(`New snack: ${s.name}. ${s.say}`); });
    const done = B.b.reel, pct = Math.round((done + 1 - B.b.hp / B.b.max) / 3 * 100), next = B.won && f < 4;
    sheet(`<h2>${B.won ? (f === 4 && fresh & 4 ? 'You saved the drive-in!' : 'That’s a wrap!') : 'Cut! Take it again.'}</h2><p id="sum">${B.won ? `${B.F.star} is back in the movie. Time ${clockT(B.end)}, with ${B.p.hp} heart${B.p.hp === 1 ? '' : 's'} left.` : `You got ${pct}% of the way through the film.`}</p>${news.map(t => `<p class="news">${t}</p>`).join('')}${goals(f, now, fresh)}${B.won ? '' : `<p>${B.F.tip}</p>`}<div class="row"><button class="go" data-a="${next ? 'next' : 're'}">${next ? 'Next film' : B.won ? 'Play again' : 'Try again'}</button>${next ? '<button class="alt" data-a="re">Play again</button>' : ''}<button class="alt" data-a="out">Front page</button></div>`, null);
    act({ re: () => begin(B.late), out: home, next: () => { save.film = f + 1; keep(); begin(false); } });
  };
  const paint = dt => {
    const p = B.p, b = B.b, set = (k, v, f) => { if (drawn[k] !== v) { drawn[k] = v; f(v); } };
    set('hp', p.hp, v => { [...$('hearts').children].forEach((h, i) => h.classList.toggle('gone', i >= v)); $('hearts').classList.toggle('low', v === 1); }); set('m', Math.round(p.show > 0 ? p.show / 2.2 * 100 : p.meter), v => { $('meter').firstChild.style.width = v + '%'; });
    set('full', p.meter >= 100, v => { $('meter').classList.toggle('full', v); $('pad').querySelector('.x').hidden = !v; if (v && !touch) tip(`Showstopper ready: ${name('show')}`, 3); }); set('sn', p.snack, v => { $('snack').textContent = S.SNACKS[v].name; }); set('c', clockT(B.t), v => { $('clock').textContent = v; });
    set('r', b.reel, () => {}); const bars = $('reels').children; for (let i = 0; i < 3; i++) { const v = i < b.reel ? 0 : i > b.reel ? 100 : Math.max(0, Math.round(b.hp / b.max * 200) / 2); set('b' + i, v, w => { bars[i].firstChild.style.width = w + '%'; }); }
    if (msgT > 0 && (msgT -= dt) <= 0) $('msg').innerHTML = ''; if (tipT > 0 && (tipT -= dt) <= 0) $('tip').hidden = true; if (tut < 4 && intro <= 0) { const t = LESSON[tut][1](); if ($('tip').textContent !== t || $('tip').hidden) { $('tip').textContent = t; $('tip').hidden = false; } }
  };

  // --- controls
  const MAP = { Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyL: 'dash', KeyK: 'swat', KeyF: 'swat', KeyJ: 'fire', KeyE: 'show', KeyU: 'show', KeyQ: 'swap' }, DIR = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; Snd.start(); if (e.code === 'Escape' || e.code === 'KeyP') { if (e.repeat) return; if (mode === 'play') pause(); else if (onClose) onClose(); return; } if (mode === 'home' && $('veil').hidden && e.code === 'Enter' && document.activeElement === document.body) return begin(false); if (mode !== 'play') return; const d = DIR[e.code], k = MAP[e.code]; if (d || k) { e.preventDefault(); touchOff(); if (!e.repeat) { held.add(d || k); if (k) press(k); } } });
  addEventListener('keyup', e => { held.delete(DIR[e.code] || MAP[e.code]); });
  const press = k => { if (mode !== 'play') return; if (intro > 0 && intro < 2.1) intro = Math.min(intro, .35); if (k === 'swap') { for (let i = 1; i < 4; i++) { const n = ((swap === false ? B.p.snack : swap) + i) % 3; if (snackOpen(n)) { swap = n; break; } } } else taps.add(k); };
  const touchOn = () => { padOn = false; if (!touch) { touch = true; } document.body.classList.add('touch'); }, touchOff = () => { padOn = false; if (touch) { touch = false; document.body.classList.remove('touch'); } };
  document.body.classList.toggle('touch', touch);
  addEventListener('pointerdown', e => { Snd.start(); if (e.pointerType === 'touch') touchOn(); else if (mode === 'play') touchOff(); });
  $('view').addEventListener('pointerdown', e => { if (mode !== 'play') return; e.preventDefault(); if (document.activeElement) document.activeElement.blur(); if (e.pointerType !== 'touch') { if (e.button === 2) press('swat'); else { mouse = true; press('fire'); } return; } if (stick.id !== null || e.clientX > innerWidth * .6) return; stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0; press('fire'); $('stick').hidden = false; $('stick').style.left = e.clientX + 'px'; $('stick').style.top = e.clientY + 'px'; $('stick').firstChild.style.transform = ''; });
  addEventListener('pointermove', e => { if (e.pointerId !== stick.id) return; let x = e.clientX - stick.ox, y = e.clientY - stick.oy; const l = Math.hypot(x, y); if (l > 52) { stick.ox += x * (1 - 52 / l); stick.oy += y * (1 - 52 / l); x *= 52 / l; y *= 52 / l; $('stick').style.left = stick.ox + 'px'; $('stick').style.top = stick.oy + 'px'; } stick.x = x / 52; stick.y = -y / 52; $('stick').firstChild.style.transform = `translate(${x}px,${y}px)`; });
  const lift = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('stick').hidden = true; } if (e.pointerType !== 'touch') mouse = false; }; addEventListener('pointerup', lift); addEventListener('pointercancel', lift); addEventListener('contextmenu', e => { if (mode === 'play') e.preventDefault(); });
  $('pad').querySelectorAll('button').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Snd.start(); b.classList.add('held'); press(b.dataset.k); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('held')); });
  $('snack').onclick = () => { press('swap'); $('snack').blur(); };
  const pads = () => { const g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(q => q && q.connected); if (!g) return null; const d = g.buttons.map(b => b.pressed || b.value > .4), hit = i => d[i] && !padOld[i], ax = g.axes[0] || 0, ay = g.axes[1] || 0, any = d.some(Boolean) || Math.hypot(ax, ay) > .4; if (any && !padOn) { padOn = true; Snd.start(); document.body.classList.remove('touch'); }
    if (mode === 'play') { if (hit(0)) press('jump'); if (hit(1) || hit(4) || hit(5)) press('dash'); if (hit(3)) press('swat'); if (hit(6)) press('show'); if (hit(12)) press('swap'); if (hit(9)) pause(); } else if (!$('veil').hidden) { if (hit(0) || hit(9)) { const q = $('sheet').querySelector('.go'); if (q) q.click(); } else if (hit(1) && onClose) onClose(); } else if (mode === 'home') { if (hit(0) || hit(9)) begin(false); for (const [i, s] of [[14, -1], [15, 1]]) if (hit(i)) { const k = save.film + s; if (S.FILMS[k] && filmOpen(k)) { save.film = k; keep(); Snd.click(); Snd.music(true, k); draw(); } } }
    padOld = d; return Math.hypot(ax, ay) > .18 ? { x: ax, y: -ay, fire: d[2] || d[7] } : { x: (d[15] ? 1 : 0) - (d[14] ? 1 : 0), y: d[13] ? -1 : 0, fire: d[2] || d[7] }; };
  addEventListener('blur', () => { if (mode === 'play') pause(); else release(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') pause(); Snd.hush(); } else Snd.wake(); });

  const box = () => innerWidth > innerHeight ? [-.2, innerHeight < 520 ? -.02 : 0] : [0, -.05];
  const tick = now => {
    requestAnimationFrame(tick); const dt = clamp((now - last) / 1000, 0, .1); last = now; const g = pads(); Snd.play();
    if (mode === 'home') { View.menu(dt, save.film, box()); View.watch(dt); return; } if (!B || mode === 'pause') return;
    axis = { x: (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0) + stick.x + (g ? g.x : 0), y: (held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0) + stick.y + (g ? g.y : 0) };
    if (intro > 0 && mode === 'play') { intro -= dt; if (intro <= 0) say(B.late ? 'Lights out!' : 'Action!', .9); }
    else if (!View.held(dt)) { acc += dt; while (acc >= S.STEP) { acc -= S.STEP; const i = { x: axis.x, y: axis.y, fire: touch || padOn && !g || save.auto || mouse || held.has('fire') || !!(g && g.fire), swap }; for (const k of taps) if (k !== 'fire') i[k] = true; S.step(B, i); taps.clear(); swap = false; } }
    if (tut === 0 && Math.hypot(axis.x, axis.y) > .5 && B.t > 1.2) B.events.push({ e: 'move' });
    events(); View.frame(dt, 0, intro); paint(dt); View.watch(dt); if (B.over && mode === 'play') { over += dt; if (over > (B.won ? 2.8 : 2)) result(); }
  };
  // For tests, and for the arcade picture.
  window.DD = { get b() { return B; }, save, begin, home, get mode() { return mode; }, set mode(v) { mode = v; }, taps, held, skip() { intro = 0; } };
  // The signs in the sets are painted with the title font, so give it a moment to arrive.
  const ready = document.fonts ? Promise.race([document.fonts.load('400 40px Knewave').catch(() => 0), new Promise(r => { setTimeout(r, 1500); })]) : Promise.resolve();
  ready.then(() => { View.init(); home(); requestAnimationFrame(t => { last = t; tick(t); }); });
})();
