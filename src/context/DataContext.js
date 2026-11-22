// Holds the logged-in user's data (attempts, custom questions, bookmarks, settings)
// so every screen shows the same, up-to-date information.
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { QUESTIONS } from '../data/questions';
import * as store from '../services/storage';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { user } = useAuth();
  const [attempts, setAttempts] = useState([]);
  const [customQuestions, setCustomQuestions] = useState([]);
  const [prefs, setPrefs] = useState(store.DEFAULT_PREFS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(false);
    if (!user) {
      setAttempts([]);
      setCustomQuestions([]);
      setPrefs(store.DEFAULT_PREFS);
      return;
    }
    Promise.all([store.getAttempts(user.uid), store.getCustomQuestions(user.uid), store.getPrefs(user.uid)]).then(
      ([a, c, p]) => {
        setAttempts(a);
        setCustomQuestions(c);
        setPrefs(p);
        setReady(true);
      }
    );
  }, [user?.uid]);

  const allQuestions = [...QUESTIONS, ...customQuestions];

  const getQuestion = useCallback((id) => allQuestions.find((q) => q.id === id), [allQuestions]);

  const questionsFor = useCallback(
    (subjectId) => {
      if (subjectId === 'saved') return allQuestions.filter((q) => prefs.bookmarks.includes(q.id));
      if (!subjectId) return allQuestions;
      return allQuestions.filter((q) => q.subject === subjectId);
    },
    [allQuestions, prefs.bookmarks]
  );

  async function recordAttempt(attempt) {
    const saved = await store.saveAttempt(user.uid, attempt);
    setAttempts((prev) => [saved, ...prev]);
    return saved;
  }

  async function addCustomQuestion(question) {
    setCustomQuestions(await store.saveCustomQuestion(user.uid, question));
  }

  async function removeCustomQuestion(id) {
    setCustomQuestions(await store.deleteCustomQuestion(user.uid, id));
    if (prefs.bookmarks.includes(id)) updatePrefs({ bookmarks: prefs.bookmarks.filter((b) => b !== id) });
  }

  async function updatePrefs(changes) {
    const next = { ...prefs, ...changes };
    setPrefs(next);
    await store.savePrefs(user.uid, next);
  }

  function toggleBookmark(id) {
    const has = prefs.bookmarks.includes(id);
    updatePrefs({ bookmarks: has ? prefs.bookmarks.filter((b) => b !== id) : [id, ...prefs.bookmarks] });
    return !has;
  }

  return (
    <DataContext.Provider
      value={{
        ready,
        attempts,
        customQuestions,
        prefs,
        allQuestions,
        getQuestion,
        questionsFor,
        recordAttempt,
        addCustomQuestion,
        removeCustomQuestion,
        updatePrefs,
        toggleBookmark,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);

// Picks n random questions (no repeats) from a list.
export function pickRandom(list, n) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}
