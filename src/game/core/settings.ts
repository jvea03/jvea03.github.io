import { bus } from './events';
import { DEFAULT_KEYS, type ActionName } from './input-map';

export interface Settings { music: number; sfx: number; mute: boolean; textScale: number; reducedMotion: boolean; touch: 'auto' | 'on' | 'off'; textSpeed: number; keys: Record<ActionName, string[]> }
const KEY = 'lofk-settings';
const defaults = (): Settings => ({ music: 60, sfx: 75, mute: false, textScale: 100, reducedMotion: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, touch: 'auto', textSpeed: 2, keys: structuredClone(DEFAULT_KEYS) });
function load(): Settings {
  const d = defaults();
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return { ...d, ...v, keys: { ...d.keys, ...(v.keys ?? {}) } }; } catch { return d; }
}
export const settings: Settings = load();
export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* private browsing: settings last for this visit */ }
  bus.emit('settings');
}
