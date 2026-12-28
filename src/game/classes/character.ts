import { CLASSES, GEAR, SKILLS, SLOTS, STATS, type ClassId, type Slot, type Stat } from '../data';
import { canUse, makeItem, slotsFor, type Item } from '../equipment/items';
import type { Look } from '../art/hero';

export const MAX_LEVEL = 100;
export interface Char {
  id: string; name: string; cls: ClassId; level: number; xp: number; look: Look;
  added: Record<Stat, number>; statPts: number; skillPts: number; skills: Record<string, number>;
  gear: Record<Slot, Item | null>; hp: number; mp: number; row: 'front' | 'back';
}
export interface Derived {
  stats: Record<Stat, number>; maxHp: number; maxMp: number; atk: number; mag: number; heal: number; pdef: number; mdef: number;
  spd: number; crit: number; eva: number; hit: number; res: Record<string, number>;
}

/** XP needed to go from `level` to the next one. */
export const xpNext = (level: number) => (level >= MAX_LEVEL ? Infinity : Math.floor(18 * level ** 1.72 + 12 * level));

export function newChar(id: string, name: string, cls: ClassId, look: Look): Char {
  const d = CLASSES[cls];
  const c: Char = {
    id, name, cls, level: 1, xp: 0, look, added: Object.fromEntries(STATS.map((s) => [s, 0])) as Record<Stat, number>, statPts: 0, skillPts: 0,
    skills: { [d.skill]: 1 }, gear: Object.fromEntries(SLOTS.map((s) => [s, null])) as Record<Slot, Item | null>, hp: 1, mp: 1, row: d.row,
  };
  if (cls === 'cleric') c.skills.holy_light = 1; // a healer still needs a way to win a fight
  for (const b of d.start) c.gear[slotsFor(GEAR[b])[0]] = makeItem(b);
  const v = derive(c);
  c.hp = v.maxHp; c.mp = v.maxMp;
  return c;
}

export function derive(c: Char, gear: Record<Slot, Item | null> = c.gear): Derived {
  const d = CLASSES[c.cls], g: Record<string, number> = {}, p: Record<string, number> = {};
  for (const s of SLOTS) for (const [k, v] of Object.entries(gear[s]?.stats ?? {})) g[k] = (g[k] ?? 0) + v;
  for (const [id, rank] of Object.entries(c.skills)) for (const [k, v] of Object.entries(SKILLS[id]?.passive ?? {})) p[k] = (p[k] ?? 0) + v * rank;
  const stats = Object.fromEntries(STATS.map((s) => [s, Math.floor(d.base[s] + d.grow[s] * (c.level - 1)) + c.added[s] + (g[s] ?? 0)])) as Record<Stat, number>;
  const mix = (m: Partial<Record<Stat, number>>) => Object.entries(m).reduce((a, [s, w]) => a + stats[s as Stat] * w, 0);
  const pct = (v: number, k: string) => v * (1 + (p[k] ?? 0) / 100), G = (k: string) => g[k] ?? 0;
  return {
    stats,
    maxHp: Math.floor(pct(d.hp + d.hpGrow * (c.level - 1) + stats.vit * 2 + G('hp'), 'hpPct')),
    maxMp: Math.floor(pct(d.mp + d.mpGrow * (c.level - 1) + G('mp'), 'mpPct')),
    atk: Math.round(pct(mix(d.atk) + G('atk'), 'atkPct')), mag: Math.round(pct(mix(d.mag) + G('mag'), 'magPct')), heal: Math.round(pct(stats.mnd + G('mag') * 0.7, 'magPct')),
    pdef: Math.round((stats.def - G('def')) * 0.8 + G('def')), mdef: Math.round(stats.mnd * 0.8 + G('mdef')), spd: stats.agi + G('spd'),
    crit: Math.round(4 + stats.lck * 0.35 + stats.dex * 0.2 + G('crit') + (p.crit ?? 0)), eva: Math.round(stats.agi * 0.35 + G('eva') + (p.eva ?? 0)), hit: Math.round(94 + stats.dex * 0.25),
    res: Object.fromEntries(Object.entries(g).filter(([k]) => k.startsWith('res_')).map(([k, v]) => [k.slice(4), Math.min(60, v)])),
  };
}

export interface LevelUp { char: Char; from: number; to: number; hp: number; mp: number; unlocked: string[] }
/** Adds XP and applies any level ups. New levels come with a refill, so a hard fight can end on a high. */
export function gainXp(c: Char, amount: number): LevelUp | null {
  if (c.level >= MAX_LEVEL) return null;
  const from = c.level, a = derive(c);
  c.xp += Math.max(0, Math.floor(amount));
  while (c.level < MAX_LEVEL && c.xp >= xpNext(c.level)) { c.xp -= xpNext(c.level); c.level++; c.statPts += 3; c.skillPts += 1; }
  if (c.level === MAX_LEVEL) c.xp = 0;
  if (c.level === from) return null;
  const b = derive(c);
  c.hp = b.maxHp; c.mp = b.maxMp;
  const unlocked = CLASSES[c.cls].tree.filter((s) => (SKILLS[s].level ?? 1) > from && (SKILLS[s].level ?? 1) <= c.level);
  return { char: c, from, to: c.level, hp: b.maxHp - a.maxHp, mp: b.maxMp - a.maxMp, unlocked };
}

export function clampVitals(c: Char) { const d = derive(c); c.hp = Math.min(c.hp, d.maxHp); c.mp = Math.min(c.mp, d.maxMp); }

/** Gear layout after putting an item on, plus whatever had to come off. Null if the class cannot use it. */
export function tryEquip(c: Char, item: Item, slot?: Slot): { gear: Record<Slot, Item | null>; removed: Item[]; slot: Slot } | null {
  const b = GEAR[item.base];
  if (!canUse(c.cls, b)) return null;
  const opts = slotsFor(b), s = slot && opts.includes(slot) ? slot : (opts.find((o) => !c.gear[o]) ?? opts[0]);
  const gear = { ...c.gear }, removed: Item[] = [];
  const off = (k: Slot) => { const o = gear[k]; if (o) removed.push(o); gear[k] = null; };
  off(s);
  if (s === 'weapon' && b.two) off('offhand');
  if (s === 'offhand' && gear.weapon && GEAR[gear.weapon.base].two) off('weapon');
  gear[s] = item;
  return { gear, removed, slot: s };
}
/** Spends points along the class's natural build. Used for companions who join late and for simulations. */
export function autoBuild(c: Char) {
  const d = CLASSES[c.cls];
  for (let i = 0; c.statPts > 0; i++) { c.added[d.favor[i % d.favor.length]]++; c.statPts--; }
  for (let guard = 0; c.skillPts > 0 && guard < 60; guard++) {
    const next = [...d.tree].sort((a, b) => (c.skills[a] ?? 0) - (c.skills[b] ?? 0)).find((s) => canLearn(c, s).ok);
    if (!next) break;
    learn(c, next);
  }
  const v = derive(c); c.hp = v.maxHp; c.mp = v.maxMp;
}
export function canLearn(c: Char, id: string): { ok: boolean; why?: string } {
  const s = SKILLS[id], rank = c.skills[id] ?? 0;
  if (rank >= (s.maxRank ?? 1)) return { ok: false, why: 'Fully learned' };
  if (c.level < (s.level ?? 1)) return { ok: false, why: `Needs level ${s.level}` };
  for (const [r, n] of Object.entries(s.req ?? {})) if ((c.skills[r] ?? 0) < n) return { ok: false, why: `Needs ${SKILLS[r].name}${n > 1 ? ` rank ${n}` : ''}` };
  if (c.skillPts < 1) return { ok: false, why: 'No skill points left' };
  return { ok: true };
}
export function learn(c: Char, id: string): boolean {
  if (!canLearn(c, id).ok) return false;
  c.skills[id] = (c.skills[id] ?? 0) + 1; c.skillPts--;
  return true;
}
