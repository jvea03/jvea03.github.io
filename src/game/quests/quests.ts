import { bus } from '../core/events';
import { G } from '../core/state';
import { GOODS, QUESTS } from '../data';
import { gainXp, type LevelUp } from '../classes/character';
import { rollLoot, tierFor, type Item } from '../equipment/items';
import { addGear, addGoods } from '../inventory/inventory';

export const questActive = (id: string) => !!G.s.quests[id] && !G.s.quests[id].done;
export const questDone = (id: string) => !!G.s.quests[id]?.done;
export const questStep = (id: string) => (questActive(id) ? QUESTS[id].steps[G.s.quests[id].step] : null);
/** True when the quest is waiting for a conversation with this person. */
export const readyFor = (id: string, npc: string) => { const s = questStep(id); return s?.kind === 'talk' && s.key === npc; };

export function startQuest(id: string) {
  if (G.s.quests[id]) return;
  G.s.quests[id] = { step: 0, count: 0, done: false };
  bus.emit('toast', `New quest: ${QUESTS[id].title}`, 'quest');
  refresh(id);
}
/** Skips steps that are already satisfied, for example flowers picked before the quest was accepted. */
function refresh(id: string) {
  const q = G.s.quests[id];
  for (;;) {
    const s = QUESTS[id].steps[q.step];
    if (!s) return;
    if (s.kind === 'item') q.count = Math.min(s.count ?? 1, G.s.goods[s.key] ?? 0);
    const met = s.kind === 'flag' ? !!G.s.flags[s.key] : s.kind === 'talk' ? false : q.count >= (s.count ?? 1);
    if (!met) break;
    q.step++; q.count = 0;
    if (QUESTS[id].steps[q.step]) bus.emit('toast', `${QUESTS[id].title}: ${QUESTS[id].steps[q.step].text}`, 'quest');
  }
  bus.emit('quests');
}
export function questEvent(kind: 'kill' | 'item' | 'flag', key: string) {
  for (const id of Object.keys(G.s.quests)) {
    const s = questStep(id);
    if (!s || s.kind !== kind || s.key !== key) continue;
    if (kind === 'kill') { G.s.quests[id].count++; bus.emit('toast', `${QUESTS[id].title}: ${Math.min(G.s.quests[id].count, s.count ?? 1)} / ${s.count}`, 'info'); }
    refresh(id);
  }
}
export function setFlag(key: string) { if (G.s.flags[key]) return; G.s.flags[key] = true; questEvent('flag', key); }

export function finishQuest(id: string): { ups: LevelUp[]; item: Item | null } {
  const q = G.s.quests[id], r = QUESTS[id].reward;
  q.done = true; G.s.gold += r.gold;
  for (const [k, n] of Object.entries(r.goods ?? {})) addGoods(k, n);
  const item = r.gear ? rollLoot(tierFor(G.s.party[0].level), { slot: r.gear.slot, rarity: r.gear.rarity }) : null;
  if (item) addGear(item);
  const ups = G.s.party.map((c) => { c.skillPts += r.skillPts ?? 0; return gainXp(c, r.xp); }).filter((u): u is LevelUp => !!u);
  bus.emit('toast', `Quest complete: ${QUESTS[id].title}`, 'quest');
  bus.emit('quests'); bus.emit('fx', 'quest');
  for (const u of ups) bus.emit('toast', `${u.char.name} reached level ${u.to}!`, 'level');
  return { ups, item };
}
export function rewardLine(id: string): string {
  const r = QUESTS[id].reward, b = [`${r.xp} XP`];
  if (r.gold) b.push(`${r.gold} gold`);
  if (r.skillPts) b.push(`${r.skillPts} skill point`);
  for (const [k, n] of Object.entries(r.goods ?? {})) b.push(`${GOODS[k].name} ×${n}`);
  if (r.gear) b.push(`${r.gear.rarity} ${r.gear.slot}`);
  return b.join(', ');
}
