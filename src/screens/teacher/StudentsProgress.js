// Teacher progress view: results of every student, for every test the teacher has shared.
import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Group, Row, ScoreBadge, SectionTitle, EmptyState } from '../../components/UI';
import { colors, radius } from '../../theme';
import { useData } from '../../context/DataContext';
import { getTestResults } from '../../services/storage';
import { formatDay } from '../../logic/scoring';

export default function StudentsProgress({ navigation }) {
  const { myTests } = useData();
  const shared = myTests.filter((t) => t.status !== 'draft');
  const [data, setData] = useState(null); // { [testId]: results[] }
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        try {
          const entries = await Promise.all(shared.map(async (t) => [t.id, await getTestResults(t.id)]));
          if (!cancelled) {
            setData(Object.fromEntries(entries));
            setError('');
          }
        } catch (e) {
          if (!cancelled) {
            setError(e.message === 'timeout' ? 'Student results need the internet.' : 'Could not load student results.');
            setData((d) => d || {});
          }
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [shared.map((t) => t.id).join(',')])
  );

  if (shared.length === 0) {
    return (
      <EmptyState
        icon="people-outline"
        title="No shared tests yet"
        text="Create a mock test, take it yourself, open it and share the code. Student results appear here."
        action="Create a mock test"
        onAction={() => navigation.navigate('CreateTest')}
      />
    );
  }
  if (data === null) return <ActivityIndicator color={colors.board} style={{ marginTop: 30 }} />;

  // Combine results per student across all tests.
  const byStudent = {};
  shared.forEach((t) =>
    (data[t.id] || []).forEach((r) => {
      if (!byStudent[r.uid]) byStudent[r.uid] = { name: r.name, email: r.email, scores: [], last: 0 };
      byStudent[r.uid].scores.push(r.bestScore);
      byStudent[r.uid].last = Math.max(byStudent[r.uid].last, r.completedAt);
    })
  );
  const students = Object.entries(byStudent)
    .map(([uid, s]) => ({ uid, ...s, avg: Math.round(s.scores.reduce((a, b) => a + b, 0) / s.scores.length) }))
    .sort((a, b) => a.avg - b.avg);
  const all = Object.values(data).flat();
  const classAvg = all.length ? Math.round(all.reduce((s, r) => s + r.bestScore, 0) / all.length) : null;

  return (
    <View>
      {!!error && <Text style={styles.warn}>{error}</Text>}
      <View style={styles.statRow}>
        <Stat value={students.length} label="Students" />
        <Stat value={all.length} label="Tests taken" />
        <Stat value={classAvg === null ? '-' : `${classAvg}%`} label="Class average" />
      </View>

      <SectionTitle>By test</SectionTitle>
      <Group>
        {shared.map((t) => {
          const rs = data[t.id] || [];
          const avg = rs.length ? Math.round(rs.reduce((s, r) => s + r.bestScore, 0) / rs.length) : null;
          return (
            <Row
              key={t.id}
              icon={t.status === 'live' ? 'radio-outline' : 'lock-closed-outline'}
              iconColor={t.status === 'live' ? colors.good : colors.muted}
              title={t.title}
              subtitle={`${rs.length} student${rs.length === 1 ? '' : 's'}${t.status === 'closed' ? ', closed' : ''}`}
              right={avg === null ? <Text style={styles.none}>No results</Text> : <ScoreBadge score={avg} />}
              onPress={() => navigation.navigate('TestDetail', { testId: t.id })}
            />
          );
        })}
      </Group>

      <SectionTitle>By student</SectionTitle>
      {students.length === 0 ? (
        <Text style={styles.empty}>No student has finished a test yet.</Text>
      ) : (
        <>
          <Text style={styles.hint}>Lowest average first, so you can see who needs help.</Text>
          <Group>
            {students.map((s) => (
              <Row
                key={s.uid}
                icon="person-outline"
                title={s.name}
                subtitle={`${s.scores.length} test${s.scores.length === 1 ? '' : 's'}, last ${formatDay(s.last).toLowerCase()}`}
                right={<ScoreBadge score={s.avg} />}
              />
            ))}
          </Group>
        </>
      )}
    </View>
  );
}

function Stat({ value, label }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  warn: { color: colors.warn, fontWeight: '600', marginBottom: 10 },
  statRow: { flexDirection: 'row', marginHorizontal: -4 },
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 14, marginHorizontal: 4 },
  statValue: { fontSize: 24, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  statLabel: { fontSize: 12, color: colors.muted, fontWeight: '600', marginTop: 2 },
  none: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 6 },
  hint: { fontSize: 13, color: colors.muted, marginBottom: 8 },
});
