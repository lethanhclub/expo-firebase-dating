import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';

import { db } from '../firebase';
import { matchIdFor } from '../matchId';

/** Records a like or a pass. The match itself is created by a Cloud Function. */
export async function swipe(me: string, targetId: string, like: boolean) {
  await setDoc(doc(db, 'users', me, 'swipes', targetId), { like, createdAt: serverTimestamp() });
}

/** Resolves true if the Cloud Function creates a match with this person within the timeout. */
export function waitForMatch(me: string, targetId: string, timeoutMs = 5000): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (matched: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      unsubscribe();
      resolve(matched);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    const unsubscribe = onSnapshot(
      doc(db, 'matches', matchIdFor(me, targetId)),
      (snap) => {
        if (snap.exists()) finish(true);
      },
      () => finish(false),
    );
  });
}
