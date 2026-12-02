// Create or edit a mock test: title + pick 2 to 15 questions from the question bank and the teacher's own questions.
// Questions are copied into the test, so later edits to a question do not change a test students are taking.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, TextInput, KeyboardAvoidingView } from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';
import { Ionicons } from '@expo/vector-icons';
import { Button, ChipRow, DifficultyTag, SearchBar } from '../../components/UI';
import { colors, radius } from '../../theme';
import { SUBJECTS, QUESTIONS, getSubject } from '../../data/questions';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { newId, newTestCode } from '../../services/storage';
import { normalize } from '../../logic/scoring';

const MIN = 2;
const MAX = 15;

export default function CreateTestScreen({ route, navigation }) {
  const existing = route.params?.test;
  const { user } = useAuth();
  const { teachingQuestions, saveTest } = useData();
  const headerHeight = useHeaderHeight();

  const [title, setTitle] = useState(existing?.title || '');
  const [selected, setSelected] = useState(existing ? existing.questions.map((q) => q.id) : []);
  const [subject, setSubject] = useState('all');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: existing ? 'Edit test' : 'New mock test' });
  }, [navigation]);

  // When the teacher writes a new question from here, tick it automatically when she comes back.
  const knownIds = useRef(new Set(teachingQuestions.map((q) => q.id)));
  useEffect(() => {
    const added = teachingQuestions.filter((q) => !knownIds.current.has(q.id)).map((q) => q.id);
    teachingQuestions.forEach((q) => knownIds.current.add(q.id));
    if (added.length) setSelected((prev) => [...prev, ...added.filter((id) => !prev.includes(id))].slice(0, MAX));
  }, [teachingQuestions]);

  const bank = [...teachingQuestions, ...QUESTIONS];
  const term = normalize(search).trim();
  const list = bank.filter((q) => {
    if (subject === 'mine' && q.authorId !== user.uid) return false;
    if (subject !== 'all' && subject !== 'mine' && q.subject !== subject) return false;
    if (term && !normalize(`${q.question} ${q.topic || ''}`).includes(term)) return false;
    return true;
  });

  function toggle(id) {
    setError('');
    if (selected.includes(id)) setSelected(selected.filter((x) => x !== id));
    else if (selected.length >= MAX) setError(`A test can have up to ${MAX} questions.`);
    else setSelected([...selected, id]);
  }

  async function save() {
    setError('');
    const t = title.trim();
    if (t.length < 3) return setError('Give the test a title (at least 3 characters).');
    if (selected.length < MIN) return setError(`Pick at least ${MIN} questions.`);
    setSaving(true);
    const now = Date.now();
    const questions = selected.map((id) => {
      const q = bank.find((x) => x.id === id) || existing?.questions.find((x) => x.id === id);
      // Keep only what students need.
      return {
        id: q.id,
        subject: q.subject,
        topic: q.topic || 'General',
        difficulty: q.difficulty || 'Medium',
        question: q.question,
        keyPoints: q.keyPoints,
        modelAnswer: q.modelAnswer,
      };
    });
    const changedQuestions = !existing || JSON.stringify(existing.questions.map((q) => q.id)) !== JSON.stringify(selected);
    const test = {
      ...(existing || {}),
      id: existing?.id || 'test-' + newId(),
      code: existing?.code || newTestCode(),
      title: t,
      questions,
      authorId: user.uid,
      authorName: user.name,
      // A new or changed test must be checked again by the teacher before students can take it.
      status: existing && !changedQuestions ? existing.status : 'draft',
      previewedAt: existing && !changedQuestions ? existing.previewedAt || null : null,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    try {
      await saveTest(test);
      navigation.replace('TestDetail', { testId: test.id });
    } catch (e) {
      setError(
        e.message === 'timeout'
          ? 'No internet connection. Tests are saved online, so connect and try again.'
          : e.code === 'permission-denied'
          ? 'Permission denied. Publish the latest Firestore rules in Firebase.'
          : e.message || 'Could not save the test.'
      );
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight} style={styles.safe}>
      <FlatList
        data={list}
        keyExtractor={(q) => q.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.container}
        ListHeaderComponent={
          <View>
            <Text style={styles.label}>Test title</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. DBMS Unit 2 viva"
              placeholderTextColor={colors.faint}
              value={title}
              onChangeText={setTitle}
              maxLength={60}
            />
            <Text style={styles.label}>Questions ({selected.length} selected)</Text>
            <Pressable
              onPress={() => navigation.navigate('AddQuestion', { mode: 'teacher' })}
              style={({ pressed }) => [styles.newQ, pressed && { opacity: 0.8 }]}
            >
              <Ionicons name="add-circle-outline" size={22} color={colors.board} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.newQTitle}>Write a new question</Text>
                <Text style={styles.newQSub}>It is added to this test and saved under Questions</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.faint} />
            </Pressable>
            <Text style={styles.orPick}>Or pick from your questions and the question bank</Text>
            <SearchBar value={search} onChangeText={setSearch} placeholder="Search questions" />
            <ChipRow
              style={{ marginTop: 10, marginBottom: 6 }}
              options={[
                { label: 'All', value: 'all' },
                { label: 'My questions', value: 'mine' },
                ...SUBJECTS.map((s) => ({ label: s.name, value: s.id })),
              ]}
              value={subject}
              onChange={setSubject}
            />
          </View>
        }
        ListEmptyComponent={<Text style={styles.none}>No questions match.</Text>}
        renderItem={({ item }) => {
          const on = selected.includes(item.id);
          return (
            <Pressable onPress={() => toggle(item.id)} style={[styles.item, on && styles.itemOn]}>
              <Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? colors.board : colors.faint} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.question}>{item.question}</Text>
                <View style={styles.metaRow}>
                  <DifficultyTag level={item.difficulty} />
                  <Text style={styles.meta} numberOfLines={1}>
                    {getSubject(item.subject).name}
                    {item.authorId === user.uid ? ', your question' : ''}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        }}
      />
      <View style={styles.footer}>
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Button
          title={existing ? 'Save test' : `Create test with ${selected.length} question${selected.length === 1 ? '' : 's'}`}
          icon="checkmark"
          onPress={save}
          loading={saving}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 16, paddingBottom: 24 },
  label: { fontSize: 15, fontWeight: '800', color: colors.ink, marginBottom: 8, marginTop: 8 },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: 14,
    fontSize: 16,
    color: colors.ink,
    marginBottom: 12,
  },
  none: { textAlign: 'center', color: colors.muted, marginTop: 16 },
  newQ: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.board,
    borderStyle: 'dashed',
    padding: 14,
    marginBottom: 12,
  },
  newQTitle: { fontSize: 15, fontWeight: '800', color: colors.board },
  newQSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  orPick: { fontSize: 13, color: colors.muted, marginBottom: 8 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
    marginBottom: 8,
  },
  itemOn: { borderColor: colors.board, backgroundColor: colors.boardSoft },
  question: { fontSize: 15, fontWeight: '600', color: colors.ink, lineHeight: 20 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  meta: { fontSize: 12, color: colors.muted, flexShrink: 1 },
  footer: { padding: 16, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line },
  error: { color: colors.bad, fontWeight: '600', marginBottom: 8 },
});
