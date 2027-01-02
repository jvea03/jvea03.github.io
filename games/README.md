# Little Guy Arcade

Each game gives up to 30 stars. The arcade reads the games' saves, adds the stars up and posts the total to the global leaderboards.

## Turn the leaderboards on

1. Create a Firebase project for the arcade at https://console.firebase.google.com (free Spark plan, no Analytics).
2. Authentication > Sign-in method: enable Anonymous.
3. Firestore Database: create it in production mode, paste `firestore.rules` into Rules and publish.
4. Project settings > Your apps: add a Web app and copy its `projectId` and `apiKey` into `config.js`.

## Turn accounts on

1. Authentication > Sign-in method: enable Email/Password (leave "Email link" off).
2. Firestore Database > Rules: paste `firestore.rules` and publish.

Players pick a username and a password, and may add an email. Firebase logs in with an email, so without one `arcade.js` turns the username into `username@players.little-guy-arcade.invalid`, an address that cannot exist, and a forgotten password cannot be reset. With one, the player logs in with the email, the username is kept as the account's display name, and "Forgot password?" sends Firebase's reset link. An account without one can add it later with "Add an email": Firebase sends a link to that address, and the email becomes the login once the player opens it. Change that message under Authentication > Templates.

 You can delete an account under Authentication > Users, and its documents, named after its User UID, under Firestore's `players`, `accounts` and `saves`.

An account carries stars and saved games. The public `players` document holds the player name and ranked stars. Each game’s public stars live in `players/<uid>/scores/<id>`, so a leaderboard can be listed per game. The private `accounts/<uid>/games/<id>` document holds that game’s stars and save version. `saves/<uid>/games/<id>` holds the saves. Older accounts still have stars in the `g` and `v` maps; the arcade copies those into the per-game documents on sign-in and then marks the account migrated. Until that happens it still reads the old maps.

- Saves sync when the arcade page opens or the player comes back to it, not while a game is open. A game opened from a direct link uses whatever this browser has.
- `keep` in `games.js` says where a game's save is, and `saves.js` packs it and puts it back. Sound and graphics settings kept under their own key stay on each device.
- If a game changed on one side only, that side wins. If it changed on both, or has fewer stars here than last time, the player picks one. A missing save is never treated as a deletion.
- Playing the same game in two open tabs or devices at once can still replace newer progress, as the game itself writes over its save.
- A save over 700 KB stays on its device.

## Add a game

1. Host it on jvea03.github.io, so the arcade can read its save.
2. Put a 4:3 picture (1200x900, `.webp`, one big character, no text) in `games/art/`. If the cover art changed, run `python3 games/tools/build-images.py` to refresh `art/w400` and `art/w800`.
3. Add the game to `games/games.json` (id, title, category, description, cover, url, phone, tags, added, status) and add its `stars()` and `keep` to `games/stars.js`.
4. Run `python3 games/tools/build.py` and commit the generated `games.js`, arcade grid, sitemap and landing SEO. Firestore rules accept any well-formed id, so a new game does not need a rules edit.
5. Put `<script src="/games/kit/littleguy.js" defer></script>` on the game page. See `games/kit/README.md`.

A Godot web game keeps its save in the browser's database, not localStorage. Give its entry a `load()` that uses `godotSave`, like Pickle Brawl's.

## How to earn stars, inside each game

The arcade page doesn't explain the stars. Every game does, with a "How to earn stars" button in its settings or pause menu:

1. Put `<script src="/games/info.js" defer></script>` in the `<head>` of the game's page. Do it in the game's source too, or the next update removes it.
2. Add the game's folder to `WHERE` at the top of `info.js`, with the menu the button goes in.

The words come from `earn` and `how` in `games.js`. Boot Brawl, Clobberball, Launch Legends, Pickle Brawl, After Hours, The Hollow Below and Legends of the Fallen Kingdom draw their own menus on a canvas, so they get a small round button in a corner instead.

## Front page sections

- **Featured game of the day:** chosen from the date, using live games only.
- **Continue playing:** the games this browser opened recently. It works signed out.
- **Most played this week:** uses the weekly play count.
- **Search:** title, category and tags. Press `/` to focus the box.
- **New:** the four newest games by `added`, leaving out the featured one.
- **Categories:** every game sits in the section named by its `cat` in `games.js`. `CATS` holds the section names and their order: Action, Adventure, Jump and run, Racing, Sports, Fighting, Arcade, Puzzle and strategy, Word games, Learning. A game without one goes under More games. The first paint of `index.html` lists the same sections, so keep that markup in step when a `cat` changes.
- **Most popular:** the four most played games. Plays are counted in the database, so this stays hidden until the leaderboards are on and four games have been played.

## App Check, API keys and alerts

These steps are in the Firebase and Google Cloud consoles. The site keeps working if they are left undone, except that the new rules must be published with the matching deploy.

1. Firestore Database > Rules: paste `games/firestore.rules` and publish. Also create the collection-group index in `firestore.indexes.json` (`scores`: `game` ascending, `stars` descending). Ratings use `ratings/{gameId}/votes/{uid}` and need no extra index for the count query. Weekly play counts live on the existing `plays/{game}` documents. Publish the new rules before or with the site: old play writes that only bump `n` still work, and votes need the new ratings match. Prefer publishing the new rules first, then the site. Do not deploy rules from CI; the owner deploys after merge. App Check tokens are attached by `games/appcheck.js`. Leave enforcement off until Auth and Firestore metrics show the tokens arriving.
2. App Check is registered with the reCAPTCHA Enterprise provider (Google Cloud Fraud Defense). The site key and app id are already in `games/config.js`. If a token cannot be fetched, requests still go out without it, because enforcement is off.
3. After App Check metrics look good, turn on enforcement for Authentication and Cloud Firestore.
4. Google Cloud > APIs & Services > Credentials: restrict the browser API key to `jvea03.github.io/*` and the Identity Toolkit, Token Service, Firestore, App Check and reCAPTCHA Enterprise APIs.
5. Set a budget and usage alerts on the Firebase / Google Cloud project so a burst of writes is noticed.

## Limits

Play counts are open to anyone, so they can be pushed up on purpose. Treat them as a guide.


Saves live in the player's browser, so a determined player can edit them. The rules cap every game at 30 stars, but cannot prove a win.

The old account maps still cap at 80 ids, and only for games that already existed when this format shipped. New games use per-game documents and are not limited by that cap.

## Teacher Pack

The arcade stays free. A paid Teacher Pack unlocks classroom tools in the learning games and in The Last Wordsmith. Free play does not change unless a teacher starts a class session.

1. Paste `games/firestore.rules` into Firestore Rules and publish. The new `entitlements/{uid}` match lets a signed-in teacher read only their own pack, and denies every client write.
2. Teachers log in at `/games/teachers.html`. One pack unlocks every included game.
3. Until payments exist, grant a pack by hand: see `games/tools/grant-teacher-pack.md`.
4. Checkout is stubbed in `games/teacher-pack.js`. Paste a payment link into `checkoutUrl` when you have one. Leave `priceLabel` as the placeholder until you choose a price.
5. Local testing: open a page on localhost with `?teacherMock=1`. That mock never runs on the live site.

Included games: Team Oliver's Classroom Adventure, Cheese Moon Rocket, and The Last Wordsmith. Team Oliver and Cheese Moon Rocket are published from their own repositories. After changing those games, copy the same teacher files there.

## Update Windup Showdown

Its source is the `windup-showdown` folder of the private `browser-games` repository. Copy `index.html`, `toys.js` and `game.js` over `windup-showdown/`. `games.js` reads `w` in its save key `windup-showdown-1`.

## Update Lantern Legends

Its source is the `lantern-legends` folder of the private `browser-games` repository. Copy `index.html`, `art.js`, `data.js` and `game.js` over `lantern-legends/`. `games.js` reads the cleared stages, `st`, in its save key `lantern-legends-1`.

## Update Legends of the Fallen Kingdom

Made by SQuintero760. Its source is the `SQuintero760-LegendsoftheFallenKingdom-StageOne` branch (pull request 20). `legends-of-the-fallen-kingdom/` holds the built game, not the source: in the source folder run `npm ci`, `npm test` and `npm run build`, then replace everything except `LICENSES.txt` with the contents of `dist/`. `games.js` reads the finished quests and the party from its save slots, in the browser database `lofk`.

## Update Launch Legends

Made by SQuintero760 with Godot (pull request 22). The browser version's source is the `launch-legends` folder of the private `browser-games` repository. Run `web/build.sh` there and replace `launch-legends/` with what it puts in `builds/web/`. The engine is stored compressed as `index.wasm.gz.bin` and the page unpacks it. `games.js` counts the medals in its save file, `Launch Legends/save.json`, in the browser's database.

## Update After Hours

Made by SQuintero760 with Godot (pull request 31). `after-hours/` holds the built game, not the source. `games.js` reads the quests (`midnight` is the story) from its four save files, `After Hours/save_auto.json` and `save_1.json` to `save_3.json`, in the browser's database, and uses the best one.

## Update The Hollow Below

Made by SQuintero760 with Godot (pull request 43). `the-hollow-below/` holds the built game, not the source. `games.js` reads the story `flags` and the papers found, `journal`, from its save files, `The Hollow Below/save_0.json` and up, in the browser's database, and uses the best one. `scary: true` in `games.js` gives a game a Scary badge and keeps the random game button from picking it.

## Update Haymaker Hall

Its source is the `haymaker-hall` folder of the private `browser-games` repository. After changing an opponent, run `node haymaker-hall/tools/check.js` there. Copy `index.html`, `sim.js`, `art.js`, `view.js` and `game.js` over `haymaker-hall/`, and raise the `?v=` numbers in `index.html`. `games.js` reads the stars for each fight, `st`, in its save key `haymaker-hall-1`.

## Update Gumboot Commandos

Its source is the `gumboot-commandos` folder of the private `browser-games` repository. After changing a mission or a boss, run `node gumboot-commandos/tools/check.js` there. Copy `index.html` and the eight `.js` files over `gumboot-commandos/`, and raise the `?v=` numbers in `index.html`. `games.js` reads the stars of each mission, `st`, in its save key `gumboot-commandos-1`.

## Update Hunt and Peck

Its source is the `hunt-and-peck` folder of the private `browser-games` repository. After changing words, levels or rules, run `node hunt-and-peck/tools/check.js` there. Copy the five `.js` files over `hunt-and-peck/`, carry changes to `index.html` across by hand (the page here has extra search tags and an about section), and raise the `?v=` numbers. `games.js` reads the stars of each level, `st`, in its save key `hunt-and-peck-1`. A player's own word list, `hunt-and-peck-words`, is left out of `keep` on purpose, so it never leaves the device.

## Update Cupcake Junction

Its source is the `cupcake-junction` folder here. `js/data.js` holds the towns, recipes and story, and `js/sim.js` the rules. After changing either, run `node cupcake-junction/tools/check.js` (a few seconds): bots work the baking line and play the whole story. The art is pixel art made in code: `js/shapes.js` has the smooth drawings and `js/art.js` cuts them down to dots and paints the towns, map and menu frames. `tools/cover.html` draws the cover. Raise the `?v=` numbers in `index.html` after a change. `games.js` reads the recipes ever baked, `b`, and the chapters finished, `c`, in its save key `cupcake-junction-1`. Both outlast a new game.

## Update The Big Squeeze

Its source is the `the-big-squeeze` folder of the private `browser-games` repository. After changing prices, jobs, weapons or enemies, run `node the-big-squeeze/tools/check.js` there. Copy the five `.js` files over `the-big-squeeze/`, carry changes to `index.html` across by hand (the page here has extra search tags, an arcade link and an about section), and raise the `?v=` numbers. `games.js` reads the hideouts taken, `won`, and the workers hired, `crew`, in its save key `the-big-squeeze-2`.

## Update Hotel Nope

Its source is the `hotel-nope` folder of the private `browser-games` repository. Copy `index.html`, `sim.js`, `view.js` and `game.js` over `hotel-nope/`. `games.js` reads `s` (rooms finished) in its save key `hotel-nope-1`.

## Update Kettle Corps

Its source is the `kettle-corps` folder of the private `browser-games` repository. Copy `index.html`, `sim.js`, `models.js`, `view.js` and `game.js` over `kettle-corps/`, and raise the `?v=` numbers in `index.html`. `games.js` reads the battle stars, `st`, in its save key `kettle-corps-1`.

## Update Thunder Tugs

Its source is the `thunder-tugs` folder of the private `browser-games` repository. Copy `index.html`, `sim.js`, `models.js`, `view.js` and `game.js` over `thunder-tugs/`, and raise the `?v=` numbers in `index.html`. `games.js` reads the battle stars, `st`, in its save key `thunder-tugs-1`.

## Update Bearhelm

Its source is the `bearhelm` folder of the private `browser-games` repository. Copy `index.html`, `sim.js`, `models.js`, `view.js` and `game.js` over `bearhelm/`, and raise the `?v=` numbers in `index.html`. `games.js` reads the battle stars, `st`, in its save key `scarecrow-skirmish-1`, which keeps the game's first name so nobody loses their stars. The `scarecrow-skirmish` folder only sends old links to `/bearhelm/`.

## Update Gnarly Gnomes

Its source is the `gnarly-gnomes` folder of the private `browser-games` repository. Copy `index.html`, `sim.js`, `models.js`, `view.js` and `game.js` over `gnarly-gnomes/`, and raise the `?v=` numbers in `index.html`. `games.js` reads the goals done in each park, `g`, in its save key `gnarly-gnomes-1`.

## Update Drive-In Doomsday

Its source is the `drive-in-doomsday` folder of the private `browser-games` repository. Copy `index.html`, `sim.js`, `models.js`, `monsters.js`, `view.js` and `game.js` over `drive-in-doomsday/`, and raise the `?v=` numbers in `index.html`. `games.js` reads the goals done in each film, `g`, in its save key `drive-in-doomsday-1`.

## Update Capes of Comet Bay

Its source is the `capes-of-comet-bay` folder of the private `browser-games` repository. After changing its rules, run `node capes-of-comet-bay/tools/check.js` there: a bot plays every job, race and boss as every hero. Copy `index.html`, `sim.js`, `models.js`, `view.js` and `game.js` over `capes-of-comet-bay/`, and raise the `?v=` numbers in `index.html`. `games.js` works the stars out from its save key `capes-of-comet-bay-1`. The gold times for races and the star times for bosses are written in both `sim.js` and `games.js`, so change them together.

## Update Holdout Highway

Its source is the `holdout-highway` folder of the private `browser-games` repository. Copy `index.html`, `sim.js`, `fx.js`, `models.js`, `view.js` and `game.js` over `holdout-highway/`. `games.js` reads `s` (stages cleared) in its save key `holdout-highway-1`.

## Update Grudgewood

Its source is the `grudgewood` folder of the private `browser-games` repository. Copy `index.html`, `sim.js`, `view.js` and `game.js` over `grudgewood/`. `games.js` reads `s` (sections finished) and `a` (golden acorns) in its save key `grudgewood-1`.

## Update Ember Camp

Its source is the `ember-camp` folder of the private `browser-games` repository. Copy `index.html`, `models.js`, `look.js` and `game.js` over `ember-camp/`. `games.js` reads `n` (nights), `c` (campers) and `win` in its save key `ember-camp-1`.

## Update Wacky Derby

Its source is the separate `wacky-derby` project. Copy its committed files over `wacky-derby/`, then hide the "In the stands" section (`<section hidden>`): live players only show up in the Claude version. Its save key `wacky-derby-1` is what `games.js` reads.

## Update Fern Fixes It From Afar

The whole game is one file, `fern-fixes-it/index.html`. `games.js` reads `lv` (the `stars` and the found acorns, `ac`, for `park`, `harbour` and `farm`) in its save key `fern-afar-1`.
