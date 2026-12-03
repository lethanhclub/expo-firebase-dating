import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { saveProfile } from '../src/api/profiles';
import { useAuth } from '../src/auth/AuthProvider';
import { Avatar } from '../src/components/Avatar';

export default function ProfileSetupScreen() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const [name, setName] = useState(profile?.name ?? '');
  const [age, setAge] = useState(profile ? String(profile.age) : '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ageNumber = Number.parseInt(age, 10);
  const valid = name.trim().length > 0 && ageNumber >= 18 && ageNumber <= 99;

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled) setPhotoUri(result.assets[0]?.uri ?? null);
  }

  async function save() {
    if (!user || !valid) return;
    setSaving(true);
    setError(null);
    try {
      await saveProfile(user.uid, { name, age: ageNumber, bio, localPhotoUri: photoUri }, profile);
      await refreshProfile();
    } catch {
      setError('Could not save your profile. Is the emulator running?');
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Your profile</Text>

          <Pressable onPress={pickPhoto} style={styles.photo} accessibilityLabel="Choose a profile photo">
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.photoImage} />
            ) : (
              <Avatar name={name || '?'} photoURL={profile?.photoURL ?? null} size={120} />
            )}
            <Text style={styles.link}>Choose photo</Text>
          </Pressable>

          <TextInput style={styles.input} placeholder="First name" value={name} onChangeText={setName} maxLength={40} />
          <TextInput
            style={styles.input}
            placeholder="Age (18+)"
            keyboardType="number-pad"
            value={age}
            onChangeText={setAge}
            maxLength={2}
          />
          <TextInput
            style={[styles.input, styles.bio]}
            placeholder="A few words about you"
            value={bio}
            onChangeText={setBio}
            maxLength={300}
            multiline
          />
          {error && <Text style={styles.error}>{error}</Text>}

          <Pressable style={[styles.button, (!valid || saving) && styles.disabled]} disabled={!valid || saving} onPress={save}>
            {saving ? <ActivityIndicator color="white" /> : <Text style={styles.buttonText}>Save and start</Text>}
          </Pressable>
          <Pressable onPress={signOut}>
            <Text style={styles.link}>Sign out</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'white' },
  flex: { flex: 1 },
  container: { padding: 24, gap: 12 },
  title: { fontSize: 28, fontWeight: '800' },
  photo: { alignItems: 'center', gap: 8, marginVertical: 8 },
  photoImage: { width: 120, height: 120, borderRadius: 60 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 14, fontSize: 16 },
  bio: { minHeight: 90, textAlignVertical: 'top' },
  error: { color: '#c92a2a' },
  button: { backgroundColor: '#e8590c', borderRadius: 12, padding: 16, alignItems: 'center' },
  disabled: { opacity: 0.5 },
  buttonText: { color: 'white', fontWeight: '700', fontSize: 16 },
  link: { textAlign: 'center', color: '#e8590c', padding: 8 },
});
