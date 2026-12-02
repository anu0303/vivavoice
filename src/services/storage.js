// Data layer. Offline-first:
// every write goes to the phone (AsyncStorage) first and is marked "pending".
// A sync step then uploads pending items to Firestore and marks them "synced".
// - Nothing is lost offline: pending items stay on the phone until upload succeeds.
// - No duplicates: every attempt has its own id and is written with setDoc(id),
//   so uploading the same attempt twice just overwrites the same document.
//
// Firestore structure:
//   users/{uid}                          profile: name, email, role (student | teacher)
//   users/{uid}/attempts/{attemptId}     one document per answer
//   users/{uid}/customQuestions/{id}     a student's private questions
//   users/{uid}/meta/prefs               bookmarks + settings
//   publishedQuestions/{id}              questions created by teachers (published or draft)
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
  where,
  limit,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';

const key = (name, uid) => `vivavoice_${name}_${uid}`;
const FEEDBACK_KEY = 'vivavoice_feedback_outbox';
const NETWORK_TIMEOUT = 8000;

async function readLocal(name, uid, fallback) {
  try {
    const raw = await AsyncStorage.getItem(key(name, uid));
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

async function writeLocal(name, uid, value) {
  await AsyncStorage.setItem(key(name, uid), JSON.stringify(value));
}

// Firestore keeps offline writes waiting forever, so we give every network call a time limit.
// If it times out, we treat the device as offline and try again later.
export function withTimeout(promise, ms = NETWORK_TIMEOUT) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);
}

export const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

// ---------------- User profile (role) ----------------
export async function saveProfile(user) {
  await AsyncStorage.setItem(key('profile', user.uid), JSON.stringify(user));
  if (isFirebaseConfigured) {
    try {
      await withTimeout(
        setDoc(doc(db, 'users', user.uid), {
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt || Date.now(),
        })
      );
    } catch (e) {
      console.log('Profile will sync later:', e.message);
    }
  }
}

export async function loadProfile(uid, fallback) {
  const local = await readLocal('profile', uid, null);
  if (local) return local;
  if (isFirebaseConfigured) {
    try {
      const snap = await withTimeout(getDoc(doc(db, 'users', uid)));
      if (snap.exists()) {
        const profile = { uid, ...snap.data() };
        await AsyncStorage.setItem(key('profile', uid), JSON.stringify(profile));
        return profile;
      }
    } catch (e) {}
  }
  // Accounts created before roles existed become students.
  const profile = { ...fallback, role: fallback.role || 'student', createdAt: fallback.createdAt || Date.now() };
  await saveProfile(profile);
  return profile;
}

// ---------------- Practice attempts ----------------
export async function getAttempts(uid) {
  const local = await readLocal('attempts', uid, null);
  if (local || !isFirebaseConfigured) return local || [];
  // New phone or reinstalled app: restore history from the cloud.
  try {
    const snap = await withTimeout(getDocs(query(collection(db, 'users', uid, 'attempts'), limit(1000))));
    const cloud = snap.docs
      .map((d) => ({ ...d.data(), id: d.data().id || d.id, synced: true }))
      .sort((a, b) => b.createdAt - a.createdAt);
    await writeLocal('attempts', uid, cloud);
    return cloud;
  } catch (e) {
    return [];
  }
}

export async function saveAttempt(uid, attempt) {
  const record = { ...attempt, id: newId(), createdAt: Date.now(), synced: false };
  const attempts = await readLocal('attempts', uid, []);
  attempts.unshift(record);
  await writeLocal('attempts', uid, attempts.slice(0, 1000));
  return record;
}

// Uploads everything still pending. Returns { pending, offline }.
export async function syncPending(uid) {
  if (!isFirebaseConfigured) return { pending: 0, offline: false, disabled: true };
  let offline = false;

  // 1. Answers
  const attempts = await readLocal('attempts', uid, []);
  const pendingAttempts = attempts.filter((a) => a.synced === false);
  for (const a of pendingAttempts) {
    if (offline) break;
    try {
      const { synced, ...data } = a;
      await withTimeout(setDoc(doc(db, 'users', uid, 'attempts', a.id), data));
      a.synced = true;
    } catch (e) {
      offline = true;
    }
  }
  if (pendingAttempts.length) {
    // Re-read so an answer saved while syncing is not lost, then apply the synced flags.
    const latest = await readLocal('attempts', uid, []);
    const done = new Set(pendingAttempts.filter((a) => a.synced).map((a) => a.id));
    await writeLocal(
      'attempts',
      uid,
      latest.map((a) => (done.has(a.id) ? { ...a, synced: true } : a))
    );
  }

  // 2. Custom question changes and deletions
  const queue = await readLocal('queue', uid, []);
  const remaining = [];
  for (const job of queue) {
    if (offline) {
      remaining.push(job);
      continue;
    }
    try {
      if (job.type === 'putCustom') await withTimeout(setDoc(doc(db, 'users', uid, 'customQuestions', job.data.id), job.data));
      if (job.type === 'deleteCustom') await withTimeout(deleteDoc(doc(db, 'users', uid, 'customQuestions', job.id)));
      if (job.type === 'prefs') await withTimeout(setDoc(doc(db, 'users', uid, 'meta', 'prefs'), job.data));
      if (job.type === 'testResult') await withTimeout(setDoc(doc(db, 'mockTests', job.testId, 'results', uid), job.data));
    } catch (e) {
      if (e.code === 'permission-denied') {
        // Not allowed any more (for example the teacher closed the test). Drop it instead of retrying forever.
        console.log('Sync rejected, dropped:', job.type);
      } else {
        offline = true;
        remaining.push(job);
      }
    }
  }
  await writeLocal('queue', uid, remaining);

  const stillPending = (await readLocal('attempts', uid, [])).filter((a) => a.synced === false).length + remaining.length;
  return { pending: stillPending, offline };
}

export async function countPending(uid) {
  const attempts = await readLocal('attempts', uid, []);
  const queue = await readLocal('queue', uid, []);
  return attempts.filter((a) => a.synced === false).length + queue.length;
}

async function enqueue(uid, job) {
  const queue = await readLocal('queue', uid, []);
  // Keep only the latest prefs job and the latest change for each question.
  const filtered = queue.filter((j) => {
    if (job.type === 'prefs') return j.type !== 'prefs';
    const jobId = job.data?.id || job.id;
    const otherId = j.data?.id || j.id;
    return otherId !== jobId;
  });
  filtered.push(job);
  await writeLocal('queue', uid, filtered);
}

// Deletes all practice history, on the phone and in the cloud.
export async function clearHistory(uid) {
  if (isFirebaseConfigured) {
    const snap = await withTimeout(getDocs(collection(db, 'users', uid, 'attempts')));
    for (const d of snap.docs) await withTimeout(deleteDoc(d.ref));
  }
  await writeLocal('attempts', uid, []);
}

// ---------------- Custom questions (private to the student) ----------------
export async function getCustomQuestions(uid) {
  const local = await readLocal('custom', uid, null);
  if (local || !isFirebaseConfigured) return local || [];
  try {
    const snap = await withTimeout(getDocs(collection(db, 'users', uid, 'customQuestions')));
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
  await enqueue(uid, { type: 'putCustom', data: question });
  return updated;
}

export async function deleteCustomQuestion(uid, id) {
  const list = await readLocal('custom', uid, []);
  const updated = list.filter((q) => q.id !== id);
  await writeLocal('custom', uid, updated);
  await enqueue(uid, { type: 'deleteCustom', id });
  return updated;
}

// ---------------- Teacher-published questions ----------------
// Students see questions with published == true. Teachers also see their own drafts.
// Cached on the phone so published questions can be practised offline.
export async function getPublishedQuestions(uid) {
  const cached = await readLocal('published', uid, []);
  if (!isFirebaseConfigured) return { list: cached, fromCache: true };
  try {
    const snap = await withTimeout(getDocs(query(collection(db, 'publishedQuestions'), where('published', '==', true))));
    const list = snap.docs.map((d) => d.data()).sort((a, b) => b.updatedAt - a.updatedAt);
    await writeLocal('published', uid, list);
    return { list, fromCache: false };
  } catch (e) {
    return { list: cached, fromCache: true };
  }
}

export async function getMyTeacherQuestions(uid) {
  const cached = await readLocal('teaching', uid, []);
  if (!isFirebaseConfigured) return cached;
  try {
    const snap = await withTimeout(getDocs(query(collection(db, 'publishedQuestions'), where('authorId', '==', uid))));
    const list = snap.docs.map((d) => d.data()).sort((a, b) => b.updatedAt - a.updatedAt);
    await writeLocal('teaching', uid, list);
    return list;
  } catch (e) {
    return cached;
  }
}

// Teacher actions need the internet, so the teacher sees a clear error instead of a silent failure.
export async function saveTeacherQuestion(uid, question) {
  if (!isFirebaseConfigured) throw new Error('Teacher questions need cloud sync (Firebase).');
  await withTimeout(setDoc(doc(db, 'publishedQuestions', question.id), question));
  return getMyTeacherQuestions(uid);
}

export async function deleteTeacherQuestion(uid, id) {
  if (!isFirebaseConfigured) throw new Error('Teacher questions need cloud sync (Firebase).');
  await withTimeout(deleteDoc(doc(db, 'publishedQuestions', id)));
  return getMyTeacherQuestions(uid);
}

// ---------------- Bookmarks and settings ----------------
export const DEFAULT_PREFS = { bookmarks: [], dailyGoal: 3, reminderHour: 19, reminderMinute: 0, joinedTests: [], testResults: {} };

export async function getPrefs(uid) {
  const local = await readLocal('prefs', uid, null);
  if (local) return { ...DEFAULT_PREFS, ...local };
  if (isFirebaseConfigured) {
    try {
      const snap = await withTimeout(getDoc(doc(db, 'users', uid, 'meta', 'prefs')));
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
  await enqueue(uid, { type: 'prefs', data: prefs });
  return prefs;
}

// ---------------- Feedback ----------------
export async function sendFeedback(user, type, message) {
  const record = { uid: user.uid, email: user.email, type, message, createdAt: Date.now() };
  if (isFirebaseConfigured) {
    try {
      await withTimeout(addDoc(collection(db, 'feedback'), record));
      return 'sent';
    } catch (e) {
      return 'queued'; // Firestore sends it when the connection returns (while the app is open)
    }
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

// ---------------- Mock tests (teacher → students) ----------------
// mockTests/{testId}                     the test: title, code, questions (copied), status
//   status: 'draft'  → only the teacher sees it; the teacher must take it once (preview) first
//           'live'   → students can join with the code and take it
//           'closed' → no new attempts; results stay visible to the teacher
// mockTests/{testId}/results/{studentUid} one result per student (latest + best score)

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I to avoid confusion

export function newTestCode() {
  let code = '';
  for (let i = 0; i < 6; i++) code += CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)];
  return code;
}

function needCloud() {
  if (!isFirebaseConfigured) throw new Error('Mock tests need cloud sync (Firebase).');
}

export async function saveTest(test) {
  needCloud();
  await withTimeout(setDoc(doc(db, 'mockTests', test.id), test));
}

export async function deleteTest(testId) {
  needCloud();
  await withTimeout(deleteDoc(doc(db, 'mockTests', testId)));
}

export async function getMyTests(uid) {
  const cached = await readLocal('mytests', uid, []);
  if (!isFirebaseConfigured) return cached;
  try {
    const snap = await withTimeout(getDocs(query(collection(db, 'mockTests'), where('authorId', '==', uid))));
    const list = snap.docs.map((d) => d.data()).sort((a, b) => b.updatedAt - a.updatedAt);
    await writeLocal('mytests', uid, list);
    return list;
  } catch (e) {
    return cached;
  }
}

// Students join with the code the teacher shared. Only live tests can be found.
export async function findTestByCode(code) {
  needCloud();
  const clean = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length !== 6) throw new Error('A test code has 6 letters and numbers.');
  const snap = await withTimeout(
    getDocs(query(collection(db, 'mockTests'), where('code', '==', clean), where('status', '==', 'live')))
  );
  if (snap.empty) throw new Error('No open test has this code. Check the code with your teacher.');
  return snap.docs[0].data();
}

// Re-reads a test the student already joined (to see if it was closed or updated).
export async function refreshTest(testId) {
  if (!isFirebaseConfigured) return null;
  try {
    const snap = await withTimeout(getDoc(doc(db, 'mockTests', testId)));
    return snap.exists() ? snap.data() : null;
  } catch (e) {
    return undefined; // offline: keep what we have
  }
}

// The student's result is queued like other data, so it is never lost offline.
export async function submitTestResult(uid, testId, result) {
  await enqueue(uid, { type: 'testResult', id: `result-${testId}`, testId, data: result });
}

export async function getTestResults(testId) {
  needCloud();
  const snap = await withTimeout(getDocs(collection(db, 'mockTests', testId, 'results')));
  return snap.docs.map((d) => d.data()).sort((a, b) => b.completedAt - a.completedAt);
}
