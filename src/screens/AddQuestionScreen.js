// Create or edit a question.
// mode 'custom'  → a student's private practice question (saved to their account).
// mode 'teacher' → a teacher's question; it can be saved as a draft or published for all students.
import React, { useLayoutEffect, useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, KeyboardAvoidingView, Switch } from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';
import { Ionicons } from '@expo/vector-icons';
import { Button, ChipRow } from '../components/UI';
import { colors, radius } from '../theme';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { SUBJECTS, DIFFICULTIES } from '../data/questions';
import { newId } from '../services/storage';

// Each line is one key point. Words after commas are other ways of saying the same point.
export function parseKeyPoints(text) {
  return text
    .split('\n')
    .map((line) => line.split(',').map((w) => w.trim()).filter(Boolean))
    .filter((variants) => variants.length > 0)
    .map((variants) => ({ label: variants[0], variants }));
}

function pointsToText(keyPoints = []) {
  return keyPoints.map((p) => p.variants.join(', ')).join('\n');
}

export default function AddQuestionScreen({ route, navigation }) {
  const mode = route.params?.mode || 'custom';
  const existing = route.params?.question;
  const isTeacherMode = mode === 'teacher';
  const { user } = useAuth();
  const { addCustomQuestion, saveTeacherQuestion } = useData();
  const headerHeight = useHeaderHeight();

  const [subject, setSubject] = useState(existing?.subject || (isTeacherMode ? SUBJECTS[0].id : 'custom'));
  const [topic, setTopic] = useState(existing?.topic || '');
  const [difficulty, setDifficulty] = useState(existing?.difficulty || 'Medium');
  const [question, setQuestion] = useState(existing?.question || '');
  const [points, setPoints] = useState(pointsToText(existing?.keyPoints));
  const [answer, setAnswer] = useState(existing?.modelAnswer || '');
  const [published, setPublished] = useState(existing ? !!existing.published : true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: existing ? 'Edit question' : isTeacherMode ? 'New class question' : 'New question' });
  }, [navigation]);

  const parsedPoints = parseKeyPoints(points);

  function validate() {
    const q = question.trim();
    if (q.length < 8) return 'Write the full question (at least 8 characters).';
    if (q.length > 300) return 'The question is too long (300 characters max).';
    if (parsedPoints.length < 2) return 'Add at least 2 key points, one per line.';
    if (parsedPoints.length > 8) return 'Use 8 key points or fewer.';
    if (parsedPoints.some((p) => p.label.length < 2)) return 'Each key point needs at least 2 letters.';
    if (isTeacherMode && answer.trim().length < 20) return 'Add a model answer for students (at least 20 characters).';
    if (answer.length > 2000) return 'The model answer is too long (2000 characters max).';
    return null;
  }

  async function save() {
    setError('');
    const problem = validate();
    if (problem) return setError(problem);
    setSaving(true);
    const now = Date.now();
    const base = {
      id: existing?.id || (isTeacherMode ? 'teacher-' : 'custom-') + newId(),
      subject,
      topic: topic.trim() || 'General',
      difficulty,
      question: question.trim().replace(/\s+/g, ' '),
      keyPoints: parsedPoints,
      modelAnswer: answer.trim() || 'No model answer added. Review your notes for this question.',
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    try {
      if (isTeacherMode) {
        await saveTeacherQuestion({ ...base, published, authorId: user.uid, authorName: user.name });
      } else {
        await addCustomQuestion(base);
      }
      navigation.goBack();
    } catch (e) {
      setError(
        e.message === 'timeout'
          ? 'No internet connection. Teacher questions are saved online, so connect and try again.'
          : e.code === 'permission-denied'
          ? 'Permission denied. Publish the latest Firestore rules and make sure this is a teacher account.'
          : e.message || 'Could not save the question. Try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {isTeacherMode && (
          <>
            <Text style={styles.label}>Subject</Text>
            <ChipRow options={SUBJECTS.map((s) => ({ label: s.name, value: s.id }))} value={subject} onChange={setSubject} />
          </>
        )}

        <Text style={styles.label}>Question</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. What is a constructor in Java?"
          placeholderTextColor={colors.faint}
          value={question}
          onChangeText={setQuestion}
          multiline
          maxLength={300}
        />

        <View style={styles.twoCol}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={styles.label}>Topic</Text>
            <TextInput
              style={[styles.input, { minHeight: 48 }]}
              placeholder="e.g. Constructors"
              placeholderTextColor={colors.faint}
              value={topic}
              onChangeText={setTopic}
              maxLength={40}
            />
          </View>
        </View>

        <Text style={styles.label}>Difficulty</Text>
        <ChipRow options={DIFFICULTIES} value={difficulty} onChange={setDifficulty} />

        <Text style={styles.label}>Key points</Text>
        <Text style={styles.help}>One point per line. Add other ways of saying it after a comma.</Text>
        <TextInput
          style={[styles.input, { minHeight: 120 }]}
          placeholder={'same name as class\nno return type\ncalled automatically, called when object is created'}
          placeholderTextColor={colors.faint}
          value={points}
          onChangeText={setPoints}
          multiline
          autoCapitalize="none"
        />
        {parsedPoints.length > 0 && (
          <View style={styles.preview}>
            {parsedPoints.map((p, i) => (
              <View key={i} style={styles.previewRow}>
                <Ionicons name="checkmark-circle-outline" size={16} color={colors.good} />
                <Text style={styles.previewText}>
                  {p.label}
                  {p.variants.length > 1 && <Text style={{ color: colors.muted }}>  (+{p.variants.length - 1} more)</Text>}
                </Text>
              </View>
            ))}
          </View>
        )}

        <Text style={styles.label}>Model answer{isTeacherMode ? '' : ' (optional)'}</Text>
        <TextInput
          style={[styles.input, { minHeight: 100 }]}
          placeholder="The answer you would expect in the viva"
          placeholderTextColor={colors.faint}
          value={answer}
          onChangeText={setAnswer}
          multiline
          maxLength={2000}
        />

        {isTeacherMode && (
          <View style={styles.publishRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.publishTitle}>Publish to students</Text>
              <Text style={styles.help}>
                {published ? 'Students will see this question in their Library.' : 'Saved as a draft. Only you can see it.'}
              </Text>
            </View>
            <Switch value={published} onValueChange={setPublished} trackColor={{ true: colors.board }} thumbColor="#fff" />
          </View>
        )}

        {!!error && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.bad} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
        <Button
          title={existing ? 'Save changes' : isTeacherMode && published ? 'Publish question' : 'Save question'}
          icon="checkmark"
          onPress={save}
          loading={saving}
          style={{ marginTop: 16 }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, paddingBottom: 40 },
  label: { fontSize: 15, fontWeight: '700', color: colors.ink, marginBottom: 8, marginTop: 16 },
  help: { fontSize: 13, color: colors.muted, marginBottom: 8 },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: 14,
    fontSize: 15,
    color: colors.ink,
    textAlignVertical: 'top',
    minHeight: 54,
  },
  twoCol: { flexDirection: 'row' },
  preview: { backgroundColor: colors.goodSoft, borderRadius: radius.sm, padding: 12, marginTop: 8 },
  previewRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 2 },
  previewText: { marginLeft: 6, fontSize: 14, color: colors.ink, fontWeight: '600', flex: 1 },
  publishRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginTop: 20,
  },
  publishTitle: { fontSize: 15, fontWeight: '700', color: colors.ink, marginBottom: 2 },
  errorBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.badSoft, padding: 12, borderRadius: radius.sm, marginTop: 16 },
  errorText: { flex: 1, marginLeft: 8, color: colors.bad, fontWeight: '600' },
});
