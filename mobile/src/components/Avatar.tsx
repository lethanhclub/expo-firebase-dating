import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

const COLORS = ['#e8590c', '#d6336c', '#7048e8', '#1c7ed6', '#0ca678', '#f08c00'];

/** A stable color per name, used when a profile has no photo. */
export function colorFor(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return COLORS[hash % COLORS.length];
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

type Props = {
  name: string;
  photoURL: string | null;
  size?: number;
  style?: StyleProp<ViewStyle>;
};

export function Avatar({ name, photoURL, size = 48, style }: Props) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (photoURL) {
    return (
      <View style={[shape, styles.clip, style]}>
        <Image source={{ uri: photoURL }} style={shape} accessibilityIgnoresInvertColors />
      </View>
    );
  }
  return (
    <View style={[styles.fallback, shape, { backgroundColor: colorFor(name) }, style]}>
      <Text style={[styles.initials, { fontSize: size * 0.38 }]}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  fallback: { alignItems: 'center', justifyContent: 'center' },
  initials: { color: 'white', fontWeight: '700' },
});
