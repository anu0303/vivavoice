// Lets students add their own viva questions with the key points to check.
import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components/UI';
import { colors, radius } from '../theme';
import { useData } from '../context/DataContext';

export default function AddQuestionScreen({ navigation }) {
  const { addCustomQuestion } = useData();
  const [question, setQuestion] = useState('');
  const [points, setPoints] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Each line is one key point. Words after commas are other ways of saying the same point.
  const parsedPoints = points
    .split('\n')
    .map((line) => line.split(',').map((w) => w.trim()).filter(Boolean))
    .filter((variants) => variants.length > 0)
    .map((variants) => ({ label: variants[0], variants }));

  async function save() {
    setError('');
    if (question.trim().length < 8) return setError('Write the full question.');
    if (parsedPoints.length < 2) return setError('Add at least 2 key points, one per line.');
    setSaving(true);
    await addCustomQuestion({
      id: 'custom-' + Date.now(),
      subject: 'custom',
      question: question.trim().replace(/\s+/g, ' '),
      keyPoints: parsedPoints,
      modelAnswer: answer.trim() || 'No model answer added. Review your notes for this question.',
      createdAt: Date.now(),
    });
    setSaving(false);
    navigation.goBack();
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Question</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. What is a constructor in Java?"
          placeholderTextColor={colors.faint}
          value={question}
          onChangeText={setQuestion}
          multiline
        />

        <Text style={styles.label}>Key points</Text>
        <Text style={styles.help}>
          One point per line. Add other ways of saying it after a comma.
        </Text>
        <TextInput
          style={[styles.input, { minHeight: 120 }]}
          placeholder={'same name as class\nno return type\ncalled automatically, called when object is created'}
          placeholderTextColor={colors.faint}
          value={points}
          onChangeText={setPoints}
          multiline
          autoCapitalize="none"
        />
        {parsedPoints.length > 0 && (
          <View style={styles.preview}>
            {parsedPoints.map((p, i) => (
              <View key={i} style={styles.previewRow}>
                <Ionicons name="checkmark-circle-outline" size={16} color={colors.good} />
                <Text style={styles.previewText}>
                  {p.label}
                  {p.variants.length > 1 && <Text style={{ color: colors.muted }}>  (+{p.variants.length - 1} more)</Text>}
                </Text>
              </View>
            ))}
          </View>
        )}

        <Text style={styles.label}>Model answer (optional)</Text>
        <TextInput
          style={[styles.input, { minHeight: 100 }]}
          placeholder="The answer you would give in the viva"
          placeholderTextColor={colors.faint}
          value={answer}
          onChangeText={setAnswer}
          multiline
        />

        {!!error && <Text style={styles.error}>{error}</Text>}
        <Button title="Save question" icon="checkmark" onPress={save} loading={saving} style={{ marginTop: 8 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, paddingBottom: 40 },
  label: { fontSize: 15, fontWeight: '700', color: colors.ink, marginBottom: 6, marginTop: 12 },
  help: { fontSize: 13, color: colors.muted, marginBottom: 8 },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: 14,
    fontSize: 15,
    color: colors.ink,
    textAlignVertical: 'top',
    minHeight: 54,
  },
  preview: { backgroundColor: colors.goodSoft, borderRadius: radius.sm, padding: 12, marginTop: 8 },
  previewRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 2 },
  previewText: { marginLeft: 6, fontSize: 14, color: colors.ink, fontWeight: '600' },
  error: { color: colors.bad, fontWeight: '600', marginTop: 12 },
});
