/* All sounds and music, made by code. Music and sound effects have their own switches. */
(function () {
  const LL = window.LL;
  let ac, sfx, mus, noise, on = { sfx: true, music: true }, playing = false, tick, step = 0, nextAt = 0, heat = 0, lastLand = 0;
  const hz = m => 440 * 2 ** ((m - 69) / 12);

  function wake() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
      ac = new C(); const squash = ac.createDynamicsCompressor(); squash.connect(ac.destination);
      sfx = ac.createGain(); mus = ac.createGain(); sfx.connect(squash); mus.connect(squash); levels();
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended' && !document.hidden) ac.resume();
    return true;
  }
  function levels() { if (!ac) return; sfx.gain.setTargetAtTime(on.sfx ? .8 : 0, ac.currentTime, .02); mus.gain.setTargetAtTime(on.music ? .34 : 0, ac.currentTime, .05); }
  function note(f, at, len, vol, type, out, slide) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, at); if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + len);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .006); g.gain.exponentialRampToValueAtTime(.0008, at + len); o.connect(g); g.connect(out || sfx); o.start(at); o.stop(at + len + .02);
  }
  function hiss(at, len, vol, kind, f1, f2, q, out) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = kind; b.Q.value = q || 1; b.frequency.setValueAtTime(f1, at); b.frequency.exponentialRampToValueAtTime(f2 || f1, at + len);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + Math.min(.03, len / 4)); g.gain.exponentialRampToValueAtTime(.0008, at + len); s.connect(b); b.connect(g); g.connect(out || sfx); s.start(at, Math.random()); s.stop(at + len + .02);
  }
  const SCALE = [62, 65, 67, 69, 72, 74, 77, 79, 81, 84, 86, 89, 91, 93, 96];
  const bell = (m, at, vol) => { note(hz(m), at, .5, vol, 'sine'); note(hz(m) * 3, at, .12, vol * .35, 'sine'); };
  const S = {
    pick(n) { const m = SCALE[Math.min(14, n - 1)]; note(hz(m), S.t, .16, .26, 'triangle'); note(hz(m) * 4, S.t, .04, .07, 'sine'); },
    drop() { note(330, S.t, .1, .16, 'triangle', null, 220); },
    clear() { note(392, S.t, .16, .14, 'triangle', null, 165); },
    bad() { note(147, S.t, .13, .3, 'square', null, 120); note(110, S.t + .12, .2, .3, 'square', null, 82); },
    none() { note(180, S.t, .07, .16, 'square'); },
    word(n) { const top = Math.min(8, n); for (let i = 0; i < top; i++) bell(SCALE[i + Math.max(0, n - 4)], S.t + i * .055, .2); hiss(S.t, .16, .16, 'highpass', 2500, 6000); },
    land() { if (S.t - lastLand < .05) return; lastLand = S.t; note(150 + Math.random() * 30, S.t, .09, .2, 'sine', null, 70); hiss(S.t, .04, .07, 'bandpass', 900, 500, 1); },
    crack() { hiss(S.t, .22, .3, 'bandpass', 1800, 400, 1.4); note(120, S.t, .2, .3, 'triangle', null, 50); },
    gold() { [86, 90, 93, 98].forEach((m, i) => bell(m, S.t + i * .07, .17)); },
    ice() { [98, 95, 91, 103].forEach((m, i) => note(hz(m), S.t + i * .06, .5, .11, 'sine')); hiss(S.t, .5, .1, 'highpass', 7000, 4000); },
    wild() { for (let i = 0; i < 8; i++) note(hz(70 + i * 3), S.t + i * .03, .14, .1, 'sawtooth'); },
    /* One rumble for a landslide, two waves and horns for a double, and a long roar with icy bells for an avalanche */
    slide(n) {
      const rocks = (at, k, low) => { for (let i = 0; i < k; i++) { const q = at + i * .075 + Math.random() * .03; note(low + Math.random() * 80, q, .15, .38, 'sine', null, 36); hiss(q, .05, .16, 'bandpass', 700 + Math.random() * 1600, 400, 2); } };
      hiss(S.t, .12, .5, 'bandpass', 2400, 500, 1.200);
      if (n === 1) { hiss(S.t, 1.200, .7, 'lowpass', 900, 90); rocks(S.t + .1, 9, 70);[50, 57, 62].forEach(m => note(hz(m), S.t + .12, 1, .12, 'sawtooth')); }
      if (n === 2) { hiss(S.t, .9, .75, 'lowpass', 1000, 110); hiss(S.t + .42, 1.300, .8, 'lowpass', 800, 70); rocks(S.t + .08, 7, 80); rocks(S.t + .5, 10, 60);[[50, 57, 62], [53, 60, 65, 69]].forEach((ch, i) => ch.forEach(m => note(hz(m), S.t + .1 + i * .42, i ? 1.300 : .4, .12, 'sawtooth'))); }
      if (n === 3) { note(62, S.t, 1.500, .7, 'sine', null, 26); hiss(S.t, 2.700, .9, 'lowpass', 1500, 60); hiss(S.t + .2, 2.200, .22, 'highpass', 2500, 7500); rocks(S.t + .1, 20, 55);[[50, 57, 62], [53, 60, 65], [55, 62, 67, 71], [57, 64, 69, 73, 81]].forEach((ch, i) => ch.forEach(m => note(hz(m), S.t + .12 + i * .26, i === 3 ? 1.700 : .3, .11, 'sawtooth')));[93, 97, 100, 105, 109].forEach((m, i) => bell(m, S.t + 1.050 + i * .08, .15)); }
    },
    beat(v) { note(58, S.t, .16, .2 + v * .2, 'sine', null, 40); note(52, S.t + .19, .18, .14 + v * .16, 'sine', null, 36); },
    relief() { [69, 74, 78].forEach((m, i) => note(hz(m), S.t + i * .07, .3, .1, 'triangle')); },
    cash(n) { for (let i = 0; i < Math.min(6, 1 + n); i++) note(hz(86 + i * 2), S.t + .1 + i * .045, .09, .08, 'triangle'); },
    warn() { note(hz(74), S.t, .14, .17, 'square'); note(hz(74), S.t + .2, .14, .17, 'square'); },
    teeter() { note(hz(81), S.t, .09, .2, 'square'); note(hz(76), S.t + .1, .12, .2, 'square'); },
    level() { [62, 69, 74, 77].forEach((m, i) => note(hz(m), S.t + i * .09, .3, .16, 'triangle')); },
    over() { [69, 65, 62, 57, 50].forEach((m, i) => note(hz(m), S.t + i * .14, .4, .2, 'triangle')); hiss(S.t, 1.300, .5, 'lowpass', 700, 70); },
    record() { [[74, 0], [74, .12], [74, .24], [81, .36], [79, .6], [81, .76], [86, .94]].forEach(([m, d]) => { bell(m, S.t + d, .26); note(hz(m - 12), S.t + d, .26, .13, 'square'); }); },
    ui() { note(hz(74), S.t, .07, .15, 'triangle'); note(hz(81), S.t + .05, .09, .12, 'triangle'); },
    tock() { note(900, S.t, .05, .14, 'square'); }
  };
  function play(name, a) { if (!on.sfx || !ac || ac.state !== 'running') return; S.t = ac.currentTime + .004; S[name](a); }

  /* Music: a round of four chords on a wooden pluck, bass and brushed snow. It speeds up a little with the level. */
  const CHORDS = [[50, 57, 60, 65, 69], [46, 53, 58, 62, 65], [53, 57, 60, 65, 72], [48, 55, 60, 64, 67]], PAT = [0, 3, 2, 4, 1, 3, 4, 2, 0, 4, 3, 2, 1, 4, 2, 3], TUNE = [74, 0, 0, 72, 0, 69, 0, 0, 74, 0, 77, 0, 0, 0, 0, 0, 72, 0, 0, 69, 0, 67, 0, 0, 65, 0, 67, 0, 69, 0, 0, 0];
  function music() {
    if (!playing || !on.music || !ac || ac.state !== 'running') { nextAt = 0; return; }
    if (nextAt < ac.currentTime) nextAt = ac.currentTime + .05;
    while (nextAt < ac.currentTime + .3) {
      const bar = Math.floor(step / 16), i = step % 16, ch = CHORDS[bar % 4], len = 60 / (94 + heat * 34) / 4, at = nextAt + (i % 2 ? len * .16 : 0);
      if (i % 2 === 0 || bar % 8 > 3) { const m = ch[PAT[i]] + 12; note(hz(m), at, .28, .2, 'triangle', mus); note(hz(m) * 4, at, .03, .05, 'sine', mus); }
      if (i === 0 || i === 6 || i === 10) note(hz(ch[0] - 12), at, .34, .42, 'triangle', mus);
      if (i % 4 === 2) hiss(at, .05, .1, 'highpass', 6500, 8000, 1, mus); if (i === 4 || i === 12) hiss(at, .11, .16, 'bandpass', 1700, 1200, 1, mus);
      const v = TUNE[step % 32]; if (v && bar % 16 > 7) { note(hz(v + 12), at, .55, .13, 'sine', mus); note(hz(v + 12) * 2, at, .3, .04, 'sine', mus); }
      step++; nextAt += len;
    }
  }
  LL.audio = {
    wake, play, on,
    set(k, v) { on[k] = v; levels(); },
    start() { playing = true; if (!tick) tick = setInterval(music, 90); },
    stop() { playing = false; },
    heat(v) { heat = Math.max(0, Math.min(1, v)); },
    sleep() { if (ac && ac.state === 'running') ac.suspend(); }
  };
})();
