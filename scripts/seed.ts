// Fills the local emulators with demo accounts, profiles, a long chat and an open report.
// Run with the emulators up:  npm run seed
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';

process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8380';
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9399';

initializeApp({ projectId: 'demo-dating' });
const auth = getAuth();
const db = getFirestore();

const PASSWORD = 'password123'; // Emulator only.

const accounts = [
  { uid: 'alice', email: 'alice@demo.dev', name: 'Alice', age: 27, bio: 'Product designer. Coffee, climbing and bad puns.' },
  { uid: 'bob', email: 'bob@demo.dev', name: 'Bob', age: 30, bio: 'Backend engineer who cooks too much pasta.' },
];

// Fictional people. Profiles have no photos; the app shows initials on a color instead.
const people: Array<[string, number, string]> = [
  ['Mia', 26, 'Weekend hiker, weekday spreadsheet wizard.'],
  ['Liam', 29, 'Learning the guitar, slowly.'],
  ['Sofia', 31, 'Dog person. My dog agrees.'],
  ['Noah', 28, 'Looking for someone to try every ramen place with.'],
  ['Ava', 25, 'Bookshop regular and amateur baker.'],
  ['Ethan', 33, 'Runs on cold brew and sci-fi novels.'],
  ['Chloe', 27, 'Will beat you at board games.'],
  ['Lucas', 30, 'Cyclist, plant dad, sunrise chaser.'],
  ['Emma', 29, 'Photographer. Ask me about film cameras.'],
  ['Mason', 32, 'Jazz on vinyl and long walks.'],
  ['Zoe', 24, 'Yoga in the morning, karaoke at night.'],
  ['Leo', 27, 'Building a tiny cabin, one weekend at a time.'],
  ['Isla', 28, 'Travel planner for friends who never plan.'],
  ['Kai', 31, 'Surfing badly but happily.'],
  ['Nora', 26, 'Museum dates are the best dates.'],
  ['Owen', 34, 'Makes a great curry. Seriously.'],
  ['Ruby', 30, 'Marathon in training, snacks in pocket.'],
  ['Finn', 25, 'Indie games and indie music.'],
  ['Hana', 29, 'Tea over coffee. Fight me.'],
  ['Theo', 28, 'Dad jokes, real laughs.'],
];

async function upsertAccount(uid: string, email: string, name: string, claims?: Record<string, unknown>) {
  try {
    await auth.createUser({ uid, email, password: PASSWORD, displayName: name });
  } catch (e) {
    if ((e as { code?: string }).code !== 'auth/uid-already-exists') throw e;
  }
  if (claims) await auth.setCustomUserClaims(uid, claims);
}

async function main() {
  const minutesAgo = (m: number) => Timestamp.fromMillis(Date.now() - m * 60_000);
  const batch = db.batch();

  for (const a of accounts) {
    await upsertAccount(a.uid, a.email, a.name);
    batch.set(db.doc(`users/${a.uid}`), {
      name: a.name,
      age: a.age,
      bio: a.bio,
      photoURL: null,
      createdAt: minutesAgo(1000),
    });
  }
  await upsertAccount('admin', 'admin@demo.dev', 'Admin', { admin: true });

  people.forEach(([name, age, bio], i) => {
    const uid = `seed-${String(i + 1).padStart(2, '0')}`;
    batch.set(db.doc(`users/${uid}`), { name, age, bio, photoURL: null, createdAt: minutesAgo(i) });
    // Every other person has already liked Alice and Bob, so swiping right on them makes a match.
    if (i % 2 === 0) {
      for (const a of accounts) {
        batch.set(db.doc(`users/${uid}/swipes/${a.uid}`), { like: true, createdAt: minutesAgo(60) });
      }
    }
  });

  // An existing match with a long history, to show paging in the chat.
  const matchId = ['alice', 'seed-02'].sort().join('_');
  batch.set(db.doc(`matches/${matchId}`), {
    users: ['alice', 'seed-02'],
    blocked: false,
    lastMessage: { text: 'See you on Saturday then!', senderId: 'seed-02' },
    createdAt: minutesAgo(600),
    updatedAt: minutesAgo(5),
  });
  for (let i = 1; i <= 45; i++) {
    const last = i === 45;
    batch.set(db.doc(`matches/${matchId}/messages/seed-${String(i).padStart(3, '0')}`), {
      senderId: i % 2 === 0 ? 'alice' : 'seed-02',
      text: last ? 'See you on Saturday then!' : `Message ${i} of our long chat`,
      createdAt: minutesAgo(5 + (45 - i) * 10),
    });
  }

  // An open report so the admin page has something to show.
  batch.set(db.doc('reports/seed-report-1'), {
    reporterId: 'bob',
    reportedId: 'seed-05',
    reason: 'Spam or scam',
    status: 'open',
    createdAt: FieldValue.serverTimestamp(),
  });

  await batch.commit();
  console.log('Seeded. Sign in as alice@demo.dev or bob@demo.dev, admin@demo.dev for the admin page.');
  console.log(`Password for all demo accounts: ${PASSWORD}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
