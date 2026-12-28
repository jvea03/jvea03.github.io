import { Pix } from './pix';

export interface Look { skin: number; hair: number; hairColor: number; outfit: number; body: number }
export type Garb = 'cloth' | 'leather' | 'chain' | 'heavy' | 'robe';

export const SKINS = [['#a8674a', '#d99a6c', '#f6c79a'], ['#8a4f38', '#bd7a52', '#dfa275'], ['#5e3527', '#8a5338', '#ad7350'], ['#3f241f', '#613a2c', '#84543d'], ['#b07a72', '#e3b3a0', '#fde0cd']];
export const HAIRS = [['#2a1c26', '#4a3038', '#74505a'], ['#5a2c1a', '#8f4c22', '#c97b38'], ['#8f5d1e', '#d19a35', '#f6d673'], ['#6b1f22', '#a83427', '#e06a3c'], ['#5c6478', '#9ba6b8', '#e2e8ee'], ['#1f3b52', '#2f6b86', '#63b0bd'], ['#3f2558', '#6c3f8f', '#a778c4']];
export const OUTFITS = [['#541f2b', '#8c2f39', '#c4544c'], ['#1f3457', '#2f5688', '#5b8dbf'], ['#1f4636', '#33714b', '#6aa860'], ['#4b2a5e', '#744089', '#ab72b8'], ['#6b451e', '#a8742c', '#e0b152'], ['#33333f', '#55576a', '#8b8fa3'], ['#1d5054', '#2c8180', '#66bfae'], ['#7a5b52', '#c0a088', '#f0ddc0']];
export const HAIR_NAMES = ['Short', 'Spiky', 'Long', 'Bob', 'Ponytail', 'Shaven'];
export const SKIN_NAMES = ['Fair', 'Tan', 'Brown', 'Deep', 'Pale'];
export const HAIRCOLOR_NAMES = ['Raven', 'Chestnut', 'Gold', 'Ember', 'Silver', 'Tide', 'Violet'];
export const OUTFIT_NAMES = ['Crimson', 'Azure', 'Moss', 'Plum', 'Amber', 'Ash', 'Teal', 'Linen'];
export const BODY_NAMES = ['Broad', 'Slight'];

const METAL = ['#4b5268', '#8b95ab', '#dde5ec'];
const CHAIN = ['#474c5c', '#767e90', '#a9b2bf'];
const LEATHER = ['#4a2c1e', '#7d4d2c', '#b27a45'];
const OUT = '#1c1424';

export const FW = 20, FH = 26;
/** Frame order in a hero strip. The right-facing frames are the left ones mirrored by the renderer. */
export const FRAMES = ['down0', 'down1', 'down2', 'up0', 'up1', 'up2', 'left0', 'left1', 'left2', 'cast', 'cheer', 'hurt'] as const;

function hairPart(p: Pix, dir: 'down' | 'up' | 'left', y: number, style: number, c: string[]) {
  const [d, m, l] = c;
  if (style === 5) { // shaven: stubble shadow
    if (dir === 'up') p.rect(6, y + 1, 8, 3, m + '66');
    else p.rect(6, y + 1, 8, 1, m + '66');
    return;
  }
  // skull cap
  p.rect(6, y - 1, 8, 1, m); p.rect(5, y, 10, 3, m); p.rect(4, y + 1, 12, 3, m);
  p.rect(6, y, 3, 1, l); p.rect(5, y + 1, 3, 1, l); p.rect(8, y - 1, 2, 1, l);
  if (dir === 'down') {
    p.rect(4, y + 4, 2, 2, d); p.rect(14, y + 4, 2, 2, d);
    p.set(6, y + 4, m); p.set(9, y + 4, m); p.set(10, y + 4, d); p.set(13, y + 4, m); p.set(7, y + 3, l);
    p.rect(11, y + 3, 4, 1, d);
  } else if (dir === 'up') {
    p.rect(4, y + 3, 12, 4, m); p.rect(5, y + 7, 10, 2, d); p.rect(11, y + 2, 4, 5, d); p.rect(6, y + 3, 1, 3, l); p.rect(9, y + 4, 1, 3, d);
  } else {
    p.rect(9, y + 3, 7, 5, m); p.rect(12, y + 3, 4, 5, d); p.rect(9, y + 4, 1, 3, d); p.rect(4, y + 4, 2, 1, m); p.set(7, y + 4, m); p.rect(11, y + 8, 4, 1, d);
  }
  if (style === 1) { // spiky
    for (const [x, h] of [[5, 2], [8, 3], [11, 3], [14, 2]] as const) { p.rect(x, y - h, 1, h + 1, l); p.rect(x + 1, y - h + 1, 1, h, m); }
    p.set(3, y + 1, m); p.set(16, y + 2, d); p.set(3, y + 3, d);
  }
  if (style === 2 || style === 3) { // long / bob
    const len = style === 2 ? 11 : 7;
    if (dir === 'down') { p.rect(4, y + 4, 1, len - 1, m); p.rect(5, y + 4, 1, 5, d); p.rect(15, y + 4, 1, len - 1, d); p.rect(14, y + 4, 1, 5, d); }
    else if (dir === 'up') { p.rect(4, y + 4, 12, len, m); p.rect(12, y + 4, 4, len, d); p.rect(6, y + 4, 1, len - 1, l); p.rect(9, y + 6, 1, len - 3, d); p.rect(5, y + len + 3, 10, 1, d); }
    else { p.rect(10, y + 4, 6, len, m); p.rect(13, y + 4, 3, len, d); p.rect(11, y + 5, 1, len - 3, l); }
  }
  if (style === 4) { // ponytail
    if (dir === 'down') { p.rect(15, y + 1, 2, 3, d); p.rect(16, y + 3, 1, 5, d); }
    else if (dir === 'up') { p.rect(8, y + 2, 4, 1, '#d9b45a'); p.rect(8, y + 3, 4, 10, m); p.rect(10, y + 3, 2, 11, d); p.rect(8, y + 4, 1, 6, l); }
    else { p.set(15, y + 2, '#d9b45a'); p.rect(16, y + 1, 2, 8, m); p.rect(17, y + 2, 1, 8, d); p.rect(16, y + 9, 1, 2, d); }
  }
}

function frame(look: Look, garb: Garb, helm: boolean, name: (typeof FRAMES)[number]): Pix {
  const p = new Pix(FW, FH);
  const [sD, sM, sL] = SKINS[look.skin % SKINS.length], hair = HAIRS[look.hairColor % HAIRS.length], [cD, cM, cL] = OUTFITS[look.outfit % OUTFITS.length];
  const mat = garb === 'heavy' ? METAL : garb === 'chain' ? CHAIN : garb === 'leather' ? LEATHER : [cD, cM, cL];
  const trim = garb === 'robe' ? '#e8c869' : garb === 'cloth' ? '#d8b46a' : cL;
  const dir = name.startsWith('up') ? 'up' : name.startsWith('left') || name === 'cast' || name === 'hurt' ? 'left' : 'down';
  const step = /\d$/.test(name) ? Number(name.slice(-1)) : 0;
  const bob = step ? 0 : 1; // the body rises one pixel on each stride
  const hy = 3 + bob, by = 13 + bob, slim = look.body === 1 ? 1 : 0;
  const robe = garb === 'robe';

  // legs
  const leg = (x: number, y: number, h: number, dark: boolean) => { p.rect(x, y, 3, h, dark ? '#2d2436' : '#453a50'); p.rect(x, y + h, 3, 2, dark ? '#33201c' : '#5b3a2a'); };
  const ly = by + 6;
  if (dir === 'left') {
    if (step === 1) { leg(6, ly, 23 - ly, false); leg(11, ly, 22 - ly, true); p.rect(5, 23, 1, 2, '#5b3a2a'); }
    else if (step === 2) { leg(11, ly, 22 - ly, false); leg(6, ly, 23 - ly, true); }
    else { leg(9, ly, 23 - ly, true); leg(8, ly, 23 - ly, false); }
  } else { leg(6, ly, (step === 1 ? 21 : 23) - ly, false); leg(11, ly, (step === 2 ? 21 : 23) - ly, true); }

  // torso
  if (dir === 'left') {
    p.rect(7, by, 6, 7, mat[1]); p.rect(7, by, 2, 6, mat[2]); p.rect(11, by, 2, 7, mat[0]); p.rect(7, by + 5, 6, 1, trim);
  } else {
    const x0 = 5 + slim, w = 10 - slim * 2;
    p.rect(x0, by, w, 7, mat[1]); p.rect(x0, by, 3, 5, mat[2]); p.rect(x0 + w - 3, by, 3, 7, mat[0]); p.rect(x0, by + 5, w, 1, trim);
    if (dir === 'down') { if (garb === 'cloth' || garb === 'leather') { p.rect(9, by, 2, 2, sM); p.rect(9, by + 2, 2, 3, mat[0]); } else p.rect(9, by, 2, 5, garb === 'robe' ? trim : cM); }
    else if (garb !== 'robe') p.rect(8, by + 1, 4, 3, mat[0]);
  }
  if (garb === 'chain') for (let y = by; y < by + 5; y++) for (let x = 5; x < 15; x++) if ((x + y) % 2 === 0 && p.alpha(x, y)) p.set(x, y, CHAIN[0]);
  if (robe) {
    const bot = 24, wob = step === 1 ? -1 : step === 2 ? 1 : 0;
    for (let y = ly; y < bot; y++) { const e = Math.floor((y - ly) / 3); const x0 = (dir === 'left' ? 7 : 5 + slim) - e, x1 = (dir === 'left' ? 12 : 14 - slim) + e; for (let x = x0; x <= x1; x++) p.set(x + (y > 21 ? wob : 0), y, y === bot - 1 ? trim : x < x0 + 3 ? cL : x > x1 - 3 ? cD : cM); }
  } else if (garb !== 'heavy') { if (dir === 'left') p.rect(7, by + 6, 6, 2, mat[0]); else { p.rect(5 + slim, by + 6, 10 - slim * 2, 2, mat[1]); p.rect(9, by + 6, 2, 2, mat[0]); } }

  // the chosen outfit color stays visible under armor as sleeves and a scarf
  const under = garb === 'leather' || garb === 'chain', slv = under ? [cD, cM, cL] : mat;
  if (under || garb === 'heavy') { if (dir === 'left') { p.rect(7, by, 6, 2, cM); p.rect(7, by, 2, 1, cL); p.rect(12, by + 1, 3, 2, cD); } else { p.rect(6, by, 8, 2, cM); p.rect(6, by, 3, 1, cL); p.rect(12, by, 2, 2, cD); if (dir === 'down') p.rect(11, by + 2, 2, 3, cM); } }
  // arms
  const armY = by + 1, sleeve = (x: number, y: number, h: number, dark: boolean) => { p.rect(x, y, 2, h, dark ? slv[0] : slv[1]); p.rect(x, y + h, 2, 2, garb === 'heavy' ? METAL[1] : dark ? sD : sM); };
  if (name === 'cheer') { p.rect(3, by - 5, 2, 6, slv[1]); p.rect(3, by - 7, 2, 2, sM); p.rect(15, by - 5, 2, 6, slv[0]); p.rect(15, by - 7, 2, 2, sD); }
  else if (name === 'cast') { p.rect(3, by + 1, 6, 2, slv[1]); p.rect(3, by + 1, 6, 1, slv[2]); p.rect(1, by + 1, 2, 2, sM); }
  else if (name === 'hurt') { p.rect(12, by + 1, 4, 2, slv[0]); p.rect(16, by, 2, 2, sD); }
  else if (dir === 'left') { const sw = step === 1 ? 2 : step === 2 ? -2 : 0; sleeve(9 + sw, armY, 3, false); }
  else { sleeve(3 + slim, armY + (step === 1 ? 1 : 0), 3, false); sleeve(15 - slim, armY + (step === 2 ? 1 : 0), 3, true); }
  if (garb === 'heavy') { if (dir === 'left') p.ball(10, by + 1, 2.4, 1.9, METAL); else { p.ball(4.5 + slim, by + 1, 2.2, 1.9, METAL); p.ball(14.5 - slim, by + 1, 2.2, 1.9, METAL, { bias: -0.6 }); } }

  // head
  p.rect(6, hy, 8, 10, sM); p.rect(5, hy + 1, 10, 8, sM);
  p.rect(5, hy + 8, 10, 1, sD); p.rect(6, hy + 9, 8, 1, sD); p.rect(6, hy + 4, 4, 2, sL);
  if (dir === 'down') {
    p.rect(7, hy + 5, 1, 3, OUT); p.rect(12, hy + 5, 1, 3, OUT); p.set(7, hy + 5, '#ffffff'); p.set(12, hy + 5, '#ffffff');
    p.set(6, hy + 7, '#e0826a88'); p.set(13, hy + 7, '#e0826a88'); p.rect(9, hy + 8, 2, 1, name === 'cheer' ? '#8a3038' : sD);
  } else if (dir === 'left') {
    if (name === 'hurt') p.rect(6, hy + 6, 2, 1, OUT); else { p.rect(6, hy + 5, 1, 3, OUT); p.set(6, hy + 5, '#ffffff'); }
    p.set(4, hy + 6, sM); p.rect(10, hy + 5, 2, 2, sD);
  }
  hairPart(p, dir, hy, look.hair, hair);
  if (helm) {
    p.rect(6, hy - 2, 8, 1, METAL[2]); p.rect(5, hy - 1, 10, 2, METAL[1]); p.rect(4, hy + 1, 12, 3, METAL[1]); p.rect(5, hy - 1, 3, 3, METAL[2]); p.rect(12, hy, 4, 4, METAL[0]);
    if (dir === 'up') p.rect(4, hy + 4, 12, 4, METAL[0]); else if (dir === 'down') { p.rect(4, hy + 4, 1, 4, METAL[1]); p.rect(15, hy + 4, 1, 4, METAL[0]); p.rect(9, hy, 2, 5, METAL[2]); } else p.rect(10, hy + 4, 6, 4, METAL[0]);
    p.rect(9, hy - 3, 2, 2, cM); if (dir !== 'down') p.rect(11, hy - 3, 4, 2, cM);
  }
  p.outline(OUT);
  return p;
}

/** Draws a 12-frame strip for one character. */
export function heroStrip(look: Look, garb: Garb, helm = false): Pix {
  const s = new Pix(FW * FRAMES.length, FH);
  FRAMES.forEach((f, i) => s.blit(frame(look, garb, helm, f), i * FW, 0));
  return s;
}
