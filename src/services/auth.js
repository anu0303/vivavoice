// Authentication service.
// Online: Firebase Authentication (email + password, passwords never stored by us).
// Offline demo mode: a local profile saved on the phone.

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from './firebase';

const LOCAL_USER_KEY = 'vivavoice_local_user';

// Converts Firebase error codes into simple messages for the user.
export function friendlyAuthError(error) {
  const code = error?.code || '';
  if (code.includes('invalid-email')) return 'Please enter a valid email address.';
  if (code.includes('weak-password')) return 'Password must be at least 6 characters.';
  if (code.includes('email-already-in-use')) return 'An account with this email already exists. Try logging in.';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found'))
    return 'Email or password is incorrect.';
  if (code.includes('network')) return 'No internet connection. Connect and try again.';
  if (code.includes('too-many-requests')) return 'Too many attempts. Wait a minute and try again.';
  return error?.message || 'Something went wrong. Please try again.';
}

function validate(email, password) {
  if (!/^\S+@\S+\.\S+$/.test(email)) throw { code: 'invalid-email' };
  if (!password || password.length < 6) throw { code: 'weak-password' };
}

export async function signUp(name, email, password) {
  validate(email, password);
  if (isFirebaseConfigured) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    return { uid: cred.user.uid, email, name };
  }
  const user = { uid: 'local-' + email, email, name };
  await AsyncStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
  return user;
}

export async function logIn(email, password) {
  validate(email, password);
  if (isFirebaseConfigured) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return { uid: cred.user.uid, email, name: cred.user.displayName || email.split('@')[0] };
  }
  const user = { uid: 'local-' + email, email, name: email.split('@')[0] };
  await AsyncStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
  return user;
}

export async function resetPassword(email) {
  if (!/^\S+@\S+\.\S+$/.test(email)) throw { code: 'invalid-email' };
  if (!isFirebaseConfigured) throw { message: 'Password reset needs cloud sign-in (Firebase).' };
  await sendPasswordResetEmail(auth, email);
}

export async function logOut() {
  if (isFirebaseConfigured) await signOut(auth);
  await AsyncStorage.removeItem(LOCAL_USER_KEY);
}

// Calls callback(user or null) whenever the login state changes.
export function watchUser(callback) {
  if (isFirebaseConfigured) {
    return onAuthStateChanged(auth, (u) =>
      callback(u ? { uid: u.uid, email: u.email, name: u.displayName || u.email.split('@')[0] } : null)
    );
  }
  AsyncStorage.getItem(LOCAL_USER_KEY).then((v) => callback(v ? JSON.parse(v) : null));
  return () => {};
}
