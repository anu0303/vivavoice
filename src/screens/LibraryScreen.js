// Library: all subjects, the student's own questions and saved (bookmarked) questions.
import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Group, Row, SectionTitle } from '../components/UI';
import { colors, radius } from '../theme';
import { SUBJECTS, CUSTOM_SUBJECT } from '../data/questions';
import { useData } from '../context/DataContext';
import { subjectStats } from '../logic/scoring';

export default function LibraryScreen({ navigation }) {
  const { attempts, questionsFor, customQuestions, prefs } = useData();
  const stats = subjectStats(attempts);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Library</Text>
        <Text style={styles.sub}>Pick a subject, then practise one question or the whole set.</Text>

        <View style={styles.grid}>
          {SUBJECTS.map((s) => {
            const avg = stats[s.id]?.average;
            return (
              <Pressable
                key={s.id}
                onPress={() => navigation.navigate('QuestionBank', { subjectId: s.id })}
                style={({ pressed }) => [styles.tile, pressed && { opacity: 0.85 }]}
              >
                <View style={[styles.tileIcon, { backgroundColor: s.tint }]}>
                  <MaterialCommunityIcons name={s.icon} size={24} color={s.color} />
                </View>
                <Text style={styles.tileName} numberOfLines={2}>
                  {s.name}
                </Text>
                <Text style={styles.tileMeta}>
                  {questionsFor(s.id).length} questions
                </Text>
                <View style={styles.tileTrack}>
                  <View style={[styles.tileFill, { width: `${avg || 0}%`, backgroundColor: s.color }]} />
                </View>
                <Text style={styles.tileAvg}>{avg !== undefined ? `Average ${avg}%` : 'Not started'}</Text>
              </Pressable>
            );
          })}
        </View>

        <SectionTitle>Your collection</SectionTitle>
        <Group>
          <Row
            icon="create-outline"
            iconColor={CUSTOM_SUBJECT.color}
            title="My questions"
            subtitle={
              customQuestions.length
                ? `${customQuestions.length} question${customQuestions.length === 1 ? '' : 's'} you added`
                : 'Add questions from your own syllabus'
            }
            onPress={() => navigation.navigate('QuestionBank', { subjectId: 'custom' })}
          />
          <Row
            icon="bookmark-outline"
            title="Saved questions"
            subtitle={prefs.bookmarks.length ? `${prefs.bookmarks.length} saved for revision` : 'Tap the bookmark on any question'}
            onPress={() => navigation.navigate('QuestionBank', { subjectId: 'saved' })}
          />
        </Group>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, paddingBottom: 32 },
  title: { fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.6 },
  sub: { fontSize: 15, color: colors.muted, marginTop: 4, marginBottom: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  tile: {
    width: '48.5%',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginBottom: 12,
  },
  tileIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  tileName: { fontSize: 15, fontWeight: '700', color: colors.ink, minHeight: 40, marginBottom: 4 },
  tileMeta: { fontSize: 13, color: colors.muted, marginBottom: 10 },
  tileTrack: { height: 4, borderRadius: 2, backgroundColor: colors.bg, overflow: 'hidden' },
  tileFill: { height: 4, borderRadius: 2 },
  tileAvg: { fontSize: 12, color: colors.muted, marginTop: 6, fontWeight: '600' },
});
