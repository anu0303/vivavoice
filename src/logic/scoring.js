// Scoring logic for VivaVoice.
// Rule-based and explainable: no AI model is used to score answers.
//
// 1. Clean the answer (lowercase, remove punctuation).
// 2. For each key point, check whether any of its variants (accepted phrasings) appears.
// 3. Score = covered key points / total key points x 100.
// 4. Very short answers (a list of keywords) are capped, because a viva answer must be explained.

export function normalize(text) {
  return (' ' + (text || '') + ' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ') // punctuation, hyphens etc. become spaces
    .replace(/\s+/g, ' ');
}

export const SCORING_METHOD = 'Rule-based key-point check';
const MIN_WORDS = 6; // answers shorter than this are treated as a keyword list
const SHORT_ANSWER_CAP = 50;

// How a variant is matched:
// - Short single words (5 letters or fewer) must match a whole word, or its plural.
//   So "state" does not match "statement" and "port" does not match "portal".
// - Longer words and phrases match at the start of a word, so stems work:
//   "synchroni" matches "synchronization", "refer" matches "reference".
// Articles are ignored when matching, so "same name as the class" matches "same name as class".
function withoutArticles(text) {
  return text.replace(/ (the|a|an)(?= )/g, '').replace(/\s+/g, ' ');
}

function containsVariant(normalizedAnswer, variant) {
  const v = withoutArticles(normalize(variant)).trim();
  if (!v) return false;
  const singleShortWord = !v.includes(' ') && v.length <= 5;
  if (singleShortWord) {
    return (
      normalizedAnswer.includes(' ' + v + ' ') ||
      normalizedAnswer.includes(' ' + v + 's ') ||
      normalizedAnswer.includes(' ' + v + 'es ')
    );
  }
  return normalizedAnswer.includes(' ' + v);
}

export function countWords(text) {
  const t = normalize(text).trim();
  return t ? t.split(' ').length : 0;
}

export function scoreAnswer(question, answerText) {
  const answer = withoutArticles(normalize(answerText));
  const covered = [];
  const missed = [];

  question.keyPoints.forEach((point) => {
    const hit = point.variants.some((variant) => containsVariant(answer, variant));
    (hit ? covered : missed).push(point.label);
  });

  const total = question.keyPoints.length;
  let score = total === 0 ? 0 : Math.round((covered.length / total) * 100);
  const words = countWords(answerText);
  const tooShort = words < MIN_WORDS;
  if (tooShort) score = Math.min(score, SHORT_ANSWER_CAP);

  return {
    score,
    covered,
    missed,
    tooShort,
    grade: getGrade(score),
    suggestions: buildSuggestions(missed, score, words, tooShort),
    method: SCORING_METHOD,
  };
}

// Plain-language tips shown under the score.
export function buildSuggestions(missed, score, words, tooShort) {
  const tips = [];
  if (tooShort) tips.push(`Your answer was only ${words} word${words === 1 ? '' : 's'}. Explain the idea in 2 to 3 full sentences.`);
  missed.slice(0, 3).forEach((m) => tips.push(`Mention: ${m.charAt(0).toLowerCase() + m.slice(1)}.`));
  if (missed.length > 3) tips.push(`${missed.length - 3} more point${missed.length - 3 === 1 ? '' : 's'} missed. Read the model answer.`);
  if (!tooShort && score >= 80 && words < 25) tips.push('Good coverage. Add a short example to make the answer stronger.');
  if (score === 100 && words >= 25) tips.push('Complete answer. Practise saying it within a minute.');
  return tips;
}

export function getGrade(score) {
  if (score >= 80) return { label: 'Viva ready', color: '#1F9D63', message: 'You covered the important points.' };
  if (score >= 50) return { label: 'Almost there', color: '#C9820F', message: 'Add the missed points and try once more.' };
  return { label: 'Needs practice', color: '#CF4339', message: 'Listen to the model answer, then try again.' };
}

// Average score per subject, from a list of attempts.
// Used for the Progress screen and the "weakest subject" card on Home.
export function subjectStats(attempts) {
  const stats = {};
  attempts.forEach((a) => {
    if (!stats[a.subject]) stats[a.subject] = { total: 0, count: 0 };
    stats[a.subject].total += a.score;
    stats[a.subject].count += 1;
  });
  Object.keys(stats).forEach((s) => {
    stats[s].average = Math.round(stats[s].total / stats[s].count);
  });
  return stats;
}

export function weakestSubject(attempts) {
  const stats = subjectStats(attempts);
  let weakest = null;
  Object.keys(stats).forEach((s) => {
    if (!weakest || stats[s].average < stats[weakest].average) weakest = s;
  });
  return weakest ? { subject: weakest, average: stats[weakest].average } : null;
}

// Consecutive days (ending today or yesterday) with at least one attempt.
export function practiceStreak(attempts) {
  const days = new Set(attempts.map((a) => new Date(a.createdAt).toDateString()));
  let streak = 0;
  const day = new Date();
  if (!days.has(day.toDateString())) day.setDate(day.getDate() - 1);
  while (days.has(day.toDateString())) {
    streak += 1;
    day.setDate(day.getDate() - 1);
  }
  return streak;
}

// ---------- Speaking analytics (only for voice answers) ----------
// Filler words that make an answer sound unprepared in a viva.
const FILLERS = ['um', 'umm', 'uh', 'uhh', 'like', 'basically', 'actually', 'you know', 'i mean', 'kind of', 'sort of'];

export function analyzeSpeech(text, seconds) {
  const clean = normalize(text);
  const words = clean.trim() ? clean.trim().split(' ').length : 0;
  let fillerCount = 0;
  FILLERS.forEach((f) => {
    const matches = clean.split(' ' + f + ' ').length - 1;
    fillerCount += matches;
  });
  const minutes = seconds / 60;
  const wpm = minutes > 0.1 ? Math.round(words / minutes) : 0;

  let paceTip = 'Good pace. Clear and easy to follow.';
  if (wpm && wpm < 90) paceTip = 'A bit slow. Try to speak more confidently.';
  if (wpm > 170) paceTip = 'Too fast. Slow down so the examiner can follow.';

  return { words, wpm, fillerCount, seconds: Math.round(seconds), paceTip };
}

// ---------- Progress helpers ----------
const dayKey = (t) => new Date(t).toDateString();

export function answersToday(attempts) {
  const today = dayKey(Date.now());
  return attempts.filter((a) => dayKey(a.createdAt) === today).length;
}

// Number of answers on each of the last 7 days, oldest first.
export function weeklyActivity(attempts) {
  const letters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toDateString();
    days.push({
      label: i === 0 ? 'Today' : letters[d.getDay()],
      count: attempts.filter((a) => dayKey(a.createdAt) === key).length,
    });
  }
  return days;
}

// Best score for every question the user has answered.
export function bestScores(attempts) {
  const best = {};
  attempts.forEach((a) => {
    if (best[a.questionId] === undefined || a.score > best[a.questionId]) best[a.questionId] = a.score;
  });
  return best;
}

export function formatDay(t) {
  const d = new Date(t);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d.getDate()} ${months[d.getMonth()]}`;
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

// Strongest subject (highest average). Needs at least 2 subjects practised to be meaningful.
export function strongestSubject(attempts) {
  const stats = subjectStats(attempts);
  let best = null;
  Object.keys(stats).forEach((s) => {
    if (!best || stats[s].average > stats[best].average) best = s;
  });
  return best ? { subject: best, average: stats[best].average } : null;
}

// Score of each of the last n answers, oldest first (for the trend chart).
export function scoreTrend(attempts, n = 12) {
  return attempts
    .slice(0, n)
    .reverse()
    .map((a) => a.score);
}

// Average of the first 5 answers compared with the latest 5. Needs at least 6 answers.
export function improvement(attempts) {
  if (attempts.length < 6) return null;
  const sorted = [...attempts].sort((a, b) => a.createdAt - b.createdAt);
  const avg = (list) => Math.round(list.reduce((s, a) => s + a.score, 0) / list.length);
  const first = avg(sorted.slice(0, 5));
  const latest = avg(sorted.slice(-5));
  return { first, latest, change: latest - first };
}
