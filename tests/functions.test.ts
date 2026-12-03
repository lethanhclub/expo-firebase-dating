// Runs against the Functions emulator: writes go through the security rules like the app does,
// then we wait for the Cloud Function to react.
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { addDoc, collection, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-dating',
    firestore: { host: '127.0.0.1', port: 8380 },
  });
});

afterAll(() => env.cleanup());

const userDb = (uid: string) => env.authenticatedContext(uid).firestore();

async function readAsAdmin(path: string) {
  let data: Record<string, unknown> | undefined;
  await env.withSecurityRulesDisabled(async (ctx) => {
    data = (await getDoc(doc(ctx.firestore(), path))).data();
  });
  return data;
}

async function waitFor(path: string, check: (data: Record<string, unknown>) => boolean, ms = 20_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const data = await readAsAdmin(path);
    if (data && check(data)) return data;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  return undefined;
}

const like = (from: string, to: string) =>
  setDoc(doc(userDb(from), `users/${from}/swipes/${to}`), { like: true, createdAt: serverTimestamp() });

describe('match function', () => {
  it('creates a match when two users like each other', async () => {
    await like('fna', 'fnb');
    await like('fnb', 'fna');

    const match = await waitFor('matches/fna_fnb', () => true);
    expect(match?.users).toEqual(['fna', 'fnb']);
  });

  it('does not create a match for a one-sided like', async () => {
    await like('fnc', 'fnd');
    await new Promise((resolve) => setTimeout(resolve, 3000));

    expect(await readAsAdmin('matches/fnc_fnd')).toBeUndefined();
  });

  it('updates the match preview when a message is sent', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'matches/fne_fnf'), {
        users: ['fne', 'fnf'],
        blocked: false,
        lastMessage: null,
      });
    });
    await addDoc(collection(userDb('fne'), 'matches/fne_fnf/messages'), {
      senderId: 'fne',
      text: 'Hello there',
      createdAt: serverTimestamp(),
    });

    const match = await waitFor('matches/fne_fnf', (d) => d.lastMessage !== null);
    expect(match?.lastMessage).toEqual({ text: 'Hello there', senderId: 'fne' });
  });

  it('blocks the match when one user blocks the other', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'matches/fng_fnh'), {
        users: ['fng', 'fnh'],
        blocked: false,
        lastMessage: null,
      });
    });
    await setDoc(doc(userDb('fng'), 'users/fng/blocks/fnh'), { createdAt: serverTimestamp() });

    const match = await waitFor('matches/fng_fnh', (d) => d.blocked === true);
    expect(match?.blocked).toBe(true);
  });
});
