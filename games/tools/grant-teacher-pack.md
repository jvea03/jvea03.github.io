# Grant a Teacher Pack by hand

Use this until a payment webhook can write entitlements. Do not put a grant button in the site: browsers must never write `entitlements`.

## Find the teacher's User UID

1. Open [Firebase Authentication users](https://console.firebase.google.com/project/little-guy-arcade/authentication/users).
2. Find the teacher's account. Copy the **User UID**.

The teacher must already have an arcade account. They can create one on https://jvea03.github.io/games/ and should add an adult email.

## Console grant

1. Open [Firestore](https://console.firebase.google.com/project/little-guy-arcade/firestore).
2. Start collection `entitlements` if it does not exist.
3. Document ID: the User UID.
4. Fields:
   - `pack` (string): `teacher`
   - `source` (string): `manual`
   - `grantedAt` (timestamp): now
5. Save.

The teacher logs in on https://jvea03.github.io/games/teachers.html. Teacher mode then opens in every included game.

## Remove a pack

Delete the `entitlements/{uid}` document.

## After payments exist

A server or webhook should write the same document with the Admin SDK. Keep client writes denied in `firestore.rules`.
