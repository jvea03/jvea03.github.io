import { audio } from '../audio/audio';
import { bus } from '../core/events';
import { G, type GameState } from '../core/state';
import { CLASSES, MAPS } from '../data';
import { deleteSlot, exportSave, importSave, listSlots, saveSlot, storageNote, type SlotId } from '../saves/saves';
import { btn, h, portrait } from './dom';
import { ui } from './ui';

const NAMES: Record<SlotId, string> = { auto: 'Autosave', slot1: 'Slot 1', slot2: 'Slot 2', slot3: 'Slot 3' };
const clock = (s: number) => `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m`;

/** Slot list used both for saving (pause menu) and loading (title screen, game over). */
export function savePanel(mode: 'save' | 'load', close: () => void): HTMLElement {
  const box = h('div', { class: 'list scroll' }, h('p', { class: 'empty' }, 'Reading saves…'));
  const load = (s: GameState) => { audio.fx('ok'); close(); bus.emit('load', s); };
  const draw = async () => {
    const slots = await listSlots();
    box.replaceChildren(...slots.filter((s) => mode === 'load' || s.id !== 'auto').map((s) => {
      const st = s.state, info = st ? [portrait(st.party[0], 'down0', 2, true), h('span', { class: 'grow' }, h('b', null, `${NAMES[s.id]}: ${st.party[0].name}`), h('small', null, `Level ${st.party[0].level} ${CLASSES[st.party[0].cls].name} · ${MAPS[st.map]?.name ?? st.map} · ${clock(st.played)}`), h('small', null, `${s.restored ? 'Recovered from backup · ' : ''}${new Date(st.savedAt).toLocaleString()}`))] : [h('span', { class: 'grow' }, h('b', null, NAMES[s.id]), h('small', { class: s.error ? 'warn' : '' }, s.error ?? 'Empty'))];
      const main = btn(info, async () => {
        if (mode === 'load') { if (st) load(st); return; }
        if (st && !(await ui.confirm(`Replace the save in ${NAMES[s.id]}?`, 'Replace', 'Keep it'))) return;
        G.slot = s.id; await saveSlot(s.id, G.s); audio.fx('item'); bus.emit('toast', `Saved to ${NAMES[s.id]}`); await draw();
      }, { class: 'item', disabled: mode === 'load' && !st });
      return h('div', { class: 'save-row' }, main, st || s.error ? btn('Delete', async () => { if (await ui.confirm(`Delete ${NAMES[s.id]}? This cannot be undone.`, 'Delete', 'Keep it')) { await deleteSlot(s.id); await draw(); } }, { class: 'quiet' }) : null);
    }), h('div', { class: 'row' }, mode === 'save' ? btn('Export to a file', () => exportSave(G.s)) : null, btn('Import a file', async () => { try { const s = await importSave(); if (s) load(s); } catch (e) { audio.fx('no'); bus.emit('toast', (e as Error).message); } }), mode === 'save' ? btn('Quit to title', async () => { if (await ui.confirm('Return to the title screen? The autosave is up to date.', 'Quit', 'Stay')) { close(); bus.emit('title'); } }) : null), h('p', { class: 'note' }, storageNote || 'The game also saves by itself when you change area, win a battle or finish a quest.'));
    if (!box.contains(document.activeElement) && mode === 'load') ui.focusFirst(box);
  };
  void draw();
  return box;
}
