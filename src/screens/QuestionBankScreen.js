// All questions of one subject (or the user's own / saved questions).
// Tap a question to practise it; bookmark it for later; practise the whole set as a session.
import React, { useLayoutEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Chip, ScoreBadge, EmptyState, IconButton } from '../components/UI';
import { colors, radius } from '../theme';
import { getSubject } from '../data/questions';
import { useData } from '../context/DataContext';
import { bestScores } from '../logic/scoring';

const FILTERS = ['All', 'Not practised', 'Needs work'];

export default function QuestionBankScreen({ route, navigation }) {
  const { subjectId } = route.params;
  const { attempts, questionsFor, prefs, toggleBookmark, removeCustomQuestion } = useData();
  const [filter, setFilter] = useState('All');

  const title = subjectId === 'saved' ? 'Saved questions' : getSubject(subjectId).name;
  const isCustom = subjectId === 'custom';
  const best = bestScores(attempts);

  useLayoutEffect(() => {
    navigation.setOptions({
      title,
      headerRight: isCustom
        ? () => <IconButton name="add" color={colors.board} label="Add question" onPress={() => navigation.navigate('AddQuestion')} />
        : undefined,
    });
  }, [navigation, title, isCustom]);

  const all = questionsFor(subjectId);
  const list = all.filter((q) => {
    if (filter === 'Not practised') return best[q.id] === undefined;
    if (filter === 'Needs work') return best[q.id] !== undefined && best[q.id] < 80;
    return true;
  });

  function practise(ids) {
    navigation.navigate('Practice', { queue: ids, index: 0, results: [], title: ids.length > 1 ? title : undefined });
  }

  function confirmDelete(q) {
    Alert.alert('Delete question?', q.question, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => removeCustomQuestion(q.id) },
    ]);
  }

  if (all.length === 0) {
    return (
      <View style={[styles.safe, { padding: 20 }]}>
        {isCustom ? (
          <EmptyState
            icon="create-outline"
            title="Add your first question"
            text="Write a question from your syllabus and the key points a good answer must cover."
            action="Add a question"
            onAction={() => navigation.navigate('AddQuestion')}
          />
        ) : (
          <EmptyState
            icon="bookmark-outline"
            title="Nothing saved yet"
            text="Tap the bookmark icon on any question to keep it here for revision."
          />
        )}
      </View>
    );
  }

  return (
    <View style={styles.safe}>
      <FlatList
        data={list}
        keyExtractor={(q) => q.id}
        contentContainerStyle={styles.container}
        ListHeaderComponent={
          <View>
            <View style={styles.filters}>
              {FILTERS.map((f) => (
                <View key={f} style={{ marginRight: 8 }}>
                  <Chip label={f} active={filter === f} onPress={() => setFilter(f)} />
                </View>
              ))}
            </View>
            {isCustom && <Text style={styles.hint}>Press and hold a question to delete it.</Text>}
          </View>
        }
        ListEmptyComponent={<Text style={styles.none}>No questions match this filter.</Text>}
        renderItem={({ item, index }) => {
          const saved = prefs.bookmarks.includes(item.id);
          return (
            <Pressable
              onPress={() => practise([item.id])}
              onLongPress={isCustom ? () => confirmDelete(item) : undefined}
              style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.bg }]}
            >
              <Text style={styles.number}>{index + 1}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.question}>{item.question}</Text>
                <Text style={styles.meta}>
                  {item.keyPoints.length} key points
                  {subjectId === 'saved' ? `, ${getSubject(item.subject).name}` : ''}
                </Text>
              </View>
              <ScoreBadge score={best[item.id]} />
              <Pressable onPress={() => toggleBookmark(item.id)} hitSlop={10} style={{ marginLeft: 10 }}>
                <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={20} color={saved ? colors.board : colors.faint} />
              </Pressable>
            </Pressable>
          );
        }}
      />
      {list.length > 1 && (
        <View style={styles.footer}>
          <Button title={`Practise these ${list.length} questions`} icon="play" onPress={() => practise(list.map((q) => q.id))} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 16, paddingBottom: 110 },
  filters: { flexDirection: 'row', marginBottom: 12 },
  hint: { fontSize: 13, color: colors.muted, marginBottom: 10 },
  none: { textAlign: 'center', color: colors.muted, marginTop: 24 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginBottom: 8,
  },
  number: { width: 24, fontSize: 14, fontWeight: '800', color: colors.faint },
  question: { fontSize: 15, fontWeight: '600', color: colors.ink, lineHeight: 21 },
  meta: { fontSize: 12, color: colors.muted, marginTop: 3 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    paddingBottom: 24,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
});
