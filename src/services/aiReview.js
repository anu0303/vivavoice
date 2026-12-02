// AI review of a student's answer, using Google's Gemini through Firebase AI Logic.
//
// Why Firebase AI Logic: the app never contains a Gemini API key. Requests go through Firebase,
// which holds the key on its servers. (Set up once: Firebase console → AI Logic → Get started →
// Gemini Developer API. No billing needed.)
//
// How it fits with the rule-based score:
// - The rule-based key-point score is always shown first: instant, offline and explainable.
// - The AI review is extra: it reads this student's own answer for meaning, not just keywords,
//   and explains what was right, what is missing and how to say it better.
// - If the AI is unavailable (offline, not set up, quota), the app still works with the rule-based score.

import { getAI, getGenerativeModel, GoogleAIBackend, Schema } from 'firebase/ai';
import { app, isFirebaseConfigured } from './firebase';

export const AI_MODEL = 'gemini-3.5-flash-lite'; // stable, no billing required
const TIMEOUT_MS = 20000;

let model = null;

function getModel() {
  if (!isFirebaseConfigured) throw new Error('AI review needs Firebase.');
  if (!model) {
    const ai = getAI(app, { backend: new GoogleAIBackend() });
    model = getGenerativeModel(ai, {
      model: AI_MODEL,
      generationConfig: {
        temperature: 0.2, // consistent marking
        responseMimeType: 'application/json',
        responseSchema: Schema.object({
          properties: {
            score: Schema.integer({ description: 'Score from 0 to 100 for how well the answer covers the expected ideas' }),
            covered: Schema.array({ items: Schema.string(), description: 'Key points the student explained correctly, in short phrases' }),
            missing: Schema.array({ items: Schema.string(), description: 'Key points missing or explained wrongly, in short phrases' }),
            mistakes: Schema.array({ items: Schema.string(), description: 'Factual mistakes in the answer, empty if none' }),
            feedback: Schema.string({ description: 'Two or three sentences of friendly, specific feedback for this student' }),
            betterAnswer: Schema.string({ description: 'A short improved version of the student answer, in simple spoken English, under 80 words' }),
          },
        }),
      },
    });
  }
  return model;
}

function buildPrompt(question, answer) {
  const points = question.keyPoints.map((p, i) => `${i + 1}. ${p.label}`).join('\n');
  return `You are a fair viva examiner for Indian college students (MCA, BCA, engineering).
Mark the student's spoken answer. It was converted from speech to text, so ignore small spelling or grammar errors
and judge the meaning. Give credit when an idea is explained in different words.
Do not give credit for unrelated words or for listing keywords without explaining them.

Question: ${question.question}

Key points a complete answer should cover:
${points}

Model answer for reference:
${question.modelAnswer}

Student's answer:
"""${answer}"""

Return JSON only.`;
}

export async function reviewAnswer(question, answer) {
  const m = getModel();
  const request = m.generateContent(buildPrompt(question, answer));
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS));
  const result = await Promise.race([request, timeout]);
  const data = JSON.parse(result.response.text());
  return {
    score: Math.max(0, Math.min(100, Math.round(Number(data.score) || 0))),
    covered: Array.isArray(data.covered) ? data.covered : [],
    missing: Array.isArray(data.missing) ? data.missing : [],
    mistakes: Array.isArray(data.mistakes) ? data.mistakes : [],
    feedback: String(data.feedback || ''),
    betterAnswer: String(data.betterAnswer || ''),
  };
}

// Turns technical errors into a message the student understands.
export function aiErrorMessage(e) {
  const text = `${e?.code || ''} ${e?.message || ''}`.toLowerCase();
  if (text.includes('timeout') || text.includes('network') || text.includes('fetch')) return 'AI review needs the internet. Your key-point score above still counts.';
  if (text.includes('api-not-enabled') || text.includes('not been used') || text.includes('disabled') || text.includes('403'))
    return 'AI review is not switched on in Firebase yet (AI Logic → Gemini Developer API).';
  if (text.includes('quota') || text.includes('429') || text.includes('resource')) return 'AI review limit reached for now. Try again in a minute.';
  return 'AI review is not available right now. Your key-point score above still counts.';
}
