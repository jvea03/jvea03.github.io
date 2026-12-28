import { audio } from '../audio/audio';
import { DIFFICULTY, type Difficulty } from '../combat/battle';
import { bus } from '../core/events';
import { input } from '../core/input';
import { ACTION_NAMES, DEFAULT_KEYS, keyLabel, type ActionName } from '../core/input-map';
import { saveSettings, settings } from '../core/settings';
import { G } from '../core/state';
import { btn, h } from './dom';

export function settingsPanel(inGame: boolean): HTMLElement {
  const box = h('div', { class: 'settings scroll' });
  const slider = (label: string, key: 'music' | 'sfx' | 'textScale', min: number, max: number, step: number) => { const v = h('span', { class: 'num' }, `${settings[key]}%`); return h('label', { class: 'set' }, h('span', null, label), h('input', { type: 'range', min, max, step, value: settings[key], oninput: (e: Event) => { settings[key] = Number((e.target as HTMLInputElement).value); v.textContent = `${settings[key]}%`; saveSettings(); if (key === 'sfx') audio.fx('ok'); } }), v); };
  const pick = <T,>(label: string, opts: [T, string][], get: () => T, set: (v: T) => void, note?: string) => { const b = btn(opts.find((o) => o[0] === get())?.[1] ?? '', () => { const i = opts.findIndex((o) => o[0] === get()), n = opts[(i + 1) % opts.length]; set(n[0]); b.textContent = n[1]; saveSettings(); audio.fx('ok'); }); return h('div', { class: 'set' }, h('span', null, label, note ? h('small', null, note) : null), b); };
  const onOff: [boolean, string][] = [[true, 'On'], [false, 'Off']];
  const keys = h('div', { class: 'keys' });
  const drawKeys = () => keys.replaceChildren(...(Object.keys(ACTION_NAMES) as ActionName[]).map((a) => { const b = btn(settings.keys[a].map(keyLabel).join('  '), () => { b.textContent = 'Press a key…'; setTimeout(() => { input.capture = (code) => { if (code !== 'Escape' || a === 'cancel' || a === 'menu') { for (const k of Object.keys(settings.keys) as ActionName[]) if (k !== a && !(code === 'Escape')) settings.keys[k] = settings.keys[k].filter((c) => c !== code || settings.keys[k].length === 1); settings.keys[a] = [code, ...settings.keys[a].filter((c) => c !== code)].slice(0, 3); saveSettings(); } drawKeys(); (keys.children[(Object.keys(ACTION_NAMES) as ActionName[]).indexOf(a)].querySelector('button') as HTMLElement).focus(); }; }, 60); }); return h('div', { class: 'set' }, h('span', null, ACTION_NAMES[a]), b); }), btn('Reset keys', () => { settings.keys = structuredClone(DEFAULT_KEYS); saveSettings(); drawKeys(); }));
  drawKeys();
  box.append(h('h3', null, 'Sound'), slider('Music', 'music', 0, 100, 5), slider('Sound effects', 'sfx', 0, 100, 5), pick('Mute everything', onOff, () => settings.mute, (v) => (settings.mute = v)),
    h('h3', null, 'Display'), slider('Text size', 'textScale', 80, 150, 10), pick('Reduced motion', onOff, () => settings.reducedMotion, (v) => (settings.reducedMotion = v), 'Fewer particles, no screen shake or flashes'), pick('Text speed', [[1, 'Slow'], [2, 'Normal'], [3, 'Instant']], () => settings.textSpeed, (v) => (settings.textSpeed = v)));
  if (document.fullscreenEnabled) box.append(h('div', { class: 'set' }, h('span', null, 'Fullscreen'), btn('Toggle', () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen().catch(() => bus.emit('toast', 'This browser did not allow fullscreen.')); })));
  if (inGame) box.append(h('h3', null, 'Game'), pick('Difficulty', (Object.keys(DIFFICULTY) as Difficulty[]).map((d) => [d, DIFFICULTY[d].name] as [Difficulty, string]), () => G.s.difficulty, (v) => (G.s.difficulty = v), 'Applies from the next battle'));
  box.append(h('h3', null, 'Controls'), pick<'auto' | 'on' | 'off'>('Touch controls', [['auto', 'Automatic'], ['on', 'Always show'], ['off', 'Hide']], () => settings.touch, (v) => (settings.touch = v)), h('p', { class: 'note' }, 'Controller: left stick or D-pad to move, A / Cross to confirm, B / Circle to cancel, Y / Triangle for inventory, Start for the menu.'), keys);
  return box;
}
