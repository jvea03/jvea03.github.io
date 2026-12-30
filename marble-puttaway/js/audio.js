/* All sounds are made by code. Nothing plays until the first tap, as browsers require.
   A real marble hit is a tiny, dry, very bright clack: a few high notes that die within hundredths of a second.
   So each hit is worked out once as a short recording, in a few versions, and played back a little differently each time. */
(function (root) {
  const MP = root.MP = root.MP || {};
  let ac = null, out = null, roll = null, rollGain = null, last = {}, bank = {}, on = true, vol = .8;
  const now = () => ac.currentTime;

  // notes: [pitch, seconds to fade, loudness]. burst: the crack of contact. tail: the faint scatter after it.
  const HITS = {
    glass: { notes: [[1900, .004, .3], [3350, .0065, 1], [4750, .005, .85], [6900, .0035, .6], [9700, .002, .35]], burst: [1, .0005], tail: [.05, .02] },
    stone: { notes: [[1250, .006, .45], [2700, .005, .9], [4900, .0035, .7], [7400, .002, .3]], burst: [.8, .0008], tail: [.08, .016] },
    wood: { notes: [[430, .017, .55], [1020, .012, .8], [2150, .006, .6], [4300, .003, .5]], burst: [.5, .0006], tail: [.04, .015] },
    steel: { notes: [[1310, .07, .16], [2980, .055, .15], [3500, .006, .9], [5230, .04, .1], [6800, .003, .5]], burst: [.8, .0005], tail: [.04, .02] },
    cup: { notes: [[640, .026, .75], [1420, .016, .6], [3100, .005, .7], [5200, .003, .35]], burst: [.4, .0006], tail: [.05, .025] },
    soft: { notes: [[170, .02, .7], [340, .012, .4]], burst: [0, .001], tail: [.3, .03] },
    flick: { notes: [[900, .006, .4], [2300, .004, .5], [3600, .003, .4]], burst: [.5, .001], tail: [.1, .01] }
  };
  function hitWave(rate, h, k) {
    const n = Math.floor(rate * .32), d = new Float32Array(n), ph = h.notes.map(() => Math.random() * .6); let top = 0, low = 0;
    for (let i = 0; i < n; i++) {
      const t = i / rate, w = Math.random() * 2 - 1; low += (w - low) * .35; let v = (w - low) * h.burst[0] * Math.exp(-t / h.burst[1]) + low * h.tail[0] * Math.exp(-t / h.tail[1]);
      h.notes.forEach(([f, fade, a], j) => { v += Math.sin(6.2832 * f * k * t + ph[j]) * a * Math.exp(-t / fade); });
      d[i] = v * Math.min(1, i / 6); top = Math.max(top, Math.abs(d[i]));
    }
    for (let i = 0; i < n; i++) d[i] /= top; return d;
  }
  // Rolling: hundreds of tiny ticks as the marble rides over grains, on a loop
  function rollWave(rate) {
    const n = rate * 2, d = new Float32Array(n); let i = 0, top = 0;
    while (i < n) { i += Math.floor(rate * (.002 + Math.random() * .016)); const a = .15 + Math.random() * Math.random(), f = 700 + Math.random() * 1900, m = Math.floor(rate * .014); for (let j = 0; j < m; j++) d[(i + j) % n] += a * Math.sin(6.2832 * f * j / rate) * Math.exp(-j / rate / .0028); }
    let low = 0; for (let j = 0; j < n; j++) { low += (Math.random() * 2 - 1 - low) * .06; d[j] += low * .25; top = Math.max(top, Math.abs(d[j])); } for (let j = 0; j < n; j++) d[j] /= top; return d;
  }
  const buffer = d => { const b = ac.createBuffer(1, d.length, ac.sampleRate); b.getChannelData(0).set(d); return b; };

  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch (e) { return; }
    out = ac.createGain(); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.attack.value = .001; out.connect(lim); lim.connect(ac.destination); level();
    for (const k in HITS) bank[k] = [.95, 1, 1.05, 1.1].map(p => buffer(hitWave(ac.sampleRate, HITS[k], p)));
    const n = new Float32Array(ac.sampleRate); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1; bank.noise = [buffer(n)];
    roll = ac.createBufferSource(); roll.buffer = buffer(rollWave(ac.sampleRate)); roll.loop = true; rollGain = ac.createGain(); rollGain.gain.value = 0; roll.connect(rollGain); rollGain.connect(out); roll.start();
  }
  const level = () => { if (out) out.gain.setTargetAtTime(on ? vol : 0, now(), .01); };
  // v is how hard, 0 to 1. Gentle taps are duller as well as quieter.
  function hit(name, v, t, rate) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = bank[name]; s.buffer = l[Math.random() * l.length | 0]; s.playbackRate.value = (rate || 1) * (.98 + Math.random() * .05); f.type = 'lowpass'; f.frequency.value = 3200 + v * 14000; g.gain.value = v; s.connect(f); f.connect(g); g.connect(out); s.start(t || now()); }
  function tone(f, t, len, v, type, to) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02); }
  function hiss(t, len, v, f, q, to) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = bank.noise[0]; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + len + .02); }

  const SOUNDS = {
    // Hard hits get a second tiny tick, as the marbles chatter apart
    knock: v => { const k = .1 + v * .9; hit('glass', k); if (v > .3) hit('glass', k * .16, now() + .028 + Math.random() * .02, 1.12); },
    shoot: v => hit('flick', .25 + v * .45),
    stone: v => hit('stone', v * .8), wood: v => hit('wood', v * .8), steel: v => hit('steel', v * .75), soft: v => hit('soft', v * .8),
    boing: v => { hit('glass', .15 + v * .2, 0, .8); tone(230, now(), .16, .2 + .12 * v, 'sine', 430); },
    // Down the hole: quick bounces round the cup, closer and closer together
    drop: () => { const t = now(); [0, .1, .185, .25, .3, .338, .366, .388, .405].forEach((d, i) => hit('cup', .85 * Math.pow(.78, i), t + d, .92 + i * .025)); },
    caught: () => { const t = now(); [0, .07, .12].forEach((d, i) => hit('glass', .5 - i * .14, t + d, .85 + i * .1)); tone(880, t + .05, .16, .1, 'sine', 1180); },
    win: () => { const t = now() + .5; [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .09, .45, .14, 'triangle')); hit('glass', .4, t + .36); },
    star: i => { hit('glass', .5, 0, .9 + i * .08); tone([880, 1109, 1319][i] || 880, now(), .35, .13, 'triangle'); },
    splash: () => { const t = now(); hiss(t, .35, .45, 1500, .6, 350); [0, .1, .19].forEach((d, i) => tone(300 + i * 130, t + .08 + d, .1, .16, 'sine', 700 + i * 160)); },
    oops: () => { tone(330, now() + .1, .14, .12, 'triangle', 300); tone(247, now() + .25, .24, .12, 'triangle', 208); },
    tube: () => { const t = now(); hit('cup', .5); [.06, .12, .18, .24].forEach((d, i) => hit('cup', .22 - i * .035, t + d, 1.1 + i * .1)); },
    exit: () => hit('cup', .55, 0, 1.15),
    click: () => hit('glass', .22, 0, .85),
    unlock: () => { const t = now(); [.8, .9, 1, 1.2].forEach((r, i) => { hit('glass', .4, t + i * .09, r); tone(660 * r * 1.2, t + i * .09, .35, .1, 'triangle'); }); }
  };
  const GROUP = { edge: { dirt: 'stone', sand: 'wood', yard: 'wood', toys: 'wood', site: 'steel' }, rock: 'stone', wood: 'wood', stick: 'wood', block: 'wood', steel: 'steel', gate: 'steel', sandcastle: 'soft', mushroom: 'boing', tire: 'boing' };

  MP.audio = {
    start, HITS, hitWave, get ready() { return !!ac; },
    play(name, v) { if (!ac || !on || !SOUNDS[name]) return; const t = now(), gap = name === 'knock' ? .018 : .045; if (t - (last[name] || -1) < gap) return; last[name] = t; SOUNDS[name](v === undefined ? 1 : v); },
    wall(mat, env, speed) { let g = GROUP[mat] || 'wood'; if (typeof g === 'object') g = g[env]; const v = Math.min(1, speed / 900); if (v > .025) this.play(g, .08 + v * .92); },
    // The rolling rattle follows the fastest marble
    rolling(speed, env) { if (!ac) return; const v = Math.min(1, speed / 1200); rollGain.gain.setTargetAtTime(v < .01 ? 0 : (.03 + v * .3) * { dirt: 1, sand: .6, yard: .45, toys: 1.1, site: 1.2 }[env], now(), .03); roll.playbackRate.setTargetAtTime(.5 + v * 1.1, now(), .05); },
    set(isOn, volume) { on = isOn; vol = volume; level(); },
    sleep(yes) { if (!ac) return; if (yes) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); }
  };
})(typeof window === 'undefined' ? globalThis : window);
