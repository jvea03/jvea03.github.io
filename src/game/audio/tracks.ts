/** Original music, written as note data. `note:length` in eighth notes, `-` is a rest, `|` is only a visual bar line. */
export interface Track { bpm: number; once?: boolean; parts: { wave: string; vol: number; notes: string; gate?: number; attack?: number; vibrato?: boolean }[] }

type Chord = [string, string, string]; // root, third, fifth (no octave)
const C: Record<string, Chord> = { C: ['C', 'E', 'G'], Dm: ['D', 'F', 'A'], D: ['D', 'F#', 'A'], Em: ['E', 'G', 'B'], E: ['E', 'G#', 'B'], F: ['F', 'A', 'C'], G: ['G', 'B', 'D'], Gm: ['G', 'Bb', 'D'], Am: ['A', 'C', 'E'], A: ['A', 'C#', 'E'], Bb: ['Bb', 'D', 'F'], Bm: ['B', 'D', 'F#'], Cm: ['C', 'Eb', 'G'], Eb: ['Eb', 'G', 'Bb'], Ab: ['Ab', 'C', 'Eb'], Fm: ['F', 'Ab', 'C'], 'F#m': ['F#', 'A', 'C#'], B: ['B', 'D#', 'F#'] };
const each = (prog: string, f: (c: Chord) => string) => prog.split(' ').map((k) => f(C[k])).join(' | ');
const arp = (prog: string, o = 4) => each(prog, ([a, b, c]) => `${a}${o} ${b}${o} ${c}${o} ${b}${o} ${a}${o} ${b}${o} ${c}${o} ${b}${o}`);
const harp = (prog: string, o = 3) => each(prog, ([a, b, c]) => `${a}${o} ${c}${o} ${a}${o + 1} ${b}${o + 1} ${c}${o + 1} ${b}${o + 1} ${a}${o + 1} ${c}${o}`);
const bass = (prog: string, o = 2) => each(prog, ([a, , c]) => `${a}${o}:3 ${a}${o} ${c}${o}:2 ${a}${o + 1}:2`);
const drive = (prog: string, o = 2) => each(prog, ([a]) => `${a}${o} ${a}${o} ${a}${o + 1} ${a}${o} ${a}${o} ${a}${o + 1} ${a}${o} ${a}${o + 1}`);
const pad = (prog: string, i: number, o = 3) => each(prog, (c) => `${c[i]}${o}:8`);
const rep = (s: string, n: number) => Array(n).fill(s).join(' ');

const town = 'G Em C D G Em Am D C G Am Em C D G G';
const forest = 'Am Am F G Am Em F E Dm Am F C Dm E Am Am';
const deep = 'Dm Dm Bb A Dm Gm Bb A';
const fight = 'Am Am F G Am Am F E Dm F C G Dm F E E';
const boss = 'Cm Cm Ab Bb Cm Cm Fm G Ab Bb Cm Eb Fm Ab G G';
const title = 'Em C G D Em C Am B C D Em G Am C B B';

export const TRACKS: Record<string, Track> = {
  title: { bpm: 84, parts: [
    { wave: 'pulse25', vol: 0.12, vibrato: true, attack: 0.03, notes: '-:2 B4:2 E5:3 F#5 | G5:3 F#5 E5:4 | D5:3 E5 B4:4 | A4:2 B4:2 D5:4 | -:2 B4:2 E5:3 F#5 | G5:3 A5 B5:4 | A5:2 G5:2 E5:4 | F#5:6 D#5:2 | E5:2 G5:2 C6:4 | B5:2 A5:2 F#5:4 | G5:3 F#5 E5:4 | D5:4 B4:4 | C5:2 E5:2 A5:4 | G5:3 F#5 E5:4 | F#5:8 | -:8' },
    { wave: 'triangle', vol: 0.2, notes: harp(title) }, { wave: 'triangle', vol: 0.24, notes: each(title, ([a]) => `${a}2:8`) }, { wave: 'sine', vol: 0.08, attack: 0.3, notes: pad(title, 1, 4) }] },
  town: { bpm: 112, parts: [
    { wave: 'pulse25', vol: 0.12, vibrato: true, notes: 'D5:2 G5:2 F#5 E5 D5:2 | E5:2 G5:2 B4:4 | C5:2 E5:2 D5 C5 B4:2 | A4:6 -:2 | D5:2 G5:2 A5 B5 G5:2 | E5:2 F#5 G5 B5:4 | C6:2 B5 A5 G5:2 E5:2 | F#5:6 D5:2 | E5 F#5 G5:2 C6:4 | B5:2 A5 G5 D5:4 | C5 D5 E5:2 A5:4 | G5:2 F#5 E5 B4:4 | E5:2 G5:2 A5:2 G5:2 | F#5:2 A5:2 G5:2 F#5:2 | G5:6 D5:2 | G5:4 -:4' },
    { wave: 'pulse12', vol: 0.055, gate: 0.6, notes: arp(town) }, { wave: 'triangle', vol: 0.26, notes: bass(town) }, { wave: 'noise', vol: 0.03, gate: 0.3, notes: rep('- 8000 - 8000 - 8000 - 8000', 16) }] },
  forest: { bpm: 96, parts: [
    { wave: 'triangle', vol: 0.22, vibrato: true, attack: 0.03, notes: 'E5:4 A5:3 B5 | C6:3 B5 A5:4 | F5:2 A5:2 C6:4 | B5:3 A5 G5:4 | E5:4 A5:3 B5 | C6:2 D6:2 B5:4 | A5:2 F5:2 A5:4 | G#5:8 | F5:4 A5:3 G5 | E5:3 D5 C5:4 | A4:2 C5:2 F5:4 | E5:3 D5 E5:4 | F5:2 E5:2 D5:2 F5:2 | E5:2 D5:2 B4:4 | A4:8 | -:8' },
    { wave: 'pulse12', vol: 0.05, notes: harp(forest) }, { wave: 'triangle', vol: 0.2, notes: each(forest, ([a, , c]) => `${a}2:5 ${c}2:3`) }, { wave: 'sine', vol: 0.06, attack: 0.4, notes: pad(forest, 2, 4) }] },
  dungeon: { bpm: 72, parts: [
    { wave: 'pulse12', vol: 0.08, vibrato: true, attack: 0.05, notes: 'A4:4 -:4 | D5:3 C5 A4:4 | Bb4:4 D5:2 F5:2 | E5:6 C#5:2 | -:4 D5:4 | G5:3 F5 D5:4 | F5:2 E5:2 D5:4 | C#5:8' },
    { wave: 'sine', vol: 0.16, attack: 0.5, notes: pad(deep, 0, 3) }, { wave: 'sine', vol: 0.08, attack: 0.6, notes: pad(deep, 1, 4) }, { wave: 'triangle', vol: 0.24, notes: each(deep, ([a]) => `${a}2:2 -:4 ${a}2:2`) }, { wave: 'noise', vol: 0.05, gate: 0.2, notes: rep('300 -:7 | -:6 300 -', 4) }] },
  battle: { bpm: 152, parts: [
    { wave: 'pulse25', vol: 0.12, notes: 'A5:2 E5 A5 C6:2 B5 A5 | E5:4 -:2 E5 G5 | A5:2 F5 A5 C6:2 D6 C6 | B5:4 G5:4 | A5:2 E5 A5 C6:2 D6 E6 | E6:4 -:2 D6 C6 | C6:2 A5:2 F5:2 A5:2 | G#5:4 B5:4 | D6:2 A5 D6 F6:2 E6 D6 | C6:4 A5:4 | G5:2 E5 G5 C6:2 E6:2 | D6:4 B5:4 | F5 A5 D6:2 C6 A5 F5:2 | A5:2 C6:2 F6:4 | E6:2 D6:2 B5:2 G#5:2 | E5:4 -:4' },
    { wave: 'pulse50', vol: 0.055, gate: 0.5, notes: arp(fight, 4) }, { wave: 'triangle', vol: 0.3, gate: 0.8, notes: drive(fight) }, { wave: 'noise', vol: 0.12, gate: 0.5, notes: rep('200 - 2500 - 200 200 2500 -', 16) }, { wave: 'noise', vol: 0.03, gate: 0.3, notes: rep('9000 9000 9000 9000 9000 9000 9000 9000', 16) }] },
  boss: { bpm: 164, parts: [
    { wave: 'sawtooth', vol: 0.075, notes: 'C5:3 Eb5 G5:2 F5 Eb5 | D5:2 Eb5:2 C5:4 | C5:3 Eb5 Ab5:2 G5 F5 | F5:2 D5:2 Bb4:4 | C5:3 Eb5 G5:2 Ab5 Bb5 | C6:4 G5:4 | Ab5:2 F5:2 C5:2 F5:2 | G5:2 B4:2 D5:4 | Eb5:2 Ab5:2 C6:4 | D6:2 Bb5:2 F5:4 | Eb6:3 D6 C6:4 | Bb5:2 G5:2 Eb5:4 | F5 G5 Ab5:2 C6:2 F6:2 | Eb6:2 C6:2 Ab5:4 | G5:2 B5:2 D6:2 F6:2 | G6:4 -:4' },
    { wave: 'pulse25', vol: 0.06, gate: 0.5, notes: arp(boss, 4) }, { wave: 'triangle', vol: 0.32, gate: 0.8, notes: drive(boss) }, { wave: 'sine', vol: 0.06, attack: 0.1, notes: pad(boss, 2, 4) }, { wave: 'noise', vol: 0.14, gate: 0.5, notes: rep('180 180 2500 - 180 180 2500 2500', 16) }] },
  victory: { bpm: 140, parts: [
    { wave: 'pulse25', vol: 0.13, notes: 'C5 E5 G5 C6:3 G5 C6:3 -:2 | A5:2 C6:2 F6:3 E6 | D6:2 B5:2 G5:3 B5 | C6:3 D6 E6:4 | F6:2 E6:2 D6:2 B5:2 | C6:6 -:2' },
    { wave: 'triangle', vol: 0.26, notes: 'C3:4 G2:4 C3:4 | F2:4 F3:4 | G2:4 G3:4 | A2:4 A3:4 | F2:4 G2:4 | C3:8' }, { wave: 'pulse12', vol: 0.05, notes: 'E4:4 E4:4 E4:4 | ' + arp('F G Am F C', 4) }] },
  gameover: { bpm: 66, once: true, parts: [
    { wave: 'triangle', vol: 0.24, vibrato: true, notes: 'E5:3 D5 C5:4 | B4:3 A4 G#4:4 | A4:8 | -:8' }, { wave: 'sine', vol: 0.16, attack: 0.2, notes: 'A3:8 E3:8 A2:12 -:4' }] },
};
