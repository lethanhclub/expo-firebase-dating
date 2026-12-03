import { useEffect, useState } from 'react';

import { getProfile } from './api/profiles';
import type { Profile } from './types';

const cache = new Map<string, Profile>();

/** Loads and caches the profiles for a list of user ids. */
export function useProfiles(ids: string[]): Record<string, Profile> {
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const key = [...new Set(ids)].sort().join(',');

  useEffect(() => {
    let cancelled = false;
    const wanted = key ? key.split(',') : [];
    void Promise.all(
      wanted.map(async (id) => cache.get(id) ?? (await getProfile(id).catch(() => null))),
    ).then((list) => {
      if (cancelled) return;
      const next: Record<string, Profile> = {};
      for (const p of list) {
        if (!p) continue;
        cache.set(p.id, p);
        next[p.id] = p;
      }
      setProfiles(next);
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  return profiles;
}
