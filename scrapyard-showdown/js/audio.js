/* All sound is synthesised with Web Audio, so there are no sound files to license or download. */
(function () {
  const SS = window.SS;
  let ctx = null, master, sfx, music, noise, engine = null, musicTimer = null, step = 0, nextAt = 0, wantMusic = false;
  const vol = () => SS.progress.save.settings;

  function ready() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); sfx = ctx.createGain(); music = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    sfx.connect(master); music.connect(master); master.connect(comp); comp.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    apply();
    return true;
  }
  function apply() {
    if (!ctx) return;
    master.gain.value = vol().master; sfx.gain.value = vol().sfx; music.gain.value = vol().music * 0.35;
  }

  function tone(freq, dur, type = 'square', gain = 0.2, slide = 0, out = sfx, at = 0) {
    const t = at || ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  function hiss(dur, freq, gain = 0.3, type = 'lowpass', slide = 0, out = sfx, at = 0) {
    const t = at || ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = type; f.frequency.setValueAtTime(freq, t);
    if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  const SOUNDS = {
    crash: v => { hiss(0.28, 900 + v * 2500, 0.25 + v * 0.5, 'lowpass', -600); tone(130 - v * 60, 0.22, 'sine', 0.25 + v * 0.4, -70); tone(520 + Math.random() * 500, 0.08, 'square', 0.07 * v); },
    bump: v => { hiss(0.14, 600, 0.2 * v + 0.05); tone(95, 0.12, 'sine', 0.25 * v, -40); },
    smash: v => { hiss(0.2, 2200, 0.22 * v, 'bandpass', -1200); tone(220, 0.1, 'triangle', 0.14 * v, -120); },
    cannon: v => { for (let i = 0; i < 3; i++) tone(300, 0.09, 'sine', 0.22 * v, -200, sfx, ctx.currentTime + i * 0.06); },
    glove: v => { tone(160, 0.35, 'sawtooth', 0.16 * v, 420); },
    punch: v => { hiss(0.18, 1500, 0.4 * v); tone(90, 0.25, 'sine', 0.5 * v, -50); },
    spinner: v => { tone(200, 0.5, 'sawtooth', 0.1 * v, 600); },
    grind: v => { hiss(0.12, 3800, 0.18 * v, 'bandpass'); tone(700, 0.08, 'sawtooth', 0.05 * v, -300); },
    magnet: v => { tone(180, 0.7, 'sine', 0.2 * v, 500); tone(184, 0.7, 'square', 0.04 * v, 500); },
    oil: v => { tone(240, 0.12, 'sine', 0.25 * v, -150); tone(170, 0.16, 'sine', 0.25 * v, -100, sfx, ctx.currentTime + 0.1); },
    saw: v => { tone(900, 0.35, 'sawtooth', 0.09 * v, 700); hiss(0.25, 4200, 0.14 * v, 'bandpass'); },
    ping: v => { tone(1500 + Math.random() * 500, 0.1, 'triangle', 0.12 * v, -300); },
    rocket: v => { hiss(0.7, 700, 0.3 * v, 'bandpass', 2600); tone(500, 0.6, 'sine', 0.12 * v, 1100); },
    boom: v => { hiss(0.55, 1300, 0.6 * v, 'lowpass', -1100); tone(95, 0.5, 'sine', 0.6 * v, -60); },
    flame: v => { hiss(1.3, 900, 0.3 * v, 'bandpass', 500); },
    mine: v => { tone(300, 0.14, 'square', 0.08 * v, -120); },
    raspberry: v => { for (let i = 0; i < 7; i++) tone(115 - i * 6, 0.07, 'sawtooth', 0.28 * v, -20, sfx, ctx.currentTime + i * 0.055); },
    bees: v => { for (let i = 0; i < 6; i++) tone(210 + (i % 2) * 34, 0.18, 'sawtooth', 0.07 * v, 20, sfx, ctx.currentTime + i * 0.13); },
    zap: v => { for (let i = 0; i < 5; i++) { tone(1800 - i * 220, 0.07, 'square', 0.1 * v, -900, sfx, ctx.currentTime + i * 0.05); } hiss(0.3, 5000, 0.25 * v, 'highpass'); },
    vac: v => { hiss(1.1, 400, 0.4 * v, 'bandpass', 2400); tone(120, 1.1, 'sawtooth', 0.09 * v, 260); },
    dig: v => { hiss(0.8, 350, 0.45 * v); tone(80, 0.8, 'sawtooth', 0.16 * v, 60); },
    decree: v => { [392, 523, 659, 784].forEach((f, i) => tone(f, i === 3 ? 0.4 : 0.12, 'sawtooth', 0.1 * v, 0, sfx, ctx.currentTime + i * 0.11)); },
    whistle: v => { tone(1500, 0.7, 'sine', 0.1 * v, -1100); },
    boing: v => { tone(190, 0.3, 'triangle', 0.35 * v, 700); tone(380, 0.18, 'square', 0.06 * v, 500); },
    pad: v => { tone(420, 0.25, 'square', 0.08 * v, 900); hiss(0.3, 900, 0.14 * v, 'bandpass', 2000); },
    chomp: v => { hiss(0.2, 900, 0.5 * v); tone(70, 0.3, 'square', 0.3 * v, -30); },
    burp: v => { tone(120, 0.55, 'sawtooth', 0.3 * v, -50); tone(90, 0.5, 'square', 0.12 * v, -30); },
    crown: () => { [784, 988, 1175].forEach((f, i) => tone(f, 0.16, 'triangle', 0.14, 0, sfx, ctx.currentTime + i * 0.08)); },
    turbo: v => { hiss(0.9, 500, 0.3 * v, 'bandpass', 2600); },
    quake: v => { tone(140, 0.45, 'triangle', 0.35 * v, 500); },
    rev: v => { for (let i = 0; i < 3; i++) tone(60, 0.3, 'sawtooth', 0.24 * v, 130, sfx, ctx.currentTime + i * 0.3); },
    roar: v => { for (const f of [98, 123, 147]) tone(f, 1.1, 'sawtooth', 0.16 * v, -30); hiss(0.9, 500, 0.3 * v); },
    slam: v => { hiss(0.6, 700, 0.7 * v, 'lowpass', -550); tone(62, 0.6, 'sine', 0.7 * v, -30); },
    daze: v => { [880, 740, 880, 740, 620].forEach((f, i) => tone(f, 0.16, 'sine', 0.16 * v, -40, sfx, ctx.currentTime + i * 0.14)); },
    hop: v => { tone(170, 0.35, 'triangle', 0.3 * v, 600); },
    horn: v => { for (const f of [233, 294, 349]) tone(f, 0.7, 'sawtooth', 0.14 * v); },
    shield: v => { tone(500, 0.5, 'sine', 0.2 * v, 700); tone(750, 0.5, 'sine', 0.1 * v, 700); },
    slip: v => { tone(900, 0.4, 'triangle', 0.14 * v, -650); },
    land: v => { hiss(0.2, 420, 0.3 * v); tone(75, 0.18, 'sine', 0.35 * v, -30); },
    pickup: () => { [660, 880, 1320].forEach((f, i) => tone(f, 0.12, 'square', 0.09, 0, sfx, ctx.currentTime + i * 0.06)); },
    ko: v => { hiss(0.7, 1200, 0.5 * v, 'lowpass', -1000); tone(200, 0.6, 'sawtooth', 0.2 * v, -160); tone(70, 0.5, 'sine', 0.5 * v, -30); },
    quack: v => { tone(520, 0.14, 'sawtooth', 0.18 * v, -180); tone(440, 0.18, 'sawtooth', 0.18 * v, -200, sfx, ctx.currentTime + 0.16); },
    click: () => tone(620, 0.05, 'square', 0.08, 120),
    buy: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, 'triangle', 0.16, 0, sfx, ctx.currentTime + i * 0.07)); },
    nope: () => tone(160, 0.2, 'square', 0.1, -60),
    count: () => tone(440, 0.18, 'square', 0.14),
    go: () => { tone(880, 0.4, 'square', 0.16); tone(1100, 0.4, 'square', 0.1); },
    win: () => { [523, 523, 523, 659, 784, 1046].forEach((f, i) => tone(f, i === 5 ? 0.6 : 0.14, 'square', 0.14, 0, sfx, ctx.currentTime + i * 0.13)); },
    lose: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.2, 0, sfx, ctx.currentTime + i * 0.2)); },
    storm: () => { hiss(2, 300, 0.4, 'lowpass', 900); tone(110, 1.4, 'sawtooth', 0.12, -30); },
  };

  /* A bouncy 8-bar junkyard groove, scheduled a little ahead of time. */
  const BASS = [45, 0, 45, 52, 0, 45, 48, 50, 45, 0, 45, 52, 0, 55, 52, 48, 41, 0, 41, 48, 0, 41, 45, 48, 43, 0, 43, 50, 0, 43, 47, 50];
  const LEAD = [69, 0, 0, 72, 0, 76, 0, 0, 74, 0, 72, 0, 69, 0, 0, 0, 65, 0, 0, 69, 0, 72, 0, 0, 71, 0, 67, 0, 62, 0, 0, 0];
  /* Same band, different mood: semitones up, seconds per step, lead sound. */
  const MOODS = { rusty: [0, 0.155, 'square'], frost: [5, 0.16, 'triangle'], neon: [3, 0.14, 'square'], works: [-3, 0.15, 'sawtooth'], boss: [-5, 0.125, 'sawtooth'] };
  let mood = MOODS.rusty;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function schedule() {
    if (!ctx || !wantMusic || ctx.state !== 'running') return;
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
    while (nextAt < ctx.currentTime + 0.3) {
      const i = step % 32;
      if (BASS[i]) tone(hz(BASS[i] - 12 + mood[0]), 0.19, 'triangle', 0.55, 0, music, nextAt);
      if (LEAD[i] && step % 64 >= 32) tone(hz(LEAD[i] + mood[0]), 0.22, mood[2], mood[2] === 'triangle' ? 0.26 : 0.12, 0, music, nextAt);
      if (i % 4 === 0) tone(120, 0.12, 'sine', 0.7, -70, music, nextAt);
      if (i % 8 === 4) hiss(0.1, 1800, 0.25, 'highpass', 0, music, nextAt);
      if (i % 2) hiss(0.03, 7000, 0.1, 'highpass', 0, music, nextAt);
      step++; nextAt += mood[1];
    }
  }

  SS.audio = {
    unlock() { if (ready() && !musicTimer) musicTimer = setInterval(schedule, 80); },
    apply,
    play(name, v = 1) { if (ctx && ctx.state === 'running' && v > 0.03) SOUNDS[name](SS.clamp(v, 0, 1)); },
    music(on, theme) { wantMusic = on; mood = MOODS[theme] || MOODS.rusty; },
    suspend(on) { if (ctx) { if (on) ctx.suspend(); else ctx.resume(); } },
    /* The player's engine drone: pitch follows speed. Pass null to stop it. */
    engine(speedRatio, throttle) {
      if (!ctx) return;
      if (speedRatio === null) { if (engine) { engine.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); } return; }
      if (!engine) {
        const a = ctx.createOscillator(), b = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; g.gain.value = 0;
        a.connect(f); b.connect(f); f.connect(g); g.connect(sfx); a.start(); b.start();
        engine = { a, b, f, g };
      }
      const t = ctx.currentTime, pitch = 38 + speedRatio * 80 + Math.abs(throttle) * 8;
      engine.a.frequency.setTargetAtTime(pitch, t, 0.08);
      engine.b.frequency.setTargetAtTime(pitch * 0.502, t, 0.08);
      engine.f.frequency.setTargetAtTime(220 + speedRatio * 700 + Math.abs(throttle) * 260, t, 0.1);
      engine.g.gain.setTargetAtTime(0.045 + Math.abs(throttle) * 0.035, t, 0.1);
    },
  };
})();
