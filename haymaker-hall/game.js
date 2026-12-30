'use strict';
// Haymaker Hall: menus, controls, sound, the save and the loop. The rules are in sim.js, the drawing in art.js and view.js.
const $ = id => document.getElementById(id), canvas = $('view'), ctx = canvas.getContext('2d', { alpha: false }), F = Sim.FIGHTERS, KEY = 'haymaker-hall-1';
let save = {}; try { save = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
save = { vol: .7, mus: .45, big: 1, cue: false, slow: false, calm: matchMedia('(prefers-reduced-motion:reduce)').matches, ...save }; if (!Array.isArray(save.st)) save.st = [];   // st: stars per fight, 1 win + 2 no knockdowns + 4 fast
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} }, count = b => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1), total = () => save.st.reduce((n, b) => n + count(b | 0), 0), open = n => n === 0 || !!(save.st[n - 1] & 1), nextUp = () => { for (let i = 0; i < F.length; i++) if (!(save.st[i] & 1)) return i; return F.length - 1; };
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 1.8l3 6.5 7 .9-5.2 4.9 1.400 7L12 17.6 5.8 21.1l1.400-7L2 9.2l7-.9z"/></svg>';

// ---------- sound ----------
let ac, out, band, noise, beat = 0, bar = 0, hushed = 0;
function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const X = window.AudioContext || window.webkitAudioContext; if (!X) return;
  ac = new X(); out = ac.createGain(); band = ac.createGain(); const lim = ac.createDynamicsCompressor(); out.connect(lim); band.connect(lim); lim.connect(ac.destination); level();
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; beat = ac.currentTime + .1;
}
const level = () => { if (ac) { out.gain.value = save.vol * .55; band.gain.value = hushed ? 0 : save.mus * .26; } };
function tone(f, to, len, type = 'square', v = .3, wait = 0, dest = out) { if (!ac) return; const t = Math.max(ac.currentTime, wait > 1e3 ? 0 : ac.currentTime + wait), o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(dest); o.start(t); o.stop(t + len); }
function hiss(f, len, v = .4, wait = 0, dest = out, type = 'lowpass', rise = 0) { if (!ac) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(rise ? .001 : v, t); if (rise) g.gain.exponentialRampToValueAtTime(v, t + rise); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(q).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + len); }
const crowd = (v, len) => { hiss(900, len, v, 0, out, 'bandpass', .15); hiss(1700, len * .8, v * .5, .05, out, 'bandpass', .2); };
const bell = (n = 1) => { for (let i = 0; i < n; i++) for (const [f, v] of [[1180, .35], [1770, .2], [2960, .12]]) tone(f, f * .995, .9, 'sine', v, i * .22); };
const SFX = {
  swing: () => hiss(1500, .09, .16), wind: () => tone(140, 420, .2, 'sawtooth', .14), dodge: () => hiss(700, .14, .22), empty: () => tone(150, 110, .12, 'square', .16), whiff: () => hiss(2400, .1, .12, 0, out, 'highpass'),
  block: () => { hiss(520, .08, .5); tone(190, 130, .07, 'square', .16); }, guard: () => { hiss(520, .1, .6); tone(170, 100, .1, 'square', .2); }, dodged: () => tone(620, 930, .08, 'triangle', .22), glint: () => { tone(1568, 1568, .1, 'triangle', .3); tone(2349, 2349, .16, 'triangle', .3, .05); }, bell: () => bell(1),
  land: (hi, ko, kind) => { const c = kind === 'counter'; hiss(hi ? 1900 : 1100, .1, .75); tone(hi ? 260 : 190, 60, ko ? .3 : .11, 'triangle', .8); if (ko || c) { hiss(300, .3, 1); tone(110, 32, .38, 'sine', .9); crowd(.4, 1.3); } if (c) tone(880, 1760, .14, 'square', .14); },
  hurt: x => { hiss(420, .22, 1); tone(150, 42, .26, 'triangle', .9); if (x.dmg > 20) tone(420, 60, .4, 'sawtooth', .2); }, foedown: () => { hiss(170, .4, 1, .28); tone(80, 28, .4, 'sine', 1, .28); crowd(.7, 3); }, playerdown: () => { hiss(170, .4, 1, .25); tone(80, 28, .4, 'sine', 1, .25); crowd(.35, 2); },
  count: n => { tone(440 + n * 20, 440 + n * 20, .11, 'square', .24); }, foeup: () => tone(200, 400, .25, 'sawtooth', .14), playerup: () => [523, 659, 784].forEach((f, i) => tone(f, f, .13, 'square', .2, i * .08)),
  end: won => { bell(3); if (won) { crowd(.8, 5); [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, i === 5 ? .6 : .14, 'square', .22, .7 + i * .13)); } else [392, 370, 349, 330].forEach((f, i) => tone(f, f * .98, .26, 'triangle', .35, .7 + i * .24)); },
  throw: () => hiss(900, .12, .3), big: () => { tone(196, 392, .22, 'sawtooth', .14); }, click: () => tone(600, 800, .06, 'square', .16),
};
const tellSound = x => { if (x.shush) { hiss(5200, .7, .4, 0, out, 'highpass', .1); hushed = 1; level(); setTimeout(() => { hushed = 0; level(); }, 1700); return; } if (Sim && S.f.id === 'hush') return; if (x.steam) { hiss(3200, 1.2, .3, 0, out, 'highpass', .9); tone(500, 1500, 1.1, 'sine', .1); } if (x.van) { tone(1200, 300, .3, 'sine', .25); hiss(3000, .3, .2); return; } const f = { jab: 330, hook: 280, body: 200, up: 160, slam: 440, rush: 130, chop: 390 }[x.pose.replace(/[LR]$/, '')]; tone(f, f * 1.35, .1, 'square', .12); };
// Three short tunes, one for each venue: a bass line and a lead, in semitones from A.
const TUNES = [
  { bpm: 132, bass: [0, 0, 7, 0, 5, 5, 0, 5, 7, 7, 2, 7, 0, 0, 7, 3], lead: [12, , 16, 12, 17, , 16, , 19, , 17, 14, 12, , , , 12, , 16, 19, 21, , 19, , 17, 16, 14, , 12, , , ,] },
  { bpm: 144, bass: [0, 0, 3, 0, 5, 5, 8, 5, -2, -2, 2, -2, 3, 3, 7, 3], lead: [12, , 15, , 17, 15, , 12, 10, , 14, , 15, , , , 12, 12, 15, , 20, 19, , 17, 14, , 17, 14, 15, , 12, ,] },
  { bpm: 156, bass: [0, 0, 0, 3, 5, 5, 5, 3, 8, 8, 8, 7, 5, 5, 7, 7], lead: [12, 12, , 15, 17, , 15, 17, 20, , 19, 17, 19, , 14, , 12, , 15, 17, 24, , 22, , 20, 19, 17, 15, 17, , 19, ,] },
];
function music() {
  if (!ac || ac.state !== 'running') return; const T = TUNES[venue], hz = n => 110 * Math.pow(2, n / 12), q = 30 / T.bpm; if (beat < ac.currentTime - .5) beat = ac.currentTime;
  const on = state === 'fight' && S.st !== 'end' && S.st !== 'pdown' || state === 'menu';
  while (beat < ac.currentTime + .12) { if (on) { const w = beat - ac.currentTime, b = T.bass[bar >> 1 & 15], l = T.lead[bar & 31]; if (bar % 2 === 0) tone(hz(b), hz(b), q * 1.5, 'triangle', .9, w, band); else tone(hz(b + 12), hz(b + 12), q * .7, 'triangle', .4, w, band); if (l !== undefined && (bar >> 5) % 4 !== 3) tone(hz(l + 12), hz(l + 12), q * 1.3, 'square', .22, w, band); if (bar % 4 === 0) tone(130, 40, .12, 'sine', 1, w, band); if (bar % 4 === 2) hiss(1800, .1, .4, w, band, 'bandpass'); hiss(7000, .03, .13, w, band, 'highpass'); } bar++; beat += q; }
}

// ---------- controls ----------
const held = { u: 0, d: 0 }, queue = []; let touchMode = matchMedia('(pointer:coarse)').matches;
const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyZ: 'a', KeyJ: 'a', KeyX: 'b', KeyK: 'b', KeyC: 'k', KeyL: 'k', Space: 'k' }, PRESS = { l: 'L', r: 'R', d: 'D', a: 'A', b: 'B', k: 'K', u: 'U' }, by = {};
const down = (k, src) => { by[k] = by[k] || new Set(); if (by[k].has(src)) return; by[k].add(src); if (k in held) held[k] = 1; if (queue.length < 3) queue.push(PRESS[k]); }, up = (k, src) => { if (!by[k]) return; by[k].delete(src); if (k in held && !by[k].size) held[k] = 0; };
const drop = () => { for (const k in by) by[k].clear(); held.u = held.d = 0; queue.length = 0; };
const mode = t => { if (touchMode !== t) { touchMode = t; layout(); } };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (!$('list').hidden) $('list').hidden = true; else if (state === 'fight') pause(); else if (state === 'pause') resume(); return; }
  if (state !== 'fight') return; const k = MAP[e.code]; if (k || e.code === 'Tab') e.preventDefault(); if (k && !e.repeat) { mode(false); wake(); down(k, e.code); }
});
addEventListener('keyup', e => { const k = MAP[e.code]; if (k) up(k, e.code); }); addEventListener('blur', () => { drop(); if (state === 'fight') pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (state === 'fight') pause(); if (ac) ac.suspend(); } else if (ac) ac.resume(); });
const fingers = new Map(), keyAt = e => { let best = null, bd = 1e9; for (const el of document.querySelectorAll('.key')) { const r = el.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) / r.width; if (d < bd) { bd = d; best = el; } } return bd < .95 ? best : null; };
const press = (id, el) => { const was = fingers.get(id); if (was === el) return; if (was) { up(was.dataset.k, 'f' + id); was.classList.remove('held'); } if (el) { down(el.dataset.k, 'f' + id); el.classList.add('held'); } fingers.set(id, el); };
canvas.addEventListener('pointerdown', e => { wake(); if (e.pointerType === 'mouse' || state !== 'fight') return; e.preventDefault(); mode(true); press(e.pointerId, keyAt(e)); });
// Sliding only moves between the arrows, so a thumb can roll from one dodge to the next.
addEventListener('pointermove', e => { if (!fingers.has(e.pointerId)) return; const el = keyAt(e), was = fingers.get(e.pointerId); if (el && was && 'lrud'.includes(was.dataset.k) && 'lrud'.includes(el.dataset.k)) press(e.pointerId, el); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (fingers.has(e.pointerId)) { press(e.pointerId, null); fingers.delete(e.pointerId); } });
canvas.addEventListener('contextmenu', e => e.preventDefault());
const PAD = { 0: 'b', 1: 'b', 2: 'a', 3: 'k', 4: 'a', 5: 'k', 7: 'k', 12: 'u', 13: 'd', 14: 'l', 15: 'r' }; let padWas = {};
function pads() { const g = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!g) return; const is = {}; for (const i in PAD) if (g.buttons[i] && g.buttons[i].pressed) is[PAD[i]] = 1; const [x, y] = g.axes; if (x < -.55) is.l = 1; if (x > .55) is.r = 1; if (y < -.55) is.u = 1; if (y > .55) is.d = 1; const st = g.buttons[9] && g.buttons[9].pressed;
  if (st && !padWas.st) { if (state === 'fight') pause(); else if (state === 'pause') resume(); } if (state === 'fight') { for (const k of 'lrudabk') { if (is[k] && !padWas[k]) down(k, 'pad'); if (!is[k] && padWas[k]) up(k, 'pad'); } } else if ((is.b && !padWas.b)) { const b = !$('list').hidden ? $('list').querySelector('button:not(:disabled)') : state === 'menu' ? $('go') : state === 'pause' ? $('resume') : $('next'); if (b) b.click(); }
  padWas = is; padWas.st = st; }

// ---------- screens ----------
let state = 'menu', S = null, venue = 0, bout = 0, freeze = 0, losses = 0, tellN = 0, vw = 0, vh = 0, sizeKey = '';
function layout() {
  document.body.classList.toggle('touch', touchMode); $('touch').hidden = !(touchMode && state === 'fight'); document.documentElement.style.setProperty('--big', save.big); vw = innerWidth; vh = innerHeight; const d = Math.min(2, devicePixelRatio || 1), tall = vh > vw * 1.05, m = $('menu'), side = state === 'menu' && !tall ? Math.min(430, vw) : 0, k = [vw, vh, d, venue, side, state === 'menu', touchMode, save.big].join(); if (k === sizeKey) return; sizeKey = k;
  if (canvas.width !== Math.round(vw * d) || canvas.height !== Math.round(vh * d)) { canvas.width = Math.round(vw * d); canvas.height = Math.round(vh * d); } View.size(vw, vh, d, venue, { cx: side + (vw - side) / 2, top: state === 'menu' ? -10 : 64, foot: tall && touchMode && state !== 'menu' ? Math.min(92, Math.max(50, vw * .15)) * save.big * 2.4 + 20 : 0 });
}
addEventListener('resize', layout);
function show(s) { state = s; for (const id of ['menu', 'pause', 'over']) $(id).hidden = s !== id; $('list').hidden = true; $('hud').hidden = s === 'menu'; drop(); layout(); if (s === 'menu') menu(); }
function menu() { bout = nextUp(); venue = Sim.LEAGUES.findIndex(l => l.of.includes(bout)); S = Sim.start(bout, 3); S.demo = 1; S.st = 'fight'; View.reset(); const n = total(); $('go').textContent = n ? 'Fight ' + F[bout].name : 'Step into the ring'; $('pick').hidden = !n; $('pick').textContent = `Pick a fight (${n} of 30 stars)`; layout(); }
function fight(n) {
  wake(); if (n !== bout) losses = 0; bout = n; venue = Sim.LEAGUES.findIndex(l => l.of.includes(n)); S = Sim.start(n, (Date.now() & 0xfffff) + 1); View.reset(); freeze = 0; tellN = 0; coach(''); $('who').textContent = F[n].name; $('count').textContent = ''; $('mash').hidden = true; $('cName').textContent = F[n].name; $('cJob').textContent = `${F[n].job}. ${F[n].from}.`; $('cLine').textContent = F[n].line; $('card').hidden = false; bell(2); show('fight'); if (document.activeElement) document.activeElement.blur(); hud(true);
}
function pause() { if (state !== 'fight') return; show('pause'); $('pTip').textContent = F[bout].tip; $('resume').focus({ preventScroll: true }); }
function resume() { wake(); show('fight'); if (document.activeElement) document.activeElement.blur(); }
function list() {
  $('cards').replaceChildren(...Sim.LEAGUES.flatMap(l => { const h = document.createElement('h3'), d = document.createElement('div'); h.textContent = l.name; d.className = 'league'; d.append(...l.of.map(i => { const b = document.createElement('button'), ok = open(i), s = save.st[i] | 0, t = document.createElement('span'), m = document.createElement('span'); b.disabled = !ok; t.textContent = ok ? F[i].name : 'Locked'; m.className = 'mini'; m.innerHTML = [1, 2, 4].map(v => s & v ? STAR.replace('<svg', '<svg class="on"') : STAR).join(''); b.setAttribute('aria-label', ok ? `${F[i].name}, ${count(s)} of 3 stars` : 'Locked'); b.append(View.portrait(F[i].id, 208, !ok), t, m); b.onclick = () => fight(i); return b; })); return [h, d]; })); $('list').hidden = false;
}
const mins = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function results() {
  const won = S.won, got = Sim.stars(S), had = save.st[bout] | 0, f = F[bout], last = bout === F.length - 1; if (won) { save.st[bout] = had | got; for (let i = 0; i < F.length; i++) save.st[i] = save.st[i] | 0; losses = 0; keep(); } else losses++;
  $('over').className = 'sheet ' + (won ? 'won' : 'lost'); $('oHead').textContent = won ? (last ? 'You are the champion!' : S.why === 'ko' ? 'Knockout!' : 'You win!') : S.why === 'time' ? 'Out of time' : 'You lost this one'; $('oText').textContent = won ? (last ? `The belt is yours, and so is the building. ${total()} of 30 stars.` : `${f.name} is done in ${mins(S.clock / 60)}.`) : f.tip;
  $('stars').hidden = !won; $('stars').innerHTML = ['Win the fight', 'Never get knocked down', `Win inside ${mins(f.par)} on the clock`].map((t, i) => `<li class="${(had | got) >> i & 1 ? 'on' : ''}">${STAR}${t}</li>`).join('');
  $('next').textContent = won ? (last ? 'Pick a fight' : 'Next: ' + F[bout + 1].name) : 'Try again'; $('next').onclick = () => won ? (last ? list() : fight(bout + 1)) : fight(bout); $('again').hidden = !won; $('help').hidden = won || save.cue || losses < 2; $('count').textContent = ''; show('over'); $('next').focus({ preventScroll: true });
}
$('go').onclick = () => fight(nextUp()); $('pick').onclick = list; $('close').onclick = () => { $('list').hidden = true; }; $('tPause').onclick = pause; $('resume').onclick = resume; $('redo').onclick = $('again').onclick = () => fight(bout); $('quit').onclick = $('home').onclick = () => show('menu'); $('help').onclick = () => { save.cue = $('cue').checked = true; keep(); fight(bout); };
for (const k of ['vol', 'mus', 'big']) { $(k).value = save[k]; $(k).oninput = () => { save[k] = +$(k).value; level(); keep(); document.documentElement.style.setProperty('--big', save.big); }; } $('vol').onchange = () => { wake(); SFX.land(1); }; for (const k of ['cue', 'slow', 'calm']) { $(k).checked = save[k]; $(k).onchange = () => { save[k] = $(k).checked; keep(); }; }
function coach(t) { const c = $('coach'); if (c.textContent !== t) c.textContent = t; c.hidden = !t; }
const seen = {};
function hud(all) {
  const set = (id, hp, downs) => { const el = $(id), k = Math.max(0, hp / 100), key = k.toFixed(3) + downs; if (seen[id] === key && !all) return; seen[id] = key; for (const i of el.querySelectorAll('.life i')) i.style.transform = `scaleX(${k})`; el.querySelector('.now').classList.toggle('low', k < .3); el.querySelectorAll('.downs i').forEach((d, i) => d.classList.toggle('x', i < downs)); };
  set('me', S.p.hp, S.p.downs); set('them', S.o.hp, S.o.downs); const left = Math.ceil((Sim.LIMIT - S.clock) / 60), full = S.p.meter >= 100; if (seen.c !== left || all) { seen.c = left; $('clock').textContent = mins(left); } if (seen.m !== S.p.meter || all) { seen.m = S.p.meter; $('power').firstChild.style.transform = `scaleX(${S.p.meter / 100})`; $('power').classList.toggle('full', full); $('kK').classList.toggle('full', full); }
  if (S.st === 'pdown') $('mash').querySelector('i').style.transform = `scaleX(${Math.min(1, S.p.mash / S.p.need)})`;
}
// The first fight teaches the controls as they are needed.
function teach() {
  if (bout || save.st[0] & 1 || S.st !== 'fight') { coach(''); return; } const o = S.o, t = touchMode, x = Sim.hitOf(S);
  if (S.p.meter >= 100) coach(t ? 'The bar is full. Hit Power!' : 'The bar is full. Press C for a power punch!'); else if (o.st === 'tell') coach(x.gap ? 'Belly bump! Dodge left or right, or punch when it glints.' : x.pose[0] === 'b' ? 'Low punch. Dodge left or right!' : 'Here it comes. Dodge left or right!'); else if (o.st === 'open' || o.st === 'stun') coach(t ? 'He missed. Tap Left and Right!' : 'He missed. Punch with Z and X!'); else if (o.st === 'idle' && S.o.wait - o.t > 20) coach(o.guard === 'lo' ? (t ? 'His gloves are low. Hold up and punch his face.' : 'His gloves are low. Hold ↑ and punch his face.') : 'His gloves are high. Punch his belly.');
}
function events() {
  for (const e of S.ev) {
    const [k, a, b, c] = e; if (k !== 'big' || $('coach').hidden) View.event(e, S, save.calm); if (k === 'tell') { tellSound(a); } else if (SFX[k]) SFX[k](a, b, c);
    if (k === 'bell') $('card').hidden = true; if (k === 'land') freeze = Math.max(freeze, b ? 13 : c === 'counter' ? 8 : 3); if (k === 'hurt') { freeze = Math.max(freeze, a.dmg > 20 ? 11 : 6); if (navigator.vibrate && touchMode) navigator.vibrate(40); }
    if (k === 'count') $('count').textContent = a; if (k === 'playerdown') { $('mash').hidden = S.p.downs >= 3; queue.length = 0; } if (k === 'foeup' || k === 'playerup' || k === 'end') { $('count').textContent = ''; $('mash').hidden = true; } if (k === 'playerup') { queue.length = 0; } if (k === 'end') { $('count').textContent = a ? (b === 'ko' ? 'KO!' : 'TKO!') : b === 'time' ? 'Time!' : ''; coach(''); }
  } S.ev.length = 0;
}
// ---------- the loop ----------
let last = 0, acc = 0;
function one() {
  if (state === 'menu') { S.o.t++; const k = S.o.t % 420; S.o.guard = k < 200 ? 'hi' : 'lo'; S.o.st = k > 330 ? 'cheer' : 'idle'; return; } if (state !== 'fight') return;
  if (freeze > 0) { freeze--; return; } S.up = held.u; Sim.step(S, { u: !!held.u, d: !!held.d, press: queue.shift() || '' }); events(); hud(); if (S.t % 4 === 0) teach(); if (S.st === 'end' && S.t === 150) results();
}
function loop(t) { requestAnimationFrame(loop); const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; pads(); acc += dt * 60 * (save.slow && state === 'fight' ? .78 : 1); while (acc >= 1) { acc--; one(); } View.frame(ctx, S, state === 'pause' ? 0 : dt, { freeze: freeze > 0 || state === 'pause', cue: save.cue || bout === 0 && !(save.st[0] & 1) }); music(); }
show('menu'); if (document.fonts) document.fonts.load('30px "Bowlby One"').then(() => { sizeKey = ''; layout(); }).catch(() => {});
window.__hall = { get S() { return S; }, get state() { return state; }, save, fight, show, queue, held };
requestAnimationFrame(loop);
