// Daily practice reminder using local notifications (works offline, no server needed).
//
// Turning the reminder on:
// 1. Create the Android notification channel.
// 2. Check permission; ask only if Android still allows asking.
//    If the user blocked notifications earlier, Android will not show the prompt again,
//    so we report 'blocked' and the screen offers a button to open the phone's Settings.
// 3. Schedule a repeating daily notification. If the phone rejects that,
//    fall back to individual reminders for the next 14 days (re-planned every time the app opens).

import * as Notifications from 'expo-notifications';
import { Platform, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const REMINDER_KEY = 'vivavoice_reminder';
const HOUR_KEY = 'vivavoice_reminder_hour';
const MINUTE_KEY = 'vivavoice_reminder_minute';
const CHANNEL = 'reminders';
const FALLBACK_DAYS = 14;

const CONTENT = {
  title: 'Time for your viva practice',
  body: 'Answer a few questions out loud today and keep your streak going.',
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export class ReminderError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code; // 'blocked' | 'denied' | 'schedule'
  }
}

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Practice reminders',
    importance: Notifications.AndroidImportance.HIGH,
  });
}

async function ensurePermission() {
  let current = await Notifications.getPermissionsAsync();
  if (current.granted || current.status === 'granted') return;
  if (current.canAskAgain === false) {
    throw new ReminderError('blocked', 'Notifications are turned off for VivaVoice. Turn them on in your phone Settings.');
  }
  current = await Notifications.requestPermissionsAsync();
  if (!(current.granted || current.status === 'granted')) {
    throw new ReminderError(
      current.canAskAgain === false ? 'blocked' : 'denied',
      'Notification permission was not allowed. Allow it to get daily reminders.'
    );
  }
}

async function schedule(hour, minute) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  try {
    await Notifications.scheduleNotificationAsync({
      content: CONTENT,
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CHANNEL },
    });
    return 'daily';
  } catch (e) {
    // Backup plan: one reminder per day for the next 14 days.
    const now = new Date();
    for (let i = 0; i < FALLBACK_DAYS; i++) {
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hour, minute, 0);
      if (at <= now) continue;
      await Notifications.scheduleNotificationAsync({
        content: CONTENT,
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
      });
    }
    return 'dates';
  }
}

export async function enableDailyReminder(hour = 19, minute = 0) {
  await ensureChannel();
  await ensurePermission();
  try {
    await schedule(hour, minute);
  } catch (e) {
    throw new ReminderError('schedule', 'This phone did not accept the reminder. Try again, or restart the app.');
  }
  await AsyncStorage.multiSet([
    [REMINDER_KEY, 'on'],
    [HOUR_KEY, String(hour)],
    [MINUTE_KEY, String(minute)],
  ]);
}

export async function disableDailyReminder() {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await AsyncStorage.setItem(REMINDER_KEY, 'off');
}

export async function isReminderOn() {
  return (await AsyncStorage.getItem(REMINDER_KEY)) === 'on';
}

// Called when the app starts: keeps the reminder scheduled (needed for the 14-day backup plan).
export async function refreshReminder() {
  try {
    if (!(await isReminderOn())) return;
    const perm = await Notifications.getPermissionsAsync();
    if (!(perm.granted || perm.status === 'granted')) return;
    const savedHour = await AsyncStorage.getItem(HOUR_KEY);
    const hour = savedHour === null ? 19 : Number(savedHour);
    const minute = Number(await AsyncStorage.getItem(MINUTE_KEY)) || 0;
    await ensureChannel();
    await schedule(hour, minute);
  } catch (e) {}
}

export function openNotificationSettings() {
  Linking.openSettings().catch(() => {});
}

// For the demo: shows a reminder after 5 seconds so you can prove notifications work.
export async function sendTestReminder(hour = 19, minute = 0) {
  await enableDailyReminder(hour, minute);
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Time for your viva practice', body: 'Your focus subject is waiting. One question takes a minute.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CHANNEL },
  });
}
