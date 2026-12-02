// Connects to Firebase (Authentication + Cloud Firestore).
// If the config is still the placeholder, Firebase is skipped and the app works offline.

import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { firebaseConfig } from '../config/firebaseConfig';

export const isFirebaseConfigured = !firebaseConfig.apiKey.startsWith('PASTE_');

let app = null;
let auth = null;
let db = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  // AsyncStorage persistence keeps the user logged in after closing the app.
  auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  db = getFirestore(app);
}

export { app, auth, db };
