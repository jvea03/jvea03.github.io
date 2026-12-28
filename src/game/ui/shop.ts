import { audio } from '../audio/audio';
import { bus } from '../core/events';
import { G } from '../core/state';
import { GEAR, GOODS } from '../data';
import { canUse, makeItem, sellPrice, type Item } from '../equipment/items';
import { addGear, addGoods, sellGear, takeGoods } from '../inventory/inventory';
import { btn, h, icon, portrait } from './dom';
import { compare, itemCard, itemRow } from './items';
import { sheet } from './menu';
import { ui, type Screen } from './ui';

export interface Shop { title: string; gear: string[]; goods: string[] }
/** Buying and selling. Resolves when the player leaves. */
export function openShop(shop: Shop): Promise<void> {
  return new Promise((done) => {
    let tab: 'gear' | 'goods' | 'sell' = shop.gear.length ? 'gear' : 'goods';
    const stock: Item[] = shop.gear.map((b) => makeItem(b)), body = h('div', { class: 'list scroll' }), tabs = h('div', { class: 'filters' }), purse = h('span', { class: 'purse gold' });
    const close = () => { ui.pop(s); done(); };
    const s: Screen = { el: h('div', { class: 'veil' }, h('div', { class: 'window shop' }, h('header', null, h('h2', null, shop.title), purse), tabs, body, h('div', { class: 'row end' }, btn('Leave', close)))), onCancel: close };
    const price = (n: number) => h('span', { class: `gold num${n > G.s.gold ? ' poor' : ''}` }, icon('coin', 1), n);
    const pay = (n: number) => { if (G.s.gold < n) { audio.fx('no'); bus.emit('toast', `You are ${n - G.s.gold} gold short.`); return false; } G.s.gold -= n; audio.fx('coin'); return true; };
    const draw = () => {
      const i = [...body.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement), y = body.scrollTop;
      purse.replaceChildren(icon('coin', 1), String(G.s.gold));
      tabs.replaceChildren(...([['gear', 'Equipment'], ['goods', 'Supplies'], ['sell', 'Sell']] as const).filter(([t]) => (t === 'gear' ? shop.gear.length : t === 'goods' ? shop.goods.length : true)).map(([t, n]) => btn(n, () => { tab = t; body.scrollTop = 0; draw(); }, { class: `pill${tab === t ? ' on' : ''}` })));
      const fit = (x: Item) => h('span', { class: 'fits' }, G.s.party.filter((c) => canUse(c.cls, GEAR[x.base])).map((c) => portrait(c, 'down0', 1, true)));
      body.replaceChildren(...(tab === 'gear' ? stock.map((x) => btn(itemRow(x, h('span', null, fit(x), price(x.price))), () => buy(x), { class: 'item' }))
        : tab === 'goods' ? shop.goods.map((g) => btn([h('span', { class: 'slot' }, icon(GOODS[g].icon)), h('span', { class: 'grow' }, h('b', null, GOODS[g].name), h('small', null, `${GOODS[g].desc} You have ${G.s.goods[g] ?? 0}.`)), h('span', { class: 'right' }, price(GOODS[g].price))], () => { if (pay(GOODS[g].price)) addGoods(g); draw(); }, { class: 'item' }))
          : [...G.s.gear.map((x) => btn(itemRow(x, h('span', { class: 'gold num' }, icon('coin', 1), sellPrice(x))), () => sheet([itemCard(x)], [[`Sell for ${sellPrice(x)}`, () => { sellGear(x); audio.fx('coin'); }]], draw), { class: 'item' })), ...Object.entries(G.s.goods).filter(([g]) => !GOODS[g].key).map(([g, n]) => btn([h('span', { class: 'slot' }, icon(GOODS[g].icon)), h('span', { class: 'grow' }, h('b', null, GOODS[g].name), h('small', null, `You have ${n}`)), h('span', { class: 'right gold num' }, icon('coin', 1), Math.floor(GOODS[g].price * 0.4))], () => { if (takeGoods(g)) { G.s.gold += Math.floor(GOODS[g].price * 0.4); audio.fx('coin'); } draw(); }, { class: 'item' }))]));
      if (!body.children.length) body.append(h('p', { class: 'empty' }, 'You have nothing to sell.'));
      body.scrollTop = y; const b = body.querySelectorAll('button'); if (i >= 0 && b.length) b[Math.min(i, b.length - 1)].focus({ preventScroll: true });
    };
    const buy = (x: Item) => sheet([itemCard(x), ...G.s.party.filter((c) => canUse(c.cls, GEAR[x.base])).map((c) => h('div', null, h('h4', null, c.name), compare(c, x)))], [[`Buy for ${x.price}`, () => { if (pay(x.price)) { addGear(makeItem(x.base)); bus.emit('toast', `Bought ${x.name}. Equip it from the menu.`); } }]], draw);
    ui.push(s); draw(); ui.focusFirst(body);
  });
}
