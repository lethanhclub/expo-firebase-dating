import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-dating';
const host = import.meta.env.VITE_EMULATOR_HOST || '127.0.0.1';

const app = initializeApp({ apiKey: 'demo-api-key', appId: 'demo-admin', projectId });

export const auth = getAuth(app);
export const db = getFirestore(app);

connectAuthEmulator(auth, `http://${host}:9399`, { disableWarnings: true });
connectFirestoreEmulator(db, host, 8380);
