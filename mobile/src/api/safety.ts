import { addDoc, collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';

import { db } from '../firebase';

export const REPORT_REASONS = ['Fake profile', 'Inappropriate messages', 'Spam or scam'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** Hides the person from the deck. A Cloud Function also closes any chat with them. */
export async function blockUser(me: string, otherId: string) {
  await setDoc(doc(db, 'users', me, 'blocks', otherId), { createdAt: serverTimestamp() });
}

/** Files a report for the admin queue and blocks the person. */
export async function reportUser(me: string, otherId: string, reason: ReportReason) {
  await addDoc(collection(db, 'reports'), {
    reporterId: me,
    reportedId: otherId,
    reason,
    status: 'open',
    createdAt: serverTimestamp(),
  });
  await blockUser(me, otherId);
}
