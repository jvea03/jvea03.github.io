import Phaser from 'phaser';
import { T, TS } from '../art/tiles';
import { hash } from '../art/pix';
import { audio } from '../audio/audio';
import { gainXp } from '../classes/character';
import { randomGroup } from '../combat/battle';
import { bus } from '../core/events';
import { input, type Dir } from '../core/input';
import { pick } from '../core/rng';
import { settings } from '../core/settings';
import { G, hero } from '../core/state';
import { ENEMIES, GOODS, MAPS, type Mark } from '../data';
import { Actor, STEP } from '../entities/actor';
import { charSheet, sheet, sweep } from '../entities/textures';
import { lookKey } from '../entities/appearance';
import { makeUnique, rollLoot, uniqueFor } from '../equipment/items';
import { addGear, addGoods, takeGoods } from '../inventory/inventory';
import { questEvent, setFlag } from '../quests/quests';
import { saveSlot } from '../saves/saves';
import { derive } from '../classes/character';
import { Hud } from '../ui/hud';
import { openMenu } from '../ui/menu';
import { chapterEnd, gameOver } from '../ui/title-ui';
import { say, ui } from '../ui/ui';
import { wipe, wiping } from '../ui/wipe';
import { buildMap, type Built, type Placed } from '../world/map';
import { afterWren, intro, NPCS, npcMark, npcPresent, talkTo } from '../world/story';
import type { BattleResult } from './battle';

interface Foe { a: Actor; group: string[]; home: [number, number]; wait: number; stun: number; mark: Mark; still: boolean }
interface Thing { p: Placed; img?: Phaser.GameObjects.Image; npc?: Actor; tag?: Phaser.GameObjects.Image }
interface Light { x: number; y: number; r: number; warm?: boolean; on: () => boolean; glow?: Phaser.GameObjects.Image }

let rain = false, nextWeather = 90;
/** Exploration: tile map, walking, people, treasure, roaming monsters, lighting and weather. */
export class WorldScene extends Phaser.Scene {
  private b!: Built; private me!: Actor; private mates: Actor[] = []; private trail: [number, number, Dir][] = []; private foes: Foe[] = []; private things: Thing[] = []; private statics: Phaser.GameObjects.Image[] = []; private lamps: Light[] = [];
  private hud!: Hud; private dark!: Phaser.Textures.CanvasTexture; private darkImg!: Phaser.GameObjects.Image; private ground!: Phaser.Tilemaps.TilemapLayer; private water: Phaser.Tilemaps.Tile[] = []; private rainFx?: Phaser.GameObjects.Particles.ParticleEmitter;
  private seen!: Uint8Array; private busy = false; private grace = 0; private tick = 0; private clock = 0; private offs: (() => void)[] = []; private vw = 320; private vh = 180;
  constructor() { super('world'); }

  init(d: { map?: string; at?: string }) { if (d.map) { G.s.map = d.map; const s = buildMap(d.map).spawns[d.at ?? '']; if (s) { [G.s.x, G.s.y] = s; } } }
  create() {
    this.mates = []; this.trail = []; this.foes = []; this.things = []; this.statics = []; this.lamps = []; this.water = []; this.offs = []; this.busy = false; this.grace = 600; this.rainFx = undefined;
    const b = (this.b = buildMap(G.s.map)), s = G.s;
    if (s.x < 0 || !b.base[s.y]?.[s.x] || b.solid[s.y][s.x]) [s.x, s.y] = b.spawns.start ?? Object.values(b.spawns)[0];
    this.seen = new Uint8Array(b.w * b.h); try { if (s.seen[b.id]) { const raw = atob(s.seen[b.id]); for (let i = 0; i < this.seen.length; i++) this.seen[i] = (raw.charCodeAt(i >> 3) >> (i & 7)) & 1; } } catch { /* a damaged minimap just starts blank */ }
    this.layers(); this.props(); this.marks();
    this.me = new Actor(this, charSheet(this, hero()), s.x, s.y); this.me.lift = 0.5; this.me.place(); this.me.face(s.dir); this.party();
    this.lighting(); this.sky(); this.layout();
    this.hud = new Hud(ui.root); this.hud.setPlace(b.id);
    audio.play(b.def.music); this.scale.on('resize', this.layout, this);
    this.offs.push(input.listen((a) => { if (ui.open || this.busy || wiping() || !this.scene.isActive()) return false; if (a === 'confirm') void this.guard(() => this.interact()); else if (a === 'menu') openMenu('status'); else if (a === 'inventory') openMenu('items'); else return false; return true; }),
      bus.on('look', () => this.party()), bus.on('party', () => this.party()), bus.on('quests', () => this.tags()), bus.on('autosave', () => void this.save()), bus.on('ambush', (g: string[], who: string) => void this.fight(g, undefined, who)), bus.on('chapter', () => { void (async () => { while (this.busy || ui.open) await new Promise((r) => setTimeout(r, 60)); await this.guard(async () => { await chapterEnd(G.s.played, hero().level); audio.play(this.b.def.music); void this.save(); }); })(); }));
    this.events.once('shutdown', () => { this.offs.forEach((f) => f()); this.scale.off('resize', this.layout, this); this.hud.destroy(); });
    this.reveal(); this.tags(); this.arrive();
  }
  /** First visit bonuses, story flags and the autosave that follows every change of area. */
  private arrive() {
    const id = this.b.id, first = !G.s.visited.includes(id);
    if (first) { G.s.visited.push(id); const xp = { forest: 15, crypt: 40, sanctum: 60 }[id]; if (xp) { bus.emit('toast', `Discovered ${this.b.def.name} (+${xp} XP)`, 'quest'); for (const c of G.s.party) { const u = gainXp(c, xp); if (u) { bus.emit('toast', `${c.name} reached level ${u.to}!`, 'level'); audio.fx('levelup'); } } } }
    if (id === 'crypt') setFlag('visited_crypt');
    this.hud.draw(); void this.save();
    if (!G.s.flags.intro) { G.s.flags.intro = true; void this.guard(() => intro()); }
  }
  private save() { const s = G.s; s.x = this.me.x; s.y = this.me.y; s.dir = this.me.dir; const raw = new Uint8Array(Math.ceil(this.seen.length / 8)); this.seen.forEach((v, i) => { if (v) raw[i >> 3] |= 1 << (i & 7); }); s.seen[this.b.id] = btoa(String.fromCharCode(...raw)); return saveSlot('auto', s).catch(() => bus.emit('toast', 'The autosave could not be written.')); }
  private async guard(f: () => Promise<void> | void) { if (this.busy) return; this.busy = true; try { await f(); } finally { this.busy = false; if (this.scene.isActive()) { this.tags(); this.hud.draw(); } } }
  private idle() { return new Promise<void>((r) => { const t = setInterval(() => { if (!ui.open) { clearInterval(t); r(); } }, 60); }); }

  // ---- building the map ----
  private layers() {
    const { b } = this, map = this.make.tilemap({ tileWidth: TS, tileHeight: TS, width: b.w, height: b.h }), set = map.addTilesetImage('tiles', 'tiles', TS, TS)!;
    [b.base, b.edge, b.corner].forEach((g, i) => { const l = map.createBlankLayer(`l${i}`, set)!; l.putTilesAt(g, 0, 0); l.setDepth(-100 + i); l.cullCallback = (d: Phaser.Tilemaps.LayerData, cam: Phaser.Cameras.Scene2D.Camera, out: Phaser.Tilemaps.Tile[]) => this.tilesInView(d, cam, out); if (!i) this.ground = l; });
    this.water = b.water.map(([x, y]) => this.ground.getTileAt(x, y));
  }
  /** The camera is anchored to the top-left corner, which Phaser's own tile culling does not expect. */
  private tilesInView(d: Phaser.Tilemaps.LayerData, cam: Phaser.Cameras.Scene2D.Camera, out: Phaser.Tilemaps.Tile[] = []) {
    out.length = 0; const x0 = Math.max(0, Math.floor(cam.scrollX / TS)), y0 = Math.max(0, Math.floor(cam.scrollY / TS)), x1 = Math.min(d.width - 1, Math.floor((cam.scrollX + this.vw) / TS)), y1 = Math.min(d.height - 1, Math.floor((cam.scrollY + this.vh) / TS));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const t = d.data[y][x]; if (t && t.index >= 0) out.push(t); }
    return out;
  }
  private obj(frame: string, x: number, y: number, dx = 0, dy = 0) { const i = this.add.image(x * TS + 8 + dx, y * TS + 17 + dy, 'objects', frame).setOrigin(0.5, 1).setDepth(y * TS + 15); this.statics.push(i); return i; }
  private light(x: number, y: number, r: number, on: () => boolean = () => true, warm = true) { const glow = this.add.image(x, y, 'objects', 'glow').setBlendMode('ADD').setTint(warm ? 0xffa850 : 0x58d6c8).setScale(r / 34).setDepth(9000).setAlpha(0); this.lamps.push({ x, y, r, on, warm, glow }); }
  private props() {
    for (const p of this.b.props) { this.obj(p.frame, p.x, p.y, p.dx); if (p.light) this.light(p.x * TS + 8, p.y * TS + (p.frame === 'lamp' ? -10 : 8), p.light, undefined, p.frame === 'lamp'); }
  }
  private done(k: string) { return G.s.opened.includes(k); }
  private marks() {
    for (const p of this.b.marks) {
      const m = p.mark, t: Thing = { p }, { x, y } = p, solid = this.b.solid;
      switch (m.kind) {
        case 'house': this.obj(`house${m.variant}`, x, y, 0, 1); this.light(x * TS + 8, y * TS + 14, 46, () => this.night() > 0.3); break;
        case 'crypt': this.obj('crypt', x, y); this.light(x * TS + 8, y * TS - 32, 34, undefined, false); break;
        case 'exit': if (this.b.def.theme === 'crypt' && m.to === 'sanctum') t.img = this.obj('stairs', x, y); if (this.b.def.theme === 'inside' || m.to === 'forest' && this.b.id === 'crypt') this.light(x * TS + 8, y * TS + 8, 40); break;
        case 'obj': t.img = this.obj(m.frame!, x, y, ((m.wide ?? 1) - 1) * 8); if (m.light) this.light(x * TS + 8 * (m.wide ?? 1), y * TS, m.light); break;
        case 'sign': t.img = this.obj('sign', x, y); break;
        case 'waystone': t.img = this.obj('waystone', x, y); this.light(x * TS + 8, y * TS - 8, 54, () => G.s.stones.includes(m.id!), false); break;
        case 'chest': t.img = this.obj(`${m.rich ? 'r' : ''}chest${this.done(m.id!) ? 1 : 0}`, x, y); break;
        case 'gather': if (this.done(p.key)) { solid[y][x] = false; continue; } t.img = this.obj('moonpetal', x, y); this.light(x * TS + 8, y * TS + 6, 26, undefined, false); break;
        case 'thicket': if (this.done(p.key)) { solid[y][x] = false; continue; } t.img = this.obj('ebush', x, y); break;
        case 'lock': if (this.done(p.key)) { solid[y][x] = false; continue; } t.img = this.obj('door', x, y); break;
        case 'gate': if (G.s.flags[m.id!]) { solid[y][x] = false; continue; } t.img = this.obj('gate', x, y); break;
        case 'brazier': t.img = this.obj(G.s.flags[m.id!] ? 'brazier1' : 'brazier0', x, y); this.light(x * TS + 8, y * TS - 4, 74, () => !!G.s.flags[m.id!]); break;
        case 'npc': { if (!npcPresent(m.id!)) { solid[y][x] = false; continue; } const n = NPCS[m.id!]; t.npc = new Actor(this, sheet(this, `n-${m.id}`, n.look, n.garb ?? 'cloth', false), x, y); if (m.id === 'wren') { t.npc.sprite.setVisible(false); t.img = this.obj('cocoon', x, y); } t.tag = this.add.image(x * TS + 8, y * TS - 14, 'objects', 'bang').setDepth(9500).setVisible(false); break; }
        case 'roam': { const g = randomGroup(this.b.def.groups!, G.s.party.length); this.foe(g, x, y, m, false); continue; }
        case 'foe': { if (m.once && G.s.flags[`foe_${m.id}`]) continue; if (m.rare && Math.random() > 0.5) continue; this.foe(m.group!, x, y, m, true); continue; }
      }
      this.things.push(t);
    }
  }
  private foe(group: string[], x: number, y: number, mark: Mark, still: boolean) {
    const a = new Actor(this, 'monsters', x, y, false, ENEMIES[group[0]].sprite); if (mark.boss) { a.sprite.setPosition(a.sprite.x, a.sprite.y + 10); a.shadow.setScale(5, 3); this.light(x * TS + 8, y * TS - 30, 80, undefined, false); }
    this.tweens.add({ targets: a.sprite, scaleY: { from: 1, to: 1.05 }, duration: 520 + Math.random() * 200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.foes.push({ a, group, home: [x, y], wait: 400 + Math.random() * 1200, stun: 0, mark, still });
  }
  /** Redraws the hero and the line of companions behind them, after equipment or party changes. */
  private party() {
    if (!this.me) return;
    const h = charSheet(this, hero()); this.me.sprite.setTexture(h); this.me.pose();
    while (this.mates.length > G.s.party.length - 1) this.mates.pop()!.destroy();
    G.s.party.slice(1).forEach((c, i) => { const k = charSheet(this, c); if (this.mates[i]) { this.mates[i].sprite.setTexture(k); this.mates[i].pose(); } else { const p = this.trail[i] ?? [this.me.x, this.me.y, this.me.dir]; this.mates[i] = new Actor(this, k, p[0], p[1]); this.mates[i].face(p[2]); } });
    sweep(this, new Set(G.s.party.map(lookKey)));
    for (const t of this.things) if (t.npc && !npcPresent(t.p.mark.id!)) { t.npc.destroy(); t.img?.setVisible(false); t.tag?.destroy(); t.npc = undefined; t.tag = undefined; this.b.solid[t.p.y][t.p.x] = false; this.things = this.things.filter((x) => x !== t); }
  }
  private tags() { for (const t of this.things) if (t.tag && t.p.mark.id) { const m = npcMark(t.p.mark.id); t.tag.setVisible(!!m); if (m) t.tag.setFrame(m); } }

  // ---- light and weather ----
  private night() { const t = G.s.time; return t < 0.2 || t > 0.86 ? 1 : t < 0.3 ? 1 - (t - 0.2) / 0.1 : t > 0.74 ? (t - 0.74) / 0.12 : 0; }
  private lighting() { if (this.textures.exists('dark')) this.textures.remove('dark'); this.dark = this.textures.createCanvas('dark', 8, 8)!; this.darkImg = this.add.image(0, 0, 'dark').setOrigin(0).setScrollFactor(0).setDepth(8000).setScale(2); }
  private sky() {
    if (!this.b.def.weather) { if (this.b.def.ambient) this.add.particles(0, 0, 'objects', { frame: 'pixel', x: { min: 0, max: 420 }, y: { min: 0, max: 400 }, lifespan: 6000, speedY: { min: -6, max: -2 }, speedX: { min: -3, max: 3 }, alpha: { values: [0, 0.6, 0] }, tint: this.b.def.theme === 'sanctum' ? 0xff86b0 : 0xa8c0e8, frequency: 260 }).setScrollFactor(0).setDepth(8200); return; }
    this.rainFx = this.add.particles(0, 0, 'objects', { frame: 'pixel', x: { min: -40, max: 520 }, y: -8, lifespan: 1100, speedY: { min: 320, max: 380 }, speedX: -50, scaleY: { min: 5, max: 9 }, scaleX: 1, alpha: 0.4, tint: 0xb8d8f0, quantity: settings.reducedMotion ? 1 : 4, frequency: 30, emitting: rain }).setScrollFactor(0).setDepth(8200);
    if (this.b.def.theme === 'wood') this.add.particles(0, 0, 'objects', { frame: 'leaf', x: { min: 0, max: 460 }, y: -6, lifespan: 9000, speedY: { min: 12, max: 24 }, speedX: { min: -18, max: -6 }, rotate: { min: 0, max: 360 }, tint: [0x92d6a8, 0xc4aae6, 0xe8ffb0], alpha: 0.8, frequency: settings.reducedMotion ? 2600 : 700 }).setScrollFactor(0).setDepth(8200);
  }
  private shade() {
    const c = this.dark.context, w = this.dark.width, h = this.dark.height, n = this.b.def.weather ? this.night() : 0, dusk = this.b.def.weather ? Math.max(0, 1 - Math.abs(G.s.time - 0.78) / 0.07) + Math.max(0, 1 - Math.abs(G.s.time - 0.25) / 0.06) : 0, amb = this.b.def.ambient ?? 0, a = Math.min(0.86, amb + n * 0.56 + (rain && this.b.def.weather ? 0.12 : 0));
    c.globalCompositeOperation = 'copy'; c.fillStyle = amb > 0.5 ? `rgba(8,6,20,${a})` : n > 0.05 ? `rgba(14,18,58,${a})` : `rgba(10,30,50,${a})`; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
    if (dusk > 0) { c.fillStyle = `rgba(240,120,50,${dusk * 0.2})`; c.fillRect(0, 0, w, h); }
    const cam = this.cameras.main, deep = a > 0.2; c.globalCompositeOperation = 'destination-out';
    const hole = (x: number, y: number, r: number, s: number) => { const X = (x - cam.scrollX) / 2, Y = (y - cam.scrollY) / 2, R = r / 2; if (X < -R || Y < -R || X > w + R || Y > h + R) return false; const g = c.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, `rgba(0,0,0,${s})`); g.addColorStop(0.45, `rgba(0,0,0,${s})`); g.addColorStop(0.46, `rgba(0,0,0,${s * 0.66})`); g.addColorStop(0.7, `rgba(0,0,0,${s * 0.6})`); g.addColorStop(0.71, `rgba(0,0,0,${s * 0.33})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(X - R, Y - R, R * 2, R * 2); return true; };
    const f = settings.reducedMotion ? 0 : Math.sin(this.clock / 90) * 1.5 + Math.sin(this.clock / 37);
    if (deep) hole(this.me.sprite.x, this.me.sprite.y - 10, amb > 0.5 ? 92 + f : 62, amb > 0.5 ? 0.9 : 0.45);
    for (const l of this.lamps) { const on = l.on(); if (deep && on) hole(l.x, l.y, l.r + (l.warm ? f : 0), 0.85); l.glow?.setAlpha(on ? Math.min(0.55, a * 0.75) : 0); }
    c.globalCompositeOperation = 'source-over'; this.dark.refresh();
  }
  private layout() {
    const W = this.scale.width, H = this.scale.height, z = Math.max(2, Math.round(Math.min(W, H) / 190)), cam = this.cameras.main; cam.setOrigin(0, 0).setZoom(z).setBackgroundColor(this.b.def.theme === 'inside' ? '#120c14' : '#0d0b16');
    this.vw = W / z; this.vh = H / z; this.dark.setSize(Math.ceil(this.vw / 2) + 1, Math.ceil(this.vh / 2) + 1); this.dark.setFilter(Phaser.Textures.FilterMode.NEAREST); this.darkImg.setTexture('dark'); this.darkImg.setSizeToFrame(); this.camera(); this.shade(); this.cull();
  }
  private camera() { const cam = this.cameras.main, z = cam.zoom, mw = this.b.w * TS, mh = this.b.h * TS, f = (p: number, v: number, m: number) => (m <= v ? (m - v) / 2 : Phaser.Math.Clamp(p - v / 2, 0, m - v)); cam.setScroll(Math.round(f(this.me.px * TS + 8, this.vw, mw) * z) / z, Math.round(f(this.me.py * TS, this.vh, mh) * z) / z); }
  /** Hides scenery that is off screen, so a forest of a thousand trees costs almost nothing. */
  private cull() { const c = this.cameras.main, x0 = c.scrollX - 60, x1 = c.scrollX + this.vw + 60, y0 = c.scrollY - 20, y1 = c.scrollY + this.vh + 110; for (const s of this.statics) s.visible = s.x > x0 && s.x < x1 && s.y > y0 && s.y < y1 && !(s.getData('gone')); }

  // ---- every frame ----
  update(_t: number, dms: number) {
    const dt = Math.min(dms, 60), free = !ui.open && !this.busy && !wiping(); this.clock += dt; this.tick++;
    G.s.played += dt / 1000; if (free) G.s.time = (G.s.time + dt / 1000 / 900) % 1;
    if ((nextWeather -= dt / 1000) < 0) { rain = !rain && Math.random() < 0.4; nextWeather = rain ? 45 + Math.random() * 40 : 90 + Math.random() * 120; if (this.rainFx) this.rainFx.emitting = rain; }
    if (this.me.update(dt)) this.stepped();
    for (const m of this.mates) m.update(dt);
    if (free) { this.walk(); this.roam(dt); }
    this.wander(dt, free);
    if (this.me.moving || this.tick % 20 === 0) { this.camera(); if (this.tick % 6 === 0) this.cull(); }
    if (this.tick % 2 === 0) this.shade();
    if (this.tick % 24 === 0) { const f = Math.floor(this.tick / 24) % 3; for (const w of this.water) w.index = T.water + f; }
    if (this.tick % 8 === 0) { for (const t of this.things) if (t.p.mark.kind === 'brazier' && G.s.flags[t.p.mark.id!] || t.p.mark.frame === 'brazier1') t.img?.setFrame(`brazier${1 + (Math.floor(this.tick / 8) + t.p.x) % 3}`); const y = Math.round(Math.sin(this.clock / 260) * 1.5); for (const t of this.things) t.tag?.setY(t.p.y * TS - 14 + y); }
    if (this.grace > 0) this.grace -= dt;
    if (this.tick % 10 === 0) this.hud.setHint(free && !this.me.moving ? this.hintText() : '');
  }
  private blocked(x: number, y: number) { return x < 0 || y < 0 || x >= this.b.w || y >= this.b.h || this.b.solid[y][x] || this.things.some((t) => t.npc && t.npc.x === x && t.npc.y === y); }
  private walk() {
    if (this.me.moving) return;
    const d = input.held(); if (!d) return;
    if (this.me.dir !== d) this.me.face(d);
    const [dx, dy] = STEP[d], x = this.me.x + dx, y = this.me.y + dy;
    if (this.blocked(x, y)) return;
    const f = this.foes.find((q) => q.a.x === x && q.a.y === y); if (f) { this.touch(f); return; }
    this.trail.unshift([this.me.x, this.me.y, this.me.dir]); this.trail.length = Math.min(this.trail.length, 4);
    this.me.step(x, y, 150); this.mates.forEach((m, i) => { const p = this.trail[i]; if (p && (m.x !== p[0] || m.y !== p[1])) { m.dir = p[0] > m.x ? 'right' : p[0] < m.x ? 'left' : p[1] > m.y ? 'down' : 'up'; m.step(p[0], p[1], 150); } });
    if (this.tick % 2) audio.fx('step');
  }
  private stepped() {
    const { x, y } = this.me; this.reveal(); this.cull();
    const t = this.b.marks.find((m) => m.x === x && m.y === y && ['exit', 'house', 'crypt'].includes(m.mark.kind));
    if (t) { audio.fx('door'); this.go(t.mark.to!, t.mark.at!); return; }
    this.near();
  }
  private go(map: string, at: string) { this.busy = true; G.s.dir = this.me.dir; void wipe('fade', () => { this.scene.restart({ map, at }); }); }
  private reveal() {
    const { x, y } = this.me; for (let j = -6; j <= 6; j++) for (let i = -7; i <= 7; i++) { const X = x + i, Y = y + j; if (i * i + j * j < 44 && X >= 0 && Y >= 0 && X < this.b.w && Y < this.b.h) this.seen[Y * this.b.w + X] = 1; }
    const c = this.hud.mini.getContext('2d')!, col = { grass: ['#6cb055', '#2f6a3c', '#d9bb86'], wood: ['#47805c', '#1f4148', '#94826a'], crypt: ['#59637f', '#1f2236', '#59637f'], sanctum: ['#5e4968', '#231a30', '#5e4968'], inside: ['#b07c50', '#2a1c24', '#b07c50'] }[this.b.def.theme];
    c.clearRect(0, 0, 60, 60);
    for (let j = 0; j < 30; j++) for (let i = 0; i < 30; i++) { const X = x - 15 + i, Y = y - 15 + j; if (X < 0 || Y < 0 || X >= this.b.w || Y >= this.b.h || !this.seen[Y * this.b.w + X]) continue; const ch = this.b.def.rows[Y][X]; c.fillStyle = ch === '~' ? '#4a93b8' : ch === ':' || ch === '=' ? col[2] : this.b.solid[Y][X] ? col[1] : col[0]; c.fillRect(i * 2, j * 2, 2, 2); }
    for (const t of this.b.marks) { const X = t.x - x + 15, Y = t.y - y + 15; if (X < 0 || Y < 0 || X > 29 || Y > 29 || !this.seen[t.y * this.b.w + t.x]) continue; const k = t.mark.kind; const fill = ['house', 'exit', 'crypt'].includes(k) ? '#ffd84a' : k === 'waystone' ? '#74f0e0' : k === 'npc' && npcPresent(t.mark.id!) ? '#ffffff' : k === 'chest' && !this.done(t.mark.id!) ? '#ff9d3c' : ''; if (fill) { c.fillStyle = fill; c.fillRect(X * 2, Y * 2, 2, 2); } }
    c.fillStyle = '#ff4a5a'; c.fillRect(29, 29, 4, 4);
  }

  // ---- monsters and townsfolk ----
  private roam(dt: number) {
    for (const f of this.foes) {
      if (f.stun > 0) { f.stun -= dt; f.a.setAlpha(f.stun > 0 ? 0.5 : 1); }
      if (f.a.update(dt)) this.near();
      if (f.still || f.a.moving || (f.wait -= dt) > 0) continue;
      const dx = this.me.x - f.a.x, dy = this.me.y - f.a.y, dist = Math.abs(dx) + Math.abs(dy), chase = dist < 6 && f.stun <= 0 && this.grace <= 0, d: Dir = chase ? (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up') : pick(['up', 'down', 'left', 'right'] as Dir[]), [sx, sy] = STEP[d], x = f.a.x + sx, y = f.a.y + sy;
      f.wait = chase ? 130 : 700 + Math.random() * 1300;
      if (this.blocked(x, y) || (x === this.me.x && y === this.me.y) || this.foes.some((o) => o !== f && o.a.x === x && o.a.y === y) || Math.abs(x - f.home[0]) + Math.abs(y - f.home[1]) > (chase ? 9 : 4) || this.b.marks.some((m) => m.x === x && m.y === y && m.mark.kind === 'exit')) continue;
      if (d === 'left' || d === 'right') f.a.face(d); f.a.step(x, y, chase ? 270 : 420);
    }
  }
  private near() {
    if (this.grace > 0 || this.busy) return;
    const f = this.foes.find((q) => q.stun <= 0 && Math.max(Math.abs(q.a.x - this.me.x), Math.abs(q.a.y - this.me.y)) <= (q.mark.boss ? 2 : 1) && (q.mark.boss || Math.abs(q.a.x - this.me.x) + Math.abs(q.a.y - this.me.y) <= 1)); if (f) this.touch(f);
  }
  private touch(f: Foe) {
    if (this.busy) return;
    void (async () => {
      if (f.mark.boss) { this.busy = true; await say('', ['The roots part. Something vast and crowned lifts its head.']); await say('Vaelroth', ['"I was set to guard her rest. A thousand years, and no one came to say it was enough."', '"The seal is broken. The oath is not. Come, then. Be buried with it."']); this.busy = false; }
      if (f.mark.id === 'guard') { this.busy = true; await say('Hollow Guard', ['The armour is empty. It draws its sword anyway.']); this.busy = false; }
      await this.fight(f.group, f);
    })();
  }
  private wander(dt: number, free: boolean) {
    for (const t of this.things) {
      const n = t.npc; if (!n) continue; n.update(dt);
      if (!free || NPCS[t.p.mark.id!].still || n.moving || Math.random() > dt / 2600) continue;
      const d = pick(['up', 'down', 'left', 'right'] as Dir[]), [dx, dy] = STEP[d], x = n.x + dx, y = n.y + dy; n.face(d);
      if (this.blocked(x, y) || (x === this.me.x && y === this.me.y) || this.b.def.rows[y][x] === ':' || Math.abs(x - t.p.x) + Math.abs(y - t.p.y) > 2) continue;
      this.b.solid[n.y][n.x] = false; n.step(x, y, 380); t.tag?.setX(x * TS + 8);
    }
  }
  /** Runs a battle and deals with the outcome. */
  private async fight(group: string[], f?: Foe, npc?: string) {
    if (this.busy && !npc) return; this.busy = true; audio.fx('encounter'); audio.play(f?.mark.boss ? 'boss' : 'battle');
    const flash = !settings.reducedMotion; if (flash) this.cameras.main.flash(160, 255, 255, 255);
    let settle!: (r: BattleResult) => void; const result = new Promise<BattleResult>((r) => (settle = r));
    await wipe('battle', () => { this.hud.el.hidden = true; this.scene.sleep(); this.scene.run('battle', { foes: group, bg: this.b.def.bg ?? 'forest', boss: !!f?.mark.boss, done: settle }); });
    const r = await result;
    if (r === 'lose') { await wipe('fade', () => { this.scene.stop('battle'); this.scene.stop(); }); gameOver(); return; }
    await wipe('fade', () => { this.scene.stop('battle'); this.scene.wake(); this.hud.el.hidden = false; this.layout(); });
    audio.play(this.b.def.music); this.grace = 1800; this.busy = false;
    if (r === 'fled') { if (f) { f.stun = 5000; } return; }
    if (f) { this.foes = this.foes.filter((x) => x !== f); f.a.destroy(); if (f.mark.once) G.s.flags[`foe_${f.mark.id}`] = true; }
    this.hud.draw();
    if (npc === 'wren') await this.guard(async () => { await this.idle(); await afterWren(); });
    if (f?.mark.boss) await this.guard(async () => { await say('Vaelroth', ['"Ah. So that is… what enough feels like."']); await say('', ['The roots let go of the crown. Something bright falls out of it and rolls to your feet.']); addGoods('sealshard'); audio.fx('chest'); bus.emit('toast', 'Obtained the Seal Shard', 'quest'); setFlag('warden_dead'); });
    void this.save();
  }

  // ---- interaction ----
  private front(): Thing | undefined { const [dx, dy] = STEP[this.me.dir], x = this.me.x + dx, y = this.me.y + dy; return this.things.find((t) => { const m = t.p.mark, w = m.wide ?? 1; return t.npc ? t.npc.x === x && t.npc.y === y : t.p.y === y && x >= t.p.x && x < t.p.x + w; }); }
  private hintText() { const t = this.front(); if (!t) return ''; const m = t.p.mark; return m.kind === 'npc' ? `Talk to ${m.id === 'wren' ? 'the cocoon' : NPCS[m.id!].name}` : m.kind === 'chest' ? (this.done(m.id!) ? '' : 'Open') : m.kind === 'gather' ? 'Pick' : m.kind === 'waystone' ? 'Touch the waystone' : m.kind === 'brazier' ? (G.s.flags[m.id!] ? '' : 'Light') : m.kind === 'lock' ? 'Locked door' : m.kind === 'sign' ? 'Read' : m.kind === 'thicket' ? 'Look closer' : m.text ? 'Look' : ''; }
  private open(t: Thing, key: string) { G.s.opened.push(key); this.b.solid[t.p.y][t.p.x] = false; t.img?.setData('gone', true).setVisible(false); this.things = this.things.filter((x) => x !== t); this.reveal(); }
  private async interact() {
    const t = this.front(); if (!t || this.me.moving) return;
    const m = t.p.mark;
    switch (m.kind) {
      case 'npc': { const [dx, dy] = [this.me.x - t.npc!.x, this.me.y - t.npc!.y]; t.npc!.face(dx ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'); await talkTo(m.id!); return; }
      case 'obj': case 'sign': if (m.text) await say('', m.text); return;
      case 'chest': {
        if (this.done(m.id!)) return; G.s.opened.push(m.id!); audio.fx('chest'); t.img!.setFrame(`${m.rich ? 'r' : ''}chest1`); const got: string[] = [];
        if (m.gold) { G.s.gold += m.gold; got.push(`${m.gold} gold`); } for (const [k, n] of Object.entries(m.goods ?? {})) { addGoods(k, n); got.push(n > 1 ? `${GOODS[k].name} ×${n}` : GOODS[k].name); }
        const it = m.unique ? makeUnique(uniqueFor(hero().cls)) : m.tier ? rollLoot(m.tier, { rarity: m.rarity, classes: G.s.party.map((c) => c.cls) }) : null; if (it) { addGear(it); got.push(it.name); }
        await say('', `${m.secret ? 'A hidden chest! ' : ''}You found ${got.length > 1 ? `${got.slice(0, -1).join(', ')} and ${got.at(-1)}` : got[0]}.`); void this.save(); return;
      }
      case 'gather': this.open(t, t.p.key); this.lamps = this.lamps.filter((l) => { const hit = l.x === t.p.x * TS + 8 && l.y === t.p.y * TS + 6; if (hit) l.glow?.destroy(); return !hit; }); addGoods(m.item!); audio.fx('item'); bus.emit('toast', `Picked a ${GOODS[m.item!].name}`); questEvent('item', m.item!); return;
      case 'thicket': await say('', 'The bush is loosely rooted, and someone has pushed through here before. You ease it aside.'); audio.fx('door'); this.open(t, t.p.key); return;
      case 'lock': if (!G.s.goods[m.item!]) { audio.fx('no'); await say('', 'Locked. The keyhole is the size of your thumb.'); return; } takeGoods(m.item!); audio.fx('gate'); this.open(t, t.p.key); await say('', 'The Crypt Key turns with a sound like a sigh.'); return;
      case 'gate': await say('', 'Iron bars, no lock, no handle. Three flame-shaped hollows are carved above it.'); return;
      case 'brazier': {
        if (G.s.flags[m.id!]) return; G.s.flags[m.id!] = true; audio.fx('fire'); t.img!.setFrame('brazier1'); const n = ['b1', 'b2', 'b3'].filter((k) => G.s.flags[k]).length;
        await say('', n < 3 ? `The old coals catch at once, as if they had been waiting. ${3 - n} still ${n === 2 ? 'sits' : 'sit'} cold.` : 'The third fire takes. Somewhere to the north, iron grinds against stone.');
        if (n === 3) { audio.fx('gate'); const g = this.things.find((x) => x.p.mark.kind === 'gate'); if (g) this.open(g, g.p.key); setFlag('gate_open'); if (!settings.reducedMotion) this.cameras.main.shake(500, 0.004); } void this.save(); return;
      }
      case 'waystone': {
        const fresh = !G.s.stones.includes(m.id!); audio.fx('stone'); if (fresh) G.s.stones.push(m.id!);
        for (const c of G.s.party) { const d = derive(c); c.hp = Math.max(c.hp, Math.min(d.maxHp, c.hp + Math.ceil(d.maxHp / 2))); c.mp = Math.max(c.mp, Math.min(d.maxMp, c.mp + Math.ceil(d.maxMp / 2))); }
        this.hud.draw(); void this.save(); await say('', fresh ? 'The runes wake under your hand. You can now travel here from any other waystone, and touching one restores half your health and magic.' : 'Warmth runs up your arm. Half your health and magic return, and your progress is saved.');
        if (G.s.stones.length > 1) openMenu('map', (st) => { if (st === m.id) return; audio.fx('stone'); this.go(st, 'stone'); }); return;
      }
    }
  }
  /** Used by automated play-tests. */
  get debug() { return { me: this.me, foes: this.foes, things: this.things, b: this.b, go: (m: string, a: string) => this.go(m, a), hash, maps: MAPS, busy: this.busy }; }
}
