import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, Alert, ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { signInWithEmail, signUpWithEmail, onAuthChange, getIdToken } from '../utils/firebase';
import { useAppDispatch } from '../hooks/useAppDispatch';
import { setToken, fetchProfile } from '../store/slices/authSlice';
import { GradientButton } from '../components/common/GradientButton';
import { COLORS, FONTS, SPACING, RADIUS } from '../constants/theme';

type Mode = 'login' | 'signup';

export default function LoginScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const validateUCEmail = (e: string) => {
    const domain = e.split('@')[1]?.toLowerCase();
    return domain?.endsWith('.edu') || false;
  };

  const handleSubmit = async () => {
    if (!email || !password) {
      Alert.alert('Missing fields', 'Please fill in all fields.');
      return;
    }
    if (!validateUCEmail(email)) {
      Alert.alert('Invalid Email', 'You must use a UC student .edu email address.');
      return;
    }
    if (mode === 'signup' && password !== confirmPassword) {
      Alert.alert('Password Mismatch', 'Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Weak Password', 'Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      let user;
      if (mode === 'signup') {
        user = await signUpWithEmail(email, password);
        Alert.alert(
          'Verify Your Email',
          'A verification email has been sent. Please verify before continuing.',
          [{ text: 'OK' }]
        );
      } else {
        user = await signInWithEmail(email, password);
      }

      const token = await getIdToken(user);
      dispatch(setToken(token));

      const result = await dispatch(fetchProfile(token));
      if (fetchProfile.fulfilled.match(result)) {
        router.replace('/(tabs)/home');
      } else {
        router.replace('/onboarding');
      }
    } catch (err: any) {
      const msg = err.code === 'auth/user-not-found' ? 'No account found with this email.'
        : err.code === 'auth/wrong-password' ? 'Incorrect password.'
        : err.code === 'auth/email-already-in-use' ? 'This email is already registered.'
        : err.message || 'Something went wrong.';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#0A0A1A', '#12122A', '#1A0A2E']} style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inner}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.logo}>⚔️</Text>
            <Text style={styles.title}>UC Rivals</Text>
            <Text style={styles.subtitle}>
              Compete. Rank. Dominate.{'\n'}UC's premier academic battle arena.
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.tabRow}>
              {(['login', 'signup'] as Mode[]).map(m => (
                <TouchableOpacity
                  key={m}
                  style={[styles.tab, mode === m && styles.activeTab]}
                  onPress={() => setMode(m)}
                >
                  <Text style={[styles.tabText, mode === m && styles.activeTabText]}>
                    {m === 'login' ? 'Sign In' : 'Sign Up'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.input}
              placeholder="UC student email (.edu)"
              placeholderTextColor={COLORS.textMuted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor={COLORS.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            {mode === 'signup' && (
              <TextInput
                style={styles.input}
                placeholder="Confirm Password"
                placeholderTextColor={COLORS.textMuted}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
              />
            )}

            <GradientButton
              title={mode === 'login' ? 'Enter the Arena' : 'Create Account'}
              onPress={handleSubmit}
              loading={loading}
              style={styles.button}
              size="lg"
            />

            {mode === 'login' && (
              <TouchableOpacity style={styles.forgotBtn}>
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>
            )}

            <Text style={styles.disclaimer}>
              🔒 Only UC student emails accepted.{'\n'}
              Your data is encrypted and protected.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: SPACING.lg },
  header: { alignItems: 'center', marginBottom: SPACING.xl },
  logo: { fontSize: 60 },
  title: {
    fontSize: FONTS.sizes.xxxl,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: 2,
    marginTop: SPACING.sm,
  },
  subtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.sm,
    lineHeight: 22,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 4,
    marginBottom: SPACING.lg,
  },
  tab: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderRadius: RADIUS.sm,
  },
  activeTab: { backgroundColor: COLORS.primary },
  tabText: { color: COLORS.textSecondary, fontWeight: '600' },
  activeTabText: { color: COLORS.text },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    color: COLORS.text,
    fontSize: FONTS.sizes.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  button: { marginTop: SPACING.sm },
  forgotBtn: { alignItems: 'center', marginTop: SPACING.md },
  forgotText: { color: COLORS.primaryLight, fontSize: FONTS.sizes.sm },
  disclaimer: {
    textAlign: 'center',
    color: COLORS.textMuted,
    fontSize: FONTS.sizes.xs,
    marginTop: SPACING.lg,
    lineHeight: 18,
  },
});
