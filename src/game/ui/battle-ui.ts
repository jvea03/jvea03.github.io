import { audio } from '../audio/audio';
import type { Action, Battle, Ev, Unit } from '../combat/battle';
import { G } from '../core/state';
import { GOODS, SKILLS, STATUS } from '../data';
import { usable, skillLine } from '../skills/skills';
import { bar, btn, h, icon, portrait } from './dom';
import { statusChip } from './items';
import { ui, type Screen } from './ui';

/** Everything drawn in HTML during a fight: turn order, party panel, commands and the message line. */
export class BattleUI {
  el = h('div', { class: 'battle' }); private order = h('ol', { class: 'order', 'aria-label': 'Turn order' }); private msg = h('div', { class: 'battle-msg', role: 'status', 'aria-live': 'polite' }); private team = h('div', { class: 'team' }); private cmd = h('div', { class: 'cmd' }); private numbers = h('div', { class: 'numbers', 'aria-hidden': 'true' }); private screen: Screen; panel: HTMLElement;
  onTarget: (u: Unit | null) => void = () => {}; private pickTarget: ((u: Unit) => void) | null = null; private choices: Unit[] = []; private back: (() => void) | null = null; private autoBtn: HTMLButtonElement; onAuto: () => void = () => {};
  constructor(private b: Battle) {
    this.autoBtn = btn('Auto', () => { G.s.auto = !G.s.auto; this.syncAuto(); this.onAuto(); }, { class: 'auto', tabindex: '-1' });
    this.panel = h('div', { class: 'battle-panel' }, h('div', { class: 'window team-w' }, this.team), h('div', { class: 'window cmd-w' }, this.cmd));
    this.el.append(this.numbers, h('div', { class: 'battle-top' }, this.order, this.autoBtn), this.msg, this.panel);
    this.screen = { el: this.el, modal: false, onAction: (a) => { if (a === 'cancel' && this.back) { audio.fx('back'); this.back(); return true; } if (a === 'cancel' && G.s.auto) { this.autoBtn.click(); return true; } return a === 'menu' || a === 'inventory'; } };
    ui.push(this.screen); this.syncAuto(); this.refresh();
  }
  private syncAuto() { this.autoBtn.classList.toggle('on', G.s.auto); this.autoBtn.setAttribute('aria-pressed', String(G.s.auto)); this.autoBtn.textContent = G.s.auto ? 'Auto on' : 'Auto'; }
  refresh(active?: Unit) {
    this.team.replaceChildren(...this.b.party.map((u) => h('div', { class: `row-u${u === active ? ' active' : ''}${u.hp <= 0 ? ' down' : ''}` }, h('span', { class: 'nm' }, u.name), h('span', { class: 'v' }, bar('hp', u.hp, u.maxHp), h('span', { class: 'num' }, `${u.hp}`, h('small', null, `/${u.maxHp}`))), h('span', { class: 'v' }, bar('mp', u.mp, u.maxMp), h('span', { class: 'num' }, `${u.mp}`, h('small', null, `/${u.maxMp}`))), h('span', { class: 'chips' }, u.hp <= 0 ? h('span', { class: 'chip', style: '--c:#e05a5a' }, 'Fallen') : [...u.status.keys()].map(statusChip)))));
    this.order.replaceChildren(...[...(active ? [active] : []), ...this.b.upcoming(7)].slice(0, 7).map((u, i) => h('li', { class: `${u.side}${i === 0 && active ? ' now' : ''}` }, u.char ? portrait(u.char, 'down0', 1, true) : h('span', { class: 'mon' }, u.name.split(/[ ,]/)[u.def?.boss ? 0 : 1]?.slice(0, 2) ?? '?'), h('span', { class: 'sr' }, u.name))));
  }
  say(t: string) { this.msg.textContent = t; this.msg.classList.toggle('on', !!t); }
  /** Damage and healing numbers pop out of the target. */
  number(x: number, y: number, text: string, kind: string) { const e = h('span', { class: `pop ${kind}`, style: `left:${x}px;top:${y}px` }, text); this.numbers.append(e); setTimeout(() => e.remove(), 1100); }
  wait() { this.cmd.replaceChildren(); this.cmd.classList.add('idle'); this.back = null; this.pickTarget = null; this.onTarget(null); }

  /** Asks the player for this unit's action. */
  ask(u: Unit): Promise<Action> {
    this.cmd.classList.remove('idle');
    return new Promise((ok) => {
      const done = (a: Action) => { audio.fx('ok'); this.wait(); ok(a); };
      const root = (first = 0) => {
        this.back = null; this.pickTarget = null; this.onTarget(null); this.say(`${u.name}'s turn`);
        const magic = usable(u.char!, 'magic'), skills = usable(u.char!, 'skill');
        const list: [string, () => void, boolean?][] = [['Attack', () => target('attack', () => root(0), (t) => done({ type: 'skill', id: 'attack', target: t }))], ['Magic', () => spells(magic, 1), !magic.length], ['Skills', () => spells(skills, 2), !skills.length], ['Items', items, !Object.keys(G.s.goods).some((g) => GOODS[g].use)], ['Defend', () => done({ type: 'defend' })], ['Escape', () => done({ type: 'escape' }), !this.b.canFlee]];
        const bs = list.map(([n, f, dis]) => btn(n, f, { disabled: dis })); this.cmd.className = 'cmd grid'; this.cmd.replaceChildren(...bs); bs[first].focus({ preventScroll: true });
      };
      const show = (rows: HTMLElement[], from: number, title: string) => { this.back = () => root(from); this.say(title); const list = h('div', { class: 'list scroll' }, rows); this.cmd.className = 'cmd'; this.cmd.replaceChildren(list, btn('Back', () => root(from), { class: 'backb' })); (rows.find((r) => !(r as HTMLButtonElement).disabled) ?? this.cmd.querySelector('.backb') as HTMLElement).focus({ preventScroll: true }); };
      const spells = (ids: string[], from: number) => show(ids.map((id) => { const s = SKILLS[id], why = this.b.canCast(u, id); return btn([h('span', { class: 'grow' }, h('b', null, s.name), h('small', null, why ?? `${s.desc}`)), h('span', { class: 'right num' }, `${s.mp} MP`)], () => target(id, () => spells(ids, from), (t) => done({ type: 'skill', id, target: t })), { class: 'item', disabled: !!why, title: skillLine(id, u.skills[id]) }); }), from, from === 1 ? 'Which spell?' : 'Which skill?');
      const items = () => show(Object.entries(G.s.goods).filter(([g]) => GOODS[g].use).map(([g, n]) => { const d = GOODS[g], none = !this.b.targets(u, d.target ?? 'ally').length; return btn([icon(d.icon, 1), h('span', { class: 'grow' }, h('b', null, d.name), h('small', null, d.desc)), h('span', { class: 'right num' }, `×${n}`)], () => { const go = (t?: Unit) => { G.s.goods[g]--; if (!G.s.goods[g]) delete G.s.goods[g]; done({ type: 'item', id: g, target: t }); }; if (d.target === 'enemies') go(); else choose(this.b.targets(u, d.target ?? 'ally'), items, go); }, { class: 'item', disabled: none }); }), 3, 'Which item?');
      const target = (id: string, back: () => void, f: (t?: Unit) => void) => { const k = SKILLS[id].target ?? 'enemy', ts = this.b.targets(u, k); if (k === 'enemies' || k === 'allies' || k === 'self') return f(ts[0]); if (ts.length === 1 && k !== 'ally') return f(ts[0]); choose(ts, back, f); };
      const choose = (ts: Unit[], back: () => void, f: (t: Unit) => void) => {
        this.back = back; this.choices = ts; this.pickTarget = f; this.say('Choose a target');
        const bs = ts.map((t) => { const e = btn([h('span', { class: 'grow' }, h('b', null, t.name), h('small', null, t.side === 'foe' ? [...t.status.keys()].map((s) => STATUS[s].name).join(', ') || `Level ${t.level}` : `HP ${t.hp}/${t.maxHp}`)), bar('hp', t.hp, t.maxHp)], () => f(t), { class: 'item' }); e.addEventListener('focus', () => this.onTarget(t)); e.addEventListener('pointerenter', () => this.onTarget(t)); return e; });
        this.cmd.className = 'cmd'; this.cmd.replaceChildren(h('div', { class: 'list scroll' }, bs), btn('Back', back, { class: 'backb' })); bs[0].focus({ preventScroll: true }); this.onTarget(ts[0]);
      };
      root();
    });
  }
  /** Tapping a monster or hero on the battlefield. */
  tap(u: Unit) { if (this.pickTarget && this.choices.includes(u)) this.pickTarget(u); }
  destroy() { ui.pop(this.screen); }
}
export const evText = (e: Ev): string | null => (e.t === 'msg' ? e.text : e.t === 'act' && e.kind !== 'attack' ? e.name : null);
