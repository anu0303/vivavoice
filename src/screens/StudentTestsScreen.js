// Student Tests tab: join a teacher's mock test with its code, take it, see your result.
// Joined tests are saved on the phone, so a test can be taken offline; the result uploads later.
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, Pressable, Alert, RefreshControl, KeyboardAvoidingView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button, EmptyState, ScoreBadge } from '../components/UI';
import { colors, radius } from '../theme';
import { useData } from '../context/DataContext';
import { isFirebaseConfigured } from '../services/firebase';
import { formatDay } from '../logic/scoring';

export default function StudentTestsScreen({ navigation, route }) {
  const { joinedTests, testResults, joinTest, leaveTest, refreshJoinedTests } = useData();
  const [code, setCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshJoinedTests();
    }, [joinedTests.length])
  );

  // Opened from a test link: join automatically.
  useEffect(() => {
    const linkCode = route?.params?.joinCode;
    if (!linkCode) return;
    navigation.setParams({ joinCode: undefined });
    setCode(linkCode);
    join(linkCode);
  }, [route?.params?.joinCode]);

  async function join(codeToJoin = code) {
    setError('');
    setInfo('');
    setJoining(true);
    try {
      const already = joinedTests.find((t) => t.code === codeToJoin);
      const test = await joinTest(codeToJoin);
      setCode('');
      setInfo(already ? `You already joined "${test.title}". Tap Start test below.` : `Joined "${test.title}" from ${test.authorName}. Tap Start test below.`);
    } catch (e) {
      setError(
        e.message === 'timeout'
          ? 'No internet connection. Joining a test needs the internet.'
          : e.code === 'permission-denied'
          ? 'This test is not open. Ask your teacher to open it.'
          : e.message
      );
    } finally {
      setJoining(false);
    }
  }

  function start(test) {
    navigation.navigate('Practice', {
      queue: test.questions.map((q) => q.id),
      index: 0,
      results: [],
      title: test.title,
      testId: test.id,
    });
  }

  function confirmRemove(test) {
    Alert.alert('Remove this test?', `"${test.title}" will be removed from your list. Your submitted result stays with your teacher.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => leaveTest(test.id) },
    ]);
  }

  async function refresh() {
    setRefreshing(true);
    await refreshJoinedTests();
    setRefreshing(false);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <FlatList
          data={joinedTests}
          keyExtractor={(t) => t.id}
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.board} />}
          ListHeaderComponent={
            <View>
              <Text style={styles.title}>Tests</Text>
              <Text style={styles.sub}>Mock tests from your teachers. Your score is sent to the teacher when you finish.</Text>

              <View style={styles.joinBox}>
                <Text style={styles.joinLabel}>Join a test</Text>
                <Text style={styles.joinHint}>Enter the 6-character code your teacher shared.</Text>
                <View style={styles.joinRow}>
                  <TextInput
                    style={styles.codeInput}
                    value={code}
                    onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
                    placeholder="ABC123"
                    placeholderTextColor={colors.faint}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    maxLength={6}
                    onSubmitEditing={() => join()}
                  />
                  <Button title="Join" onPress={() => join()} loading={joining} disabled={code.length !== 6 || !isFirebaseConfigured} style={styles.joinButton} />
                </View>
                {!isFirebaseConfigured && <Text style={styles.warn}>Joining tests needs Firebase.</Text>}
                {!!error && <Text style={styles.error}>{error}</Text>}
                {!!info && <Text style={styles.info}>{info}</Text>}
              </View>
              {joinedTests.length > 0 && <Text style={styles.section}>Your tests</Text>}
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              icon="clipboard-outline"
              title="No tests yet"
              text="When your teacher shares a test code on WhatsApp or email, enter it above."
            />
          }
          renderItem={({ item }) => {
            const mine = testResults[item.id];
            const closed = item.status === 'closed' || item.status === 'removed';
            return (
              <View style={styles.item}>
                <Pressable onLongPress={() => confirmRemove(item)} onPress={() => !closed && start(item)}>
                  <View style={styles.itemTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.name}>{item.title}</Text>
                      <Text style={styles.meta}>
                        {item.authorName}, {item.questions.length} questions
                      </Text>
                    </View>
                    {mine ? <ScoreBadge score={mine.best} /> : null}
                  </View>
                  <Text style={styles.state}>
                    {item.status === 'removed'
                      ? 'Removed by the teacher.'
                      : closed
                      ? 'Closed by the teacher.'
                      : mine
                      ? `Done ${formatDay(mine.completedAt).toLowerCase()}. Best ${mine.best}%, ${mine.attempts} attempt${mine.attempts === 1 ? '' : 's'}.`
                      : 'Not started.'}
                  </Text>
                </Pressable>
                {!closed ? (
                  <Button
                    title={mine ? 'Take again' : 'Start test'}
                    icon="play"
                    variant={mine ? 'secondary' : 'primary'}
                    onPress={() => start(item)}
                    style={{ marginTop: 10 }}
                  />
                ) : (
                  <Button title="Remove from list" variant="secondary" onPress={() => confirmRemove(item)} style={{ marginTop: 10 }} />
                )}
              </View>
            );
          }}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, paddingBottom: 32 },
  title: { fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.6 },
  sub: { fontSize: 15, color: colors.muted, marginTop: 4, marginBottom: 16, lineHeight: 21 },
  joinBox: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 14 },
  joinLabel: { fontSize: 15, fontWeight: '800', color: colors.ink, marginBottom: 10 },
  joinHint: { fontSize: 13, color: colors.muted, marginTop: -4, marginBottom: 10 },
  joinRow: { flexDirection: 'row', alignItems: 'center' },
  joinButton: { marginLeft: 10, width: 92, paddingHorizontal: 0 },
  codeInput: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    minHeight: 52,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 4,
    color: colors.ink,
  },
  warn: { color: colors.warn, fontWeight: '600', marginTop: 8 },
  error: { color: colors.bad, fontWeight: '600', marginTop: 8, lineHeight: 19 },
  info: { color: colors.good, fontWeight: '700', marginTop: 8 },
  section: { fontSize: 17, fontWeight: '800', color: colors.ink, marginTop: 24, marginBottom: 10 },
  item: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 14, marginBottom: 10 },
  itemTop: { flexDirection: 'row', alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '700', color: colors.ink },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  state: { fontSize: 13, color: colors.ink, marginTop: 8 },
});
