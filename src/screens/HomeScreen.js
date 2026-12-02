// Home: today's goal, mock viva, focus subject and recent answers.
import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Group, Row, ProgressBar, SectionTitle, ScoreBadge, EmptyState, SyncPill } from '../components/UI';
import { colors, radius } from '../theme';
import { getSubject } from '../data/questions';
import { useAuth } from '../context/AuthContext';
import { useData, pickFresh } from '../context/DataContext';
import { weakestSubject, practiceStreak, answersToday, formatDay } from '../logic/scoring';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const { attempts, prefs, allQuestions, questionsFor, getQuestion, sync, syncNow, isTeacher, joinedTests, testResults } = useData();
  const pendingTests = joinedTests.filter((t) => t.status === 'live' && !testResults[t.id]);

  const today = answersToday(attempts);
  const goal = prefs.dailyGoal;
  const streak = practiceStreak(attempts);
  const weakest = weakestSubject(attempts);
  const firstName = (user.name || '').split(' ')[0];

  function startMockViva() {
    navigation.navigate('MockSetup');
  }

  function quickQuestion() {
    const [q] = pickFresh(allQuestions, 1, attempts);
    navigation.navigate('Practice', { queue: [q.id], index: 0, results: [], title: 'Quick question' });
  }

  function practiseWeakest() {
    const queue = pickFresh(questionsFor(weakest.subject), 3, attempts).map((q) => q.id);
    navigation.navigate('Practice', { queue, index: 0, results: [], title: getSubject(weakest.subject).name });
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greet}>{greeting()},</Text>
            <Text style={styles.name}>{firstName}</Text>
            <View style={styles.pillRow}>
              <SyncPill sync={sync} onPress={syncNow} />
              {isTeacher && (
                <View style={styles.teacherPill}>
                  <Text style={styles.teacherText}>Teacher</Text>
                </View>
              )}
            </View>
          </View>
          <Pressable onPress={() => navigation.navigate('Profile')} style={styles.avatar}>
            <Text style={styles.avatarText}>{(firstName[0] || '?').toUpperCase()}</Text>
          </Pressable>
        </View>

        {/* Today's goal + main call to action */}
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.heroLabel}>Today's goal</Text>
              <Text style={styles.heroCount}>
                {Math.min(today, goal)}
                <Text style={styles.heroOf}> / {goal} answers</Text>
              </Text>
            </View>
            <View style={styles.streak}>
              <MaterialCommunityIcons name="fire" size={18} color={colors.chalk} />
              <Text style={styles.streakText}>{streak} day{streak === 1 ? '' : 's'}</Text>
            </View>
          </View>
          <ProgressBar value={today / goal} />
          <Text style={styles.heroHint}>
            {today >= goal ? 'Goal done for today. Keep going if you like.' : `${goal - today} more to reach today's goal.`}
          </Text>

          <Pressable onPress={startMockViva} style={({ pressed }) => [styles.mockButton, pressed && { opacity: 0.9 }]}>
            <View style={styles.mockIcon}>
              <Ionicons name="mic" size={22} color={colors.board} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.mockTitle}>Start a mock viva</Text>
              <Text style={styles.mockSub}>Choose subject, difficulty and length</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.board} />
          </Pressable>
        </View>

        <SectionTitle>Practise now</SectionTitle>
        <Group>
          {pendingTests.length > 0 && (
            <Row
              icon="clipboard-outline"
              iconColor={colors.bad}
              title={`${pendingTests.length} test${pendingTests.length === 1 ? '' : 's'} from your teacher`}
              subtitle={pendingTests.map((t) => t.title).join(', ')}
              onPress={() => navigation.navigate('Tests')}
            />
          )}
          <Row
            icon="flash-outline"
            title="Quick question"
            subtitle="One question you haven't practised recently"
            onPress={quickQuestion}
          />
          {weakest && (
            <Row
              icon="trending-up"
              iconColor={colors.warn}
              title={`Focus on ${getSubject(weakest.subject).name}`}
              subtitle={`Your weakest subject, average ${weakest.average}%. Practise 3 questions.`}
              onPress={practiseWeakest}
            />
          )}
        </Group>

        <SectionTitle action={attempts.length ? 'See all' : null} onAction={() => navigation.navigate('Progress')}>
          Recent answers
        </SectionTitle>
        {attempts.length === 0 ? (
          <EmptyState
            icon="mic-outline"
            title="No answers yet"
            text="Start a mock viva or pick a subject from the Library."
            action="Start a mock viva"
            onAction={startMockViva}
          />
        ) : (
          <Group>
            {attempts.slice(0, 3).map((a, i) => {
              const q = getQuestion(a.questionId);
              if (!q) return null;
              return (
                <Row
                  key={a.createdAt + '-' + i}
                  title={q.question}
                  subtitle={`${getSubject(a.subject).name}, ${formatDay(a.createdAt)}`}
                  right={<ScoreBadge score={a.score} />}
                  onPress={() => navigation.navigate('Practice', { queue: [q.id], index: 0, results: [] })}
                />
              );
            })}
          </Group>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 20 },
  pillRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  teacherPill: { backgroundColor: colors.chalkSoft, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 10, marginLeft: 8 },
  teacherText: { fontSize: 12, fontWeight: '800', color: colors.board },
  greet: { fontSize: 15, color: colors.muted, fontWeight: '600' },
  name: { fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.6 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.chalkSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '800', color: colors.board },
  hero: { backgroundColor: colors.board, borderRadius: radius.lg, padding: 20 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  heroLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 14, fontWeight: '600' },
  heroCount: { color: '#fff', fontSize: 34, fontWeight: '800', letterSpacing: -1 },
  heroOf: { fontSize: 16, fontWeight: '600', color: 'rgba(255,255,255,0.7)', letterSpacing: 0 },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
  },
  streakText: { color: '#fff', fontWeight: '700', marginLeft: 4 },
  heroHint: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 10 },
  mockButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.chalk,
    borderRadius: radius.md,
    padding: 14,
    marginTop: 18,
  },
  mockIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  mockTitle: { fontSize: 16, fontWeight: '800', color: colors.boardDeep },
  mockSub: { fontSize: 13, color: colors.board, marginTop: 1 },
});
