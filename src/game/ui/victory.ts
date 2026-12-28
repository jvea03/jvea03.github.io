import { audio } from '../audio/audio';
import { bar, btn, h, icon, portrait } from './dom';
import { itemRow } from './items';
import { ui, type Screen } from './ui';
import { SKILLS, GOODS } from '../data';
import { xpNext, type Char, type LevelUp } from '../classes/character';
import type { Item } from '../equipment/items';

export function victory(o: { xp: number; gold: number; items: Item[]; goods: string[]; ups: LevelUp[]; party: Char[] }): Promise<void> {
  return new Promise((ok) => {
    if (o.ups.length) setTimeout(() => audio.fx('levelup'), 350);
    const done = () => { ui.pop(s); ok(); };
    const s: Screen = { el: h('div', { class: 'veil clear' }, h('div', { class: 'window victory' }, h('h2', null, 'Victory'), h('p', { class: 'spoils' }, h('span', null, `${o.xp} XP each`), h('span', { class: 'gold' }, icon('coin', 1), `${o.gold}`)),
      h('div', { class: 'scroll' }, h('div', { class: 'gains' }, o.party.map((c) => { const u = o.ups.find((x) => x.char === c); return h('div', { class: `gain${u ? ' up' : ''}` }, portrait(c, u ? 'cheer' : 'down0', 2), h('div', { class: 'grow' }, h('b', null, `${c.name} `, h('small', null, `Lv ${c.level}`)), bar('xp', c.xp, xpNext(c.level)), u ? h('small', { class: 'up' }, `Level up! HP +${u.hp}, MP +${u.mp}, 3 stat points, 1 skill point`) : h('small', null, `${xpNext(c.level) - c.xp} XP to go`), u?.unlocked.length ? h('small', { class: 'new' }, `Can now learn ${u.unlocked.map((x) => SKILLS[x].name).join(', ')}`) : null)); })),
        o.items.length || o.goods.length ? h('div', { class: 'loot' }, o.items.map((i) => h('div', { class: 'item static' }, itemRow(i))), o.goods.map((g) => h('div', { class: 'item static' }, h('span', { class: 'slot' }, icon(GOODS[g].icon)), h('b', null, GOODS[g].name)))) : null), h('div', { class: 'row end' }, btn('Continue', done, { class: 'primary' })))), onCancel: done };
    ui.push(s);
  });
}
