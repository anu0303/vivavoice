// Progress: weekly activity, subject scores, speaking habits and full answer history.
import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { Group, Row, ScoreBadge, SectionTitle, EmptyState, scoreColors } from '../components/UI';
import { colors, radius } from '../theme';
import { SUBJECTS, CUSTOM_SUBJECT, getSubject } from '../data/questions';
import { useData } from '../context/DataContext';
import { Chip } from '../components/UI';
import StudentsProgress from './teacher/StudentsProgress';
import { subjectStats, practiceStreak, weeklyActivity, formatDay, strongestSubject, weakestSubject, scoreTrend, improvement } from '../logic/scoring';

function MyProgress({ navigation }) {
  const { attempts, getQuestion, isTeacher } = useData();

  if (attempts.length === 0) {
    return (
      <View>
          <EmptyState
            icon="stats-chart-outline"
            title="Your progress shows up here"
            text="Answer a few questions to see your scores, weak subjects and speaking stats."
            action="Go to Library"
            onAction={() => navigation.navigate(isTeacher ? 'LibraryPage' : 'Library')}
          />
      </View>
    );
  }

  const stats = subjectStats(attempts);
  const week = weeklyActivity(attempts);
  const maxDay = Math.max(1, ...week.map((d) => d.count));
  const overall = Math.round(attempts.reduce((s, a) => s + a.score, 0) / attempts.length);
  const voice = attempts.filter((a) => a.mode === 'voice' && a.wpm);
  const avgWpm = voice.length ? Math.round(voice.reduce((s, a) => s + a.wpm, 0) / voice.length) : null;
  const avgFillers = voice.length ? (voice.reduce((s, a) => s + (a.fillers || 0), 0) / voice.length).toFixed(1) : null;
  const subjects = [...SUBJECTS, CUSTOM_SUBJECT].filter((s) => stats[s.id] || s.id !== 'custom');
  const strongest = strongestSubject(attempts);
  const weakest = weakestSubject(attempts);
  const showBestWorst = strongest && weakest && strongest.subject !== weakest.subject;
  const trend = scoreTrend(attempts, 12);
  const change = improvement(attempts);

  return (
    <View>
        <View style={styles.statsRow}>
          <Stat value={attempts.length} label="Answers" />
          <Stat value={`${overall}%`} label="Average score" />
          <Stat value={practiceStreak(attempts)} label="Day streak" />
        </View>

        {showBestWorst && (
          <View style={[styles.statsRow, { marginTop: 8 }]}>
            <Highlight icon="trophy-outline" color={colors.good} label="Strongest" subject={strongest} />
            <Highlight icon="trending-up" color={colors.warn} label="Needs work" subject={weakest} />
          </View>
        )}

        <SectionTitle>This week</SectionTitle>
        <View style={styles.panel}>
          <View style={styles.chart}>
            {week.map((d, i) => (
              <View key={i} style={styles.chartCol}>
                <Text style={styles.chartCount}>{d.count || ''}</Text>
                <View
                  style={[
                    styles.chartBar,
                    { height: 8 + (d.count / maxDay) * 90, backgroundColor: d.count ? colors.board : colors.line },
                    i === 6 && d.count > 0 ? { backgroundColor: colors.chalk } : null,
                  ]}
                />
                <Text style={[styles.chartLabel, i === 6 && { color: colors.ink }]}>{d.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <SectionTitle>Score trend</SectionTitle>
        <View style={styles.panel}>
          <Text style={styles.trendText}>
            {change
              ? change.change > 0
                ? `Up ${change.change}% since you started: first 5 answers averaged ${change.first}%, latest 5 average ${change.latest}%.`
                : change.change < 0
                ? `Down ${Math.abs(change.change)}%: first 5 answers averaged ${change.first}%, latest 5 average ${change.latest}%. Review model answers.`
                : `Steady at ${change.latest}% across your first and latest answers.`
              : 'Answer at least 6 questions to see how you are improving.'}
          </Text>
          <View style={styles.trend}>
            {trend.map((score, i) => (
              <View key={i} style={styles.trendCol}>
                <View style={[styles.trendBar, { height: 6 + score * 0.7, backgroundColor: scoreColors(score).fg }]} />
              </View>
            ))}
          </View>
          <Text style={styles.trendCaption}>Last {trend.length} answers, oldest on the left</Text>
        </View>

        <SectionTitle>By subject</SectionTitle>
        <View style={styles.panel}>
          {subjects.map((s) => {
            const avg = stats[s.id]?.average;
            return (
              <View key={s.id} style={styles.subjectRow}>
                <View style={[styles.subjectIcon, { backgroundColor: s.tint }]}>
                  <MaterialCommunityIcons name={s.icon} size={16} color={s.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.subjectTop}>
                    <Text style={styles.subjectName}>{s.name}</Text>
                    <Text style={styles.subjectValue}>{avg !== undefined ? `${avg}%` : 'Not started'}</Text>
                  </View>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${avg || 0}%`, backgroundColor: s.color }]} />
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {avgWpm && (
          <>
            <SectionTitle>Speaking habits</SectionTitle>
            <View style={styles.statsRow}>
              <Stat value={avgWpm} label="Words per minute" hint="Aim for 110 to 150" />
              <Stat value={avgFillers} label="Filler words per answer" hint="Lower is better" />
            </View>
          </>
        )}

        <SectionTitle>History</SectionTitle>
        <Group>
          {attempts.slice(0, 20).map((a, i) => {
            const q = getQuestion(a.questionId);
            if (!q) return null;
            return (
              <Row
                key={a.createdAt + '-' + i}
                title={q.question}
                subtitle={`${getSubject(a.subject).name}, ${formatDay(a.createdAt)}${a.mode === 'voice' ? ', spoken' : ''}`}
                right={<ScoreBadge score={a.score} />}
                onPress={() => navigation.navigate('Practice', { queue: [q.id], index: 0, results: [] })}
              />
            );
          })}
        </Group>
    </View>
  );
}

// Students see their own progress. Teachers can switch between their own practice and their students' results.
export default function ProgressScreen({ navigation, route }) {
  const { isTeacher } = useData();
  const [view, setView] = React.useState(route?.params?.view || 'mine');
  React.useEffect(() => {
    if (route?.params?.view) setView(route.params.view);
  }, [route?.params?.view]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Progress</Text>
        {isTeacher && (
          <View style={styles.segment}>
            <View style={{ marginRight: 8 }}>
              <Chip label="My students" active={view === 'students'} onPress={() => setView('students')} />
            </View>
            <Chip label="My practice" active={view === 'mine'} onPress={() => setView('mine')} />
          </View>
        )}
        {isTeacher && view === 'students' ? <StudentsProgress navigation={navigation} /> : <MyProgress navigation={navigation} />}
      </ScrollView>
    </SafeAreaView>
  );
}

function Highlight({ icon, color, label, subject }) {
  const s = getSubject(subject.subject);
  return (
    <View style={styles.stat}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Ionicons name={icon} size={16} color={color} />
        <Text style={[styles.statLabel, { marginTop: 0, marginLeft: 6, color }]}>{label}</Text>
      </View>
      <Text style={styles.highlightName} numberOfLines={1}>{s.name}</Text>
      <Text style={styles.statHint}>Average {subject.average}%</Text>
    </View>
  );
}

function Stat({ value, label, hint }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {hint && <Text style={styles.statHint}>{hint}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, paddingBottom: 32 },
  title: { fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.6, marginBottom: 16 },
  segment: { flexDirection: 'row', marginBottom: 16 },
  statsRow: { flexDirection: 'row', marginHorizontal: -4 },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginHorizontal: 4,
  },
  statValue: { fontSize: 24, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  statLabel: { fontSize: 12, color: colors.muted, fontWeight: '600', marginTop: 2 },
  statHint: { fontSize: 11, color: colors.faint, marginTop: 4 },
  panel: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 16 },
  highlightName: { fontSize: 16, fontWeight: '800', color: colors.ink, marginTop: 6 },
  trendText: { fontSize: 14, color: colors.ink, lineHeight: 20, marginBottom: 12 },
  trend: { flexDirection: 'row', alignItems: 'flex-end', height: 80 },
  trendCol: { flex: 1, alignItems: 'center' },
  trendBar: { width: 12, borderRadius: 4 },
  trendCaption: { fontSize: 11, color: colors.faint, marginTop: 8 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 140 },
  chartCol: { alignItems: 'center', flex: 1 },
  chartCount: { fontSize: 12, fontWeight: '700', color: colors.muted, marginBottom: 4 },
  chartBar: { width: 22, borderRadius: 6 },
  chartLabel: { fontSize: 11, color: colors.muted, fontWeight: '700', marginTop: 6 },
  subjectRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  subjectIcon: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  subjectTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  subjectName: { fontSize: 14, fontWeight: '700', color: colors.ink },
  subjectValue: { fontSize: 13, fontWeight: '700', color: colors.muted },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.bg, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
});
