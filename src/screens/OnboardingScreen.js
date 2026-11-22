// First-launch introduction: three swipeable pages.
import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, FlatList, useWindowDimensions, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button } from '../components/UI';
import { colors } from '../theme';
import { markOnboardingSeen } from '../services/storage';

const PAGES = [
  {
    icon: 'account-voice',
    title: 'Practise vivas out loud',
    text: 'VivaVoice asks you real viva questions, just like your examiner. You answer by speaking.',
  },
  {
    icon: 'clipboard-check-outline',
    title: 'See what you missed',
    text: 'Every answer is checked against the key points. You see exactly what to add, plus a model answer.',
  },
  {
    icon: 'chart-timeline-variant',
    title: 'Get better every day',
    text: 'Track your weak subjects, your speaking pace and your daily streak before the big day.',
  },
];

export default function OnboardingScreen({ onDone }) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const listRef = useRef(null);

  async function finish() {
    await markOnboardingSeen();
    onDone();
  }

  function next() {
    if (index < PAGES.length - 1) listRef.current?.scrollToIndex({ index: index + 1 });
    else finish();
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <Text style={styles.brand}>VivaVoice</Text>
        {index < PAGES.length - 1 && (
          <Pressable onPress={finish} hitSlop={10}>
            <Text style={styles.skip}>Skip</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        ref={listRef}
        data={PAGES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(p) => p.title}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <View style={[styles.page, { width }]}>
            <View style={styles.art}>
              <View style={styles.artInner}>
                <MaterialCommunityIcons name={item.icon} size={72} color={colors.chalk} />
              </View>
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.text}>{item.text}</Text>
          </View>
        )}
      />

      <View style={styles.bottom}>
        <View style={styles.dots}>
          {PAGES.map((p, i) => (
            <View key={p.title} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
        <Button title={index === PAGES.length - 1 ? 'Get started' : 'Next'} onPress={next} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingTop: 8 },
  brand: { fontSize: 18, fontWeight: '800', color: colors.board, letterSpacing: -0.3 },
  skip: { fontSize: 15, fontWeight: '700', color: colors.muted },
  page: { paddingHorizontal: 32, justifyContent: 'center' },
  art: {
    alignSelf: 'center',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: colors.boardSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  artInner: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.board,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.6, marginBottom: 12 },
  text: { fontSize: 16, lineHeight: 24, color: colors.muted },
  bottom: { paddingHorizontal: 24, paddingBottom: 16 },
  dots: { flexDirection: 'row', marginBottom: 20 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.line, marginRight: 6 },
  dotActive: { width: 24, backgroundColor: colors.board },
});
