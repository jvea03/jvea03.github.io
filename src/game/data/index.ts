import classesJson from './classes.json';
import enemiesJson from './enemies.json';
import itemsJson from './items.json';
import mapsJson from './maps.json';
import questsJson from './quests.json';
import skillsJson from './skills.json';

export const STATS = ['str', 'def', 'int', 'mnd', 'dex', 'agi', 'vit', 'lck'] as const;
export type Stat = (typeof STATS)[number];
export const STAT_NAMES: Record<Stat, string> = { str: 'Strength', def: 'Defense', int: 'Intelligence', mnd: 'Mind', dex: 'Dexterity', agi: 'Agility', vit: 'Vitality', lck: 'Luck' };
export const STAT_HELP: Record<Stat, string> = {
  str: 'Physical attack for most weapons', def: 'Reduces physical damage', int: 'Wizard magic power', mnd: 'Healing, holy magic and magic defence',
  dex: 'Rogue attack, accuracy and some critical chance', agi: 'Acts sooner and dodges more', vit: 'Maximum HP', lck: 'Critical chance and better loot',
};
export const ELEMENTS = ['fire', 'ice', 'lightning', 'water', 'earth', 'wind', 'light', 'dark'] as const;
export type Element = (typeof ELEMENTS)[number];
export const SLOTS = ['weapon', 'offhand', 'helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring1', 'ring2', 'accessory'] as const;
export type Slot = (typeof SLOTS)[number];
export const SLOT_NAMES: Record<Slot, string> = { weapon: 'Main weapon', offhand: 'Off-hand', helmet: 'Helmet', chest: 'Chest', gloves: 'Gloves', boots: 'Boots', necklace: 'Necklace', ring1: 'Ring 1', ring2: 'Ring 2', accessory: 'Accessory' };
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';
export type StatusId = 'poison' | 'burn' | 'paralysis' | 'sleep' | 'silence' | 'frozen' | 'blind' | 'defDown' | 'atkUp' | 'defUp' | 'rage' | 'ward' | 'shadow' | 'bark' | 'charge';
export type Target = 'enemy' | 'enemies' | 'ally' | 'allies' | 'self' | 'fallen';
export type ClassId = keyof typeof classesJson;

export interface ClassDef {
  name: string; blurb: string; strengths: string; weaknesses: string;
  hp: number; mp: number; hpGrow: number; mpGrow: number;
  base: Record<Stat, number>; grow: Record<Stat, number>;
  atk: Partial<Record<Stat, number>>; mag: Partial<Record<Stat, number>>;
  weapons: string[]; armor: string[]; offhand: string[]; row: 'front' | 'back';
  start: string[]; skill: string; favor: Stat[]; tree: string[];
}
export interface SkillDef {
  name: string; kind: 'skill' | 'magic' | 'passive'; mp?: number; power?: number; stat?: 'atk' | 'mag' | 'heal';
  element?: Element; target?: Target; fx?: string; crit?: number; ranged?: boolean; cleanse?: boolean; revive?: boolean;
  status?: { id: StatusId; chance: number; turns: number };
  maxRank?: number; level?: number; pos?: [number, number]; req?: Record<string, number>; passive?: Record<string, number>; desc?: string;
}
export interface EnemyDef {
  name: string; family: string; sprite: string; level: number; hp: number; atk: number; mag: number; def: number; mdef: number; spd: number; eva: number;
  xp: number; gold: number; weak: Element[]; resist: Element[]; immune?: StatusId[]; undead?: boolean; boss?: boolean; elite?: boolean; rare?: boolean;
  skills: Record<string, number>; loot: number; minRarity?: Rarity; drops: Record<string, number>;
}
export interface GearBase { name: string; slot: string; type: string; icon: string; tier: number; stats: Record<string, number>; price: number; two?: boolean; element?: Element }
export interface UniqueDef { name: string; base: string; stats: Record<string, number>; element?: Element; lore: string }
export interface RarityDef { name: string; color: string; affixes: number; mult: number; weight: number; price: number }
export interface GoodsDef { name: string; icon: string; price: number; desc: string; key?: boolean; target?: Target; use?: { hp?: number; mp?: number; cleanse?: boolean; revive?: number; damage?: number; element?: Element } }
export interface QuestStep { text: string; kind: 'kill' | 'item' | 'flag' | 'talk'; key: string; count?: number }
export interface QuestDef { title: string; type: string; giver: string; desc: string; steps: QuestStep[]; reward: { xp: number; gold: number; skillPts?: number; goods?: Record<string, number>; gear?: { slot: string; rarity: Rarity } } }
export interface Mark {
  kind: 'exit' | 'spawn' | 'house' | 'npc' | 'obj' | 'sign' | 'waystone' | 'chest' | 'gather' | 'thicket' | 'roam' | 'foe' | 'brazier' | 'lock' | 'gate' | 'crypt';
  id?: string; to?: string; at?: string; variant?: number; frame?: string; wide?: number; light?: number; text?: string; item?: string;
  tier?: number; rarity?: Rarity; gold?: number; goods?: Record<string, number>; rich?: boolean; secret?: boolean; unique?: boolean;
  group?: string[]; rare?: boolean; once?: boolean; boss?: boolean;
}
export type Theme = 'grass' | 'wood' | 'crypt' | 'sanctum' | 'inside';
export interface MapDef { name: string; theme: Theme; music: string; bg?: string; rows: string[]; legend: Record<string, Mark>; weather?: boolean; ambient?: number; groups?: string[][] }

export const CLASSES = classesJson as unknown as Record<ClassId, ClassDef>;
export const SKILLS = skillsJson as unknown as Record<string, SkillDef>;
export const ENEMIES = enemiesJson as unknown as Record<string, EnemyDef>;
export const QUESTS = questsJson as unknown as Record<string, QuestDef>;
export const MAPS = mapsJson as unknown as Record<string, MapDef>;
export const GEAR = itemsJson.gear as unknown as Record<string, GearBase>;
export const UNIQUES = itemsJson.uniques as unknown as Record<string, UniqueDef>;
export const RARITIES = itemsJson.rarities as unknown as Record<Rarity, RarityDef>;
export const AFFIXES = itemsJson.affixes as { stat: string; per: number; pre: string }[];
export const GOODS = itemsJson.goods as unknown as Record<string, GoodsDef>;
export const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];

export const STATUS: Record<StatusId, { name: string; bad: boolean; color: string }> = {
  poison: { name: 'Poison', bad: true, color: '#9be05a' }, burn: { name: 'Burning', bad: true, color: '#ff8a3c' }, paralysis: { name: 'Paralysed', bad: true, color: '#ffe05a' },
  sleep: { name: 'Asleep', bad: true, color: '#a8a8f0' }, silence: { name: 'Silenced', bad: true, color: '#d0a0c8' }, frozen: { name: 'Frozen', bad: true, color: '#9fe4ff' },
  blind: { name: 'Blinded', bad: true, color: '#a09aa8' }, defDown: { name: 'Defence down', bad: true, color: '#e07a6a' }, atkUp: { name: 'Attack up', bad: false, color: '#ffb05a' },
  defUp: { name: 'Defence up', bad: false, color: '#7ab8ff' }, rage: { name: 'Berserk', bad: false, color: '#ff5a4a' }, ward: { name: 'Warded', bad: false, color: '#b8a0ff' },
  shadow: { name: 'Shadowed', bad: false, color: '#c0b8e0' }, bark: { name: 'Ironbark', bad: false, color: '#b8844a' }, charge: { name: 'Gathering power', bad: false, color: '#ff86b0' },
};
/** Display names for every bonus an item can carry. */
export const BONUS: Record<string, { name: string; pct?: boolean }> = {
  atk: { name: 'Attack' }, mag: { name: 'Magic' }, mdef: { name: 'Magic Def' }, hp: { name: 'Max HP' }, mp: { name: 'Max MP' }, spd: { name: 'Speed' }, crit: { name: 'Critical', pct: true }, eva: { name: 'Evasion', pct: true },
  ...Object.fromEntries(STATS.map((s) => [s, { name: STAT_NAMES[s] }])), ...Object.fromEntries(ELEMENTS.map((e) => ['res_' + e, { name: `${e[0].toUpperCase()}${e.slice(1)} resist`, pct: true }])),
};
