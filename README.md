# VivaVoice 🎤
**Know the answer? Now learn to say it.**
A speaking-practice coach for vivas and interviews. The app asks a question out loud, you answer by speaking, and it shows which key points you covered or missed.

Theme 2: Campus & Youth Empowerment. Built with React Native (Expo) + Firebase.

---

## 1. Install and run (both members)

You need **Node.js 20 or newer** (https://nodejs.org) installed on your laptop.

```bash
cd vivavoice
npm install
npx expo start
```

Scan the QR code with the **Expo Go** app on your Android phone.
In Expo Go, everything works **except voice input** (you type answers instead). That's fine for building the screens.
Voice input works in the real APK (step 3).

---

## 2. Connect Firebase (about 10 minutes)

The app already works without this ("Offline demo mode", data saved only on the phone). Do this to get real login + cloud database for the "backend & security" marks.

1. Go to https://console.firebase.google.com → **Add project** → name it `vivavoice` → you can turn off Google Analytics → Create.
2. **Build → Authentication → Get started → Email/Password → Enable → Save.**
3. **Build → Firestore Database → Create database →** choose a location (asia-south1, Mumbai) → **Start in production mode**.
4. Firestore → **Rules** tab → paste the contents of `firestore.rules` from this project → **Publish**.
5. **Project settings (⚙️) → General → Your apps → Web icon `</>`** → register app → copy the `firebaseConfig` values.
6. Paste them into `src/config/firebaseConfig.js` (replace the placeholders).
7. Restart `npx expo start`. The Profile tab should show **"☁️ Cloud sync on (Firebase)"**.

---

## 3. Build the APK (start this tonight; the cloud build can take 15–40 min)

**Option A: EAS cloud build (easiest, no Android Studio needed)**
```bash
npm install -g eas-cli
eas login              # create a free account at https://expo.dev if needed
eas build:configure    # say yes / accept the defaults
eas build -p android --profile preview
```
When it finishes, you get a download link for the **.apk**. Open it on your phone and install it (allow "Install unknown apps").

**Option B: Local build (if you have Android Studio + JDK 17 installed)**
```bash
npx expo prebuild --platform android
cd android
./gradlew assembleRelease      # Windows: gradlew assembleRelease
```
The APK will be at `android/app/build/outputs/apk/release/app-release.apk`.

> Voice input uses Google's speech service. Make sure the **Google app** is installed and updated on the demo phone, and the phone has internet.

---

## 4. Project structure (what each file does)

```
App.js                         Navigation: Login screen, or the tabs (Home, Progress, Profile)
src/
  data/questions.js            Question bank: 30 questions in 6 MCA subjects, each with key points
  logic/scoring.js             Scoring: checks which key points appear in the answer → score %
  services/
    firebase.js                Connects to Firebase (or switches to offline mode)
    auth.js                    Sign up / log in / log out (Firebase Authentication)
    storage.js                 Saves attempts on the phone first, then syncs to Firestore; feedback
    speech.js                  Text-to-speech (asks the question) + speech-to-text (your answer)
    notifications.js           Daily 7 PM practice reminder (local notification)
  screens/
    LoginScreen.js             Login / sign up + 3-line onboarding
    HomeScreen.js              Quick viva, weakest subject, subject list
    PracticeScreen.js          Core feature: hear the question, answer by mic, check the answer
    ResultScreen.js            Score, covered / missed key points, model answer
    ProgressScreen.js          Stats, subject-wise scores, recent answers
    ProfileScreen.js           Reminder toggle, feedback form, logout
  components/UI.js             Reusable Button and Card
  context/AuthContext.js       Shares the logged-in user with all screens
firestore.rules                Database security: each user can only access their own data
```

---

## 5. How scoring works (be ready to explain this in the viva)

1. The spoken answer is converted to text by the phone's speech recognizer.
2. The text is cleaned: lowercase, punctuation removed.
3. Every question has 3–5 **key points**, and each key point has several **variants** (different ways of saying it).
   Example, *"What is polymorphism?"* → "many forms", "overloading", "overriding / runtime", "same name, different behaviour".
4. A key point is **covered** if any of its variants appears in the answer.
5. **Score = covered key points ÷ total key points × 100.** 80%+ is Excellent, 50%+ is Good, below 50% is Needs practice.

**Why rules and not AI?** For an MVP it is fast, works offline, costs nothing and is fully explainable. AI scoring of full answers is on the roadmap.

---

## 6. Mobile hardware and features used

| Feature | Where |
|---|---|
| Microphone (speech-to-text) | Answering questions by voice |
| Speaker (text-to-speech) | App reads questions and model answers aloud |
| Local notifications | Daily practice reminder + test reminder |
| Offline storage (AsyncStorage) | Attempts saved on the phone, work without internet |
| Firebase Auth + Firestore | Secure login, cloud sync, feedback collection |

---

## 7. 3-minute demo script

1. **Sign up** live (shows the onboarding + Firebase login).
2. Home → tap **Quick viva**. The phone **reads the question aloud**.
3. Tap 🎤 and **answer out loud**. Words appear live. Tap stop → **Check my answer**.
4. Result: show the score, ✅ covered and ❌ missed points, then tap **Listen to model answer**.
5. Tap **Try again**, answer better, and show the score go up.
6. **Progress** tab: subject-wise scores and the weakest subject.
7. **Profile**: tap **Send a test reminder** → the notification appears in 5 seconds. Show the **feedback form**.
8. *Optional wow moment:* ask the professor to answer a question into the phone.

**Backup:** record a screen video of this flow tonight in case the internet or mic fails during the demo.
