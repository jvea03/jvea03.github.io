// Holdout Highway: the save, the base, controls, sound and the loop.
const $ = id => document.getElementById(id);
const { HEROES, BUILDINGS, ZONES, GUNS, STAGES, MAXLV } = HH;

// ---------- save: the arcade reads `s` (stages cleared) ----------
const KEY = 'holdout-highway-1';
const fresh = () => ({ s: 0, scrap: 0, b: { hq: 1, barracks: 1, armory: 1, range: 1, clinic: 1, yard: 1 }, h: { mags: 1 }, team: ['mags'], far: 0, mute: false, music: true, t: Date.now() });
let save = fresh(); try { const o = JSON.parse(localStorage.getItem(KEY)) || {}; Object.assign(save, o, { b: { ...save.b, ...o.b }, h: { ...save.h, ...o.h } }); } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const fmt = n => n >= 1e5 ? (n / 1000).toFixed(n < 1e6 ? 1 : 0) + 'k' : Math.floor(n).toLocaleString('en-US');
const waiting = () => Math.floor(HH.yardRate(save.b.yard) * Math.max(0, Math.min(480, (Date.now() - save.t) / 6e4)));

// ---------- sound: everything is made on the spot ----------
let ac = null, out, song, noise, lastShot = 0;
const wake = () => {
  if (ac) { if (ac.state !== 'running' && !document.hidden) ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const c = ac.createDynamicsCompressor(); c.connect(ac.destination); out = ac.createGain(); out.gain.value = save.mute ? 0 : .5; out.connect(c); song = ac.createGain(); song.gain.value = .3; song.connect(out);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; beat.t = ac.currentTime + .1;
};
const tone = (f, len, v = .3, type = 'square', to = f, at = 0, bus = out) => { if (!ac || save.mute) return; const t = (at || ac.currentTime), o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len); };
const hiss = (len, v, f, type = 'bandpass', at = 0, bus = out) => { if (!ac || save.mute) return; const t = at || ac.currentTime, s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(q).connect(g).connect(bus); s.start(t, Math.random() * .5); s.stop(t + len); };
const tune = (a, v = .22, gap = .09, type = 'triangle') => { if (ac) a.forEach((f, k) => tone(f, .22, v, type, f, ac.currentTime + k * gap)); };
const beat = { t: 0, k: 0 };
const music = () => {                                                      // a small marching loop, faster on the road
  if (!ac || ac.state !== 'running' || save.mute || !save.music) { if (ac) beat.t = ac.currentTime + .1; return; }
  const war = state === 'run', len = war ? .125 : .17, root = [110, 110, 87.3, 98]; if (beat.t < ac.currentTime - .5) beat.t = ac.currentTime + .05;
  while (beat.t < ac.currentTime + .2) {
    const k = beat.k++, s = k % 16, r = root[Math.floor(k / 16) % 4], t = beat.t; beat.t += len;
    if (war ? s % 4 === 0 : s % 8 === 0) tone(120, .16, .8, 'sine', 42, t, song); if (s % 8 === 4) hiss(.12, .45, 1900, 'bandpass', t, song); if (war && s % 2) hiss(.03, .14, 7000, 'highpass', t, song);
    if ([0, 3, 6, 8, 11, 14].includes(s)) tone(r, len * 1.6, .32, 'triangle', r, t, song);
    const lead = [0, -1, 7, -1, 12, -1, 10, 7, -1, 3, -1, 5, 7, -1, -1, -1][s]; if (lead >= 0 && (war || k % 32 < 16)) tone(r * 4 * 2 ** (lead / 12), len * 1.3, .085, 'square', r * 4 * 2 ** (lead / 12), t, song);
  }
};
let pops = 0;
const hear = e => {
  const now = performance.now();
  if (e.k === 'fire') { if (now - lastShot > 85) { lastShot = now; if (e.tier === 5) hiss(.25, .22, 500, 'lowpass'); else hiss(.05, .1, 1500 + e.tier * 250); } }
  if (e.k === 'pop' && pops++ < 2) tone(300 + Math.random() * 180, .09, .11, 'sine', 110);
  if (e.k === 'gate') e.by >= 0 ? tune([523, 659, 784]) : tune([300, 220], .25, .1, 'sawtooth');
  if (e.k === 'crack') { hiss(.25, .4, 900); tune([392, 523, 784, 1046], .2, .07); } if (e.k === 'crash') hiss(.4, .6, 350, 'lowpass');
  if (e.k === 'fall') tone(200, .15, .22, 'sawtooth', 80); if (e.k === 'warn') tone(880, .12, .14, 'square', 660);
  if (e.k === 'land' || e.k === 'boom' && e.big) { hiss(.4, .6, 260, 'lowpass'); tone(90, .3, .5, 'sine', 35); }
  if (e.k === 'boss') tune([110, 104, 98], .4, .22, 'sawtooth'); if (e.k === 'bossDown') { hiss(.9, .8, 400, 'lowpass'); tone(160, .8, .5, 'sine', 30); }
  if (e.k === 'skill') { tune([330, 494, 659], .2, .05, 'square'); if (e.id === 'otis') [0, .15, .3].forEach(d => tone(480, .28, .16, 'sawtooth', 400, ac ? ac.currentTime + d : 0)); }
  if (e.k === 'bolt') hiss(.35, .6, 3500, 'highpass');
};

// ---------- the base ----------
let state = 'camp', run = null, faces = {}, stage = 0, endless = false, zone = 0, tick = 0;
const next = () => Math.min(STAGES - 1, save.s);
const cost = id => HH.price(id, save.b[id]);
const capped = id => save.b[id] >= MAXLV ? 'Fully upgraded' : id !== 'hq' && save.b[id] >= save.b.hq ? `Needs command post level ${save.b.hq + 1}` : '';
function camp() {
  state = 'camp'; run = null; for (const i of ['hud', 'over', 'sheetV']) $(i).hidden = true; $('camp').hidden = false; for (const id in HEROES) if (HEROES[id].at <= save.s && !save.h[id]) save.h[id] = 1;
  while (save.team.length < 2) { const h = Object.keys(save.h).find(k => !save.team.includes(k)); if (!h) break; save.team.push(h); }
  View.base(save.b, save.team); signs(); keep();
}
function signs() {
  $('scrap').textContent = fmt(save.scrap); const i = next(), all = save.s >= STAGES;
  $('fight').innerHTML = `${all ? 'Replay stage' : 'Stage'} ${i + 1}<small>${ZONES[Math.floor(i / 5)]}${i % 5 === 4 ? ': boss' : ''}</small>`;
  $('heroB').className = Object.keys(save.h).some(h => save.h[h] < MAXLV && save.team.includes(h) && HH.heroPrice(save.h[h]) <= save.scrap) ? 'alt up' : 'alt';
  const t = $('tags'); if (!t.children.length) for (const id in BUILDINGS) { const b = document.createElement('button'); b.dataset.id = id; b.onclick = () => tapB(id); t.append(b); }
  const w = waiting();
  for (const b of t.children) { const id = b.dataset.id, pay = id === 'yard' && w >= Math.min(20, HH.yardRate(save.b.yard) * 2), up = !capped(id) && cost(id) <= save.scrap; b.className = pay ? 'pay' : up ? 'up' : ''; const h = pay ? `<span class="sc">Collect ${fmt(w)}</span>` : `${BUILDINGS[id].n}<i>${save.b[id]}</i>`; if (b.was !== h) b.innerHTML = b.was = h; b.setAttribute('aria-label', pay ? `Collect ${w} scrap` : `${BUILDINGS[id].n}, level ${save.b[id]}${up ? ', can be upgraded' : ''}`); }
}
function tapB(id) { wake(); if (id === 'yard' && $('tags').querySelector('[data-id=yard]').className === 'pay') { save.scrap += waiting(); save.t = Date.now(); tune([659, 784, 1046], .2, .06); keep(); signs(); return; } build(id); }
let opener = null;
function sheet(html) { const S = $('sheet'); if ($('sheetV').hidden) opener = document.activeElement; S.innerHTML = html + '<button class="x" aria-label="Close" data-x>X</button>'; $('sheetV').hidden = false; S.scrollTop = 0; S.querySelector('[data-x]').onclick = shut; S.querySelector('[data-x]').focus({ preventScroll: true }); return S; }
function shut() { if (state === 'pause') return go(); $('sheetV').hidden = true; if (opener && opener.isConnected) opener.focus({ preventScroll: true }); }
function build(id) {
  const B = BUILDINGS[id], l = save.b[id], stop = capped(id), c = cost(id);
  const S = sheet(`<h2>${B.n}</h2><p>${B.d}</p><div class="now"><b>Level ${l}</b><span>${B.f(l)}</span>${l < MAXLV ? `<b class="nx">Level ${l + 1}</b><span class="nx">${B.f(l + 1)}</span>` : ''}</div>
    <div class="row"><button class="go" id="upB" ${stop || c > save.scrap ? 'disabled' : ''}>${stop || 'Upgrade for ' + fmt(c)}</button></div>${!stop && c > save.scrap ? `<p>You have ${fmt(save.scrap)} scrap. Missions pay the most, even the ones you lose.</p>` : ''}`);
  S.querySelector('#upB').onclick = () => { if (capped(id) || cost(id) > save.scrap) return; if (id === 'yard') { save.scrap += waiting(); save.t = Date.now(); } save.scrap -= cost(id); save.b[id]++; keep(); View.base(save.b, save.team); signs(); tune([392, 523, 659, 784], .25, .07); hiss(.2, .3, 700); shut(); };
}
function heroes() {
  const S = sheet(`<h2>Heroes</h2><p>Take two with you. Each one shoots, and has a skill that charges on the road.</p><div id="roster">${Object.entries(HEROES).map(([id, h]) => {
    const l = save.h[id], inn = save.team.includes(id), c = HH.heroPrice(l || 1);
    return `<div class="hero ${l ? inn ? 'in' : '' : 'no'}"><img src="${faces[id]}" alt=""><div><strong>${l ? h.n : 'Clear stage ' + h.at}</strong><p>${l ? `${h.job}, level ${l}. ` : ''}<b>${h.skill}:</b> ${h.d}</p></div><div>${l ? `<button data-in="${id}" ${inn ? 'disabled' : ''}>${inn ? 'In the squad' : 'Take along'}</button>${l < MAXLV ? `<button class="lv" data-up="${id}" ${c > save.scrap ? 'disabled' : ''}><span class="sc">Level up for ${fmt(c)}</span></button>` : ''}` : ''}</div></div>`; }).join('')}</div>`);
  const again = () => { const y = S.scrollTop; keep(); signs(); heroes(); S.scrollTop = y; };
  S.querySelectorAll('[data-in]').forEach(b => b.onclick = () => { save.team.push(b.dataset.in); if (save.team.length > 2) save.team.shift(); tune([523, 659]); again(); });
  S.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const id = b.dataset.up, c = HH.heroPrice(save.h[id]); if (c > save.scrap) return; save.scrap -= c; save.h[id]++; tune([392, 523, 784]); again(); });
}
function stages() {
  const S = sheet(`<h2>Stages</h2><p>${save.s} of ${STAGES} cleared, worth ${save.s} arcade ${save.s === 1 ? 'star' : 'stars'}. Cleared stages pay half when you replay them.</p>${ZONES.map((z, k) => `<div class="zone">${z}</div><div class="five">${[0, 1, 2, 3, 4].map(j => { const i = k * 5 + j; return `<button data-s="${i}" aria-label="Stage ${i + 1}${i % 5 === 4 ? ', boss' : ''}" class="${i === save.s ? 'next' : ''}" ${i > save.s ? 'disabled' : ''}>${i + 1}</button>`; }).join('')}</div>`).join('')}`);
  S.querySelectorAll('[data-s]').forEach(b => b.onclick = () => start(+b.dataset.s));
}
const HELP = '<ul class="keys"><li><b>Phone or tablet:</b> drag anywhere to move. Tap a hero to use their skill.</li><li><b>Mouse:</b> the squad follows your pointer. Press 1 and 2 for skills.</li><li><b>Keyboard:</b> arrow keys or A and D to move, 1 and 2 for skills, P to pause.</li><li><b>Controller:</b> left stick to move, A and B for skills, Start to pause.</li></ul>';
const toggles = S => { const f = () => { S.querySelector('#snd').textContent = save.mute ? 'Turn sound on' : 'Turn sound off'; S.querySelector('#mus').textContent = save.music ? 'Turn music off' : 'Turn music on'; }; f(); S.querySelector('#snd').onclick = () => { save.mute = !save.mute; if (out) out.gain.value = save.mute ? 0 : .5; keep(); f(); }; S.querySelector('#mus').onclick = () => { save.music = !save.music; keep(); f(); }; };
function menu() {
  const S = sheet(`<h2>Menu</h2>${HELP}<div class="row"><button class="alt" id="snd"></button><button class="alt" id="mus"></button></div><div class="row"><button class="alt" id="arc">Back to the arcade</button><button class="alt" id="wipe">Start over</button></div>`);
  toggles(S); S.querySelector('#arc').onclick = () => location.href = '/games/';
  S.querySelector('#wipe').onclick = () => { const Q = sheet('<h2>Start over?</h2><p>This erases your base, heroes and stages in this browser. It cannot be undone.</p><div class="row"><button class="go" id="yes">Erase everything</button><button class="alt" id="no">Keep my game</button></div>'); Q.querySelector('#no').onclick = shut; Q.querySelector('#yes').onclick = () => { const { mute, music } = save; save = { ...fresh(), mute, music }; camp(); }; };
}
function longHaul() {
  if (save.s < 5) { sheet('<h2>Long haul</h2><p>One endless road. It opens when you beat Big Gus at stage 5.</p>'); return; }
  const S = sheet(`<h2>Long haul</h2><p>One road with no end. A boss blocks it every so often, and everything gets tougher the further you go. You keep the scrap you earn.</p>${save.far ? `<p><b>Your best: ${fmt(save.far)} m</b></p>` : ''}<div class="row"><button class="go" id="hit">Hit the road</button></div>`); S.querySelector('#hit').onclick = () => start(next(), true);
}

// ---------- a mission ----------
let told = {}, sayT = 0, wasN = 0, hurtT = 0, endT = 0;
function start(i, long = false) {
  wake(); stage = i; endless = long; zone = long ? Math.floor(Math.random() * Math.min(6, 1 + Math.floor(save.s / 5))) : Math.floor(i / 5);
  run = new HH.Run({ stage: i, endless: long, b: save.b, team: save.team.map(id => ({ id, lv: save.h[id] })), seed: long ? Math.random() * 1e9 | 0 : undefined });
  View.stage(run, zone); state = 'run'; told = {}; wasN = 0; endT = 0; keys.clear(); drag = null; $('pops').replaceChildren(); $('say').className = '';
  for (const k of ['camp', 'over', 'sheetV']) $(k).hidden = true; $('hud').hidden = false; $('boss').hidden = true; $('run').hidden = false; $('gotN').textContent = 0;
  $('place').textContent = long ? 'Long haul' : `Stage ${i + 1}: ${ZONES[zone]}`; $('prog').parentElement.hidden = long;
  $('skills').innerHTML = save.team.map((id, k) => `<button data-k="${k}" aria-label="${HEROES[id].skill}"><span><img src="${faces[id]}" alt=""><u></u></span>${HEROES[id].skill}</button>`).join('');
  for (const b of $('skills').children) { b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); wake(); use(+b.dataset.k); }; b.onclick = e => { if (!e.detail) use(+b.dataset.k); }; }
  if (document.activeElement) document.activeElement.blur();
  if (i === 0 && !long && !save.s) say('Drag to move', 'Your squad shoots on its own.', 4); else say(long ? 'Long haul' : `Stage ${i + 1}`, long ? 'How far can you get?' : ZONES[zone], 1.8);
}
const use = k => { if (state === 'run') run.skill(k); };
function say(a, b = '', t = 2.4) { $('say1').textContent = a; $('say2').textContent = b; $('say').className = 'on'; sayT = t; }
function float(x, d, s, c = '#fff') { const [a, b] = View.spot(x, 2, -d), p = document.createElement('div'); p.className = 'pop'; p.textContent = s; p.style.cssText = `left:${Math.max(40, Math.min(innerWidth - 40, a))}px;top:${b}px;color:${c}`; $('pops').append(p); setTimeout(() => p.remove(), 900); }
function news(e) {
  hear(e); View.event(e);
  if (e.k === 'gate') float(e.x, 0, e.by >= 0 ? '+' + e.by : '−' + -e.by, e.by >= 0 ? '#bfe4ff' : '#ff9d92');
  if (e.k === 'gain') float(run.x, 0, '+' + e.c, '#ffe27a');
  if (e.k === 'crack') float(e.x, e.d, e.what === 'gun' ? GUNS[run.tier].n : e.what === 'men' ? '+' + e.v : `+${fmt(e.v)} scrap`, '#ffe27a');
  if (e.k === 'boss') say(run.boss.name, run.boss.say, 3); if (e.k === 'fall') hurtT = .25;
  if (e.k === 'won' || e.k === 'lost') { endT = e.k === 'won' ? 2.4 : 1.5; if (e.k === 'won') { tune([523, 659, 784, 1046, 1318], .3, .13); say('Road clear'); } else tune([330, 262, 196, 131], .3, .16, 'sawtooth'); }
}
function teach() {                                                         // short tips, first stages only
  if (endless || save.s > 1) return; const g = run.gates.find(g => !g.used && g.d < 30), c = run.crates.find(c => c.d < 34), z = run.zones[0];
  if (g && !told.g && run.t > 3.5) { told.g = 1; say('Pick a gate', 'Shoot a gate to raise its number before you walk through.', 3.6); }
  else if (c && !told.c && !g) { told.c = 1; say('Break the crate', 'There is a better weapon inside. Do not run into it.', 3.6); }
  else if (z && !told.z) { told.z = 1; say('Leave the red area', 'Something heavy is about to land there.', 2.6); }
  else if (run.team[0] && run.team[0].t <= 0 && !told.s && run.foes.length > 5) { told.s = 1; say(`${HEROES[run.team[0].id].skill} is ready`, 'Tap your hero, or press 1.', 2.6); }
}
function finish() {
  state = 'over'; $('hud').hidden = true; const won = run.state === 'won', first = won && stage === save.s, before = new Set(Object.keys(save.h)), far = Math.floor(run.dist); let pay, note;
  if (endless) { pay = Math.round(HH.reward(Math.max(0, save.s - 1)) * Math.min(3, far / 700)); note = far > save.far ? save.far ? `A new best. You beat ${fmt(save.far)} m.` : 'Your first long haul is on the board.' : `Your best is ${fmt(save.far)} m.`; save.far = Math.max(save.far, far); }
  else { pay = Math.round(HH.reward(stage) * (won ? stage < save.s ? .5 : 1 : .4 * Math.min(1, run.dist / run.end))); note = won ? '' : run.boss ? `${run.boss.name} had ${Math.max(1, Math.ceil(run.boss.hp / run.boss.max * 100))}% health left.` : `You made it ${Math.round(run.dist / run.end * 100)}% of the way. Spend the scrap at your base and try again.`; if (first) save.s++; }
  pay += run.coins; save.scrap += pay; for (const id in HEROES) if (HEROES[id].at <= save.s && !save.h[id]) { save.h[id] = 1; if (save.team.length < 2) save.team.push(id); } keep();
  const hero = Object.keys(save.h).find(h => !before.has(h)); if (won) note = hero ? `${HEROES[hero].n} joined you. Skill: ${HEROES[hero].skill}.` : first && save.s === STAGES ? 'The whole highway is clear. The long haul is still out there.' : first && save.s === 5 ? 'The long haul is open: one endless road.' : first ? '1 more star for the arcade.' : 'Cleared again.';
  $('ovT').textContent = endless ? `${fmt(far)} m` : won ? 'Stage clear' : 'Squad down'; $('ovP').textContent = note;
  $('ovD').innerHTML = [['Scrap', '+' + fmt(pay)], ['Biggest squad', run.most], ['Zombies', fmt(run.kills)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('ovA').textContent = won && stage + 1 < STAGES ? `Stage ${stage + 2}` : won ? 'Play again' : 'Try again'; $('ovA').onclick = () => won && stage + 1 < STAGES ? start(stage + 1) : start(stage, endless); $('over').hidden = false; $('ovA').focus({ preventScroll: true });
}
function pause() {
  if (state !== 'run' || endT) return; state = 'pause'; const S = sheet(`<h2>Paused</h2>${HELP}<div class="row"><button class="go" id="res">Keep going</button><button class="alt" id="quit">Back to base</button></div><div class="row"><button class="alt" id="snd"></button><button class="alt" id="mus"></button></div>`);
  toggles(S); S.querySelector('#res').onclick = go; S.querySelector('#quit').onclick = () => { save.scrap += run.coins; camp(); };
}
function go() { $('sheetV').hidden = true; state = 'run'; drag = null; keys.clear(); if (document.activeElement) document.activeElement.blur(); }

// ---------- controls ----------
const keys = new Set(); let drag = null;
const cv = $('view');
cv.addEventListener('pointerdown', e => { wake(); if (state !== 'run') return; if (e.pointerType === 'mouse') run.tx = View.aim(e.clientX); else if (!drag) { drag = { id: e.pointerId, x: e.clientX }; try { cv.setPointerCapture(e.pointerId); } catch {} } });
cv.addEventListener('pointermove', e => { if (state !== 'run') return; if (e.pointerType === 'mouse') { if (e.movementX || e.movementY) run.tx = View.aim(e.clientX); } else if (drag && drag.id === e.pointerId) { const lim = HH.ROAD - Math.min(run.R, 2.4); run.tx = Math.max(-lim, Math.min(lim, run.tx + (e.clientX - drag.x) * Math.max(View.span(), 7 / Math.min(innerWidth, 420)) * 1.15)); drag.x = e.clientX; } });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { if (drag && drag.id === e.pointerId) drag = null; });
cv.addEventListener('click', e => { if (state !== 'camp') return; let best = null, bd = 80; for (const id in BUILDINGS) { const [x, y] = View.at(id), d = Math.hypot(x - e.clientX, y - 45 - e.clientY); if (d < bd) { bd = d; best = id; } } if (best) tapB(best); });
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('keydown', e => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (e.repeat) return; wake();
  if (k === 'Escape' || k === 'p') { if (state === 'run') pause(); else if (state === 'pause') go(); else if (k === 'Escape' && !$('sheetV').hidden) shut(); return; }
  if (state !== 'run') return; keys.add(k); if (k === '1' || k === 'q') use(0); if (k === '2' || k === 'e') use(1); if (k.startsWith('Arrow') || k === ' ') e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); keep(); if (ac) ac.suspend(); } else if (ac) ac.resume(); });
$('pauseB').onclick = pause; $('fight').onclick = () => start(next()); $('heroB').onclick = heroes; $('stageB').onclick = stages; $('longB').onclick = longHaul; $('more').onclick = menu; $('ovB').onclick = camp;
$('sheetV').onclick = e => { if (e.target === $('sheetV')) shut(); };
let held = {};
function pad() {
  const p = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected); if (!p) return 0; const b = k => { const on = !!(p.buttons[k] && p.buttons[k].pressed), hit = on && !held[k]; held[k] = on; return hit; };
  const a = b(0), c = b(1), s = b(9);
  if (state === 'run') { if (a) use(0); if (c) use(1); if (s) pause(); const x = p.axes[0] || 0; return Math.abs(x) > .2 ? x : p.buttons[14] && p.buttons[14].pressed ? -1 : p.buttons[15] && p.buttons[15].pressed ? 1 : 0; }
  if (s && state === 'pause') go(); else if (a && document.activeElement && document.activeElement.click && document.activeElement !== document.body) document.activeElement.click(); else if (a && state === 'camp') start(next());
  if (b(12) || b(14) || b(13) || b(15)) { const root = !$('over').hidden ? $('over') : !$('sheetV').hidden ? $('sheet') : $('camp'), l = [...root.querySelectorAll('button:not(:disabled)')], i = l.indexOf(document.activeElement), back = p.buttons[12].pressed || p.buttons[14].pressed; if (l.length) l[(i + (back ? -1 : 1) + l.length) % l.length].focus(); }
  if (c && !$('sheetV').hidden) shut(); return 0;
}

// ---------- the loop ----------
function hud(dt) {
  const [x, y] = View.spot(run.x, 0, run.R + .75), c = $('count'); if (run.n !== wasN) $('many').textContent = wasN = run.n; const m = Math.min(innerWidth / 2, 34 + Math.max(76, Math.min(104, Math.min(innerWidth, innerHeight) * .18)) + c.offsetWidth / 2); c.style.left = Math.max(m, Math.min(innerWidth - m, x)) + 'px'; c.style.top = Math.min(y, innerHeight - 50) + 'px'; c.className = (hurtT -= dt) > 0 ? 'hurt' : ''; c.hidden = run.state !== 'run';
  $('gun').textContent = GUNS[run.tier].n; $('gotN').textContent = endless ? fmt(run.dist) + ' m' : fmt(run.coins); $('gotN').className = endless ? '' : 'sc';
  if (!endless) $('prog').style.width = Math.min(100, run.dist / (run.end - 17) * 100) + '%';
  const B = run.boss, on = !!B && !B.dead; $('boss').hidden = !on; $('run').hidden = on; if (on) { $('bossN').textContent = B.name; $('bossH').style.width = Math.max(0, B.hp / B.max * 100) + '%'; $('boss').className = run.frozen > 0 ? 'soft' : ''; }
  [...$('skills').children].forEach((b, k) => { const h = run.team[k]; b.className = h.t <= 0 ? 'on' : ''; b.querySelector('u').style.setProperty('--c', h.t / HEROES[h.id].cd * 100 + '%'); });
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').className = '';
}
let last = 0, left = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; music(); pops = 0; const ax = pad();
  if (state === 'camp') {
    const f = $('foot').getBoundingClientRect(), side = innerHeight <= 480; View.camp(dt, side ? 40 : 86, side ? 0 : innerHeight - f.top + 26, side ? innerWidth - f.left : 0);
    for (const b of $('tags').children) { const [x, y] = View.at(b.dataset.id), w = b.offsetWidth / 2 + 4; b.style.left = Math.max(w, Math.min(innerWidth - w, x)) + 'px'; b.style.top = y - 8 + 'px'; }
    if ((tick += dt) > 2) { tick = 0; signs(); }
  } else if (run && state !== 'pause') {
    if (state === 'run') {
      const m = ax || (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0); if (m) { const lim = HH.ROAD - Math.min(run.R, 2.4); run.tx = Math.max(-lim, Math.min(lim, run.tx + m * 11 * dt)); }
      left = Math.min(.1, left + dt); while (left >= 1 / 60) { run.step(1 / 60); left -= 1 / 60; for (const e of run.ev.splice(0)) news(e); }
      teach(); if (endT && (endT -= dt) <= 0) finish();
    }
    View.road(dt); if (state === 'run') hud(dt); View.watch(dt);
  }
}
if (window.THREE) {
  try { View.init(); for (const id in HEROES) faces[id] = View.face(M.hero(id)); camp(); requestAnimationFrame(frame); } catch (e) { console.error(e); sheet('<h2>No 3D here</h2><p>This browser could not start 3D graphics. Try updating it, or play on another device.</p>'); $('camp').hidden = true; }
} else { $('camp').hidden = true; sheet('<h2>Could not load</h2><p>Part of the game did not download. Check your connection and reload the page.</p>'); }
