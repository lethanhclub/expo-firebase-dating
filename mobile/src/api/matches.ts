import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  where,
  type DocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';

import { db } from '../firebase';
import type { Match } from '../types';

function toMatch(snap: DocumentSnapshot): Match {
  const data = snap.data({ serverTimestamps: 'estimate' }) ?? {};
  return {
    id: snap.id,
    users: Array.isArray(data.users) ? data.users : [],
    blocked: data.blocked === true,
    lastMessage: data.lastMessage ?? null,
    updatedAt: data.updatedAt?.toDate?.() ?? null,
  };
}

export function subscribeMatches(
  me: string,
  onChange: (matches: Match[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'matches'),
    where('users', 'array-contains', me),
    orderBy('updatedAt', 'desc'),
  );
  return onSnapshot(q, (snap) => onChange(snap.docs.map(toMatch)), onError);
}

export function subscribeMatch(
  matchId: string,
  onChange: (match: Match | null) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'matches', matchId),
    (snap) => onChange(snap.exists() ? toMatch(snap) : null),
    () => onChange(null),
  );
}
