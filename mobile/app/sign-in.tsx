import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { auth } from '../src/firebase';

// Created by `npm run seed`. They only exist in the local emulator.
const DEMO_ACCOUNTS = [
  { label: 'Alice', email: 'alice@demo.dev' },
  { label: 'Bob', email: 'bob@demo.dev' },
];
const DEMO_PASSWORD = 'password123';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message.replace('Firebase: ', '') : 'Something went wrong.');
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Text style={styles.title}>Spark</Text>
        <Text style={styles.subtitle}>A dating app sample with Expo and Firebase</Text>

        <TextInput
          style={styles.input}
          placeholder="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Password (6+ characters)"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        {error && <Text style={styles.error}>{error}</Text>}

        <Pressable
          style={[styles.button, busy && styles.disabled]}
          disabled={busy}
          onPress={() => run(() => signInWithEmailAndPassword(auth, email.trim(), password))}
        >
          {busy ? <ActivityIndicator color="white" /> : <Text style={styles.buttonText}>Sign in</Text>}
        </Pressable>
        <Pressable
          disabled={busy}
          onPress={() => run(() => createUserWithEmailAndPassword(auth, email.trim(), password))}
        >
          <Text style={styles.link}>Create an account</Text>
        </Pressable>

        <View style={styles.demo}>
          <Text style={styles.demoLabel}>Demo accounts (run `npm run seed` first)</Text>
          <View style={styles.demoRow}>
            {DEMO_ACCOUNTS.map((account) => (
              <Pressable
                key={account.email}
                style={styles.demoButton}
                disabled={busy}
                onPress={() => run(() => signInWithEmailAndPassword(auth, account.email, DEMO_PASSWORD))}
              >
                <Text style={styles.demoButtonText}>Sign in as {account.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'white' },
  container: { flex: 1, padding: 24, justifyContent: 'center', gap: 12 },
  title: { fontSize: 40, fontWeight: '800', color: '#e8590c' },
  subtitle: { fontSize: 15, color: '#666', marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 14, fontSize: 16 },
  error: { color: '#c92a2a' },
  button: { backgroundColor: '#e8590c', borderRadius: 12, padding: 16, alignItems: 'center' },
  disabled: { opacity: 0.6 },
  buttonText: { color: 'white', fontWeight: '700', fontSize: 16 },
  link: { textAlign: 'center', color: '#e8590c', padding: 8 },
  demo: { marginTop: 24, gap: 8 },
  demoLabel: { color: '#888', fontSize: 13, textAlign: 'center' },
  demoRow: { flexDirection: 'row', gap: 8 },
  demoButton: { flex: 1, borderWidth: 1, borderColor: '#e8590c', borderRadius: 12, padding: 12 },
  demoButtonText: { color: '#e8590c', textAlign: 'center', fontWeight: '600' },
});
