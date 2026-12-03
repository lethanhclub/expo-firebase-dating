import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { Profile } from '../types';
import { ProfileCard } from './ProfileCard';

type Props = {
  profiles: Profile[];
  onSwipe: (profile: Profile, like: boolean) => void;
};

const FLY_OUT_MS = 220;

/** Tinder-style card stack: drag right to like, left to pass, or use the buttons. */
export function SwipeDeck({ profiles, onSwipe }: Props) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const busy = useRef(false);

  useEffect(() => setIndex(0), [profiles]);

  const current = profiles[index];
  const next = profiles[index + 1];
  const threshold = width * 0.3;

  function flyOut(like: boolean) {
    if (!current || busy.current) return;
    busy.current = true;
    x.value = withTiming((like ? 1 : -1) * width * 1.5, { duration: FLY_OUT_MS });
    setTimeout(() => {
      onSwipe(current, like);
      setIndex((i) => i + 1);
      x.value = 0;
      y.value = 0;
      busy.current = false;
    }, FLY_OUT_MS);
  }

  // Callbacks run on the JS thread so they can call flyOut directly; transforms still animate natively.
  const pan = Gesture.Pan()
    .runOnJS(true)
    .onUpdate((e) => {
      x.value = e.translationX;
      y.value = e.translationY;
    })
    .onEnd((e) => {
      if (Math.abs(e.translationX) > threshold || Math.abs(e.velocityX) > 900) {
        flyOut(e.translationX > 0);
      } else {
        x.value = withSpring(0);
        y.value = withSpring(0);
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { rotate: `${interpolate(x.value, [-width, 0, width], [-12, 0, 12])}deg` },
    ],
  }));
  const likeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [0, threshold], [0, 1], Extrapolation.CLAMP),
  }));
  const nopeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [-threshold, 0], [1, 0], Extrapolation.CLAMP),
  }));

  if (!current) {
    return (
      <View style={styles.empty}>
        <Ionicons name="sparkles-outline" size={48} color="#adb5bd" />
        <Text style={styles.emptyText}>You have seen everyone for now.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.stack}>
        {next && (
          <View style={[styles.card, styles.behind]}>
            <ProfileCard profile={next} />
          </View>
        )}
        <GestureDetector gesture={pan}>
          <Animated.View key={current.id} style={[styles.card, cardStyle]}>
            <ProfileCard profile={current} />
            <Animated.Text style={[styles.stamp, styles.likeStamp, likeStyle]}>LIKE</Animated.Text>
            <Animated.Text style={[styles.stamp, styles.nopeStamp, nopeStyle]}>NOPE</Animated.Text>
          </Animated.View>
        </GestureDetector>
      </View>

      <View style={styles.buttons}>
        <Pressable style={styles.roundButton} onPress={() => flyOut(false)} accessibilityLabel={`Pass on ${current.name}`}>
          <Ionicons name="close" size={34} color="#fa5252" />
        </Pressable>
        <Pressable style={styles.roundButton} onPress={() => flyOut(true)} accessibilityLabel={`Like ${current.name}`}>
          <Ionicons name="heart" size={32} color="#40c057" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 16 },
  stack: { flex: 1 },
  card: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  behind: { transform: [{ scale: 0.95 }], opacity: 0.9 },
  stamp: {
    position: 'absolute',
    top: 32,
    fontSize: 36,
    fontWeight: '900',
    borderWidth: 4,
    borderRadius: 8,
    paddingHorizontal: 10,
    overflow: 'hidden',
  },
  likeStamp: { left: 24, color: '#40c057', borderColor: '#40c057', transform: [{ rotate: '-15deg' }] },
  nopeStamp: { right: 24, color: '#fa5252', borderColor: '#fa5252', transform: [{ rotate: '15deg' }] },
  buttons: { flexDirection: 'row', justifyContent: 'center', gap: 32 },
  roundButton: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
  emptyText: { color: '#868e96', fontSize: 16, textAlign: 'center' },
});
