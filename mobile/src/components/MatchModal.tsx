import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Profile } from '../types';
import { Avatar } from './Avatar';

type Props = {
  me: Profile;
  them: Profile | null;
  onMessage: () => void;
  onClose: () => void;
};

export function MatchModal({ me, them, onMessage, onClose }: Props) {
  return (
    <Modal visible={them !== null} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        {them && (
          <View style={styles.sheet}>
            <Text style={styles.title}>It’s a match!</Text>
            <Text style={styles.subtitle}>You and {them.name} like each other.</Text>
            <View style={styles.avatars}>
              <Avatar name={me.name} photoURL={me.photoURL} size={96} />
              <Avatar name={them.name} photoURL={them.photoURL} size={96} />
            </View>
            <Pressable style={styles.primary} onPress={onMessage}>
              <Text style={styles.primaryText}>Send a message</Text>
            </Pressable>
            <Pressable onPress={onClose}>
              <Text style={styles.secondary}>Keep swiping</Text>
            </Pressable>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: 'white', borderRadius: 24, padding: 24, alignItems: 'center', gap: 12 },
  title: { fontSize: 32, fontWeight: '900', color: '#e8590c' },
  subtitle: { fontSize: 16, color: '#495057' },
  avatars: { flexDirection: 'row', gap: 16, marginVertical: 12 },
  primary: { backgroundColor: '#e8590c', borderRadius: 12, paddingVertical: 14, alignSelf: 'stretch' },
  primaryText: { color: 'white', fontWeight: '700', fontSize: 16, textAlign: 'center' },
  secondary: { color: '#868e96', padding: 8 },
});
