// All sound is made here from scratch: no files, nothing borrowed. The tune is an original storybook polka.
(function (root) {
  const B = root.FTB = root.FTB || {}; let ac = null, out, fxBus, muBus, hiss, on = { sound: true, music: true }, timer = 0, next = 0, step = 0, mode = '';
  const now = () => ac.currentTime;
  function wake() {
    if (!ac) {
      const A = root.AudioContext || root.webkitAudioContext; if (!A) return; ac = new A();
      out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.connect(ac.destination); fxBus = ac.createGain(); fxBus.gain.value = on.sound ? .75 : 0; fxBus.connect(out); muBus = ac.createGain(); muBus.gain.value = on.music ? .32 : 0; muBus.connect(out);
      hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      timer = setInterval(tick, 60);
    }
    if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {});
  }
  function env(bus, v, t, a, d) { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(bus); return g; }
  function tone(f0, f1, d, v, type, delay, bus) { const t = now() + (delay || 0), o = ac.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); o.connect(env(bus || fxBus, v, t, .004, d)); o.start(t); o.stop(t + d + .05); }
  function noise(d, v, f0, f1, q, delay, kind, bus) { const t = now() + (delay || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = hiss; s.loop = true; f.type = kind || 'bandpass'; f.Q.value = q || 1; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); s.connect(f); f.connect(env(bus || fxBus, v, t, .005, d)); s.start(t, Math.random() * .5); s.stop(t + d + .05); }
  const S = {
    swish() { noise(.11, .28, 900, 2600, 1.2); }, swing() { noise(.24, .42, 380, 1900, 1.1); }, dash() { noise(.36, .4, 500, 3000, .8); tone(220, 620, .25, .12, 'triangle'); },
    bite() { noise(.16, .3, 300, 900, 1); tone(110, 190, .2, .22, 'sawtooth'); }, huff() { noise(.26, .45, 600, 2600, .8, .16); }, blow() { noise(.75, .5, 260, 1500, .7, .12); }, howl() { tone(210, 520, .5, .2, 'sawtooth', .05); tone(520, 330, .8, .2, 'sawtooth', .5); noise(1.6, .45, 200, 1400, .6, .6); },
    ult() { [392, 523, 659, 784].forEach((f, i) => tone(f, f, .3, .22, 'triangle', i * .07)); noise(.5, .2, 2000, 6000, .6, .1); }, shot() { noise(.12, .22, 700, 1700, 1.2); },
    hit() { tone(210, 70, .13, .55, 'triangle'); noise(.08, .42, 1700, 500, .8); }, big() { tone(170, 42, .3, .85, 'sine'); noise(.18, .6, 1300, 220, .6); tone(620, 170, .16, .2, 'square'); }, huge() { tone(140, 30, .5, 1, 'sine'); noise(.4, .75, 1600, 120, .5); [880, 1175, 1480].forEach((f, i) => tone(f, f * .98, .3, .09, 'sine', .06 + i * .05)); },
    build() { for (let i = 0; i < 5; i++) { noise(.05, .4, 900 + i * 160, 400, 1.4, i * .055); tone(170 + i * 34, 120 + i * 30, .06, .3, 'square', i * .055); } }, smash() { noise(.45, .7, 1500, 160, .5); [0, .06, .13, .21].forEach((d, i) => tone(190 - i * 26, 60, .12, .4, 'square', d)); }, chipwall() { noise(.09, .5, 1300, 420, 1.1); tone(200, 90, .1, .4, 'square'); },
    roll() { for (let i = 0; i < 5; i++) { tone(150 + i * 12, 80, .09, .4, 'sine', i * .1); noise(.07, .2, 420, 200, .8, i * .1); } }, egg() { [2100, 1650, 1300].forEach((f, i) => noise(.05, .5, f, f * .5, 2.5, i * .06)); tone(660, 220, .2, .2, 'triangle', .1); },
    horn() { [[392, 0, .12], [523, .13, .12], [659, .26, .12], [784, .4, .42]].forEach(([f, d, l]) => { tone(f, f, l, .24, 'sawtooth', d); tone(f * 2, f * 2, l, .07, 'square', d); }); }, hooves() { [0, .07, .16].forEach(d => { tone(300, 130, .05, .3, 'square', d); noise(.04, .22, 1100, 500, 1.6, d); }); },
    toss() { noise(.14, .28, 600, 1500, 1.1); tone(330, 520, .12, .14, 'triangle'); }, tink() { [1760, 2637].forEach((f, i) => tone(f, f, .22, .16, 'sine', i * .05)); }, mirror() { [1319, 1976, 2637, 3136].forEach((f, i) => tone(f, f * 1.01, .3, .15, 'sine', i * .035)); noise(.16, .35, 3800, 1800, 1.4); tone(240, 90, .16, .4, 'triangle'); }, shatter() { noise(.5, .6, 5200, 1400, .6); [2900, 2300, 3400, 1900, 2600].forEach((f, i) => tone(f, f * .8, .12, .13, 'triangle', i * .05)); }, rise() { noise(.4, .3, 240, 900, .8); tone(110, 330, .4, .24, 'triangle'); },
    poison() { [440, 415, 392, 330].forEach((f, i) => tone(f, f * .9, .11, .18, 'square', i * .07)); }, sting() { tone(300, 190, .08, .13, 'square'); }, squish() { noise(.14, .45, 900, 220, 1.6); tone(200, 80, .1, .3, 'sine'); },
    sparkle() { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, f, .14, .11, 'sine', i * .04)); }, bounce() { tone(520, 880, .09, .16, 'triangle'); }, whistle() { tone(1500, 420, .62, .1, 'sine'); }, sputter() { [0, .09, .2].forEach(d => { noise(.05, .3, 1400, 500, 1.5, d); tone(700, 300, .05, .12, 'square', d); }); },
    odd() { noise(.35, .4, 500, 3200, .7); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f * 1.02, .2, .14, 'triangle', i * .05)); tone(180, 420, .2, .2, 'square', .3); }, tock() { tone(1200, 900, .04, .18, 'square'); }, twelve() { [0, .16, .32].forEach(d => { tone(523, 520, .7, .26, 'sine', d); tone(1318, 1310, .4, .09, 'sine', d); }); },
    sprout() { noise(.22, .4, 300, 1600, 1.2); tone(140, 640, .22, .3, 'triangle'); [0, .05, .1].forEach((d, i) => tone(330 + i * 130, 500 + i * 160, .06, .12, 'square', d)); }, chop() { noise(.07, .6, 1800, 500, 1.2); tone(240, 90, .09, .45, 'square'); noise(.4, .3, 500, 160, .7, .1); }, ride() { tone(260, 1040, .4, .2, 'triangle'); }, steal() { [1568, 2093, 1760, 2637].forEach((f, i) => tone(f, f, .08, .14, 'square', i * .05)); },
    stomp1() { tone(120, 46, .16, .6, 'sine'); noise(.1, .3, 500, 150, .7); }, stomp2() { tone(110, 42, .22, .75, 'sine'); noise(.14, .4, 560, 140, .7); }, stomp3() { tone(100, 38, .3, .9, 'sine'); noise(.2, .5, 640, 120, .6); }, stomp4() { tone(92, 28, .55, 1, 'sine'); noise(.45, .7, 900, 90, .5); tone(180, 60, .2, .3, 'square'); }, mum() { tone(660, 170, 1, .14, 'triangle'); noise(1, .22, 1400, 200, .6); },
    stir() { [0, .1, .2].forEach((d, i) => { tone(520 + i * 60, 480 + i * 60, .06, .12, 'triangle', d); noise(.05, .12, 900, 600, 1.6, d); }); }, ding() { [1319, 1976].forEach((f, i) => tone(f, f, .34, .24, 'sine', i * .06)); }, boil() { [0, .07, .15].forEach(d => tone(240, 420, .07, .16, 'sine', d)); noise(.3, .18, 3000, 5000, .8); }, splat() { noise(.16, .5, 700, 180, 1.4); tone(180, 70, .12, .35, 'sine'); }, slosh() { noise(.4, .55, 400, 2400, .8); [659, 988, 1319].forEach((f, i) => tone(f, f * 1.01, .22, .14, 'triangle', .06 + i * .05)); }, steam() { noise(.6, .5, 5200, 2600, .7); tone(1700, 2300, .4, .1, 'sine'); },
    cub() { tone(300, 460, .1, .24, 'sawtooth'); tone(420, 330, .12, .2, 'sawtooth', .11); }, cling() { tone(520, 700, .08, .2, 'triangle'); tone(700, 520, .1, .2, 'triangle', .09); noise(.08, .3, 600, 300, 1); }, growl() { tone(120, 70, .5, .4, 'sawtooth'); tone(170, 90, .4, .25, 'sawtooth', .1); noise(.5, .3, 400, 160, .7); }, scuffle() { noise(.09, .45, 1300, 400, 1); tone(200 + Math.random() * 160, 90, .1, .4, 'triangle'); },
    boing() { tone(180, 700, .2, .3, 'triangle'); tone(620, 300, .16, .18, 'triangle', .16); }, swap() { [330, 440, 587, 784].forEach((f, i) => tone(f, f * 1.12, .07, .2, 'square', i * .045)); noise(.2, .2, 800, 2400, 1); }, oink() { tone(210, 150, .08, .3, 'sawtooth'); tone(240, 160, .09, .3, 'sawtooth', .11); }, squeal() { tone(700, 1250, .28, .16, 'sawtooth'); tone(1200, 500, .22, .14, 'sawtooth', .26); }, bubble() { [0, .08, .15, .24].forEach((d, i) => tone(260 + i * 50, 480 + i * 60, .06, .18, 'sine', d)); }, hammer() { noise(.04, .4, 2200, 900, 1.6); tone(620, 300, .05, .3, 'square'); },
    squirt() { noise(.26, .4, 700, 240, 2.2); tone(260, 110, .22, .2, 'sawtooth'); }, slip() { tone(900, 240, .34, .26, 'sine'); tone(300, 820, .1, .14, 'triangle', .02); }, squash() { tone(260, 60, .3, .55, 'sine'); noise(.2, .45, 600, 120, .8); tone(180, 420, .16, .2, 'triangle', .22); },
    block() { tone(420, 260, .07, .3, 'square'); noise(.07, .3, 2600, 1500, 2); }, crack() { noise(.35, .6, 3200, 500, .7); [1400, 1050, 700].forEach((f, i) => tone(f, f * .7, .16, .16, 'square', i * .07)); },
    jump() { tone(250, 560, .15, .2, 'triangle'); }, land() { noise(.07, .22, 360, 160, .8); }, thud() { tone(120, 38, .22, .6, 'sine'); noise(.14, .3, 500, 130, .7); }, step() { noise(.12, .2, 1500, 700, .9); tone(300, 380, .07, .08, 'triangle'); }, suck() { noise(.95, .42, 1700, 240, .8, .15); tone(330, 130, .8, .1, 'sawtooth', .15); }, grab() { noise(.08, .4, 900, 300, 1); tone(330, 220, .09, .3, 'square'); }, free() { tone(420, 840, .12, .25, 'square'); noise(.12, .3, 2400, 1200, 1); },
    page() { noise(.42, .32, 700, 4200, .5); noise(.16, .2, 3200, 900, .7, .3); }, bell() { [784, 1568, 2349].forEach((f, i) => tone(f, f, .9 - i * .2, .24 / (i + 1), 'sine')); tone(784, 784, .9, .2, 'sine', .22); }, ko() { [523, 415, 330, 262].forEach((f, i) => tone(f, f * .97, .22, .25, 'square', i * .11)); tone(130, 40, .7, .6, 'sine', .44); }, hurry() { tone(988, 988, .1, .2, 'square'); tone(988, 988, .1, .2, 'square', .16); },
    click() { tone(520, 700, .06, .18, 'triangle'); }, move() { tone(380, 420, .035, .1, 'triangle'); }, win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, i === 5 ? .6 : .16, .26, 'triangle', i * .12)); }, lose() { [440, 392, 349, 294].forEach((f, i) => tone(f, f * .98, .3, .2, 'triangle', i * .2)); }
  };
  // Tune: D minor, two beats to the bar, 16 bars. Numbers are semitones from D4; '.' rests, '-' holds.
  const LEAD = '0 . 3 . 7 . 3 . 8 7 5 3 2 - . . 2 . 5 . 8 . 5 . 7 8 7 5 3 - . . 0 . 3 . 7 . 12 . 10 8 7 5 8 - . 7 5 . 3 . 2 . -1 . 0 - - . . . . . 12 . 12 10 8 . 7 . 8 . 8 7 5 - . . 10 . 10 8 7 . 5 . 7 5 3 2 3 - . . 0 2 3 5 7 . 7 . 8 10 8 7 5 . . . 7 5 3 2 -1 . 2 . 0 - - . 0 . . .'.split(' ');
  const BASS = [0, 0, -5, -5, -5, -5, 0, 0, 0, 0, 5, 5, -5, -5, 0, 0, 8, 8, 5, 5, -2, -2, 3, 3, 0, 0, 5, 5, -5, -5, 0, 0], CHORD = { 0: [0, 3, 7], '-5': [-1, 2, 5], 5: [5, 8, 12], 8: [3, 8, 12], '-2': [2, 5, 10], 3: [3, 7, 10] };
  const hz = n => 293.66 * Math.pow(2, n / 12);
  function tick() {
    if (!mode || !on.music || !ac || ac.state !== 'running') { next = 0; return; } const big = mode === 'boss', fight = big || mode === 'fight', beat = big ? .106 : fight ? .118 : .152; if (next < now()) next = now() + .05;
    while (next < now() + .2) {
      const d = next - now(), i = step % 128, n = LEAD[i], b = BASS[i >> 2]; let hold = 1; while (LEAD[(i + hold) % 128] === '-') hold++;
      if (n !== '.' && n !== '-') { tone(hz(+n), hz(+n), beat * hold * 1.25, .3, 'triangle', d, muBus); if (fight) tone(hz(+n + 12), hz(+n + 12), beat * hold * .7, .06, 'square', d, muBus); }
      if (i % 4 === 0) tone(hz(b - 24), hz(b - 24), beat * 1.7, .55, 'triangle', d, muBus); if (i % 4 === 2) { for (const c of CHORD[b]) tone(hz(c), hz(c), beat * .7, .09, 'square', d, muBus); if (fight) noise(.05, .18, 5000, 7000, .8, d, 'highpass', muBus); }
      if (big && i % 16 === 0) { tone(hz(b - 12), hz(b - 12), beat * 14, .22, 'sawtooth', d, muBus); tone(hz(b - 5), hz(b - 5), beat * 14, .12, 'sawtooth', d, muBus); }
      if (fight && i % (big ? 4 : 8) === 0) tone(110, 45, .1, .5, 'sine', d, muBus);
      step++; next += beat;
    }
  }
  B.audio = {
    kit: { S, tone, noise },
    wake, play(n) { if (ac && on.sound && ac.state === 'running' && S[n]) S[n](); }, music(m) { if (m !== mode) { mode = m; step = 0; next = 0; } },
    set(k, v) { on[k] = v; if (ac) (k === 'sound' ? fxBus : muBus).gain.setTargetAtTime(v ? (k === 'sound' ? .75 : .32) : 0, now(), .03); }, duck(v) { if (ac && on.music) muBus.gain.setTargetAtTime(v ? .1 : .32, now(), .1); },
    sleep(h) { if (ac) h ? ac.suspend() : ac.resume().catch(() => {}); }
  };
})(window);
