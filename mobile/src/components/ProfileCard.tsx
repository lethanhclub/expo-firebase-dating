import { Image, StyleSheet, Text, View } from 'react-native';

import type { Profile } from '../types';
import { colorFor, initials } from './Avatar';

export function ProfileCard({ profile }: { profile: Profile }) {
  return (
    <View style={[styles.card, { backgroundColor: colorFor(profile.name) }]}>
      {profile.photoURL ? (
        <Image source={{ uri: profile.photoURL }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <Text style={styles.initials}>{initials(profile.name)}</Text>
      )}
      <View style={styles.info}>
        <Text style={styles.name}>
          {profile.name}, {profile.age}
        </Text>
        {profile.bio.length > 0 && (
          <Text style={styles.bio} numberOfLines={3}>
            {profile.bio}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 24,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { fontSize: 96, fontWeight: '800', color: 'rgba(255,255,255,0.85)' },
  info: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 20,
    backgroundColor: 'rgba(0,0,0,0.35)',
    gap: 4,
  },
  name: { color: 'white', fontSize: 28, fontWeight: '800' },
  bio: { color: 'white', fontSize: 15 },
});
