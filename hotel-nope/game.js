'use strict';
// Hotel Nope: menus, controls, sound and the loop. The rules are in sim.js and the drawing is in view.js.
const $ = id => document.getElementById(id), view = $('view'), ctx = view.getContext('2d'), { W, H, F, ROOMS } = Sim;
const LAST = ROOMS.length - 1, KEY = 'hotel-nope-1'; let save = {}; try { save = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
save = { u: 0, d: 0, vol: .7, mus: .4, big: 1, calm: matchMedia('(prefers-reduced-motion:reduce)').matches, ...save }; if (!Array.isArray(save.s)) save.s = []; if (save.s[save.u]) save.u = Math.min(LAST, save.u + 1);   // new rooms open for guests who had finished them all; s: rooms finished, u: furthest room open, d: regrets
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} }, stars = () => save.s.filter(Boolean).length;

// ---------- what the hotel says ----------
const SORRY = {
  pit: ['The floor is closed for cleaning.', 'Thank you for testing the floor.', 'The basement was not part of your booking.', 'That bit of carpet is only for show.'],
  spike: ['Please do not sit on the decorations.', 'The spikes are complimentary.', 'We did say mind your step. Quietly. To ourselves.'],
  crush: ['We hope you enjoyed the massage.', 'You have been folded with care.', 'Low ceilings help us save on heating.'],
  lamp: ['The lights are also available for weddings.', 'You broke that. We will add it to your bill.'],
  cart: ['Your dinner has arrived.', 'Room service apologises to the trolley.'], plate: ['You asked for a side plate.', 'Please return the plate when you are done.'],
  bite: ['That door is staff only. It ate the staff.', 'Wrong room. Right menu.'], water: ['You are now machine washed.', 'Towels are extra.'],
  anvil: ['No running means no running.', 'The lifeguard has excellent aim.'], pile: ['Your laundry is ready. It was ready for you.'],
  twin: ['You really should talk to yourself more.', 'You have met you. It did not go well.'], bags: ['Your luggage has arrived.', 'We found your bags.'], barrel: ['A fine vintage. It rolled over you.', 'Please do not hug the barrels.'], ball: ['That was the decoration. It is very heavy.', 'Time flies. So do you.'], icicle: ['The ice machine is working again.', 'You ordered something cold.'],
  bill: ['Payment received.', 'Late checkout fee: you.'],
};
const say = (a, b = '') => { $('n1').textContent = a; $('n2').textContent = b; $('note').classList.add('on'); }, hush = () => $('note').classList.remove('on');

// ---------- sound ----------
let ac, out, band, noise;
function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); out = ac.createGain(); band = ac.createGain(); const lim = ac.createDynamicsCompressor(); out.connect(lim); band.connect(lim); lim.connect(ac.destination); level();
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; beat = ac.currentTime + .1;
}
const level = () => { if (ac) { out.gain.value = save.vol * .5; band.gain.value = save.mus * .3; } };
function tone(f, to, len, type = 'square', v = .3, wait = 0, dest = out) { if (!ac) return; const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(dest); o.start(t); o.stop(t + len); }
function hiss(f, len, v = .4, wait = 0, dest = out, type = 'lowpass') { if (!ac) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(q).connect(g).connect(dest); s.start(t, Math.random() * .5); s.stop(t + len); }
const SFX = {
  jump: () => tone(280, 560, .13, 'triangle', .4), land: () => hiss(500, .06, .25), nojump: () => tone(140, 110, .12, 'square', .2), flip: () => tone(300, 700, .2, 'sine', .4),
  drop: () => { hiss(300, .35, .8); tone(110, 45, .35, 'triangle', .5); }, creak: () => { tone(170, 130, .16, 'sawtooth', .16); tone(150, 190, .14, 'sawtooth', .12, .12); }, slide: () => hiss(900, .18, .2), pop: () => { tone(900, 1500, .09, 'square', .16); hiss(4000, .06, .2, 0, out, 'highpass'); },
  scoot: () => { for (let i = 0; i < 6; i++) tone(500 + i % 2 * 160, 380, .05, 'triangle', .35, i * .07); }, whoosh: () => hiss(1400, .3, .3), slam: () => { hiss(220, .3, 1); tone(90, 35, .3, 'sine', .8); }, smash: () => { hiss(5000, .35, .4, 0, out, 'highpass'); tone(1300, 500, .12, 'square', .1); },
  boing: () => { tone(160, 620, .22, 'sine', .5); tone(330, 900, .18, 'triangle', .2, .04); }, button: () => { tone(500, 480, .05, 'square', .2); tone(760, 740, .09, 'square', .2, .06); }, key: () => [880, 1175, 1568].forEach((f, i) => tone(f, f, .16, 'triangle', .35, i * .07)), swap: () => { tone(700, 300, .12, 'triangle', .4); tone(300, 700, .12, 'triangle', .4, .1); }, whistle: () => { tone(2300, 2350, .28, 'square', .1); tone(2420, 2380, .28, 'square', .08); },
  die: () => { tone(420, 90, .32, 'square', .22); hiss(900, .15, .4); }, win: () => [1568, 2093].forEach((f, i) => tone(f, f * .995, .5, 'sine', .4, i * .12)), bell: () => tone(1760, 1750, .9, 'sine', .35),
};
// lift music: a lazy bossa that speeds up a little on every floor
const CHORDS = [[261.6, 329.6, 392, 493.9, 130.8], [220, 261.6, 329.6, 392, 110], [293.7, 349.2, 440, 523.3, 146.8], [246.9, 293.7, 349.2, 392, 98]], TUNE = [4, , 3, , , 2, , 3, , , 1, , 2, , , ,]; let beat = 0, tick = 0;
function music() {
  if (!ac || ac.state !== 'running' || !save.mus || document.hidden) return; if (beat < ac.currentTime) beat = ac.currentTime + .05;
  while (beat < ac.currentTime + .25) {
    const w = beat - ac.currentTime, i = tick % 16, ch = CHORDS[(tick / 16 | 0) % 4], sad = room >= 20 ? .944 : 1;
    if ([0, 6, 8, 14].includes(i)) tone(ch[4] * sad * (i === 8 ? 1.5 : 1), ch[4] * sad, .3, 'triangle', .75, w, band); if ([0, 3, 6, 10, 12].includes(i)) ch.slice(0, 4).forEach(f => tone(f * sad, f * sad, .16, 'triangle', .13, w, band)); hiss(7000, .03, i % 4 ? .07 : .15, w, band, 'highpass');
    const m = TUNE[(i + (tick / 64 | 0) % 2 * 3) % 16]; if (m && (tick / 16 | 0) % 8 > 1) tone(ch[m - 1] * 2 * sad, ch[m - 1] * 2 * sad, .3, 'sine', .3, w, band); tick++; beat += .125 - Math.min(7, room / 15) * .004;
  }
}

// ---------- the picture ----------
let vw = 0, vh = 0, dpr = 1, scale = 1, ox = 0, oy = 0, camX = 0, camW = W, room = 0, back = document.createElement('canvas'), backFor = '';
const touchy = matchMedia('(pointer:coarse)').matches; document.body.classList.toggle('touch', touchy);
function layout() {
  vw = innerWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); view.width = vw * dpr; view.height = vh * dpr;
  const tall = vh > vw * .8, touch = document.body.classList.contains('touch'); document.body.classList.toggle('tall', tall);
  scale = Math.min(vw / W, vh / H); if (vh > vw) scale = Math.max(vw / W, Math.min(vw / 600, vh * .58 / H));   // upright: closer in, and the picture follows the guest
  camW = Math.min(W, vw / scale); const h = H * scale, bar = vh > h + 130 ? 62 : 0;
  ox = Math.max(0, (vw - W * scale) / 2); oy = tall && touch ? Math.min(bar, vh - h) : (vh - h) / 2; if (state === 'menu') { if (vh > vw) oy = 0; else if (scale * W <= vw) ox = vw - W * scale; }
  const s = document.documentElement.style; s.setProperty('--gap', vh - oy - h + 'px'); s.setProperty('--noteY', oy + h * .2 + 'px'); s.setProperty('--big', save.big); backFor = '';
}
function paintBack() { const k = room + '|' + scale * dpr; if (k === backFor) return; backFor = k; back.width = Math.ceil(W * scale * dpr); back.height = Math.ceil(H * scale * dpr); const g = back.getContext('2d'); g.scale(back.width / W, back.height / H); View.backdrop(g, room); }

let state = 'menu', S = Sim.start(0), bits = [], steps = 0, after = 0, tries = 0, shakeV = 0, squash = 0, wipe = 0, wipeTo = null, lastNote = '';
function burst(x, y, n, colors, v, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = v * (.4 + Math.random() * .7); bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - v * .5, r: a, vr: (Math.random() - .5) * .4, s: 3 + Math.random() * 4, c: colors[i % colors.length], life: 40 + Math.random() * 25, g: .35, ...o }); } }
function events() {
  for (const [n, x, y, sk] of S.ev) {
    if (SFX[n]) SFX[n](sk);
    if (n === 'land') { squash = .16; burst(x, y, 4, ['rgba(255,255,255,.6)'], 1.6, { round: 1, g: .02, life: 16, s: 3 }); } if (n === 'jump') { squash = -.14; burst(x, y, 4, ['rgba(255,255,255,.6)'], 1.5, { round: 1, g: .02, life: 14, s: 3 }); }
    if (n === 'slam') shakeV = 9; if (n === 'drop') shakeV = Math.max(shakeV, 3); if (n === 'smash') { shakeV = 6; burst(x, y - 10, 14, sk === 'lamp' ? ['#ffe27a', '#c5ecff', '#e8b04a'] : sk === 'bags' ? ['#d8343f', '#3f7fd0', '#fff1cf'] : ['#59627a', '#c9cfd8'], 5); }
    if (n === 'key' || n === 'button') burst(x, y, 10, ['#ffd05c', '#fff'], 3, { round: 1 });
    if (n === 'die') died(x, y); if (n === 'win') won();
  }
}
function died(x, y) {
  const why = S.p.dead; after = 1; tries++; save.d++; keep(); $('ouch').textContent = save.d; shakeV = 10; navigator.vibrate && touchy && navigator.vibrate(35); const Y = Math.min(y, H - 40);
  burst(x + 13, Y + 14, 16, ['#fff1cf', '#4f74d6', '#ffd05c', '#d8343f', '#fff'], 7); bits.push({ x, y: Y, vx: -3, vy: -9, r: 0, vr: -.2, case: 1, life: 70, g: .4 }, { x: x + 13, y: Y, vx: 2, vy: -11, r: 0, vr: .15, hat: 1, life: 70, g: .25 });
  const list = SORRY[why] || SORRY.pit; let t = list[Math.random() * list.length | 0]; if (t === lastNote) t = list[(list.indexOf(t) + 1) % list.length]; lastNote = t; say(t, tries >= 5 ? 'Tip: ' + ROOMS[room].h : ''); $('skip').hidden = tries < 8 || room === LAST;
}
function won() { after = 1; save.s[room] = 1; save.u = Math.max(save.u, Math.min(LAST, room + 1)); keep(); hush(); }
function enter(n, fresh = true) { room = n; S = Sim.start(n); bits = bits.filter(b => b.life > 20 && !fresh); after = 0; if (fresh) { tries = 0; $('skip').hidden = true; hush(); } $('no').textContent = View.num(n); $('where').textContent = ROOMS[n].n; $('ouch').textContent = save.d; camX = Math.max(0, Math.min(W - camW, S.p.x - camW * .4)); held.fresh = true; }
const through = f => { if (wipeTo) return; wipeTo = f; wipe = Math.max(wipe, .001); };   // lift doors close, f happens, they open

// ---------- controls ----------
const keys = new Set(), fingers = new Map(), held = { fresh: false };
const LEFT = ['ArrowLeft', 'KeyA'], RIGHT = ['ArrowRight', 'KeyD'], UP = ['Space', 'ArrowUp', 'KeyW', 'KeyZ'], any = l => l.some(k => keys.has(k)); let padWas = {};
function input() {
  let x = any(RIGHT) - any(LEFT), j = any(UP), l = false, r = false, t = false; for (const f of fingers.values()) { if (f === 'l') l = true; if (f === 'r') r = true; if (f === 'j') t = true; } x += r - l; j = j || t;
  $('kL').classList.toggle('held', l); $('kR').classList.toggle('held', r); $('kJ').classList.toggle('held', t);
  const pad = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (pad) { const b = i => pad.buttons[i] && pad.buttons[i].pressed; if (Math.abs(pad.axes[0]) > .35) x += Math.sign(pad.axes[0]); x += b(15) - b(14) || 0; j = j || b(0) || b(1); if (b(9) && !padWas.s) state === 'play' ? pause() : state === 'pause' && resume(); padWas.s = b(9); }
  x = Math.sign(x); if (held.fresh && !j) held.fresh = false; return [x, j && !held.fresh, j];
}
const isPad = on => { if (document.body.classList.contains('touch') !== on) { document.body.classList.toggle('touch', on); layout(); } $('touch').hidden = !(on && state === 'play'); };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code;
  if (c === 'Escape' || c === 'KeyP') { if (e.repeat) return; if (!$('lift').hidden) $('close').click(); else if (state === 'play') pause(); else if (state === 'pause') resume(); return; }
  if (state !== 'play') return; if ([...LEFT, ...RIGHT, ...UP, 'ArrowDown'].includes(c)) e.preventDefault(); if (e.repeat) return; wake(); isPad(false); keys.add(c); if (c === 'KeyR' && !S.p.won) { enter(room, false); hush(); }
});
addEventListener('keyup', e => keys.delete(e.code));
const drop = () => { keys.clear(); fingers.clear(); };
// Left part of the screen: which side of the gap between the arrows the thumb is on. Right part: jump.
function zone(e) { const a = $('kL').getBoundingClientRect(), b = $('kR').getBoundingClientRect(); return e.clientX < Math.max(b.right + 24, innerWidth * .45) ? e.clientX < (a.right + b.left) / 2 ? 'l' : 'r' : 'j'; }
view.addEventListener('pointerdown', e => { if (state !== 'play') return; wake(); if (e.pointerType === 'mouse') return; e.preventDefault(); isPad(true); try { view.setPointerCapture(e.pointerId); } catch {} fingers.set(e.pointerId, zone(e)); });
view.addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (f && f !== 'j') { const z = zone(e); if (z !== 'j') fingers.set(e.pointerId, z); } });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) view.addEventListener(n, e => fingers.delete(e.pointerId));
for (const n of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault()); view.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
addEventListener('blur', () => { drop(); pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { drop(); pause(); if (ac) ac.suspend(); } else if (ac) ac.resume(); });
addEventListener('resize', layout); if (window.visualViewport) visualViewport.addEventListener('resize', layout);

// ---------- menus ----------
function show(s) { state = s; $('menu').hidden = s !== 'menu'; $('hud').hidden = s === 'menu'; $('pause').hidden = s !== 'pause'; $('over').hidden = s !== 'over'; $('lift').hidden = true; $('touch').hidden = !(s === 'play' && document.body.classList.contains('touch')); drop(); layout(); if (s === 'menu') menu(); }
function menu() { room = 0; S = Sim.start(0); S.p.x = 640; S.e[S.id.door].legs = 1; bits = []; after = 0; hush(); const n = stars(), next = nextRoom(); $('go').textContent = n || save.u ? 'Go to room ' + View.num(next) : 'Check in'; $('map').hidden = !(n || save.u); $('tally').textContent = n ? `${n} of ${ROOMS.length} rooms, ${save.d} ${save.d === 1 ? 'regret' : 'regrets'}` : ''; camX = Math.max(0, W - camW); }
const nextRoom = () => { if (!save.s[save.u]) return save.u; const m = ROOMS.findIndex((_, i) => !save.s[i]); return m < 0 ? 0 : m; };
const pause = () => { if (state === 'play') { show('pause'); $('resume').focus({ preventScroll: true }); } }, resume = () => { wake(); show('play'); held.fresh = true; if (document.activeElement) document.activeElement.blur(); };
function play(n) { wake(); SFX.bell(); through(() => { enter(n); show('play'); }); if (document.activeElement) document.activeElement.blur(); }
function lift() {
  $('list').replaceChildren(...View.THEMES.map((t, f) => { const d = document.createElement('div'), h = document.createElement('h3'); d.className = 'storey'; h.textContent = t.name; d.append(h); for (let i = f * 5; i < f * 5 + 5; i++) { const b = document.createElement('button'); b.textContent = View.num(i); b.disabled = i > save.u; b.className = save.s[i] ? 'done' : ''; b.setAttribute('aria-label', `Room ${View.num(i)}, ${i > save.u ? 'locked' : ROOMS[i].n + (save.s[i] ? ', finished' : '')}`); b.onclick = () => play(i); d.append(b); } return d; }));
  $('lift').hidden = false; $('list').querySelectorAll('button')[save.u].scrollIntoView({ block: 'center' });
}
$('go').onclick = () => play(nextRoom()); $('map').onclick = $('pick').onclick = $('again').onclick = lift; $('close').onclick = () => { $('lift').hidden = true; };
$('tPause').onclick = pause; $('resume').onclick = resume; $('quit').onclick = $('home').onclick = () => through(() => show('menu'));
$('skip').onclick = () => { save.u = Math.max(save.u, Math.min(LAST, room + 1)); keep(); play(Math.min(LAST, room + 1)); };
for (const k of ['vol', 'mus', 'big']) { $(k).value = save[k]; $(k).oninput = () => { save[k] = +$(k).value; level(); keep(); if (k === 'big') document.documentElement.style.setProperty('--big', save.big); }; } $('vol').onchange = () => { wake(); SFX.key(); }; $('calm').checked = save.calm; $('calm').onchange = () => { save.calm = $('calm').checked; keep(); };
function finished() { const n = stars(); show('over'); $('oText').textContent = `The bed is lumpy and the pillow is a brick, but it is your room. ${save.d === 1 ? 'One regret' : save.d + ' regrets'} on the way.`; $('oStars').textContent = n === ROOMS.length ? `You finished all ${n} rooms. You may keep the towel.` : `${n} of ${ROOMS.length} rooms finished. The skipped ones are still waiting.`; }

// ---------- the loop ----------
let last = 0, acc = 0;
function one() {
  steps++; squash *= .8; shakeV *= .86; if (shakeV < .2) shakeV = 0; for (const b of bits) { b.x += b.vx; b.y += b.vy; b.vy += b.g; b.r += b.vr; b.life--; } bits = bits.filter(b => b.life > 0);
  if (state === 'menu') { const d = S.e[S.id.door], t = steps % 520; d.x = t < 200 ? 880 : t < 260 ? 880 - (t - 200) * 1.6 : t < 460 ? 784 : 784 + (t - 460) * 1.6; d.legs = t > 190 && t < 530; d.gaze = -2.5; S.p.face = 1; return; }
  if (state !== 'play' && state !== 'over') return;
  const [x, j, raw] = input();
  if (after) { after++; if (S.p.dead) { if (after > 75 || after > 14 && raw && !one.was) { enter(room, false); $('skip').hidden = tries < 8 || room === LAST; } } else if (after === 26) through(() => room === LAST ? finished() : enter(room + 1)); one.was = raw; if (after > 1 || state !== 'play') { S.e.forEach(e => { e.ox = e.x; e.oy = e.y; }); return; } }
  one.was = raw; if (state !== 'play' || wipeTo) return;
  for (const e of S.e) { e.ox = e.x; e.oy = e.y; } S.p.ox = S.p.x; S.p.oy = S.p.y; Sim.step(S, x, j); events(); if (S.t === (tries >= 5 ? 240 : 50)) hush();
}
function wipes(dt) {
  if (!wipe && !wipeTo) return; if (wipeTo) { wipe = Math.min(1, wipe + dt * 4.5); if (wipe === 1) { const f = wipeTo; wipeTo = null; f(); } } else wipe = Math.max(0, wipe - dt * 3.6);
  const k = wipe * wipe * (3 - 2 * wipe), w = vw / 2 * k; for (const s of [0, 1]) { const x = s ? vw - w : w - vw / 2; ctx.fillStyle = '#c08a34'; ctx.fillRect(x, 0, vw / 2, vh); ctx.fillStyle = '#e8b04a'; for (let i = 0; i < 4; i++) ctx.fillRect(x + vw / 8 * i + vw / 40, 20, vw / 13, vh - 40); ctx.fillStyle = View.INK; ctx.fillRect(s ? x : x + vw / 2 - 4, 0, 4, vh); }
}
function draw(k, dt) {
  paintBack(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = View.INK; ctx.fillRect(0, 0, vw, vh);
  if (state !== 'menu') { const goal = Math.max(0, Math.min(W - camW, S.p.x + 13 + S.p.face * camW * .1 - camW / 2)); camX += (goal - camX) * Math.min(1, dt * 6); } else camX = Math.max(0, W - camW);
  const q = save.calm ? 0 : shakeV, sx = (Math.random() - .5) * q, sy = (Math.random() - .5) * q; ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, Math.min(vw, W * scale), H * scale); ctx.clip(); ctx.translate(ox + sx - camX * scale, oy + sy); ctx.drawImage(back, 0, 0, W * scale, H * scale); ctx.scale(scale, scale);
  View.frame(ctx, S, { k, t: steps, bits, squash, cam: { x: camX, w: camW }, gone: after > 10 }); ctx.restore();
  ctx.fillStyle = View.BRASS; if (ox > 0) { ctx.fillRect(ox - 4, oy, 4, H * scale); ctx.fillRect(ox + W * scale, oy, 4, H * scale); } if (oy > 0) ctx.fillRect(ox, oy - 4, Math.min(vw, W * scale), 4); if (vh - oy - H * scale > 1) ctx.fillRect(ox, oy + H * scale, Math.min(vw, W * scale), 4);
  wipes(dt);
}
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; acc += dt * 60; while (acc >= 1) { acc--; one(); } draw(acc, dt); music(); }
show('menu'); if (document.fonts) document.fonts.ready.then(() => { backFor = ''; }); Promise.all(['20px Limelight', '12px Jost'].map(f => document.fonts.load(f))).then(() => { backFor = ''; }).catch(() => {});
window.__hotel = { get s() { return S; }, get state() { return state; }, get room() { return room; }, get after() { return after; }, save, enter, show, play };
requestAnimationFrame(loop);
