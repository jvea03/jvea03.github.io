// Grudgewood: menus, saving, sound and controls. Rules are in sim.js, graphics in view.js.
(() => {
const $ = id => document.getElementById(id), T = window.THREE, { World, SEC, ACTS, STEP, NUTS } = window.Grudge;
if (!T) { $('broken').hidden = false; return; }
let gl; try { gl = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); } catch { $('broken').hidden = false; return; }
gl.outputEncoding = T.sRGBEncoding; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
const { random, floor, min, max, abs, hypot } = Math, any = a => a[floor(random() * a.length)], V = window.View(T, gl);

// ---------- save: the arcade reads `s` (sections finished) and `a` (golden acorns) ----------
const KEY = 'grudgewood-1'; let save = {}; try { save = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
save = { s: [], a: [], d: 0, at: 0, far: 0, win: 0, hat: 0, shirt: 0, vol: .8, mus: .6, calm: 0, ...save };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const nuts = () => save.a.filter(Boolean).length, done = () => save.s.filter(Boolean).length, stars = () => Math.min(30, done() + nuts()); // 30 sections and 15 acorns, but the arcade counts 30 at most
if (save.win === 1 && save.far < 20) { save.far = 20; if (!save.at) save.at = 20; } // beat Old Grudge back when the trail ended there
if (save.hat * 2 > nuts()) save.hat = 0;

// ---------- sound: all made here, nothing loaded ----------
let ac, out, mus, hiss;
function wake() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); mus = ac.createGain(); out.connect(ac.destination); mus.connect(ac.destination); hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1; volume(); } if (ac.state !== 'running') ac.resume(); } catch { ac = null; } }
const volume = () => { if (ac) { out.gain.value = save.vol * .55; mus.gain.value = save.mus * .32; } };
function tone(a, b, len, type = 'sine', v = .3, wait = 0, to = out) { if (!ac) return; const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(max(20, b), t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + min(.015, len / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(to); o.start(t); o.stop(t + len + .02); }
function puff(f, len, v = .3, wait = 0, to = out) { if (!ac) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; s.loop = true; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(q); q.connect(g); g.connect(to); s.start(t, random() * .9); s.stop(t + len + .02); }
const laugh = v => { const b = 150 + random() * 60; for (let i = 0; i < 4; i++) tone(b * (1 - i * .06), b * .7, .11, 'sawtooth', .13 * v, i * .13); };
const SND = {
  jump: () => tone(300, 560, .13, 'triangle', .22), land: () => puff(260, .08, .5), creak: v => { for (let i = 0; i < 6; i++) tone(170 + i * 22 + random() * 30, 130 + i * 20, .07, 'sawtooth', .1 * v, i * .075); },
  thud: v => { puff(150, .35, 2 * v); tone(100, 34, .3, 'triangle', .8 * v); puff(900, .14, .3 * v); }, whoosh: v => puff(750, .2, .7 * v), burst: v => { puff(420, .2, 1.1 * v); tone(110, 330, .13, 'square', .13 * v); }, crack: v => { puff(1700, .08, .8 * v); puff(700, .25, .7 * v, .05); tone(500, 120, .5, 'triangle', .16 * v, .1); },
  spit: v => { tone(210, 90, .09, 'triangle', .5 * v); puff(1500, .06, .4 * v); }, rumble: v => { for (let i = 0; i < 8; i++) puff(120 + random() * 60, .2, 1 * v, i * .13); }, roar: v => { tone(120, 62, .7, 'sawtooth', .3 * v); tone(127, 58, .7, 'square', .12 * v); puff(300, .6, .7 * v); }, clap: v => { puff(600, .1, 1.2 * v); tone(160, 60, .14, 'triangle', .6 * v); },
  boing: () => { tone(160, 620, .28, 'triangle', .4); tone(320, 900, .2, 'sine', .15, .05); }, gust: v => { puff(500, 1.4, .5 * v); puff(900, 1.1, .25 * v, .2); }, squeak: () => { tone(900, 1500, .09, 'sine', .2); tone(1300, 1000, .1, 'sine', .16, .1); }, piano: () => { puff(200, .4, 2); [98, 131, 139, 185, 220, 311, 370, 466].forEach((f, i) => tone(f, f * .995, 1.6, 'triangle', .16, i * .012)); },
  splash: () => { puff(700, .45, 1.1); puff(1800, .25, .6, .08); tone(300, 90, .2, 'sine', .3); }, whistle: () => tone(1100, 260, .9, 'sine', .22), die: () => { tone(420, 150, .22, 'square', .16); puff(500, .1, .8); laugh(1); }, grunt: v => tone(105, 70, .16, 'sawtooth', .16 * v),
  stir: v => { for (let i = 0; i < 3; i++) tone(130 + i * 25, 120 + i * 25, .09, 'sawtooth', .16 * v, i * .12); }, gasp: v => { tone(330, 660, .16, 'square', .16 * v); puff(1400, .14, .5 * v); },
  nut: () => [784, 988, 1319].forEach((f, i) => tone(f, f, .22, 'triangle', .24, i * .07)), flag: () => [392, 494, 587, 784].forEach((f, i) => tone(f, f, .3, 'triangle', .26, i * .085)), post: () => { puff(900, .07, .8); [523, 659].forEach((f, i) => tone(f, f, .25, 'triangle', .28, .06 + i * .09)); }, win: () => [392, 494, 587, 784, 988, 1175].forEach((f, i) => tone(f, f, .7, 'triangle', .26, i * .13)), click: () => puff(2600, .03, .5),
};
// A small plucked tune that changes key and pace with each act.
const TUNE = [{ k: 262, b: 112, s: [0, 2, 4, 7, 9] }, { k: 220, b: 96, s: [0, 3, 5, 7, 10] }, { k: 247, b: 118, s: [0, 2, 3, 7, 9] }, { k: 294, b: 104, s: [0, 2, 4, 7, 11] }, { k: 196, b: 132, s: [0, 3, 5, 6, 10] }, { k: 233, b: 92, s: [0, 3, 5, 7, 10] }, { k: 330, b: 124, s: [0, 2, 4, 7, 9] }], RIFF = [0, 2, 4, 2, 3, -1, 1, -1, 0, 2, 4, 5, 3, -1, 2, -1, 4, 3, 2, 3, 1, -1, 0, -1, 2, 1, 0, 1, 2, -1, -1, -1], BASS = [0, 0, 3, 3, 1, 1, 0, 2]; let step = 0, next = 0;
function band() { if (!ac || ac.state !== 'running' || state === 'pause') return; const q = TUNE[SEC[w.sec].act], len = 30 / q.b; if (next < ac.currentTime - 1) next = ac.currentTime + .05; while (next < ac.currentTime + .25) { const at = max(0, next - ac.currentTime), note = (n, o = 0) => q.k * 2 ** ((q.s[(n + 5) % 5] + 12 * (floor(n / 5) + o)) / 12), n = RIFF[step % 32]; if (n >= 0 && !(step % 64 > 47 && step % 3 === 1)) { const f = note(n, 0); tone(f, f, .26, 'triangle', .3, at, mus); tone(f * 2, f * 2, .1, 'sine', .1, at, mus); } if (step % 4 === 0) { const f = note(BASS[floor(step / 4) % 8], -2); tone(f, f, .36, 'triangle', .5, at, mus); } if (step % 4 === 2) puff(3200, .035, .22, at, mus); step++; next += len; } }

// ---------- what the forest has to say ----------
const SAY = {
  fall: ['Timber.', 'It fell for you.', 'Flat as a trail map.', 'It was leaning that way anyway.', 'The tree says it slipped.'], swat: ['High five!', 'Return to sender.', 'Branch office says no.', 'That tree goes to the gym.'], drop: ['Heads up.', 'Fresh from the tree.', 'Gravity is on their side.', 'One of your five a day.'],
  spike: ['Rooted to the spot.', 'You found the root of the problem.', 'Going up.', 'That was a bad place to stand.'], shoot: ['Pinecone delivery.', 'Where did it learn to do that?', 'Direct hit.'], roll: ['That is how it rolls.', 'You have been smoothed.', 'It did not even slow down.'], chase: ['Trees can run now.', 'It only wanted a hug.', 'Its bark is not worse than its bite.'],
  clap: ['A round of applause.', 'Stuck in the middle.', 'They clapped. For you.'], swing: ['Log in.', 'Log out.', 'It was a swing and a hit.'], orbit: ['See you next autumn.', 'The sign did say.', 'Say hello to the birds.'], water: ['Soggy.', 'The river is not on your side either.', 'Splash.'], cliff: ['Mind the gap.', 'The ground was busy.', 'That is one way down.'], stare: ['It saw that.', 'You twitched.', 'Freeze means freeze.', 'Even your hat has to hold still.'], boss: ['Apology not accepted.', 'Trees remember everything.', 'So close to forgiven.'],
};
const HATE = 15; // deaths on one section before the game offers to skip it

// ---------- play ----------
let w = World(min(save.at, SEC.length - 1)), state = 'menu', acc = 0, tries = 0, after = 0, clean = true, last = performance.now(), sayT = 0;
const touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window; document.body.classList.toggle('touch', touch);
const keys = {}, stick = { id: null, x: 0, f: 0 }; let press = false, held = false;
function say(a, b = '', t = 2.6) { $('say1').textContent = a; $('say2').textContent = b; $('say').classList.add('on'); sayT = t; }
function hud() { $('where').textContent = SEC[w.sec].name; $('num').textContent = `${w.sec + 1} of ${SEC.length}`; $('ouch').textContent = save.d; $('nuts').textContent = `${nuts()} of ${NUTS}`; $('skip').hidden = tries < HATE || w.sec === SEC.length - 1; const b = SEC[w.sec].boss && w.traps.find(t => t.k === 'boss' && t.sec === w.sec); $('mail').hidden = !b; if (b) $('mail').textContent = `${b.s.got.filter(Boolean).length} of ${b.c.box.length} apologies posted`; }
function arrive() { // walked through a flag
  const was = w.sec - 1; if (clean) save.s[was] = 1; if (w.got !== null) { const fresh = !save.a[w.got], n = nuts(); save.a[w.got] = 1; w.got = null; const h = V.HATS.findIndex((_, i) => i && i * 2 === nuts()); if (fresh && nuts() > n && h > 0) setTimeout(() => state === 'play' && say('New hat!', V.HATS[h].n + '. Wear it from the title screen.', 3.4), 2200); }
  tries = 0; clean = true; save.at = w.sec; save.far = max(save.far, w.sec); keep(); const S = SEC[w.sec]; say(S.act !== SEC[was].act ? ACTS[S.act] : S.name, S.act !== SEC[was].act ? S.name : ''); V.burst(1.5, 2.5, S.f0 + 2, 24, ['#ff5a3c', '#ffd23f', '#ffffff'], 5, 6); V.warm(w.sec + 1); hud();
}
function respawn() { w.spawn(w.sec); after = 0; press = false; V.cut(); $('say').classList.remove('on'); hud(); }
function begin(i) { wake(); w.spawn(i); save.at = i; save.far = max(save.far, i); keep(); tries = 0; clean = true; state = 'play'; for (const s of ['menu', 'pause', 'over', 'trail']) $(s).hidden = true; $('hud').hidden = false; $('touch').hidden = !touch; V.cut(); hud(); const S = SEC[i]; const first = !i || SEC[i - 1].act !== S.act; say(first ? ACTS[S.act] : S.name, first ? S.name : ''); last = performance.now(); if (document.activeElement) document.activeElement.blur(); }
function title() { state = 'menu'; w.spawn(min(save.at, SEC.length - 1)); V.cut(); for (const s of ['pause', 'over', 'trail', 'hud', 'touch']) $(s).hidden = true; $('menu').hidden = false; menu(); }
function pause(on = state === 'play') { if (on && state !== 'play') return; state = on ? 'pause' : 'play'; $('pause').hidden = !on; $('pSkip').hidden = tries < HATE || w.sec === SEC.length - 1; drop(); if (on) $('resume').focus({ preventScroll: true }); else { last = performance.now(); document.activeElement && document.activeElement.blur(); } }
function skip() { if (w.sec >= SEC.length - 1 || state === 'menu') return; $('pause').hidden = true; begin(w.sec + 1); }
function drop() { for (const k in keys) keys[k] = false; stick.id = null; stick.x = stick.f = 0; held = press = false; $('stick').hidden = true; $('tJump').classList.remove('held'); }
function events() {
  const p = w.p; for (const [n, x, y, f] of w.ev) {
    const v = max(0, min(1, 1.25 - abs(f - p.f) / 22)); if (SND[n] && v > .05) SND[n](v);
    if (n === 'thud' || n === 'clap' || n === 'piano') V.shake(.75 * v); if (n === 'roar') V.shake(.6 * v); if (n === 'land') V.burst(p.x, .05 + p.y, p.f, 5, V.LOOK[SEC[w.sec].act].path, 2, 1.5, .6, .2);
    if (n === 'splash') V.burst(x, -1, f, 30, ['#ffffff', V.LOOK[SEC[w.sec].act].wet], 4, 9, 1, .4); if (n === 'nut') { V.burst(x, 1, f, 20, ['#ffd23f', '#fff3b0'], 4, 6); say('Golden acorn', 'Carry it to the next flag to keep it.', 2); } if (n === 'post') { V.burst(x, 1.6, f, 18, ['#fff', '#ffd23f'], 4, 6); hud(); }
    if (n === 'die') { save.d++; tries++; after = 1.25; V.shake(1); if (p.dead !== 'water' && p.dead !== 'cliff') V.burst(x, y + .7, f, 16, ['#fff', V.SHIRTS[save.shirt]], 5, 6, .9, .2); if (navigator.vibrate && touch) try { navigator.vibrate(40); } catch {} say(p.by && p.by.c.quip || any(SAY[p.dead] || SAY.fall), '', 1.3); keep(); hud(); }
    if (n === 'win') { // Old Grudge lets you through to the night shift. The one after that ends it.
      const at = w.sec, end = at === SEC.length - 1; if (clean) save.s[at] = 1; if (w.got !== null) save.a[w.got] = 1; save.win = max(save.win, end ? 2 : 1); save.at = end ? 0 : at + 1; save.far = max(save.far, min(at + 1, SEC.length - 1)); keep(); hud(); say(end ? 'Fine. Mum says hi.' : 'Fine. Apology accepted.', end ? 'The smallest grudge' : 'Old Grudge', 3.5);
      for (let i = 0; i < 6; i++) setTimeout(() => V.burst((random() - .5) * 8, 3 + random() * 3, p.f + 2 + random() * 5, 24, ['#ff9ad0', '#ffd23f', '#8be07a', '#fff'], 6, 8), i * 350); const run = w.p; setTimeout(() => { if (w.p !== run || state === 'menu') return; if (end) finish(); else begin(at + 1); }, 4200); }
  } w.ev.length = 0;
}
function finish() { state = 'over'; $('hud').hidden = $('touch').hidden = true; $('over').hidden = false; $('oText').textContent = `Every last tree forgives you. It only took ${save.d} ${save.d === 1 ? 'bonk' : 'bonks'}. You are never carving your name in anything again.`; $('oStars').textContent = `${stars()} of 30 stars. ${nuts()} of ${NUTS} golden acorns.`; $('oHint').hidden = stars() >= 30; $('again').focus({ preventScroll: true }); }

let slow = 0, ratio = min(devicePixelRatio || 1, touch ? 1.75 : 2); gl.setPixelRatio(ratio);
function go() {
  let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); if (stick.id !== null) { x = stick.x; f = stick.f; }
  const pad = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (pad) { if (hypot(pad.axes[0], pad.axes[1]) > .25) { x = pad.axes[0]; f = -pad.axes[1]; } const b = pad.buttons[0].pressed; if (b && !go.b) { press = true; held = true; } if (!b && go.b) held = false; go.b = b; }
  return { x, f };
}
function tick(t) {
  requestAnimationFrame(tick); const dt = min(.1, max(0, (t - last) / 1000)); last = t;
  if (dt > .03 && state === 'play') { if (++slow > 50 && ratio > .8) { ratio = max(.8, ratio * .82); gl.setPixelRatio(ratio); V.resize(); slow = 0; } } else slow = max(0, slow - .5);
  if (state === 'play') {
    acc += dt; const g = go(); while (acc >= STEP) { acc -= STEP; w.step(g, press, held); press = false; if (w.flag) { w.flag = false; arrive(); } }
    events(); if (w.p.dead) { after -= dt; if (after <= 0) respawn(); } if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on');
  } else if (state === 'menu') { w.t += dt; w.ev.length = 0; }
  if (state !== 'pause') V.frame(w, dt, { menu: state === 'menu', wave: state === 'menu', nuts: save.a, calm: save.calm });
}

// ---------- controls ----------
const jump = () => { if (w.p.dead) { if (after < .95) after = 0; return; } press = held = true; };
addEventListener('keydown', e => { if (e.target.matches && e.target.matches('input')) return; if (state !== 'play') { if (e.code === 'Escape' && state === 'pause' && !e.repeat) pause(false); return; } if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; wake(); if (e.code === 'Escape' || e.code === 'KeyP') return pause(); if (e.code === 'KeyR') return respawn(); if (e.code === 'KeyK' && !$('skip').hidden) return skip(); keys[e.code] = true; if (e.code === 'Space') jump(); });
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space') held = false; });
addEventListener('blur', () => { drop(); pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); if (ac) ac.suspend(); } else if (ac) ac.resume(); });
const view = $('view'), REACH = 52, fingers = new Set();
view.addEventListener('pointerdown', e => { if (state !== 'play') return; wake(); if (e.pointerType === 'mouse') return; e.preventDefault(); try { view.setPointerCapture(e.pointerId); } catch {}
  if (stick.id === null && e.clientX < innerWidth * .55) { stick.id = e.pointerId; const m = REACH + 12; stick.ox = max(m, e.clientX); stick.oy = min(innerHeight - m, e.clientY); stick.x = stick.f = 0; const s = $('stick'); s.hidden = false; s.style.left = stick.ox + 'px'; s.style.top = stick.oy + 'px'; move(e); if (w.p.dead) jump(); } else { fingers.add(e.pointerId); $('tJump').classList.add('held'); jump(); } });
function move(e) { if (e.pointerId !== stick.id) return; let x = (e.clientX - stick.ox) / REACH, f = -(e.clientY - stick.oy) / REACH; const q = hypot(x, f); if (q > 1) { x /= q; f /= q; if (q > 1.5) { stick.ox = e.clientX - x * REACH * 1.5; stick.oy = e.clientY + f * REACH * 1.5; $('stick').style.left = stick.ox + 'px'; $('stick').style.top = stick.oy + 'px'; } } $('stick').firstElementChild.style.transform = `translate(${x * REACH}px,${-f * REACH}px)`; const k = min(1, q), n = hypot(x, f) || 1, v = k < .18 ? 0 : min(1, k * 1.35); stick.x = x / n * v; stick.f = f / n * v; }
view.addEventListener('pointermove', move);
const lift = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.f = 0; $('stick').hidden = true; } if (fingers.delete(e.pointerId) && !fingers.size) { held = false; $('tJump').classList.remove('held'); } };
view.addEventListener('pointerup', lift); view.addEventListener('pointercancel', lift); view.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());

// ---------- menus ----------
function menu() {
  const n = min(save.at, SEC.length - 1); $('go').textContent = n || save.d ? `Continue: ${SEC[n].name}` : 'Start walking'; $('map').hidden = !save.far; $('tally').textContent = save.d || done() ? `${stars()} of 30 stars, ${save.d} ${save.d === 1 ? 'bonk' : 'bonks'}` : '';
  $('hats').innerHTML = V.HATS.map((h, i) => `<button data-hat="${i}" aria-pressed="${save.hat === i}" ${nuts() < i * 2 ? 'disabled' : ''}>${h.n}${nuts() < i * 2 ? `<small>${i * 2} acorns</small>` : ''}</button>`).join(''); $('shirts').innerHTML = V.SHIRTS.map((c, i) => `<button data-shirt="${i}" aria-pressed="${save.shirt === i}" aria-label="${['Yellow', 'Green', 'Pink', 'Blue', 'White'][i]} shirt" style="background:${c}"></button>`).join('');
}
function trail() { $('trail').hidden = false; $('list').innerHTML = ACTS.map((a, k) => `<h3>${a}</h3><div class="stops">${SEC.map((s, i) => s.act !== k ? '' : `<button data-go="${i}" ${i > save.far ? 'disabled' : ''}><b>${i + 1}. ${i > save.far ? 'Not reached' : s.name}</b><small>${i > save.far ? '' : [save.s[i] ? 'Star earned' : 'No star yet', s.acorn ? save.a[s.acorn.id] ? 'acorn found' : 'acorn hidden here' : ''].filter(Boolean).join(', ')}</small></button>`).join('')}</div>`).join(''); }
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; wake(); SND.click(); const d = b.dataset; if (d.hat) { save.hat = +d.hat; V.dress(save.hat, save.shirt); keep(); menu(); $('hats').children[save.hat].focus(); } if (d.shirt) { save.shirt = +d.shirt; V.dress(save.hat, save.shirt); keep(); menu(); $('shirts').children[save.shirt].focus(); } if (d.go) begin(+d.go); });
$('go').onclick = () => begin(min(save.at, SEC.length - 1)); $('map').onclick = trail; $('close').onclick = () => { $('trail').hidden = true; }; $('tPause').onclick = () => pause(); $('resume').onclick = () => pause(false); $('restart').onclick = () => { pause(false); respawn(); }; $('home').onclick = $('quit').onclick = title; $('skip').onclick = $('pSkip').onclick = skip; $('again').onclick = () => { title(); trail(); };
for (const k of ['vol', 'mus']) { $(k).value = save[k]; $(k).oninput = e => { save[k] = +e.target.value; volume(); keep(); }; } $('calm').checked = !!save.calm; $('calm').onchange = e => { save.calm = e.target.checked ? 1 : 0; keep(); };
addEventListener('resize', () => V.resize()); if (window.visualViewport) visualViewport.addEventListener('resize', () => V.resize());
V.resize(); V.dress(save.hat, save.shirt); menu(); hud(); setInterval(band, 90); requestAnimationFrame(tick);
if (location.hash === '#test') window.gw = { get w() { return w; }, get state() { return state; }, begin, V, gl, save, keys, stick, respawn, hold: v => { state = v ? 'pause' : 'play'; }, draw: dt => V.frame(w, dt, { nuts: save.a }) };
})();
