/* All sound is synthesised, so there are no audio files to download. */
(function () {
  let ctx = null, sfxBus, musicBus, noise, timer = null, step = 0, nextAt = 0, mood = 'menu';
  const last = {};
  const opts = { sfx: true, music: true };

  function ready() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.5; sfxBus.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.22; musicBus.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    timer = setInterval(schedule, 40);
    return true;
  }

  function tone(freq, dur, type, vol, slide, at, bus) {
    const t = at || ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(bus || sfxBus);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function hiss(dur, vol, freq, at, bus) {
    const t = at || ctx.currentTime;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus || sfxBus);
    s.start(t); s.stop(t + dur);
  }
  const notes = (list, gap, dur, type, vol) => list.forEach((n, i) => tone(n, dur, type, vol, 0, ctx.currentTime + i * gap));

  const SFX = {
    swing: () => hiss(0.13, 0.22, 2600),
    zap: () => { tone(900, 0.12, 'sawtooth', 0.12, 120); hiss(0.08, 0.12, 6000); },
    fire: () => hiss(0.2, 0.14, 900),
    cloud: () => tone(180, 0.22, 'sine', 0.2, 90),
    cannon: () => { tone(150, 0.2, 'square', 0.14, 45); hiss(0.16, 0.2, 700); },
    frost: () => tone(1400, 0.14, 'triangle', 0.12, 2400),
    hit: () => tone(LL.rand(200, 260), 0.05, 'square', 0.06, 90),
    kill: () => tone(LL.rand(330, 420), 0.09, 'square', 0.09, 110),
    boom: () => { hiss(0.35, 0.4, 600); tone(110, 0.3, 'sine', 0.3, 35); },
    gem: () => tone(LL.rand(900, 1000), 0.07, 'triangle', 0.12, 1500),
    hurt: () => tone(220, 0.22, 'sawtooth', 0.25, 70),
    heal: () => notes([523, 784], 0.07, 0.12, 'triangle', 0.18),
    level: () => notes([523, 659, 784, 1047], 0.07, 0.16, 'square', 0.14),
    pick: () => notes([784, 1175], 0.05, 0.12, 'triangle', 0.2),
    rescue: () => notes([392, 523, 659, 784, 1047, 1319], 0.08, 0.2, 'square', 0.14),
    fuse: () => { notes([262, 330, 392, 523, 659, 784, 1047], 0.04, 0.25, 'sawtooth', 0.12); hiss(0.6, 0.2, 3000); },
    warn: () => notes([180, 180, 180], 0.28, 0.2, 'sawtooth', 0.22),
    win: () => notes([523, 523, 523, 659, 784, 659, 784, 1047], 0.14, 0.24, 'square', 0.16),
    lose: () => notes([392, 330, 262, 196], 0.2, 0.3, 'triangle', 0.22),
    click: () => tone(660, 0.05, 'square', 0.08),
  };
  const GAP = { hit: 0.06, kill: 0.05, gem: 0.04, swing: 0.1, zap: 0.09, fire: 0.18, cloud: 0.2, cannon: 0.1, frost: 0.08, boom: 0.1, hurt: 0.25 };

  // 16-step loops: bass note per half bar, melody per step (0 = rest). Frequencies in Hz.
  const SONGS = {
    menu: { bpm: 104, bass: [131, 131, 175, 196], lead: [523, 0, 659, 0, 784, 0, 659, 0, 698, 0, 880, 0, 784, 659, 587, 0] },
    play: { bpm: 132, bass: [110, 87, 131, 98], lead: [440, 0, 523, 440, 659, 0, 523, 0, 392, 440, 0, 523, 587, 523, 440, 0] },
    boss: { bpm: 158, bass: [82, 82, 87, 78], lead: [330, 330, 0, 349, 330, 0, 494, 0, 466, 440, 0, 349, 330, 0, 311, 0] },
  };
  function schedule() {
    if (!ctx || ctx.state !== 'running') return;
    const song = SONGS[mood], len = 60 / song.bpm / 2;
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
    while (nextAt < ctx.currentTime + 0.15) {
      const i = step % 16, phrase = Math.floor(step / 16) % 4;
      if (opts.music) {
        const lead = song.lead[i], up = phrase === 3 ? 1.335 : 1;
        if (lead && !(phrase === 2 && i % 4 === 0)) tone(lead * up, len * 0.9, 'square', 0.16, 0, nextAt, musicBus);
        if (i % 2 === 0) tone(song.bass[Math.floor(i / 4)] * (i % 4 === 2 ? 2 : 1) * up, len * 1.5, 'triangle', 0.55, 0, nextAt, musicBus);
        if (mood !== 'menu') {
          if (i % 4 === 0) tone(120, 0.1, 'sine', 0.6, 40, nextAt, musicBus);
          if (i % 2 === 1) hiss(0.04, 0.14, 9000, nextAt, musicBus);
          if (i % 8 === 4) hiss(0.1, 0.3, 3000, nextAt, musicBus);
        }
      }
      step++; nextAt += len;
    }
  }

  LL.audio = {
    opts,
    unlock: ready,
    mood(m) { if (mood !== m) { mood = m; step = 0; } },
    play(name) {
      if (!opts.sfx || !ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      if (GAP[name] && now - (last[name] || 0) < GAP[name]) return;
      last[name] = now;
      SFX[name]();
    },
    suspend() { if (ctx) ctx.suspend(); },
  };
})();
