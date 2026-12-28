import type { Look } from '../art/hero';
import { audio } from '../audio/audio';
import { bus } from '../core/events';
import { G, hero } from '../core/state';
import { autoBuild, derive, gainXp, newChar, xpNext } from '../classes/character';
import { CLASSES, GOODS, type ClassId } from '../data';
import { finishQuest, questActive, questDone, readyFor, setFlag, startQuest } from '../quests/quests';
import { takeGoods } from '../inventory/inventory';
import { portrait } from '../ui/dom';
import { choose, say } from '../ui/ui';
import { openShop } from '../ui/shop';

export interface NpcDef { name: string; look: Look; garb?: 'cloth' | 'leather' | 'chain' | 'heavy' | 'robe'; still?: boolean }
const L = (skin: number, hair: number, hairColor: number, outfit: number, body = 0): Look => ({ skin, hair, hairColor, outfit, body });
export const NPCS: Record<string, NpcDef> = {
  elder: { name: 'Elder Maelis', look: L(2, 2, 4, 3, 1), garb: 'robe', still: true }, smith: { name: 'Hedda', look: L(1, 4, 3, 5), garb: 'leather', still: true }, innkeep: { name: 'Orrin', look: L(0, 5, 1, 4), still: true },
  ilse: { name: 'Sister Ilse', look: L(4, 3, 2, 7, 1), garb: 'robe', still: true }, bram: { name: 'Bram Oakhollow', look: L(1, 0, 1, 2), garb: 'chain', still: true }, wren: { name: 'Wren', look: L(3, 1, 3, 6, 1), garb: 'leather', still: true },
  farmer: { name: 'Farmer Dunstan', look: L(0, 0, 4, 2), still: true }, child: { name: 'Pip', look: L(2, 3, 0, 1, 1) }, fisher: { name: 'Old Tam', look: L(3, 5, 4, 6), still: true }, widow: { name: 'Corra', look: L(1, 2, 0, 5, 1) }, patron: { name: 'Travelling merchant', look: L(2, 4, 5, 0), still: true },
};
const face = (id: string) => portrait({ look: NPCS[id].look, gear: null as never }, 'down0', 4, true);
const speak = (id: string, ...t: string[]) => say(NPCS[id].name, t, face(id));
const ask = (id: string, t: string, ...o: string[]) => choose(NPCS[id].name, t, o, face(id));

/** Adds a companion at the hero's level, with skills and stat points already spent sensibly. */
export function recruit(id: string, cls: ClassId) {
  if (G.s.party.some((c) => c.id === id) || G.s.party.length >= 4) return;
  const c = newChar(id, NPCS[id].name.replace(/^Sister /, '').split(' ')[0], cls, NPCS[id].look);
  while (c.level < hero().level) gainXp(c, xpNext(c.level));
  c.xp = 0; autoBuild(c); G.s.party.push(c);
  audio.fx('quest'); bus.emit('toast', `${c.name} the ${CLASSES[cls].name} joined your party!`, 'level'); bus.emit('party');
}
export const isRecruited = (id: string) => G.s.party.some((c) => c.id === id);

async function rest(cost: number, who: string) {
  if (G.s.gold < cost) { audio.fx('no'); await speak(who, `Beds are ${cost} gold. I wish they weren't, but the roof has opinions about money.`); return; }
  G.s.gold -= cost; bus.emit('rest'); for (const c of G.s.party) { const d = derive(c); c.hp = d.maxHp; c.mp = d.maxMp; }
  G.s.time = 0.3; bus.emit('autosave');
}

/** One function per person. Add a townsperson by adding an entry to NPCS, a function here and a marker on a map. */
const TALK: Record<string, () => Promise<void>> = {
  async elder() {
    if (readyFor('seal', 'elder')) {
      await speak('elder', `You went down there. And you came back up. Forgive me, ${hero().name}, I had only planned for the first half.`, 'Show me that shard… These letters are Vashtari. The empire that every kingdom swore to forget.', 'A seal does not shatter by itself. Someone is waking the old throne, one lock at a time, and there are six more locks.', 'The Royal Capital must hear of it, and they will not hear it from a village elder. They might hear it from you.');
      finishQuest('seal'); setFlag('chapter1'); bus.emit('chapter'); return;
    }
    if (questDone('seal')) return speak('elder', 'The road to the Capital is washed out until the thaw. Rest. Walk the woods. Let the smith overcharge you. You have earned a slow week.');
    if (questActive('seal')) {
      if (G.s.flags.visited_crypt) return speak('elder', 'A crypt with three cold braziers. The old wardens were sentimental: they lit a fire for each person they had failed. Light all three and I think the way will open.', 'And look for a key. There is always a key.');
      return speak('elder', 'Follow the road east out of the village, then keep north and east once you cross the stream. The crypt is older than the trees around it. You will know.');
    }
    await speak('elder', `${hero().name}. Good. Sit, or don't, the chairs are terrible.`, 'Seven nights ago a bell rang under the Whisperwood. We have no bell under the Whisperwood.', 'Since then the wolves come to the fence in daylight, and the dead in the old crypt have stopped being quiet about it.');
    if ((await ask('elder', 'I believe a seal has broken there. I need someone to go and look. Will you?', 'I will go.', 'Give me a moment.')) === 0) {
      await speak('elder', 'Then go with my thanks and my best map, which is a poor one. East gate, over the stream, northeast.', 'Do not go alone. Bram is outside pretending to guard the well. Ask him. He has been waiting for someone to ask.');
      startQuest('seal');
    } else await speak('elder', 'Take it. I would not trust someone who answered quickly.');
  },
  async bram() {
    if (!questActive('seal')) return speak('bram', 'Used to guard the east gate. Then the gate fell over. Now I guard where it was.', 'Speak to the Elder if you want something to do. Red roof, up the path.');
    await speak('bram', 'The crypt? Hah. My grandfather used to scare us with that place.');
    if ((await ask('bram', 'I have a sword, a bad knee and nothing on this afternoon. Want company?', 'Glad to have you, Bram.', 'Not yet.')) === 0) { await speak('bram', 'Good. I stand in front, you do the clever part.'); recruit('bram', 'warrior'); } else await speak('bram', 'I will be here. Obviously.');
  },
  async ilse() {
    if (readyFor('petals', 'ilse')) {
      await speak('ilse', 'Three, and still cold! Do you know how rarely anyone brings me the thing I actually asked for?'); takeGoods('petal', 3); finishQuest('petals');
      await speak('ilse', 'The fever will break by morning. Which means that by morning I will have nothing to do but worry about you.');
      if (G.s.party.length < 4) { await speak('ilse', 'So I am coming along. I can mend you while you argue about it.'); recruit('ilse', 'cleric'); }
      return;
    }
    if (questActive('petals')) return speak('ilse', `Moonpetals grow beside still water. There is a pond in the northwest of the Whisperwood. ${G.s.goods.petal ? `You have ${G.s.goods.petal} so far.` : 'They glow a little. You will feel silly for ever having missed them.'}`);
    if (G.s.goods.petal >= 3) await speak('ilse', 'Wait. Are those moonpetals in your bag? You just… had those?');
    await speak('ilse', 'Mind the beds, please. Two fevers, and one man who only wanted a lie-down.');
    if ((await ask('ilse', 'I need three moonpetals for the tea. I would go myself, but someone has to stay with them. Would you?', 'I will find them.', 'I cannot right now.')) === 0) { await speak('ilse', 'Bless you. Not as a formality. Hold still. There.'); startQuest('petals'); } else await speak('ilse', 'Then come back when you can. The fever and I are not going anywhere.');
  },
  async farmer() {
    if (readyFor('wolves', 'farmer')) { await speak('farmer', 'Slept right through last night. Woke up angry about it, I am that out of practice.', 'Here. My wife says this brings luck. I say it brings dust. Either way it is yours.'); finishQuest('wolves'); return; }
    if (questDone('wolves')) return speak('farmer', 'Sheep are fat, fence is up, and nobody has howled at me in days. Best week of my life.');
    if (questActive('wolves')) return speak('farmer', `Four wolves should send the message. That is ${G.s.quests.wolves.count} so far, by my count.`);
    await speak('farmer', 'Three sheep! Three! And they looked at me while they did it.');
    if ((await ask('farmer', 'I will pay ninety gold to whoever drives off four of those wolves. You interested?', 'Consider it done.', 'Maybe later.')) === 0) { await speak('farmer', 'They hunt all through the Whisperwood. Fire scares them. Everything else just annoys them.'); startQuest('wolves'); }
  },
  async smith() {
    const first = !G.s.flags.met_smith; setFlag('met_smith');
    if (first) await speak('smith', 'Hedda. I make things that keep people alive and I charge for it. Look around.');
    const t2 = hero().level >= 3 || G.s.flags.visited_crypt, all = ['sword', 'greatsword', 'dagger', 'axe', 'spear', 'staff', 'wand', 'mace', 'cloth', 'leather', 'chain', 'heavy', 'robe', 'shield', 'buckler', 'tome', 'helm', 'hood', 'gloves', 'boots', 'necklace', 'ring', 'charm'];
    if (t2 && !G.s.flags.smith_t2) { setFlag('smith_t2'); await speak('smith', 'You have scratches in better places now. Fine. I will show you the good shelf.'); }
    await openShop({ title: "Hedda's Smithy", gear: all.map((x) => `${x}${t2 ? 2 : 1}`), goods: [] });
  },
  async innkeep() {
    const n = await ask('innkeep', 'Welcome to the Lantern. A bed is 15 gold, breakfast included. The breakfast is an egg.', 'Rest until morning (15 gold)', 'Buy supplies', 'Just looking');
    if (n === 0) await rest(15, 'innkeep'); if (n === 1) await openShop({ title: 'Lantern Inn Supplies', gear: [], goods: ['potion', 'hipotion', 'ether', 'antidote', 'phoenix', 'bomb'] });
  },
  child: () => speak('child', ...(questDone('seal') ? ['You fought a TREE? With a SKULL? Do the voice. Do the tree voice!'] : ['There is a secret clearing in the west of the Whisperwood, up past the big rocks! The bushes look normal but one of them is a LIAR.', 'I saw a gold slime in there. Nobody believes me.'])),
  fisher: () => speak('fisher', ...(G.s.flags.warden_dead ? ['Fish are biting again. Whatever you did, the water noticed.'] : ['Nothing bites since the bell. Water has gone thoughtful.', 'You are off to fight things? Then learn what they fear. Fire for the wild ones. Light for the dead ones. Works on in-laws, too.'])),
  widow: () => speak('widow', 'My husband was a crypt warden, and his father before him. "Three fires," he used to say, "and mind the wall that sounds hollow." I thought he meant the pantry.'),
  patron: () => speak('patron', ...(G.s.flags.warden_dead ? ['Word is moving fast. They are already singing about you two villages over. They have your name wrong.'] : ['When a big creature starts to glow, friend, that is not a sunrise. Put your shield up.', 'And if its hide goes hard as iron, stop hitting it with iron. Burn it.'])),
  async wren() { await speak('wren', 'Oh good, a rescue. No, take your time. The spiders have only been discussing how to season me.'); startQuest('web'); bus.emit('ambush', ['spider', 'spider'], 'wren'); },
};
export const talkTo = (id: string) => TALK[id]?.() ?? Promise.resolve();
export async function afterWren() {
  setFlag('wren_free'); await speak('wren', 'Free! And I had it completely under control, if anyone asks.', 'Wren. Scout, tracker, briefly a snack. I owe you one, and I hate owing people.'); finishQuest('web');
  if (G.s.party.length < 4) { await speak('wren', 'So I am tagging along until we are even. Try to nearly die soon, would you?'); recruit('wren', 'rogue'); }
}
/** Markers over people who have something for the player. */
export function npcMark(id: string): 'bang' | 'quest' | null {
  if (id === 'elder') return readyFor('seal', 'elder') ? 'quest' : !G.s.quests.seal ? 'bang' : null;
  if (id === 'ilse') return readyFor('petals', 'ilse') ? 'quest' : !G.s.quests.petals ? 'bang' : null;
  if (id === 'farmer') return readyFor('wolves', 'farmer') ? 'quest' : !G.s.quests.wolves ? 'bang' : null;
  if (id === 'bram') return questActive('seal') ? 'bang' : null;
  return id === 'wren' ? 'bang' : null;
}
export const npcPresent = (id: string) => !isRecruited(id) && !(id === 'wren' && G.s.flags.wren_free);
export const goodsName = (id: string) => GOODS[id].name;
export async function intro() {
  await say('', ['Seven kingdoms share the land of Aetheria. Every one of them teaches its children that there was never an eighth.', 'Seven nights ago, beneath the Whisperwood, something that had been locked away for a thousand years heard its door open.', 'You arrived in Emberfell yesterday, looking for quiet work.']);
}
