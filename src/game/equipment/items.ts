import { AFFIXES, CLASSES, GEAR, RARITIES, RARITY_ORDER, UNIQUES, type ClassId, type Element, type GearBase, type Rarity, type Slot } from '../data';
import { int, pick, weighted, type Rng } from '../core/rng';

/** One piece of equipment. Rolled values are stored, so balance patches never change gear a player already owns. */
export interface Item { uid: string; base: string; name: string; rarity: Rarity; stats: Record<string, number>; price: number; element?: Element; unique?: string; seen?: boolean }

let counter = 0;
const uid = () => `${Date.now().toString(36)}${(counter++).toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
export const baseOf = (i: Item): GearBase => GEAR[i.base];

export function makeItem(base: string, rarity: Rarity = 'common', r: Rng = Math.random): Item {
  const b = GEAR[base], q = RARITIES[rarity], stats: Record<string, number> = {};
  for (const [k, v] of Object.entries(b.stats)) stats[k] = v > 0 ? Math.max(v, Math.round(v * q.mult)) : v;
  const pool = [...AFFIXES];
  let prefix = '';
  for (let i = 0; i < q.affixes; i++) {
    const a = pool.splice(Math.floor(r() * pool.length), 1)[0];
    stats[a.stat] = (stats[a.stat] ?? 0) + Math.max(1, Math.round(a.per * (0.6 + b.tier * 0.6) * (0.8 + r() * 0.4)));
    if (!i) prefix = a.pre + ' ';
  }
  return { uid: uid(), base, name: prefix + b.name, rarity, stats, price: Math.round(b.price * q.price), element: b.element };
}
export function makeUnique(id: string): Item {
  const u = UNIQUES[id];
  return { uid: uid(), base: u.base, name: u.name, rarity: 'legendary', stats: { ...u.stats }, price: 900, element: u.element, unique: id };
}
/** The legendary that suits a class best. */
export const uniqueFor = (c: ClassId) => ({ warrior: 'dragonslayer', wizard: 'staff_eternity', rogue: 'shadowfang', cleric: 'guardian_shield' })[c];

export function rollRarity(luck = 0, min: Rarity = 'common', r: Rng = Math.random): Rarity {
  const floor = RARITY_ORDER.indexOf(min), w: Record<string, number> = {};
  for (const k of RARITY_ORDER) if (RARITY_ORDER.indexOf(k) >= floor && RARITIES[k].weight) w[k] = RARITIES[k].weight * (k === 'common' ? 1 : 1 + luck / 60);
  return Object.keys(w).length ? (weighted(w, r) as Rarity) : min;
}
/** Random drop. Usually something the party can wear, so loot stays interesting. */
export function rollLoot(tier: number, o: { luck?: number; min?: Rarity; rarity?: Rarity; classes?: ClassId[]; slot?: string; r?: Rng } = {}): Item {
  const r = o.r ?? Math.random, c = o.classes?.length && r() < 0.8 ? pick(o.classes, r) : null;
  const ok = Object.keys(GEAR).filter((k) => GEAR[k].tier === tier && (!o.slot || GEAR[k].slot === o.slot) && (!c || canUse(c, GEAR[k])));
  return makeItem(pick(ok.length ? ok : Object.keys(GEAR).filter((k) => GEAR[k].tier === tier), r), o.rarity ?? rollRarity(o.luck, o.min, r), r);
}
export const tierFor = (level: number, r: Rng = Math.random) => Math.max(1, Math.min(3, 1 + Math.floor((level + int(0, 2, r)) / 5)));

export function canUse(c: ClassId, b: GearBase): boolean {
  const d = CLASSES[c];
  if (b.slot === 'weapon') return d.weapons.includes(b.type);
  if (b.slot === 'offhand') return d.offhand.includes(b.type);
  if (b.slot === 'chest') return d.armor.includes(b.type);
  if (b.slot === 'helmet') return b.type === 'heavy' ? d.armor.includes('heavy') || d.armor.includes('chain') : true;
  return true;
}
export const slotsFor = (b: GearBase): Slot[] => (b.slot === 'ring' ? ['ring1', 'ring2'] : [b.slot as Slot]);
export const sellPrice = (i: Item) => Math.max(1, Math.floor(i.price * 0.4));
