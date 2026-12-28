import { settings } from './settings';
import type { ActionName } from './input-map';

export type Dir = 'up' | 'down' | 'left' | 'right';
const DIRS: Dir[] = ['up', 'down', 'left', 'right'];
type Listener = (a: ActionName, repeat: boolean) => boolean;

/** Keyboard, gamepad and touch all end up as the same eight actions. Listeners run newest first until one handles it. */
class Input {
  private listeners: Listener[] = [];
  private keys = new Set<string>(); private order: Dir[] = [];
  private pad = new Map<string, number>(); private padDir: Dir | null = null;
  touchDir: Dir | null = null; device: 'keys' | 'pad' | 'touch' = 'keys';
  /** When set, the next key press goes here instead (used by the remapping screen). */
  capture: ((code: string) => void) | null = null;

  start() {
    addEventListener('keydown', (e) => {
      if (this.capture) { e.preventDefault(); const c = this.capture; this.capture = null; c(e.code); return; }
      const typing = e.target instanceof HTMLInputElement && ['text', 'search'].includes(e.target.type);
      if (typing && !['Enter', 'Escape', 'ArrowDown', 'ArrowUp'].includes(e.code)) return;
      if (e.target instanceof HTMLInputElement && e.target.type === 'range' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const acts = (Object.keys(settings.keys) as ActionName[]).filter((a) => settings.keys[a].includes(e.code));
      if (!acts.length) return;
      e.preventDefault(); this.device = 'keys';
      if (!e.repeat) { this.keys.add(e.code); for (const a of acts) if (DIRS.includes(a as Dir)) { this.order = this.order.filter((d) => d !== a); this.order.push(a as Dir); } }
      for (const a of acts) if (!(e.repeat && !DIRS.includes(a as Dir)) && this.emit(a, e.repeat)) break;
    });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); });
    addEventListener('blur', () => { this.keys.clear(); this.touchDir = null; });
    const poll = () => { this.poll(); requestAnimationFrame(poll); };
    requestAnimationFrame(poll);
  }
  listen(l: Listener) { this.listeners.unshift(l); return () => { this.listeners = this.listeners.filter((x) => x !== l); }; }
  emit(a: ActionName, repeat = false): boolean { for (const l of [...this.listeners]) if (l(a, repeat)) return true; return false; }

  /** Direction currently held. The most recent key wins, as in classic RPGs. */
  held(): Dir | null {
    for (let i = this.order.length - 1; i >= 0; i--) if (settings.keys[this.order[i]].some((k) => this.keys.has(k))) return this.order[i];
    return this.touchDir ?? this.padDir;
  }
  private poll() {
    const p = navigator.getGamepads?.().find((g) => g?.connected);
    if (!p) { this.padDir = null; return; }
    const now = performance.now(), [x = 0, y = 0] = p.axes, b = (i: number) => !!p.buttons[i]?.pressed;
    const dir: Dir | null = b(12) ? 'up' : b(13) ? 'down' : b(14) ? 'left' : b(15) ? 'right' : Math.hypot(x, y) > 0.45 ? (Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down') : null;
    this.padDir = dir;
    const map: [ActionName, boolean][] = [...DIRS.map((d) => [d, dir === d] as [ActionName, boolean]), ['confirm', b(0)], ['cancel', b(1)], ['inventory', b(3) || b(2)], ['menu', b(9)]];
    for (const [a, down] of map) {
      const at = this.pad.get(a);
      if (!down) { this.pad.delete(a); continue; }
      if (at === undefined) { this.device = 'pad'; this.pad.set(a, now + 380); if (!this.emit(a) && a === 'menu') this.emit('cancel'); }
      else if (now > at && DIRS.includes(a as Dir)) { this.pad.set(a, now + 120); this.emit(a, true); }
    }
  }
}
export const input = new Input();
