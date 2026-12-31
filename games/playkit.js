// Shared menus, sound and feedback for Little Guy Arcade puzzle games.
(() => {
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function settings(key) {
    let s = { vol: 0.7, mus: 0.35, calm: reduce() };
    try { s = { ...s, ...(JSON.parse(localStorage.getItem(key)) || {}) }; } catch {}
    const save = () => { try { localStorage.setItem(key, JSON.stringify(s)); } catch {} };
    return { get: () => s, set(k, v) { s[k] = v; save(); audio.apply(s); } };
  }

  let ac = null, master = null, musicGain = null, musicTimer = 0, step = 0;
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
  function tone(freq, dur, type, vol, dest) {
    if (!ac || !vol) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(dest || master); o.start(t); o.stop(t + dur + 0.02);
  }
  const audio = {
    apply(s) {
      if (!ac) return;
      master.gain.value = s.vol;
      musicGain.gain.value = s.mus * 0.25;
    },
    play(name, s) {
      wake(); audio.apply(s || { vol: 0.7, mus: 0.3 });
      if (name === 'tap') tone(520, 0.06, 'triangle', 0.08);
      else if (name === 'good') { tone(660, 0.08, 'sine', 0.1); tone(880, 0.12, 'sine', 0.08); }
      else if (name === 'bad') tone(180, 0.12, 'square', 0.05);
      else if (name === 'win') { tone(523, 0.12, 'triangle', 0.1); tone(659, 0.14, 'triangle', 0.1); tone(784, 0.22, 'triangle', 0.12); }
      else if (name === 'flip') tone(340, 0.05, 'square', 0.04);
    },
    music(on, s) {
      clearInterval(musicTimer);
      if (!on) return;
      const notes = [392, 440, 494, 523, 494, 440];
      musicTimer = setInterval(() => {
        if (!ac || document.hidden) return;
        audio.apply(s);
        tone(notes[step++ % notes.length], 0.18, 'sine', 0.05, musicGain);
      }, 420);
    },
  };

  function burst(x, y, color) {
    if (reduce()) return;
    for (let i = 0; i < 8; i++) {
      const p = document.createElement('i');
      p.className = 'pk-bit';
      p.style.left = x + 'px'; p.style.top = y + 'px';
      p.style.background = color || '#ffc72e';
      p.style.setProperty('--dx', (Math.random() * 80 - 40) + 'px');
      p.style.setProperty('--dy', (Math.random() * -70 - 10) + 'px');
      document.body.append(p);
      setTimeout(() => p.remove(), 500);
    }
  }

  function mascot() {
    return `<svg class="pk-guy" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="62" r="38" fill="#f3c7a1"/><circle cx="46" cy="58" r="7" fill="#14233f"/><circle cx="74" cy="58" r="7" fill="#14233f"/><circle cx="48" cy="56" r="2.2" fill="#fff"/><circle cx="76" cy="56" r="2.2" fill="#fff"/><ellipse cx="38" cy="70" rx="7" ry="4" fill="#f0a0a0"/><ellipse cx="82" cy="70" rx="7" ry="4" fill="#f0a0a0"/><path d="M48 78q12 10 24 0" fill="none" stroke="#a33" stroke-width="3" stroke-linecap="round"/><ellipse cx="60" cy="28" rx="34" ry="14" fill="#1aa6a6"/><rect x="28" y="26" width="64" height="10" rx="4" fill="#148787"/></svg>`;
  }

  window.PlayKit = { settings, audio, wake, burst, mascot, reduce };
})();
