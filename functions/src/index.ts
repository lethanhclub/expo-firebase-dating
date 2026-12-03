import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

import { matchIdFor } from './matchId';

initializeApp();
const db = getFirestore();

/** Creates a match when two users have liked each other. Clients can never create matches. */
export const onSwipeCreated = onDocumentCreated('users/{uid}/swipes/{targetId}', async (event) => {
  const { uid, targetId } = event.params;
  if (event.data?.get('like') !== true) return;

  const [theirSwipe, iBlocked, theyBlocked] = await Promise.all([
    db.doc(`users/${targetId}/swipes/${uid}`).get(),
    db.doc(`users/${uid}/blocks/${targetId}`).get(),
    db.doc(`users/${targetId}/blocks/${uid}`).get(),
  ]);
  if (theirSwipe.get('like') !== true || iBlocked.exists || theyBlocked.exists) return;

  const matchRef = db.doc(`matches/${matchIdFor(uid, targetId)}`);
  // Both swipe triggers can run at the same time, so create the match only once.
  await db.runTransaction(async (tx) => {
    const existing = await tx.get(matchRef);
    if (existing.exists) return;
    tx.set(matchRef, {
      users: [uid, targetId].sort(),
      blocked: false,
      lastMessage: null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
});

/** Keeps the match list preview and ordering in sync with the newest message. */
export const onMessageCreated = onDocumentCreated(
  'matches/{matchId}/messages/{messageId}',
  async (event) => {
    const message = event.data?.data();
    if (!message) return;
    await db.doc(`matches/${event.params.matchId}`).update({
      lastMessage: { text: message.text, senderId: message.senderId },
      updatedAt: FieldValue.serverTimestamp(),
    });
  },
);

/** Blocking someone closes the chat for both people. */
export const onBlockCreated = onDocumentCreated('users/{uid}/blocks/{otherId}', async (event) => {
  const { uid, otherId } = event.params;
  const matchRef = db.doc(`matches/${matchIdFor(uid, otherId)}`);
  const match = await matchRef.get();
  if (match.exists) await matchRef.update({ blocked: true });
});
