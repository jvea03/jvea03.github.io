import { audio } from '../audio/audio';
import { bus } from '../core/events';
import { input } from '../core/input';
import { settings } from '../core/settings';
import type { ActionName } from '../core/input-map';
import { btn, h } from './dom';

export interface Screen { el: HTMLElement; onCancel?: () => void; onAction?: (a: ActionName) => boolean; modal?: boolean; last?: HTMLElement | null }

/** A stack of DOM screens over the canvas. The top one gets input, and arrow keys or a D-pad move focus by position. */
class UI {
  root!: HTMLElement; private stack: Screen[] = []; private toasts!: HTMLElement; private queue: [string, string][] = []; private showing = 0;
  init(root: HTMLElement) {
    this.root = root; this.toasts = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' }); root.append(this.toasts);
    input.listen((a) => this.handle(a));
    bus.on('toast', (t: string, kind = 'info') => { this.queue.push([t, kind]); this.pump(); });
    bus.on('settings', () => this.applySettings()); this.applySettings();
    root.addEventListener('focusin', (e) => { if (input.device !== 'touch' && (e.target as HTMLElement).matches?.('.btn')) audio.fx('move'); });
  }
  private applySettings() { document.documentElement.style.setProperty('--ts', String(settings.textScale / 100)); document.documentElement.classList.toggle('calm', settings.reducedMotion); }
  get top(): Screen | undefined { return this.stack[this.stack.length - 1]; }
  get open() { return this.stack.length > 0; }
  push(s: Screen) {
    if (this.top) this.top.last = document.activeElement as HTMLElement;
    this.stack.push(s); this.root.append(s.el); if (s.modal !== false) s.el.classList.add('screen'); this.sync(); this.focusFirst(s.el); return s;
  }
  pop(s?: Screen) {
    const t = s ?? this.top; if (!t || !this.stack.includes(t)) return;
    this.stack = this.stack.filter((x) => x !== t); t.el.remove(); this.sync();
    const n = this.top; if (n) { if (n.last?.isConnected) n.last.focus({ preventScroll: true }); else this.focusFirst(n.el); }
  }
  clear() { for (const s of this.stack) s.el.remove(); this.stack = []; this.sync(); }
  private sync() { this.stack.forEach((s, i) => { s.el.inert = i < this.stack.length - 1; }); document.body.classList.toggle('ui-open', this.open); bus.emit('ui'); }
  focusFirst(el: HTMLElement) { const f = el.querySelector<HTMLElement>('[data-first]') ?? this.focusables(el)[0]; f?.focus({ preventScroll: true }); }
  private focusables(el: HTMLElement) { return [...el.querySelectorAll<HTMLElement>('button:not(:disabled),input,select,[tabindex="0"]')].filter((e) => e.offsetParent !== null || e.getClientRects().length); }

  private handle(a: ActionName): boolean {
    const t = this.top; if (!t) return false;
    if (t.onAction?.(a)) return true;
    if (a === 'cancel') { if (t.onCancel) { audio.fx('back'); t.onCancel(); } return true; }
    if (a === 'confirm') { const e = document.activeElement as HTMLElement | null; if (e && t.el.contains(e)) { if (e instanceof HTMLInputElement && e.type === 'text') this.move('down', t.el); else e.click(); } else this.focusFirst(t.el); return true; }
    if (a === 'up' || a === 'down' || a === 'left' || a === 'right') { this.move(a, t.el); return true; }
    return a !== 'menu' || !t.onCancel ? true : (t.onCancel(), true);
  }
  private move(d: 'up' | 'down' | 'left' | 'right', el: HTMLElement) {
    const all = this.focusables(el), cur = document.activeElement as HTMLElement;
    if (!all.length) return;
    if (!all.includes(cur)) { all[0].focus(); return; }
    if (cur instanceof HTMLInputElement && cur.type === 'range' && (d === 'left' || d === 'right')) { if (d === 'left') cur.stepDown(); else cur.stepUp(); cur.dispatchEvent(new Event('input', { bubbles: true })); return; }
    const r = cur.getBoundingClientRect(), hor = d === 'left' || d === 'right', sign = d === 'left' || d === 'up' ? -1 : 1;
    let best: HTMLElement | null = null, bv = Infinity;
    for (const e of all) {
      if (e === cur) continue;
      const q = e.getBoundingClientRect(), gap = hor ? (sign > 0 ? q.left - r.right : r.left - q.right) : sign > 0 ? q.top - r.bottom : r.top - q.bottom;
      if (gap < -6) continue;
      const off = hor ? Math.max(0, Math.max(q.top, r.top) - Math.min(q.bottom, r.bottom)) : Math.max(0, Math.max(q.left, r.left) - Math.min(q.right, r.right));
      const center = hor ? Math.abs(q.top + q.height / 2 - r.top - r.height / 2) : Math.abs(q.left + q.width / 2 - r.left - r.width / 2);
      const v = Math.max(0, gap) + off * 3 + center * 0.15; if (v < bv) { bv = v; best = e; }
    }
    if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  }
  private pump() {
    while (this.showing < 3 && this.queue.length) {
      const [t, kind] = this.queue.shift()!; this.showing++;
      const e = h('div', { class: `toast ${kind}` }, t); this.toasts.append(e);
      setTimeout(() => { e.classList.add('out'); setTimeout(() => { e.remove(); this.showing--; this.pump(); }, 300); }, 2600);
    }
  }
  confirm(text: string, yes = 'Yes', no = 'No'): Promise<boolean> {
    return new Promise((ok) => { const done = (v: boolean) => { this.pop(s); ok(v); }; const s: Screen = { el: h('div', { class: 'veil' }, h('div', { class: 'window small', role: 'dialog' }, h('p', null, text), h('div', { class: 'row end' }, btn(no, () => done(false)), btn(yes, () => done(true), { class: 'primary' })))), onCancel: () => done(false) }; this.push(s); });
  }
}
export const ui = new UI();

/** Conversation box with typewriter text. Resolves once the player has read every page. */
export function say(who: string, pages: string | string[], face?: HTMLElement): Promise<void> { return talk(who, pages, [], face).then(() => undefined); }
export function choose(who: string, text: string, options: string[], face?: HTMLElement): Promise<number> { return talk(who, text, options, face); }
function talk(who: string, pages: string | string[], options: string[], face?: HTMLElement): Promise<number> {
  const list = Array.isArray(pages) ? pages : [pages];
  return new Promise((ok) => {
    let page = 0, shown = 0, timer = 0, ready = false;
    const ghost = h('span', { class: 'ghost', 'aria-hidden': 'true' }), text = h('span'), live = h('span', { class: 'sr', 'aria-live': 'polite' }), opts = h('div', { class: 'choices' }), more = h('span', { class: 'more', 'aria-hidden': 'true' }, '▼');
    const box = h('div', { class: 'window talk' }, face ? h('div', { class: 'face' }, face) : null, h('div', { class: 'talk-body' }, who ? h('div', { class: 'who' }, who) : null, h('p', null, text, ghost), live, opts), more);
    const s: Screen = { el: h('div', { class: 'dialogue' }, box), onAction: (a) => { if (ready && options.length) return false; if (a === 'confirm' || a === 'cancel') next(); return true; } };
    const close = (v: number) => { clearInterval(timer); ui.pop(s); ok(v); };
    const finish = () => { clearInterval(timer); text.textContent = list[page]; ghost.textContent = ''; shown = list[page].length; if (page === list.length - 1 && options.length && !ready) { ready = true; more.hidden = true; opts.append(...options.map((o, i) => btn(o, () => { audio.fx('ok'); close(i); }))); ui.focusFirst(opts); } };
    const start = () => { const t = list[page]; live.textContent = t; shown = 0; clearInterval(timer); if (settings.textSpeed >= 3) return finish(); timer = window.setInterval(() => { shown += settings.textSpeed; text.textContent = t.slice(0, shown); ghost.textContent = t.slice(shown); if (Math.floor(shown / 3) !== Math.floor((shown - settings.textSpeed) / 3)) audio.fx('talk'); if (shown >= t.length) finish(); }, 26); };
    const next = () => { if (shown < list[page].length) return finish(); if (options.length && page === list.length - 1) return; if (++page < list.length) start(); else close(0); };
    s.el.addEventListener('click', (e) => { if (!(e.target as HTMLElement).closest('.btn')) next(); });
    ui.push(s); start();
  });
}
