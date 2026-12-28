import { T } from '../art/tiles';
import { hash } from '../art/pix';
import { MAPS, type MapDef, type Mark } from '../data';

export interface Placed { mark: Mark; x: number; y: number; key: string }
export interface Built { id: string; def: MapDef; w: number; h: number; base: number[][]; edge: number[][]; corner: number[][]; solid: boolean[][]; water: [number, number][]; props: { frame: string; x: number; y: number; dx?: number; light?: number; flat?: boolean }[]; marks: Placed[]; spawns: Record<string, [number, number]> }

/** Single-character scenery. Letters that a map's own legend defines take priority over these. */
const PROPS: Record<string, { grass?: string[]; wood?: string[]; frame?: string; light?: number; walk?: boolean }> = {
  T: { grass: ['tree0', 'tree1', 'tree0', 'pine', 'tree1', 'tree2'], wood: ['etree0', 'etree1', 'epine', 'etree0', 'etree1', 'etree2'] },
  b: { grass: ['bush'], wood: ['ebush'] }, r: { frame: 'rock' }, f: { frame: 'fence' }, m: { frame: 'mush', light: 26 }, l: { frame: 'lamp', light: 60 }, s: { frame: 'stump' }, p: { frame: 'pillar' }, g: { frame: 'grave' }, o: { frame: 'roots', light: 22 }, B: { frame: 'barrel' }, C: { frame: 'crate' },
};
const DIRS4 = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]] as const, DIAG = [[1, -1, 1, 1, 2], [1, 1, 2, 2, 4], [-1, 1, 4, 4, 8], [-1, -1, 8, 8, 1]] as const;

/** Turns the text rows of a map into tile layers, collision and object markers. */
export function buildMap(id: string): Built {
  const def = MAPS[id], rows = def.rows, h = rows.length, w = rows[0].length, theme = def.theme, wild = theme === 'grass' || theme === 'wood', dungeon = theme === 'crypt' || theme === 'sanctum';
  const at = (x: number, y: number) => (y < 0 || x < 0 || y >= h || x >= w ? (wild ? 'T' : '#') : rows[y][x]), mark = (c: string): Mark | undefined => def.legend[c];
  const grid = <V,>(v: V) => Array.from({ length: h }, () => Array<V>(w).fill(v));
  const b: Built = { id, def, w, h, base: grid(-1), edge: grid(-1), corner: grid(-1), solid: grid(false), water: [], props: [], marks: [], spawns: {} };
  const isPath = (x: number, y: number): boolean => { const c = at(x, y); if (c === ':') return true; const m = mark(c); if (!m || m.kind === 'gather' || m.kind === 'roam') return false; if (m.kind === 'exit') return true; const near = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, d]) => at(x + a, y + d)), roads = near.filter((n) => n === ':').length; return m.kind === 'house' || m.kind === 'crypt' ? roads + near.filter((n) => mark(n)?.kind === 'spawn').length > 0 : roads > 0 && roads + near.filter((n) => ['house', 'crypt', 'exit'].includes(mark(n)?.kind ?? '')).length > 1; };
  const wet = (x: number, y: number) => { const c = at(x, y); return c === '~' || c === '='; };
  const floor = (x: number, y: number) => { const c = at(x, y); return c !== '#'; };
  const wallLike = (x: number, y: number) => at(x, y) === '#' || at(x, y) === 'w';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = at(x, y), r = hash(x, y, 1), m = mark(c);
    if (wild) {
      const G0 = theme === 'grass' ? T.grass : T.wood;
      if (wet(x, y)) {
        b.base[y][x] = T.water; b.water.push([x, y]);
        if (c === '=') b.edge[y][x] = T.bridge;
        else {
          b.solid[y][x] = true; let e = 0, k = 0;
          for (const [dx, dy, bit] of DIRS4) if (!wet(x + dx, y + dy)) e |= bit;
          for (const [dx, dy, bit, p, q] of DIAG) if (!wet(x + dx, y + dy) && !(e & p) && !(e & q)) k |= bit;
          const B = theme === 'grass' ? T.grassBank : T.woodBank; if (e) b.edge[y][x] = B + e; if (k) b.corner[y][x] = B + 16 + k;
        }
      } else if (isPath(x, y)) {
        b.base[y][x] = (theme === 'grass' ? T.path : T.trail) + Math.floor(r * 4); let e = 0, k = 0;
        const g = (a: number, d: number) => !isPath(a, d) && !wet(a, d) && a >= 0 && a < w;
        for (const [dx, dy, bit] of DIRS4) if (g(x + dx, y + dy)) e |= bit;
        for (const [dx, dy, bit, p, q] of DIAG) if (g(x + dx, y + dy) && !(e & p) && !(e & q)) k |= bit;
        const E = theme === 'grass' ? T.grassEdge : T.woodEdge; if (e) b.edge[y][x] = E + e; if (k) b.corner[y][x] = E + 16 + k;
      } else b.base[y][x] = G0 + (c === ',' ? 4 + Math.floor(r * 4) : Math.floor(r * 4));
    } else if (wallLike(x, y)) {
      b.solid[y][x] = c === '#';
      if (c === 'w' && dungeon) b.base[y][x] = T.crypt + Math.floor(r * 4);
      else if (floor(x, y + 1) && !wallLike(x, y + 1)) b.base[y][x] = theme === 'inside' ? T.plaster : r < 0.1 ? T.wallFace + 2 : r < (theme === 'sanctum' ? 0.45 : 0.2) ? T.wallFaceRoot : T.wallFace + (x % 2);
      else if (dungeon && floor(x, y + 2) && !wallLike(x, y + 2) && at(x, y + 1) === '#') b.base[y][x] = T.wallFace + ((x + 1) % 2);
      else b.base[y][x] = theme === 'inside' ? T.plasterTop : T.wallTop;
    } else {
      b.base[y][x] = theme === 'inside' ? T.plank + (y % 4) : theme === 'crypt' ? T.crypt + (r > 0.86 ? 5 + Math.floor((r - 0.86) * 21) : Math.floor(r * 5.8)) : T.sanct + (r > 0.9 ? 3 : Math.floor(r * 3.3));
      if (c === 'R' && !m) b.base[y][x] = T.rug;
      if (theme === 'inside' && m && [at(x - 1, y), at(x + 1, y)].includes('R')) b.base[y][x] = T.rug;
      if (dungeon && wallLike(x, y - 1)) b.edge[y][x] = T.shade; else if (theme === 'sanctum' && r > 0.6 && r < 0.68) b.edge[y][x] = T.bloom;
    }
    if (m) {
      const key = `${id}:${x},${y}`;
      if (m.kind === 'spawn') b.spawns[m.id!] = [x, y]; else b.marks.push({ mark: m, x, y, key });
      if (m.kind === 'house') { for (let j = 0; j < 3; j++) for (let i = -2; i <= 2; i++) if (j || i) b.solid[y - j][x + i] = true; }
      if (m.kind === 'crypt') { for (let j = 0; j < 3; j++) for (let i = -2; i <= 2; i++) if (j || i) b.solid[y - j][x + i] = true; }
      if (['obj', 'sign', 'waystone', 'chest', 'gather', 'brazier', 'thicket', 'lock', 'gate', 'npc'].includes(m.kind) && m.frame !== 'pixel') b.solid[y][x] = true;
      if (m.kind === 'obj' && (m.wide ?? 1) > 1) for (let i = 1; i < m.wide!; i++) b.solid[y][x + i] = true;
    } else {
      const p = PROPS[c]; if (!p) continue;
      if (c === 'B' && theme === 'inside') { /* barrels stand anywhere */ }
      const list = p.frame ? [p.frame] : ((theme === 'wood' ? p.wood : p.grass) ?? p.grass!), jit = c === 'T' || c === 'b' ? Math.round((hash(x, y, 2) - 0.5) * 5) : 0;
      b.props.push({ frame: list[Math.floor(hash(x, y, 3) * list.length)], x, y, dx: jit, light: p.light }); b.solid[y][x] = true;
    }
  }
  return b;
}
/** Every tile that can be reached on foot, opening doors along the way. Used by the tests to prove nothing is walled off. */
export function reachable(b: Built, from: [number, number]): Set<string> {
  const open = new Set(b.marks.filter((m) => ['lock', 'gate', 'thicket'].includes(m.mark.kind)).map((m) => `${m.x},${m.y}`)), seen = new Set([from.join()]), q = [from];
  while (q.length) { const [x, y] = q.pop()!; for (const [dx, dy] of DIRS4) { const X = x + dx, Y = y + dy, k = `${X},${Y}`; if (X < 0 || Y < 0 || X >= b.w || Y >= b.h || seen.has(k) || (b.solid[Y][X] && !open.has(k))) continue; seen.add(k); q.push([X, Y]); } }
  return seen;
}
