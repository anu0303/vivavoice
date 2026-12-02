// Teacher home: class overview and quick actions.
import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Group, Row, SectionTitle, EmptyState, SyncPill } from '../../components/UI';
import { colors, radius } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { getTestResults } from '../../services/storage';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const STATUS = { draft: 'Draft, not shared yet', live: 'Open to students', closed: 'Closed' };

export default function TeacherHomeScreen({ navigation }) {
  const { user } = useAuth();
  const { myTests, teachingQuestions, sync, syncNow, refreshMyTests } = useData();
  const [summary, setSummary] = useState({ students: 0, average: null });
  const [refreshing, setRefreshing] = useState(false);
  const firstName = (user.name || '').split(' ')[0];
  const live = myTests.filter((t) => t.status === 'live');

  // Count unique students and the average score across all tests.
  const loadSummary = useCallback(async () => {
    try {
      const all = await Promise.all(myTests.filter((t) => t.status !== 'draft').map((t) => getTestResults(t.id)));
      const flat = all.flat();
      const students = new Set(flat.map((r) => r.uid)).size;
      const average = flat.length ? Math.round(flat.reduce((s, r) => s + r.bestScore, 0) / flat.length) : null;
      setSummary({ students, average });
    } catch (e) {}
  }, [myTests]);

  useFocusEffect(
    useCallback(() => {
      loadSummary();
    }, [loadSummary])
  );

  async function refresh() {
    setRefreshing(true);
    await refreshMyTests();
    await loadSummary();
    setRefreshing(false);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.board} />}
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greet}>{greeting()},</Text>
            <Text style={styles.name}>{firstName}</Text>
            <View style={styles.pillRow}>
              <SyncPill sync={sync} onPress={syncNow} />
              <View style={styles.teacherPill}>
                <Text style={styles.teacherText}>Teacher</Text>
              </View>
            </View>
          </View>
          <Pressable onPress={() => navigation.navigate('Profile')} style={styles.avatar}>
            <Text style={styles.avatarText}>{(firstName[0] || '?').toUpperCase()}</Text>
          </Pressable>
        </View>

        <View style={styles.hero}>
          <Text style={styles.heroLabel}>Your class</Text>
          <View style={styles.statRow}>
            <Stat value={live.length} label="Open tests" />
            <Stat value={summary.students} label="Students tested" />
            <Stat value={summary.average === null ? '-' : `${summary.average}%`} label="Class average" />
          </View>
          <Pressable onPress={() => navigation.navigate('CreateTest')} style={({ pressed }) => [styles.cta, pressed && { opacity: 0.9 }]}>
            <View style={styles.ctaIcon}>
              <Ionicons name="clipboard-outline" size={22} color={colors.board} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.ctaTitle}>Create a mock test</Text>
              <Text style={styles.ctaSub}>Pick or write questions, then share a link with your class</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.board} />
          </Pressable>
        </View>

        <SectionTitle action={myTests.length ? 'See all' : null} onAction={() => navigation.navigate('Tests')}>
          Recent tests
        </SectionTitle>
        {myTests.length === 0 ? (
          <EmptyState
            icon="clipboard-outline"
            title="No mock tests yet"
            text="Create a test from the question bank or your own questions, then share it with your class."
            action="Create a mock test"
            onAction={() => navigation.navigate('CreateTest')}
          />
        ) : (
          <Group>
            {myTests.slice(0, 3).map((t) => (
              <Row
                key={t.id}
                icon={t.status === 'live' ? 'radio-outline' : t.status === 'closed' ? 'lock-closed-outline' : 'create-outline'}
                iconColor={t.status === 'live' ? colors.good : colors.muted}
                title={t.title}
                subtitle={`${t.questions.length} questions, ${STATUS[t.status]}`}
                onPress={() => navigation.navigate('TestDetail', { testId: t.id })}
              />
            ))}
          </Group>
        )}

        <SectionTitle>Shortcuts</SectionTitle>
        <Group>
          <Row
            icon="add-circle-outline"
            title="Write a class question"
            subtitle={`${teachingQuestions.length} question${teachingQuestions.length === 1 ? '' : 's'} written so far`}
            onPress={() => navigation.navigate('AddQuestion', { mode: 'teacher' })}
          />
          <Row
            icon="mic-outline"
            title="Practise myself"
            subtitle="Open the question library"
            onPress={() => navigation.navigate('LibraryPage')}
          />
          <Row
            icon="people-outline"
            title="Student results"
            subtitle="Scores for every test you shared"
            onPress={() => navigation.navigate('Progress', { view: 'students' })}
          />
        </Group>
      </ScrollView>
    </SafeAreaView>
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
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 20 },
  greet: { fontSize: 15, color: colors.muted, fontWeight: '600' },
  name: { fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.6 },
  pillRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  teacherPill: { backgroundColor: colors.chalkSoft, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 10, marginLeft: 8 },
  teacherText: { fontSize: 12, fontWeight: '800', color: colors.board },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.chalkSoft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '800', color: colors.board },
  hero: { backgroundColor: colors.board, borderRadius: radius.lg, padding: 20 },
  heroLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 14, fontWeight: '600', marginBottom: 10 },
  statRow: { flexDirection: 'row' },
  stat: { flex: 1 },
  statValue: { color: '#fff', fontSize: 28, fontWeight: '800', letterSpacing: -0.8 },
  statLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '600', marginTop: 2 },
  cta: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.chalk, borderRadius: radius.md, padding: 14, marginTop: 18 },
  ctaIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  ctaTitle: { fontSize: 16, fontWeight: '800', color: colors.boardDeep },
  ctaSub: { fontSize: 13, color: colors.board, marginTop: 1 },
});
