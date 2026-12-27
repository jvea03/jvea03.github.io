# Little Guy Arcade

Each game gives up to 30 stars. The arcade reads the games' saves, adds the stars up and posts the total to the global leaderboards.

## Turn the leaderboards on

1. Create a Firebase project for the arcade at https://console.firebase.google.com (free Spark plan, no Analytics).
2. Authentication > Sign-in method: enable Anonymous.
3. Firestore Database: create it in production mode, paste `firestore.rules` into Rules and publish.
4. Project settings > Your apps: add a Web app and copy its `projectId` and `apiKey` into `config.js`.

## Add a game

1. Host it on jvea03.github.io, so the arcade can read its save.
2. Put a 4:3 picture (1200x900, `.webp`, one big character, no text) in `games/art/`, name it in `art`, and add an entry to `games.js` with a short `id` and a `stars()` that returns 0 to 30.
3. Add the `id` in three places in `firestore.rules` and publish the rules before the page.

## Limits

Saves live in the player's browser, so a determined player can edit them. The rules cap every game at 30 stars, but cannot prove a win.

## Update Wacky Derby

Its source is the separate `wacky-derby` project. Copy its committed files over `wacky-derby/`, then hide the "In the stands" section (`<section hidden>`): live players only show up in the Claude version. Its save key `wacky-derby-1` is what `games.js` reads.
