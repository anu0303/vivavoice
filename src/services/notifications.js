// Daily practice reminder using local notifications (works offline, no server needed).

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const REMINDER_KEY = 'vivavoice_reminder';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function enableDailyReminder(hour = 19, minute = 0) {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Practice reminders',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') throw new Error('Notification permission denied. Enable it in phone Settings.');

  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Time for your viva practice',
      body: 'Answer a few questions out loud today and keep your streak going.',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: 'reminders',
    },
  });
  await AsyncStorage.setItem(REMINDER_KEY, 'on');
}

export async function disableDailyReminder() {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await AsyncStorage.setItem(REMINDER_KEY, 'off');
}

export async function isReminderOn() {
  return (await AsyncStorage.getItem(REMINDER_KEY)) === 'on';
}

// For the demo: shows a reminder after 5 seconds so you can prove notifications work.
export async function sendTestReminder(hour = 19) {
  await enableDailyReminder(hour, 0);
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Time for your viva practice', body: 'Your focus subject is waiting. One question takes a minute.' },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: 'reminders',
    },
  });
}
