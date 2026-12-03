import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { subscribeMatches } from '../../src/api/matches';
import { useAuth } from '../../src/auth/AuthProvider';
import { Avatar } from '../../src/components/Avatar';
import { otherUserId } from '../../src/matchId';
import type { Match } from '../../src/types';
import { useProfiles } from '../../src/useProfiles';

export default function MatchesScreen() {
  const { user } = useAuth();
  const me = user?.uid ?? '';
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!me) return;
    return subscribeMatches(me, setMatches, () => setError('Could not load your matches.'));
  }, [me]);

  const profiles = useProfiles((matches ?? []).map((m) => otherUserId(m.id, me)));

  if (error) return <Text style={styles.message}>{error}</Text>;
  if (!matches) return <ActivityIndicator style={styles.loading} size="large" />;

  return (
    <FlatList
      data={matches}
      keyExtractor={(m) => m.id}
      contentContainerStyle={matches.length === 0 && styles.emptyContainer}
      ListEmptyComponent={<Text style={styles.message}>No matches yet. Keep swiping!</Text>}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      renderItem={({ item }) => {
        const other = profiles[otherUserId(item.id, me)];
        const name = other?.name ?? '…';
        const preview = item.blocked
          ? 'Chat closed'
          : item.lastMessage
            ? `${item.lastMessage.senderId === me ? 'You: ' : ''}${item.lastMessage.text}`
            : 'New match. Say hi!';
        return (
          <Pressable
            style={styles.row}
            onPress={() => router.push({ pathname: '/chat/[matchId]', params: { matchId: item.id } })}
          >
            <Avatar name={name} photoURL={other?.photoURL ?? null} size={56} />
            <View style={styles.rowText}>
              <Text style={styles.name}>{name}</Text>
              <Text style={styles.preview} numberOfLines={1}>
                {preview}
              </Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: 48 },
  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
  message: { textAlign: 'center', color: '#868e96', padding: 24, fontSize: 16 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: '#dee2e6', marginLeft: 84 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: 'white' },
  rowText: { flex: 1, gap: 2 },
  name: { fontSize: 17, fontWeight: '700' },
  preview: { color: '#868e96' },
});
