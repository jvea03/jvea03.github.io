/* Monster Dominoes Pop: every sound, made by code. */
(function () {
  'use strict';
  let ac = null, fxBus, musBus, noise, timer = 0, beat = 0, when = 0;
  const on = { sfx: true, music: true };
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);

  function wake() {                      // browsers only allow sound after a tap or key
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { ac = new C(); } catch (e) { return; }
    const squash = ac.createDynamicsCompressor(); squash.connect(ac.destination);
    fxBus = ac.createGain(); musBus = ac.createGain(); fxBus.connect(squash); musBus.connect(squash);
    noise = ac.createBuffer(1, ac.sampleRate * .4, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    apply(); when = ac.currentTime + .1; timer = setInterval(play, 60);
  }
  function apply() { if (!ac) return; fxBus.gain.setTargetAtTime(on.sfx ? .55 : 0, ac.currentTime, .02); musBus.gain.setTargetAtTime(on.music ? .16 : 0, ac.currentTime, .05); }

  function tone(f, len, o) {
    if (!ac) return; o = o || {}; const t = (o.at || ac.currentTime) + (o.wait || 0), a = ac.createOscillator(), g = ac.createGain();
    a.type = o.type || 'sine'; a.frequency.setValueAtTime(f, t); if (o.to) a.frequency.exponentialRampToValueAtTime(o.to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.vol || .3, t + (o.soft || .006)); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    a.connect(g); g.connect(o.bus || fxBus); a.start(t); a.stop(t + len + .02);
  }
  function hiss(len, f, vol, wait, type) {
    if (!ac) return; const t = ac.currentTime + (wait || 0), s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; q.type = type || 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    s.connect(q); q.connect(g); g.connect(fxBus); s.start(t); s.stop(t + len);
  }
  /* each monster has its own little voice */
  const VOICE = [0, { n: 50, to: 45, type: 'sine', len: .22 }, { n: 74, to: 86, type: 'triangle', len: .1 }, { n: 43, to: 40, type: 'sawtooth', len: .16 }, { n: 79, to: 74, type: 'sine', len: .14 }, { n: 69, to: 76, type: 'triangle', len: .16 }];
  const S = {
    voice(k, wait) { const v = VOICE[k]; if (v) tone(hz(v.n), v.len, { to: hz(v.to), type: v.type, vol: k === 3 ? .1 : .22, wait }); },
    turn() { tone(520, .05, { type: 'triangle', to: 760, vol: .16 }); },
    move() { tone(300, .025, { type: 'triangle', vol: .06 }); },
    place() { hiss(.05, 1700, .5); tone(210, .09, { type: 'triangle', to: 110, vol: .5 }); tone(330, .05, { type: 'square', vol: .05, wait: .035 }); },
    no() { tone(170, .1, { type: 'square', vol: .09 }); tone(130, .14, { type: 'square', vol: .09, wait: .08 }); },
    pop(i, k, wait) { const n = 64 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][Math.min(9, i)]; tone(hz(n), .16, { type: 'triangle', to: hz(n + 7), vol: .28, wait }); hiss(.06, 2400, .16, wait); if (i < 2) S.voice(k, wait + .03); },
    combo(wait) { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => { tone(hz(n), .26, { type: 'square', vol: .07, wait: wait + i * .055 }); tone(hz(n + 12), .2, { vol: .1, wait: wait + i * .055 }); }); },
    crack(wait) { hiss(.09, 3200, .5, wait, 'highpass'); hiss(.07, 1200, .4, wait + .04); tone(900, .08, { type: 'triangle', to: 300, vol: .16, wait }); },
    clear(wait) { [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => tone(hz(n), .34, { type: 'triangle', vol: .2, wait: wait + i * .09 })); [48, 55, 60].forEach(n => tone(hz(n), .9, { type: 'triangle', vol: .14, wait: wait + .3 })); },
    goal() { [79, 83, 86, 91].forEach((n, i) => tone(hz(n), .3, { vol: .16, wait: .25 + i * .08 })); },
    tick() { tone(1200, .04, { type: 'square', vol: .06 }); },
    over() { [67, 64, 60, 55].forEach((n, i) => tone(hz(n), .4, { type: 'triangle', to: hz(n - 1), vol: .2, wait: i * .2 })); },
    done() { [60, 64, 67, 72].forEach((n, i) => tone(hz(n), .3, { type: 'triangle', vol: .2, wait: i * .1 })); },
    button() { tone(440, .06, { type: 'triangle', to: 660, vol: .16 }); }
  };

  /* music: a bouncy toy-box tune, plucks over an oom-pah bass. 32 steps, two halves */
  const CH = [[48, 64, 67, 72], [45, 60, 64, 69], [41, 60, 65, 69], [43, 59, 62, 67]];
  const TUNE = '7.4.5.4.2.0..... 5.3.4.3.2.4..... 7.4.5.4.9.7...5. 5.4.2.4.0.......'.replace(/ /g, '');
  const SCALE = [72, 74, 76, 77, 79, 81, 83, 84, 86, 88];
  let quiet = false;
  function play() {
    if (!ac || ac.state !== 'running') return;
    if (when < ac.currentTime) when = ac.currentTime + .05;
    while (when < ac.currentTime + .2) {
      const step = .145, i = beat % 64, c = CH[Math.floor(i / 16)], b = { at: when, bus: musBus };
      if (on.music && !quiet) {
        if (i % 4 === 0) tone(hz(c[0] + (i % 8 ? 7 : 0) - 12 * (i % 8 ? 1 : 0)), .26, { ...b, type: 'triangle', vol: .6 });
        if (i % 4 === 2) for (const n of c.slice(1)) tone(hz(n), .09, { ...b, type: 'triangle', vol: .13 });
        const n = TUNE[i]; if (n !== '.' && Math.floor(beat / 64) % 3 !== 2) { tone(hz(SCALE[+n]), .28, { ...b, vol: .42 }); tone(hz(SCALE[+n] + 12), .1, { ...b, vol: .1 }); }
      }
      when += step * (i % 2 ? .88 : 1.12); beat++;            // a touch of swing
    }
  }
  window.Sound = { wake, on, set(k, v) { on[k] = v; apply(); }, quiet(v) { quiet = v; }, sleep() { if (ac && ac.state === 'running') ac.suspend(); }, ...S };
})();
