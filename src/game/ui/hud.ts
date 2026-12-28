import { audio } from '../audio/audio';
import { bus } from '../core/events';
import { input, type Dir } from '../core/input';
import { settings } from '../core/settings';
import { G } from '../core/state';
import { MAPS, QUESTS } from '../data';
import { derive } from '../classes/character';
import { questStep } from '../quests/quests';
import { bar, h, icon, portrait } from './dom';

/** On-screen display while exploring: party health, tracked quest, minimap and touch controls. */
export class Hud {
  el = h('div', { class: 'hud' }); mini = h('canvas', { class: 'mini', width: 60, height: 60, 'aria-hidden': 'true' });
  private party = h('div', { class: 'hud-party' }); private quest = h('div', { class: 'hud-quest' }); private place = h('div', { class: 'place' }); private hint = h('div', { class: 'hint' }); private pad: HTMLElement; private off: (() => void)[] = [];
  constructor(root: HTMLElement) {
    const nub = h('i'); this.pad = h('div', { class: 'dpad', 'aria-hidden': 'true' }, h('b', { class: 'u' }), h('b', { class: 'd' }), h('b', { class: 'l' }), h('b', { class: 'r' }), nub);
    const track = (e: PointerEvent) => { const r = this.pad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; const d: Dir | null = Math.hypot(x, y) < r.width * 0.1 ? null : Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down'; input.touchDir = d; this.pad.dataset.dir = d ?? ''; };
    this.pad.addEventListener('pointerdown', (e) => { e.preventDefault(); this.pad.setPointerCapture(e.pointerId); track(e); }); this.pad.addEventListener('pointermove', (e) => { if (this.pad.hasPointerCapture(e.pointerId)) track(e); });
    const end = () => { input.touchDir = null; this.pad.dataset.dir = ''; }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) this.pad.addEventListener(t, end);
    const tb = (c: string, label: string, act: 'confirm' | 'menu' | 'inventory', kid: Node | string) => h('button', { type: 'button', class: `tb ${c}`, 'aria-label': label, tabindex: '-1', onpointerdown: (e: Event) => { e.preventDefault(); input.device = 'touch'; input.emit(act); } }, kid);
    this.el.append(h('div', { class: 'hud-left' }, this.party, this.quest), h('div', { class: 'hud-right' }, this.place, this.mini), this.hint, this.pad, h('div', { class: 'tbs' }, tb('act', 'Interact', 'confirm', 'A'), tb('bag', 'Inventory', 'inventory', icon('tome')), tb('men', 'Menu', 'menu', '≡')), h('button', { type: 'button', class: 'menu-btn', tabindex: '-1', onclick: () => input.emit('menu') }, 'Menu'));
    root.prepend(this.el);
    this.off.push(bus.on('quests', () => this.draw()), bus.on('party', () => this.draw()), bus.on('look', () => this.draw()), bus.on('ui', () => this.draw()), bus.on('settings', () => this.touch())); this.touch(); this.draw();
  }
  private touch() { const on = settings.touch === 'on' || (settings.touch === 'auto' && matchMedia('(pointer: coarse)').matches); document.body.classList.toggle('touch', on); }
  draw() {
    if (!G.s) return;
    this.party.replaceChildren(...G.s.party.map((c) => { const d = derive(c); return h('div', { class: 'mate' }, portrait(c, 'down0', 2, true), h('div', null, h('span', null, `${c.name} `, h('small', null, `Lv ${c.level}`), c.statPts || c.skillPts ? h('em', { title: 'Points to spend' }, '+') : null), bar('hp', c.hp, d.maxHp), bar('mp', c.mp, d.maxMp))); }));
    // The main quest, plus one side quest: whichever is ready to hand in, or the first active one.
    const side = ['petals', 'wolves', 'web'].filter((q) => questStep(q)).sort((a, b) => Number(questStep(b)!.kind === 'talk') - Number(questStep(a)!.kind === 'talk'))[0], ids = ['seal', side].filter((q) => q && questStep(q));
    this.quest.replaceChildren(...(ids.length ? ids.map((id) => { const s = questStep(id)!; return h('div', null, h('b', null, QUESTS[id].title), h('span', null, s.text + (s.count ? ` (${G.s.quests[id].count}/${s.count})` : ''))); }) : !G.s.quests.seal ? [h('b', null, 'Emberfell'), h('span', null, 'Speak with Elder Maelis in the red-roofed hall')] : []));
  }
  setPlace(id: string) { this.place.textContent = MAPS[id].name; }
  setHint(t: string) { if (this.hint.textContent !== t) this.hint.textContent = t; }
  destroy() { this.off.forEach((f) => f()); input.touchDir = null; this.el.remove(); }
}
export const chime = (id: string) => audio.fx(id);
