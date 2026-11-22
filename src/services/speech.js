// Speech service: uses the phone's built-in speaker and microphone.
//
// Text-to-speech (app reads the question aloud): expo-speech
// Speech-to-text (student answers by voice):   expo-speech-recognition (Android's built-in recognizer)
//
// Speech-to-text needs the installed APK (or a development build). In Expo Go it is not available,
// so the app falls back to typing the answer.

import * as Speech from 'expo-speech';

let Recognition = null;
try {
  Recognition = require('expo-speech-recognition').ExpoSpeechRecognitionModule;
} catch (e) {
  Recognition = null; // running in Expo Go: no native speech recognition
}

export function speakQuestion(text, onDone) {
  Speech.stop();
  Speech.speak(text, { language: 'en-IN', rate: 0.95, onDone, onStopped: onDone, onError: onDone });
}

export function stopSpeaking() {
  Speech.stop();
}

export function isVoiceInputAvailable() {
  try {
    return !!Recognition && Recognition.isRecognitionAvailable();
  } catch (e) {
    return false;
  }
}

// Starts listening. Calls:
//   onText(transcript, isFinal) as the student speaks,
//   onEnd() when listening stops,
//   onVolume(level 0..1) about 10 times a second (for the live voice meter),
//   onError(message) if something goes wrong.
// Returns a function that removes the listeners.
export async function startListening({ onText, onEnd, onError, onVolume }) {
  if (!Recognition) {
    onError('Voice input is not available here. Please type your answer.');
    return () => {};
  }

  const permission = await Recognition.requestPermissionsAsync();
  if (!permission.granted) {
    onError('Microphone permission was denied. Allow it in Settings, or type your answer.');
    return () => {};
  }

  const subs = [
    Recognition.addListener('result', (event) => {
      const transcript = event.results?.[0]?.transcript || '';
      onText(transcript, event.isFinal);
    }),
    Recognition.addListener('end', () => onEnd()),
    Recognition.addListener('volumechange', (event) => {
      // Android reports -2 (silence) to 10 (loud). Convert to 0..1.
      if (onVolume) onVolume(Math.max(0, Math.min(1, (event.value + 2) / 12)));
    }),
    Recognition.addListener('error', (event) => {
      if (event.error === 'no-speech') onError("Didn't catch that. Tap the mic and speak again.");
      else if (event.error !== 'aborted') onError(event.message || 'Voice input failed. Please try again.');
    }),
  ];

  Recognition.start({
    lang: 'en-IN',
    interimResults: true, // show words live while speaking
    continuous: true, // keep listening through short pauses
    volumeChangeEventOptions: { enabled: true, intervalMillis: 100 },
  });

  return () => subs.forEach((s) => s.remove());
}

export function stopListening() {
  try {
    Recognition?.stop();
  } catch (e) {}
}
