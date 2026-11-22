// Scoring logic for VivaVoice.
// Simple, explainable, rule-based: no AI model.
//
// 1. Clean the spoken answer (lowercase, remove punctuation).
// 2. For each key point, check whether any of its variants appears in the answer.
// 3. Score = covered key points / total key points × 100.

export function normalize(text) {
  return (' ' + (text || '') + ' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ') // punctuation, hyphens etc. become spaces
    .replace(/\s+/g, ' ');
}

// A variant matches if it appears at the start of a word in the answer.
// "refer" matches "refers"/"reference", but "null" will not match inside "annul".
function containsVariant(normalizedAnswer, variant) {
  const v = normalize(variant).trim();
  if (!v) return false;
  return normalizedAnswer.includes(' ' + v);
}

export function scoreAnswer(question, answerText) {
  const answer = normalize(answerText);
  const covered = [];
  const missed = [];

  question.keyPoints.forEach((point) => {
    const hit = point.variants.some((variant) => containsVariant(answer, variant));
    (hit ? covered : missed).push(point.label);
  });

  const total = question.keyPoints.length;
  const score = total === 0 ? 0 : Math.round((covered.length / total) * 100);

  return { score, covered, missed, grade: getGrade(score) };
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
