// The page: reads keys, mouse and touch, runs the shop and the clock. The rules are in sim.js, the 3D drawing in view.js.
{
  const KEY = 'the-big-squeeze-2', $ = s => document.querySelector(s), M = SIM.money, { LOTS } = SIM, { pop, spray } = VIEW;
  let S, Q = null, titled = true, gearTab = 'yard', busy = false, tab = '', lot = -1, last = 0, stamp = 0;
  const cv = $('#view'), memo = {}, pic = (id, f = ART.person) => memo[id + f.name] ||= f(id);

  // ---------- sound ----------
  let ac, lastBeep = {};
  function beep(f, to, len = .1, type = 'square', vol = .05, wait = 0) {
    if (S.mute) return;
    try {
      ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + wait; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
      v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
    } catch {}
  }
  let hiss; function bang(len, tone, vol) {   // a puff of filtered noise with a thump under it
    if (S.mute) return; beep(170, 48, len, 'triangle', vol); if (!ac) return;
    try { if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate * .4, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const n = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime; n.buffer = hiss; f.type = 'lowpass'; f.frequency.setValueAtTime(tone * 2, t); f.frequency.exponentialRampToValueAtTime(tone * .3, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + len); n.connect(f).connect(v).connect(ac.destination); n.start(t); n.stop(t + len); } catch {}
  }
  // A small swing band: walking bass, brushed hat and a few chords, written a beat ahead.
  let beat = 0, nextBeat = 0; const WALK = [[0, 4, 7, 9], [10, 9, 7, 4], [5, 9, 12, 9], [7, 11, 14, 11]], CHORD = [[12, 15, 19], [12, 15, 19], [17, 20, 24], [14, 17, 23]];
  function band() {
    if (S.mute || S.quiet || !ac || ac.state !== 'running' || titled && !ac || document.hidden) { nextBeat = 0; return; } const len = 60 / (Q ? 176 : 126), t = ac.currentTime; if (nextBeat < t) nextBeat = t + .05;
    while (nextBeat < t + .35) { const bar = Math.floor(beat / 4) % 4, i = beat % 4, root = Q ? 92.5 : 98, hz = n => root * 2 ** (n / 12), at = nextBeat - t; beep(hz(WALK[bar][i]), hz(WALK[bar][i]), len * .9, 'triangle', .05, at); beep(6200, 5200, .03, 'square', i % 2 ? .006 : .003, at); if (i % 2) beep(6200, 5200, .02, 'square', .004, at + len * .66); if (i === (bar % 2 ? 1 : 2)) CHORD[bar].forEach(n => beep(hz(n), hz(n), .16, 'sine', .016, at + len * .66)); beat++; nextBeat += len; }
  }
  const tune = (...n) => n.forEach((f, i) => beep(f, f, .16, 'triangle', .1, i * .11));
  const SFX = {
    pick: () => beep(500, 760, .06, 'sine', .06), press: () => beep(240, 480, .1, 'triangle', .07), sale: () => { beep(880, 880, .06, 'triangle', .08); beep(1320, 1320, .1, 'triangle', .08, .06); }, buy: () => tune(660, 990), hire: () => tune(294, 349, 440, 587), no: () => beep(170, 110, .15),
    shot: () => { const g = Q?.me.gun; bang(...{ pistol: [.13, 1500, .09], pump: [.3, 900, .16], hose: [.07, 1900, .06], balloon: [.26, 420, .16] }[g] || [.1, 1500, .08]); }, hit: () => beep(280, 90, .06, 'triangle', .05), ouch: () => beep(200, 60, .18, 'sawtooth', .07), splash: () => beep(160, 45, .25, 'sawtooth', .06), out: () => beep(420, 80, .2, 'square', .04), dash: () => beep(260, 700, .12, 'sine', .07), bat: () => { beep(190, 620, .16, 'sawtooth', .05); bang(.12, 700, .12); }, toss: () => beep(330, 760, .16, 'sine', .08), fire: () => bang(.38, 1300, .1), ready: () => tune(784, 1175),
    wave: () => tune(392, 494), boss: () => tune(196, 185, 196), won: () => tune(392, 523, 659, 784, 1047), lost: () => tune(330, 294, 262, 196),
  };
  const sfx = (k, gap = 50) => { const t = performance.now(); if (t - (lastBeep[k] || 0) > gap) { lastBeep[k] = t; SFX[k](); } };

  // ---------- input ----------
  const keys = {}, mouse = { x: 0, y: 0, down: false, seen: false }; let stick = null, touch = matchMedia('(pointer:coarse)').matches, roll = false, cast = false, press0 = null;
  const DIR = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
  addEventListener('keydown', e => {
    if (titled && !$('#card').open && e.code === 'Enter' && !e.target.closest?.('button')) { $('#play')?.click(); return; } if ($('#card').open || titled) return; const onButton = e.target.closest?.('button');
    if (DIR[e.code]) { keys[e.code] = 1; if (e.code.startsWith('Arrow') && !$('#sheet').contains(e.target)) e.preventDefault(); }
    if (Q) { if (e.code === 'Space') { roll = true; e.preventDefault(); } if ((e.code === 'KeyQ' || e.code === 'KeyE') && !e.repeat) cast = true; if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); pause(); } const n = S.guns[+e.key - 1], x = S.specials[+e.key - 5]; if (n) swap(n); if (x) pickSpecial(x); }
    else { if (e.code === 'KeyE' && !e.repeat) $('#here').hidden || $('#here').click(); if (e.code === 'Escape') sheet(''); if (e.code === 'Space' && !onButton) e.preventDefault(); }
  });
  addEventListener('keyup', e => { delete keys[e.code]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; mouse.down = false; drop(); if (Q && !Q.wait) pause(); });
  function drop() { stick = null; $('#stick').hidden = true; }
  cv.addEventListener('pointerdown', e => {
    cv.focus({ preventScroll: true }); touch = e.pointerType !== 'mouse'; try { cv.setPointerCapture(e.pointerId); } catch {} press0 = { x: e.clientX, y: e.clientY, t: performance.now() };
    if (touch) { if (stick) return; stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }; const k = $('#stick'); k.hidden = false; k.style.left = e.clientX + 'px'; k.style.top = e.clientY + 'px'; k.firstChild.style.transform = ''; }
    else { mouse.seen = true; mouse.x = e.clientX; mouse.y = e.clientY; if (e.button === 2) { if (Q) cast = true; else mouse.turn = true; } else mouse.down = true; }
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { if (Q && (e.buttons & 2) && !mouse.right) cast = true; mouse.right = !!(e.buttons & 2); if (mouse.turn && !(e.buttons & 2)) mouse.turn = false; if (mouse.turn) VIEW.eye.yaw -= (e.clientX - mouse.x) * .006; mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; touch = false; }
    else if (stick?.id === e.pointerId) { const dx = e.clientX - stick.x0, dy = e.clientY - stick.y0, d = Math.hypot(dx, dy), m = Math.min(1, d / 48); stick.x = d ? dx / d * m : 0; stick.y = d ? dy / d * m : 0; $('#stick i').style.transform = `translate(${stick.x * 40}px,${stick.y * 40}px)`; }
  });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => {
    if (e.pointerType === 'mouse') { if (e.button === 2) mouse.turn = false; else mouse.down = false; } else if (stick?.id === e.pointerId) drop();
    if (t === 'pointerup' && !Q && e.button === 0 && press0 && performance.now() - press0.t < 260 && Math.hypot(e.clientX - press0.x, e.clientY - press0.y) < 12) {   // a quick tap on a lot opens it
      const p = VIEW.onGround(e.clientX, e.clientY, .4), i = p ? LOTS.findIndex(L => Math.abs(p.x - L.x) < 85 && p.y < L.y + 55 && p.y > L.y - 75) : -1; if (i >= 0) { lot = i; sheet('lot'); }
    }
  });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); VIEW.eye.zoom = Math.max(.7, Math.min(1.7, VIEW.eye.zoom * Math.exp(-e.deltaY * .001))); }, { passive: false });
  function steer(me) {
    let x = 0, y = 0; for (const k in keys) { x += DIR[k][0]; y += DIR[k][1]; } const d = Math.hypot(x, y); if (d) return VIEW.spin(x / d, y / d);
    if (stick) return VIEW.spin(stick.x, stick.y);
    if (!Q && mouse.down && performance.now() - press0.t > 160) { const p = VIEW.onGround(mouse.x, mouse.y); if (!p) return { x: 0, y: 0 }; x = p.x - me.x; y = p.y - me.y; const d = Math.hypot(x, y); if (d > 12) return { x: x / d, y: y / d }; }
    return { x: 0, y: 0 };
  }

  // ---------- the yard ----------
  const TIPS = () => new Set(S.crew.filter(c => c.l).map(c => c.job)).size < 4;
  function yardEvents() {
    for (const v of S.ev.splice(0)) { const mine = v.w === S.me; if (v.e === 'pick') { VIEW.jolt(v.x, v.y); spray(v.x, v.y, 2.2, 1, '#58ab4c', .5); } if (v.e === 'sale') { spray(v.x, v.y, 1.6, v.tip ? 10 : 3, '#f0bd3c', .6); pop(v.x, v.y, 2.8, (v.tip ? 'Tip! +' : '+') + M(v.n), v.tip ? '#8dff9a' : '#ffdc2b'); if (mine) sfx('sale'); } else if (mine) { if (v.e === 'press') { sfx('press'); spray(v.x, v.y, 1.6, 4, '#ffdc2b'); } else sfx('pick', 70); } }
  }

  // ---------- a hideout ----------
  function raidStep(dt) {
    const q = Q, me = q.me, mv = steer(me), I = { ...mv, dash: roll, special: cast, fire: false, ang: null }; roll = cast = false;
    if (mouse.seen && !touch) { const p = VIEW.onGround(mouse.x, mouse.y, .98); if (p) I.ang = Math.atan2(p.y - me.y, p.x - me.x); const a = VIEW.onGround(mouse.x, mouse.y, .1); if (a) { I.tx = a.x; I.ty = a.y; } I.fire = mouse.down; }
    else { const f = SIM.close(me, q.foes.filter(f => SIM.sees(q, me, f))); if (f) { I.ang = Math.atan2(f.y - me.y, f.x - me.x); I.tx = f.x; I.ty = f.y; I.fire = Math.hypot(f.x - me.x, f.y - me.y) < SIM.GUNS[me.gun].range; } else if (mv.x || mv.y) I.ang = Math.atan2(mv.y, mv.x); }
    if (!q.wait) SIM.room(q, dt, I);
    for (const v of q.ev.splice(0)) {
      if (v.e === 'fire') VIEW.fire(v.u, v.ang); if (v.e === 'spawn') VIEW.puff(v.x, v.y, .3, 6, '#efe6d8');
      if (v.e === 'hit') { if (v.foe) VIEW.num(v.u, v.x, v.y, v.n); spray(v.x, v.y, 1.2, v.mine ? 7 : 3, v.foe ? '#ffdc2b' : '#ff5aa0'); if (v.foe) sfx('hit', 60); else if (v.mine) { sfx('ouch'); VIEW.kick(.3); } }
      if (v.e === 'out') { spray(v.x, v.y, 1.1, 18, v.u.k ? '#ffdc2b' : '#ff5aa0'); sfx('out'); if (v.u.k) VIEW.knock(v.u, me); else VIEW.splat(v.x, v.y, 1, '#ff7fb5'); if (v.u.k) { q.run = q.t - (q.lastOut ?? -9) < 1.3 ? q.run + 1 : 1; q.lastOut = q.t; q.best = Math.max(q.best || 0, q.run); pop(v.x, v.y, 2.9, ['Soaked!', 'Double!', 'Triple!', 'Drenched!', 'Washout!'][Math.min(4, q.run - 1)], q.run > 1 ? '#8dff9a' : '#ffdc2b'); } }
      if (v.e === 'special') { VIEW.special(me, v); sfx(v.k === 'bat' ? 'bat' : 'toss'); if (v.k === 'bat') VIEW.kick(.18); } if (v.e === 'light') { VIEW.boom(v.x, v.y, v.r, '#ff7a1f'); sfx('fire'); } if (v.e === 'ready') sfx('ready');
      if (v.e === 'drip') { spray(v.x, v.y, 1, 2, '#ffdc2b', .6); if (Math.random() < .25) VIEW.splat(v.x, v.y, .3, '#ffd91f'); } if (v.e === 'shot') sfx('shot'); if (v.e === 'dash') sfx('dash'); if (v.e === 'splash') { VIEW.boom(v.x, v.y, v.r, v.foe ? '#c23a8a' : '#ffd91f'); sfx('splash'); VIEW.kick(.16); }
      if (v.e === 'juice') { pop(v.x, v.y, 2, 'Refreshed', '#8ff08a'); sfx('buy'); } if (v.e === 'up') { pop(v.x, v.y, 2.6, 'Back up', '#8ff08a'); sfx('buy'); }
      if (v.e === 'wave') { const R = SIM.HIDEOUTS[q.r], end = v.n === R.waves; banner(end ? `${ART.person(R.id)}<div><h2>${R.who}</h2><p>runs ${R.name}</p></div>` : `<h2>Wave ${v.n}</h2>`, end); sfx(end ? 'boss' : 'wave'); } if (v.e === 'boss') sfx('boss');
    }
    if (q.over && !q.done) { q.done = true; setTimeout(() => finish(q), q.fled ? 0 : 1700); }
  }
  function pickSpecial(k) { if (!Q || Q.me.special === k) return; S.special = Q.me.special = k; Q.me.sn = Math.min(Q.me.sn, 1); gunBar(); }
  function swap(n) { S.gun = Q.me.gun = n; Q.me.cool = Math.max(Q.me.cool, .15); gunBar(); }
  function gunBar() { $('#guns').innerHTML = S.guns.map((n, i) => `<button data-gun="${n}" aria-pressed="${S.gun === n}" aria-label="${SIM.GUNS[n].name}, key ${i + 1}"><kbd>${i + 1}</kbd>${ART.gun(n)}</button>`).join(''); $('#specs').toggleAttribute('data-one', S.specials.length < 2); $('#specs').innerHTML = S.specials.map((n, i) => `<button data-spec="${n}" aria-pressed="${S.special === n}" aria-label="${SIM.SPECIALS[n].name}, key ${i + 5}"><kbd>${i + 5}</kbd>${ART.special(n)}<span class="n"></span></button>`).join(''); $('#use').innerHTML = ART.special(S.special) + '<span class="n"></span>'; $('#use').setAttribute('aria-label', 'Use ' + SIM.SPECIALS[S.special].name); }
  $('#specs').onclick = e => { const b = e.target.closest('button'); if (!b || !Q) return; if (b.dataset.spec === S.special) cast = true; else pickSpecial(b.dataset.spec); };
  $('#use').addEventListener('pointerdown', e => { e.preventDefault(); cast = true; });
  $('#guns').onclick = e => { const b = e.target.closest('button'); if (b && Q) swap(b.dataset.gun); };
  $('#roll').addEventListener('pointerdown', e => { e.preventDefault(); roll = true; });
  $('#pause').innerHTML = ART.icon('pause'); $('#pause').onclick = () => pause();
  function pause() { if (!Q || Q.over || $('#card').open) return; drop(); mouse.down = false; card(`${ART.person('don')}<h2>Taking five</h2><p>${SIM.HIDEOUTS[Q.r].name}, wave ${Math.max(1, Q.wave)} of ${SIM.HIDEOUTS[Q.r].waves}</p>`, [['Keep fighting', () => cv.focus()], ['Retreat', () => { if (!Q.over) { Q.over = 'lost'; Q.fled = 1; } }]]); }
  let banT; function banner(html, boss) { const b = $('#banner'); b.hidden = true; b.innerHTML = html; b.className = boss ? 'boss' : ''; void b.offsetWidth; b.hidden = false; clearTimeout(banT); banT = setTimeout(() => { b.hidden = true; }, boss ? 2300 : 1700); }
  // The awning rolls down, the scene changes behind it, and it rolls up again.
  function curtain(name, f) { if (busy) return; if (matchMedia('(prefers-reduced-motion:reduce)').matches) return f(); busy = true; const a = $('#awning'); a.firstChild.textContent = name; a.classList.add('on'); setTimeout(() => { f(); setTimeout(() => { a.classList.remove('on'); busy = false; }, 420); }, 400); }
  function startRaid(r) {
    if (Q || busy || !SIM.canRaid(S, r)) return; sheet(''); curtain(SIM.HIDEOUTS[r].name, () => enterRaid(r));
  }
  function enterRaid(r) {
    drop(); mouse.down = cast = roll = false; $('#toast').classList.remove('on'); Q = SIM.raid(S, r); const R = SIM.HIDEOUTS[r]; $('#yardui').hidden = true; $('#raidui').hidden = false; gunBar(); $('#where').textContent = R.name; $('#pips').innerHTML = '<i></i>'.repeat(R.waves); $('#mates').innerHTML = Q.crew.map(c => `<div class="mate">${ART.person(SIM.CREW[c.i].id)}<div class="bar"><i></i></div></div>`).join(''); $('#boss').hidden = true; $('#boss').innerHTML = `${ART.person(R.id)}<b>${R.who}</b><div class="bar"><i></i></div>`; cv.focus();
    if (!S.won.some(Boolean)) { Q.wait = true; card(`${ART.person('rocco')}<h2>How raids work</h2><ul>${touch ? '<li>Drag anywhere to move. You aim and fire on your own.</li><li>Press Roll to dodge.</li><li>Press the lemon bomb for a big splash. It refills by itself.</li>' : '<li>Move with W A S D or the arrow keys.</li><li>Aim with the mouse and hold the button to fire.</li><li>Right click or press Q to throw a lemon bomb. It refills by itself.</li><li>Press Space to roll out of the way.</li>'}<li>Soak every wave, then the boss.</li><li>If one of your crew goes down, stand next to them to help them up.</li></ul>`, [['Kick the door in', () => { Q.wait = false; }]]); }
  }
  function finish(q) {
    const o = SIM.settle(S, q), R = SIM.HIDEOUTS[q.r], end = o.first && q.r === 11; save(); sfx(o.won ? 'won' : 'lost');
    const tally = `<div class="tally"><div><b>${q.n}</b>soaked</div><div><b>${q.best || 0}</b>best streak</div><div><b>${Math.floor(q.t / 60)}:${String(Math.floor(q.t % 60)).padStart(2, '0')}</b>on the clock</div></div>`, confetti = o.won ? `<div class="conf">${Array.from({ length: 34 }, (_, i) => `<i style="left:${i * 37 % 100}%;background:${['#ffdc2b', '#d92b45', '#2f9e6b', '#8fd8ee'][i % 4]};animation-delay:${i * .05 % 1.2}s"></i>`).join('')}</div>` : '';
    $('#banner').hidden = true; card(confetti + (o.won ? `${ART.person(end ? 'don' : R.id)}<h2>${end ? 'The town is yours' : o.first ? `${R.name} is yours` : 'Another good haul'}</h2><p class="haul">${M(o.cash)}</p>${tally}${o.first ? `<p>Your cups sell for more now, and more customers will come. Your rank: ${SIM.rank(S)}.</p>` : ''}` : `${ART.person(R.id)}<h2>${q.fled ? 'You ran for it' : 'You got soaked'}</h2><p>${R.who}: "Go home and dry off."</p>${tally}<p>Upgrade your weapons and raincoat in Gear, train your crew, and come back.</p>`),
      [[o.won ? 'Take the cash' : 'Back to the yard', () => curtain('Home turf', () => { Q = null; $('#raidui').hidden = true; $('#yardui').hidden = false; drop(); })]]);
  }

  // ---------- the shop ----------
  let toastT; function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2800); }
  function card(html, btns) { const d = $('#card'); d.innerHTML = html + `<div class="btns">${btns.map((b, i) => `<button class="go ${i ? 'alt' : ''}">${b[0]}</button>`).join('')}</div>`; const done = i => { d.close(); btns[i][1]?.(); }; d.querySelectorAll('.btns button').forEach((b, i) => b.onclick = () => done(i)); d.oncancel = e => { e.preventDefault(); done(0); }; if (d.open) d.close(); for (const k in keys) delete keys[k]; d.showModal(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SIM.pack(S))); } catch {} };
  const buy = (d, v, f, cls = '') => `<button class="go ${cls}" data-${d}="${v}" data-f="${f}"></button>`, row = (p, h, say, lv, btn, more = '') => `<div class="row">${p}<div><h3>${h}</h3><p>${say}</p>${lv ? `<p class="lv" data-f="${lv}"></p>` : ''}</div>${btn}${more}</div>`, lvl = f => `<div class="lvl"><i data-bar="${f}"></i></div>`;
  const might = r => { const m = SIM.mine(S); return Math.sqrt(m.dmg * m.rate * m.hp / 100 * (1 + m.dry)) * (1 + S.team.length * .1 * 1.03 ** S.gear.coats) * m.sdmg ** .2 / 1.328 ** r; };
  const PIC = { recipe: () => ART.item('juice'), bag: () => ART.item('lemon'), hands: () => ART.built('press'), shoes: () => pic('don'), power: () => ART.item('drop'), vest: () => ART.item('cola') }, perk = k => PIC[k] ? PIC[k]() : ART.perk(k);
  const VIEWS = {
    lot() {
      const b = S.lots[lot], L = LOTS[lot]; if (b) return ['Level ' + b.l + ' ' + SIM.BUILD[b.t].name.toLowerCase(), row(ART.built(b.t), SIM.BUILD[b.t].name, SIM.BUILD[b.t].say, 'u', buy('up', lot, 'U'), lvl('u')) + (SIM.last(S, lot) ? '' : `<p style="margin:14px 0 8px">Need the space for something else?</p><button class="go alt" data-scrap="${lot}">Tear it down for ${M(SIM.BUILD[b.t].cost * .5 * b.l)}</button>`)];
      return ['Build here', (L.front ? ['stand'] : ['tree', 'press', 'shack', 'ad']).map(t => row(ART.built(t), SIM.BUILD[t].name, SIM.BUILD[t].say, '', buy('build', t, 'B' + t))).join('')];
    },
    crew() {
      const n = S.crew.findIndex(c => !c.l), end = n < 0 ? 8 : n + 1;
      return ['Crew', SIM.CREW.slice(0, end + 1).map((c, i) => i >= end ? `<div class="row dim">${pic(c.id)}<div><h3>Someone new</h3><p>Hire ${SIM.CREW[i - 1].name} first.</p></div></div>`
        : row(pic(c.id), c.name, `${c.kind}. Best at: ${SIM.JOBS[c.job].toLowerCase()}. Brings a ${SIM.GUNS[c.gun].name.toLowerCase()}.`, 'c' + i, buy('hire', i, 'h' + i), S.crew[i].l ? `<div class="pick" role="group" aria-label="${c.name}'s job">${Object.entries(SIM.JOBS).map(([j, t]) => `<button data-job="${i},${j}" aria-pressed="${S.crew[i].job === j}">${t}</button>`).join('')}<button data-team="${i}" aria-pressed="${S.team.includes(i)}">${S.team.includes(i) ? 'Comes on raids' : 'Bring on raids'}</button></div>` : '')).join('')];
    },
    gear() {
      const G = k => row(perk(k), SIM.GEAR[k].name, SIM.GEAR[k].say, 'g' + k, buy('gear', k, 'G' + k), lvl('g' + k));
      const own = (d, k, on) => `<button class="go alt" data-${d}="${k}" ${on ? 'disabled' : ''}>${on ? 'In hand' : 'Use'}</button>`, list = g => Object.keys(SIM.GEAR).filter(k => SIM.GEAR[k].in === g).map(G).join('');
      if (gearTab === 'guns') return ['Gear', '<h2>Weapons</h2>' + Object.entries(SIM.GUNS).map(([k, w]) => row(ART.gun(k), w.name, w.say, '', S.guns.includes(k) ? own('use', k, S.gun === k) : buy('gun', k, 'W' + k))).join('')];
      if (gearTab === 'special') return ['Gear', `<h2>Your special attack</h2><p>${touch ? 'Tap its button on a raid.' : 'Right click or press Q on a raid.'} It refills by itself.</p>` + Object.entries(SIM.SPECIALS).map(([k, w]) => row(ART.special(k), w.name, w.say, 'x' + k, S.specials.includes(k) ? own('spec', k, S.special === k) : buy('special', k, 'X' + k))).join('') + `<h2>Special upgrades</h2>` + list('special')];
      return ['Gear', `<h2>${SIM.GROUPS[gearTab]}</h2>` + (gearTab === 'crew' && !S.crew[0].l ? '<p>Hire someone first, then their upgrades show up here.</p>' : list(gearTab))];
    },
    raids() {
      let r = S.won.findIndex(w => !w), out = ''; if (r < 0) r = 11;
      for (let i = r; i >= 0; i--) { const R = SIM.HIDEOUTS[i]; if (i === r || i % 3 === 2) out += `<h2>${SIM.BLOCKS[Math.floor(i / 3)]}</h2>`; out += row(pic(R.id), R.name, S.won[i] ? `${R.who} works for you now.` : `${R.who} and ${R.waves} waves of goons.`, 'o' + i, buy('raid', i, 'r' + i, S.won[i] ? 'alt' : '')); }
      const left = SIM.HIDEOUTS.slice(r + 1); if (left[0]) out += `<h2>Up next</h2><div class="row dim">${pic(left[0].id)}<div><h3>${left[0].name}</h3><p>Beat ${SIM.HIDEOUTS[r].who} first.${left.length > 1 ? ` ${left.length - 1} more after that.` : ''}</p></div></div>`; return ['Raids', out];
    },
    more() { return ['More', `<h2>${SIM.rank(S)}</h2><p data-f="m"></p><h2>How to play</h2><p>Stand next to things to use them. Pick lemons at a tree, squeeze them at the press, carry the cups to the stand and sell them. Hire a crew to do each job for you, and build on the empty lots.</p><p style="margin-top:8px">Move with W A S D, the arrow keys, by holding the mouse, or by dragging on a touch screen. Hold the right mouse button to turn the camera, and scroll to zoom. Press E to build or upgrade what you stand by.</p><p style="margin-top:8px">On raids, hold the mouse to fire, right click or press Q for your special attack, press Space to roll, and press P to pause.</p><h2>Settings</h2><div class="btns row-set"><button class="go alt" data-do="mute">${S.mute ? 'Turn sound on' : 'Turn sound off'}</button><button class="go alt" data-do="quiet">${S.quiet ? 'Turn music on' : 'Turn music off'}</button><button class="go alt" data-do="wipe">Erase this game</button></div>`]; },
  };
  // The parts that change all the time: [text, disabled]. Buttons are updated in place, never replaced under a finger.
  function live(f) {
    const k = f[0], v = f.slice(1), i = +v, price = (c, t) => [`${M(c)}|${t}`, S.cash < c], can = (i) => SIM.theirs(S, i);
    if (k === 'B') return price(SIM.buildCost(S, v), 'Build'); if (k === 'W') return price(SIM.GUNS[v].cost, 'Buy');
    if (k === 'X') return price(SIM.SPECIALS[v].cost, 'Buy'); if (k === 'x') { const s = SIM.mine(S), X = SIM.SPECIALS[v]; return [`${Math.round(X.dmg * s.dmg * s.sdmg)} damage${X.burn ? ' a second' : ''}. Back in ${(X.cool * s.scool).toFixed(1)}s.`]; }
    if (k === 'U') { const b = S.lots[lot]; return b.l >= SIM.MAXB ? ['Fully upgraded', true] : price(SIM.upCost(b), 'Upgrade'); }
    if (k === 'u') { const b = S.lots[lot], a = SIM.SPEC[b.t](b.l), n = b.l < SIM.MAXB ? SIM.SPEC[b.t](b.l + 1) : a; return [b.t === 'ad' ? `${Math.round(a.plus * 100)}% faster now${n === a ? '' : `, ${Math.round(n.plus * 100)}% at the next level`}. A customer comes about every ${SIM.folkEvery(S).toFixed(1)} seconds.` : b.t === 'shack' ? `+${Math.round(a.plus * 100)}% now, +${Math.round(n.plus * 100)}% at the next level.` : `${(1 / a.every).toFixed(1)} a second now, ${(1 / n.every).toFixed(1)} at the next level. Holds ${a.cap}.`]; }
    if (k === 'c') return [S.crew[i].l ? `Level ${S.crew[i].l}. Carries ${can(i).cap}.${S.crew[i].job === SIM.CREW[i].job ? ' In their best job.' : ''}` : `${M(SIM.crewCost(S, i))} and they run this job for you.`];
    if (k === 'h') return price(SIM.crewCost(S, i), S.crew[i].l ? 'Train' : 'Hire');
    if (k === 'g') return [`Level ${S.gear[v]}. ${v === 'recipe' ? `A cup sells for ${M(SIM.price(S))}` : S.gear[v] || v === 'bag' || v === 'night' ? SIM.GEAR[v].now(S.gear[v]) : 'Not bought yet'}.`]; if (k === 'G') return S.gear[v] >= SIM.GEAR[v].max ? ['Fully upgraded', true] : price(SIM.gearCost(S, v), 'Upgrade');
    if (k === 'o') { const m = might(i); return [`${m < .55 ? 'Very risky' : m < .85 ? 'Tough' : 'You are ready'}. Loot ${M(SIM.loot(S, i))}`]; }
    if (k === 'r') return [S.again[i] > 0 ? `Again|in ${Math.ceil(S.again[i])}s` : S.won[i] ? 'Raid again' : 'Raid', !SIM.canRaid(S, i)];
    if (k === 'm') return [`${SIM.turfs(S)} of 12 hideouts taken. ${S.sold.toLocaleString()} cups sold. ${S.soaked.toLocaleString()} goons soaked. ${M(S.all)} earned in all.`];
  }
  let drawn = '';
  function sheet(t) { tab = t === tab && t !== 'lot' ? '' : t; drawn = ''; $('#sheet').hidden = !tab; document.body.classList.toggle('open', !!tab); document.querySelectorAll('#dock [data-tab]').forEach(b => b.setAttribute('aria-expanded', b.dataset.tab === tab)); if (tab) { $('#list').scrollTop = 0; shop(); } $('#tabs').hidden = tab !== 'gear'; gearTabs(); }
  const SECTIONS = { yard: 'Yard', crew: 'Crew', raid: 'Raids', special: 'Special', guns: 'Weapons' };
  function gearTabs() { $('#tabs').innerHTML = Object.entries(SECTIONS).map(([k, t]) => `<button data-sec="${k}" aria-pressed="${k === gearTab}">${t}</button>`).join(''); }
  $('#tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; gearTab = b.dataset.sec; gearTabs(); $(`#tabs [data-sec=${gearTab}]`).focus(); $('#list').scrollTop = 0; shop(); };
  function shop() {
    const list = $('#list'); if (tab) {
      const [title, html] = VIEWS[tab](); if (html !== drawn) { const a = document.activeElement, was = list.contains(a) && Object.entries(a.dataset).find(d => d[0] !== 'f'); drawn = html; $('#sheet h2').textContent = title; list.innerHTML = html; if (was) list.querySelector(`[data-${was[0]}="${was[1]}"]`)?.focus({ preventScroll: true }); }
      for (const e of list.querySelectorAll('[data-f]')) { const [t, off] = live(e.dataset.f); if (e._t !== t) { e._t = t; const [a, b] = t.split('|'); e.textContent = a; if (b) e.append(Object.assign(document.createElement('small'), { textContent: b })); } if (off !== undefined && e.disabled !== off) e.disabled = off; }
      for (const e of list.querySelectorAll('[data-bar]')) { const f = e.dataset.bar, b = S.lots[lot], v = f === 'u' ? b ? b.l / SIM.MAXB : 0 : S.gear[f.slice(1)] / SIM.GEAR[f.slice(1)].max; e.style.transform = `scaleX(${v})`; } $('#purse').textContent = M(S.cash);
    }
    const n = S.crew.findIndex(c => !c.l), r = S.won.findIndex(w => !w), dot = { crew: n >= 0 && S.cash >= SIM.crewCost(S, n), gear: Object.keys(SIM.GEAR).some(k => (SIM.GEAR[k].in !== 'crew' || S.crew[0].l) && S.gear[k] < SIM.GEAR[k].max && S.cash >= SIM.gearCost(S, k)), raids: r >= 0 && S.crew[0].l && might(r) >= .85 };
    document.querySelectorAll('#dock [data-tab]').forEach(b => b.classList.toggle('dot', !!dot[b.dataset.tab] && tab !== b.dataset.tab));
    const i = S.me.lot, h = $('#here'), b = S.lots[i], cost = b ? b.l < SIM.MAXB ? SIM.upCost(b) : 0 : 0; h.hidden = !(i >= 0) || !!tab || (b && !cost); if (!h.hidden) { const t = b ? `Upgrade ${SIM.BUILD[b.t].name.toLowerCase()}, ${M(cost)}` : 'Build here'; if (h.textContent !== t) h.textContent = t; h.classList.toggle('alt', !!b && S.cash < cost); }
    $('#cash span').textContent = S.auto > 0 ? `Crew makes ${M(S.auto)} a second` : `${M(SIM.price(S))} a cup`; const turf = S.won.map(w => `<i class="${w ? 'on' : ''}"></i>`).join(''); if ($('#turf')._t !== turf) { $('#turf')._t = $('#turf').innerHTML = turf; }
    // what to do now, and how close the next big thing is
    const jobs = new Set(S.crew.filter(c => c.l).map(c => c.job)), miss = Object.keys(SIM.JOBS).find(j => !jobs.has(j)), name = r >= 0 && SIM.HIDEOUTS[r].name, ready = r >= 0 ? might(r) / .85 : 1, hireCost = n >= 0 && SIM.crewCost(S, n);
    const say = n === 0 && S.cash >= hireCost ? 'Open Crew and hire Rocco to pick lemons for you.' : miss ? (S.sold > 12 && n > 0 && S.cash >= hireCost ? `You can afford ${SIM.CREW[n].name}. Open Crew.` : SIM.guide(S).say) : r < 0 ? 'The whole town is yours.' : ready >= 1 ? `Time to raid ${name}.` : S.lots.filter(Boolean).length < 6 ? 'Build on an empty lot to make more.' : `Gear up to raid ${name}.`;
    const [far, note] = miss && n >= 0 ? [S.cash / hireCost, `Next: hire ${SIM.CREW[n].name}, ${M(hireCost)}`] : r >= 0 ? [ready, ready >= 1 ? 'Ready to raid' : `${Math.floor(ready * 100)}% ready for ${name}`] : [1, SIM.rank(S)];
    if ($('#say b').textContent !== say) $('#say b').textContent = say; if ($('#say small').textContent !== note) $('#say small').textContent = note; $('#say i').style.transform = `scaleX(${Math.min(1, far)})`;
  }
  document.querySelectorAll('#dock [data-tab]').forEach(b => b.insertAdjacentHTML('afterbegin', ART.icon(b.dataset.tab))); document.querySelectorAll('#dock [data-tab]').forEach(b => b.onclick = () => sheet(b.dataset.tab)); $('#shut').onclick = () => { sheet(''); cv.focus(); };
  $('#here').onclick = () => { lot = S.me.lot; if (!S.lots[lot]) return sheet('lot'); if (SIM.upgrade(S, lot)) { sfx('buy'); spray(LOTS[lot].x, LOTS[lot].y, 2, 16, '#ffffff'); toast(`${SIM.BUILD[S.lots[lot].t].name} is now level ${S.lots[lot].l}.`); save(); } else { sfx('no'); toast('Not enough cash yet.'); } shop(); };
  $('#list').onclick = e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; let ok;
    if (d.build) { ok = SIM.build(S, lot, d.build); if (ok) { spray(LOTS[lot].x, LOTS[lot].y, .5, 24, '#ffffff', 1.5); sheet(''); cv.focus(); } } if (d.up) ok = SIM.upgrade(S, +d.up); if (d.gear) ok = SIM.buyGear(S, d.gear); if (d.gun) ok = SIM.buyGun(S, d.gun); if (d.use) S.gun = d.use; if (d.special) ok = SIM.buySpecial(S, d.special); if (d.spec) S.special = d.spec;
    if (d.scrap) { SIM.scrap(S, +d.scrap); sheet(''); } if (d.hire) { const i = +d.hire, first = !S.crew[i].l; ok = SIM.hire(S, i); if (ok && first) { sfx('hire'); toast(`${SIM.CREW[i].name} joined the crew.`); } }
    if (d.job) { const [i, j] = d.job.split(','); S.crew[i].job = j; } if (d.team) { const i = +d.team; if (S.team.includes(i)) S.team = S.team.filter(x => x !== i); else if (S.team.length < 3) S.team.push(i); else { sfx('no'); toast('Three can come along. Leave someone home first.'); } }
    if (d.raid) return startRaid(+d.raid); if (d.do === 'mute') S.mute = !S.mute; if (d.do === 'quiet') S.quiet = !S.quiet; if (d.do === 'wipe') card('<h2>Erase this game?</h2><p>Your yard, crew, gear and hideouts will be gone for good.</p>', [['Keep playing'], ['Erase it', () => { S = SIM.fresh(); save(); sheet(''); }]]);
    if (ok) sfx('buy'); save(); if (tab) shop();
  };

  // ---------- the clock ----------
  let slow = 0, saveIn = 5, shown = 0, ouch = 0, lastHp = 0;
  function away(secs) { const n = SIM.away(S, secs); if (n >= 1 && secs > 60) card(`${ART.person('don')}<h2>Welcome back, boss</h2><p>Your crew made ${M(n)} while you were out.</p>`, [['Good. Real good.']]); }
  function frame(t) {
    requestAnimationFrame(frame); const gone = (Date.now() - stamp) / 1000, dt = Math.min(.05, (t - last) / 1000); last = t; stamp = Date.now(); if (gone > 5 && !Q) away(gone);
    const paused = $('#card').open; band();
    if (Q) { if (!paused) { raidStep(dt); if (!Q.wait && !Q.over) SIM.yard(S, dt, null, S.team); } S.ev.length = 0; VIEW.raid(Q, dt, mouse.seen && !touch ? mouse : null); const q = Q, R = SIM.HIDEOUTS[q.r]; hud(q, R, dt); $('#wave').textContent = q.wave ? `Wave ${q.wave} of ${R.waves}` : 'Get ready'; $('#left').textContent = `${q.foes.length + q.due.length} left`; $('#life>.bar i').style.transform = `scaleX(${q.me.hp / q.me.max})`; document.querySelectorAll('#mates .bar i').forEach((e, i) => { e.style.transform = `scaleX(${q.crew[i].hp / q.crew[i].max})`; }); $('#roll').hidden = $('#use').hidden = !touch; $('#roll').style.opacity = q.me.wait > 0 ? .45 : 1; cv.style.cursor = mouse.seen && !touch ? 'none' : ''; }
    else { if (!paused) SIM.yard(S, dt, titled ? null : steer(S.me)); if (titled) S.ev.length = 0; yardEvents(); VIEW.yard(S, dt, { title: titled, tips: TIPS() && !titled, side: tab && innerWidth > 760 ? 420 : 0, low: tab && innerWidth <= 760 ? innerHeight * .62 : 0 }); count(); cv.style.cursor = ''; if ((slow -= dt) <= 0) { slow = .12; shop(); } }
    if ((saveIn -= dt) <= 0) { saveIn = 5; save(); }
  }
  function count() { const d = S.cash - shown, b = $('#cash b'); if (Math.abs(d) < .5 || Math.abs(d) < S.cash * .0005) shown = S.cash; else shown += d * .22; const t = M(shown); if (b.textContent !== t) { b.textContent = t; if (d > 0 && !b.classList.contains('up')) { b.classList.add('up'); b.onanimationend = () => b.classList.remove('up'); } } }
  function hud(q, R, dt) {
    const me = q.me, hp = me.hp / me.max; if (hp < lastHp) ouch = .5; lastHp = hp; ouch = Math.max(0, ouch - dt * 1.6); $('#hurt').style.opacity = Math.min(1, ouch + Math.max(0, .4 - hp) * 1.8); $('#life>.bar b').textContent = `${Math.min(Math.ceil(me.hp), Math.round(me.max))} / ${Math.round(me.max)}`; $('#life>.bar').classList.toggle('low', hp < .35);
    document.querySelectorAll('#pips i').forEach((e, i) => { e.className = i < q.wave - 1 || q.over === 'won' ? 'on' : i === q.wave - 1 ? 'now' : ''; }); document.querySelectorAll('.mate').forEach((e, i) => e.classList.toggle('out', q.crew[i].hp <= 0));
    const b = q.foes.find(f => f.k === 'boss'); $('#boss').hidden = !b; if (b) $('#boss .bar i').style.transform = `scaleX(${b.hp / b.max})`; $('#raidui').style.setProperty('--p', me.sn > 0 ? 1 : me.sp); document.querySelectorAll('#specs [aria-pressed=true] .n, #use .n').forEach(e => { const t = String(me.sn); if (e.textContent !== t) e.textContent = t; }); document.querySelectorAll('#specs [aria-pressed=false] .n').forEach(e => { e.hidden = true; });
  }
  function opening(secs) {
    const old = S.all > 0, hush = () => { $('#hush').textContent = S.mute ? 'Unmute' : 'Mute'; }; document.body.classList.add('title'); $('#play').textContent = old ? 'Continue' : 'Play'; $('#play').disabled = false; $('#stats').textContent = old ? `${SIM.rank(S)}, ${SIM.turfs(S)} of 12 hideouts, ${M(S.cash)}` : ''; $('#newgame').hidden = !old; hush(); $('#hush').onclick = () => { S.mute = !S.mute; save(); hush(); };
    const go = () => { titled = false; shown = S.cash; document.body.classList.remove('title'); $('#title').remove(); sfx('buy'); cv.focus(); shop(); if (secs) away(secs); }; $('#play').onclick = go; $('#newgame').onclick = () => card('<h2>Start over?</h2><p>Your yard, crew, gear and hideouts will be gone for good.</p>', [['Keep my game'], ['Start over', () => { S = SIM.fresh(); secs = 0; save(); go(); }]]);
  }
  function start(hot) {
    let o = hot?.save; try { o ||= JSON.parse(localStorage.getItem(KEY)); } catch {} S = SIM.load(o);
try { VIEW.init(cv, $('#over')); } catch (e) { console.error(e); card('<h2>No 3D here</h2><p>This game needs WebGL. Turn on hardware acceleration in your browser, or try another one.</p>', [['OK']]); $('#title').remove(); return; }
    addEventListener('resize', VIEW.size); document.fonts?.load('40px Limelight'); shop(); shown = S.cash; const secs = S.t ? (Date.now() - S.t) / 1000 : 0; if (hot?.save) { titled = false; $('#title').remove(); if (secs) away(secs); } else opening(secs);
    addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); last = performance.now(); stamp = Date.now(); requestAnimationFrame(frame);
  }
  window.claude?.hot?.snapshot(() => ({ save: SIM.pack(S) })); window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}
