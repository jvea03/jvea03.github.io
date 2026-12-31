'use strict';
// Gumboot Commandos: menus, keyboard, touch and controllers, sound, the save and the loop. The rules are in sim.js.
const $ = id => document.getElementById(id), KEY = 'gumboot-commandos-1', M = Sim.LEVELS, canvas = $('view'), ctx = canvas.getContext('2d', { alpha: false });
let save = {}; try { save = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
save = { vol: .7, mus: .45, big: 1, diff: 1, hero: 'duck', calm: matchMedia('(prefers-reduced-motion:reduce)').matches, ...save }; for (const k of ['st', 'hi']) if (!Array.isArray(save[k])) save[k] = [];   // st: stars of each mission, 1 finished + 2 three captives + 4 all captives + 8 gumboot + 16 no life lost
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} }, count = b => [1, 2, 4, 8, 16].filter(k => b & k).length, open = i => i === 0 || !!(save.st[i - 1] & 1), nextUp = () => { for (let i = 0; i < 6; i++) if (!(save.st[i] & 1)) return i; return 0; };
const GOALS = ['Mission finished', '3 captives freed', 'All 5 captives freed', 'Golden gumboot found', 'No life lost'];

// ---------- sound ----------
let ac, out, band, noise, step = 0, next = 0, tune = null;
function wake() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const X = window.AudioContext || window.webkitAudioContext; if (!X) return;
  ac = new X(); out = ac.createGain(); band = ac.createGain(); const lim = ac.createDynamicsCompressor(); out.connect(lim); band.connect(lim); lim.connect(ac.destination); level();
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
const level = () => { if (ac) { out.gain.value = save.vol * .5; band.gain.value = save.mus * .24; } };
function tone(f, to, len, type = 'square', v = .3, wait = 0, dest = out) { if (!ac) return; const t = wait > 100 ? wait - 100 : ac.currentTime + wait, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(a).connect(dest); o.start(t); o.stop(t + len); }
function hiss(f, len, v = .4, wait = 0, type = 'lowpass', dest = out) { if (!ac) return; const t = wait > 100 ? wait - 100 : ac.currentTime + wait, s = ac.createBufferSource(), q = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = noise; q.type = type; q.frequency.value = f; a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(q).connect(a).connect(dest); s.start(t, Math.random()); s.stop(t + len); }
const run = (list, type = 'square', v = .2, gap = .08, len = .13) => list.forEach((f, i) => tone(f, f, len, type, v, i * gap));
const SFX = {
  shot: e => { const k = e.gun; if (k === 'P') { hiss(2600, .09, .75); hiss(600, .16, .55); tone(210, 55, .1, 'triangle', .6); } else if (k === 'H') { hiss(1900, .08, .8); hiss(480, .11, .6); tone(170, 50, .07, 'triangle', .6); } else if (k === 'S') { hiss(1500, .16, 1); hiss(380, .42, 1.3); tone(120, 30, .3, 'triangle', 1); hiss(2600, .05, .3, .26, 'bandpass'); hiss(2000, .05, .3, .36, 'bandpass'); } else if (k === 'R') { hiss(900, .5, .9); hiss(3200, .4, .3, .05, 'highpass'); tone(130, 50, .25, 'triangle', .7); } else { hiss(800, .34, .7); hiss(300, .3, .5); } },
  boom: e => { const b = e.r > 42 ? 1 : .6; hiss(260, 1.1 * b + .2, 1.3 * b); hiss(1400, .14, .7 * b); tone(120, 28, .42 * b + .1, 'triangle', .9 * b); }, bossdown: () => { for (let i = 0; i < 6; i++) { hiss(360, .6, .9, i * .2); tone(110, 26, .5, 'triangle', .8, i * .2); } }, ko: () => { tone(520, 130, .2, 'square', .12); }, kick: () => { hiss(500, .1, .8); tone(180, 60, .12, 'triangle', .8); tone(600, 1200, .1, 'square', .1, .04); },
  jump: () => tone(240, 470, .11, 'square', .1), toss: () => tone(380, 620, .1, 'triangle', .2), cannon: () => { hiss(500, .22, .8); tone(140, 45, .2, 'triangle', .7); }, pop1: () => { hiss(1500, .08, .4); tone(190, 70, .07, 'triangle', .3); }, fizz: () => hiss(2600, .4, .22, 0, 'highpass'), tick: () => hiss(3600, .03, .12, 0, 'highpass'), ting: () => tone(1900, 1500, .09, 'triangle', .2), crack: () => hiss(1300, .14, .5), clang: () => { tone(300, 180, .2, 'square', .2); hiss(1800, .08, .4); },
  ouch: () => { tone(620, 210, .24, 'sawtooth', .2); hiss(700, .1, .5); }, fall: () => run([392, 330, 262, 196], 'triangle', .3, .11, .16), got: e => run(e.item === '$' ? [988, 1319] : [523, 784, 1047], 'square', .15, .06), thanks: () => run([659, 784, 988], 'triangle', .28, .07), boot: () => run([523, 659, 784, 1047, 1319, 1568], 'square', .18, .09, .2), check: () => run([523, 784], 'triangle', .25, .1), board: () => run([196, 262, 330, 392], 'square', .16, .06), unboard: () => run([392, 262], 'square', .14, .06), empty: () => tone(150, 110, .08, 'square', .16),
  splash: () => hiss(1000, .3, .45), slash: () => hiss(2600, .12, .3, 0, 'bandpass'), huh: () => run([880, 1175], 'square', .1, .05, .07), tell: () => tone(1480, 1480, .06, 'triangle', .22), thud: () => { hiss(200, .35, 1.2); tone(80, 28, .34, 'triangle', 1); }, boing: () => tone(120, 520, .28, 'triangle', .5), blub: () => tone(220, 480, .1, 'sine', .4), lash: () => { hiss(1800, .12, .5); tone(700, 200, .14, 'square', .16); }, rev: () => { tone(60, 190, 1.1, 'sawtooth', .28); hiss(500, .9, .3); }, zap: () => { tone(1400, 300, 1, 'sawtooth', .12); }, rage: () => { tone(90, 240, .9, 'sawtooth', .4); hiss(400, .8, .6); },
  boss: () => { for (let i = 0; i < 4; i++) tone(i % 2 ? 392 : 523, i % 2 ? 392 : 523, .22, 'sawtooth', .2, i * .26); }, go: () => run([659, 880, 659, 880], 'square', .14, .09), pop: () => tone(900, 1500, .06, 'sine', .3), drop: () => tone(900, 300, .4, 'triangle', .1), door: () => hiss(600, .14, .4), click: () => tone(600, 800, .05, 'square', .14),
};
// A small brass band: steps of a scale, eight to a bar, over a root that moves each bar.
const TUNES = { beach: [132, 43, [0, 2, 3, 5, 7, 8, 10], '4.424.7.6.545.2.4.424.7.9.7654..', '0033 0044'], swamp: [128, 45, [0, 2, 3, 5, 7, 9, 10], '0..2.0.4..3.2.0.0..2.0.6..5.4.2.', '0033 5544'], train: [168, 50, [0, 2, 3, 5, 7, 8, 10], '7.7675457.7679..7.7675454.3.2.1.', '0055 3344'], canyon: [140, 43, [0, 2, 3, 5, 7, 8, 11], '4..4567.7.6.5.4.4..45678..7.6.5.', '0066 5544'], docks: [146, 46, [0, 2, 3, 5, 7, 9, 10], '0.4.3.4.0.4.5.4.7.6.4.3.4...2.1.', '0033 6644'], fort: [160, 41, [0, 2, 3, 5, 7, 8, 11], '7.4.7.8.9.8.7.6.5.7.5.4.3.2.4.6.', '0055 3344'], boss: [176, 40, [0, 1, 4, 5, 7, 8, 10], '0010402050407060707064504020101.', '0011 0044'], win: [150, 48, [0, 2, 4, 5, 7, 9, 11], '0.2.4.7.7.9.7...4.7.9.b.b.......', '0033 4400'] };
function band1() {
  if (!ac || !tune || ac.state !== 'running') return; const [bpm, root, scale, lead, bass] = TUNES[tune], len = 60 / bpm / 2, b = bass.replace(' ', ''); if (next < ac.currentTime) next = ac.currentTime + .05;
  const hz = (d, o) => 440 * 2 ** ((root + o * 12 + scale[(d % 7 + 7) % 7] + 12 * Math.floor(d / 7) - 69) / 12);
  while (next < ac.currentTime + .16) { const at = next + 100, s = step % 32, bar = Math.floor(step / 8) % 8, r = +b[bar], c = lead[s], verse = Math.floor(step / 64) % 4; tone(hz(r, s % 2 ? 0 : -0), hz(r, 0), len * .9, 'triangle', s % 4 === 2 ? .4 : .8, at, band); if (s % 2 === 0) { tone(hz(r + 2, 1), hz(r + 2, 1), len * .5, 'square', .07, at + len, band); tone(hz(r + 4, 1), hz(r + 4, 1), len * .5, 'square', .07, at + len, band); } if (c !== '.' && verse !== 3) { const d = parseInt(c, 16), f = hz(d, 2); tone(f, f, len * 1.5, 'square', .2, at, band); tone(f * 1.004, f * 1.004, len * 1.5, 'sawtooth', .07, at, band); } if (s % 4 === 0) tone(140, 40, .1, 'triangle', 1.2, at, band); if (s % 4 === 2) hiss(1800, .1, .6, at, 'highpass', band); else hiss(6000, .03, .22, at, 'highpass', band); if (s > 28) hiss(1800, .06, .5, at + len / 2, 'highpass', band); next += len; step++; }
}
const play = k => { if (tune !== k) { tune = k; step = 0; if (ac) next = ac.currentTime + .1; } };

// ---------- controls ----------
const held = new Set(), touch = {}, KEYS1 = [{ l: ['ArrowLeft', 'KeyA'], r: ['ArrowRight', 'KeyD'], u: ['ArrowUp', 'KeyW'], d: ['ArrowDown', 'KeyS'], fire: ['KeyZ', 'KeyJ'], jump: ['KeyX', 'KeyK', 'Space'], bomb: ['KeyC', 'KeyL'] }],
  KEYS2 = [{ l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'], fire: ['KeyF'], jump: ['KeyG', 'Space'], bomb: ['KeyH'] }, { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], fire: ['Comma', 'KeyK'], jump: ['Period', 'KeyL'], bomb: ['Slash', 'Semicolon'] }];
let padWas = [], fingers = matchMedia('(pointer:coarse)').matches; const look = () => { document.body.classList.toggle('touch', fingers); $('touch').hidden = !(fingers && mode === 'play'); };
const pads = () => { try { return [...navigator.getGamepads()].filter(p => p && p.connected && p.buttons.length > 3); } catch { return []; } };
function readPad(p) { const b = i => !!p.buttons[i]?.pressed, x = p.axes[0] || 0, y = p.axes[1] || 0; return { l: b(14) || x < -.4, r: b(15) || x > .4, u: b(12) || y < -.5, d: b(13) || y > .5, jump: b(0), fire: b(2) || b(7), bomb: b(1) || b(3) || b(5), start: b(9) }; }
function inputs() {
  const two = G.players.length > 1, list = (two ? KEYS2 : KEYS1).map(K => { const o = {}; for (const k in K) o[k] = K[k].some(c => held.has(c)); return o; }), ps = pads();
  for (const k in touch) if (touch[k]) list[0][k] = true; ps.forEach((p, i) => { const who = two ? (ps.length > 1 ? i : 1) : 0; if (list[who]) for (const [k, v] of Object.entries(readPad(p))) if (v) list[who][k] = true; }); for (const o of list) if (o.l && o.r) o.l = o.r = false; return list;
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; wake(); if (fingers) { fingers = false; look(); }
  if (e.code === 'Escape' || (e.code === 'KeyP' && mode === 'play')) { if (!e.repeat) mode === 'play' ? pause() : mode === 'pause' ? resume() : $('list').hidden || shut('list'); return; }
  if (mode === 'play') { held.add(e.code); if (/^(Arrow|Space|Slash|Period|Comma)/.test(e.code)) e.preventDefault(); }
});
addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', () => { held.clear(); for (const k in touch) touch[k] = false; pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); if (ac) ac.suspend(); } else if (ac) ac.resume(); });
addEventListener('pointerdown', e => { wake(); const f = e.pointerType === 'touch'; if (f !== fingers && (f || e.pointerType === 'mouse')) { fingers = f; look(); size(); } }, true); addEventListener('contextmenu', e => e.preventDefault());
// the pad: a thumb anywhere on it points one of eight ways
const dpad = $('dpad'); let thumb = null;
function steer(e) { const r = dpad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5, far = Math.hypot(x, y) > .1; touch.l = far && x < -.12; touch.r = far && x > .12; touch.u = far && y < -.2 && -y > Math.abs(x) * .6; touch.d = far && y > .2 && y > Math.abs(x) * .6; for (const k of 'lrud') dpad.classList.toggle(k, !!touch[k]); }
dpad.addEventListener('pointerdown', e => { e.preventDefault(); thumb = e.pointerId; dpad.setPointerCapture(thumb); steer(e); }); dpad.addEventListener('pointermove', e => { if (e.pointerId === thumb) steer(e); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) dpad.addEventListener(t, e => { if (e.pointerId === thumb) { thumb = null; for (const k of 'lrud') { touch[k] = false; dpad.classList.remove(k); } } });
for (const b of document.querySelectorAll('.key')) { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); touch[k] = true; b.classList.add('held'); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { touch[k] = false; b.classList.remove('held'); }); }

// ---------- playing ----------
let mode = 'title', G, mi = 0, duo = false, tries = 0, slow = 0, tipNow = '';
const heroes = () => duo ? ['duck', 'hog'] : [save.hero];
function begin(i, two = duo) { duo = two; mi = i; tries = 0; G = Sim.start(i, { heroes: heroes(), diff: save.diff, vw }); enter(); banner(`Mission ${i + 1}`, M[i].name); }
function again() { tries++; G = Sim.start(mi, { heroes: heroes(), diff: save.diff, vw, from: G.check || 0, freed: G.freed, boot: G.boot, lost: G.lost, tries, frames: G.frames }); enter(); }
function enter() { View.reset(); held.clear(); slow = 0; tipNow = ''; $('coach').hidden = true; mode = 'play'; for (const id of ['menu', 'list', 'pause', 'over']) $(id).hidden = true; $('hud').hidden = false; $('hud').classList.toggle('duo', duo); hud(true); look(); size(); document.activeElement?.blur(); }
let bannerT = 0; function banner(a, b) { $('bTop').textContent = a; $('bName').textContent = b; const el = $('banner'); el.hidden = true; void el.offsetWidth; el.hidden = false; clearTimeout(bannerT); bannerT = setTimeout(() => { el.hidden = true; }, 2600); }
function title() { mode = 'title'; duo = false; mi = nextUp(); demo(); for (const id of ['hud', 'list', 'pause', 'over', 'touch']) $(id).hidden = true; $('menu').hidden = false; labels(); play('beach'); look(); size(); $('go').focus({ preventScroll: true }); }
function demo() { View.reset(); G = Sim.start(mi, { heroes: ['duck', 'hog'], ghost: true, vw, from: 0 }); G.demo = 0; G.players[1].x += 14; }
function pause() { if (mode !== 'play' || G.won) return; mode = 'pause'; $('pause').hidden = false; look(); $('resume').focus(); } function resume() { if (mode !== 'pause') return; $('pause').hidden = true; mode = 'play'; held.clear(); look(); document.activeElement?.blur(); }
const STAR = on => `<svg class="star${on ? ' on' : ''}" viewBox="0 0 11 11" shape-rendering="crispEdges" aria-hidden="true"><path d="M5 0h1v2h1v2h4v1h-1v1h-1v1h-1v1h1v3h-1v-1h-1v-1h-3v1h-1v1h-1v-3h1v-1h-1v-1h-1v-1h-1v-1h4v-2h1z"/></svg>`;
function lose() {
  mode = 'over'; look(); play(null); $('oHead').textContent = 'Out of lives'; $('oText').textContent = G.boss ? `${G.M.bossName} is dented. Go back in with an M249 and more grenades.` : 'Go again from the last checkpoint, with an M249 and more grenades.'; $('oList').innerHTML = ''; $('next').textContent = 'Keep going'; $('next').onclick = again; $('again').textContent = 'Restart mission'; $('again').onclick = () => begin(mi); $('over').hidden = false; $('next').focus();
}
function win() {
  mode = 'over'; look(); const got = Sim.stars(G), had = save.st[mi] | 0, pts = G.players.reduce((n, p) => n + p.score, 0), best = save.hi[mi] | 0; save.st[mi] = had | got; save.hi[mi] = Math.max(best, pts); keep();
  $('oHead').textContent = mi === 5 ? 'Puddleton is saved!' : 'Mission complete!'; $('oText').textContent = `${pts.toLocaleString('en')} points${pts > best && best ? ', your best yet' : ''}. Time ${Math.floor(G.frames / 3600)}:${String(Math.floor(G.frames / 60) % 60).padStart(2, '0')}.${mi === 5 ? ' General Bristle hops home in his socks.' : ''}`;
  $('oList').innerHTML = GOALS.map((s, i) => `<li class="${got >> i & 1 ? 'on' : ''}">${STAR((had | got) >> i & 1)}<span>${s}${i === 1 || i === 2 ? ` <small>${G.freed.size} of 5</small>` : ''}</span>${(got & ~had) >> i & 1 ? '<b>New</b>' : ''}</li>`).join('');
  $('next').textContent = mi < 5 ? 'Next mission' : 'Pick a mission'; $('next').onclick = mi < 5 ? () => begin(mi + 1) : () => { title(); show(); }; $('again').textContent = 'Play again'; $('again').onclick = () => begin(mi); $('over').hidden = false; $('next').focus();
}
const HEART = '<svg viewBox="0 0 9 8" shape-rendering="crispEdges"><path d="M1 0h2v1h1v1h1V1h1V0h2v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1z"/></svg>';
let shown = '';
function hud(force) {
  const s = G.players.map(p => { const max = Sim.DIFF[G.diff].hearts; return `<div class="p p${p.i}${p.out ? ' out' : ''}"><div class="row1"><b class="sc">${String(p.score).padStart(6, '0')}</b><span class="lv">${duo ? `P${p.i + 1} ` : ''}Lives ${Math.max(0, p.lives)}</span></div><div class="hearts" aria-label="${p.hearts} hearts">${Array.from({ length: max }, (_, i) => `<i class="${i < p.hearts ? 'on' : ''}">${HEART}</i>`).join('')}</div><div class="arms"><span class="g g${p.gun}">${p.tub ? 'Browning M2' : Sim.GUNS[p.gun].name}${p.gun === 'P' || p.tub ? '' : ` <b>${p.ammo}</b>`}</span><span class="g">Grenades <b>${p.bombs}</b></span></div></div>`; }).join('') + `<div id="found"><span>Captives <b>${G.freed.size}/5</b></span>${G.boot ? '<span class="gold">Gumboot found</span>' : ''}</div>`;
  if (s !== shown || force) { shown = s; $('stats').innerHTML = s; } const b = G.boss; $('boss').hidden = !b || b.hp <= 0; if (b) { $('bWho').textContent = G.M.bossName; $('bLife').style.transform = `scaleX(${Math.max(0, b.hp / b.max)})`; }
}
const TIPS = { move: ['Run with <b>← →</b>. Jump with <b>X</b>.', 'Slide your left thumb to run. Tap <b>Jump</b>.'], fire: ['<b>Z</b> fires. Hold it or tap it. Right up close, it kicks.', '<b>Fire</b> shoots. Right up close, it kicks.'], jump: ['Hold <b>↓</b> to duck under their shots.', 'Slide down to duck under their shots.'], bomb: ['<b>C</b> throws a grenade. Good against sandbags.', '<b>Frag</b> throws a grenade. Good against sandbags.'], up: ['Hold <b>↑</b> to shoot up. In the air, <b>↓</b> shoots down.', 'Slide up to shoot up. In the air, slide down to shoot down.'], tub: ['Touch the tub to climb in. <b>↓</b> and <b>X</b> together jumps out.', 'Touch the tub to climb in. Slide down and tap <b>Jump</b> to get out.'], kick: ['Machetes coming! Kick them first: stand close and press <b>Z</b>.', 'Machetes coming! Kick them first: get close and tap <b>Fire</b>.'] };
function coach() { let k = ''; if (!duo && !G.boss && !G.lock) for (const [x, id] of G.M.tips) if (G.players[0].x > x && G.players[0].x < x + 260) k = id; if (duo && mi === 0 && G.t < 700) k = 'duo'; if (k !== tipNow) { tipNow = k; const el = $('coach'); el.hidden = !k; if (k) el.innerHTML = k === 'duo' ? 'Player 1: <b>W A S D</b>, <b>F</b> fire, <b>G</b> jump, <b>H</b> grenade. Player 2: <b>arrows</b>, <b>K</b> fire, <b>L</b> jump, <b>;</b> grenade. Controllers work too.' : TIPS[k][fingers ? 1 : 0]; } }

// ---------- menus ----------
function labels() { const n = nextUp(), fresh = !save.st.some(Boolean); $('go').textContent = fresh ? 'Start mission 1' : save.st.length >= 6 && save.st.every(b => b & 1) ? 'Play mission 1' : `Start mission ${n + 1}`; $('pick').hidden = fresh; $('total').textContent = fresh ? '' : `${save.st.reduce((a, b) => a + count(b | 0), 0)} of 30 stars`; for (const b of document.querySelectorAll('[data-diff]')) b.setAttribute('aria-pressed', +b.dataset.diff === save.diff); for (const b of document.querySelectorAll('[data-hero]')) b.setAttribute('aria-pressed', b.dataset.hero === save.hero); }
let listDuo = false;
function show(two = false) { listDuo = two; $('lHead').textContent = two ? 'Two players: pick a mission' : 'Pick a mission'; $('cards').innerHTML = M.map((m, i) => `<button class="mission" data-i="${i}" ${open(i) ? '' : 'disabled'}><canvas width="150" height="84" data-t="${m.theme}"></canvas><span class="mn">${i + 1}. ${m.name}</span><span class="ms">${open(i) ? [0, 1, 2, 3, 4].map(k => STAR((save.st[i] | 0) >> k & 1)).join('') : 'Finish the mission before'}</span></button>`).join('');
  for (const c of $('cards').querySelectorAll('canvas')) { const i = +c.parentNode.dataset.i, g = c.getContext('2d'), t = c.dataset.t, b = document.createElement('canvas'); b.width = 300; b.height = 240; const q = b.getContext('2d'); Scenery.back(q, t, { x: 90, y: 0 }, 300, 0); g.imageSmoothingEnabled = false; g.drawImage(b, 60, 88, 150, 84, 0, 0, 150, 84); if (!open(i)) { g.fillStyle = '#1b1430b0'; g.fillRect(0, 0, 150, 84); } }
  $('list').hidden = false; ($('cards').querySelector('button:not(:disabled)') || $('close')).focus(); }
const shut = id => { $(id).hidden = true; $('go').focus({ preventScroll: true }); };
$('go').onclick = () => begin(save.st.length >= 6 && save.st.every(b => b & 1) ? 0 : nextUp(), false); $('duo').onclick = () => save.st[0] & 1 ? show(true) : begin(0, true); $('pick').onclick = () => show(); $('close').onclick = () => shut('list'); $('cards').onclick = e => { const b = e.target.closest('.mission'); if (b) begin(+b.dataset.i, listDuo); };
for (const b of document.querySelectorAll('[data-diff]')) b.onclick = () => { save.diff = +b.dataset.diff; keep(); labels(); }; for (const b of document.querySelectorAll('[data-hero]')) b.onclick = () => { save.hero = b.dataset.hero; keep(); labels(); };
$('tPause').onclick = pause; $('resume').onclick = resume; $('redo').onclick = () => begin(mi); $('quit').onclick = $('home').onclick = title; document.addEventListener('click', e => { if (e.target.closest('button')) SFX.click(); });
for (const k of ['vol', 'mus', 'big']) { $(k).value = save[k]; $(k).oninput = e => { save[k] = +e.target.value; keep(); level(); size(); }; } $('calm').checked = save.calm; View.calm = save.calm; $('calm').onchange = e => { save.calm = View.calm = e.target.checked; keep(); };

// ---------- the screen and the loop ----------
let vw = 426;
function size() {
  const W = innerWidth, Hh = innerHeight, tall = Hh > W * 1.05, r = Math.min(520, Math.max(360, tall ? 360 : Math.round(240 * W / Hh))), k = Math.min(W / r, (tall ? Hh * .62 : Hh) / 240), w = Math.round(r * k), h = Math.round(240 * k), st = $('stage').style; vw = r; if (G) G.vw = r;
  document.body.classList.toggle('tall', tall); st.width = w + 'px'; st.height = h + 'px'; st.left = Math.round((W - w) / 2) + 'px'; st.top = (tall ? 0 : Math.round((Hh - h) / 2)) + 'px'; const z = Math.max(1, Math.min(6, Math.ceil(k * Math.min(devicePixelRatio || 1, 2) - .05))); if (canvas.width !== r * z) { canvas.width = r * z; canvas.height = 240 * z; } $('touch').style.setProperty('--big', save.big); $('touch').style.setProperty('--under', tall ? h + 'px' : '0px');
}
addEventListener('resize', size);
function paint() { const b = View.draw(G, vw); ctx.imageSmoothingEnabled = false; ctx.drawImage(b, 0, 0, canvas.width, canvas.height); }
// On the title screen the two of them play by themselves.
function autopilot() { return G.players.map(p => { const x = p.x + 16, hole = Sim.ground(G, x) === Sim.PIT || Sim.ground(G, x) < p.y - 9 || G.props.some(o => o.solid && o.x > p.x && o.x - p.x < 36), near = G.foes.some(f => f.on && f.x > p.x && f.x - p.x < 190), up = G.foes.some(f => f.on && Math.abs(f.x - p.x) < 30 && f.y < p.y - 40); return { r: !near || G.t % 90 < 50, u: up, fire: (near || up) && G.t % 12 < 6, jump: hole || p.vy < 0 || (p.i && G.t % 170 < 14), bomb: near && G.t % 200 === p.i * 60 }; }); }
function tick() {
  if (mode === 'title') { Sim.step(G, autopilot()); View.events(G); View.tick(); if (++G.demo > 2400 || G.boss) { mi = (mi + 1) % 6; demo(); } return; }
  if (mode === 'play') { Sim.step(G, inputs()); const once = new Set(); for (const e of G.ev) { if (e.k === 'over') return lose(); if (e.k === 'boss') banner('Watch out!', G.M.bossName); if (e.k === 'bossdown') { slow = 70; play(null); } if (!once.has(e.k) && SFX[e.k]) { once.add(e.k); SFX[e.k](e); } } View.events(G); play(G.won ? (G.won > 60 ? 'win' : null) : G.boss ? 'boss' : G.M.theme); if (G.won > 230) return win(); coach(); }
  if (mode !== 'pause') View.tick();
}
let last = 0, owed = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(100, now - last); last = now; band1();
  const p = pads(); p.forEach((q, i) => { const r = readPad(q), w = padWas[i] || {}; if (r.start && !w.start) mode === 'play' ? pause() : mode === 'pause' && resume(); if (mode !== 'play') { const all = [...document.querySelectorAll('button')].filter(b => b.offsetParent && !b.disabled && b.closest(!$('list').hidden ? '#list' : mode === 'pause' ? '#pause' : mode === 'over' ? '#over' : '#menu')), n = all.indexOf(document.activeElement); if ((r.d && !w.d) || (r.r && !w.r)) all[(n + 1) % all.length]?.focus(); if ((r.u && !w.u) || (r.l && !w.l)) all[(n - 1 + all.length) % all.length]?.focus(); if (r.jump && !w.jump) { wake(); document.activeElement?.click?.(); } } padWas[i] = r; });
  owed = Math.min(owed + dt * (slow ? .35 : 1), 67); while (owed >= 16.6) { owed -= 16.667; if (slow) slow--; tick(); } if (mode === 'pause' && !G) return; paint(); if (mode === 'play') hud();
}
for (const [id, h] of [['pDuck', 'duck'], ['pHog', 'hog']]) { const s = Art.hero({ hero: h, on: true, vx: 0, walk: 0, aim: 'f', shot: 0, toss: 0, kick: 0, gun: 'P' }), c = $(id); c.getContext('2d').drawImage(s.c, -13, -18); }
size(); title(); requestAnimationFrame(frame);
