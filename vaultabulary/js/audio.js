/* All sounds and music are made by code. Nothing is loaded. */
(function () {
  'use strict';
  let ctx, master, sfx, music, noiseBuf, timer = 0, next = 0, step = 0, world = 0, on = { sfx: true, music: true };
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);

  function start() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createDynamicsCompressor(); master.connect(ctx.destination);
    sfx = ctx.createGain(); music = ctx.createGain(); sfx.connect(master); music.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    levels(); next = ctx.currentTime + .1; timer = setInterval(tick, 120);
  }
  function levels() { if (!ctx) return; const t = ctx.currentTime; sfx.gain.setTargetAtTime(on.sfx ? .55 : 0, t, .02); music.gain.setTargetAtTime(on.music ? .2 : 0, t, .15); }

  function tone(f, t, len, vol, o = {}) {
    const g = ctx.createGain(), v = ctx.createOscillator(); v.type = o.type || 'sine'; v.frequency.setValueAtTime(f, t); if (o.to) v.frequency.exponentialRampToValueAtTime(o.to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (o.att || .006)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    v.connect(g); g.connect(o.out || sfx); v.start(t); v.stop(t + len + .05);
  }
  function noise(t, len, vol, f, q = 1, type = 'bandpass', to) {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b); b.connect(g); g.connect(sfx); s.start(t, Math.random() * .5); s.stop(t + len + .02);
  }
  const clank = (t, v = .5) => { [523, 811, 1370, 2093].forEach((f, i) => tone(f * (.98 + Math.random() * .04), t, .22 - i * .03, v * (.4 - i * .08), { type: 'triangle' })); noise(t, .05, v * .7, 3200, .8); };

  // ---------- cartoon noises ----------
  // A springy "boing": the pitch wobbles, and the wobble slows and dies away
  function boing(t, f, len, vol) {
    const v = ctx.createOscillator(), w = ctx.createOscillator(), d = ctx.createGain(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); v.type = 'sawtooth'; lp.type = 'lowpass'; lp.Q.value = 5; lp.frequency.setValueAtTime(f * 7, t); lp.frequency.exponentialRampToValueAtTime(f * 2.2, t + len);
    v.frequency.setValueAtTime(f * .7, t); v.frequency.exponentialRampToValueAtTime(f * 1.25, t + len * .3); v.frequency.exponentialRampToValueAtTime(f, t + len); w.frequency.setValueAtTime(24, t); w.frequency.linearRampToValueAtTime(11, t + len); d.gain.setValueAtTime(f * .34, t); d.gain.exponentialRampToValueAtTime(f * .02, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); w.connect(d); d.connect(v.frequency); v.connect(lp); lp.connect(g); g.connect(sfx); for (const n of [v, w]) { n.start(t); n.stop(t + len + .05); }
  }
  // A slide whistle: a breathy note that swoops, with a little shake
  function slide(t, f, to, len, vol) {
    const v = ctx.createOscillator(), w = ctx.createOscillator(), d = ctx.createGain(), g = ctx.createGain(); v.frequency.setValueAtTime(f, t); v.frequency.exponentialRampToValueAtTime(to, t + len); w.frequency.value = 7.5; d.gain.value = Math.min(f, to) * .035;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .03); g.gain.setValueAtTime(vol, t + len * .85); g.gain.exponentialRampToValueAtTime(.0001, t + len + .05); w.connect(d); d.connect(v.frequency); v.connect(g); g.connect(sfx); for (const n of [v, w]) { n.start(t); n.stop(t + len + .1); }
    noise(t, len, vol * .16, f * 1.5, 3, 'bandpass', to * 1.5);
  }
  // A silly voice: a buzz pushed through two "mouth" filters. vowel is [low, high] in hertz
  function voice(t, f, to, len, vol, vowel, type = 'sawtooth') {
    const v = ctx.createOscillator(), g = ctx.createGain(); v.type = type; v.frequency.setValueAtTime(f, t); v.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .018); g.gain.exponentialRampToValueAtTime(vol * .6, t + len * .6); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    vowel.forEach((k, n) => { const b = ctx.createBiquadFilter(), m = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = k; b.Q.value = 5; m.gain.value = n ? 1.3 : 2; v.connect(b); b.connect(m); m.connect(g); }); g.connect(sfx); v.start(t); v.stop(t + len + .05);
  }
  const AH = [780, 1250], EE = [340, 2300], OH = [480, 850], pop = (t, f = 420, v = .4) => { tone(f, t, .07, v, { to: f * 2.6 }); noise(t, .014, v * .6, 2400, 1); }, block = (t, f, v = .35) => { tone(f, t, .07, v, { type: 'triangle' }); noise(t, .012, v * .7, f * 2, 4); }, xylo = (t, n, v = .28) => { tone(hz(n), t, .3, v, { type: 'triangle' }); tone(hz(n + 24), t, .07, v * .4); };
  // Every vault laughs in its own voice: posh gentleman, squeaky pharaoh, robot, gruff pirate
  const LAUGH = [
    t => { [0, 1, 2, 3, 4].forEach(k => { noise(t + k * .16, .04, .1, 1500, 1); voice(t + k * .16 + .03, 235 - k * 11, 190 - k * 9, .12, .5, OH); }); },
    t => { [0, 1, 2, 3, 4, 5, 6].forEach(k => voice(t + k * .115, 520 + (k % 2) * 90 - k * 14, 430 - k * 12, .095, .42, EE)); },
    t => { [0, 1, 2, 3, 4, 5].forEach(k => voice(t + k * .13, [392, 494, 392, 330, 392, 294][k], [392, 494, 392, 330, 392, 294][k], .1, .34, AH, 'square')); },
    t => { [0, 1, 2, 3].forEach(k => { noise(t + k * .21, .05, .14, 900, 1); voice(t + k * .21 + .03, 138 - k * 7, 104 - k * 5, .17, .62, AH); }); },
  ];
  let quietUntil = 0; const laugh = t => { if (t < quietUntil) return; quietUntil = t + .9; LAUGH[world](t); };

  const S = {
    tap: t => pop(t, 400 + Math.random() * 110, .3),
    untap: t => { tone(760, t, .09, .24, { to: 260 }); noise(t, .012, .15, 1500, 1); },
    click: t => { block(t, 820); block(t + .055, 1090, .22); },
    shuffle: t => { [0, 4, 2, 7, 5, 9, 12].forEach((n, k) => xylo(t + k * .04, 74 + n, .2)); },
    wrong: t => { voice(t, 185, 165, .13, .5, OH, 'square'); voice(t + .16, 150, 92, .24, .55, OH, 'square'); laugh(t + .42); },
    right: t => { [0, 4, 7, 12].forEach((n, k) => xylo(t + k * .065, 76 + n)); },
    // the four unlock sounds match the words that burst from the lock
    unlock0: t => { pop(t, 260, .75); pop(t + .09, 520, .4); clank(t + .16, .35); },
    unlock1: t => { boing(t, 150, .75, .5); clank(t + .05, .3); },
    unlock2: t => { clank(t, .8); tone(120, t, .22, .6, { to: 60 }); block(t + .13, 500, .4); clank(t + .2, .4); },
    unlock3: t => { slide(t, 700, 2300, .2, .24); [0, 7, 12].forEach((n, k) => tone(hz(91 + n), t + .17 + k * .03, .5, .13)); clank(t + .16, .25); },
    // "uh-oh!" and a nervous tremble
    ready: t => { const f = [250, 370, 440, 150][world]; voice(t, f * 1.2, f * 1.15, .15, .55, AH); voice(t + .24, f, f * .82, .32, .55, OH); for (let k = 0; k < 9; k++) block(t + .66 + k * .055, 1250 + (k % 2) * 260, .13); },
    hint: t => { slide(t, 620, 1480, .24, .2); [0, 5, 12].forEach((n, k) => tone(hz(84 + n), t + .24 + k * .06, .45, .12)); },
    password: t => { slide(t, 380, 1900, .42, .26); [0, 4, 7, 12].forEach((n, k) => xylo(t + k * .08, 67 + n, .18)); },
    // ka-chunk, then the door creaks open and a whistle falls
    door: t => { for (let k = 0; k < 6; k++) block(t + k * .05, 700 + k * 110, .24); clank(t + .35, .9); tone(130, t + .35, .16, .6, { to: 70 }); clank(t + .47, 1); tone(80, t + .47, .5, .8, { to: 38 }); boing(t + .56, 92, .85, .34); slide(t + .68, 1500, 330, .5, .17); },
    treasure: t => { [0, 4, 7, 12, 16, 19, 24].forEach((n, k) => xylo(t + k * .055, 67 + n, .18)); for (let k = 0; k < 12; k++) tone(2200 + Math.random() * 2600, t + .25 + k * .07, .16, .07, { type: 'triangle' }); for (let k = 0; k < 4; k++) pop(t + .3 + k * .13, 380 + k * 90, .16); },
    star1: t => { boing(t, 220, .34, .26); xylo(t, 76); },
    star2: t => { boing(t, 278, .34, .26); xylo(t, 80); },
    star3: t => { boing(t, 330, .5, .28); xylo(t, 83); xylo(t + .09, 88); },
    perfect: t => { [[0, 4, 7], [5, 9, 12], [7, 11, 14], [12, 16, 19, 24]].forEach((ch, k) => ch.forEach(n => tone(hz(64 + n), t + [0, .16, .32, .5][k], k === 3 ? 1.2 : .22, .14, { type: 'triangle' }))); slide(t + .5, 500, 2100, .5, .13); pop(t + 1.05, 420, .4); noise(t + .5, .8, .12, 7000, .6, 'highpass'); },
    tock: t => block(t, Math.random() < .5 ? 940 : 1180, .4),
    // sad trombone: wah, wah, wah, waaah
    over: t => { [[58, .24], [57, .24], [56, .24], [55, .95]].forEach(([n, len], k) => { const b = t + k * .29, f = hz(n); voice(b, f, k === 3 ? f * .86 : f * .97, len, .7, OH); voice(b + .02, f * 1.004, k === 3 ? f * .86 : f * .97, len, .3, AH); }); },
  };
  const play = (name, delay = 0) => { if (!ctx || !on.sfx || ctx.state !== 'running') return; try { S[name](ctx.currentTime + .004 + delay); } catch (e) { console.warn('sound', name, e); } };

  // ---------- music: a bouncy cartoon tune for each world ----------
  // Numbers are half steps above the root and a dot is a rest. One line is 8 bars, split by |.
  // Chords are written as half steps plus M (major) or m (minor), one for each bar.
  const M = [
    { name: 'bank: tiptoe with a big bag of money', beat: .235, swing: .3, bar: 8, root: 48, lead: 'clarinet',
      A: ['0m 0m 5m 0m 7M 7M 0m 0m', '0 . 3 . 7 . 6 7 | . . 3 . 0 . . . | 5 . 8 . 12 . 11 12 | . . 3 . 7 . . . | 7 . 11 . 14 . 13 14 | . 12 . 11 . 7 . . | 0 . 3 . 7 . 3 . | 0 . . 7 0 . . .'],
      B: ['8M 8M 0m 0m 5m 5m 7M 7M', '8 . . 12 . . 15 . | . 12 . . 8 . . . | 7 . . 12 . . 15 . | . 12 . . 7 . . . | 5 8 12 . 5 8 12 . | 17 . 12 . 8 . . . | 7 . 11 . 14 . 17 . | 19 . . 11 . . 7 .'] },
    { name: 'tomb: the wobbling mummy', beat: .25, swing: .12, bar: 8, root: 50, lead: 'reed',
      A: ['0M 0M 1M 0M 5m 5m 1M 0M', '0 . 1 4 . 1 0 . | 4 . . 5 4 . . . | 5 . 8 . 5 4 1 . | 4 . . 1 0 . . . | 5 . 8 . 12 . 8 . | 5 . 8 5 . . . . | 5 . 4 . 1 . 5 . | 4 . 1 . 0 . . .'],
      B: ['0M 0M 1M 0M 5m 5m 1M 0M', '12 . . 13 12 . 10 . | 7 . . . 7 8 7 . | 8 . . 10 8 . 5 . | 4 . . . 4 5 4 . | 12 . 8 . 5 . 8 . | 12 . . . . . . . | 8 . 5 . 1 . 5 . | 4 . . 1 0 . . .'] },
    { name: 'lab: experiments going slightly wrong', beat: .195, swing: 0, bar: 8, root: 48, lead: 'theremin',
      A: ['0M 2M 0M 2M 5M 5m 0M 7M', '0 4 7 . 12 . 7 . | 2 6 9 . 14 . 9 . | 0 4 7 . 12 . 16 . | 14 . . 9 . . . . | 17 . 12 . 9 . 5 . | 17 . 12 . 8 . 5 . | 4 . 7 . 12 . 7 . | 11 . . 14 . . . .'],
      B: ['8M 10M 0M 0M 8M 10M 7M 7M', '8 . 12 . 15 . 12 . | 10 . 14 . 17 . 14 . | 12 . 16 . 19 . . . | 16 . . 12 . . . . | 20 . 15 . 12 . 15 . | 22 . 17 . 14 . 17 . | 19 . . 18 19 . . . | 14 . 11 . 7 . . .'] },
    { name: 'hideout: a shanty for a leaky boat', beat: .205, swing: 0, bar: 6, root: 50, lead: 'accordion',
      A: ['0m 0m -2M -2M 0m 0m 7m 0m', '0 . 3 7 . 7 | 7 . 5 3 . . | -2 . 2 5 . 5 | 5 . 2 -2 . . | 0 . 3 7 . 7 | 12 . 10 7 . . | 10 . 7 2 . 5 | 0 . . 0 . .'],
      B: ['3M 3M -2M -2M 0m 0m 7m 0m', '7 . 10 15 . . | 15 . 12 10 . . | 10 . 5 14 . . | 10 . 5 2 . . | 12 . 15 12 . 7 | 3 . 5 7 . . | 10 . 10 7 . 5 | 3 . 2 0 . .'] },
  ];
  for (const m of M) for (const k of ['A', 'B']) m[k] = { chords: m[k][0].split(' ').map(c => [parseInt(c, 10), c.endsWith('m') ? 3 : 4]), tune: m[k][1].split('|').map(b => b.trim().split(' ').map(n => n === '.' ? null : +n)) };
  // Which tune, and who plays it. The last part has no tune, so there is a rest before it starts again
  const FORM = [['A', 'xylo'], ['A', 'lead'], ['B', 'lead'], ['B', 'xylo'], ['A', 'none']];

  const pluck = (t, n, len, vol) => { tone(hz(n), t, len, vol, { type: 'triangle', out: music }); tone(hz(n + 12), t, len * .4, vol * .25, { out: music }); };
  const tick1 = (t, f, vol) => { tone(f, t, .05, vol, { type: 'triangle', out: music }); };
  const wood = (t, n, vol) => { tone(hz(n), t, .32, vol, { type: 'triangle', out: music }); tone(hz(n + 24), t, .06, vol * .45, { out: music }); };
  // The silly lead instruments
  function lead(kind, t, n, len) {
    const k = { clarinet: ['square', 1100, .1, 0, .02], reed: ['sawtooth', 1500, .15, .014, .03], theremin: ['sine', 5000, .13, .022, .05], accordion: ['sawtooth', 1300, .1, .004, .04] }[kind], f = hz(n), lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = k[1];
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(k[2], t + k[4]); g.gain.setValueAtTime(k[2], t + Math.max(k[4], len * .7)); g.gain.exponentialRampToValueAtTime(.0001, t + len); lp.connect(g); g.connect(music);
    for (const d of kind === 'accordion' ? [-7, 7] : [0]) {
      const v = ctx.createOscillator(); v.type = k[0]; v.detune.value = d; v.frequency.setValueAtTime(f * (kind === 'theremin' ? .9 : .97), t); v.frequency.exponentialRampToValueAtTime(f, t + .05); v.connect(lp); v.start(t); v.stop(t + len + .05);
      if (k[3]) { const w = ctx.createOscillator(), q = ctx.createGain(); w.frequency.value = 6.2; q.gain.value = f * k[3]; w.connect(q); q.connect(v.frequency); w.start(t); w.stop(t + len + .05); }
    }
  }
  function playStep(m, at) {
    const per = m.bar * 8, part = FORM[Math.floor(step / per) % FORM.length], bar = Math.floor(step % per / m.bar), s = step % m.bar, half = m.bar / 2, { chords, tune } = m[part[0]], [c, third] = chords[bar], b = m.root + c, t = at + (s % 2 ? m.swing * m.beat : 0);
    // oom-pah: low note, short chord, low note, short chord
    if (s === 0 || s === half) pluck(t, (s ? b - 5 : b) - 12, m.beat * 1.7, .42);
    if (s === half - 2 || s === m.bar - 2 || (m.bar === 6 && (s === 2 || s === 5) && part[1] !== 'none')) [third, 7].forEach(n => pluck(t, b + 12 + n, m.beat * .8, .13));
    if (s % half === half - 1) tick1(t, s === m.bar - 1 ? 1500 : 1150, .12);
    // a little run at the end of every part
    if (bar === 7 && s >= m.bar - 3 && part[1] !== 'none') tick1(t, 900 + (s - m.bar + 3) * 220, .16);
    if (part[1] === 'none') { if (bar % 2 && s === half) wood(t, b + 24, .16); if (bar % 2 && s === half + 1) wood(t, b + 24 + third, .16); if (bar % 2 && s === half + 2) wood(t, b + 31, .16); return; }
    const n = tune[bar][s]; if (n === null) return; let gap = 1; while (s + gap < m.bar && tune[bar][s + gap] === null && gap < 3) gap++;
    if (part[1] === 'xylo') wood(t, m.root + 24 + n, .34); else lead(m.lead, t, m.root + 12 + n, m.beat * gap * .82);
  }
  function tick() {
    if (!ctx || ctx.state !== 'running') return;
    if (next < ctx.currentTime) next = ctx.currentTime + .05;
    while (next < ctx.currentTime + .4) { const m = M[world]; if (on.music) playStep(m, next); next += m.beat; step++; }
  }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : ctx.resume(); });

  window.SND = { start, play, world: w => { if (w !== world) step = 0; world = w; }, set(kind, v) { on[kind] = v; levels(); }, get on() { return on; } };
})();
