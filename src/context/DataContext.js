// Holds the logged-in user's data (attempts, questions, bookmarks, settings, sync status)
// so every screen shows the same, up-to-date information.
import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { AppState } from 'react-native';
import { useAuth } from './AuthContext';
import { QUESTIONS } from '../data/questions';
import * as store from '../services/storage';
import { isFirebaseConfigured } from '../services/firebase';

const DataContext = createContext(null);
const RETRY_MS = 30000;

export function DataProvider({ children }) {
  const { user } = useAuth();
  const [attempts, setAttempts] = useState([]);
  const [customQuestions, setCustomQuestions] = useState([]);
  const [publishedQuestions, setPublishedQuestions] = useState([]);
  const [teachingQuestions, setTeachingQuestions] = useState([]);
  const [myTests, setMyTests] = useState([]); // teacher's mock tests
  const [prefs, setPrefs] = useState(store.DEFAULT_PREFS);
  const [ready, setReady] = useState(false);
  // sync.state: 'local' (no cloud), 'synced', 'syncing', 'offline'
  const [sync, setSync] = useState({ state: isFirebaseConfigured ? 'synced' : 'local', pending: 0 });
  const syncing = useRef(false);
  const isTeacher = user?.role === 'teacher';

  const syncNow = useCallback(async () => {
    if (!user || !isFirebaseConfigured || syncing.current) return;
    syncing.current = true;
    const pendingBefore = await store.countPending(user.uid);
    if (pendingBefore > 0) setSync({ state: 'syncing', pending: pendingBefore });
    try {
      const result = await store.syncPending(user.uid);
      setSync({ state: result.offline ? 'offline' : 'synced', pending: result.pending });
      if (!result.offline) {
        // Refresh synced flags shown in history and the teachers' published questions.
        setAttempts(await store.getAttempts(user.uid));
        const pub = await store.getPublishedQuestions(user.uid);
        setPublishedQuestions(pub.list);
      }
    } finally {
      syncing.current = false;
    }
  }, [user?.uid]);

  // Load everything when the user changes.
  useEffect(() => {
    setReady(false);
    if (!user) {
      setAttempts([]);
      setCustomQuestions([]);
      setPublishedQuestions([]);
      setTeachingQuestions([]);
      setMyTests([]);
      setPrefs(store.DEFAULT_PREFS);
      return;
    }
    let cancelled = false;
    (async () => {
      const [a, c, p] = await Promise.all([
        store.getAttempts(user.uid),
        store.getCustomQuestions(user.uid),
        store.getPrefs(user.uid),
      ]);
      if (cancelled) return;
      setAttempts(a);
      setCustomQuestions(c);
      setPrefs(p);
      setReady(true);
      // Network work happens after the app is shown, so a slow connection never blocks the user.
      const pub = await store.getPublishedQuestions(user.uid);
      if (!cancelled) setPublishedQuestions(pub.list);
      if (user.role === 'teacher') {
        const mine = await store.getMyTeacherQuestions(user.uid);
        if (!cancelled) setTeachingQuestions(mine);
        const tests = await store.getMyTests(user.uid);
        if (!cancelled) setMyTests(tests);
      }
      syncNow();
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.uid, user?.role]);

  // Retry while something is waiting, and whenever the app comes back to the foreground.
  useEffect(() => {
    if (!user || !isFirebaseConfigured) return;
    const timer = setInterval(() => {
      if (sync.pending > 0 || sync.state === 'offline') syncNow();
    }, RETRY_MS);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && syncNow());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [user?.uid, sync.pending, sync.state, syncNow]);

  // Built-in questions + the student's own + teacher-published (no duplicates by id).
  const allQuestions = (() => {
    const seen = new Set();
    return [...QUESTIONS, ...customQuestions, ...publishedQuestions, ...teachingQuestions].filter((q) => {
      if (seen.has(q.id)) return false;
      seen.add(q.id);
      return true;
    });
  })();

  // Questions inside mock tests are copies, so a test still works if the teacher later edits a question.
  const testQuestions = [...(prefs.joinedTests || []), ...myTests].flatMap((t) => t.questions || []);

  const getQuestion = useCallback(
    (id) => allQuestions.find((q) => q.id === id) || testQuestions.find((q) => q.id === id),
    [allQuestions, testQuestions]
  );

  const questionsFor = useCallback(
    (subjectId) => {
      if (subjectId === 'saved') return allQuestions.filter((q) => prefs.bookmarks.includes(q.id));
      if (subjectId === 'teacher') return publishedQuestions;
      if (subjectId === 'custom') return customQuestions;
      if (!subjectId) return allQuestions;
      // A subject shows built-in questions plus teacher-published questions for that subject.
      return [...QUESTIONS, ...publishedQuestions].filter((q) => q.subject === subjectId);
    },
    [allQuestions, prefs.bookmarks, publishedQuestions, customQuestions]
  );

  async function recordAttempt(attempt) {
    const saved = await store.saveAttempt(user.uid, attempt);
    setAttempts((prev) => [saved, ...prev]);
    syncNow();
    return saved;
  }

  async function addCustomQuestion(question) {
    setCustomQuestions(await store.saveCustomQuestion(user.uid, question));
    syncNow();
  }

  async function removeCustomQuestion(id) {
    setCustomQuestions(await store.deleteCustomQuestion(user.uid, id));
    if (prefs.bookmarks.includes(id)) updatePrefs({ bookmarks: prefs.bookmarks.filter((b) => b !== id) });
    syncNow();
  }

  async function saveTeacherQuestion(question) {
    const mine = await store.saveTeacherQuestion(user.uid, question);
    setTeachingQuestions(mine);
    const pub = await store.getPublishedQuestions(user.uid);
    setPublishedQuestions(pub.list);
  }

  async function deleteTeacherQuestion(id) {
    const mine = await store.deleteTeacherQuestion(user.uid, id);
    setTeachingQuestions(mine);
    setPublishedQuestions((prev) => prev.filter((q) => q.id !== id));
  }

  async function refreshTeaching() {
    setTeachingQuestions(await store.getMyTeacherQuestions(user.uid));
  }

  async function updatePrefs(changes) {
    const next = { ...prefs, ...changes };
    setPrefs(next);
    await store.savePrefs(user.uid, next);
    syncNow();
  }

  function toggleBookmark(id) {
    const has = prefs.bookmarks.includes(id);
    updatePrefs({ bookmarks: has ? prefs.bookmarks.filter((b) => b !== id) : [id, ...prefs.bookmarks] });
    return !has;
  }

  // ----- Mock tests: teacher -----
  async function saveTest(test) {
    await store.saveTest({ ...test, updatedAt: Date.now() });
    setMyTests(await store.getMyTests(user.uid));
  }

  async function deleteTest(testId) {
    await store.deleteTest(testId);
    setMyTests((prev) => prev.filter((t) => t.id !== testId));
  }

  async function refreshMyTests() {
    setMyTests(await store.getMyTests(user.uid));
  }

  // ----- Mock tests: student -----
  async function joinTest(code) {
    const test = await store.findTestByCode(code);
    const others = (prefs.joinedTests || []).filter((t) => t.id !== test.id);
    await updatePrefs({ joinedTests: [test, ...others] });
    return test;
  }

  async function leaveTest(testId) {
    await updatePrefs({ joinedTests: (prefs.joinedTests || []).filter((t) => t.id !== testId) });
  }

  // Checks joined tests for changes (closed or deleted by the teacher).
  async function refreshJoinedTests() {
    const list = prefs.joinedTests || [];
    if (!list.length) return;
    const updated = [];
    let changed = false;
    for (const t of list) {
      const fresh = await store.refreshTest(t.id);
      if (fresh === undefined) updated.push(t); // offline: keep
      else if (fresh === null) updated.push({ ...t, status: 'removed' }), (changed = true);
      else {
        if (fresh.status !== t.status || fresh.updatedAt !== t.updatedAt) changed = true;
        updated.push(fresh);
      }
    }
    if (changed) await updatePrefs({ joinedTests: updated });
  }

  // Called at the end of a test. Skipped questions count as 0.
  // Teachers taking their own test only record it as a check (preview); nothing is sent to results.
  async function finishTest(testId, results) {
    const test = [...myTests, ...(prefs.joinedTests || [])].find((t) => t.id === testId);
    if (!test) return null;
    const total = test.questions.length;
    const score = Math.round(results.reduce((s, r) => s + (r.score || 0), 0) / total);

    if (test.authorId === user.uid) {
      await saveTest({ ...test, previewedAt: Date.now(), previewScore: score });
      return { score, preview: true };
    }

    const before = prefs.testResults?.[testId] || { attempts: 0, best: 0 };
    const mine = {
      best: Math.max(before.best || 0, score),
      latest: score,
      attempts: (before.attempts || 0) + 1,
      completedAt: Date.now(),
    };
    await updatePrefs({ testResults: { ...(prefs.testResults || {}), [testId]: mine } });
    await store.submitTestResult(user.uid, testId, {
      uid: user.uid,
      name: user.name,
      email: user.email,
      testId,
      latestScore: score,
      bestScore: mine.best,
      attempts: mine.attempts,
      answered: results.filter((r) => r.score !== null).length,
      total,
      perQuestion: results.map((r) => ({ questionId: r.questionId, score: r.score === null ? 0 : r.score })),
      completedAt: mine.completedAt,
    });
    syncNow();
    return { score, preview: false };
  }

  async function clearHistory() {
    await store.clearHistory(user.uid);
    setAttempts([]);
    setSync((s) => ({ ...s, pending: 0 }));
  }

  return (
    <DataContext.Provider
      value={{
        ready,
        attempts,
        customQuestions,
        publishedQuestions,
        teachingQuestions,
        myTests,
        joinedTests: prefs.joinedTests || [],
        testResults: prefs.testResults || {},
        saveTest,
        deleteTest,
        refreshMyTests,
        joinTest,
        leaveTest,
        refreshJoinedTests,
        finishTest,
        prefs,
        sync,
        isTeacher,
        allQuestions,
        getQuestion,
        questionsFor,
        recordAttempt,
        addCustomQuestion,
        removeCustomQuestion,
        saveTeacherQuestion,
        deleteTeacherQuestion,
        refreshTeaching,
        updatePrefs,
        toggleBookmark,
        clearHistory,
        syncNow,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickRandom(list, n) {
  return shuffle(list).slice(0, n);
}

// Picks n questions while avoiding repetition:
// first questions never practised, then the ones practised longest ago.
export function pickFresh(list, n, attempts) {
  const lastSeen = {};
  attempts.forEach((a) => {
    if (!lastSeen[a.questionId] || a.createdAt > lastSeen[a.questionId]) lastSeen[a.questionId] = a.createdAt;
  });
  const fresh = shuffle(list.filter((q) => !lastSeen[q.id]));
  const seen = list.filter((q) => lastSeen[q.id]).sort((a, b) => lastSeen[a.id] - lastSeen[b.id]);
  return [...fresh, ...seen].slice(0, n);
}
