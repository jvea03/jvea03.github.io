// Shared menus, sound, scenes and feedback for Little Guy Arcade puzzle games.
(() => {
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('pk-calm');
  function settings(key) {
    let s = { vol: 0.7, mus: 0.35, calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
    try { s = { ...s, ...(JSON.parse(localStorage.getItem(key)) || {}) }; } catch {}
    const save = () => { try { localStorage.setItem(key, JSON.stringify(s)); } catch {} };
    return { get: () => s, set(k, v) { s[k] = v; save(); audio.apply(s); } };
  }

  let ac = null, master = null, musicGain = null, musicTimer = 0, step = 0, theme = 'meadow';
  function wake() {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    if (!ac) {
      ac = new A();
      master = ac.createGain();
      musicGain = ac.createGain();
      master.connect(ac.destination);
      musicGain.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
  }
  function tone(freq, dur, type, vol, dest, slide) {
    if (!ac || !vol) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(dest || master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol) {
    if (!ac || !vol) return;
    const n = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
    const d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    src.buffer = n; f.type = 'bandpass'; f.frequency.value = 900;
    g.gain.value = vol; src.connect(f).connect(g).connect(master); src.start();
  }
  const SONGS = {
    meadow: [392, 440, 494, 523, 587, 523, 494, 440],
    carnival: [523, 659, 784, 659, 587, 698, 880, 698],
    night: [330, 392, 440, 392, 349, 330, 294, 330],
    study: [349, 392, 440, 523, 440, 392, 349, 330],
  };
  const audio = {
    apply(s) {
      if (!ac) return;
      master.gain.value = s.vol;
      musicGain.gain.value = s.mus * 0.22;
    },
    theme(name) { theme = SONGS[name] ? name : 'meadow'; },
    play(name, s) {
      wake(); audio.apply(s || { vol: 0.7, mus: 0.3 });
      if (name === 'tap') tone(520, 0.06, 'triangle', 0.08);
      else if (name === 'good') { tone(660, 0.08, 'sine', 0.1); setTimeout(() => tone(880, 0.12, 'sine', 0.08), 50); }
      else if (name === 'bad') { tone(180, 0.14, 'square', 0.05, null, 90); noise(0.08, 0.03); }
      else if (name === 'win') { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.1), i * 90)); }
      else if (name === 'lose') { tone(330, 0.18, 'sawtooth', 0.05, null, 140); }
      else if (name === 'flip') { tone(340, 0.05, 'square', 0.04); noise(0.04, 0.02); }
      else if (name === 'merge') { tone(420, 0.08, 'triangle', 0.08, null, 640); tone(640, 0.1, 'sine', 0.06); }
      else if (name === 'deal') { noise(0.06, 0.025); tone(280, 0.05, 'triangle', 0.04); }
      else if (name === 'hint') { tone(740, 0.1, 'sine', 0.07); tone(980, 0.12, 'sine', 0.05); }
      else if (name === 'unlock') { tone(494, 0.1, 'triangle', 0.08); tone(740, 0.16, 'triangle', 0.08); }
      else tone(480, 0.05, 'triangle', 0.05);
    },
    music(on, s) {
      clearInterval(musicTimer);
      if (!on) return;
      const notes = SONGS[theme] || SONGS.meadow;
      musicTimer = setInterval(() => {
        if (!ac || document.hidden) return;
        audio.apply(s || { vol: 0.7, mus: 0.3 });
        const n = notes[step % notes.length];
        tone(n, 0.2, 'sine', 0.045, musicGain);
        if (step % 2 === 0) tone(n / 2, 0.28, 'triangle', 0.03, musicGain);
        step++;
      }, 380);
    },
  };

  function burst(x, y, color, n = 14) {
    if (reduce()) return;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.className = 'pk-bit';
      p.style.left = x + 'px'; p.style.top = y + 'px';
      p.style.background = color || ['#ffc72e', '#ff5d8f', '#7ad0ff', '#fff'][i % 4];
      p.style.setProperty('--dx', (Math.random() * 140 - 70) + 'px');
      p.style.setProperty('--dy', (Math.random() * -110 - 10) + 'px');
      document.body.append(p);
      setTimeout(() => p.remove(), 700);
    }
  }
  function shake() {
    if (reduce()) return;
    document.body.classList.remove('pk-shake');
    void document.body.offsetWidth;
    document.body.classList.add('pk-shake');
    setTimeout(() => document.body.classList.remove('pk-shake'), 280);
  }
  function toast(text) {
    let el = document.getElementById('pk-toast');
    if (!el) { el = document.createElement('div'); el.id = 'pk-toast'; document.body.append(el); }
    el.textContent = text; el.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 1600);
  }

  function mascot(mood) {
    const smile = mood === 'sad' ? 'M48 84q12 -8 24 0' : 'M48 78q12 10 24 0';
    return `<svg class="pk-guy" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="62" r="38" fill="#f3c7a1"/><circle cx="46" cy="58" r="7" fill="#14233f"/><circle cx="74" cy="58" r="7" fill="#14233f"/><circle cx="48" cy="56" r="2.2" fill="#fff"/><circle cx="76" cy="56" r="2.2" fill="#fff"/><ellipse cx="38" cy="70" rx="7" ry="4" fill="#f0a0a0"/><ellipse cx="82" cy="70" rx="7" ry="4" fill="#f0a0a0"/><path d="${smile}" fill="none" stroke="#a33" stroke-width="3" stroke-linecap="round"/><ellipse cx="60" cy="28" rx="34" ry="14" fill="#1aa6a6"/><rect x="28" y="26" width="64" height="10" rx="4" fill="#148787"/></svg>`;
  }

  window.PlayKit = { settings, audio, wake, burst, shake, toast, mascot, reduce };
})();
