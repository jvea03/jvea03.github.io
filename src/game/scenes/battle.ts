import Phaser from 'phaser';
import { audio } from '../audio/audio';
import { gainXp, type LevelUp } from '../classes/character';
import { Battle, type Ev, type Unit } from '../combat/battle';
import { bus } from '../core/events';
import { settings } from '../core/settings';
import { G } from '../core/state';
import { ENEMIES, GEAR, STATUS } from '../data';
import { charSheet } from '../entities/textures';
import { rollLoot, tierFor, type Item } from '../equipment/items';
import { addGear, addGoods } from '../inventory/inventory';
import { questEvent } from '../quests/quests';
import { BattleUI, evText } from '../ui/battle-ui';
import { victory } from '../ui/victory';

export type BattleResult = 'win' | 'lose' | 'fled';
interface View { u: Unit; s: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Image; weapon?: Phaser.GameObjects.Image; x: number; y: number; idle?: Phaser.Tweens.Tween }
const ELEMENT_COLOR: Record<string, number> = { fire: 0xff8a3c, ice: 0x9fe4ff, lightning: 0xffe870, water: 0x5aa8f0, earth: 0xb8844a, wind: 0xb8f0c0, light: 0xfff6c0, dark: 0x9a5ac8 };

/** Side-view battle stage. Asks the rules engine what happened, then acts it out. */
export class BattleScene extends Phaser.Scene {
  private b!: Battle; private hud!: BattleUI; private views = new Map<Unit, View>(); private bg: Phaser.GameObjects.Image[] = []; private floor!: Phaser.GameObjects.Rectangle; private cursor!: Phaser.GameObjects.Image; private z = 3; private cfg!: { foes: string[]; bg: string; boss: boolean; done: (r: BattleResult) => void }; private alive = true;
  constructor() { super('battle'); }
  init(d: BattleScene['cfg']) { this.cfg = d; }
  create() {
    this.alive = true; this.views = new Map(); this.b = new Battle(G.s.party, this.cfg.foes, G.s.difficulty);
    this.floor = this.add.rectangle(0, 0, 10, 10, { forest: 0x1f4148, crypt: 0x262a40, sanctum: 0x281b32 }[this.cfg.bg] ?? 0x1a1220).setOrigin(0).setDepth(-20); this.bg = [0, -1, 1].map((i) => this.add.image(0, 0, `bg-${this.cfg.bg}`).setOrigin(0.5, 0).setDepth(-10).setFlipX(i !== 0)); // mirrored copies fill wide windows
    this.cursor = this.add.image(0, 0, 'objects', 'cursor').setDepth(900).setVisible(false); this.tweens.add({ targets: this.cursor, alpha: 0.55, duration: 300, yoyo: true, repeat: -1 });
    this.hud = new BattleUI(this.b); this.hud.onTarget = (u) => this.point(u);
    for (const u of this.b.units) this.addView(u);
    this.layout(); this.scale.on('resize', this.layout, this);
    if (this.cfg.bg !== 'forest' && !settings.reducedMotion) this.add.particles(0, 0, 'objects', { frame: 'pixel', x: { min: 0, max: 420 }, y: { min: 20, max: 200 }, lifespan: 5000, speedY: { min: -8, max: -2 }, alpha: { values: [0, 0.7, 0] }, tint: this.cfg.bg === 'sanctum' ? 0xff86b0 : 0xffc648, frequency: 240 }).setDepth(-5);
    this.events.once('shutdown', () => { this.alive = false; this.scale.off('resize', this.layout, this); this.hud.destroy(); });
    void this.run();
  }
  private addView(u: Unit) {
    const party = u.side === 'party', s = party ? this.add.sprite(0, 0, charSheet(this, u.char!), 'left0') : this.add.sprite(0, 0, 'monsters', u.def!.sprite); s.setOrigin(0.5, 1).setInteractive(); s.on('pointerdown', () => this.hud.tap(u));
    const v: View = { u, s, shadow: this.add.image(0, 0, 'objects', 'shadow'), x: 0, y: 0 }; v.shadow.setScale(party ? 1.1 : s.width / 20, party ? 1 : Math.min(2.4, s.width / 26));
    if (party) { const w = u.char!.gear.weapon; if (w) v.weapon = this.add.image(0, 0, 'icons', GEAR[w.base].icon).setOrigin(0.15, 0.85); if (u.hp <= 0) this.lie(v); }
    else v.idle = this.tweens.add({ targets: s, scaleY: u.def!.boss ? 1.02 : 1.05, duration: u.def!.boss ? 1500 : 560 + Math.random() * 240, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.views.set(u, v); return v;
  }
  /** Places everyone for the current window size. The zoom is a whole number so pixels stay square. */
  private layout() {
    const W = this.scale.width, H = this.scale.height, css = W / innerWidth, panel = this.hud.panel.getBoundingClientRect().height * css || H * 0.35, top = 34 * css, boss = this.cfg.boss;
    const sh0 = H - panel, z = (this.z = Math.max(1, Math.floor(Math.min(W / 194, (sh0 - top * 0.4) / (boss ? 138 : innerHeight < 480 ? 90 : 122))))), w = W / z, sh = sh0 / z, cam = this.cameras.main; cam.setOrigin(0, 0).setZoom(z);
    const hor = Math.round(sh * (sh > 200 ? 0.5 : 0.44)); this.bg.forEach((b, i) => b.setPosition(Math.round(w / 2) + [0, -480, 480][i], hor - 118)); this.floor.setPosition(0, hor).setSize(w, H / z - hor + 2); cam.setBackgroundColor({ forest: '#183a46', crypt: '#12111f', sanctum: '#1a0f22' }[this.cfg.bg] ?? '#12111f');
    const span = Math.min(w, 340), x0 = (w - span) / 2, room = sh - hor - 6, foes = this.b.foes, party = this.b.party, bossW = boss ? 58 : 0;
    foes.forEach((u, i) => { const v = this.views.get(u)!; if (u.def!.boss) { v.x = x0 + Math.max(58, span * 0.26); v.y = hor + room * 0.62; } else { const n = foes.length - (boss ? 1 : 0), j = boss ? i - 1 : i; v.x = x0 + span * (n === 1 ? 0.26 : 0.17 + (j % 2) * 0.2) + (boss ? bossW + 6 : 0); v.y = hor + (boss ? room * 0.98 : room * (n === 1 ? 0.6 : 0.3 + (j / Math.max(1, n - 1)) * 0.64)); } });
    party.forEach((u, i) => { const v = this.views.get(u)!; v.x = x0 + span * 0.72 + i * Math.min(9, span * 0.028) + (u.row === 'back' ? 14 : 0); v.y = hor + 10 + (room - 12) * (party.length === 1 ? 0.55 : i / (party.length - 1)); });
    for (const v of this.views.values()) this.rest(v); this.point(null);
  }
  private rest(v: View) { const X = Math.round(v.x), Y = Math.round(v.y); v.s.setPosition(X, Y).setDepth(Y); v.shadow.setPosition(X, Y - 1).setDepth(Y - 1); v.weapon?.setPosition(X - 5, Y - 6).setDepth(Y + 0.1).setAngle(-60).setFlipX(false).setVisible(v.u.hp > 0); }
  private point(u: Unit | null) { const v = u && this.views.get(u); this.cursor.setVisible(!!v); if (v) this.cursor.setPosition(v.x - v.s.width / 2 - 8, v.y - v.s.height / 2); }
  private lie(v: View) { v.s.setAngle(90).setFrame('hurt').setOrigin(0.5, 0.75); v.weapon?.setVisible(false); }
  private stand(v: View) { v.s.setAngle(0).setFrame('left0').setOrigin(0.5, 1); v.weapon?.setVisible(true); }
  private get speed() { return G.s.auto ? 0.6 : 1; }
  private nap(ms: number) { return new Promise<void>((r) => { this.time.delayedCall(ms * this.speed, r); }); }
  private tween(targets: object, o: object, ms: number, ease = 'Quad.out') { return new Promise<void>((r) => { this.tweens.add({ targets, ...o, duration: ms * this.speed, ease, onComplete: () => r() }); }); }

  // ---- main loop ----
  private async run() {
    await this.nap(350); this.hud.say(this.b.foes.length > 1 ? `${this.b.foes.length} enemies attack!` : `${this.b.foes[0].name} appears!`); await this.nap(800);
    while (this.alive) {
      const { unit, events } = this.b.next(); await this.play(events); if (!this.alive) return;
      if (!unit) break;
      this.hud.refresh(unit); const v = this.views.get(unit)!; let ev: Ev[];
      if (unit.side === 'foe') { await this.nap(160); ev = this.b.foeTurn(unit); }
      else {
        await this.tween([v.s, v.shadow, v.weapon].filter(Boolean), { x: '-=10' }, 110);
        let act; if (G.s.auto) { await this.nap(140); act = this.b.autoAction(unit, G.s.goods); } else { let cut = false; const auto = new Promise<null>((r) => { this.hud.onAuto = () => { if (G.s.auto) { cut = true; r(null); } }; }); act = await Promise.race([this.hud.ask(unit), auto]); if (cut || !act) { this.hud.wait(); act = this.b.autoAction(unit, G.s.goods); } this.hud.onAuto = () => {}; }
        if (G.s.auto && act.type === 'item') { G.s.goods[act.id]--; if (!G.s.goods[act.id]) delete G.s.goods[act.id]; }
        ev = this.b.act(unit, act);
      }
      if (!this.alive) return; await this.play(ev); if (!this.alive) return; if (unit.hp > 0) { this.rest(v); if (unit.side === 'party') this.stand(v); } this.hud.refresh();
    }
    await this.finish();
  }
  private async finish() {
    const r = this.b.result ?? 'fled'; this.hud.say(''); this.b.settle();
    if (r === 'win') {
      audio.play('victory'); for (const v of this.views.values()) if (v.u.side === 'party') { this.stand(v); v.weapon?.setVisible(false); v.s.setFrame('cheer'); if (!settings.reducedMotion) this.tweens.add({ targets: v.s, y: v.y - 5, duration: 220, yoyo: true, repeat: 3, ease: 'Quad.out' }); }
      await this.nap(700); const w = this.b.rewards(), classes = G.s.party.map((c) => c.cls), luck = Math.max(...this.b.party.map((u) => u.crit)), items: Item[] = [], goods: string[] = [];
      for (const f of this.b.foes) { const d = f.def!; G.s.kills[f.key] = (G.s.kills[f.key] ?? 0) + 1; questEvent('kill', f.key); if (Math.random() < d.loot * (1 + luck / 150)) items.push(rollLoot(tierFor(d.level), { luck, min: d.minRarity, classes })); for (const [g, p] of Object.entries(d.drops)) if (Math.random() < p) goods.push(g); }
      items.forEach(addGear); goods.forEach((g) => addGoods(g)); G.s.gold += w.gold; const ups = G.s.party.map((c) => gainXp(c, w.xp)).filter((x): x is LevelUp => !!x);
      await victory({ xp: w.xp, gold: w.gold, items, goods, ups, party: G.s.party }); bus.emit('look', '');
    } else if (r === 'lose') { audio.stop(); this.hud.say('The party has fallen…'); await this.nap(1500); }
    this.cfg.done(r);
  }

  // ---- acting out events ----
  private at(u: Unit, dy = 0.5): [number, number] { const v = this.views.get(u)!; return [v.s.x, v.y - v.s.height * dy]; }
  private css([x, y]: [number, number]): [number, number] { const k = (this.z * innerWidth) / this.scale.width; return [x * k, y * k]; }
  private async play(ev: Ev[]) {
    let actor: Unit | null = null;
    for (let i = 0; i < ev.length && this.alive; i++) {
      const e = ev[i], t = evText(e); if (t) this.hud.say(t);
      switch (e.t) {
        case 'msg': await this.nap(850); break;
        case 'act': actor = e.unit; if (e.kind === 'attack') this.hud.say(''); await this.perform(e.unit, e.fx, e.kind, e.targets); break;
        case 'hit': { const v = this.views.get(e.unit)!, p = this.css(this.at(e.unit, 0.75)); if (e.dot) audio.fx('poison'); this.hud.number(p[0], p[1], e.amount ? String(e.amount) : 'Absorbed', `${e.unit.side}${e.crit ? ' crit' : ''}${e.dot ? ' dot' : ''}`); if (e.crit) audio.fx('crit'); if (e.weak) this.hud.number(p[0], p[1] - 24, 'Weak!', 'tag weak'); else if (e.resist) this.hud.number(p[0], p[1] - 24, 'Resist', 'tag'); if (e.crit) this.hud.number(p[0], p[1] + 20, 'Critical', 'tag weak'); this.flinch(v, !!e.crit); this.hud.refresh(actor ?? undefined); await this.nap(ev[i + 1]?.t === 'hit' && !e.dot ? 130 : 340); break; }
        case 'heal': { const p = this.css(this.at(e.unit, 0.75)); if (e.amount > 0) this.hud.number(p[0], p[1], `+${e.amount}${e.mp ? ' MP' : ''}`, e.mp ? 'mp' : 'heal'); this.hud.refresh(actor ?? undefined); await this.nap(260); break; }
        case 'miss': { const p = this.css(this.at(e.unit, 0.7)); audio.fx('miss'); this.hud.number(p[0], p[1], 'Miss', 'tag'); const v = this.views.get(e.unit)!; await this.tween(v.s, { x: v.x + (e.unit.side === 'party' ? 8 : -8), yoyo: true }, 110); break; }
        case 'status': { const v = this.views.get(e.unit)!, p = this.css(this.at(e.unit, 1)); if (e.resisted) this.hud.number(p[0], p[1], 'Immune', 'tag'); else if (e.on) { this.hud.number(p[0], p[1], STATUS[e.id].name, 'tag'); } this.tint(v); this.hud.refresh(actor ?? undefined); if (e.on) await this.nap(240); break; }
        case 'ko': await this.fall(this.views.get(e.unit)!); break;
        case 'revive': this.stand(this.views.get(e.unit)!); break;
        case 'summon': { const v = this.addView(e.unit); this.layout(); v.s.setAlpha(0); audio.fx('dark'); await this.tween(v.s, { alpha: 1 }, 500); break; }
        case 'fled': this.hud.say('You slip away!'); audio.fx('flee'); await Promise.all([...this.views.values()].filter((v) => v.u.side === 'party' && v.u.hp > 0).map((v) => { v.s.setFlipX(true); v.weapon?.setVisible(false); return this.tween([v.s, v.shadow], { x: '+=90', alpha: 0 }, 480, 'Quad.in'); })); break;
      }
    }
  }
  private tint(v: View) { const c = ['frozen', 'poison', 'burn', 'rage', 'bark', 'charge', 'sleep'].find((s) => v.u.status.has(s as never)); if (c) v.s.setTint(Phaser.Display.Color.HexStringToColor(STATUS[c as 'poison'].color).lighten(35).color); else v.s.clearTint(); }
  private flinch(v: View, hard: boolean) {
    v.s.setTintFill(0xffffff); this.time.delayedCall(70, () => { if (v.s.active) this.tint(v); }); if (v.u.side === 'party' && v.u.hp > 0) { v.s.setFrame('hurt'); this.time.delayedCall(260, () => { if (v.s.active && v.u.hp > 0) v.s.setFrame('left0'); }); }
    if (!settings.reducedMotion) { this.tweens.add({ targets: v.s, x: v.x + (v.u.side === 'party' ? 5 : -5), duration: 50, yoyo: true, repeat: 1 }); if (hard) this.cameras.main.shake(140, 0.005); }
  }
  private async fall(v: View) {
    audio.fx('ko'); v.idle?.stop(); v.s.clearTint(); if (v.u.side === 'party') { this.lie(v); await this.nap(300); return; }
    this.burst(v.s.x, v.y - v.s.height / 2, 0xc8a0e0, v.u.def!.boss ? 60 : 16, v.s.width / 2);
    if (v.u.def!.boss) { audio.fx('burst'); if (!settings.reducedMotion) this.cameras.main.shake(900, 0.008); await this.tween(v.s, { alpha: 0, y: v.y + 14 }, 1500); } else await this.tween(v.s, { alpha: 0, scaleX: 0.7, scaleY: 0.4 }, 300); v.shadow.setVisible(false); v.s.disableInteractive();
  }
  private burst(x: number, y: number, tint: number, n = 10, r = 8, frame = 'dot') { const p = this.add.particles(x, y, 'objects', { frame, speed: { min: 20, max: 80 }, lifespan: { min: 250, max: 600 }, scale: { start: 1, end: 0.2 }, alpha: { start: 1, end: 0 }, tint, emitting: false, emitZone: { type: 'random', source: new Phaser.Geom.Circle(0, 0, r) } as never }).setDepth(800); p.explode(settings.reducedMotion ? Math.ceil(n / 3) : n); this.time.delayedCall(800, () => p.destroy()); }
  private puff(frame: string, x: number, y: number, o: { tint?: number; scale?: number; angle?: number; flip?: boolean; add?: boolean } = {}) { const i = this.add.image(x, y, 'objects', frame).setDepth(850).setScale(o.scale ?? 1).setAngle(o.angle ?? 0).setFlipX(!!o.flip); if (o.tint) i.setTint(o.tint); if (o.add) i.setBlendMode('ADD'); return i; }

  /** The attacker's motion followed by the effect on each target. */
  private async perform(u: Unit, fx: string, kind: string, ts: Unit[]) {
    const v = this.views.get(u)!, party = u.side === 'party', melee = ['slash', 'stab', 'bash', 'thorn'].includes(fx) && kind !== 'magic', parts = [v.s, v.shadow, v.weapon].filter(Boolean);
    if (fx === 'guard') { audio.fx('guard'); this.ring(u, 0x7ab8ff); await this.nap(300); return; }
    if (party) {
      if (melee && !u.ranged) { const [tx] = this.at(ts[0]), dist = Math.max(20, (v.s.x - tx) * 0.45); v.s.setFrame('left1'); await this.tween(parts, { x: `-=${dist}` }, 150, 'Quad.in'); v.s.setFrame('cast'); if (v.weapon) { v.weapon.setPosition(v.s.x - 8, v.y - 9).setAngle(25); this.tweens.add({ targets: v.weapon, angle: -125, duration: 150 * this.speed, ease: 'Quad.out' }); } }
      else { v.s.setFrame('cast'); if (v.weapon) v.weapon.setPosition(v.s.x - 9, v.y - 9).setAngle(-40); if (kind === 'magic') { this.ring(u, 0xb8a0ff); await this.nap(260); } }
    } else if (melee) await this.tween(parts, { x: `+=${u.def!.boss ? 10 : 24}` }, 140, 'Quad.in'); else { this.ring(u, 0x9a5ac8); await this.nap(240); }
    await this.effect(fx, ts, !party);
    if (party) { v.s.setFrame('left0'); void this.tween(parts, { x: v.x }, 170); if (v.weapon) this.tweens.add({ targets: v.weapon, angle: -60, x: v.x - 5, y: v.y - 6, duration: 170 }); } else if (melee) void this.tween(parts, { x: v.x }, 180);
  }
  private ring(u: Unit, tint: number) { const v = this.views.get(u)!, r = this.puff('ring', v.s.x, v.y - 2, { tint, add: true, scale: 0.4 }).setDepth(v.y - 0.5); void this.tween(r, { scale: Math.max(1, v.s.width / 40), alpha: 0 }, 480).then(() => r.destroy()); }
  private async effect(fx: string, ts: Unit[], foe: boolean) {
    audio.fx(fx); const calm = settings.reducedMotion, shake = (n: number, ms: number) => { if (!calm) this.cameras.main.shake(ms, n); }, w = this.scale.width / this.z;
    const each = (f: (x: number, y: number, v: View, i: number) => Promise<void>) => Promise.all(ts.map(async (t, i) => { const [x, y] = this.at(t); await this.nap(i * 60); await f(x, y, this.views.get(t)!, i); }));
    switch (fx) {
      case 'slash': case 'stab': await each(async (x, y) => { const s = this.puff('slash', x, y, { scale: fx === 'stab' ? 0.7 : 1, flip: foe, angle: fx === 'stab' ? 30 : 0 }).setAlpha(0.95); this.burst(x, y, 0xffffff, 6); await this.tween(s, { alpha: 0, scale: 1.25 }, 170); s.destroy(); }); break;
      case 'bash': shake(0.004, 130); await each(async (x, y) => { this.burst(x, y, 0xffe0a0, 12); const s = this.puff('spark', x, y, { scale: 1.5 }); await this.tween(s, { scale: 5, alpha: 0 }, 180); s.destroy(); }); break;
      case 'thorn': shake(0.004, 300); await each(async (x, _y, v) => { const s = this.puff('roots', x, v.y + 14, { scale: 1.2 }).setOrigin(0.5, 1).setScale(1.2, 0.1); await this.tween(s, { scaleY: 1.6, y: v.y + 2 }, 190); await this.tween(s, { alpha: 0 }, 160); s.destroy(); }); break;
      case 'fire': await each(async (x, _y, v) => { const fl = [-9, 0, 9, -4, 5].map((d, i) => this.puff('flame', x + d, v.y - 4 - i * 3, { add: true }).setOrigin(0.5, 1).setScale(0.4)); this.burst(x, v.y - 14, ELEMENT_COLOR.fire, 16); await Promise.all(fl.map((f, i) => this.tween(f, { scale: 1.7, alpha: 0, y: f.y - 16 }, 330 + i * 40))); fl.forEach((f) => f.destroy()); }); break;
      case 'ice': await each(async (x, y, v) => { const sh = [-10, 0, 10].map((d, i) => this.puff('shard', x + d - (foe ? -26 : 26) * -1, y - 44 - i * 6, { angle: foe ? -30 : 30 })); await Promise.all(sh.map((s, i) => this.tween(s, { x: x + (i - 1) * 7, y: v.y - 8 }, 210 + i * 45, 'Quad.in'))); this.burst(x, v.y - 10, ELEMENT_COLOR.ice, 18); sh.forEach((s) => s.destroy()); }); break;
      case 'bolt': if (!calm) this.cameras.main.flash(120, 255, 255, 210); await each(async (x, _y, v) => { for (let i = 0; i < 2; i++) { const s = this.puff('bolt', x, v.y, { add: true, flip: !!i }).setOrigin(0.5, 1); await this.tween(s, { alpha: 0 }, 150); s.destroy(); } this.burst(x, v.y - 6, ELEMENT_COLOR.lightning, 14); }); break;
      case 'meteor': await Promise.all(ts.concat(ts.length < 3 ? ts : []).map(async (t, i) => { await this.nap(i * 130); const [x] = this.at(t), v = this.views.get(t)!, X = x + (i % 2 ? 8 : -6), m = this.puff('meteor', X + 90, v.y - 170, {}); await this.tween(m, { x: X, y: v.y - 8, angle: 200 }, 430, 'Quad.in'); m.destroy(); shake(0.01, 220); this.burst(X, v.y - 8, ELEMENT_COLOR.fire, 26, 14); })); break;
      case 'holy': await each(async (x, y, v) => { const b = this.add.rectangle(x, v.y, 26, 200, 0xfff6c0, 0.75).setOrigin(0.5, 1).setDepth(840).setBlendMode('ADD').setScale(0.1, 1); await this.tween(b, { scaleX: 1 }, 170); this.burst(x, y, 0xfff6c0, 18, 14, 'spark'); await this.tween(b, { scaleX: 0, alpha: 0 }, 240); b.destroy(); }); break;
      case 'heal': await each(async (x, _y, v) => { const g = this.puff('glow', x, v.y - 12, { tint: 0x7cf0a0, add: true, scale: 0.4 }); for (let i = 0; i < 6; i++) { const s = this.puff('spark', x - 10 + Math.random() * 20, v.y - Math.random() * 10, { tint: 0xb8ffc8 }); void this.tween(s, { y: s.y - 26, alpha: 0 }, 420 + i * 50).then(() => s.destroy()); } await this.tween(g, { scale: 1, alpha: 0 }, 420); g.destroy(); }); break;
      case 'buff': await each(async (x, _y, v) => { this.ring(v.u, 0xffc95c); const g = this.puff('glow', x, v.y - 12, { tint: 0xffc95c, add: true, scale: 0.5 }); await this.tween(g, { y: v.y - 34, alpha: 0 }, 380); g.destroy(); }); break;
      case 'dark': case 'poison': case 'smoke': await each(async (x, y) => { const tint = fx === 'dark' ? 0x7a3aa8 : fx === 'poison' ? 0x8ac84a : 0xa8a4b8; await Promise.all([0, 1, 2, 3, 4].map(async (i) => { const s = this.puff('puff', x + Math.cos(i * 1.26) * 10, y + Math.sin(i * 1.26) * 8, { tint, scale: 0.3 }).setAlpha(0.85); await this.tween(s, { scale: 1.3, alpha: 0, y: s.y - 10 }, 340 + i * 50); s.destroy(); })); }); break;
      case 'burst': { if (!calm) this.cameras.main.flash(300, 255, 134, 176); shake(0.014, 600); const b = [...this.views.values()].find((v) => v.u.def?.boss), g = this.puff('glow', b?.s.x ?? w * 0.3, (b?.y ?? 100) - 40, { tint: 0xff86b0, add: true, scale: 1 }); await this.tween(g, { scale: 12, alpha: 0 }, 620); g.destroy(); break; }
    }
  }
  get debug() { return { b: this.b, enemies: ENEMIES }; }
}
