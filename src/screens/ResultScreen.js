// Result: score, key points covered / missed, speaking stats and the model answer.
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, IconButton } from '../components/UI';
import { colors, radius } from '../theme';
import { useData } from '../context/DataContext';
import { speakQuestion, stopSpeaking } from '../services/speech';
import { formatTime } from '../logic/scoring';

export default function ResultScreen({ route, navigation }) {
  const { queue, index, results, title, answer, result, speech, seconds } = route.params;
  const { getQuestion, prefs, toggleBookmark } = useData();
  const question = getQuestion(queue[index]);
  const { score, covered, missed, grade } = result;
  const [showAnswer, setShowAnswer] = useState(false);
  const [playing, setPlaying] = useState(false);

  const isSession = queue.length > 1;
  const isLast = index === queue.length - 1;
  const saved = prefs.bookmarks.includes(question.id);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: isSession ? `Question ${index + 1} of ${queue.length}` : 'Result',
      headerRight: () => (
        <IconButton
          name={saved ? 'bookmark' : 'bookmark-outline'}
          color={colors.board}
          label="Save question"
          onPress={() => toggleBookmark(question.id)}
        />
      ),
    });
  }, [navigation, saved]);

  useEffect(() => () => stopSpeaking(), []);

  function listen() {
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    speakQuestion(question.modelAnswer, () => setPlaying(false));
  }

  function share() {
    Share.share({
      message: `I scored ${score}% on "${question.question}" in my viva practice on VivaVoice. Covered ${covered.length} of ${
        covered.length + missed.length
      } key points.`,
    });
  }

  function next() {
    if (!isLast) navigation.replace('Practice', { queue, index: index + 1, results, title });
    else navigation.replace('Summary', { results });
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.scoreBlock}>
          <View style={[styles.ring, { borderColor: grade.color }]}>
            <Text style={[styles.score, { color: grade.color }]}>{score}</Text>
            <Text style={styles.percent}>percent</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 18 }}>
            <Text style={[styles.grade, { color: grade.color }]}>{grade.label}</Text>
            <Text style={styles.message}>{grade.message}</Text>
            <Text style={styles.question} numberOfLines={3}>
              {question.question}
            </Text>
          </View>
        </View>

        <Text style={styles.section}>
          Key points <Text style={styles.sectionCount}>{covered.length} of {covered.length + missed.length}</Text>
        </Text>
        <View style={styles.panel}>
          {covered.map((p) => (
            <View key={p} style={styles.point}>
              <Ionicons name="checkmark-circle" size={20} color={colors.good} />
              <Text style={styles.pointText}>{p}</Text>
            </View>
          ))}
          {missed.map((p) => (
            <View key={p} style={styles.point}>
              <Ionicons name="close-circle" size={20} color={colors.bad} />
              <Text style={[styles.pointText, { color: colors.muted }]}>{p}</Text>
            </View>
          ))}
        </View>

        {speech && (
          <>
            <Text style={styles.section}>Your delivery</Text>
            <View style={styles.stats}>
              <Stat icon="time-outline" value={formatTime(seconds)} label="Time taken" />
              <Stat icon="speedometer-outline" value={speech.wpm || '-'} label="Words / min" />
              <Stat
                icon="chatbubble-ellipses-outline"
                value={speech.fillerCount}
                label="Filler words"
                warn={speech.fillerCount > 2}
              />
            </View>
            <Text style={styles.tip}>
              {speech.paceTip}
              {speech.fillerCount > 2 ? ' Cut words like "basically" and "um".' : ''}
            </Text>
          </>
        )}

        <View style={styles.modelHeader}>
          <Text style={[styles.section, { marginTop: 0, marginBottom: 0 }]}>Model answer</Text>
          <Pressable onPress={listen} style={styles.listen} hitSlop={6}>
            <Ionicons name={playing ? 'stop-circle-outline' : 'play-circle-outline'} size={20} color={colors.board} />
            <Text style={styles.listenText}>{playing ? 'Stop' : 'Listen'}</Text>
          </Pressable>
        </View>
        <View style={styles.panel}>
          <Text style={styles.body}>{question.modelAnswer}</Text>
        </View>

        <Pressable onPress={() => setShowAnswer(!showAnswer)} style={styles.toggle}>
          <Text style={styles.toggleText}>{showAnswer ? 'Hide what you said' : 'Show what you said'}</Text>
          <Ionicons name={showAnswer ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
        </Pressable>
        {showAnswer && (
          <View style={[styles.panel, { backgroundColor: colors.bg }]}>
            <Text style={[styles.body, { color: colors.muted }]}>{answer}</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {isSession ? (
          <Button title={isLast ? 'See session summary' : 'Next question'} onPress={next} />
        ) : (
          <Button
            title="Try again"
            icon="refresh"
            onPress={() => navigation.replace('Practice', { queue: [question.id], index: 0, results: [] })}
          />
        )}
        <View style={styles.footerRow}>
          <Button title="Share" icon="share-outline" variant="secondary" onPress={share} style={{ flex: 1, marginRight: 8 }} />
          <Button
            title={isSession ? 'Retry this one' : 'Done'}
            variant="secondary"
            onPress={() =>
              isSession
                ? navigation.replace('Practice', { queue: [question.id], index: 0, results: [] })
                : navigation.goBack()
            }
            style={{ flex: 1 }}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

function Stat({ icon, value, label, warn }) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={18} color={warn ? colors.warn : colors.board} />
      <Text style={[styles.statValue, warn && { color: colors.warn }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, paddingBottom: 24 },
  scoreBlock: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  ring: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  score: { fontSize: 36, fontWeight: '800', letterSpacing: -1 },
  percent: { fontSize: 11, color: colors.muted, fontWeight: '700', marginTop: -4 },
  grade: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  message: { fontSize: 14, color: colors.ink, marginTop: 2 },
  question: { fontSize: 13, color: colors.muted, marginTop: 8, lineHeight: 18 },
  section: { fontSize: 17, fontWeight: '800', color: colors.ink, marginTop: 24, marginBottom: 10 },
  sectionCount: { fontSize: 14, fontWeight: '600', color: colors.muted },
  panel: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 14 },
  point: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  pointText: { flex: 1, marginLeft: 10, fontSize: 15, color: colors.ink, fontWeight: '600' },
  stats: { flexDirection: 'row' },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
    marginRight: 8,
  },
  statValue: { fontSize: 22, fontWeight: '800', color: colors.ink, marginTop: 6 },
  statLabel: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  tip: { fontSize: 14, color: colors.ink, marginTop: 10, lineHeight: 20 },
  modelHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 10 },
  listen: { flexDirection: 'row', alignItems: 'center' },
  listenText: { marginLeft: 4, color: colors.board, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 23, color: colors.ink },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14 },
  toggleText: { color: colors.muted, fontWeight: '700', marginRight: 4 },
  footer: { padding: 16, paddingTop: 12, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line },
  footerRow: { flexDirection: 'row', marginTop: 8 },
});
