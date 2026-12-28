import { Pix, hash } from './pix';

export const TS = 16;
export const COLS = 16;

/** Index of the first tile in each group of the tileset. */
export const T = {
  grass: 0, wood: 8, path: 16, trail: 20, crypt: 24, plank: 32, water: 36, dark: 39, wallTop: 40, wallFace: 41, wallFaceRoot: 44, wallCrack: 45,
  plaster: 46, plasterTop: 47, sanct: 48, rug: 52, bridge: 53, shade: 54, bloom: 55,
  grassEdge: 64, grassCorner: 80, woodEdge: 96, woodCorner: 112, grassBank: 128, grassBankCorner: 144, woodBank: 160, woodBankCorner: 176,
};

const GRASS = ['#35703f', '#438548', '#549a4c', '#6cb055', '#93c964'];
const WOOD = ['#1f4148', '#285450', '#336756', '#47805c', '#74a765'];
const PATH = ['#8a6844', '#a98456', '#c4a06c', '#d9bb86'];
const TRAIL = ['#4c4246', '#63544f', '#7c6a5a', '#94826a'];

function ground(p: Pix, ox: number, oy: number, r: string[], v: number, busy: number) {
  p.rect(ox, oy, 16, 16, r[2]);
  // broad patches keep the field from looking flat
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (hash(x >> 2, y >> 1, v) > 0.8 && x > 0 && x < 15) p.set(ox + x, oy + y, r[1] + '66');
  for (let i = 0; i < busy; i++) {
    const x = 1 + Math.floor(hash(i, v, 3) * 13), y = 2 + Math.floor(hash(i, v, 4) * 12), up = hash(i, v, 5) > 0.45;
    p.set(ox + x, oy + y, r[up ? 3 : 1]); p.set(ox + x + 1, oy + y + 1, r[up ? 3 : 1]); p.set(ox + x + 2, oy + y, r[up ? 4 : 1]); p.set(ox + x + 1, oy + y + 2, r[1]);
  }
}
function flowers(p: Pix, ox: number, oy: number, v: number, cols: string[]) {
  for (let i = 0; i < 4; i++) {
    const x = 2 + Math.floor(hash(i, v, 8) * 11), y = 2 + Math.floor(hash(i, v, 9) * 11), c = cols[i % cols.length];
    p.set(ox + x + 1, oy + y + 3, '#2c5a38'); p.set(ox + x, oy + y + 1, c); p.set(ox + x + 2, oy + y + 1, c); p.set(ox + x + 1, oy + y, c); p.set(ox + x + 1, oy + y + 2, c); p.set(ox + x + 1, oy + y + 1, '#fff0a8');
  }
}
function dirt(p: Pix, ox: number, oy: number, r: string[], v: number) {
  p.rect(ox, oy, 16, 16, r[2]);
  for (let i = 0; i < 9; i++) { const x = Math.floor(hash(i, v, 11) * 15), y = Math.floor(hash(i, v, 12) * 15), c = hash(i, v, 13); p.rect(ox + x, oy + y, c > 0.7 ? 3 : 2, 1, r[c > 0.5 ? 3 : 1]); }
  for (let i = 0; i < 2; i++) { const x = 2 + Math.floor(hash(i, v, 14) * 11), y = 2 + Math.floor(hash(i, v, 15) * 11); p.rect(ox + x, oy + y, 2, 2, r[1]); p.set(ox + x, oy + y, r[3]); p.set(ox + x + 1, oy + y + 2, r[0]); }
}
function flags(p: Pix, ox: number, oy: number, v: number, r: string[]) {
  p.rect(ox, oy, 16, 16, r[0]);
  const cut = v % 2 ? [[0, 0, 9, 7], [10, 0, 6, 7], [0, 8, 5, 8], [6, 8, 10, 8]] : [[0, 0, 6, 8], [7, 0, 9, 8], [0, 9, 10, 7], [11, 9, 5, 7]];
  cut.forEach(([x, y, w, h], i) => {
    const m = hash(i, v, 21) > 0.5 ? r[2] : r[1];
    p.rect(ox + x, oy + y, w, h, m); p.rect(ox + x, oy + y, w, 1, r[3]); p.rect(ox + x, oy + y, 1, h, r[2]); p.rect(ox + x, oy + y + h - 1, w, 1, r[0] + 'aa');
    for (let k = 0; k < 4; k++) p.set(ox + x + Math.floor(hash(k, i, v) * w), oy + y + 1 + Math.floor(hash(k, i, v + 50) * (h - 2)), hash(k, i) > 0.5 ? r[3] : r[0]);
  });
}

/** Ragged overlay that lets one ground type spill onto its neighbour. Corner masks cover diagonal contact. */
function fringe(p: Pix, ox: number, oy: number, r: string[], mask: number, corner: boolean, bank: boolean) {
  const depth = (a: number, s: number) => 3 + Math.floor(hash(a >> 1, s, 31) * 2.4);
  const inside = (x: number, y: number) => {
    if (corner) {
      const c = (cx: number, cy: number) => Math.hypot(cx, cy) < 4.6;
      return (mask & 1 && c(15 - x, y)) || (mask & 2 && c(15 - x, 15 - y)) || (mask & 4 && c(x, 15 - y)) || (mask & 8 && c(x, y));
    }
    let e = (mask & 1 && y < depth(x, 1)) || (mask & 2 && 15 - x < depth(y, 2)) || (mask & 4 && 15 - y < depth(x, 3)) || (mask & 8 && x < depth(y, 4));
    const rc = (cx: number, cy: number) => cx + cy < 9; // round the inside corners
    e ||= (mask & 3) === 3 && rc(15 - x, y); e ||= (mask & 6) === 6 && rc(15 - x, 15 - y); e ||= (mask & 12) === 12 && rc(x, 15 - y); e ||= (mask & 9) === 9 && rc(x, y);
    return e;
  };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (inside(x, y)) { p.set(ox + x, oy + y, hash(x, y, 7) > 0.86 ? r[3] : r[2]); if (!inside(x, y + 1) && y < 15) p.set(ox + x, oy + y, r[1]); if (!inside(x, y - 1) && y > 0) p.set(ox + x, oy + y, r[4]); }
    else if (bank) {
      if (inside(x, y - 1) || inside(x, y - 2)) p.set(ox + x, oy + y, '#6b5138'); else if (inside(x, y - 3)) p.set(ox + x, oy + y, '#4a3a34');
      else if (inside(x, y - 4) || inside(x - 1, y) || inside(x + 1, y) || inside(x, y + 1)) p.set(ox + x, oy + y, '#d6f4ee');
    } else if (inside(x, y - 1)) p.set(ox + x, oy + y, '#2c2a3066');
  }
}

export function tileset(): Pix {
  const p = new Pix(COLS * TS, 12 * TS);
  const at = (i: number): [number, number] => [(i % COLS) * TS, Math.floor(i / COLS) * TS];
  const put = (i: number, f: (x: number, y: number) => void) => f(...at(i));
  for (let v = 0; v < 8; v++) {
    put(T.grass + v, (x, y) => { ground(p, x, y, GRASS, v, v < 4 ? v + 1 : 5); if (v === 6) flowers(p, x, y, v, ['#f4f0e0', '#f2c94c']); if (v === 7) flowers(p, x, y, v, ['#e86a6a', '#f4a0b8']); });
    put(T.wood + v, (x, y) => {
      ground(p, x, y, WOOD, v + 20, v < 4 ? v + 1 : 5);
      if (v === 5) for (let i = 0; i < 5; i++) { const a = 1 + Math.floor(hash(i, 5, 5) * 12), b = 2 + Math.floor(hash(i, 5, 6) * 12); p.rect(x + a, y + b, 2, 1, ['#b0653a', '#8a4a3a', '#c78c44'][i % 3]); }
      if (v === 6) flowers(p, x, y, v, ['#9fd8f0', '#c8b0f4']);
      if (v === 7) for (const [a, b] of [[4, 9], [9, 6], [11, 11]]) { p.rect(x + a, y + b, 1, 3, '#d8d0c0'); p.rect(x + a - 1, y + b - 1, 3, 1, '#58d6c8'); p.set(x + a, y + b - 2, '#a8fff0'); }
    });
  }
  for (let v = 0; v < 4; v++) {
    put(T.path + v, (x, y) => dirt(p, x, y, PATH, v)); put(T.trail + v, (x, y) => dirt(p, x, y, TRAIL, v + 9));
    put(T.plank + v, (x, y) => {
      const r = ['#5a3626', '#7c4d32', '#97633f', '#b07c50']; p.rect(x, y, 16, 16, r[2]);
      for (let k = 0; k < 4; k++) { p.rect(x, y + k * 4 + 3, 16, 1, r[0]); p.rect(x, y + k * 4, 16, 1, r[3]); const s = Math.floor(hash(k, v, 2) * 14); p.rect(x + s, y + k * 4, 1, 3, r[0]); p.rect(x + ((s + 6) % 12), y + k * 4 + 1, 4, 1, r[1]); }
    });
    put(T.sanct + v, (x, y) => { flags(p, x, y, v, ['#231a30', '#3a2b46', '#483654', '#5e4968']); if (v === 3) { p.line(x + 2, y + 13, x + 8, y + 8, '#c83c86'); p.line(x + 8, y + 8, x + 13, y + 4, '#ff86b0'); } });
  }
  for (let v = 0; v < 8; v++) put(T.crypt + v, (x, y) => {
    flags(p, x, y, v, ['#1f2236', '#343a54', '#404864', '#59637f']);
    if (v === 5) for (let i = 0; i < 6; i++) p.rect(x + Math.floor(hash(i, 1, 41) * 13), y + Math.floor(hash(i, 2, 41) * 14), 3, 1, i % 2 ? '#41704e' : '#305842');
    if (v === 6) { p.line(x + 3, y + 2, x + 7, y + 7, '#1f2236'); p.line(x + 7, y + 7, x + 6, y + 13, '#1f2236'); p.line(x + 7, y + 7, x + 12, y + 9, '#1f2236'); }
    if (v === 7) { p.rect(x + 5, y + 8, 4, 1, '#d8cdb6'); p.rect(x + 9, y + 10, 3, 1, '#a89c98'); p.set(x + 4, y + 7, '#d8cdb6'); }
  });
  for (let f = 0; f < 3; f++) put(T.water + f, (x, y) => {
    p.rect(x, y, 16, 16, '#2f6f9f');
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const w = Math.sin((i + f * 5.33) * 0.3927 * 2 + Math.sin(j * 0.785) * 1.4) + Math.sin(j * 1.178 + f * 2.09); if (w > 1.35) p.set(x + i, y + j, '#8fd0dc'); else if (w > 0.75) p.set(x + i, y + j, '#4a93b8'); else if (w < -1.2) p.set(x + i, y + j, '#255a88'); }
  });
  put(T.dark, (x, y) => p.rect(x, y, 16, 16, '#0d0b16'));
  put(T.wallTop, (x, y) => { p.rect(x, y, 16, 16, '#151424'); for (let i = 0; i < 6; i++) p.rect(x + Math.floor(hash(i, 3, 3) * 14), y + Math.floor(hash(i, 4, 3) * 15), 2, 1, '#1f1f34'); });
  const brick = (x: number, y: number, v: number) => {
    const r = ['#191a2c', '#2c3048', '#3d4460', '#566080', '#7a86a0'];
    p.rect(x, y, 16, 16, r[0]);
    for (let k = 0; k < 4; k++) for (let i = -1; i < 3; i++) { const bx = i * 8 + (k % 2) * 4; for (let a = 0; a < 7; a++) for (let b = 0; b < 3; b++) { const X = bx + a; if (X >= 0 && X < 16) p.set(x + X, y + k * 4 + b, b === 0 ? r[3] : hash(bx, k, v) > 0.6 ? r[2] : r[1]); } }
    p.rect(x, y, 16, 1, r[4]); p.rect(x, y + 14, 16, 2, r[0] + 'cc');
  };
  for (let v = 0; v < 3; v++) put(T.wallFace + v, (x, y) => { brick(x, y, v); if (v === 2) { p.rect(x + 6, y + 2, 4, 9, '#0d0b16'); p.rect(x + 7, y + 1, 2, 1, '#0d0b16'); p.rect(x + 6, y + 10, 4, 1, '#7a86a0'); } });
  put(T.wallFaceRoot, (x, y) => { brick(x, y, 4); for (const [a, b, c] of [[2, 6, 14], [9, 7, 11], [13, 11, 15]]) { p.line(x + a, y, x + b, y + c, '#5a3830', 2); p.line(x + a, y, x + b, y + c, '#946548'); } p.rect(x + 6, y + 9, 2, 2, '#ff86b0'); });
  put(T.wallCrack, (x, y) => { brick(x, y, 1); p.line(x + 8, y, x + 6, y + 5, '#0d0b16'); p.line(x + 6, y + 5, x + 10, y + 9, '#0d0b16', 2); p.line(x + 10, y + 9, x + 7, y + 15, '#0d0b16'); p.line(x + 7, y + 5, x + 2, y + 8, '#0d0b16'); });
  put(T.plaster, (x, y) => { p.rect(x, y, 16, 16, '#d8bf94'); p.rect(x, y, 16, 2, '#6b4530'); p.rect(x, y + 11, 16, 5, '#7c4d32'); p.rect(x, y + 11, 16, 1, '#b07c50'); p.rect(x, y + 15, 16, 1, '#4a2c22'); p.rect(x + 7, y + 12, 1, 3, '#5a3626'); for (let i = 0; i < 5; i++) p.rect(x + Math.floor(hash(i, 1, 9) * 13), y + 3 + Math.floor(hash(i, 2, 9) * 7), 2, 1, '#c4a87c'); });
  put(T.plasterTop, (x, y) => { p.rect(x, y, 16, 16, '#2a1c24'); });
  put(T.rug, (x, y) => { p.rect(x, y, 16, 16, '#7a2f3c'); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const d = Math.abs(i - 7.5) + Math.abs(j - 7.5); if (d > 5 && d < 7) p.set(x + i, y + j, '#d8a850'); else if (d < 3) p.set(x + i, y + j, '#a84a50'); } });
  put(T.bridge, (x, y) => { p.rect(x, y, 16, 16, '#8a5c38'); for (let k = 0; k < 4; k++) { p.rect(x + k * 4, y, 1, 16, '#4a2c22'); p.rect(x + k * 4 + 1, y, 1, 16, '#b8875a'); } p.rect(x, y, 16, 2, '#5e3a26'); p.rect(x, y + 14, 16, 2, '#5e3a26'); });
  put(T.shade, (x, y) => { p.rect(x, y, 16, 5, '#0a081480'); p.rect(x, y + 5, 16, 2, '#0a081440'); });
  put(T.bloom, (x, y) => { p.line(x + 1, y + 12, x + 7, y + 8, '#5a3830', 2); p.line(x + 7, y + 8, x + 14, y + 3, '#5a3830', 2); p.line(x + 7, y + 8, x + 11, y + 14, '#946548'); p.ball(x + 8, y + 8, 2, 2, ['#c83c86', '#ff86b0', '#ffe6e0']); });
  for (let m = 0; m < 16; m++) {
    put(T.grassEdge + m, (x, y) => fringe(p, x, y, GRASS, m, false, false)); put(T.grassCorner + m, (x, y) => fringe(p, x, y, GRASS, m, true, false));
    put(T.woodEdge + m, (x, y) => fringe(p, x, y, WOOD, m, false, false)); put(T.woodCorner + m, (x, y) => fringe(p, x, y, WOOD, m, true, false));
    put(T.grassBank + m, (x, y) => fringe(p, x, y, GRASS, m, false, true)); put(T.grassBankCorner + m, (x, y) => fringe(p, x, y, GRASS, m, true, true));
    put(T.woodBank + m, (x, y) => fringe(p, x, y, WOOD, m, false, true)); put(T.woodBankCorner + m, (x, y) => fringe(p, x, y, WOOD, m, true, true));
  }
  return p;
}
