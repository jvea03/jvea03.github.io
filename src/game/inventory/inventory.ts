import { bus } from '../core/events';
import { G } from '../core/state';
import { GEAR, GOODS, RARITY_ORDER, type Slot } from '../data';
import { clampVitals, derive, tryEquip, type Char } from '../classes/character';
import { sellPrice, type Item } from '../equipment/items';

export const STACK_MAX = 99;
export function addGoods(id: string, n = 1) { G.s.goods[id] = Math.min(STACK_MAX, (G.s.goods[id] ?? 0) + n); bus.emit('goods', id); }
export function takeGoods(id: string, n = 1): boolean { if ((G.s.goods[id] ?? 0) < n) return false; G.s.goods[id] -= n; if (!G.s.goods[id]) delete G.s.goods[id]; return true; }
export function addGear(i: Item) { G.s.gear.push(i); }
export function removeGear(i: Item) { G.s.gear = G.s.gear.filter((x) => x.uid !== i.uid); }

/** Moves an item from the bag onto a character. Anything displaced returns to the bag. */
export function equip(c: Char, i: Item, slot?: Slot): boolean {
  const e = tryEquip(c, i, slot);
  if (!e) return false;
  removeGear(i); c.gear = e.gear; i.seen = true;
  for (const r of e.removed) addGear(r);
  clampVitals(c); bus.emit('look', c.id);
  return true;
}
export function unequip(c: Char, slot: Slot) { const i = c.gear[slot]; if (!i) return; c.gear[slot] = null; addGear(i); clampVitals(c); bus.emit('look', c.id); }
export function sellGear(i: Item) { removeGear(i); G.s.gold += sellPrice(i); }

export type SortKey = 'newest' | 'rarity' | 'type' | 'value';
export function sortGear(items: Item[], by: SortKey): Item[] {
  const a = [...items];
  if (by === 'newest') return a.reverse();
  if (by === 'rarity') return a.sort((x, y) => RARITY_ORDER.indexOf(y.rarity) - RARITY_ORDER.indexOf(x.rarity) || y.price - x.price);
  if (by === 'value') return a.sort((x, y) => y.price - x.price);
  return a.sort((x, y) => GEAR[x.base].slot.localeCompare(GEAR[y.base].slot) || y.price - x.price);
}
/** Uses a consumable outside battle. Returns an error message, or null when it worked. */
export function useGoods(id: string, c: Char): string | null {
  const u = GOODS[id].use, d = derive(c);
  if (!u || u.damage) return 'This can only be used in battle.';
  if (u.revive) { if (c.hp > 0) return `${c.name} is already on their feet.`; if (!takeGoods(id)) return 'None left.'; c.hp = Math.round((d.maxHp * u.revive) / 100); return null; }
  if (u.cleanse) return 'Ailments fade by themselves after a battle.';
  if (u.hp && c.hp >= d.maxHp) return `${c.name} is already at full health.`;
  if (u.mp && c.mp >= d.maxMp) return `${c.name} is already at full MP.`;
  if (!takeGoods(id)) return 'None left.';
  if (u.hp) c.hp = Math.min(d.maxHp, c.hp + u.hp);
  if (u.mp) c.mp = Math.min(d.maxMp, c.mp + u.mp);
  return null;
}
