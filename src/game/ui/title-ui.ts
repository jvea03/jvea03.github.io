import { audio } from '../audio/audio';
import { BODY_NAMES, HAIR_NAMES, HAIRCOLOR_NAMES, OUTFIT_NAMES, SKIN_NAMES, type Look } from '../art/hero';
import { newChar } from '../classes/character';
import { DIFFICULTY, type Difficulty } from '../combat/battle';
import { bus } from '../core/events';
import { newState } from '../core/state';
import { CLASSES, GEAR, SKILLS, STATS, STAT_NAMES, type ClassId } from '../data';
import { listSlots } from '../saves/saves';
import { btn, h, icon, portrait } from './dom';
import { savePanel } from './save-ui';
import { settingsPanel } from './settings-ui';
import { ui, type Screen } from './ui';

const panel = (title: string, content: (close: () => void) => HTMLElement) => { const close = () => ui.pop(s); const s: Screen = { el: h('div', { class: 'veil' }, h('div', { class: 'window mid' }, h('header', null, h('h2', null, title)), content(close), h('div', { class: 'row end' }, btn('Back', close)))), onCancel: close }; ui.push(s); };

export async function titleScreen() {
  const slots = (await listSlots()).filter((s) => s.state).sort((a, b) => b.state!.savedAt - a.state!.savedAt), last = slots[0]?.state;
  const s: Screen = { el: h('div', { class: 'title' },
    h('h1', null, h('small', null, 'Legends of the'), h('span', null, 'Fallen Kingdom'), h('strong', null, 'Stage One: The Shattered Seal')),
    h('div', { class: 'title-menu' },
      last ? btn('Continue', () => { ui.clear(); audio.fx('ok'); bus.emit('load', last); }, { class: 'primary', 'data-first': true }) : null, btn('New game', () => { audio.fx('ok'); creation(); }, last ? {} : { class: 'primary' }), btn('Load game', () => panel('Load game', (close) => savePanel('load', () => { close(); ui.clear(); }))), btn('Settings', () => panel('Settings', () => settingsPanel(false)))),
    h('p', { class: 'foot' }, 'More stages to come. Your saves carry forward.')) };
  ui.push(s);
}

function creation() {
  let cls: ClassId = 'warrior', diff: Difficulty = 'normal';
  const look: Look = { skin: Math.floor(Math.random() * 5), hair: Math.floor(Math.random() * 5), hairColor: Math.floor(Math.random() * 7), outfit: 0, body: 0 };
  const name = h('input', { type: 'text', maxlength: 12, value: '', placeholder: 'Rowan', 'aria-label': 'Character name', autocomplete: 'off', spellcheck: 'false' });
  const stage = h('div', { class: 'stage' }), info = h('div', { class: 'class-info' }), picks = h('div', { class: 'class-grid', role: 'radiogroup', 'aria-label': 'Class' }), looks = h('div', { class: 'looks' }), diffs = h('div', { class: 'filters' });
  const draw = () => {
    const c = newChar('hero', 'x', cls, look), k = CLASSES[cls], max = 11;
    stage.replaceChildren(portrait(c, 'down0', 6), portrait(c, 'left0', 4), portrait(c, 'up0', 4));
    picks.querySelectorAll('.btn').forEach((b, i) => { const on = Object.keys(CLASSES)[i] === cls; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
    diffs.querySelectorAll('.btn').forEach((b, i) => b.classList.toggle('on', Object.keys(DIFFICULTY)[i] === diff));
    info.replaceChildren(h('p', null, k.blurb), h('ul', { class: 'mini-stats' }, STATS.map((s) => h('li', { title: STAT_NAMES[s] }, h('span', null, s.toUpperCase()), h('span', { class: 'bar stat' }, h('i', { style: `transform:scaleX(${k.base[s] / max})` })), h('span', { class: 'num' }, k.base[s])))),
      h('p', { class: 'dim' }, `HP ${k.hp + k.base.vit * 2} · MP ${k.mp} · Wields ${k.weapons.join(', ')}`), h('p', { class: 'dim' }, `Learns ${k.tree.filter((t) => SKILLS[t].kind !== 'passive').map((t) => SKILLS[t].name).join(', ')}`));
  };
  const step = (label: string, key: keyof Look, names: string[]) => { const v = h('span', { class: 'val' }, names[look[key]]), turn = (n: number) => { look[key] = (look[key] + n + names.length) % names.length; v.textContent = names[look[key]]; draw(); }; return h('div', { class: 'stepper' }, h('span', null, label), btn('‹', () => turn(-1), { 'aria-label': `Previous ${label.toLowerCase()}` }), v, btn('›', () => turn(1), { 'aria-label': `Next ${label.toLowerCase()}` })); };
  looks.append(step('Build', 'body', BODY_NAMES), step('Skin', 'skin', SKIN_NAMES), step('Hair', 'hair', HAIR_NAMES), step('Hair color', 'hairColor', HAIRCOLOR_NAMES), step('Outfit', 'outfit', OUTFIT_NAMES));
  picks.append(...(Object.keys(CLASSES) as ClassId[]).map((c) => btn([icon(GEAR[CLASSES[c].start[0]].icon), h('span', null, CLASSES[c].name)], () => { cls = c; draw(); audio.fx('ok'); }, { role: 'radio' })));
  diffs.append(...(Object.keys(DIFFICULTY) as Difficulty[]).map((d) => btn(DIFFICULTY[d].name, () => { diff = d; draw(); }, { class: 'pill' })));
  const begin = () => { const n = name.value.trim() || 'Rowan'; audio.fx('quest'); ui.clear(); bus.emit('new', newState(n, cls, { ...look }, diff)); };
  const s: Screen = { el: h('div', { class: 'veil' }, h('div', { class: 'window create' }, h('header', null, h('h2', null, 'Who walks into Emberfell?')), h('div', { class: 'cols scroll' }, h('section', null, stage, h('label', { class: 'name' }, h('span', null, 'Name'), name), looks), h('section', null, h('h3', null, 'Class'), picks, info, h('h3', null, 'Difficulty'), diffs)), h('div', { class: 'row end' }, btn('Back', () => ui.pop(s)), btn('Begin', begin, { class: 'primary' })))), onCancel: () => ui.pop(s) };
  ui.push(s); draw(); (picks.firstElementChild as HTMLElement).focus();
}
export function gameOver(): void {
  ui.clear(); audio.play('gameover');
  const s: Screen = { el: h('div', { class: 'veil over' }, h('div', { class: 'ending' }, h('h1', null, 'Fallen'), h('p', null, 'The bell under the Whisperwood tolls once more.'), h('div', { class: 'title-menu' }, btn('Try again from the last save', async () => { const a = (await listSlots()).filter((x) => x.state).sort((x, y) => y.state!.savedAt - x.state!.savedAt)[0]; ui.clear(); if (a) bus.emit('load', a.state); else bus.emit('title'); }, { class: 'primary' }), btn('Load game', () => panel('Load game', (close) => savePanel('load', () => { close(); ui.clear(); }))), btn('Title screen', () => { ui.clear(); bus.emit('title'); })))) };
  ui.push(s);
}
export function chapterEnd(played: number, level: number): Promise<void> {
  return new Promise((ok) => { audio.play('victory'); const s: Screen = { el: h('div', { class: 'veil over dawn' }, h('div', { class: 'ending' }, h('h1', null, 'Stage One complete'), h('p', null, 'One seal is lost, and six still hold. Somewhere beneath the Fallen Kingdom, a dead emperor has begun to count.'), h('p', { class: 'num' }, `Level ${level} · ${Math.max(1, Math.round(played / 60))} minutes`), h('p', { class: 'dim' }, 'This is the end of the story so far. Emberfell, the Whisperwood and the crypt stay open to explore.'), btn('Keep playing', () => { ui.pop(s); ok(); }, { class: 'primary' }))), onCancel: () => { ui.pop(s); ok(); } }; ui.push(s); });
}
