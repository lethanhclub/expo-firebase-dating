import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { loadDeck } from '../../src/api/profiles';
import { swipe, waitForMatch } from '../../src/api/swipes';
import { useAuth } from '../../src/auth/AuthProvider';
import { MatchModal } from '../../src/components/MatchModal';
import { SwipeDeck } from '../../src/components/SwipeDeck';
import { matchIdFor } from '../../src/matchId';
import type { Profile } from '../../src/types';

export default function DiscoverScreen() {
  const { user, profile } = useAuth();
  const [deck, setDeck] = useState<Profile[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [matchedWith, setMatchedWith] = useState<Profile | null>(null);

  const reload = useCallback(async () => {
    if (!user) return;
    setError(null);
    try {
      setDeck(await loadDeck(user.uid));
    } catch {
      setError('Could not load profiles. Is the emulator running?');
    }
  }, [user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleSwipe = useCallback(
    async (target: Profile, like: boolean) => {
      if (!user) return;
      try {
        await swipe(user.uid, target.id, like);
        if (like && (await waitForMatch(user.uid, target.id))) setMatchedWith(target);
      } catch {
        setError('That swipe did not save. Check your connection.');
      }
    },
    [user],
  );

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>
        <Pressable onPress={reload}>
          <Text style={styles.link}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  if (!deck || !profile || !user) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <SwipeDeck profiles={deck} onSwipe={(p, like) => void handleSwipe(p, like)} />
      <MatchModal
        me={profile}
        them={matchedWith}
        onClose={() => setMatchedWith(null)}
        onMessage={() => {
          const id = matchIdFor(user.uid, matchedWith?.id ?? '');
          setMatchedWith(null);
          router.push({ pathname: '/chat/[matchId]', params: { matchId: id } });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#f8f9fa' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  error: { color: '#c92a2a', textAlign: 'center' },
  link: { color: '#e8590c', padding: 8 },
});
