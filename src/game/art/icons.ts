import { Pix, type Ramp } from './pix';
const OUT = '#1c1424', ST: Ramp = ['#596078', '#8c98ac', '#c6d2de', '#f6fafc'], GD: Ramp = ['#8a5c20', '#c8962f', '#f0cc5a', '#fff4b0'], WD: Ramp = ['#4a2c22', '#7d4d2c', '#b27a45'];
const LT: Ramp = ['#4a2c1e', '#7d4d2c', '#b27a45'], CL: Ramp = ['#5a2a3a', '#944050', '#cc6a68'], RB: Ramp = ['#3f2558', '#6c3f8f', '#a778c4'];
const ic = (f: (p: Pix) => void) => { const p = new Pix(18, 18); f(p); return p.outline(OUT); };
const flask = (a: string, b: string, c: string) => ic((p) => { p.ball(9, 11, 5.6, 5.4, [a, a, b, c]); p.rect(7, 3, 4, 4, '#c8dce4'); p.rect(6, 2, 6, 2, WD[2]); p.rect(6, 9, 2, 2, '#ffffff'); });
const torso = (r: Ramp, extra?: (p: Pix) => void) => ic((p) => { p.poly([[4, 3], [13, 3], [16, 6], [14, 9], [13, 8], [13, 16], [4, 16], [4, 8], [3, 9], [1, 6]], (x) => (x < 7 ? r[2] : x > 11 ? r[0] : r[1])); p.rect(7, 2, 4, 2, OUT); extra?.(p); });

/** 18x18 item icons, also used as the weapon a hero holds in battle. */
export const icons = (): Record<string, Pix> => ({
  sword: ic((p) => { p.line(6, 11, 14, 3, ST[1], 3); p.line(6, 10, 14, 2, ST[3]); p.line(3, 9, 8, 14, GD[2], 2); p.line(3, 14, 5, 12, WD[1], 2); p.rect(2, 14, 2, 2, GD[1]); }),
  greatsword: ic((p) => { p.line(5, 12, 14, 3, ST[1], 5); p.line(5, 10, 13, 2, ST[3]); p.line(7, 12, 15, 4, ST[0]); p.line(2, 8, 9, 15, GD[1], 2); p.line(2, 15, 4, 13, WD[2], 2); p.rect(1, 15, 2, 2, '#c43c4e'); }),
  dagger: ic((p) => { p.line(8, 9, 13, 4, ST[2], 3); p.line(8, 8, 13, 3, ST[3]); p.line(5, 8, 9, 12, GD[2], 2); p.line(4, 13, 6, 11, WD[1], 2); }),
  axe: ic((p) => { p.line(3, 15, 13, 4, WD[2], 2); p.poly([[8, 3], [13, 1], [16, 5], [16, 10], [12, 9]], ST[1]); p.line(13, 1, 16, 5, ST[3]); p.line(16, 5, 16, 10, ST[3]); }),
  spear: ic((p) => { p.line(2, 16, 12, 6, WD[2], 2); p.poly([[10, 5], [16, 1], [13, 8]], ST[2]); p.line(12, 5, 16, 1, ST[3]); p.rect(9, 7, 3, 2, '#c43c4e'); }),
  staff: ic((p) => { p.line(3, 15, 11, 7, WD[2], 2); p.ball(12.5, 5, 3.6, 3.6, ['#2a5aa0', '#4c96dc', '#a8e2ff']); p.line(9, 4, 9, 8, GD[2]); p.line(12, 9, 15, 9, GD[2]); }),
  wand: ic((p) => { p.line(5, 13, 11, 7, WD[2], 2); p.ball(12, 5.5, 2.4, 2.4, ['#b03a78', '#ff86b0', '#ffe6f0']); p.set(15, 2, '#ffe6f0'); p.set(9, 3, '#ff86b0'); p.set(15, 8, '#ff86b0'); }),
  mace: ic((p) => { p.line(3, 15, 10, 8, WD[2], 2); p.ball(12, 6, 4, 4, ST); for (const [x, y] of [[12, 1], [16, 5], [8, 3], [15, 10]]) p.rect(x, y, 2, 2, ST[2]); }),
  shield: ic((p) => { p.poly([[2, 3], [9, 1], [16, 3], [15, 11], [9, 16], [3, 11]], (x) => (x < 9 ? '#4a7ab8' : '#2f5688')); p.line(9, 2, 9, 15, GD[2], 2); p.rect(3, 7, 12, 2, GD[2]); p.line(2, 3, 9, 1, ST[3]); }),
  buckler: ic((p) => { p.ball(9, 9, 7, 7, LT); p.ball(9, 9, 2.6, 2.6, ST); }),
  tome: ic((p) => { p.rect(3, 2, 12, 14, RB[1]); p.rect(3, 2, 3, 14, RB[0]); p.rect(14, 3, 1, 12, '#f0e8d8'); p.ball(10, 8, 2.6, 2.6, GD); }),
  helm: ic((p) => { p.ball(9, 8, 6.4, 6.4, ST); p.rect(3, 8, 13, 6, ST[1]); p.rect(6, 9, 8, 2, OUT); p.rect(8, 8, 2, 7, ST[2]); p.rect(8, 1, 2, 3, '#c43c4e'); }),
  hood: ic((p) => { p.ball(9, 9, 7, 7, CL); p.ball(9, 11, 4, 4.4, [OUT]); p.rect(3, 13, 12, 3, CL[1]); }),
  cloth: torso(CL, (p) => p.rect(5, 12, 8, 1, GD[2])), leather: torso(LT, (p) => { p.line(6, 5, 12, 14, WD[0]); p.rect(8, 9, 2, 2, GD[2]); }),
  chain: torso(ST.slice(0, 3), (p) => { for (let y = 5; y < 16; y++) for (let x = 5; x < 13; x++) if ((x + y) % 2) p.set(x, y, ST[0]); }), heavy: torso(ST.slice(1), (p) => { p.rect(8, 5, 2, 10, GD[1]); p.line(5, 8, 8, 9, ST[0]); p.line(10, 9, 13, 8, ST[0]); }),
  robe: ic((p) => { p.poly([[6, 2], [12, 2], [16, 8], [13, 9], [15, 16], [3, 16], [5, 9], [2, 8]], (x) => (x < 7 ? RB[2] : x > 11 ? RB[0] : RB[1])); p.rect(8, 2, 2, 14, GD[2]); p.rect(3, 15, 12, 1, GD[1]); }),
  gloves: ic((p) => { p.poly([[4, 2], [12, 2], [12, 8], [15, 8], [15, 11], [12, 13], [11, 15], [4, 15]], (x) => (x < 7 ? LT[2] : LT[1])); p.rect(3, 3, 10, 2, GD[2]); }),
  boots: ic((p) => { p.poly([[4, 2], [10, 2], [10, 9], [15, 12], [15, 15], [4, 15]], (x) => (x < 7 ? LT[2] : LT[1])); p.rect(3, 3, 8, 2, GD[1]); p.rect(4, 15, 12, 1, WD[0]); }),
  necklace: ic((p) => { for (let a = 0; a < 40; a++) { const t = (a / 40) * 3.6 - 0.23; p.set(9 + Math.cos(t) * 6.4, 4 + Math.sin(t) * 7, GD[2]); } p.ball(9, 13, 2.6, 3, ['#9a2440', '#e0486a', '#ffb0b8']); }),
  ring: ic((p) => { for (let a = 0; a < 60; a++) { const t = a / 9.55; p.rect(8 + Math.cos(t) * 4.6, 10 + Math.sin(t) * 4.6, 2, 2, t > 3 ? GD[3] : GD[1]); } p.ball(9, 4, 2.8, 2.4, ['#1f6a58', '#3cbc8c', '#c8ffe0']); }),
  charm: ic((p) => { p.poly([[9, 2], [15, 8], [9, 16], [3, 8]], (x) => (x < 9 ? '#8ad8e8' : '#3f8ab0')); p.ball(9, 8, 2, 2, GD); }),
  potion: flask('#8a1f34', '#d43c4e', '#ff9a8a'), hipotion: flask('#a04a10', '#f0842c', '#ffd080'), ether: flask('#1f3f8a', '#3c78d8', '#a0d0ff'), antidote: flask('#1f6a3a', '#48b45c', '#c0f4a0'),
  phoenix: ic((p) => { p.poly([[13, 1], [16, 4], [8, 14], [3, 16], [5, 11]], (x, y) => (x + y < 16 ? '#ffd870' : '#f0742c')); p.line(3, 16, 14, 3, '#fff6cc'); p.line(9, 6, 11, 9, '#c43c2c'); }),
  bomb: ic((p) => { p.ball(8, 11, 5.6, 5.4, ['#201c2c', '#3a3648', '#6a6880']); p.line(11, 6, 14, 3, '#e2c890', 2); p.rect(14, 1, 3, 3, '#ffb03c'); }),
  petal: ic((p) => { for (const [x, y] of [[9, 4], [4, 8], [14, 8], [6, 13], [12, 13]]) p.ball(x, y, 3, 3, ['#7c9ce8', '#b8d4ff', '#ffffff']); p.ball(9, 9, 2.2, 2.2, ['#ffd870', '#fff6cc']); }),
  key: ic((p) => { p.ball(5, 6, 4, 4, GD); p.rect(4, 5, 2, 2, OUT); p.line(8, 8, 15, 15, GD[2], 2); p.line(12, 15, 14, 13, GD[1], 2); }),
  shardkey: ic((p) => { p.poly([[9, 1], [14, 7], [10, 16], [5, 10]], (x) => (x < 9 ? '#ffe6e0' : '#ff86b0')); p.line(9, 3, 8, 13, '#ffffff'); }),
  coin: ic((p) => { p.ball(9, 9, 6.6, 6.6, GD); p.rect(8, 5, 2, 8, GD[0]); p.rect(6, 6, 2, 1, GD[3]); }),
});
