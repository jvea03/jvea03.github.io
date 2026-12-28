import { BONUS, CLASSES, GEAR, RARITIES, SLOT_NAMES, STATUS, UNIQUES, type Slot, type StatusId } from '../data';
import { derive, tryEquip, type Char } from '../classes/character';
import { baseOf, sellPrice, type Item } from '../equipment/items';
import { h, icon } from './dom';

export const rarityColor = (i: Item) => RARITIES[i.rarity].color;
export const itemRow = (i: Item, right?: Node | string) => [h('span', { class: 'slot', style: `--rar:${rarityColor(i)}` }, icon(baseOf(i).icon)), h('span', { class: 'grow' }, h('b', { style: `color:${rarityColor(i)}` }, i.name), h('small', null, statText(i))), right ? h('span', { class: 'right' }, right) : null];
export const statText = (i: Item) => Object.entries(i.stats).slice(0, 3).map(([k, v]) => `${BONUS[k]?.name ?? k} ${v > 0 ? '+' : ''}${v}${BONUS[k]?.pct ? '%' : ''}`).join(', ') + (Object.keys(i.stats).length > 3 ? '…' : '');

const LINES: [string, (d: ReturnType<typeof derive>) => number, boolean?][] = [
  ['Attack', (d) => d.atk], ['Magic', (d) => d.mag], ['Healing', (d) => d.heal], ['Defense', (d) => d.pdef], ['Magic Def', (d) => d.mdef], ['Max HP', (d) => d.maxHp], ['Max MP', (d) => d.maxMp], ['Speed', (d) => d.spd], ['Critical', (d) => d.crit, true], ['Evasion', (d) => d.eva, true],
];
/** Shows exactly what changes if this character puts the item on. */
export function compare(c: Char, i: Item, slot?: Slot): HTMLElement {
  const e = tryEquip(c, i, slot);
  if (!e) return h('p', { class: 'warn' }, `${c.name} cannot use this. ${CLASSES[c.cls].name}s wear ${[...CLASSES[c.cls].armor].join(', ')} and wield ${CLASSES[c.cls].weapons.join(', ')}.`);
  const a = derive(c), b = derive(c, e.gear), rows = LINES.map(([n, f, p]) => ({ n, a: f(a), b: f(b), p })).filter((r) => r.a !== r.b);
  for (const k of new Set([...Object.keys(a.res), ...Object.keys(b.res)])) if ((a.res[k] ?? 0) !== (b.res[k] ?? 0)) rows.push({ n: BONUS['res_' + k].name, a: a.res[k] ?? 0, b: b.res[k] ?? 0, p: true });
  const old = e.removed.map((x) => x.name).join(' and ');
  return h('div', { class: 'compare' }, h('small', null, old ? `Compared with ${old}` : `${SLOT_NAMES[e.slot]} is empty`), rows.length ? h('ul', null, rows.map((r) => h('li', null, h('span', null, r.n), h('span', { class: 'num' }, `${r.a}${r.p ? '%' : ''}`), h('span', { class: `num ${r.b > r.a ? 'up' : 'down'}` }, `${r.b > r.a ? '▲' : '▼'} ${r.b}${r.p ? '%' : ''}`)))) : h('p', null, 'No change.'));
}
export function itemCard(i: Item): HTMLElement {
  const b = GEAR[i.base];
  return h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('span', { class: 'slot big', style: `--rar:${rarityColor(i)}` }, icon(b.icon, 3)), h('div', null, h('b', { style: `color:${rarityColor(i)}` }, i.name), h('small', null, `${RARITIES[i.rarity].name} ${b.slot === 'weapon' || b.slot === 'offhand' ? b.type : b.slot === 'chest' ? `${b.type} armor` : b.slot}${b.two ? ', two-handed' : ''}`))),
    h('ul', { class: 'stats' }, Object.entries(i.stats).map(([k, v]) => h('li', null, h('span', null, BONUS[k]?.name ?? k), h('span', { class: `num ${v > 0 ? 'up' : 'down'}` }, `${v > 0 ? '+' : ''}${v}${BONUS[k]?.pct ? '%' : ''}`)))),
    i.element ? h('p', { class: 'el' }, `Strikes with ${i.element} damage`) : null, i.unique ? h('p', { class: 'lore' }, UNIQUES[i.unique].lore) : null, h('small', null, `Sells for ${sellPrice(i)} gold`));
}
export const statusChip = (id: StatusId) => h('span', { class: 'chip', style: `--c:${STATUS[id].color}` }, STATUS[id].name);
