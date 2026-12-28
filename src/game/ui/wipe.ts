import { settings } from '../core/settings';
import { h } from './dom';
let busy = false;
/** Covers the screen, runs `mid`, then uncovers it. `battle` closes in strips, `fade` is a plain blackout. */
export async function wipe(kind: 'fade' | 'battle', mid: () => void | Promise<void>) {
  if (busy) { await mid(); return; }
  busy = true;
  const calm = settings.reducedMotion || kind === 'fade', n = calm ? 1 : 10, ms = calm ? 220 : 420, el = h('div', { class: `wipe ${calm ? 'fade' : 'strips'}`, 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => h('i', { style: `--i:${i}` })));
  document.body.append(el); void el.offsetWidth; el.classList.add('in');
  const nap = (t: number) => new Promise((r) => setTimeout(r, t));
  try { await nap(ms + 40); await mid(); await nap(70); } finally { el.classList.add('out'); el.classList.remove('in'); busy = false; setTimeout(() => el.remove(), ms + 60); }
}
export const wiping = () => busy;
