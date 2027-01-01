import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, limit, where, orderBy } from 'firebase/firestore';

const PROJECT = 'little-guy-arcade';
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const now = () => Date.now();

const env = await initializeTestEnvironment({
  projectId: PROJECT,
  firestore: { rules, host: '127.0.0.1', port: 8080 },
});

let passed = 0, failed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log('ok  ', name); }
  catch (e) { failed++; console.error('FAIL', name, e && e.message ? e.message : e); }
}

function player(extra = {}) {
  return { a: 1, b: 2, n: 42, stars: 10, u: now(), ...extra };
}
function score(game, stars = 10) {
  return { game, stars, a: 1, b: 2, n: 42, u: now() };
}

await env.clearFirestore();

await test('owner can create a player without a game-id map', async () => {
  const db = env.authenticatedContext('alice').firestore();
  await assertSucceeds(setDoc(doc(db, 'players/alice'), player({ m: 1 })));
});

await test('owner can write a well-formed per-game score, including a new id', async () => {
  const db = env.authenticatedContext('alice').firestore();
  await assertSucceeds(setDoc(doc(db, 'players/alice/scores/new-game'), score('new-game', 12)));
});

await test('public can read a score and list a leaderboard query', async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(db, 'players/alice/scores/new-game')));
  await assertSucceeds(getDocs(query(collection(db, 'players/alice/scores'), limit(100))));
});

await test('rejects bad game ids, out-of-range stars, and extra fields', async () => {
  const db = env.authenticatedContext('alice').firestore();
  await assertFails(setDoc(doc(db, 'players/alice/scores/BAD'), score('BAD', 1)));
  await assertFails(setDoc(doc(db, 'players/alice/scores/x'), score('x', 1)));
  await assertFails(setDoc(doc(db, 'players/alice/scores/hotel'), score('hotel', 31)));
  await assertFails(setDoc(doc(db, 'players/alice/scores/hotel'), score('hotel', -1)));
  await assertFails(setDoc(doc(db, 'players/alice/scores/hotel'), { ...score('hotel', 4), cheat: true }));
});

await test('another user cannot write someone else\'s scores or player doc', async () => {
  const db = env.authenticatedContext('bob').firestore();
  await assertFails(setDoc(doc(db, 'players/alice'), player()));
  await assertFails(setDoc(doc(db, 'players/alice/scores/hotel'), score('hotel', 30)));
  await assertFails(deleteDoc(doc(db, 'players/alice/scores/new-game')));
});

await test('legacy map writes still work for known and retired ids', async () => {
  const db = env.authenticatedContext('carol').firestore();
  await assertSucceeds(setDoc(doc(db, 'players/carol'), player({
    stars: 8,
    g: { hotel: 5, doodle: 3 },
  })));
});

await test('legacy map rejects unknown keys', async () => {
  const db = env.authenticatedContext('finn').firestore();
  await assertFails(setDoc(doc(db, 'players/finn'), player({
    stars: 4,
    g: { hotel: 4, 'not a game': 1 },
  })));
});

await test('migration: copy old map stars into per-game docs and mark the account', async () => {
  const db = env.authenticatedContext('dana').firestore();
  await assertSucceeds(setDoc(doc(db, 'players/dana'), player({ stars: 7, g: { hotel: 7 } })));
  await assertSucceeds(setDoc(doc(db, 'accounts/dana'), { g: { hotel: 7 }, v: { hotel: 'abc' }, u: now() }));
  await assertSucceeds(setDoc(doc(db, 'players/dana/scores/hotel'), score('hotel', 7)));
  await assertSucceeds(setDoc(doc(db, 'accounts/dana/games/hotel'), { n: 7, v: 'abc', u: now() }));
  await new Promise(r => setTimeout(r, 450));
  await assertSucceeds(setDoc(doc(db, 'accounts/dana'), { g: { hotel: 7 }, v: { hotel: 'abc' }, u: now(), m: 1 }));
});

await test('account progress accepts a new well-formed game id', async () => {
  const db = env.authenticatedContext('dana').firestore();
  await assertSucceeds(setDoc(doc(db, 'accounts/dana/games/brand-new'), { n: 3, v: 'v1', u: now() }));
});

await test('saves accept any well-formed id and still cap at 700k', async () => {
  const db = env.authenticatedContext('dana').firestore();
  await assertSucceeds(setDoc(doc(db, 'saves/dana/games/brand-new'), { d: '[]', v: 'v1', n: 3, t: now() }));
  await assertFails(setDoc(doc(db, 'saves/dana/games/brand-new'), { d: 'x'.repeat(700001), v: 'v1', n: 3, t: now() }));
  await assertFails(setDoc(doc(db, 'saves/dana/games/NOPE'), { d: '[]', v: 'v1', n: 3, t: now() }));
});

await test('plays increment by one for a well-formed id', async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertSucceeds(setDoc(doc(db, 'plays/brand-new'), { n: 1 }));
  await assertSucceeds(updateDoc(doc(db, 'plays/brand-new'), { n: 2 }));
  await assertFails(updateDoc(doc(db, 'plays/brand-new'), { n: 4 }));
  await assertFails(setDoc(doc(db, 'plays/BAD'), { n: 1 }));
});

await test('weekly play buckets increment by one and reject jumps', async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertSucceeds(setDoc(doc(db, 'plays/hotel'), { n: 1, w: '2026-W53', c: 1 }));
  await assertSucceeds(updateDoc(doc(db, 'plays/hotel'), { n: 2, w: '2026-W53', c: 2 }));
  await assertFails(updateDoc(doc(db, 'plays/hotel'), { n: 3, w: '2026-W53', c: 4 }));
  await assertFails(updateDoc(doc(db, 'plays/hotel'), { n: 3, w: '2026-W01', c: 9 }));
  await assertSucceeds(updateDoc(doc(db, 'plays/hotel'), { n: 3, w: '2027-W01', c: 1 }));
  await assertFails(setDoc(doc(db, 'plays/fern'), { n: 1, w: 'week-1', c: 1 }));
});

await test('ratings: owner can vote and unvote, others cannot, counts are public', async () => {
  const alice = env.authenticatedContext('alice').firestore();
  const bob = env.authenticatedContext('bob').firestore();
  const anon = env.unauthenticatedContext().firestore();
  await assertSucceeds(setDoc(doc(alice, 'ratings/hotel/votes/alice'), { v: 1 }));
  await assertSucceeds(getDoc(doc(anon, 'ratings/hotel/votes/alice')));
  await assertSucceeds(getDocs(query(collection(anon, 'ratings/hotel/votes'), limit(100))));
  await assertFails(setDoc(doc(bob, 'ratings/hotel/votes/alice'), { v: 1 }));
  await assertFails(setDoc(doc(alice, 'ratings/hotel/votes/alice'), { v: 2 }));
  await assertFails(setDoc(doc(alice, 'ratings/BAD/votes/alice'), { v: 1 }));
  await assertFails(deleteDoc(doc(bob, 'ratings/hotel/votes/alice')));
  await assertSucceeds(deleteDoc(doc(alice, 'ratings/hotel/votes/alice')));
  await assertFails(setDoc(doc(anon, 'ratings/hotel/votes/anon'), { v: 1 }));
});

await test('clients cannot grant themselves a Teacher Pack', async () => {
  const db = env.authenticatedContext('alice').firestore();
  await assertFails(setDoc(doc(db, 'entitlements/alice'), { pack: 'teacher', t: now() }));
  await env.withSecurityRulesDisabled(async ctx => {
    await setDoc(doc(ctx.firestore(), 'entitlements/alice'), { pack: 'teacher' });
  });
  await assertSucceeds(getDoc(doc(db, 'entitlements/alice')));
  const other = env.authenticatedContext('bob').firestore();
  await assertFails(getDoc(doc(other, 'entitlements/alice')));
  await assertFails(getDocs(collection(db, 'entitlements')));
});

await test('unauthenticated users cannot write scores or accounts', async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(setDoc(doc(db, 'players/alice/scores/hotel'), score('hotel', 1)));
  await assertFails(setDoc(doc(db, 'accounts/alice'), { u: now(), m: 1 }));
});

await test('owner can feature up to five known badges', async () => {
  const db = env.authenticatedContext('gina').firestore();
  await assertSucceeds(setDoc(doc(db, 'players/gina'), player({
    m: 1,
    show: ['first-star', 'week-sweep', 'full-marks'],
  })));
  const other = env.authenticatedContext('hank').firestore();
  await assertFails(setDoc(doc(other, 'players/gina'), player({ show: ['first-star'] })));
  await assertFails(setDoc(doc(env.authenticatedContext('ivy').firestore(), 'players/ivy'), player({ show: ['first-star', 'puzzle-trio', 'five-lands', 'arcade-regular', 'star-collector', 'full-marks'] })));
  await assertFails(setDoc(doc(env.authenticatedContext('jan').firestore(), 'players/jan'), player({ show: ['not-a-badge'] })));
  await assertFails(setDoc(doc(env.authenticatedContext('kim').firestore(), 'players/kim'), player({ show: ['first-star', 'first-star'] })));
  await assertFails(setDoc(doc(env.authenticatedContext('lee').firestore(), 'players/lee'), player({ show: [1, 2] })));
});

await test('throttle field u is required and paced', async () => {
  const db = env.authenticatedContext('erin').firestore();
  await assertFails(setDoc(doc(db, 'players/erin'), { a: 1, b: 2, n: 42, stars: 1 }));
  await assertSucceeds(setDoc(doc(db, 'players/erin'), player({ stars: 1 })));
  await assertFails(updateDoc(doc(db, 'players/erin'), player({ stars: 2, u: now() })));
});

await env.cleanup();
console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
