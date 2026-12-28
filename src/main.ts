import '@fontsource/jacquard-24/latin-400.css';
import './styles.css';
import Phaser from 'phaser';
import { audio } from './game/audio/audio';
import { bus } from './game/core/events';
import { input } from './game/core/input';
import { G, type GameState } from './game/core/state';
import { BattleScene } from './game/scenes/battle';
import { BootScene } from './game/scenes/boot';
import { TitleScene } from './game/scenes/title';
import { WorldScene } from './game/scenes/world';
import { ui } from './game/ui/ui';
import { wipe } from './game/ui/wipe';

/** Render at device resolution (capped at 2x to keep phones cool) so one art pixel is a whole number of screen pixels. */
const dpr = () => Math.min(2, Math.max(1, window.devicePixelRatio || 1));
const size = () => ({ width: Math.max(2, Math.round(innerWidth * dpr())), height: Math.max(2, Math.round(innerHeight * dpr())) });

ui.init(document.querySelector<HTMLElement>('#ui')!);
input.start();
for (const e of ['pointerdown', 'keydown', 'touchend'] as const) addEventListener(e, () => audio.unlock(), { passive: true });
addEventListener('pointerdown', (e) => { input.device = e.pointerType === 'touch' ? 'touch' : 'keys'; }, true);

const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', backgroundColor: '#0e0a14', pixelArt: true, roundPixels: true, banner: false,
  scale: { mode: Phaser.Scale.NONE, ...size(), zoom: 1 / dpr() },
  input: { keyboard: false, gamepad: false }, audio: { noAudio: true }, fps: { target: 60 }, render: { powerPreference: 'high-performance' },
  scene: [BootScene, TitleScene, WorldScene, BattleScene],
});
let timer = 0;
const resize = () => { clearTimeout(timer); timer = window.setTimeout(() => { const s = size(); game.scale.setZoom(1 / dpr()); game.scale.resize(s.width, s.height); }, 60); };
addEventListener('resize', resize); addEventListener('orientationchange', resize);

const start = (s: GameState) => { G.s = s; void wipe('fade', () => { for (const k of ['title', 'battle', 'world']) game.scene.stop(k); ui.clear(); game.scene.start('world', {}); }); };
bus.on('new', start); bus.on('load', start);
bus.on('title', () => { void wipe('fade', () => { for (const k of ['battle', 'world']) game.scene.stop(k); ui.clear(); game.scene.start('title'); }); });
bus.on('fx', (id: string) => audio.fx(id));
bus.on('rest', () => { void wipe('fade', () => new Promise((r) => setTimeout(r, 500))); audio.fx('heal'); });

if ('serviceWorker' in navigator && import.meta.env.PROD && location.protocol === 'https:' || (import.meta.env.PROD && location.hostname === 'localhost')) navigator.serviceWorker?.register('./sw.js').catch(() => { /* offline play is a bonus, the game works without it */ });
if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) Object.assign(window, { game, G, ui, bus });
