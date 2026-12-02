// Teach tab (teachers only): create, edit, publish/unpublish and delete class questions.
import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Alert, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, EmptyState, DifficultyTag } from '../components/UI';
import { colors, radius } from '../theme';
import { useData } from '../context/DataContext';
import { getSubject } from '../data/questions';
import { isFirebaseConfigured } from '../services/firebase';

export default function TeachScreen({ navigation }) {
  const { teachingQuestions, saveTeacherQuestion, deleteTeacherQuestion, refreshTeaching } = useData();
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState(null);

  const publishedCount = teachingQuestions.filter((q) => q.published).length;

  function flash(text, ok = true) {
    setMessage({ text, ok });
    setTimeout(() => setMessage(null), 3500);
  }

  function friendly(e) {
    if (e.message === 'timeout') return 'No internet connection. Connect and try again.';
    if (e.code === 'permission-denied') return 'Permission denied. Publish the latest Firestore rules.';
    return e.message || 'Something went wrong. Try again.';
  }

  async function refresh() {
    setRefreshing(true);
    await refreshTeaching();
    setRefreshing(false);
  }

  async function togglePublish(q) {
    setBusyId(q.id);
    try {
      await saveTeacherQuestion({ ...q, published: !q.published, updatedAt: Date.now() });
      flash(q.published ? 'Moved to drafts. Students can no longer see it.' : 'Published. Students can now practise it.');
    } catch (e) {
      flash(friendly(e), false);
    } finally {
      setBusyId(null);
    }
  }

  function confirmDelete(q) {
    Alert.alert('Delete this question?', `"${q.question}" will be removed for all students. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusyId(q.id);
          try {
            await deleteTeacherQuestion(q.id);
            flash('Question deleted.');
          } catch (e) {
            flash(friendly(e), false);
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={teachingQuestions}
        keyExtractor={(q) => q.id}
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.board} />}
        ListHeaderComponent={
          <View>
            <Text style={styles.title}>Class questions</Text>
            <Text style={styles.sub}>
              {teachingQuestions.length
                ? `${publishedCount} published, ${teachingQuestions.length - publishedCount} draft${
                    teachingQuestions.length - publishedCount === 1 ? '' : 's'
                  }. Pull down to refresh.`
                : 'Write your own questions. Published ones appear in every student\'s Library, and you can add any of them to a mock test.'}
            </Text>
            {!isFirebaseConfigured && (
              <Text style={styles.warn}>Teacher questions need Firebase. Add your Firebase keys to use this tab.</Text>
            )}
            <Button
              title="New class question"
              icon="add"
              onPress={() => navigation.navigate('AddQuestion', { mode: 'teacher' })}
              disabled={!isFirebaseConfigured}
              style={{ marginBottom: 12 }}
            />
            {message && (
              <View style={[styles.toast, { backgroundColor: message.ok ? colors.goodSoft : colors.badSoft }]}>
                <Ionicons name={message.ok ? 'checkmark-circle' : 'alert-circle'} size={18} color={message.ok ? colors.good : colors.bad} />
                <Text style={[styles.toastText, { color: message.ok ? colors.good : colors.bad }]}>{message.text}</Text>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="school-outline"
            title="No class questions yet"
            text="Tap 'New class question' to write one with key points and a model answer."
          />
        }
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Pressable onPress={() => navigation.navigate('AddQuestion', { mode: 'teacher', question: item })}>
              <View style={styles.metaRow}>
                <View style={[styles.status, { backgroundColor: item.published ? colors.goodSoft : colors.bg }]}>
                  <Text style={[styles.statusText, { color: item.published ? colors.good : colors.muted }]}>
                    {item.published ? 'Published' : 'Draft'}
                  </Text>
                </View>
                <DifficultyTag level={item.difficulty} />
                <Text style={styles.subject}>{getSubject(item.subject).name}</Text>
              </View>
              <Text style={styles.question}>{item.question}</Text>
              <Text style={styles.meta}>
                {item.topic}, {item.keyPoints.length} key points
              </Text>
            </Pressable>
            <View style={styles.actions}>
              <Action icon="create-outline" label="Edit" onPress={() => navigation.navigate('AddQuestion', { mode: 'teacher', question: item })} />
              <Action
                icon={item.published ? 'eye-off-outline' : 'megaphone-outline'}
                label={item.published ? 'Unpublish' : 'Publish'}
                onPress={() => togglePublish(item)}
                busy={busyId === item.id}
              />
              <Action icon="play-outline" label="Try it" onPress={() => navigation.navigate('Practice', { queue: [item.id], index: 0, results: [] })} />
              <Action icon="trash-outline" label="Delete" color={colors.bad} onPress={() => confirmDelete(item)} />
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

function Action({ icon, label, onPress, color = colors.board, busy }) {
  return (
    <Pressable onPress={onPress} disabled={busy} style={({ pressed }) => [styles.action, (pressed || busy) && { opacity: 0.5 }]}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={[styles.actionText, { color }]}>{busy ? 'Saving' : label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, paddingBottom: 32 },
  title: { fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.6 },
  sub: { fontSize: 15, color: colors.muted, marginTop: 4, marginBottom: 16, lineHeight: 21 },
  warn: { color: colors.warn, fontWeight: '600', marginBottom: 12 },
  toast: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: radius.sm, marginBottom: 12 },
  toastText: { marginLeft: 8, fontWeight: '700', flex: 1 },
  item: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginBottom: 10,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  status: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: 6, marginRight: 6 },
  statusText: { fontSize: 11, fontWeight: '800' },
  subject: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  question: { fontSize: 16, fontWeight: '700', color: colors.ink, lineHeight: 22 },
  meta: { fontSize: 13, color: colors.muted, marginTop: 4 },
  actions: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, marginTop: 12, paddingTop: 10 },
  action: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  actionText: { fontSize: 12, fontWeight: '700', marginTop: 3 },
});
