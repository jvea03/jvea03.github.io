# Legends of the Fallen Kingdom

An original 2D pixel-art fantasy RPG that runs in the browser. Built with Phaser 3, TypeScript and Vite, and hosted on GitHub Pages with no backend.

This repository holds the **first playable version: Stage One, The Shattered Seal**. It can be played from the title screen to an ending.

## Commands

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install       # once, after downloading the project
npm run dev       # play while you edit, with instant reload
npm run build     # type-check and create the production files in dist/
npm run preview   # play the production build locally
npm test          # rules, map, save and balance tests
npm run assets    # redraw the images after editing src/game/art
```

## Put it online with GitHub Pages

1. Create an empty repository on GitHub. Any name works, because all paths are relative.
2. In this folder, run these commands with your own user and repository name:

   ```bash
   git init -b main
   git add .
   git commit -m "First playable version"
   git remote add origin https://github.com/YOUR-NAME/YOUR-REPO.git
   git push -u origin main
   ```
3. On GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
4. Open the **Actions** tab. If the first run failed because Pages was not enabled yet, choose **Re-run all jobs**.
5. The game appears at `https://YOUR-NAME.github.io/YOUR-REPO/`. Every later push to `main` tests, builds and publishes it again.

On a free GitHub account the repository has to be public for Pages to work.

## Controls

| | Keyboard | Controller | Touch |
|---|---|---|---|
| Move | WASD or arrows | Left stick or D-pad | On-screen pad |
| Interact, confirm | Enter, Space or E | A / Cross | A button, or tap |
| Cancel, back | Escape or Backspace | B / Circle | Back or × |
| Menu | Escape or M | Start | ≡ button |
| Inventory | I or B | Y / Triangle | Book button |

Keys can be changed in Settings. The mouse works in every menu.

## What is in this version

- Character creation with name, build, skin, hair, hair color, outfit, class and difficulty
- Four classes: Warrior, Wizard, Rogue and Cleric, each with its own stats, gear and seven-node skill tree
- Emberfell village with four interiors, the Whisperwood, the two-part Hollow Crypt and its boss
- Turn-based battles with elements, weaknesses, status effects, critical hits, front and back rows, and optional auto-battle
- Eight enemy types and a boss with three phases, a breakable shell and an attack you can guard or interrupt
- Three recruitable companions, for a party of four
- Levels up to 100, stat points, skill points, ten equipment slots, random loot and four unique legendaries
- Four quests, an equipment shop, an inn with supplies, waystone travel, a key, a fire puzzle and two secrets
- Autosave, three save slots, export and import, checksums, backups and version migration
- Day and night, rain, lighting, a minimap, original synthesised music and sound
- Installable as an app, and playable offline after the first online visit

## Not built yet

These parts of the full design are **not** in the game:

- Classes: Knight, Archer, Paladin, Necromancer, Monk and Battlemage, class trainers and changing class
- Places: Royal Capital, Forgotten Graveyard, Crystal Caverns, Desert Kingdom, Frozen Mountains, Ancient Ruins, Dark Fortress, Dragon's Mountain, Sunken Temple and Final Kingdom. The world map shows only the starting region.
- Crafting, upgrading and enchanting
- Quest boards, class quests, and more than four party members to choose between
- Enemy families: Bandits, Orcs, Elementals, Dragons and Demons, plus secret bosses. The Gilded Slime is a rare encounter, not a boss.
- Mythic items are defined in the data but never drop
- Bows exist only as a planned weapon type
- Controller buttons cannot be remapped (keyboard keys can)

The balance tests play the chapter automatically, using the companion AI. Human testing will find things they cannot. Levels above about 10 are supported by the rules but have no matching content yet.

## Project layout

```
.github/workflows/deploy.yml   test, build and publish on every push to main
public/assets/                 generated images (sprite atlases, tiles, UI)
tools/generate-assets.ts       draws everything in public/assets
tools/sw-template.js           offline cache, filled in during the build
tests/                         automated tests and the playthrough simulator
src/main.ts                    starts the game
src/game/
  data/        JSON: classes, skills, enemies, items, quests and maps
  art/         pixel-art drawing code
  audio/       synthesiser and note data
  classes/     stats, levels and equipping rules
  combat/      battle engine and AI, with no drawing code
  equipment/   item creation and loot
  inventory/   bag, sorting, consumables
  skills/      skill ranks and descriptions
  quests/      quest progress and rewards
  world/       map builder, characters and dialogue
  entities/    walking characters and their textures
  scenes/      boot, title, exploration and battle
  saves/       storage, checksums, migration
  ui/          menus, HUD, dialogue
  core/        input, settings, state, events
```

There are no audio files: music and sound effects are synthesised in the browser from `src/game/audio/tracks.ts`. Hero sprites are drawn at run time so that armor and appearance can change.

## Adding content

- **Enemy:** add it to `data/enemies.json`, draw it in `art/monsters.ts`, run `npm run assets`, then add it to a map's `groups`.
- **Item or skill:** add it to `data/items.json` or `data/skills.json`. A skill also goes into its class's `tree` in `classes.json`.
- **Area:** add rows of text and a `legend` to `data/maps.json`. `npm test` reports anything the player cannot reach.
- **Person:** add an entry to `NPCS` and `TALK` in `world/story.ts`, and a marker on a map.
- **Save format:** raise `SAVE_VERSION` in `core/state.ts` and add a step to `MIGRATIONS` in `saves/saves.ts`, so old saves keep working.

Add `?debug` to the address to expose `game` and `G` in the browser console.

## Credits and licenses

Art, music, story and code were made for this project. [Phaser](https://phaser.io) is MIT licensed. The fonts, Jersey 15 and Jacquard 24, use the SIL Open Font License 1.1, and their license files are in `node_modules/@fontsource` after installing.
