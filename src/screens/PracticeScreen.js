// Practice: the core feature.
// The question is read aloud, the student answers by voice (or typing),
// the answer is scored against the key points and saved.
// Works for a single question or a session (queue of questions).
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView, Vibration, KeyboardAvoidingView, Keyboard } from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Button } from '../components/UI';
import { colors, radius } from '../theme';
import { getSubject } from '../data/questions';
import { scoreAnswer, analyzeSpeech, formatTime } from '../logic/scoring';
import { useData } from '../context/DataContext';
import { speakQuestion, stopSpeaking, startListening, stopListening, isVoiceInputAvailable } from '../services/speech';

const TARGET_SECONDS = 60; // a typical viva answer should take about a minute
const BAR_SHAPE = [0.35, 0.6, 0.85, 1, 0.85, 0.6, 0.35];

export default function PracticeScreen({ route, navigation }) {
  const { queue, index, results = [], title, testId } = route.params;
  const { getQuestion, recordAttempt } = useData();
  const question = getQuestion(queue[index]);
  const isSession = queue.length > 1;

  const [answer, setAnswer] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [level, setLevel] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const headerHeight = useHeaderHeight();
  const scrollRef = useRef(null);
  const removeListeners = useRef(() => {});
  const spokenBefore = useRef('');
  const listenStartedAt = useRef(0);
  const voiceSeconds = useRef(0);
  const voiceAvailable = isVoiceInputAvailable();

  useLayoutEffect(() => {
    navigation.setOptions({
      title: isSession ? `Question ${index + 1} of ${queue.length}` : title || 'Practice',
      headerRight: isSession
        ? () => (
            <Pressable onPress={skip} hitSlop={10}>
              <Text style={styles.skip}>Skip</Text>
            </Pressable>
          )
        : undefined,
    });
  }, [navigation, index, queue.length]);

  // Read the question aloud and start the answer timer.
  useEffect(() => {
    if (!question) return;
    readAloud();
    const timer = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => {
      clearInterval(timer);
      stopSpeaking();
      stopListening();
      removeListeners.current();
    };
  }, [question?.id]);

  // Keep the answer box visible above the keyboard while typing.
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardOpen(true);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (!question) {
    return (
      <View style={[styles.safe, { padding: 24 }]}>
        <Text style={{ color: colors.muted }}>This question is no longer available.</Text>
      </View>
    );
  }

  function readAloud() {
    setIsSpeaking(true);
    speakQuestion(question.question, () => setIsSpeaking(false));
  }

  function finishListening() {
    if (listenStartedAt.current) {
      voiceSeconds.current += (Date.now() - listenStartedAt.current) / 1000;
      listenStartedAt.current = 0;
    }
    setIsListening(false);
    setLevel(0);
  }

  async function toggleMic() {
    setError('');
    if (isListening) {
      stopListening();
      return;
    }
    stopSpeaking();
    Keyboard.dismiss();
    Vibration.vibrate(15);
    spokenBefore.current = answer ? answer.trim() + ' ' : '';
    listenStartedAt.current = Date.now();
    setIsListening(true);
    removeListeners.current = await startListening({
      onText: (text) => setAnswer(spokenBefore.current + text),
      onVolume: setLevel,
      onEnd: () => {
        finishListening();
        removeListeners.current();
      },
      onError: (msg) => {
        setError(msg);
        finishListening();
      },
    });
  }

  function goNext(nextResults) {
    if (index + 1 < queue.length) {
      navigation.replace('Practice', { queue, index: index + 1, results: nextResults, title, testId });
    } else {
      navigation.replace('Summary', { results: nextResults, testId });
    }
  }

  function skip() {
    stopListening();
    stopSpeaking();
    goNext([...results, { questionId: queue[index], score: null }]);
  }

  async function submit() {
    if (!answer.trim()) return setError('Say or type your answer first.');
    stopListening();
    stopSpeaking();
    setSaving(true);
    const result = scoreAnswer(question, answer);
    const speech = voiceSeconds.current > 2 ? analyzeSpeech(answer, voiceSeconds.current) : null;
    await recordAttempt({
      questionId: question.id,
      subject: question.subject,
      answer: answer.trim(),
      score: result.score,
      missed: result.missed,
      seconds: elapsed,
      mode: speech ? 'voice' : 'typed',
      testId: testId || null,
      wpm: speech?.wpm || null,
      fillers: speech?.fillerCount ?? null,
    });
    setSaving(false);
    navigation.replace('Result', {
      queue,
      index,
      title,
      testId,
      results: [...results, { questionId: question.id, score: result.score }],
      answer: answer.trim(),
      result,
      speech,
      seconds: elapsed,
    });
  }

  const subject = getSubject(question.subject);
  const overTime = elapsed > TARGET_SECONDS;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight} style={{ flex: 1 }}>
        {isSession && (
          <View style={styles.segments}>
            {queue.map((id, i) => (
              <View key={id + i} style={[styles.segment, i <= index && { backgroundColor: colors.board }]} />
            ))}
          </View>
        )}

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.metaRow}>
            <View style={[styles.subjectPill, { backgroundColor: subject.tint }]}>
              <MaterialCommunityIcons name={subject.icon} size={14} color={subject.color} />
              <Text style={[styles.subjectText, { color: subject.color }]}>{subject.name}</Text>
            </View>
            <View style={[styles.timer, overTime && { backgroundColor: colors.warnSoft }]}>
              <Ionicons name="time-outline" size={14} color={overTime ? colors.warn : colors.muted} />
              <Text style={[styles.timerText, overTime && { color: colors.warn }]}>{formatTime(elapsed)}</Text>
            </View>
          </View>

          <Text style={styles.question}>{question.question}</Text>

          <Pressable onPress={readAloud} style={styles.replay} hitSlop={6}>
            <Ionicons name={isSpeaking ? 'volume-high' : 'volume-medium-outline'} size={18} color={colors.board} />
            <Text style={styles.replayText}>{isSpeaking ? 'Reading question' : 'Hear the question again'}</Text>
          </Pressable>

          <View style={[styles.answerBox, isListening && { borderColor: colors.board }]}>
            <TextInput
              style={styles.answerInput}
              multiline
              placeholder={voiceAvailable ? 'Tap the mic and answer out loud. Your words will appear here.' : 'Type your answer here.'}
              placeholderTextColor={colors.faint}
              value={answer}
              onChangeText={setAnswer}
              editable={!isListening}
            />
            {!!answer && !isListening && (
              <Pressable onPress={() => setAnswer('')} hitSlop={8} style={styles.clear}>
                <Text style={styles.clearText}>Clear</Text>
              </Pressable>
            )}
          </View>

          {!voiceAvailable && (
            <View style={styles.notice}>
              <Ionicons name="information-circle-outline" size={18} color={colors.warn} />
              <Text style={styles.noticeText}>Voice answers work in the installed app. Type your answer for now.</Text>
            </View>
          )}
          {!!error && (
            <View style={[styles.notice, { backgroundColor: colors.badSoft }]}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.bad} />
              <Text style={[styles.noticeText, { color: colors.bad }]}>{error}</Text>
            </View>
          )}
        </ScrollView>

        {/* Mic dock: the live voice meter shows the app is really hearing you */}
        <View style={styles.dock}>
          {keyboardOpen && (
            <Pressable onPress={Keyboard.dismiss} style={styles.hideKeyboard} hitSlop={6}>
              <Ionicons name="chevron-down" size={16} color={colors.muted} />
              <Text style={styles.hideKeyboardText}>Hide keyboard</Text>
            </Pressable>
          )}
          {voiceAvailable && !keyboardOpen && (
            <View style={styles.micRow}>
              <View style={styles.meter}>
                {BAR_SHAPE.map((shape, i) => (
                  <View
                    key={'l' + i}
                    style={[
                      styles.bar,
                      { height: 6 + (isListening ? level * 30 * shape : 0), opacity: isListening ? 1 : 0.35 },
                    ]}
                  />
                ))}
              </View>
              <Pressable
                onPress={toggleMic}
                accessibilityLabel={isListening ? 'Stop recording' : 'Start recording'}
                style={({ pressed }) => [styles.mic, isListening && styles.micOn, pressed && { transform: [{ scale: 0.96 }] }]}
              >
                <Ionicons name={isListening ? 'stop' : 'mic'} size={32} color="#fff" />
              </Pressable>
              <View style={styles.meter}>
                {BAR_SHAPE.map((shape, i) => (
                  <View
                    key={'r' + i}
                    style={[
                      styles.bar,
                      { height: 6 + (isListening ? level * 30 * shape : 0), opacity: isListening ? 1 : 0.35 },
                    ]}
                  />
                ))}
              </View>
            </View>
          )}
          {voiceAvailable && !keyboardOpen && (
            <Text style={styles.micHint}>{isListening ? 'Listening. Tap to stop.' : answer ? 'Tap to add more' : 'Tap to answer'}</Text>
          )}
          <Button title="Check my answer" onPress={submit} loading={saving} disabled={isListening || !answer.trim()} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  segments: { flexDirection: 'row', paddingHorizontal: 20, paddingTop: 10 },
  segment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.line, marginHorizontal: 2 },
  container: { padding: 20, paddingBottom: 12 },
  skip: { fontSize: 15, fontWeight: '700', color: colors.muted, marginRight: 4 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  subjectPill: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5, paddingHorizontal: 10, borderRadius: radius.pill },
  subjectText: { fontSize: 13, fontWeight: '700', marginLeft: 5 },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  timerText: { marginLeft: 4, fontSize: 13, fontWeight: '700', color: colors.muted, fontVariant: ['tabular-nums'] },
  question: { fontSize: 26, fontWeight: '800', color: colors.ink, lineHeight: 33, letterSpacing: -0.5 },
  replay: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginTop: 12, marginBottom: 20, paddingVertical: 4 },
  replayText: { marginLeft: 6, color: colors.board, fontWeight: '700', fontSize: 14 },
  answerBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.line,
    minHeight: 150,
  },
  answerInput: { minHeight: 150, maxHeight: 320, padding: 14, fontSize: 16, lineHeight: 23, color: colors.ink, textAlignVertical: 'top' },
  clear: { position: 'absolute', right: 12, bottom: 10 },
  clearText: { color: colors.muted, fontWeight: '700', fontSize: 13 },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warnSoft,
    padding: 12,
    borderRadius: radius.sm,
    marginTop: 12,
  },
  noticeText: { flex: 1, marginLeft: 8, color: colors.warn, fontSize: 13, fontWeight: '600' },
  dock: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  micRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  meter: { flexDirection: 'row', alignItems: 'center', height: 40, marginHorizontal: 14 },
  bar: { width: 4, borderRadius: 2, backgroundColor: colors.board, marginHorizontal: 2 },
  mic: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.board,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  micOn: { backgroundColor: colors.bad },
  hideKeyboard: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', paddingBottom: 10 },
  hideKeyboardText: { marginLeft: 4, color: colors.muted, fontWeight: '700', fontSize: 13 },
  micHint: { textAlign: 'center', color: colors.muted, fontSize: 13, marginTop: 8, marginBottom: 10 },
});
