/** Tiny pixel-art drawing library. Runs both in Node (asset generator) and in the browser (hero sprites). */
export type Ramp = string[]; // dark -> light

const parse = (hex: string): [number, number, number, number] => {
  const h = hex.slice(1);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length === 8 ? parseInt(h.slice(6, 8), 16) : 255];
};
const cache = new Map<string, [number, number, number, number]>();
export const rgba = (hex: string) => {
  let c = cache.get(hex);
  if (!c) cache.set(hex, (c = parse(hex)));
  return c;
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Deterministic 0..1 hash for a pixel, used for texture noise. */
export const hash = (x: number, y: number, s = 0) => {
  let n = Math.imul(x + 374761, 668265263) ^ Math.imul(y + 1274126, 374761393) ^ Math.imul(s + 97, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

export class Pix {
  data: Uint8ClampedArray;
  constructor(public w: number, public h: number) { this.data = new Uint8ClampedArray(w * h * 4); }

  set(x: number, y: number, hex: string) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const c = rgba(hex), i = (y * this.w + x) * 4, a = c[3] / 255;
    if (a >= 1) { this.data[i] = c[0]; this.data[i + 1] = c[1]; this.data[i + 2] = c[2]; this.data[i + 3] = 255; return; }
    const ba = this.data[i + 3] / 255, oa = a + ba * (1 - a);
    if (oa <= 0) return;
    for (let k = 0; k < 3; k++) this.data[i + k] = (c[k] * a + this.data[i + k] * ba * (1 - a)) / oa;
    this.data[i + 3] = oa * 255;
  }
  alpha(x: number, y: number) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.data[(y * this.w + x) * 4 + 3]; }
  clear(x: number, y: number) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.data[(y * this.w + x) * 4 + 3] = 0; }

  rect(x: number, y: number, w: number, h: number, hex: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, hex);
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, hex: string, t = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
      if (t === 1) this.set(x, y, hex);
      else for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) this.set(Math.round(x - t / 2 + 0.5) + a, Math.round(y - t / 2 + 0.5) + b, hex);
    }
    return this;
  }
  /** Shaded ellipse lit from the upper left, dithered between ramp steps. */
  ball(cx: number, cy: number, rx: number, ry: number, ramp: Ramp, o: { bias?: number; dither?: number } = {}) {
    const d = o.dither ?? 0.5, n = ramp.length;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry, r = nx * nx + ny * ny;
      if (r > 1) continue;
      const nz = Math.sqrt(1 - r);
      const l = -nx * 0.42 - ny * 0.62 + nz * 0.66;
      let v = ((l + 0.35) / 1.35) * n + (o.bias ?? 0);
      v += (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * d;
      this.set(x, y, ramp[Math.max(0, Math.min(n - 1, Math.floor(v)))]);
    }
    return this;
  }
  /** Tapered limb made of overlapping balls. */
  limb(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, ramp: Ramp) {
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) { const t = i / n; this.ball(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t, r0 + (r1 - r0) * t, ramp, { dither: 0.2 }); }
    return this;
  }
  poly(pts: [number, number][], fill: string | ((x: number, y: number) => string | null)) {
    const ys = pts.map((p) => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
    for (let y = y0; y <= y1; y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], yy = y + 0.01;
        if ((ay <= yy && by > yy) || (by <= yy && ay > yy)) xs.push(ax + ((yy - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) {
        const c = typeof fill === 'string' ? fill : fill(x, y);
        if (c) this.set(x, y, c);
      }
    }
    return this;
  }
  /** Paints rows of characters using a palette. '.' and ' ' are transparent. */
  ascii(x: number, y: number, rows: string[], pal: Record<string, string>) {
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) this.set(x + i, y + j, c); } });
    return this;
  }
  outline(hex: string) {
    const src = this.data.slice(), at = (x: number, y: number) => x >= 0 && y >= 0 && x < this.w && y < this.h && src[(y * this.w + x) * 4 + 3] > 120;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) this.set(x, y, hex);
    return this;
  }
  blit(s: Pix, dx: number, dy: number, flip = false) {
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      const i = (y * s.w + (flip ? s.w - 1 - x : x)) * 4, a = s.data[i + 3];
      if (!a) continue;
      const tx = dx + x, ty = dy + y;
      if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) continue;
      const o = (ty * this.w + tx) * 4, ba = this.data[o + 3], A = a / 255, oa = A + (ba / 255) * (1 - A);
      for (let k = 0; k < 3; k++) this.data[o + k] = (s.data[i + k] * A + this.data[o + k] * (ba / 255) * (1 - A)) / oa;
      this.data[o + 3] = oa * 255;
    }
    return this;
  }
}

/** Packs sprites into rows and returns the sheet and a Phaser-compatible JSON atlas. */
export function pack(sprites: Record<string, Pix>, width = 512) {
  const items = Object.entries(sprites).sort((a, b) => b[1].h - a[1].h);
  let x = 1, y = 1, row = 0;
  const pos: Record<string, [number, number, Pix]> = {};
  for (const [name, p] of items) {
    if (x + p.w + 1 > width) { x = 1; y += row + 2; row = 0; }
    pos[name] = [x, y, p]; x += p.w + 2; row = Math.max(row, p.h);
  }
  const sheet = new Pix(width, y + row + 1);
  const frames: Record<string, unknown> = {};
  for (const [name, [px, py, p]] of Object.entries(pos)) {
    sheet.blit(p, px, py);
    frames[name] = { frame: { x: px, y: py, w: p.w, h: p.h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: p.w, h: p.h }, sourceSize: { w: p.w, h: p.h } };
  }
  return { sheet, json: { frames, meta: { app: 'tools/generate-assets.ts', size: { w: width, h: sheet.h }, scale: '1' } } };
}
