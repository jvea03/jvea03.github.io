import { audio } from '../audio/audio';
import { bus } from '../core/events';
import { G } from '../core/state';
import { CLASSES, GEAR, GOODS, MAPS, QUESTS, SKILLS, SLOTS, SLOT_NAMES, STATS, STAT_HELP, STAT_NAMES, type Slot } from '../data';
import { canLearn, derive, learn, MAX_LEVEL, xpNext, type Char } from '../classes/character';
import { sellPrice, slotsFor, type Item } from '../equipment/items';
import { equip, removeGear, sortGear, takeGoods, unequip, useGoods, type SortKey } from '../inventory/inventory';
import { rewardLine } from '../quests/quests';
import { rankPower, skillLine } from '../skills/skills';
import { bar, btn, h, icon, portrait } from './dom';
import { compare, itemCard, itemRow, rarityColor } from './items';
import { settingsPanel } from './settings-ui';
import { savePanel } from './save-ui';
import { ui, type Screen } from './ui';

type Tab = 'status' | 'items' | 'equip' | 'skills' | 'quests' | 'map' | 'party' | 'save' | 'settings';
const TABS: [Tab, string, string][] = [['status', 'Status', 'potion'], ['items', 'Inventory', 'tome'], ['equip', 'Equipment', 'sword'], ['skills', 'Skills', 'wand'], ['party', 'Party', 'shield'], ['quests', 'Quests', 'ring'], ['map', 'Map', 'charm'], ['save', 'Save', 'key'], ['settings', 'Settings', 'gloves']];
let who = 0, sort: SortKey = 'newest', filter = 'all';

/** The pause menu: nine tabs sharing one window. */
export function openMenu(tab: Tab = 'status', travel?: (stone: string) => void) {
  audio.fx('ok');
  const body = h('div', { class: 'menu-body' }), nav = h('nav', { class: 'menu-nav', 'aria-label': 'Menu' });
  const s: Screen = {
    el: h('div', { class: 'veil' }, h('div', { class: 'window menu' }, nav, h('div', { class: 'menu-main' }, body), h('button', { type: 'button', class: 'close', 'aria-label': 'Close menu', onclick: () => ui.pop(s) }, '×'))),
    onCancel: () => { const inNav = nav.contains(document.activeElement); if (inNav) ui.pop(s); else (nav.querySelector('.on') as HTMLElement)?.focus(); },
    onAction: (a) => { if (a !== 'inventory') return false; if (tab === 'items') ui.pop(s); else go('items'); return true; },
  };
  const members = (draw: () => void) => h('div', { class: 'members', role: 'tablist' }, G.s.party.map((c, i) => btn([portrait(c, 'down0', 2, true), h('span', null, c.name)], () => { who = i; draw(); }, { class: `member${i === who ? ' on' : ''}`, role: 'tab', 'aria-selected': i === who })));
  /** Redraws the panel and puts focus back on the same control, so keyboard and gamepad users keep their place. */
  const redraw = (f: () => (Node | null)[]) => {
    who = Math.min(who, G.s.party.length - 1);
    const focus = [...body.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement), top = body.querySelector('.scroll')?.scrollTop ?? 0, mt = body.scrollTop;
    body.replaceChildren(...f().filter((x): x is Node => !!x));
    const sc = body.querySelector('.scroll'); if (sc) sc.scrollTop = top; body.scrollTop = mt;
    if (focus >= 0) { const b = [...body.querySelectorAll<HTMLButtonElement>('button')]; for (let i = Math.min(focus, b.length - 1); i >= 0; i--) if (!b[i].disabled) { b[i].focus({ preventScroll: true }); break; } }
  };
  const head = (t: string, right?: Node | string) => h('header', null, h('h2', null, t), right ? h('span', { class: 'purse' }, right) : null);
  const purse = () => h('span', { class: 'gold' }, icon('coin', 1), `${G.s.gold}`);

  const views: Record<Tab, () => void> = {
    status: () => redraw(() => {
      const c = G.s.party[who], d = derive(c), k = CLASSES[c.cls];
      return [head('Status', purse()), members(views.status), h('div', { class: 'cols scroll' },
        h('section', null, h('div', { class: 'hero-head' }, portrait(c, 'down0', 4), h('div', null, h('h3', null, c.name), h('p', null, `Level ${c.level} ${k.name}`), h('small', null, `${k.strengths}. ${k.weaknesses}.`))),
          h('div', { class: 'vital' }, h('span', null, 'HP'), bar('hp', c.hp, d.maxHp), h('span', { class: 'num' }, `${c.hp} / ${d.maxHp}`)), h('div', { class: 'vital' }, h('span', null, 'MP'), bar('mp', c.mp, d.maxMp), h('span', { class: 'num' }, `${c.mp} / ${d.maxMp}`)),
          h('div', { class: 'vital' }, h('span', null, 'XP'), bar('xp', c.xp, c.level >= MAX_LEVEL ? 1 : xpNext(c.level)), h('span', { class: 'num' }, c.level >= MAX_LEVEL ? 'Max' : `${c.xp} / ${xpNext(c.level)}`)),
          h('ul', { class: 'stats two' }, ([['Attack', d.atk], ['Magic', d.mag], ['Healing', d.heal], ['Defense', d.pdef], ['Magic Def', d.mdef], ['Speed', d.spd], ['Critical', `${d.crit}%`], ['Evasion', `${d.eva}%`], ...Object.entries(d.res).map(([e, v]) => [`${e[0].toUpperCase() + e.slice(1)} resist`, `${v}%`])] as [string, string | number][]).map(([n, v]) => h('li', null, h('span', null, n), h('span', { class: 'num' }, v))))),
        h('section', null, h('h3', null, 'Attributes ', c.statPts ? h('em', null, `${c.statPts} to spend`) : null), h('ul', { class: 'attrs' }, STATS.map((x) => h('li', null, h('span', { class: 'grow' }, h('b', null, STAT_NAMES[x]), h('small', null, STAT_HELP[x])), h('span', { class: 'num' }, d.stats[x]), c.statPts ? btn('+', () => { c.added[x]++; c.statPts--; if (x === 'vit') c.hp += 2; audio.fx('ok'); views.status(); }, { class: 'plus', 'aria-label': `Raise ${STAT_NAMES[x]}` }) : null)))))];
    }),
    items: () => redraw(() => {
      const kinds = ['all', 'consumable', 'weapon', 'armor', 'jewelry'], gear = sortGear(G.s.gear, sort).filter((i) => { const sl = GEAR[i.base].slot; return filter === 'all' || (filter === 'weapon' ? ['weapon', 'offhand'].includes(sl) : filter === 'armor' ? ['helmet', 'chest', 'gloves', 'boots'].includes(sl) : filter === 'jewelry' ? ['necklace', 'ring', 'accessory'].includes(sl) : false); });
      const goods = filter === 'all' || filter === 'consumable' ? Object.entries(G.s.goods) : [];
      return [head('Inventory', purse()), h('div', { class: 'filters' }, kinds.map((k) => btn(k[0].toUpperCase() + k.slice(1), () => { filter = k; views.items(); }, { class: `pill${filter === k ? ' on' : ''}` })), btn(`Sort: ${sort}`, () => { const o: SortKey[] = ['newest', 'rarity', 'type', 'value']; sort = o[(o.indexOf(sort) + 1) % o.length]; views.items(); }, { class: 'pill sort' })),
        h('div', { class: 'list scroll' }, goods.map(([id, n]) => btn([h('span', { class: 'slot' }, icon(GOODS[id].icon)), h('span', { class: 'grow' }, h('b', null, GOODS[id].name), h('small', null, GOODS[id].desc)), h('span', { class: 'right num' }, `×${n}`)], () => goodsSheet(id, views.items), { class: 'item' })),
          gear.map((i) => btn(itemRow(i, i.seen ? undefined : 'New'), () => { i.seen = true; gearSheet(i, views.items); }, { class: 'item' })), !goods.length && !gear.length ? h('p', { class: 'empty' }, filter === 'all' ? 'Your bag is empty. Chests, monsters and shops will change that.' : `No ${filter} items in your bag.`) : null)];
    }),
    equip: () => redraw(() => {
      const c = G.s.party[who];
      return [head('Equipment'), members(views.equip), h('div', { class: 'list scroll slots' }, SLOTS.map((k) => { const i = c.gear[k], can = G.s.gear.filter((x) => slotsFor(GEAR[x.base]).includes(k)).length; return btn(i ? itemRow(i, SLOT_NAMES[k]) : [h('span', { class: 'slot' }), h('span', { class: 'grow dim' }, h('b', null, 'Empty'), h('small', null, can ? `${can} in your bag` : 'Nothing in your bag fits')), h('span', { class: 'right' }, SLOT_NAMES[k])], () => slotSheet(c, k, views.equip), { class: 'item' }); }))];
    }),
    skills: () => redraw(() => {
      const c = G.s.party[who], tree = CLASSES[c.cls].tree, W = 3, H = Math.max(...tree.map((t) => SKILLS[t].pos![1])) + 1;
      const svg = `<svg viewBox="0 0 ${W * 100} ${H * 100}" preserveAspectRatio="none" aria-hidden="true">${tree.flatMap((t) => Object.entries(SKILLS[t].req ?? {}).map(([r, n]) => { const [a, b] = SKILLS[r].pos!, [x, y] = SKILLS[t].pos!; return `<path class="${(c.skills[r] ?? 0) >= n ? 'lit' : ''}" vector-effect="non-scaling-stroke" d="M${a * 100 + 50} ${b * 100 + 50} V${b * 100 + 100} H${x * 100 + 50} V${y * 100 + 50}"/>`; })).join('')}</svg>`;
      const box = h('div', { class: 'tree scroll' }), inner = h('div', { class: 'tree-in', style: `--rows:${H}` }); inner.innerHTML = svg;
      for (const t of tree) { const k = SKILLS[t], rank = c.skills[t] ?? 0, can = canLearn(c, t).ok; inner.append(btn([h('b', null, k.name), h('span', { class: 'pips' }, Array.from({ length: k.maxRank ?? 1 }, (_, i) => h('i', { class: i < rank ? 'on' : '' }))), h('small', null, k.kind === 'passive' ? 'Passive' : `${k.mp} MP`)], () => skillSheet(c, t, views.skills), { class: `node ${rank ? 'known' : can ? 'ready' : 'locked'}`, style: `grid-column:${k.pos![0] + 1};grid-row:${k.pos![1] + 1}` })); }
      box.append(inner);
      return [head('Skills', h('em', null, `${c.skillPts} skill point${c.skillPts === 1 ? '' : 's'}`)), members(views.skills), box];
    }),
    party: () => redraw(() => [head('Party'), h('p', { class: 'note' }, 'Front row deals and takes full physical damage. Back row takes 30% less, and deals 25% less unless using a staff, wand or magic.'),
      h('div', { class: 'list scroll' }, G.s.party.map((c, i) => { const d = derive(c); return h('div', { class: 'item static' }, portrait(c, 'left0', 2), h('span', { class: 'grow' }, h('b', null, c.name), h('small', null, `Level ${c.level} ${CLASSES[c.cls].name} · HP ${c.hp}/${d.maxHp} · MP ${c.mp}/${d.maxMp}`)), btn(c.row === 'front' ? 'Front row' : 'Back row', () => { c.row = c.row === 'front' ? 'back' : 'front'; audio.fx('ok'); views.party(); }), i > 1 ? btn('Move up', () => { const p = G.s.party; [p[i - 1], p[i]] = [p[i], p[i - 1]]; audio.fx('ok'); bus.emit('look', ''); views.party(); }) : null); }),
        h('div', { class: 'item static' }, h('span', { class: 'grow' }, h('b', null, 'Auto-battle'), h('small', null, 'Everyone picks their own actions. You can switch it during a fight too.')), btn(G.s.auto ? 'On' : 'Off', () => { G.s.auto = !G.s.auto; views.party(); }, { 'aria-pressed': G.s.auto })), G.s.party.length < 4 ? h('p', { class: 'empty' }, 'There is room for more. People in Emberfell and the Whisperwood may be persuaded.') : null)]),
    quests: () => redraw(() => {
      const ids = Object.keys(G.s.quests), act = ids.filter((i) => !G.s.quests[i].done), done = ids.filter((i) => G.s.quests[i].done);
      const card = (id: string) => { const q = QUESTS[id], p = G.s.quests[id]; return h('article', { class: `quest${p.done ? ' done' : ''}`, tabindex: '0' }, h('h3', null, q.title, h('em', null, q.type)), h('p', null, q.desc), p.done ? null : h('ol', null, q.steps.slice(0, p.step + 1).map((x, i) => h('li', { class: i < p.step ? 'met' : '' }, x.text, i === p.step && x.count ? h('span', { class: 'num' }, ` ${p.count} / ${x.count}`) : null))), h('small', null, `${p.done ? 'Rewarded' : 'Reward'}: ${rewardLine(id)}`)); };
      return [head('Quests'), h('div', { class: 'scroll quests' }, !ids.length ? h('p', { class: 'empty' }, 'Nothing yet. Elder Maelis is waiting in the red-roofed hall.') : null, act.map(card), done.length ? h('h3', { class: 'sub' }, 'Completed') : null, done.map(card))];
    }),
    map: () => redraw(() => {
      const nodes: [string, string, number, number, string | null][] = [['village', 'Emberfell', 17, 62, 'village'], ['forest', 'The Whisperwood', 47, 50, 'forest'], ['crypt', 'The Hollow Crypt', 76, 27, 'crypt'], ['sanctum', 'Rootbound Sanctum', 85, 12, null]], outer = ['hall', 'smithy', 'inn', 'chapel'].includes(G.s.map) ? 'village' : G.s.map;
      return [head('World map', MAPS[G.s.map].name), h('div', { class: 'worldmap' }, nodes.filter(([m]) => G.s.visited.includes(m)).map(([m, n, x, y, st]) => btn([h('i'), n], () => { if (travel && st && G.s.stones.includes(st)) { ui.pop(s); travel(st); } else bus.emit('toast', st && G.s.stones.includes(st) ? 'Touch any waystone to travel between them.' : 'No awakened waystone there.'); }, { class: `node-pin${m === outer ? ' here' : ''}${st && G.s.stones.includes(st) ? ' stone' : ''}`, style: `left:${x}%;top:${y}%` }))), h('p', { class: 'note' }, travel ? 'Choose an awakened waystone to travel there.' : 'Places appear as you find them. Blue pins have an awakened waystone, and touching any waystone lets you travel to the others.')];
    }),
    save: () => redraw(() => [head('Save'), savePanel('save', () => ui.pop(s))]),
    settings: () => redraw(() => [head('Settings'), settingsPanel(true)]),
  };
  const go = (t: Tab) => { tab = t; nav.querySelectorAll('.btn').forEach((b, i) => b.classList.toggle('on', TABS[i][0] === t)); body.replaceChildren(); views[t](); };
  nav.append(...TABS.map(([t, n, i]) => btn([icon(i, 1), h('span', null, n)], () => { go(t); audio.fx('ok'); }, { class: 'tab', ...(t === tab ? { 'data-first': true } : {}) })));
  ui.push(s); go(tab);
  return s;
}

/** Small window over the menu with details and actions. */
export function sheet(content: Node[], actions: [string, () => void, boolean?][], done?: () => void) {
  const close = () => { ui.pop(s); done?.(); };
  const s: Screen = { el: h('div', { class: 'veil' }, h('div', { class: 'window sheet', role: 'dialog' }, h('div', { class: 'scroll' }, ...content), h('div', { class: 'row end' }, btn('Back', close), actions.map(([n, f, dis], i) => btn(n, () => { f(); close(); }, { class: i === actions.length - 1 ? 'primary' : '', disabled: dis, ...(i === actions.length - 1 && !dis ? { 'data-first': true } : {}) }))))), onCancel: close };
  ui.push(s); return { close };
}
function goodsSheet(id: string, done: () => void) {
  const g = GOODS[id];
  const targets = h('div', { class: 'list' });
  const draw = () => targets.replaceChildren(...(g.use && !g.use.damage && !g.use.cleanse ? G.s.party.map((c) => { const d = derive(c); return btn([portrait(c, 'down0', 2, true), h('span', { class: 'grow' }, h('b', null, c.name), h('small', null, `HP ${c.hp}/${d.maxHp} · MP ${c.mp}/${d.maxMp}`)), h('span', { class: 'right' }, 'Use')], () => { const e = useGoods(id, c); audio.fx(e ? 'no' : 'heal'); if (e) bus.emit('toast', e); if (!G.s.goods[id]) sh.close(); else draw(); }, { class: 'item' }); }) : []));
  draw();
  const sh = sheet([h('div', { class: 'card' }, h('div', { class: 'card-head' }, h('span', { class: 'slot big' }, icon(g.icon, 3)), h('div', null, h('b', null, g.name), h('small', null, g.key ? 'Key item' : `You have ${G.s.goods[id]}`))), h('p', null, g.desc)), targets], g.key ? [] : [['Drop one', () => { takeGoods(id); }]], done);
}
function gearSheet(i: Item, done: () => void) {
  const cmp = h('div'), show = (c: Char) => cmp.replaceChildren(h('h4', null, `On ${c.name}`), compare(c, i));
  const c0 = G.s.party[who] ?? G.s.party[0]; show(c0);
  sheet([itemCard(i), h('div', { class: 'members' }, G.s.party.map((c) => btn([portrait(c, 'down0', 2, true), h('span', null, c.name)], () => { who = G.s.party.indexOf(c); show(c); }, { class: 'member' }))), cmp],
    [[`Drop`, () => { void ui.confirm(`Drop ${i.name}? It will be gone for good. A shop would pay ${sellPrice(i)} gold.`, 'Drop it', 'Keep it').then((y) => { if (y) { removeGear(i); done(); } }); }], ['Equip', () => { const c = G.s.party[who]; if (equip(c, i)) { audio.fx('item'); bus.emit('toast', `${c.name} equipped ${i.name}`); } else { audio.fx('no'); bus.emit('toast', `${c.name} cannot use ${i.name}`); } }]], done);
}
function slotSheet(c: Char, slot: Slot, done: () => void) {
  const cur = c.gear[slot], fits = G.s.gear.filter((x) => slotsFor(GEAR[x.base]).includes(slot)), box = h('div');
  const list = h('div', { class: 'list' }, fits.map((i) => btn(itemRow(i), () => { if (sel === i) { if (equip(c, i, slot)) { audio.fx('item'); sh.close(); } else audio.fx('no'); return; } sel = i; list.querySelectorAll('.item').forEach((e, k) => e.classList.toggle('on', fits[k] === i)); box.replaceChildren(compare(c, i, slot), h('small', null, 'Select it again to equip.')); }, { class: 'item' })));
  let sel: Item | null = null;
  const sh = sheet([h('h3', null, `${c.name}: ${SLOT_NAMES[slot]}`), cur ? itemCard(cur) : h('p', { class: 'dim' }, 'Nothing equipped.'), fits.length ? h('h4', null, 'In your bag') : h('p', { class: 'empty' }, 'Nothing in your bag fits this slot.'), list, box], cur ? [['Take off', () => { unequip(c, slot); audio.fx('back'); }]] : [], done);
}
function skillSheet(c: Char, id: string, done: () => void) {
  const k = SKILLS[id], rank = c.skills[id] ?? 0, can = canLearn(c, id), next = rank && rank < (k.maxRank ?? 1) && k.power && !k.revive ? `Next rank: power ${Math.round(rankPower(k, rank + 1) * 100)}%` : '';
  sheet([h('h3', null, k.name), h('p', null, k.desc ?? ''), h('p', { class: 'dim' }, skillLine(id, rank || 1)), next ? h('p', { class: 'dim' }, next) : h('span'), h('p', null, `Rank ${rank} of ${k.maxRank}`), can.ok ? h('span') : h('p', { class: 'warn' }, can.why ?? '')], [[rank ? 'Improve (1 point)' : 'Learn (1 point)', () => { if (learn(c, id)) { audio.fx('levelup'); bus.emit('toast', `${c.name}: ${k.name} rank ${c.skills[id]}`); } }, !can.ok]], done);
}
export { rarityColor };
