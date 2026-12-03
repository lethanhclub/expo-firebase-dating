import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { loadOlder, PAGE_SIZE, sendMessage, subscribeLatest } from '../../src/api/chat';
import { subscribeMatch } from '../../src/api/matches';
import { blockUser, REPORT_REASONS, reportUser } from '../../src/api/safety';
import { useAuth } from '../../src/auth/AuthProvider';
import { otherUserId } from '../../src/matchId';
import type { ChatMessage, Match } from '../../src/types';
import { useProfiles } from '../../src/useProfiles';

export default function ChatScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const { user } = useAuth();
  const me = user?.uid ?? '';
  const otherId = otherUserId(matchId, me);
  const other = useProfiles([otherId])[otherId];

  const [match, setMatch] = useState<Match | null | undefined>(undefined);
  // Every message seen so far, keyed by id. The live page and older pages are merged here,
  // so older messages stay on screen when new ones push them out of the live query.
  const [byId, setById] = useState<Record<string, ChatMessage>>({});
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const firstPage = useRef(true);

  const merge = useCallback((messages: ChatMessage[]) => {
    setById((prev) => {
      const next = { ...prev };
      for (const m of messages) next[m.id] = m;
      return next;
    });
  }, []);

  useEffect(() => subscribeMatch(matchId, setMatch), [matchId]);

  useEffect(
    () =>
      subscribeLatest(
        matchId,
        (latest) => {
          if (firstPage.current) {
            setHasMore(latest.length === PAGE_SIZE);
            firstPage.current = false;
          }
          merge(latest);
        },
        () => setError('Could not load messages.'),
      ),
    [matchId, merge],
  );

  const messages = useMemo(
    () => Object.values(byId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    [byId],
  );

  async function fetchOlder() {
    const oldest = messages[messages.length - 1];
    if (!hasMore || loadingOlder || !oldest || oldest.pending) return;
    setLoadingOlder(true);
    try {
      const page = await loadOlder(matchId, oldest.createdAt);
      setHasMore(page.length === PAGE_SIZE);
      merge(page);
    } finally {
      setLoadingOlder(false);
    }
  }

  function send() {
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    sendMessage(matchId, me, text).catch(() => setError('Your message was not sent.'));
  }

  function openSafetyMenu() {
    const name = other?.name ?? 'this person';
    Alert.alert(name, undefined, [
      {
        text: `Block ${name}`,
        style: 'destructive',
        onPress: () => void blockUser(me, otherId).then(() => router.back()),
      },
      {
        text: `Report ${name}`,
        onPress: () =>
          Alert.alert('Why are you reporting them?', undefined, [
            ...REPORT_REASONS.map((reason) => ({
              text: reason,
              onPress: () => void reportUser(me, otherId, reason).then(() => router.back()),
            })),
            { text: 'Cancel', style: 'cancel' as const },
          ]),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  const closed = match?.blocked === true;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen
        options={{
          title: other?.name ?? '',
          headerRight: () => (
            <Pressable onPress={openSafetyMenu} accessibilityLabel="Block or report">
              <Ionicons name="ellipsis-horizontal" size={22} color="#495057" />
            </Pressable>
          ),
        }}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        {match === undefined ? (
          <ActivityIndicator style={styles.flex} />
        ) : (
          <FlatList
            inverted
            style={styles.flex}
            contentContainerStyle={styles.list}
            data={messages}
            keyExtractor={(m) => m.id}
            onEndReached={() => void fetchOlder()}
            onEndReachedThreshold={0.3}
            ListFooterComponent={loadingOlder ? <ActivityIndicator style={styles.older} /> : undefined}
            renderItem={({ item }) => <Bubble message={item} mine={item.senderId === me} />}
          />
        )}

        {error && <Text style={styles.error}>{error}</Text>}

        {closed ? (
          <Text style={styles.closed}>This chat is closed.</Text>
        ) : (
          <View style={styles.inputBar}>
            <TextInput
              style={styles.input}
              placeholder="Message"
              value={draft}
              onChangeText={setDraft}
              multiline
              maxLength={1000}
            />
            <Pressable onPress={send} disabled={!draft.trim()} accessibilityLabel="Send">
              <Ionicons name="arrow-up-circle" size={36} color={draft.trim() ? '#e8590c' : '#ced4da'} />
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Bubble({ message, mine }: { message: ChatMessage; mine: boolean }) {
  return (
    <View style={[styles.bubbleRow, mine && styles.bubbleRowMine]}>
      <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs, message.pending && styles.pending]}>
        <Text style={mine ? styles.textMine : styles.textTheirs}>{message.text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'white' },
  flex: { flex: 1 },
  list: { padding: 12, gap: 6 },
  older: { padding: 12 },
  error: { color: '#c92a2a', textAlign: 'center', padding: 4 },
  closed: { textAlign: 'center', color: '#868e96', padding: 16 },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 8, borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#dee2e6' },
  input: { flex: 1, maxHeight: 120, backgroundColor: '#f1f3f5', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16 },
  bubbleRow: { flexDirection: 'row' },
  bubbleRowMine: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '78%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9 },
  bubbleMine: { backgroundColor: '#e8590c' },
  bubbleTheirs: { backgroundColor: '#f1f3f5' },
  pending: { opacity: 0.6 },
  textMine: { color: 'white', fontSize: 16 },
  textTheirs: { color: '#212529', fontSize: 16 },
});
