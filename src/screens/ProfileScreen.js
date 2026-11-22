// Profile and settings: daily goal, reminders, feedback, account.
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, Chip, Group, Row, SectionTitle } from '../components/UI';
import { colors, radius } from '../theme';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { logOut } from '../services/auth';
import { sendFeedback } from '../services/storage';
import { isFirebaseConfigured } from '../services/firebase';
import { enableDailyReminder, disableDailyReminder, isReminderOn, sendTestReminder } from '../services/notifications';

const GOALS = [3, 5, 10];
const HOURS = [
  { h: 8, label: '8 AM' },
  { h: 18, label: '6 PM' },
  { h: 19, label: '7 PM' },
  { h: 21, label: '9 PM' },
];
const FEEDBACK_TYPES = ['Report a bug', 'Request a feature', 'Suggest a question'];

export default function ProfileScreen() {
  const { user, setUser } = useAuth();
  const { prefs, updatePrefs, attempts } = useData();
  const [reminder, setReminder] = useState(false);
  const [feedbackType, setFeedbackType] = useState(FEEDBACK_TYPES[0]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    isReminderOn().then(setReminder);
  }, []);

  function show(text, ok = true) {
    setStatus({ text, ok });
    setTimeout(() => setStatus(null), 3500);
  }

  async function toggleReminder(value) {
    try {
      if (value) await enableDailyReminder(prefs.reminderHour, 0);
      else await disableDailyReminder();
      setReminder(value);
      show(value ? 'Daily reminder turned on' : 'Daily reminder turned off');
    } catch (e) {
      show(e.message, false);
    }
  }

  async function changeHour(h) {
    await updatePrefs({ reminderHour: h });
    if (reminder) {
      try {
        await enableDailyReminder(h, 0);
        show('Reminder time updated');
      } catch (e) {
        show(e.message, false);
      }
    }
  }

  async function testReminder() {
    try {
      await sendTestReminder(prefs.reminderHour);
      setReminder(true);
      show('A test reminder will appear in 5 seconds');
    } catch (e) {
      show(e.message, false);
    }
  }

  async function submitFeedback() {
    if (message.trim().length < 5) return show('Write a few words first.', false);
    setSending(true);
    try {
      await sendFeedback(user, feedbackType, message.trim());
      setMessage('');
      show('Feedback sent. Thank you.');
    } catch (e) {
      show('Feedback not sent. Check your internet and try again.', false);
    } finally {
      setSending(false);
    }
  }

  function confirmLogout() {
    Alert.alert('Log out?', 'Your progress is saved to your account.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: async () => {
          await logOut();
          setUser(null);
        },
      },
    ]);
  }

  const hourLabel = HOURS.find((x) => x.h === prefs.reminderHour)?.label || `${prefs.reminderHour}:00`;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.profile}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(user.name || '?')[0].toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user.name}</Text>
            <Text style={styles.email}>{user.email}</Text>
          </View>
        </View>

        <Group>
          <Row
            icon={isFirebaseConfigured ? 'cloud-done-outline' : 'cloud-offline-outline'}
            iconColor={isFirebaseConfigured ? colors.good : colors.warn}
            title={isFirebaseConfigured ? 'Synced to your account' : 'Saved on this phone only'}
            subtitle={`${attempts.length} answers saved`}
          />
        </Group>

        <SectionTitle>Daily goal</SectionTitle>
        <View style={styles.chips}>
          {GOALS.map((g) => (
            <View key={g} style={{ marginRight: 8 }}>
              <Chip label={`${g} answers`} active={prefs.dailyGoal === g} onPress={() => updatePrefs({ dailyGoal: g })} />
            </View>
          ))}
        </View>

        <SectionTitle>Reminders</SectionTitle>
        <Group>
          <Row
            icon="notifications-outline"
            title="Daily practice reminder"
            subtitle={reminder ? `Every day at ${hourLabel}` : 'Off'}
            right={<Switch value={reminder} onValueChange={toggleReminder} trackColor={{ true: colors.board }} thumbColor="#fff" />}
          />
          <View style={styles.inner}>
            <Text style={styles.innerLabel}>Remind me at</Text>
            <View style={styles.chips}>
              {HOURS.map((x) => (
                <View key={x.h} style={{ marginRight: 8, marginBottom: 8 }}>
                  <Chip label={x.label} active={prefs.reminderHour === x.h} onPress={() => changeHour(x.h)} />
                </View>
              ))}
            </View>
          </View>
          <Row icon="paper-plane-outline" title="Send a test reminder" onPress={testReminder} />
        </Group>

        <SectionTitle>Help us improve</SectionTitle>
        <View style={styles.panel}>
          <View style={[styles.chips, { flexWrap: 'wrap' }]}>
            {FEEDBACK_TYPES.map((t) => (
              <View key={t} style={{ marginRight: 8, marginBottom: 8 }}>
                <Chip label={t} active={feedbackType === t} onPress={() => setFeedbackType(t)} />
              </View>
            ))}
          </View>
          <TextInput
            style={styles.input}
            multiline
            placeholder={
              feedbackType === 'Suggest a question'
                ? 'Which question should we add, and for which subject?'
                : 'Tell us what happened or what you need'
            }
            placeholderTextColor={colors.faint}
            value={message}
            onChangeText={setMessage}
          />
          <Button title="Send feedback" icon="send" onPress={submitFeedback} loading={sending} />
        </View>

        {status && (
          <View style={[styles.toast, { backgroundColor: status.ok ? colors.goodSoft : colors.badSoft }]}>
            <Ionicons name={status.ok ? 'checkmark-circle' : 'alert-circle'} size={18} color={status.ok ? colors.good : colors.bad} />
            <Text style={[styles.toastText, { color: status.ok ? colors.good : colors.bad }]}>{status.text}</Text>
          </View>
        )}

        <SectionTitle>Account</SectionTitle>
        <Group>
          <Row icon="information-circle-outline" title="App version" right={<Text style={styles.version}>1.0.0</Text>} />
          <Row icon="log-out-outline" iconColor={colors.bad} title="Log out" onPress={confirmLogout} right={null} />
        </Group>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, paddingBottom: 40 },
  profile: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.board,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarText: { color: colors.chalk, fontSize: 24, fontWeight: '800' },
  name: { fontSize: 22, fontWeight: '800', color: colors.ink, letterSpacing: -0.3 },
  email: { fontSize: 14, color: colors.muted, marginTop: 2 },
  chips: { flexDirection: 'row' },
  inner: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4 },
  innerLabel: { fontSize: 13, color: colors.muted, fontWeight: '600', marginBottom: 8 },
  panel: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 14 },
  input: {
    minHeight: 90,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    padding: 12,
    fontSize: 15,
    color: colors.ink,
    textAlignVertical: 'top',
    marginBottom: 10,
    backgroundColor: colors.bg,
  },
  toast: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: radius.sm, marginTop: 14 },
  toastText: { marginLeft: 8, fontWeight: '700', flex: 1 },
  version: { color: colors.muted, fontWeight: '600' },
});
