// Profile and settings: daily goal, reminders, feedback, account.
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, TextInput, Alert, Pressable, KeyboardAvoidingView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, Chip, Group, Row, SectionTitle } from '../components/UI';
import { colors, radius } from '../theme';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { logOut } from '../services/auth';
import { sendFeedback } from '../services/storage';
import { isFirebaseConfigured } from '../services/firebase';
import { enableDailyReminder, disableDailyReminder, isReminderOn, sendTestReminder, openNotificationSettings } from '../services/notifications';

const GOALS = [3, 5, 10];
const FEEDBACK_TYPES = ['Report a bug', 'Request a feature', 'Suggest a question'];

// 19, 30 -> "7:30 PM"
export function formatClock(hour, minute) {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${minute < 10 ? '0' : ''}${minute} ${hour < 12 ? 'AM' : 'PM'}`;
}

export default function ProfileScreen() {
  const { user, setUser } = useAuth();
  const { prefs, updatePrefs, attempts, sync, syncNow, clearHistory, isTeacher } = useData();
  const [reminder, setReminder] = useState(false);
  const [feedbackType, setFeedbackType] = useState(FEEDBACK_TYPES[0]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState(null);
  const [reminderBusy, setReminderBusy] = useState(false);
  const savedMinute = prefs.reminderMinute || 0;
  const [draftHour, setDraftHour] = useState(prefs.reminderHour);
  const [draftMinute, setDraftMinute] = useState(savedMinute);
  const timeChanged = draftHour !== prefs.reminderHour || draftMinute !== savedMinute;

  useEffect(() => {
    isReminderOn().then(setReminder);
  }, []);

  function show(text, ok = true) {
    setStatus({ text, ok });
    setTimeout(() => setStatus(null), 3500);
  }

  // If Android has blocked notifications, the permission prompt cannot appear again,
  // so we explain it and offer to open the phone's Settings.
  function reminderError(e) {
    if (e.code === 'blocked') {
      Alert.alert('Notifications are off', e.message, [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open settings', onPress: openNotificationSettings },
      ]);
    } else {
      show(e.message || 'Could not turn on the reminder. Try again.', false);
    }
  }

  async function toggleReminder(value) {
    if (reminderBusy) return;
    setReminderBusy(true);
    setReminder(value); // show the change straight away
    try {
      if (value) await enableDailyReminder(prefs.reminderHour, savedMinute);
      else await disableDailyReminder();
      show(value ? `Daily reminder on, every day at ${hourLabel}` : 'Daily reminder turned off');
    } catch (e) {
      setReminder(!value);
      reminderError(e);
    } finally {
      setReminderBusy(false);
    }
  }

  // Time picker: hour and minute steppers (minutes in steps of 5) plus AM/PM.
  function stepHour(delta) {
    setDraftHour((h) => (h + delta + 24) % 24);
  }
  function stepMinute(delta) {
    setDraftMinute((m) => (m + delta + 60) % 60);
  }
  function setPeriod(pm) {
    setDraftHour((h) => (pm ? (h < 12 ? h + 12 : h) : h >= 12 ? h - 12 : h));
  }

  async function saveTime() {
    await updatePrefs({ reminderHour: draftHour, reminderMinute: draftMinute });
    if (!reminder) return show(`Time saved: ${formatClock(draftHour, draftMinute)}. Turn the reminder on to use it.`);
    try {
      await enableDailyReminder(draftHour, draftMinute);
      show(`Reminder moved to ${formatClock(draftHour, draftMinute)} every day`);
    } catch (e) {
      reminderError(e);
    }
  }

  async function testReminder() {
    try {
      await sendTestReminder(prefs.reminderHour, savedMinute);
      setReminder(true);
      show('A test reminder will appear in 5 seconds');
    } catch (e) {
      reminderError(e);
    }
  }

  async function submitFeedback() {
    if (message.trim().length < 5) return show('Write a few words first.', false);
    setSending(true);
    try {
      await sendFeedback(user, feedbackType, message.trim());
      setMessage('');
      show('Feedback sent to the VivaVoice team. Thank you.');
    } catch (e) {
      show('Feedback not sent. Check your internet and try again.', false);
    } finally {
      setSending(false);
    }
  }

  function confirmClearHistory() {
    Alert.alert(
      'Delete all practice history?',
      `This permanently deletes your ${attempts.length} saved answers and resets your progress, streak and charts on this phone and in your account. Your own questions and bookmarks are kept. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete history',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearHistory();
              show('Practice history deleted.');
            } catch (e) {
              show('Could not delete history online. Connect to the internet and try again.', false);
            }
          },
        },
      ]
    );
  }

  const syncText = {
    synced: 'All answers are saved to your account',
    syncing: `Uploading ${sync.pending} item${sync.pending === 1 ? '' : 's'}`,
    offline: sync.pending
      ? `Offline. ${sync.pending} item${sync.pending === 1 ? '' : 's'} will upload when you are back online`
      : 'Offline. Changes will upload when you are back online',
    local: 'Saved on this phone only (Firebase not set up)',
  }[sync.state];

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;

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

  const hourLabel = formatClock(prefs.reminderHour, savedMinute);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View style={styles.profile}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(user.name || '?')[0].toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user.name}</Text>
            <Text style={styles.email}>{user.email}</Text>
            <View style={styles.roleRow}>
              <View style={[styles.rolePill, isTeacher && { backgroundColor: colors.chalkSoft }]}>
                <Text style={styles.roleText}>{isTeacher ? 'Teacher' : 'Student'}</Text>
              </View>
              {memberSince && <Text style={styles.since}>Member since {memberSince}</Text>}
            </View>
          </View>
        </View>

        <Group>
          <Row
            icon={sync.state === 'offline' ? 'cloud-offline-outline' : sync.state === 'local' ? 'phone-portrait-outline' : 'cloud-done-outline'}
            iconColor={sync.state === 'offline' ? colors.warn : sync.state === 'local' ? colors.muted : colors.good}
            title={`${attempts.length} answers saved`}
            subtitle={syncText}
            right={
              isFirebaseConfigured ? (
                <Pressable onPress={syncNow} hitSlop={8} style={styles.syncBtn}>
                  <Text style={styles.syncBtnText}>{sync.state === 'syncing' ? 'Syncing' : 'Sync now'}</Text>
                </Pressable>
              ) : null
            }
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
            subtitle={reminderBusy ? 'Setting up' : reminder ? `Every day at ${hourLabel}` : 'Off. Tap to turn on'}
            onPress={() => toggleReminder(!reminder)}
            right={
              <Switch
                value={reminder}
                onValueChange={toggleReminder}
                disabled={reminderBusy}
                trackColor={{ true: colors.board }}
                thumbColor="#fff"
              />
            }
          />
          <View style={styles.inner}>
            <Text style={styles.innerLabel}>Remind me at a time that suits you</Text>
            <View style={styles.picker}>
              <Stepper
                value={String(draftHour % 12 === 0 ? 12 : draftHour % 12)}
                onUp={() => stepHour(1)}
                onDown={() => stepHour(-1)}
                label="Hour"
              />
              <Text style={styles.colon}>:</Text>
              <Stepper
                value={`${draftMinute < 10 ? '0' : ''}${draftMinute}`}
                onUp={() => stepMinute(5)}
                onDown={() => stepMinute(-5)}
                label="Minute"
              />
              <View style={styles.period}>
                <Chip label="AM" active={draftHour < 12} onPress={() => setPeriod(false)} />
                <View style={{ height: 8 }} />
                <Chip label="PM" active={draftHour >= 12} onPress={() => setPeriod(true)} />
              </View>
            </View>
            {timeChanged && (
              <Button
                title={`Save time (${formatClock(draftHour, draftMinute)})`}
                icon="checkmark"
                onPress={saveTime}
                style={{ marginBottom: 12 }}
              />
            )}
          </View>
          <Row icon="paper-plane-outline" title="Send a test reminder" onPress={testReminder} />
        </Group>

        <SectionTitle>Send feedback</SectionTitle>
        <View style={styles.panel}>
          <Text style={styles.feedbackNote}>
            Your message goes to the VivaVoice team (the app developers) with your name and email, so we can reply.
          </Text>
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
          <Row
            icon="trash-outline"
            iconColor={colors.bad}
            title="Delete practice history"
            subtitle="Resets scores, streak and charts"
            onPress={attempts.length ? confirmClearHistory : undefined}
            right={attempts.length ? undefined : <Text style={styles.version}>Empty</Text>}
          />
          <Row icon="log-out-outline" iconColor={colors.bad} title="Log out" onPress={confirmLogout} right={null} />
        </Group>
      </ScrollView>
      </KeyboardAvoidingView>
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
  picker: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  stepper: { alignItems: 'center', backgroundColor: colors.bg, borderRadius: radius.md, paddingHorizontal: 8, width: 74 },
  stepBtn: { paddingVertical: 6, paddingHorizontal: 14 },
  stepValue: { fontSize: 28, fontWeight: '800', color: colors.ink, fontVariant: ['tabular-nums'] },
  colon: { fontSize: 28, fontWeight: '800', color: colors.ink, marginHorizontal: 8 },
  period: { marginLeft: 16 },
  feedbackNote: { fontSize: 13, color: colors.muted, marginBottom: 12, lineHeight: 18 },
  roleRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  rolePill: { backgroundColor: colors.boardSoft, borderRadius: 999, paddingVertical: 3, paddingHorizontal: 9, marginRight: 8 },
  roleText: { fontSize: 12, fontWeight: '800', color: colors.board },
  since: { fontSize: 12, color: colors.muted },
  syncBtn: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, backgroundColor: colors.boardSoft },
  syncBtnText: { fontSize: 12, fontWeight: '800', color: colors.board },
});

function Stepper({ value, onUp, onDown, label }) {
  return (
    <View style={styles.stepper}>
      <Pressable onPress={onUp} hitSlop={6} style={styles.stepBtn} accessibilityLabel={`${label} up`}>
        <Ionicons name="chevron-up" size={22} color={colors.board} />
      </Pressable>
      <Text style={styles.stepValue}>{value}</Text>
      <Pressable onPress={onDown} hitSlop={6} style={styles.stepBtn} accessibilityLabel={`${label} down`}>
        <Ionicons name="chevron-down" size={22} color={colors.board} />
      </Pressable>
    </View>
  );
}
