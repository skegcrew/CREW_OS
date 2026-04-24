import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
// Ensure we use the correct database ID configured by setup tools
export const db = getFirestore(app, (firebaseConfig as any).firestoreDatabaseId);
