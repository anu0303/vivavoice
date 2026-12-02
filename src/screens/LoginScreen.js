// Sign up / log in, with password visibility toggle and password reset.
import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Button, Chip } from '../components/UI';
import { colors, radius } from '../theme';
import { logIn, signUp, resetPassword, friendlyAuthError, validateName } from '../services/auth';
import { isFirebaseConfigured } from '../services/firebase';
import { useAuth } from '../context/AuthContext';

export default function LoginScreen({ joinCode }) {
  const { setUser } = useAuth();
  const [isSignUp, setIsSignUp] = useState(true);
  const [name, setName] = useState('');
  const [role, setRole] = useState('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function handleSubmit() {
    setError('');
    setInfo('');
    if (isSignUp) {
      const nameError = validateName(name);
      if (nameError) return setError(nameError);
    }
    setLoading(true);
    try {
      const user = isSignUp
        ? await signUp(name.trim(), email.trim(), password, role)
        : await logIn(email.trim(), password);
      setUser(user);
    } catch (e) {
      setError(friendlyAuthError(e));
    } finally {
      setLoading(false);
    }
  }

  async function handleReset() {
    setError('');
    setInfo('');
    try {
      await resetPassword(email.trim());
      setInfo(`Password reset link sent to ${email.trim()}. Check your inbox.`);
    } catch (e) {
      setError(e.code ? friendlyAuthError(e) : e.message);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.logo}>
            <MaterialCommunityIcons name="microphone" size={30} color={colors.chalk} />
          </View>
          {joinCode && (
            <View style={[styles.notice, { backgroundColor: colors.chalkSoft }]}>
              <Ionicons name="clipboard-outline" size={18} color={colors.board} />
              <Text style={[styles.noticeText, { color: colors.board }]}>
                Log in or sign up as a student to join test {joinCode}.
              </Text>
            </View>
          )}
          <Text style={styles.heading}>{isSignUp ? 'Create your account' : 'Welcome back'}</Text>
          <Text style={styles.sub}>
            {isSignUp ? 'Your practice history and progress are saved to your account.' : 'Log in to continue your practice.'}
          </Text>

          {isSignUp && (
            <View style={styles.roleBlock}>
              <Text style={styles.roleLabel}>I am a</Text>
              <View style={styles.roleRow}>
                <View style={{ marginRight: 8 }}>
                  <Chip label="Student" active={role === 'student'} onPress={() => setRole('student')} />
                </View>
                <Chip label="Teacher" active={role === 'teacher'} onPress={() => setRole('teacher')} />
              </View>
              <Text style={styles.roleHint}>
                {role === 'teacher'
                  ? 'Teachers can create questions and publish them for students. Practice works the same.'
                  : 'Practise vivas and interviews, and add your own questions.'}
              </Text>
            </View>
          )}
          {isSignUp && (
            <Field icon="person-outline">
              <TextInput style={styles.input} placeholder="Full name" placeholderTextColor={colors.faint} value={name} onChangeText={setName} />
            </Field>
          )}
          <Field icon="mail-outline">
            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor={colors.faint}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
          </Field>
          <Field icon="lock-closed-outline">
            <TextInput
              style={styles.input}
              placeholder="Password (at least 6 characters)"
              placeholderTextColor={colors.faint}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
            />
            <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={10}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
            </Pressable>
          </Field>

          {!isSignUp && (
            <Pressable onPress={handleReset} style={styles.forgot} hitSlop={6}>
              <Text style={styles.link}>Forgot password?</Text>
            </Pressable>
          )}

          {!!error && (
            <View style={[styles.notice, { backgroundColor: colors.badSoft }]}>
              <Ionicons name="alert-circle" size={18} color={colors.bad} />
              <Text style={[styles.noticeText, { color: colors.bad }]}>{error}</Text>
            </View>
          )}
          {!!info && (
            <View style={[styles.notice, { backgroundColor: colors.goodSoft }]}>
              <Ionicons name="checkmark-circle" size={18} color={colors.good} />
              <Text style={[styles.noticeText, { color: colors.good }]}>{info}</Text>
            </View>
          )}

          <Button title={isSignUp ? 'Create account' : 'Log in'} onPress={handleSubmit} loading={loading} style={{ marginTop: 8 }} />

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>{isSignUp ? 'Already have an account?' : "Don't have an account?"}</Text>
            <Pressable
              onPress={() => {
                setIsSignUp(!isSignUp);
                setError('');
                setInfo('');
              }}
              hitSlop={8}
            >
              <Text style={styles.link}> {isSignUp ? 'Log in' : 'Sign up'}</Text>
            </Pressable>
          </View>

          {!isFirebaseConfigured && (
            <Text style={styles.demoNote}>Offline mode: your data is saved only on this phone.</Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({ icon, children }) {
  return (
    <View style={styles.field}>
      <Ionicons name={icon} size={19} color={colors.muted} style={{ marginRight: 10 }} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 24, paddingTop: 48 },
  logo: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: colors.board,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  heading: { fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.6 },
  sub: { fontSize: 15, color: colors.muted, marginTop: 6, marginBottom: 28, lineHeight: 21 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    minHeight: 54,
    marginBottom: 12,
  },
  input: { flex: 1, fontSize: 16, color: colors.ink, paddingVertical: 12 },
  forgot: { alignSelf: 'flex-end', marginBottom: 8 },
  roleBlock: { marginBottom: 16 },
  roleLabel: { fontSize: 14, fontWeight: '700', color: colors.ink, marginBottom: 8 },
  roleRow: { flexDirection: 'row' },
  roleHint: { fontSize: 13, color: colors.muted, marginTop: 8, lineHeight: 18 },
  link: { color: colors.board, fontWeight: '700', fontSize: 15 },
  notice: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: radius.sm, marginBottom: 8 },
  noticeText: { flex: 1, marginLeft: 8, fontSize: 14, fontWeight: '600' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  switchText: { color: colors.muted, fontSize: 15 },
  demoNote: { textAlign: 'center', color: colors.faint, fontSize: 12, marginTop: 24 },
});
