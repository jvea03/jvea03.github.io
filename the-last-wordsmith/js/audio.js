/* Every sound is made here with the Web Audio API: no sound files. */
(function (root) {
  const LW = root.LW = root.LW || {};
  let ac = null, sfx, mus, noiseBuf, timer = 0, step = 0, next = 0, tune = null, want = null;
  const set = () => LW.game.settings;
  function levels() { if (!ac) return; const s = set(), on = s.mute ? 0 : 1; sfx.gain.setTargetAtTime(s.sfx * on * .7, ac.currentTime, .02); mus.gain.setTargetAtTime(s.music * on * .32, ac.currentTime, .05); }
  function wake() {
    if (!ac) {
      const C = root.AudioContext || root.webkitAudioContext; if (!C) return;
      try { ac = new C(); } catch (e) { return; }
      sfx = ac.createGain(); mus = ac.createGain(); sfx.gain.value = mus.gain.value = 0; const comp = ac.createDynamicsCompressor(); sfx.connect(comp); mus.connect(comp); comp.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      levels(); if (want) music(want);
    }
    if (ac.state === 'suspended') ac.resume();
  }
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function tone(n, at, len, o) {
    o = o || {}; const t = ac.currentTime + (at || 0), osc = ac.createOscillator(), g = ac.createGain(); osc.type = o.type || 'triangle'; osc.frequency.setValueAtTime(hz(n), t); if (o.to) osc.frequency.exponentialRampToValueAtTime(hz(o.to), t + len);
    const v = o.vol || .3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.att || .005)); g.gain.exponentialRampToValueAtTime(.0008, t + len); osc.connect(g); g.connect(o.out || sfx); osc.start(t); osc.stop(t + len + .02);
  }
  function hiss(at, len, f, o) { o = o || {}; const t = ac.currentTime + (at || 0), s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = o.type || 'bandpass'; b.frequency.setValueAtTime(f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + len); b.Q.value = o.q || 1; g.gain.setValueAtTime(o.vol || .3, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b); b.connect(g); g.connect(o.out || sfx); s.start(t, Math.random() * .5); s.stop(t + len + .02); }
  const arp = (ns, gap, len, o) => ns.forEach((n, i) => tone(n, i * gap, len, o));

  const S = {
    tile: i => tone(67 + [0, 2, 4, 7, 9, 12, 14, 16, 19][i || 0], 0, .12, { vol: .22 }), untile: () => tone(60, 0, .08, { vol: .15 }), click: () => { tone(72, 0, .05, { type: 'square', vol: .07 }); }, no: () => { tone(50, 0, .12, { type: 'square', vol: .09 }); tone(46, .08, .16, { type: 'square', vol: .09 }); },
    cast: n => { hiss(0, .28, 500, { to: 3000, vol: .12 }); arp([60, 64, 67, 72, 76, 79, 84].slice(0, Math.max(2, (n || 3) - 1)), .04, .2, { vol: .14 }); }, hit: k => { hiss(0, .14, 900 - k * 50, { to: 120, vol: .3 + k * .04 }); tone(46, 0, .16, { to: 30, vol: .4 }); }, crit: () => { hiss(0, .3, 2000, { to: 100, vol: .5 }); tone(50, 0, .3, { to: 26, vol: .6, type: 'square' }); arp([79, 84, 91], .04, .2, { vol: .16 }); },
    ouch: () => { tone(52, 0, .2, { to: 38, type: 'sawtooth', vol: .2 }); hiss(0, .12, 400, { vol: .3 }); }, blockd: () => { tone(84, 0, .12, { type: 'square', vol: .08 }); tone(91, 0, .2, { vol: .14 }); }, heal: () => arp([72, 76, 79, 84], .06, .3, { type: 'sine', vol: .2 }), shuffle: () => { for (let i = 0; i < 6; i++) hiss(i * .04, .04, 1800 + i * 200, { vol: .16 }); },
    fire: () => { hiss(0, .6, 500, { to: 1600, vol: .4 }); tone(40, 0, .5, { to: 52, type: 'sawtooth', vol: .12 }); }, frost: () => { arp([96, 91, 88, 84, 79], .05, .3, { type: 'sine', vol: .14 }); hiss(0, .4, 5000, { vol: .1 }); }, storm: () => { hiss(0, .8, 1500, { to: 80, vol: .6 }); tone(36, .05, .7, { to: 24, type: 'square', vol: .3 }); }, light: () => arp([72, 79, 84, 88, 91], .05, .6, { type: 'sine', vol: .16 }), nature: () => { arp([60, 62, 67, 69, 74], .06, .22, { vol: .18 }); hiss(0, .3, 1200, { vol: .1 }); }, water: () => { hiss(0, .7, 300, { to: 1400, vol: .34 }); arp([67, 71, 74], .1, .3, { type: 'sine', vol: .14 }); }, stone: () => { hiss(0, .4, 200, { vol: .6, type: 'lowpass' }); tone(34, 0, .4, { to: 26, vol: .6 }); }, shadow: () => { tone(58, 0, .6, { to: 40, type: 'sawtooth', vol: .16 }); tone(59, 0, .6, { to: 39, type: 'sawtooth', vol: .14 }); }, arcane: () => arp([69, 73, 76, 81, 85], .05, .3, { vol: .16 }),
    discover: () => { arp([60, 64, 67, 72, 76, 79, 84, 88], .07, .6, { vol: .18 }); arp([72, 76, 79], .62, 1, { type: 'sine', vol: .16 }); }, coin: () => { tone(83, 0, .08, { type: 'square', vol: .08 }); tone(88, .07, .22, { type: 'square', vol: .08 }); }, chest: () => { hiss(0, .2, 300, { vol: .3 }); arp([64, 68, 71, 76, 80, 83], .06, .3, { vol: .16 }); }, level: () => arp([60, 67, 72, 76, 79, 84], .08, .4, { type: 'square', vol: .08 }), win: () => [[67, 0], [67, .12], [67, .24], [72, .36], [71, .6], [72, .76], [76, .9]].forEach(q => { tone(q[0], q[1], .34, { type: 'square', vol: .08 }); tone(q[0] - 12, q[1], .34, { vol: .2 }); }), lose: () => arp([64, 60, 57, 52], .22, .6, { vol: .22 }), die: () => { tone(64, 0, .4, { to: 34, type: 'square', vol: .12 }); hiss(.05, .4, 1200, { to: 200, vol: .22 }); }, roar: () => { tone(38, 0, .9, { to: 28, type: 'sawtooth', vol: .36 }); tone(39.4, 0, .9, { to: 29, type: 'sawtooth', vol: .3 }); hiss(0, .9, 260, { vol: .4 }); }, warn: () => { tone(57, 0, .2, { type: 'square', vol: .08 }); tone(56, .16, .3, { type: 'square', vol: .08 }); }, curse: () => { tone(70, 0, .35, { to: 58, type: 'sawtooth', vol: .1 }); tone(64, .08, .35, { to: 52, type: 'sawtooth', vol: .1 }); }, talk: v => tone((v || 60) + Math.random() * 5, 0, .045, { type: 'square', vol: .035 }), star: () => arp([76, 80, 83, 88, 92, 95], .08, .5, { type: 'sine', vol: .2 }), crack: () => { hiss(0, .2, 4000, { vol: .4 }); arp([98, 93, 101], .03, .2, { vol: .12 }); },
  };
  /* A small music box: each tune is a scale, a chord walk and a mood. */
  const TUNES = {
    title: { root: 57, bpm: 74, ch: [0, 5, 3, 4], sc: [0, 2, 3, 5, 7, 8, 10], lead: .5, pad: 1 }, whisperwood: { root: 60, bpm: 88, ch: [0, 3, 4, 0, 5, 3, 1, 4], sc: [0, 2, 4, 5, 7, 9, 11], lead: .5 }, caverns: { root: 57, bpm: 78, ch: [0, 2, 5, 4], sc: [0, 2, 3, 5, 7, 9, 10], lead: .4, high: 12 }, library: { root: 62, bpm: 84, ch: [0, 5, 1, 4], sc: [0, 2, 3, 5, 7, 8, 11], lead: .55 }, kingdom: { root: 55, bpm: 92, ch: [0, 5, 2, 6], sc: [0, 2, 3, 5, 7, 8, 10], lead: .5, march: 1 }, silent: { root: 54, bpm: 62, ch: [0, 1, 5, 0], sc: [0, 1, 3, 5, 7, 8, 10], lead: .28, pad: 1 },
    boss: { root: 50, bpm: 126, ch: [0, 0, 5, 4], sc: [0, 2, 3, 5, 7, 8, 11], lead: .62, march: 1, drive: 1 }, hollow: { root: 49, bpm: 112, ch: [0, 5, 1, 4], sc: [0, 1, 3, 5, 7, 8, 11], lead: .5, march: 1, drive: 1 }, end: { root: 60, bpm: 80, ch: [0, 4, 5, 3], sc: [0, 2, 4, 5, 7, 9, 11], lead: .7, pad: 1 },
  };
  function music(id) { want = id; if (!ac) return; if (tune === TUNES[id]) return; tune = TUNES[id] || null; step = 0; next = ac.currentTime + .1; clearInterval(timer); if (tune) timer = setInterval(tick, 60); }
  function tick() {
    if (!tune || document.hidden || ac.state !== 'running') { next = Math.max(next, ac.currentTime + .05); return; }
    if (set().mute || !set().music) { next = ac.currentTime + .1; return; }
    const T = tune, beat = 60 / T.bpm / 2, deg = d => T.root + T.sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
    while (next < ac.currentTime + .25) {
      const at = Math.max(0, next - ac.currentTime), bar = Math.floor(step / 8), c = T.ch[bar % T.ch.length], b = step % 8, o = { out: mus };
      if (b === 0) { tone(deg(c) - 24, at, beat * 6, { ...o, vol: .5 }); if (T.pad) [0, 2, 4].forEach(k => tone(deg(c + k) - 12, at, beat * 9, { ...o, type: 'sine', vol: .16, att: beat * 2 })); }
      if (b % 2 === 0 || T.drive) tone(deg(c + [0, 2, 4, 2, 4, 2, 7, 4][b]) - (T.drive ? 12 : 0), at, beat * 1.6, { ...o, vol: T.drive ? .2 : .16 });
      const r = Math.sin(bar % 8 * 12.9 + b * 78.2) * 43758.5, q = r - Math.floor(r); if (q < T.lead && !(bar % 4 === 3 && b > 4)) tone(deg(c + [0, 2, 4, 5, 7, 4][Math.floor(q * 97) % 6]) + (T.high || 0), at, beat * 2.2, { ...o, type: T.drive ? 'square' : 'sine', vol: T.drive ? .05 : .2 });
      if (T.march && (b === 0 || b === 4)) hiss(at, .08, 160, { out: mus, vol: .5, type: 'lowpass' }); if (T.drive && b % 4 === 2) hiss(at, .05, 3000, { out: mus, vol: .16 });
      step++; next += beat;
    }
  }
  LW.audio = { wake, levels, music, play(n, a) { if (!ac || set().mute || !set().sfx || ac.state !== 'running') return; try { S[n] && S[n](a); } catch (e) { /* a sound failing must never stop the game */ } } };
})(typeof window === 'undefined' ? globalThis : window);
