// End of a mock viva / practice session: overall score and per-question breakdown.
import React, { useLayoutEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, Group, Row, ScoreBadge } from '../components/UI';
import { colors, radius } from '../theme';
import { useData } from '../context/DataContext';
import { getSubject } from '../data/questions';
import { getGrade } from '../logic/scoring';

export default function SummaryScreen({ route, navigation }) {
  const { results } = route.params;
  const { getQuestion } = useData();

  useLayoutEffect(() => {
    navigation.setOptions({ title: 'Session summary', headerBackVisible: false });
  }, [navigation]);

  const answered = results.filter((r) => r.score !== null);
  const average = answered.length ? Math.round(answered.reduce((s, r) => s + r.score, 0) / answered.length) : 0;
  const grade = getGrade(average);
  const toRetry = results.filter((r) => r.score === null || r.score < 80).map((r) => r.questionId);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.hero}>
          <Ionicons name="ribbon-outline" size={30} color={colors.chalk} />
          <Text style={styles.heroScore}>{average}%</Text>
          <Text style={styles.heroLabel}>{grade.label}</Text>
          <Text style={styles.heroText}>
            You answered {answered.length} of {results.length} questions
            {results.length - answered.length > 0 ? ` and skipped ${results.length - answered.length}` : ''}.
          </Text>
        </View>

        <Text style={styles.section}>Question by question</Text>
        <Group>
          {results.map((r, i) => {
            const q = getQuestion(r.questionId);
            if (!q) return null;
            return (
              <Row
                key={r.questionId + i}
                title={q.question}
                subtitle={r.score === null ? 'Skipped' : getSubject(q.subject).name}
                right={r.score === null ? <Text style={styles.skipped}>Skipped</Text> : <ScoreBadge score={r.score} />}
                onPress={() => navigation.replace('Practice', { queue: [q.id], index: 0, results: [] })}
              />
            );
          })}
        </Group>
      </ScrollView>

      <View style={styles.footer}>
        {toRetry.length > 0 && (
          <Button
            title={`Practise ${toRetry.length} weak question${toRetry.length === 1 ? '' : 's'} again`}
            icon="refresh"
            onPress={() => navigation.replace('Practice', { queue: toRetry, index: 0, results: [], title: 'Retry' })}
            style={{ marginBottom: 8 }}
          />
        )}
        <Button title="Back to home" variant="secondary" onPress={() => navigation.popToTop()} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20 },
  hero: { backgroundColor: colors.board, borderRadius: radius.lg, padding: 24, alignItems: 'center' },
  heroScore: { fontSize: 52, fontWeight: '800', color: '#fff', letterSpacing: -2, marginTop: 8 },
  heroLabel: { fontSize: 18, fontWeight: '800', color: colors.chalk },
  heroText: { fontSize: 14, color: 'rgba(255,255,255,0.75)', marginTop: 8, textAlign: 'center' },
  section: { fontSize: 17, fontWeight: '800', color: colors.ink, marginTop: 24, marginBottom: 10 },
  skipped: { fontSize: 13, color: colors.muted, fontWeight: '700' },
  footer: { padding: 16, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line },
});
