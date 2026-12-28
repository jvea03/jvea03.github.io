import type { Look } from '../art/hero';
import type { Difficulty } from '../combat/battle';
import { newChar, type Char } from '../classes/character';
import type { ClassId } from '../data';
import type { Item } from '../equipment/items';

export const SAVE_VERSION = 2;
export interface QuestState { step: number; count: number; done: boolean }
/** Everything that is written to a save slot. Add fields here and a migration in saves/saves.ts. */
export interface GameState {
  version: number; party: Char[]; gold: number; gear: Item[]; goods: Record<string, number>;
  quests: Record<string, QuestState>; flags: Record<string, boolean>; opened: string[]; stones: string[]; visited: string[];
  map: string; x: number; y: number; dir: 'up' | 'down' | 'left' | 'right'; time: number; played: number; difficulty: Difficulty;
  kills: Record<string, number>; auto: boolean; seen: Record<string, string>; savedAt: number;
}
export function newState(name: string, cls: ClassId, look: Look, difficulty: Difficulty): GameState {
  return {
    version: SAVE_VERSION, party: [newChar('hero', name, cls, look)], gold: 60, gear: [], goods: { potion: 3, ether: 1, phoenix: 1 }, quests: {}, flags: {}, opened: [], stones: ['village'], visited: [],
    map: 'village', x: -1, y: -1, dir: 'down', time: 0.36, played: 0, difficulty, kills: {}, auto: false, seen: {}, savedAt: 0,
  };
}
/** The running game. `G.s` is replaced as a whole when a save is loaded. */
export const G = { s: null as unknown as GameState, slot: 'slot1' };
export const hero = () => G.s.party[0];
