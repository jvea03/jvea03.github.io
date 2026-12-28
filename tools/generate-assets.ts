/** Draws every image in public/assets. Run `npm run assets` after editing anything in src/game/art. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { backdrops } from '../src/game/art/backdrops';
import { icons } from '../src/game/art/icons';
import { monsters } from '../src/game/art/monsters';
import { objects } from '../src/game/art/objects';
import { pack, type Pix } from '../src/game/art/pix';
import { tileset } from '../src/game/art/tiles';
import { appIcon, frameArt, mapArt } from '../src/game/art/uiart';

const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Buffer) => { let c = 0xffffffff; for (const v of b) c = table[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function png(p: Pix): Buffer {
  const chunk = (type: string, body: Buffer) => { const head = Buffer.from(type), out = Buffer.alloc(body.length + 12); out.writeUInt32BE(body.length, 0); head.copy(out, 4); body.copy(out, 8); out.writeUInt32BE(crc(Buffer.concat([head, body])), body.length + 8); return out; };
  const raw = Buffer.alloc((p.w * 4 + 1) * p.h);
  for (let y = 0; y < p.h; y++) Buffer.from(p.data.buffer, y * p.w * 4, p.w * 4).copy(raw, y * (p.w * 4 + 1) + 1);
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(p.w, 0); ihdr.writeUInt32BE(p.h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const out = 'public/assets';
for (const d of ['sprites', 'tilesets', 'ui']) mkdirSync(`${out}/${d}`, { recursive: true });
const save = (path: string, p: Pix) => writeFileSync(`${out}/${path}.png`, png(p));
const atlas = (name: string, sprites: Record<string, Pix>, width?: number) => { const a = pack(sprites, width); save(`sprites/${name}`, a.sheet); writeFileSync(`${out}/sprites/${name}.json`, JSON.stringify(a.json)); };

const m = monsters();
atlas('monsters', m, 256);
atlas('objects', objects());
atlas('icons', icons(), 128);
save('tilesets/world', tileset());
for (const [k, p] of Object.entries(backdrops())) save(`sprites/bg-${k}`, p);
save('ui/map', mapArt()); save('ui/frame', frameArt()); save('ui/frame-sel', frameArt(true));
save('ui/icon-192', appIcon(m.warden, 192)); save('ui/icon-512', appIcon(m.warden, 512));
console.log('Assets written to', out);
