// Teacher's mock tests: drafts, open and closed tests.
import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, EmptyState } from '../../components/UI';
import { colors, radius } from '../../theme';
import { useData } from '../../context/DataContext';
import { isFirebaseConfigured } from '../../services/firebase';
import { formatDay } from '../../logic/scoring';

export const TEST_STATUS = {
  draft: { label: 'Draft', color: colors.muted, bg: colors.bg },
  live: { label: 'Open', color: colors.good, bg: colors.goodSoft },
  closed: { label: 'Closed', color: colors.bad, bg: colors.badSoft },
};

export default function TeacherTestsScreen({ navigation }) {
  const { myTests, refreshMyTests } = useData();
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    await refreshMyTests();
    setRefreshing(false);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={myTests}
        keyExtractor={(t) => t.id}
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.board} />}
        ListHeaderComponent={
          <View>
            <Text style={styles.title}>Mock tests</Text>
            <Text style={styles.sub}>Create a test, try it yourself if you like, then give your class access and share the link.</Text>
            {!isFirebaseConfigured && <Text style={styles.warn}>Mock tests need Firebase. Add your Firebase keys first.</Text>}
            <Button
              title="Create a mock test"
              icon="add"
              onPress={() => navigation.navigate('CreateTest')}
              disabled={!isFirebaseConfigured}
              style={{ marginBottom: 14 }}
            />
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="clipboard-outline"
            title="No tests yet"
            text="Your tests appear here with their status and how many students have taken them."
          />
        }
        renderItem={({ item }) => {
          const st = TEST_STATUS[item.status] || TEST_STATUS.draft;
          return (
            <Pressable
              onPress={() => navigation.navigate('TestDetail', { testId: item.id })}
              style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.bg }]}
            >
              <View style={{ flex: 1 }}>
                <View style={styles.metaRow}>
                  <View style={[styles.status, { backgroundColor: st.bg }]}>
                    <Text style={[styles.statusText, { color: st.color }]}>{st.label}</Text>
                  </View>
                  {item.status !== 'draft' && <Text style={styles.code}>Code {item.code}</Text>}
                </View>
                <Text style={styles.name}>{item.title}</Text>
                <Text style={styles.meta}>
                  {item.questions.length} questions, updated {formatDay(item.updatedAt).toLowerCase()}
                  {item.status === 'draft' ? '. Not shared yet' : ''}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.faint} />
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, paddingBottom: 32 },
  title: { fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.6 },
  sub: { fontSize: 15, color: colors.muted, marginTop: 4, marginBottom: 16, lineHeight: 21 },
  warn: { color: colors.warn, fontWeight: '600', marginBottom: 12 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginBottom: 10,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  status: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: 6, marginRight: 8 },
  statusText: { fontSize: 11, fontWeight: '800' },
  code: { fontSize: 12, fontWeight: '800', color: colors.ink, letterSpacing: 1 },
  name: { fontSize: 16, fontWeight: '700', color: colors.ink },
  meta: { fontSize: 13, color: colors.muted, marginTop: 3, lineHeight: 18 },
});
