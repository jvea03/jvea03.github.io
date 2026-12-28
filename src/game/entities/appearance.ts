import { GEAR } from '../data';
import type { Char } from '../classes/character';
import type { Garb } from '../art/hero';
/** What a character looks like depends on the chest armour and helmet they have on. */
export const garbOf = (c: Pick<Char, 'gear'>): Garb => (c.gear?.chest ? (GEAR[c.gear.chest.base].type as Garb) : 'cloth');
export const helmOn = (c: Pick<Char, 'gear'>) => !!c.gear?.helmet && GEAR[c.gear.helmet.base].icon === 'helm';
export const lookKey = (c: Char) => `h-${Object.values(c.look).join('-')}-${garbOf(c)}-${helmOn(c)}`;
