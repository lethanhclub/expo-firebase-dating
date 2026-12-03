import {
  addDoc,
  collection,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  Timestamp,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';

import { db } from '../firebase';
import type { ChatMessage } from '../types';

export const PAGE_SIZE = 30;

const messagesOf = (matchId: string) => collection(db, 'matches', matchId, 'messages');

function toMessage(snap: QueryDocumentSnapshot): ChatMessage {
  // "estimate" gives a pending message a local time so it can be shown right away.
  const data = snap.data({ serverTimestamps: 'estimate' });
  return {
    id: snap.id,
    senderId: String(data.senderId),
    text: String(data.text),
    createdAt: data.createdAt?.toDate?.() ?? new Date(),
    pending: snap.metadata.hasPendingWrites,
  };
}

/** Live updates for the newest page of messages, newest first. */
export function subscribeLatest(
  matchId: string,
  onChange: (messages: ChatMessage[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const q = query(messagesOf(matchId), orderBy('createdAt', 'desc'), limit(PAGE_SIZE));
  return onSnapshot(q, { includeMetadataChanges: true }, (snap) => onChange(snap.docs.map(toMessage)), onError);
}

/** One page of messages older than `before`, newest first. */
export async function loadOlder(matchId: string, before: Date): Promise<ChatMessage[]> {
  const q = query(
    messagesOf(matchId),
    orderBy('createdAt', 'desc'),
    startAfter(Timestamp.fromDate(before)),
    limit(PAGE_SIZE),
  );
  return (await getDocs(q)).docs.map(toMessage);
}

/** Firestore shows the write locally at once and syncs it in the background. */
export async function sendMessage(matchId: string, senderId: string, text: string) {
  await addDoc(messagesOf(matchId), { senderId, text, createdAt: serverTimestamp() });
}
