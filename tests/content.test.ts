import { describe, expect, it } from 'vitest';
import { FRAMES, FW, heroStrip } from '../src/game/art/hero';
import { icons } from '../src/game/art/icons';
import { monsters } from '../src/game/art/monsters';
import { TRACKS } from '../src/game/audio/tracks';
import { CLASSES, ENEMIES, GEAR, GOODS, MAPS, QUESTS, SKILLS, type ClassId } from '../src/game/data';
import { NPCS } from '../src/game/world/story';
import { buildMap, reachable } from '../src/game/world/map';

describe('maps', () => {
  for (const id of Object.keys(MAPS)) it(`${id} is well formed and everything in it can be reached`, () => {
    const b = buildMap(id), seen = reachable(b, Object.values(b.spawns)[0]);
    expect(new Set(MAPS[id].rows.map((r) => r.length)).size).toBe(1);
    for (const [name, [x, y]] of Object.entries(b.spawns)) { expect(seen.has(`${x},${y}`), `${id} spawn ${name}`).toBe(true); expect(b.solid[y][x]).toBe(false); }
    for (const m of b.marks) {
      if (m.mark.kind === 'obj') continue; // furniture may sit behind a counter
      const ok = [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, d]) => seen.has(`${m.x + a},${m.y + d}`));
      expect(ok, `${id} ${m.mark.kind} ${m.mark.id ?? ''} at ${m.x},${m.y}`).toBe(true);
      if (m.mark.to) expect(buildMap(m.mark.to).spawns[m.mark.at!], `${id} -> ${m.mark.to}`).toBeTruthy();
      if (m.mark.kind === 'npc') expect(NPCS[m.mark.id!]).toBeTruthy();
    }
  });
});
describe('data references', () => {
  it('classes, skills, enemies, items and quests point at things that exist', () => {
    const art = icons(), mon = monsters();
    for (const c of Object.values(CLASSES)) { for (const s of [...c.tree, c.skill]) expect(SKILLS[s], s).toBeTruthy(); for (const g of c.start) expect(GEAR[g], g).toBeTruthy(); for (const t of c.tree) for (const r of Object.keys(SKILLS[t].req ?? {})) expect(c.tree).toContain(r); }
    for (const e of Object.values(ENEMIES)) { expect(mon[e.sprite]).toBeTruthy(); for (const s of Object.keys(e.skills)) expect(SKILLS[s], s).toBeTruthy(); for (const g of Object.keys(e.drops)) expect(GOODS[g], g).toBeTruthy(); }
    for (const g of [...Object.values(GEAR), ...Object.values(GOODS)]) expect(art[g.icon], g.icon).toBeTruthy();
    for (const q of Object.values(QUESTS)) for (const g of Object.keys(q.reward.goods ?? {})) expect(GOODS[g]).toBeTruthy();
    for (const m of Object.values(MAPS)) for (const g of m.groups ?? []) for (const e of g) expect(ENEMIES[e], e).toBeTruthy();
  });
  it('every music part in a looping track has the same length', () => {
    for (const [id, t] of Object.entries(TRACKS)) { if (t.once) continue; const len = t.parts.map((p) => p.notes.trim().split(/\s+/).filter((x) => x !== '|').reduce((a, x) => a + Number(x.split(':')[1] ?? 1), 0)); expect(new Set(len).size, `${id}: ${len}`).toBe(1); }
  });
  it('hero sheets have one frame per pose', () => { expect(heroStrip({ skin: 0, hair: 0, hairColor: 0, outfit: 0, body: 0 }, 'heavy', true).w).toBe(FW * FRAMES.length); expect(Object.keys(CLASSES) as ClassId[]).toHaveLength(4); });
});
