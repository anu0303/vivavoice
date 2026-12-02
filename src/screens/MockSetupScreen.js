// Mock viva setup: choose subject, difficulty and number of questions.
// Questions are picked to avoid repetition (unpractised first, then the oldest practised).
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, ChipRow } from '../components/UI';
import { colors, radius } from '../theme';
import { SUBJECTS, DIFFICULTIES } from '../data/questions';
import { useData, pickFresh } from '../context/DataContext';

const LENGTHS = [3, 5, 10];

export default function MockSetupScreen({ navigation }) {
  const { attempts, questionsFor, publishedQuestions, customQuestions } = useData();
  const [subject, setSubject] = useState('all');
  const [difficulty, setDifficulty] = useState('Any');
  const [length, setLength] = useState(5);

  const subjectOptions = [
    { label: 'All subjects', value: 'all' },
    ...SUBJECTS.map((s) => ({ label: s.name, value: s.id })),
    ...(publishedQuestions.length ? [{ label: 'From teachers', value: 'teacher' }] : []),
    ...(customQuestions.length ? [{ label: 'My questions', value: 'custom' }] : []),
  ];

  const pool = questionsFor(subject === 'all' ? null : subject).filter(
    (q) => difficulty === 'Any' || (q.difficulty || 'Medium') === difficulty
  );
  const practisedIds = new Set(attempts.map((a) => a.questionId));
  const fresh = pool.filter((q) => !practisedIds.has(q.id)).length;
  const count = Math.min(length, pool.length);

  function start() {
    const queue = pickFresh(pool, count, attempts).map((q) => q.id);
    navigation.replace('Practice', { queue, index: 0, results: [], title: 'Mock viva' });
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.intro}>Answer each question as you would in front of the examiner. You can skip any question.</Text>

        <Text style={styles.label}>Subject</Text>
        <ChipRow options={subjectOptions} value={subject} onChange={setSubject} />

        <Text style={styles.label}>Difficulty</Text>
        <ChipRow options={['Any', ...DIFFICULTIES]} value={difficulty} onChange={setDifficulty} />

        <Text style={styles.label}>Number of questions</Text>
        <ChipRow options={LENGTHS.map((n) => ({ label: `${n} questions`, value: n }))} value={length} onChange={setLength} />

        <View style={styles.summary}>
          <Ionicons name={pool.length ? 'information-circle-outline' : 'alert-circle-outline'} size={20} color={pool.length ? colors.board : colors.bad} />
          <Text style={[styles.summaryText, !pool.length && { color: colors.bad }]}>
            {pool.length === 0
              ? 'No questions match. Choose another subject or difficulty.'
              : `${pool.length} question${pool.length === 1 ? '' : 's'} available, ${fresh} not practised yet. New questions come first.`}
          </Text>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button
          title={count ? `Start mock viva (${count} question${count === 1 ? '' : 's'})` : 'Start mock viva'}
          icon="mic"
          onPress={start}
          disabled={!count}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20 },
  intro: { fontSize: 15, color: colors.muted, lineHeight: 21 },
  label: { fontSize: 15, fontWeight: '800', color: colors.ink, marginTop: 22, marginBottom: 10 },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: 14,
    marginTop: 24,
  },
  summaryText: { flex: 1, marginLeft: 10, fontSize: 14, color: colors.ink, lineHeight: 20 },
  footer: { padding: 16, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line },
});
