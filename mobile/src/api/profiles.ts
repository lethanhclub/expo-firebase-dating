import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  type DocumentSnapshot,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import { db, storage } from '../firebase';
import type { Profile } from '../types';

export function toProfile(snap: DocumentSnapshot): Profile {
  const data = snap.data() ?? {};
  return {
    id: snap.id,
    name: String(data.name ?? ''),
    age: Number(data.age ?? 0),
    bio: String(data.bio ?? ''),
    photoURL: typeof data.photoURL === 'string' ? data.photoURL : null,
    banned: data.banned === true,
  };
}

export async function getProfile(uid: string): Promise<Profile | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? toProfile(snap) : null;
}

export type ProfileInput = {
  name: string;
  age: number;
  bio: string;
  /** A newly picked local image, or null to keep the current photo. */
  localPhotoUri: string | null;
};

export async function saveProfile(uid: string, input: ProfileInput, existing: Profile | null) {
  let photoURL = existing?.photoURL ?? null;
  if (input.localPhotoUri) {
    const blob = await (await fetch(input.localPhotoUri)).blob();
    const fileRef = ref(storage, `avatars/${uid}/${Date.now()}.jpg`);
    await uploadBytes(fileRef, blob, { contentType: blob.type || 'image/jpeg' });
    photoURL = await getDownloadURL(fileRef);
  }
  await setDoc(
    doc(db, 'users', uid),
    {
      name: input.name.trim(),
      age: input.age,
      bio: input.bio.trim(),
      photoURL,
      ...(existing ? {} : { createdAt: serverTimestamp() }),
    },
    { merge: true },
  );
}

/**
 * Profiles the user has not swiped on yet, excluding blocked and banned users.
 * Filtering happens on the client, which is fine for a demo-sized user base.
 * See the README for how this moves to Typesense with geo and age filters.
 */
export async function loadDeck(me: string): Promise<Profile[]> {
  const [users, swipes, blocks, matches] = await Promise.all([
    getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(100))),
    getDocs(collection(db, 'users', me, 'swipes')),
    getDocs(collection(db, 'users', me, 'blocks')),
    getDocs(query(collection(db, 'matches'), where('users', 'array-contains', me))),
  ]);
  const matched = matches.docs.flatMap((d) => (d.get('users') as string[]) ?? []);
  const hidden = new Set([
    me,
    ...matched,
    ...swipes.docs.map((d) => d.id),
    ...blocks.docs.map((d) => d.id),
  ]);
  return users.docs.map(toProfile).filter((p) => !hidden.has(p.id) && !p.banned);
}
