import { readFileSync } from 'node:fs';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;

const profile = { name: 'Alice', age: 27, bio: 'Coffee and hiking', photoURL: null };

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-dating',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8380 },
  });
});

afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const userDb = (uid: string) => env.authenticatedContext(uid).firestore();
const asAdmin = () => env.authenticatedContext('admin', { admin: true }).firestore();

async function seed(path: string, data: Record<string, unknown>) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), path), data);
  });
}

describe('profiles', () => {
  it('lets a user create their own profile', async () => {
    await assertSucceeds(setDoc(doc(userDb('alice'), 'users/alice'), profile));
  });

  it('blocks creating a profile for someone else', async () => {
    await assertFails(setDoc(doc(userDb('alice'), 'users/bob'), profile));
  });

  it('rejects users under 18', async () => {
    await assertFails(setDoc(doc(userDb('alice'), 'users/alice'), { ...profile, age: 17 }));
  });

  it('does not let users un-ban themselves', async () => {
    await seed('users/alice', { ...profile, banned: true });
    await assertFails(updateDoc(doc(userDb('alice'), 'users/alice'), { banned: false }));
  });

  it('lets an admin ban a user but not edit their profile', async () => {
    await seed('users/bob', { ...profile, name: 'Bob' });
    await assertSucceeds(updateDoc(doc(asAdmin(), 'users/bob'), { banned: true }));
    await assertFails(updateDoc(doc(asAdmin(), 'users/bob'), { name: 'Hacked' }));
  });
});

describe('swipes', () => {
  it('lets users record their own swipes', async () => {
    await assertSucceeds(
      setDoc(doc(userDb('alice'), 'users/alice/swipes/bob'), { like: true, createdAt: serverTimestamp() }),
    );
  });

  it('blocks swiping on behalf of someone else', async () => {
    await assertFails(setDoc(doc(userDb('alice'), 'users/bob/swipes/carol'), { like: true }));
  });

  it('keeps swipes private', async () => {
    await seed('users/bob/swipes/alice', { like: true });
    await assertFails(getDoc(doc(userDb('alice'), 'users/bob/swipes/alice')));
  });

  it('stops banned users from swiping', async () => {
    await seed('users/alice', { ...profile, banned: true });
    await assertFails(setDoc(doc(userDb('alice'), 'users/alice/swipes/bob'), { like: true }));
  });
});

describe('matches and messages', () => {
  beforeEach(async () => {
    await seed('matches/alice_bob', { users: ['alice', 'bob'], blocked: false, lastMessage: null });
  });

  it('never lets clients create matches', async () => {
    await assertFails(setDoc(doc(userDb('alice'), 'matches/alice_carol'), { users: ['alice', 'carol'] }));
  });

  it('lets members read their match and list their matches', async () => {
    await assertSucceeds(getDoc(doc(userDb('alice'), 'matches/alice_bob')));
    await assertSucceeds(
      getDocs(query(collection(userDb('alice'), 'matches'), where('users', 'array-contains', 'alice'))),
    );
  });

  it('hides matches from other users', async () => {
    await assertFails(getDoc(doc(userDb('carol'), 'matches/alice_bob')));
  });

  it('lets members send messages as themselves', async () => {
    await assertSucceeds(
      addDoc(collection(userDb('alice'), 'matches/alice_bob/messages'), {
        senderId: 'alice',
        text: 'Hi!',
        createdAt: serverTimestamp(),
      }),
    );
  });

  it('rejects messages with a spoofed sender or from outsiders', async () => {
    await assertFails(
      addDoc(collection(userDb('alice'), 'matches/alice_bob/messages'), { senderId: 'bob', text: 'Hi' }),
    );
    await assertFails(
      addDoc(collection(userDb('carol'), 'matches/alice_bob/messages'), { senderId: 'carol', text: 'Hi' }),
    );
  });

  it('closes the chat once the match is blocked', async () => {
    await seed('matches/alice_bob', { users: ['alice', 'bob'], blocked: true, lastMessage: null });
    await assertFails(
      addDoc(collection(userDb('alice'), 'matches/alice_bob/messages'), { senderId: 'alice', text: 'Hi' }),
    );
  });
});

describe('reports', () => {
  const report = { reporterId: 'alice', reportedId: 'bob', reason: 'Spam', status: 'open' };

  it('lets users file a report but not read reports', async () => {
    await assertSucceeds(addDoc(collection(userDb('alice'), 'reports'), report));
    await seed('reports/r1', report);
    await assertFails(getDoc(doc(userDb('alice'), 'reports/r1')));
  });

  it('blocks reports filed in someone else’s name', async () => {
    await assertFails(addDoc(collection(userDb('carol'), 'reports'), report));
  });

  it('lets admins read and resolve reports', async () => {
    await seed('reports/r1', report);
    await assertSucceeds(getDoc(doc(asAdmin(), 'reports/r1')));
    await assertSucceeds(updateDoc(doc(asAdmin(), 'reports/r1'), { status: 'resolved' }));
  });
});
