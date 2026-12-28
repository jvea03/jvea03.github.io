export type Rng = () => number;
/** Small seedable generator, so tests and simulations are repeatable. */
export const seeded = (seed: number): Rng => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const pick = <T>(a: readonly T[], r: Rng = Math.random): T => a[Math.floor(r() * a.length)];
export const int = (lo: number, hi: number, r: Rng = Math.random) => lo + Math.floor(r() * (hi - lo + 1));
export const weighted = (w: Record<string, number>, r: Rng = Math.random): string => {
  let t = r() * Object.values(w).reduce((a, b) => a + b, 0);
  for (const [k, v] of Object.entries(w)) if ((t -= v) < 0) return k;
  return Object.keys(w)[0];
};
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
