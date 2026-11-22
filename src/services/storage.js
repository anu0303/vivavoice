// Data layer. Offline-first:
// every write goes to the phone (AsyncStorage) first, then syncs to Firestore in the background.
// The user never waits for the network, and the app keeps working without internet.
//
// Firestore structure:
//   users/{uid}/attempts/{autoId}        one document per answer
//   users/{uid}/customQuestions/{id}     questions the student created
//   users/{uid}/meta/prefs               bookmarks + settings
//   feedback/{autoId}                    bug reports and suggestions

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  setDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';

const key = (name, uid) => `vivavoice_${name}_${uid}`;
const FEEDBACK_KEY = 'vivavoice_feedback_outbox';

async function readLocal(name, uid, fallback) {
  const raw = await AsyncStorage.getItem(key(name, uid));
  return raw ? JSON.parse(raw) : fallback;
}

async function writeLocal(name, uid, value) {
  await AsyncStorage.setItem(key(name, uid), JSON.stringify(value));
}

// Background cloud write. Offline, Firestore queues it and sends it when the internet is back.
function syncToCloud(promiseFactory) {
  if (!isFirebaseConfigured) return;
  try {
    promiseFactory().catch((e) => console.log('Cloud sync failed, kept on phone:', e.message));
  } catch (e) {
    console.log('Cloud sync failed, kept on phone:', e.message);
  }
}

// ---------------- Practice attempts ----------------
export async function getAttempts(uid) {
  const local = await readLocal('attempts', uid, null);
  if (local || !isFirebaseConfigured) return local || [];
  // New phone or reinstalled app: restore history from the cloud.
  try {
    const q = query(collection(db, 'users', uid, 'attempts'), orderBy('createdAt', 'desc'), limit(500));
    const snap = await getDocs(q);
    const cloud = snap.docs.map((d) => d.data());
    await writeLocal('attempts', uid, cloud);
    return cloud;
  } catch (e) {
    return [];
  }
}

export async function saveAttempt(uid, attempt) {
  const record = { ...attempt, createdAt: Date.now() };
  const attempts = await readLocal('attempts', uid, []);
  attempts.unshift(record);
  await writeLocal('attempts', uid, attempts.slice(0, 500));
  syncToCloud(() => addDoc(collection(db, 'users', uid, 'attempts'), record));
  return record;
}

// ---------------- Custom questions ----------------
export async function getCustomQuestions(uid) {
  const local = await readLocal('custom', uid, null);
  if (local || !isFirebaseConfigured) return local || [];
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'customQuestions'));
    const cloud = snap.docs.map((d) => d.data()).sort((a, b) => b.createdAt - a.createdAt);
    await writeLocal('custom', uid, cloud);
    return cloud;
  } catch (e) {
    return [];
  }
}

export async function saveCustomQuestion(uid, question) {
  const list = await readLocal('custom', uid, []);
  const updated = [question, ...list.filter((q) => q.id !== question.id)];
  await writeLocal('custom', uid, updated);
  syncToCloud(() => setDoc(doc(db, 'users', uid, 'customQuestions', question.id), question));
  return updated;
}

export async function deleteCustomQuestion(uid, id) {
  const list = await readLocal('custom', uid, []);
  const updated = list.filter((q) => q.id !== id);
  await writeLocal('custom', uid, updated);
  syncToCloud(() => deleteDoc(doc(db, 'users', uid, 'customQuestions', id)));
  return updated;
}

// ---------------- Bookmarks and settings ----------------
export const DEFAULT_PREFS = { bookmarks: [], dailyGoal: 3, reminderHour: 19 };

export async function getPrefs(uid) {
  const local = await readLocal('prefs', uid, null);
  if (local) return { ...DEFAULT_PREFS, ...local };
  if (isFirebaseConfigured) {
    try {
      const snap = await getDoc(doc(db, 'users', uid, 'meta', 'prefs'));
      if (snap.exists()) {
        const cloud = { ...DEFAULT_PREFS, ...snap.data() };
        await writeLocal('prefs', uid, cloud);
        return cloud;
      }
    } catch (e) {}
  }
  return DEFAULT_PREFS;
}

export async function savePrefs(uid, prefs) {
  await writeLocal('prefs', uid, prefs);
  syncToCloud(() => setDoc(doc(db, 'users', uid, 'meta', 'prefs'), prefs));
  return prefs;
}

// ---------------- Feedback ----------------
export async function sendFeedback(user, type, message) {
  const record = { uid: user.uid, email: user.email, type, message, createdAt: Date.now() };
  if (isFirebaseConfigured) {
    // Wait at most 8 seconds. Offline, Firestore still sends it later.
    const timeout = new Promise((resolve) => setTimeout(() => resolve('queued'), 8000));
    return Promise.race([addDoc(collection(db, 'feedback'), record).then(() => 'sent'), timeout]);
  }
  const raw = await AsyncStorage.getItem(FEEDBACK_KEY);
  const list = raw ? JSON.parse(raw) : [];
  list.push(record);
  await AsyncStorage.setItem(FEEDBACK_KEY, JSON.stringify(list));
  return 'saved';
}

// ---------------- Onboarding flag ----------------
export async function hasSeenOnboarding() {
  return (await AsyncStorage.getItem('vivavoice_onboarded')) === 'yes';
}

export async function markOnboardingSeen() {
  await AsyncStorage.setItem('vivavoice_onboarded', 'yes');
}
