# VivaVoice

**Know the answer? Now learn to say it.**

VivaVoice is a speaking-practice app for college vivas, technical interviews and placement interviews.
The app asks a question out loud, the student answers by speaking (or typing), and the app shows which
key points were covered, which were missed, how to improve, and a model answer.

Built with React Native (Expo SDK 58) and Firebase. Theme 2: Campus & Youth Empowerment.

---

## 1. Features

**Practice**
- Voice answers with live transcription and a live voice-level meter (installed APK only, see section 5)
- Typed answers as an alternative, with the answer box kept above the keyboard
- Questions and model answers read aloud (text-to-speech), with replay
- Answer timer, speaking pace (words per minute) and filler-word count for voice answers
- Quick question (one question you have not practised recently)
- Mock viva: choose subject, difficulty (Easy / Medium / Hard) and length (3, 5 or 10), with skip and a session summary
- Questions are picked to avoid repetition: never-practised questions first, then the oldest practised

**Questions**
- 35 built-in questions in 7 subjects: Java & OOP, DBMS, Data Structures, Operating Systems,
  Computer Networks, Mobile App Dev, Interview & HR
- Every question has a subject, topic and difficulty level
- Search across all questions, and filter by practice status, topic and difficulty
- Bookmarks (Saved questions)
- Students can add private practice questions with their own key points
- Teachers can create, edit, publish, unpublish and delete class questions (Teach tab);
  students practise published questions under "From your teachers" and inside each subject

**Teachers and students see different apps**
- Student tabs: Home, Library, Tests, Progress, Profile
- Teacher tabs: Home (class overview), Tests, Questions, Progress (My students / My practice), Profile

**Mock tests (teacher → students)**
1. The teacher creates a test: title + 2 to 15 questions from the question bank or their own questions
   The teacher can also write a new question right inside Create Test; it is ticked automatically
2. The teacher chooses: try the test herself first (optional, not counted in results) or give access straight away
3. Each test gets a clickable link (https://<project>.web.app/join/CODE) and a 6-character code
4. Share on WhatsApp, by email, or through the phone's share menu (SMS, Telegram, Gmail...)
5. Students tap the link: VivaVoice opens and joins the test automatically (or they type the code in Tests).
   Works offline once joined; the result uploads later
6. The teacher sees each student's best and latest score, attempts, class average and the hardest questions,
   and can close, reopen, edit or delete the test. Editing the questions sends the test back to draft for re-checking

**Feedback on answers: rule-based score + AI review**
- Key-point score (rule-based): instant, works offline, explainable. This is the saved score.
- AI review (Google Gemini via Firebase AI Logic): reads the student's own answer for meaning,
  lists what was right, what is missing and any mistakes, and suggests a better way to say it.
  The app contains no Gemini API key; requests go through Firebase. If AI is unavailable,
  the key-point score still works. Model: `gemini-3.5-flash-lite` (no billing needed).

**Rule-based details**
- Score, key points covered and missed, model answer
- "How to improve" tips (missed points, too-short answers, adding examples)
- Accepted phrasings per key point, so different wordings of the same idea count
- Short words must match a whole word, so unrelated words do not earn marks
  (for example "state" does not match "statement", "port" does not match "portal")
- Answers under 6 words are capped at 50%, because a viva answer must be explained

**Progress**
- Total answers, average score, daily streak
- Strongest and weakest subject
- Weekly activity chart and score trend (first 5 answers compared with the latest 5)
- Subject-wise scores and full practice history

**Account and data**
- Sign up as Student or Teacher, log in, log out, password visibility toggle, forgot password (email)
- Input validation and clear error messages
- Stays logged in after closing the app
- Offline-first: everything is saved on the phone first and uploaded when online
- Online / offline / syncing status on Home and Profile, with a Sync now button
- No duplicate uploads (each answer has its own id), no data lost while offline
- Daily practice reminder at a chosen time, test reminder. If notifications were blocked,
  the app explains it and opens the phone's Settings; if a phone rejects the repeating reminder,
  it schedules one reminder per day for the next 14 days and re-plans them each time the app opens
- Feedback and bug-report form
- Delete practice history (with confirmation)

---

## 2. Install and run

Requirements: Node.js 20 or newer, an Android phone with the Expo Go app (for quick testing).

```bash
cd vivavoice
npm install
npx expo start
```

Scan the QR code with Expo Go. If the phone cannot connect, put the phone and laptop on the same Wi-Fi,
or run `npx expo login` once and then `npx expo start --tunnel`.

Voice input does not work inside Expo Go (see section 5). Everything else does.

---

## 3. Firebase setup

1. https://console.firebase.google.com → Create a project.
2. Build → Authentication → Get started → Email/Password → Enable → Save.
3. Build → Firestore Database → Create database → choose asia-south1 (Mumbai) → production mode.
4. Firestore → Rules → paste the contents of `firestore.rules` → Publish.
   **Publish again every time `firestore.rules` changes.** Teacher features need the latest rules.
5. Project settings → Your apps → Web app (`</>`) → copy the config.
6. Copy `src/config/firebaseConfig.example.js` to `src/config/firebaseConfig.js` and paste your values.

Without step 6 the app runs in offline mode: login and data stay on the phone, and the Teach tab is disabled.

### Database structure
```
users/{uid}                          name, email, role (student | teacher), createdAt
users/{uid}/attempts/{attemptId}     one document per answer
users/{uid}/customQuestions/{id}     a student's private questions
users/{uid}/meta/prefs               bookmarks, daily goal, reminder time
publishedQuestions/{id}              teacher questions (published or draft)
mockTests/{testId}                   mock test: title, code, copied questions, status (draft | live | closed)
mockTests/{testId}/results/{uid}     one result per student (latest, best, attempts, per-question scores)
feedback/{autoId}                    feedback and bug reports
```

### Security rules (summary)
- A user can read and write only their own `users/{uid}` data.
- The role is chosen at sign-up and cannot be changed later from the app.
- Only teachers can create questions in `publishedQuestions`; only the author can edit or delete them.
- Signed-in users can read published questions; drafts are visible only to their author.
- Mock tests: only teachers create them; a test can be opened (live) only after the teacher has taken it once;
  students can read a test only while it is open.
- Test results: a student writes only their own result, only while the test is open;
  only the teacher who created the test can read all results.
- Feedback can be created but not read from the app.

---

## 4. Set up AI review and test links (one time)

**AI review**
1. Firebase console → AI services (or Build) → **AI Logic** → **Get started**.
2. Choose **Gemini Developer API** → Enable. (No billing needed. Do not copy the Gemini key into the app.)

**Clickable test links (Firebase Hosting)**
Run in the `vivavoice` folder:
```bash
npm install -g firebase-tools
firebase login
firebase deploy --only hosting
```
This publishes `hosting/join.html` at `https://<your-project-id>.web.app/join/CODE`.
The project id is in `.firebaserc`; change it if you use another Firebase project.

## 5. Build the Android APK

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

Open the link at the end on the phone and install the APK (allow "Install unknown apps").
A new build installs over the old one and keeps the data.

---

## 6. Testing voice recognition

Voice input uses Android's speech recogniser through `expo-speech-recognition`, which is a native module.
It is included in the APK (or a development build), but **not in Expo Go**. In Expo Go the app says so and
offers typing instead.

To test on a real Android phone:
1. Install the APK (section 4) and connect to the internet.
2. Make sure the Google app is installed and up to date (it provides speech recognition).
3. Open any question → tap the mic → allow microphone permission.
4. Speak. The words appear in the answer box and the voice meter moves. Tap stop.
5. Edit any misheard word, then tap Check my answer. The result shows time, words per minute and filler words.
6. Deny the permission once (Settings → Apps → VivaVoice → Permissions) to check the error message.

---

## 7. Project structure

```
App.js                       Navigation: onboarding → login → tabs (Home, Library, Progress, Teach*, Profile)
src/screens/                 Onboarding, Login, Home, MockSetup, Library, QuestionBank, AddQuestion,
                             Practice, Result, Summary, Progress, Teach, Profile
src/context/AuthContext.js   Logged-in user and role
src/context/DataContext.js   Attempts, questions, bookmarks, settings, sync status
src/logic/scoring.js         Key-point scoring, suggestions, speaking stats, progress calculations
src/services/storage.js      Offline-first storage and sync engine, teacher questions, profile
src/services/auth.js         Firebase Authentication (sign up with role, login, reset, logout)
src/services/speech.js       Text-to-speech and speech-to-text
src/services/notifications.js Daily reminder
src/data/questions.js        Built-in question bank (35 questions)
firestore.rules              Database security rules
```
*Teach tab is shown only to teacher accounts.

---

## 8. What was tested and how

Tested in a browser preview of the app (same code, web renderer) and with automated checks:
- Sign-up (student and teacher), name validation, onboarding, Home, Library, search, filters,
  practice by typing, result tips, mock viva setup and summary, progress screen, teacher question editor
  and its validation, profile and settings
- Scoring: all 35 model answers score 75% or more against their own key points;
  keyword-only answers are capped; short-word matching rules
- Sync engine (simulated Firestore): offline saves stay pending, upload on reconnect,
  re-syncing creates no duplicates, queued settings and questions upload, history deletion

- Full teacher → student flow (with a stand-in database): create test, teacher check, open, join by code,
  student result sent, teacher sees student results and hardest questions

**Needs manual testing on a phone** (cannot be tested in the preview):
- Sharing on WhatsApp and email
- Voice input and the voice meter (installed APK only)
- Keyboard behaviour on Android devices
- Notifications
- Real Firebase: teacher publishing, student seeing published questions, security rules, password reset email

---

## 9. Known limitations

- The saved score is rule-based; an idea explained in completely different words can be missed there.
  The AI review covers this, but it needs internet, can make mistakes, and has free-tier limits.
  For a public release, Firebase App Check should be added to protect the AI endpoint from abuse.
- Teacher accounts are self-selected at sign-up. In a real deployment a college admin would approve teachers
  (for example with Firebase custom claims).
- Voice recognition needs internet on most phones and the Google speech service.
- Offline uploads continue automatically when the app is opened again; they do not run in the background.
- Feedback sent offline is delivered while the app stays open.
- Test links need Firebase Hosting to be deployed once (section 4). Deleting a test does not delete its stored results.
