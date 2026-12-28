import { bus } from '../core/events';
import { settings } from '../core/settings';
import { TRACKS, type Track } from './tracks';

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const freq = (n: string) => { const m = /^([A-G])([#b]?)(\d)$/.exec(n)!; return 440 * 2 ** ((SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12 - 9) / 12); };
interface Note { at: number; len: number; f: number }

/** All music and sound is synthesised live from note data, so there are no audio files to download. */
class Audio {
  private ctx: AudioContext | null = null; private master!: GainNode; private music!: GainNode; private sfx!: GainNode; private echo!: DelayNode;
  private noise!: AudioBuffer; private waves: Record<string, PeriodicWave> = {};
  private cur: { id: string; t: Track; start: number; parts: { p: Track['parts'][number]; notes: Note[]; i: number }[]; len: number; loop: number; gain: GainNode } | null = null;
  private wanted = ''; private timer = 0;

  /** Browsers only allow sound after a tap or key press, so this runs from the first one. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!C) return;
    const c = (this.ctx = new C());
    this.master = c.createGain(); const comp = c.createDynamicsCompressor(); this.master.connect(comp).connect(c.destination);
    this.music = c.createGain(); this.sfx = c.createGain(); this.music.connect(this.master); this.sfx.connect(this.master);
    this.echo = c.createDelay(1); this.echo.delayTime.value = 0.27; const fb = c.createGain(), wet = c.createGain(); fb.gain.value = 0.32; wet.gain.value = 0.22; this.echo.connect(fb).connect(this.echo); this.echo.connect(wet).connect(this.music);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (const [k, duty] of [['pulse25', 0.25], ['pulse12', 0.125], ['pulse50', 0.5]] as const) { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) re[i] = ((2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty)) * Math.exp(-i * 0.05); this.waves[k] = c.createPeriodicWave(re, im); }
    this.volumes(); bus.on('settings', () => this.volumes());
    this.timer = window.setInterval(() => this.tick(), 60);
    if (this.wanted) { const w = this.wanted; this.wanted = ''; this.play(w); }
    document.addEventListener('visibilitychange', () => { if (document.hidden) void c.suspend(); else void c.resume(); });
  }
  private volumes() { if (!this.ctx) return; const t = this.ctx.currentTime; this.master.gain.setTargetAtTime(settings.mute ? 0 : 0.9, t, 0.03); this.music.gain.setTargetAtTime((settings.music / 100) ** 1.5 * 0.55, t, 0.03); this.sfx.gain.setTargetAtTime((settings.sfx / 100) ** 1.5 * 0.8, t, 0.03); }

  play(id: string) {
    if (this.wanted === id) return;
    this.wanted = id;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.cur) { const g = this.cur.gain; g.gain.setTargetAtTime(0, now, 0.12); setTimeout(() => g.disconnect(), 1200); this.cur = null; }
    const t = TRACKS[id]; if (!t) return;
    const unit = 60 / t.bpm / 2, gain = this.ctx.createGain(); gain.connect(this.music); gain.connect(this.echo);
    let len = 0;
    const parts = t.parts.map((p) => { let at = 0; const notes: Note[] = []; for (const tok of p.notes.trim().split(/\s+/)) { if (tok === '|') continue; const [n, l] = tok.split(':'), d = Number(l ?? 1); if (n !== '-') notes.push({ at: at * unit, len: d * unit, f: p.wave === 'noise' ? Number(n) : freq(n) }); at += d; } len = Math.max(len, at * unit); return { p, notes, i: 0 }; });
    this.cur = { id, t, start: now + 0.08, parts, len, loop: 0, gain };
    this.tick();
  }
  stop() { this.play(''); }
  private tick() {
    const c = this.ctx, m = this.cur; if (!c || !m) return;
    const until = c.currentTime + 0.35;
    for (const q of m.parts) for (;;) {
      const loops = Math.floor(q.i / q.notes.length); if (loops > 0 && m.t.once) break;
      const n = q.notes[q.i % q.notes.length], at = m.start + loops * m.len + n.at; if (at > until) break;
      q.i++; if (at < c.currentTime - 0.05) continue;
      this.voice(q.p.wave, n.f, at, n.len * (q.p.gate ?? 0.9), q.p.vol, m.gain, q.p.attack ?? 0.008, q.p.vibrato);
    }
  }
  private voice(wave: string, f: number, at: number, len: number, vol: number, out: AudioNode, attack = 0.005, vibrato = false, slide?: number) {
    const c = this.ctx!, g = c.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.setTargetAtTime(vol * 0.62, at + attack, 0.09); g.gain.setTargetAtTime(0, at + len * 0.86, Math.max(0.012, len * 0.07)); g.connect(out);
    const end = at + len + 0.18;
    if (wave === 'noise') { const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = this.noise; b.type = f > 3000 ? 'highpass' : 'lowpass'; b.frequency.value = f; if (slide) b.frequency.exponentialRampToValueAtTime(slide, at + len); s.connect(b).connect(g); s.start(at, Math.random() * 0.5); s.stop(end); return; }
    const o = c.createOscillator(); if (this.waves[wave]) o.setPeriodicWave(this.waves[wave]); else o.type = wave as OscillatorType;
    o.frequency.setValueAtTime(f, at); if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + len);
    if (vibrato && len > 0.3) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.4; lg.gain.setValueAtTime(0, at); lg.gain.linearRampToValueAtTime(f * 0.009, at + 0.35); l.connect(lg).connect(o.frequency); l.start(at); l.stop(end); }
    o.connect(g); o.start(at); o.stop(end);
  }
  /** Sound effects, each a few layered voices. */
  fx(id: string) {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    const t = c.currentTime + 0.005, v = (w: string, f: number, d: number, l: number, vol = 0.25, to?: number) => this.voice(w, f, t + d, l, vol, this.sfx, 0.003, false, to);
    switch (id) {
      case 'move': v('pulse25', 660, 0, 0.035, 0.1); break;
      case 'ok': v('pulse25', 660, 0, 0.05, 0.16); v('pulse25', 990, 0.05, 0.08, 0.16); break;
      case 'back': v('pulse25', 520, 0, 0.05, 0.14); v('pulse25', 350, 0.05, 0.07, 0.14); break;
      case 'no': v('pulse50', 160, 0, 0.09, 0.18); v('pulse50', 130, 0.1, 0.12, 0.18); break;
      case 'talk': v('pulse12', 420 + Math.random() * 90, 0, 0.025, 0.06); break;
      case 'step': v('noise', 700, 0, 0.03, 0.05); break;
      case 'door': v('noise', 900, 0, 0.16, 0.2, 200); v('triangle', 130, 0.05, 0.12, 0.3, 70); break;
      case 'chest': [523, 659, 784, 1047].forEach((f, i) => v('pulse25', f, i * 0.075, 0.12, 0.17)); break;
      case 'item': [784, 1175].forEach((f, i) => v('triangle', f, i * 0.07, 0.12, 0.35)); break;
      case 'coin': v('pulse25', 988, 0, 0.05, 0.15); v('pulse25', 1319, 0.055, 0.18, 0.15); break;
      case 'quest': [587, 740, 880, 1175].forEach((f, i) => { v('pulse25', f, i * 0.11, 0.2, 0.14); v('triangle', f / 2, i * 0.11, 0.2, 0.25); }); break;
      case 'encounter': for (let i = 0; i < 7; i++) v('sawtooth', 220 + i * 90, i * 0.045, 0.05, 0.13, 900 + i * 60); v('noise', 5000, 0.3, 0.3, 0.12); break;
      case 'slash': v('noise', 4200, 0, 0.09, 0.32); v('noise', 1800, 0.03, 0.12, 0.3, 300); break;
      case 'stab': v('noise', 6000, 0, 0.05, 0.3); v('triangle', 900, 0, 0.07, 0.3, 200); break;
      case 'bash': case 'thorn': v('noise', 700, 0, 0.16, 0.5, 90); v('triangle', 160, 0, 0.16, 0.6, 50); break;
      case 'crit': v('noise', 3000, 0, 0.2, 0.5, 200); v('sawtooth', 300, 0, 0.18, 0.2, 60); break;
      case 'miss': v('noise', 5200, 0, 0.12, 0.12); break;
      case 'fire': v('noise', 400, 0, 0.45, 0.6, 2400); v('sawtooth', 90, 0.05, 0.35, 0.18, 50); break;
      case 'ice': [1568, 2093, 2637, 3136].forEach((f, i) => v('triangle', f, i * 0.05, 0.14, 0.2)); v('noise', 7000, 0.12, 0.25, 0.14); break;
      case 'bolt': v('noise', 6500, 0, 0.07, 0.4); v('sawtooth', 1800, 0, 0.12, 0.2, 80); v('noise', 1200, 0.09, 0.4, 0.45, 100); break;
      case 'meteor': v('sawtooth', 900, 0, 0.5, 0.14, 90); v('noise', 1400, 0.5, 0.6, 0.7, 60); v('triangle', 90, 0.5, 0.5, 0.7, 35); break;
      case 'burst': v('sawtooth', 70, 0, 0.8, 0.25, 420); v('noise', 300, 0.1, 0.9, 0.7, 4000); break;
      case 'holy': [784, 988, 1175, 1568].forEach((f, i) => v('triangle', f, i * 0.06, 0.35, 0.25)); break;
      case 'heal': [523, 659, 784, 1047, 1319].forEach((f, i) => v('triangle', f, i * 0.055, 0.22, 0.24)); break;
      case 'buff': case 'guard': v('pulse25', 330, 0, 0.3, 0.13, 880); v('triangle', 440, 0.08, 0.25, 0.25, 1100); break;
      case 'dark': v('sawtooth', 220, 0, 0.5, 0.16, 70); v('pulse12', 233, 0.02, 0.5, 0.12, 75); break;
      case 'poison': case 'smoke': v('noise', 1500, 0, 0.35, 0.22, 400); v('pulse50', 180, 0, 0.2, 0.08, 120); break;
      case 'ko': v('pulse50', 330, 0, 0.35, 0.2, 60); v('noise', 800, 0.05, 0.3, 0.3, 80); break;
      case 'levelup': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => v('pulse25', f, i * 0.085, 0.13, 0.17)); break;
      case 'stone': [392, 523, 659, 1047].forEach((f, i) => { v('triangle', f, i * 0.12, 0.6, 0.22); }); break;
      case 'gate': v('noise', 260, 0, 0.9, 0.7, 120); v('triangle', 60, 0, 0.9, 0.6, 45); break;
      case 'flee': for (let i = 0; i < 5; i++) v('noise', 900, i * 0.07, 0.04, 0.25); break;
    }
  }
  dispose() { clearInterval(this.timer); void this.ctx?.close(); }
}
export const audio = new Audio();
