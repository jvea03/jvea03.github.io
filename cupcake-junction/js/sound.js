// Every sound is made here: short effects, and a small waltz for the towns and the baking line.
const Snd = (() => {
  const KEY = 'cupcake-junction-sound'; let set = { sfx: true, mus: true }; try { Object.assign(set, JSON.parse(localStorage.getItem(KEY))); } catch {}
  let ac, fx, mu, timer, next = 0, beat = 0, fast = false;
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  function start() {
    if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); const out = ac.createDynamicsCompressor(); out.connect(ac.destination); fx = ac.createGain(); fx.gain.value = set.sfx ? .5 : 0; fx.connect(out); mu = ac.createGain(); mu.gain.value = set.mus ? .16 : 0; mu.connect(out);
    next = ac.currentTime + .1; timer = setInterval(play, 90);
  }
  function tone(to, f, t, len, vol, type = 'triangle', slide) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(to); o.start(t); o.stop(t + len + .02); }
  function hiss(t, len, vol, f) { const n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; g.gain.value = vol; s.connect(q).connect(g).connect(fx); s.start(t); }
  const FX = {
    tap(t) { tone(fx, 620, t, .07, .25); }, no(t) { tone(fx, 190, t, .16, .3, 'square', 140); },
    coin(t) { tone(fx, hz(83), t, .1, .3); tone(fx, hz(88), t + .07, .28, .3); }, buy(t) { tone(fx, hz(76), t, .08, .25); tone(fx, hz(71), t + .07, .14, .25); },
    drop(t) { tone(fx, 420, t, .1, .3, 'sine', 190); }, hit(t, n = 0) { tone(fx, hz(67 + [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n / 3 | 0)]), t, .16, .32); }, perfect(t, n = 0) { const k = [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n / 3 | 0)]; tone(fx, hz(67 + k), t, .16, .32); tone(fx, hz(79 + k), t + .03, .22, .2); },
    splat(t) { hiss(t, .18, .6, 500); tone(fx, 160, t, .16, .3, 'sine', 70); }, squeak(t) { tone(fx, 1300, t, .09, .2, 'sine', 2100); tone(fx, 1500, t + .11, .1, .2, 'sine', 2300); },
    done(t) { tone(fx, hz(84), t, .12, .2); tone(fx, hz(91), t + .05, .2, .16); }, munch(t) { for (let i = 0; i < 3; i++) hiss(t + i * .09, .06, .5, 900); },
    win(t) { [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => tone(fx, hz(n), t + i * .09, .3, .28)); }, train(t) { for (const n of [68, 71, 75]) { tone(fx, hz(n), t, .22, .12, 'square'); tone(fx, hz(n), t + .3, .6, .12, 'square'); } for (let i = 0; i < 9; i++) hiss(t + .9 + i * (.2 - i * .01), .09, .28, 1500); },
    bell(t) { tone(fx, hz(88), t, .5, .2, 'sine'); tone(fx, hz(95), t, .4, .1, 'sine'); }, page(t) { hiss(t, .1, .25, 2500); },
  };
  function fxPlay(k, n) { if (ac && set.sfx && ac.state === 'running') FX[k](ac.currentTime + .005, n); }
  // Sixteen bars of waltz: one chord a bar, and a tune written as [note, beats].
  const CH = [[60, 64, 67], [60, 64, 67], [57, 60, 64], [57, 60, 64], [62, 65, 69], [55, 59, 65], [60, 64, 67], [55, 59, 65], [60, 64, 67], [64, 67, 70], [65, 69, 72], [65, 68, 72], [60, 64, 67], [57, 61, 67], [62, 65, 69], [55, 59, 65]];
  const TUNE = [[76, 2], [79, 1], [84, 2], [83, 1], [81, 1], [79, 1], [76, 1], [72, 3], [74, 1], [77, 1], [81, 1], [79, 2], [77, 1], [76, 3], [74, 2], [71, 1], [72, 1], [76, 1], [79, 1], [82, 2], [79, 1], [81, 2], [84, 1], [80, 3], [79, 1], [76, 1], [72, 1], [73, 2], [76, 1], [74, 1], [77, 1], [74, 1], [71, 2], [0, 1]];
  const at = {}; { let b = 0; for (const [n, l] of TUNE) { at[b] = [n, l]; b += l; } }
  function play() {
    if (ac.state !== 'running') return; if (next < ac.currentTime - .5) next = ac.currentTime + .05;
    while (next < ac.currentTime + .25) {
      const B = 60 / (fast ? 178 : 138), i = beat % 48, c = CH[i / 3 | 0], lap = (beat / 48 | 0) % 3;
      if (set.mus) { if (i % 3 === 0) tone(mu, hz(c[0] - 12), next, B * 1.6, .8, 'triangle'); else for (const n of c) tone(mu, hz(n), next, .13, .26, 'triangle'); const m = at[i]; if (m && m[0] && lap < 2) { tone(mu, hz(m[0]), next, m[1] * B * .95, .5, lap ? 'triangle' : 'square'); if (lap) tone(mu, hz(m[0] + 12), next, m[1] * B * .6, .18, 'sine'); } else if (lap === 2 && i % 3 !== 1) tone(mu, hz(c[(i * 5) % 3] + 12), next, B, .4, 'sine'); }
      next += B; beat++;
    }
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch {} if (ac) { fx.gain.value = set.sfx ? .5 : 0; mu.gain.value = set.mus ? .16 : 0; } };
  addEventListener('pointerdown', start, true); addEventListener('keydown', start, true);
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  return { fx: fxPlay, set, flip(k) { set[k] = !set[k]; save(); return set[k]; }, mute() { const on = set.sfx || set.mus; set.sfx = set.mus = !on; save(); return !on; }, fast(v) { fast = v; } };
})();
