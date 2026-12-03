import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, inMemoryPersistence, initializeAuth } from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore } from 'firebase/firestore';
import { connectStorageEmulator, getStorage } from 'firebase/storage';
import { Platform } from 'react-native';

/**
 * The app always talks to the local Firebase Emulator Suite, so no real project or keys are needed.
 * On a physical phone, set EXPO_PUBLIC_EMULATOR_HOST to your computer's LAN IP.
 */
const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'demo-dating';
const emulatorHost =
  process.env.EXPO_PUBLIC_EMULATOR_HOST || (Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1');

function setup() {
  const app = initializeApp({
    apiKey: 'demo-api-key',
    appId: 'demo-app-id',
    projectId,
    storageBucket: `${projectId}.appspot.com`,
  });
  // Memory persistence keeps the demo free of extra native modules. Use AsyncStorage in a real app.
  const auth = initializeAuth(app, { persistence: inMemoryPersistence });
  const db = initializeFirestore(app, { experimentalForceLongPolling: true });
  const storage = getStorage(app);

  connectAuthEmulator(auth, `http://${emulatorHost}:9399`, { disableWarnings: true });
  connectFirestoreEmulator(db, emulatorHost, 8380);
  connectStorageEmulator(storage, emulatorHost, 9199);
  return { auth, db, storage };
}

// Fast Refresh re-runs modules; connecting to the emulators twice throws, so keep one instance.
const globalForFirebase = globalThis as typeof globalThis & {
  __firebase?: ReturnType<typeof setup>;
};
globalForFirebase.__firebase ??= setup();

export const { auth, db, storage } = globalForFirebase.__firebase;
