// One mock test (teacher view):
// The teacher chooses: try the test herself first (optional), or give access to students straight away,
// then shares the link and code.
// Below: each student's result and the questions the class found hardest.
import React, { useCallback, useLayoutEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, RefreshControl, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Group, Row, ScoreBadge, SectionTitle, IconButton } from '../../components/UI';
import { colors, radius } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { getTestResults } from '../../services/storage';
import { testInviteMessage, shareOnWhatsApp, shareByEmail, shareMore } from '../../services/share';
import { formatDay } from '../../logic/scoring';
import { TEST_STATUS } from './TeacherTestsScreen';

export default function TestDetailScreen({ route, navigation }) {
  const { testId } = route.params;
  const { user } = useAuth();
  const { myTests, saveTest, deleteTest, refreshMyTests } = useData();
  const test = myTests.find((t) => t.id === testId);
  const [results, setResults] = useState(null);
  const [resultsError, setResultsError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState(null);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: 'Mock test',
      headerRight: test
        ? () => (
            <View style={{ flexDirection: 'row' }}>
              <IconButton name="create-outline" label="Edit test" onPress={() => navigation.navigate('CreateTest', { test })} />
              <IconButton name="trash-outline" color={colors.bad} label="Delete test" onPress={confirmDelete} />
            </View>
          )
        : undefined,
    });
  }, [navigation, test]);

  const loadResults = useCallback(async () => {
    if (!test || test.status === 'draft') return setResults([]);
    try {
      setResultsError('');
      setResults(await getTestResults(test.id));
    } catch (e) {
      setResultsError(e.message === 'timeout' ? 'Results need the internet. Pull down to try again.' : 'Could not load results.');
      setResults((r) => r || []);
    }
  }, [test?.id, test?.status]);

  useFocusEffect(
    useCallback(() => {
      loadResults();
    }, [loadResults])
  );

  if (!test) {
    return (
      <View style={[styles.safe, { padding: 24 }]}>
        <Text style={{ color: colors.muted }}>This test was deleted.</Text>
      </View>
    );
  }

  function flash(text, ok = true) {
    setMessage({ text, ok });
    setTimeout(() => setMessage(null), 4000);
  }

  function friendly(e) {
    if (e.message === 'timeout') return 'No internet connection. Connect and try again.';
    if (e.code === 'permission-denied') return 'Permission denied. Publish the latest Firestore rules in Firebase.';
    return e.message || 'Something went wrong.';
  }

  async function setStatus(status) {
    setBusy(true);
    try {
      await saveTest({ ...test, status });
      flash(status === 'live' ? 'Test is open. Share it with your class below.' : status === 'closed' ? 'Test closed. Students can no longer take it.' : 'Saved.');
    } catch (e) {
      flash(friendly(e), false);
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete() {
    Alert.alert('Delete this test?', `"${test.title}" will be removed and students can no longer open it. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteTest(test.id);
            navigation.goBack();
          } catch (e) {
            flash(friendly(e), false);
          }
        },
      },
    ]);
  }

  function takeTest() {
    navigation.navigate('Practice', {
      queue: test.questions.map((q) => q.id),
      index: 0,
      results: [],
      title: test.title,
      testId: test.id,
    });
  }

  async function refresh() {
    setRefreshing(true);
    await refreshMyTests();
    await loadResults();
    setRefreshing(false);
  }

  const invite = testInviteMessage(test, user.name);
  const st = TEST_STATUS[test.status] || TEST_STATUS.draft;
  const checked = !!test.previewedAt;

  // Class statistics
  const list = results || [];
  const classAvg = list.length ? Math.round(list.reduce((s, r) => s + r.bestScore, 0) / list.length) : null;
  const perQuestion = test.questions
    .map((q) => {
      const scores = list.map((r) => (r.perQuestion || []).find((p) => p.questionId === q.id)?.score).filter((x) => x !== undefined);
      return { q, avg: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null };
    })
    .filter((x) => x.avg !== null)
    .sort((a, b) => a.avg - b.avg);

  return (
    <ScrollView
      style={styles.safe}
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.board} />}
    >
      <View style={styles.titleRow}>
        <View style={[styles.status, { backgroundColor: st.bg }]}>
          <Text style={[styles.statusText, { color: st.color }]}>{st.label}</Text>
        </View>
        <Text style={styles.count}>{test.questions.length} questions</Text>
      </View>
      <Text style={styles.title}>{test.title}</Text>

      {message && (
        <View style={[styles.toast, { backgroundColor: message.ok ? colors.goodSoft : colors.badSoft }]}>
          <Ionicons name={message.ok ? 'checkmark-circle' : 'alert-circle'} size={18} color={message.ok ? colors.good : colors.bad} />
          <Text style={[styles.toastText, { color: message.ok ? colors.good : colors.bad }]}>{message.text}</Text>
        </View>
      )}

      {/* Steps: check the test first, then give access */}
      <View style={styles.panel}>
        <Step done title="Test created" text={`${test.questions.length} questions selected`} />
        <Step
          done={checked}
          active={!checked && test.status === 'draft'}
          title="Try it yourself (optional)"
          text={
            checked
              ? `You took it ${formatDay(test.previewedAt).toLowerCase()} and scored ${test.previewScore ?? '-'}%. Your attempt is not counted in student results.`
              : 'Take the test as a student would, to check the questions before sharing. You can skip this.'
          }
        >
          <Button title={checked ? 'Take it again' : 'Take the test myself'} icon="play" variant="secondary" onPress={takeTest} />
        </Step>
        <Step
          done={test.status === 'live'}
          active={test.status !== 'live'}
          title="Give access to students"
          text={
            test.status === 'live'
              ? 'Open. Students can join with the link or the code.'
              : test.status === 'closed'
              ? 'Closed. Reopen it to allow new attempts.'
              : 'Open the test now, with or without trying it first.'
          }
        >
          {test.status !== 'live' ? (
            <Button
              title={test.status === 'closed' ? 'Reopen test' : 'Give access to students'}
              icon="lock-open-outline"
              onPress={() => setStatus('live')}
              loading={busy}
            />
          ) : (
            <Button title="Close test" icon="lock-closed-outline" variant="danger" onPress={() => setStatus('closed')} loading={busy} />
          )}
        </Step>
        <Step
          last
          done={false}
          active={test.status === 'live'}
          title="Share with your class"
          text="The message has a link that opens the test in VivaVoice, plus the code as a backup."
        >
          <View style={[styles.codeBox, test.status !== 'live' && { opacity: 0.4 }]}>
            <Text style={styles.code}>{test.code}</Text>
          </View>
          {test.status === 'live' && (
            <View style={styles.shareRow}>
              <ShareButton icon="logo-whatsapp" label="WhatsApp" color="#1DA851" onPress={() => shareOnWhatsApp(invite)} />
              <ShareButton icon="mail-outline" label="Email" color={colors.board} onPress={() => shareByEmail(`Mock test: ${test.title}`, invite)} />
              <ShareButton icon="share-social-outline" label="More" color={colors.board} onPress={() => shareMore(invite, test.title)} />
            </View>
          )}
        </Step>
      </View>

      {test.status !== 'draft' && (
        <>
          <SectionTitle>Student results</SectionTitle>
          {results === null ? (
            <ActivityIndicator color={colors.board} style={{ marginVertical: 20 }} />
          ) : (
            <>
              {!!resultsError && <Text style={styles.warn}>{resultsError}</Text>}
              <View style={styles.statRow}>
                <Stat value={list.length} label="Students" />
                <Stat value={classAvg === null ? '-' : `${classAvg}%`} label="Class average" />
                <Stat value={list.filter((r) => r.bestScore >= 80).length} label="Viva ready" />
              </View>
              {list.length === 0 ? (
                <Text style={styles.none}>No student has finished this test yet. Pull down to refresh.</Text>
              ) : (
                <Group style={{ marginTop: 12 }}>
                  {list.map((r) => (
                    <Row
                      key={r.uid}
                      icon="person-outline"
                      title={r.name}
                      subtitle={`${r.attempts} attempt${r.attempts === 1 ? '' : 's'}, last ${formatDay(r.completedAt).toLowerCase()}, latest ${r.latestScore}%`}
                      right={<ScoreBadge score={r.bestScore} />}
                    />
                  ))}
                </Group>
              )}

              {perQuestion.length > 0 && (
                <>
                  <SectionTitle>Hardest questions for the class</SectionTitle>
                  <Group>
                    {perQuestion.map(({ q, avg }) => (
                      <Row key={q.id} title={q.question} subtitle="Class average" right={<ScoreBadge score={avg} />} />
                    ))}
                  </Group>
                </>
              )}
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}

function Step({ done, active, title, text, children, last }) {
  return (
    <View style={styles.step}>
      <View style={styles.stepRail}>
        <View style={[styles.dot, done && styles.dotDone, active && styles.dotActive]}>
          {done && <Ionicons name="checkmark" size={14} color="#fff" />}
        </View>
        {!last && <View style={styles.rail} />}
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 0 : 18 }}>
        <Text style={[styles.stepTitle, !done && !active && { color: colors.muted }]}>{title}</Text>
        <Text style={styles.stepText}>{text}</Text>
        {children && <View style={{ marginTop: 10 }}>{children}</View>}
      </View>
    </View>
  );
}

function ShareButton({ icon, label, color, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.share, pressed && { opacity: 0.7 }]}>
      <Ionicons name={icon} size={22} color={color} />
      <Text style={styles.shareText}>{label}</Text>
    </Pressable>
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
  container: { padding: 20, paddingBottom: 40 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  status: { paddingVertical: 3, paddingHorizontal: 9, borderRadius: 6, marginRight: 8 },
  statusText: { fontSize: 12, fontWeight: '800' },
  count: { fontSize: 13, color: colors.muted, fontWeight: '600' },
  title: { fontSize: 24, fontWeight: '800', color: colors.ink, letterSpacing: -0.4, marginTop: 8, marginBottom: 14 },
  toast: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: radius.sm, marginBottom: 12 },
  toastText: { marginLeft: 8, fontWeight: '700', flex: 1 },
  panel: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 16 },
  step: { flexDirection: 'row' },
  stepRail: { alignItems: 'center', width: 26, marginRight: 12 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  dotDone: { backgroundColor: colors.good, borderColor: colors.good },
  dotActive: { borderColor: colors.board },
  rail: { flex: 1, width: 2, backgroundColor: colors.line, marginTop: 2 },
  stepTitle: { fontSize: 15, fontWeight: '800', color: colors.ink },
  stepText: { fontSize: 13, color: colors.muted, marginTop: 2, lineHeight: 18 },
  codeBox: { backgroundColor: colors.bg, borderRadius: radius.sm, paddingVertical: 12, alignItems: 'center' },
  code: { fontSize: 30, fontWeight: '800', color: colors.board, letterSpacing: 6 },
  shareRow: { flexDirection: 'row', marginTop: 10 },
  share: { flex: 1, alignItems: 'center', paddingVertical: 10, marginHorizontal: 3, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line },
  shareText: { fontSize: 12, fontWeight: '700', color: colors.ink, marginTop: 4 },
  warn: { color: colors.warn, fontWeight: '600', marginBottom: 8 },
  statRow: { flexDirection: 'row', marginHorizontal: -4 },
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 12, marginHorizontal: 4 },
  statValue: { fontSize: 22, fontWeight: '800', color: colors.ink },
  statLabel: { fontSize: 12, color: colors.muted, fontWeight: '600', marginTop: 2 },
  none: { color: colors.muted, textAlign: 'center', marginTop: 16, lineHeight: 20 },
});
