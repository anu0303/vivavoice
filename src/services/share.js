// Sharing a mock test code: WhatsApp, email, or any app from the phone's share menu (SMS, Telegram, Gmail...).
import { Linking, Share } from 'react-native';
import { firebaseConfig } from '../config/firebaseConfig';

// Web link hosted on this project's Firebase Hosting (see hosting/join.html).
// Opening it on a phone opens VivaVoice and joins the test (app link: vivavoice://join/CODE).
export function testLink(code) {
  return `https://${firebaseConfig.projectId}.web.app/join/${code}`;
}

export function testInviteMessage(test, teacherName) {
  return (
    `${teacherName} has shared a VivaVoice mock test with you: "${test.title}" (${test.questions.length} questions).\n\n` +
    `Tap to open it in VivaVoice:\n${testLink(test.code)}\n\n` +
    `Or open VivaVoice, go to Tests, tap Join a test and enter the code: ${test.code}`
  );
}

export async function shareOnWhatsApp(message) {
  try {
    await Linking.openURL(`whatsapp://send?text=${encodeURIComponent(message)}`);
    return true;
  } catch (e) {
    // WhatsApp is not installed: fall back to the share menu.
    await Share.share({ message });
    return false;
  }
}

export async function shareByEmail(subject, message) {
  try {
    await Linking.openURL(`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`);
  } catch (e) {
    await Share.share({ message, title: subject });
  }
}

export function shareMore(message, title) {
  return Share.share({ message, title });
}
