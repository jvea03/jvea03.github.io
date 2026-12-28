import { Pix, hash } from './pix';
export const BW = 480, BH = 270;
const HOR = 118; // ground line

/** Battle backdrops: layered silhouettes over a dithered sky, with a lit fighting ground. */
function layers(sky: string[], far: string[], groundR: string[], draw: (p: Pix) => void) {
  const p = new Pix(BW, BH), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const grad = (y0: number, y1: number, r: string[]) => { for (let y = y0; y < y1; y++) for (let x = 0; x < BW; x++) { const v = ((y - y0) / (y1 - y0)) * (r.length - 1), f = Math.floor(v); p.set(x, y, r[Math.min(r.length - 1, f + (v - f > (B[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? 1 : 0))]); } };
  grad(0, HOR, sky); void far; draw(p); grad(HOR, BH, groundR);
  return p;
}
export const backdrops = (): Record<string, Pix> => {
  const forest = layers(['#16304a', '#1f4a60', '#2f6c72', '#5a9a84', '#a4ceA0'.toLowerCase()], [], ['#285450', '#336756', '#3d7458', '#336756', '#285450', '#1f4148'], (p) => {
    for (let l = 0; l < 3; l++) { const c = ['#3d7c78', '#28585e', '#183a46'][l]; for (let i = 0; i < 26 - l * 7; i++) { const x = hash(i, l, 1) * BW, w = 3 + l * 4 + hash(i, l, 2) * 4; for (let y = 0; y < HOR + 4; y++) p.rect(x - w / 2 + Math.sin(y * 0.04 + i) * 2 - (y > HOR - 12 ? (y - HOR + 12) * 0.3 : 0), y, w + (y > HOR - 12 ? (y - HOR + 12) * 0.6 : 0), 1, c); } for (let i = 0; i < 70; i++) { const x = hash(i, l, 3) * BW, y = hash(i, l, 4) * (26 - l * 4) - 4; p.ball(x, y, 14 + hash(i, l, 5) * 12, 8 + hash(i, l, 6) * 6, [c, c, ['#4f9486', '#34706c', '#235058'][l]]); } }
    for (let i = 0; i < 90; i++) { const x = hash(i, 9, 1) * BW; p.ball(x, HOR - 1 + hash(i, 9, 2) * 3, 5 + hash(i, 9, 3) * 7, 4 + hash(i, 9, 4) * 6, ['#152f3c', '#1f4a4c', '#2c6656']); }
    for (let i = 0; i < 26; i++) { const x = hash(i, 10, 1) * BW, y = 30 + hash(i, 10, 2) * 80; p.rect(x, y, 2, 2, '#e8ffb0'); }
  });
  for (let i = 0; i < 260; i++) { const x = hash(i, 1, 60) * BW, y = HOR + 4 + hash(i, 2, 60) ** 1.3 * 145, s = 1 + Math.floor((y - HOR) / 50); forest.line(x, y, x - s, y - 2 * s, '#47805c'); forest.line(x + 1, y, x + 1 + s, y - 2 * s, hash(i, 3) > 0.7 ? '#74a765' : '#285450'); }
  const stone = (sky: string[], brick: string[], gr: string[], glow: string, roots: boolean) => {
    const p = layers(sky, [], gr, (q) => {
      for (let y = 10; y < HOR; y += 9) for (let x = -12; x < BW; x += 20) { const X = x + ((y / 9) % 2 < 1 ? 0 : 10), v = hash(X, y); if (v > 0.25) { q.rect(X, y, 19, 8, brick[v > 0.7 ? 1 : 0]); q.rect(X, y, 19, 1, brick[2]); } }
      for (let i = 0; i < 6; i++) { const x = 20 + i * 88; q.rect(x, 0, 24, HOR, brick[1]); q.rect(x, 0, 6, HOR, brick[2]); q.rect(x + 18, 0, 6, HOR, brick[0]); q.rect(x - 4, HOR - 12, 32, 12, brick[2]); q.rect(x - 4, HOR - 12, 32, 2, brick[3]); q.rect(x - 4, 14, 32, 8, brick[2]); q.rect(x - 4, 14, 32, 1, brick[3]); q.ball(x + 56, 62, 20, 34, ['#0d0b16', '#12101e']); q.rect(x + 36, 62, 41, HOR - 62, '#0f0d1a'); if (!roots) { q.rect(x + 54, 70, 4, 14, brick[1]); q.ball(x + 56, 66, 4, 6, ['#f0742c', '#ffc648', '#fff6c0']); } }
      if (roots) for (let i = 0; i < 22; i++) { let x = hash(i, 5) * BW, y = -4; const n = 5 + hash(i, 6) * 8; for (let k = 0; k < n; k++) { const nx = x + (hash(i, k, 7) - 0.5) * 24, ny = y + 13; q.limb(x, y, 4 - (k / n) * 3, nx, ny, 3.6 - (k / n) * 3, ['#241a24', '#40292c', '#664236', '#946548']); if (hash(i, k, 8) > 0.8) q.ball(nx, ny, 3, 3, ['#7a1f5c', '#c83c86', '#ff86b0', '#ffe6e0']); x = nx; y = ny; } }
    });
    for (let r = 0; r < 7; r++) { const y = HOR + 2 + r * r * 2.9 + r * 4; p.rect(0, y, BW, 1, gr[gr.length - 1]); const w = 24 + r * 9; for (let x = (r % 2) * (w / 2) - 20; x < BW; x += w) p.line(x, y, x + (x - BW / 2) * 0.05, y + 7 + r * 5, gr[gr.length - 1]); }
    for (let i = 0; i < 60; i++) p.rect(hash(i, 1, 70) * BW, HOR + 4 + hash(i, 2, 70) * 140, 2 + hash(i, 3) * 3, 1, hash(i, 4) > 0.8 ? glow : gr[1]);
    return p;
  };
  return { forest, crypt: stone(['#12111f', '#1a1b2e', '#262a42'], ['#23263c', '#2f344e', '#434b6a', '#6a7694'], ['#2c3048', '#404864', '#4a5270', '#3a4058', '#262a40'], '#59637f', false), sanctum: stone(['#1a0f22', '#2c1734', '#48204a'], ['#2a1d34', '#3a2846', '#54385c', '#7c5678'], ['#3a2846', '#4c3656', '#5a4062', '#3f2c4a', '#281b32'], '#ff86b0', true) };
};
