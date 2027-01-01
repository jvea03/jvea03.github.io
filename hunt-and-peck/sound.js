// All sound is made on the spot. Every right key plays the next note of a tune, so steady typing sounds like music.
window.Sound = (() => {
  let ac, out, band, vol = .7, mus = .35, on = false, due = 0, beat = 0, noise;
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  function wake() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
      out = ac.createGain(); band = ac.createGain(); out.connect(ac.destination); band.connect(ac.destination); level();
      noise = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  }
  function level(v = vol, m = mus) { vol = v; mus = m; if (ac) { out.gain.value = vol * .5; band.gain.value = mus * .3; } }
  function tone(f, len, type = 'triangle', amp = .4, to = f, wait = 0, bus = out) { if (!ac) return; const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len + .02); }
  function puff(len, f, amp, q = 1, wait = 0) { if (!ac) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b).connect(g).connect(out); s.start(t); s.stop(t + len); }
  const SCALE = [67, 69, 71, 74, 76, 79, 81, 83, 86, 88];
  const fx = {
    peck: n => { puff(.035, 2600, .5, 1.2); tone(hz(SCALE[n % SCALE.length]), .16, 'triangle', .28); },
    oops: () => { tone(330, .07, 'square', .12, 250); tone(290, .12, 'square', .12, 180, .08); },
    egged: () => { puff(.18, 700, .8, .8, .1); tone(500, .2, 'sine', .3, 130, .1); },
    corn: () => { puff(.05, 1500, .6); tone(620, .1, 'sine', .3, 1100); },
    steal: () => { tone(420, .5, 'sawtooth', .16, 110); }, throw: () => tone(300, .25, 'sine', .2, 800),
    wave: () => [67, 71, 74].forEach((n, i) => tone(hz(n), .18, 'square', .1, hz(n), i * .1)),
    ready: () => [74, 79, 83].forEach((n, i) => tone(hz(n), .2, 'triangle', .25, hz(n), i * .07)),
    crow: () => { [[520, 640, 0, .13], [660, 700, .16, .1], [700, 760, .29, .1], [820, 900, .42, .3], [900, 420, .72, .4]].forEach(([a, b, w, l]) => { tone(a, l, 'sawtooth', .22, b, w); tone(a * 1.5, l, 'square', .06, b * 1.5, w); }); },
    jam: () => { for (let i = 0; i < 5; i++) puff(.05, 900 + i * 300, .7, 3, i * .06); }, bossin: () => [43, 43, 46, 42].forEach((n, i) => tone(hz(n), .3, 'sawtooth', .22, hz(n), i * .22)),
    won: () => [67, 71, 74, 79, 74, 79, 83].forEach((n, i) => tone(hz(n), .3, 'triangle', .35, hz(n), i * .12)), lost: () => [67, 65, 62, 59, 55].forEach((n, i) => tone(hz(n), .35, 'triangle', .3, hz(n), i * .2)),
  };
  // A banjo roll over G, C, G, D.
  const CH = [[55, 59, 62, 67], [60, 64, 67, 72], [55, 59, 62, 67], [62, 66, 69, 74]], ROLL = [0, 2, 3, 1, 2, 3, 0, 2];
  function tick() { if (!ac || !on || !mus) { due = 0; return; } const now = ac.currentTime; if (due < now) due = now + .05; while (due < now + .25) { const c = CH[(beat >> 4) % 4], w = due - now; if (beat % 4 !== 3 || beat % 8 === 7) tone(hz(c[ROLL[beat % 8]] + 12), .22, 'sawtooth', .13, hz(c[ROLL[beat % 8]] + 12), w, band); if (beat % 4 === 0) tone(hz(c[beat % 8 ? 2 : 0] - 24 + (beat % 8 ? 0 : 12)), .3, 'triangle', .5, hz(c[0] - 12), w, band); beat++; due += .15; } }
  setInterval(tick, 90);
  function speak(text) { try { if (!vol) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = .85; u.volume = Math.min(1, vol + .3); u.lang = navigator.language && navigator.language.startsWith('en') ? navigator.language : document.documentElement.lang; speechSynthesis.speak(u); } catch {} }
  return { wake, level, speak, play: (k, n) => { if (ac && fx[k]) fx[k](n); }, music: v => { on = v; }, hush: () => { try { speechSynthesis.cancel(); } catch {} } };
})();
