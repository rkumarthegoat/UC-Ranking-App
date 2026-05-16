import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAppDispatch, useAppSelector } from '../hooks/useAppDispatch';
import {
  setSearching, setMatched, setGameError, setGameTimeout, resetGame,
} from '../store/slices/gameSlice';
import { connectSocket, disconnectSocket, getSocket } from '../utils/socket';
import { COLORS, FONTS, SPACING, RADIUS } from '../constants/theme';
import { UC_CAMPUSES } from '../constants/api';

export default function MatchmakingScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, firebaseToken } = useAppSelector(s => s.auth);
  const { status } = useAppSelector(s => s.game);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [dots, setDots] = useState('');
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const dotsRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!firebaseToken || !user) return;

    dispatch(setSearching());
    const socket = connectSocket(firebaseToken);

    socket.on('connect', () => {
      socket.emit('matchmaking:join', { major: user.major });
    });

    socket.on('matchmaking:searching', () => {
      startAnimations();
    });

    socket.on('game:matched', (data: any) => {
      const myIsP1 = data.opponent.p1.userId === user.id;
      const me = myIsP1 ? data.opponent.p1 : data.opponent.p2;
      const opp = myIsP1 ? data.opponent.p2 : data.opponent.p1;

      dispatch(setMatched({
        gameId: data.gameId,
        roomId: data.roomId,
        myPlayer: me,
        opponent: opp,
      }));

      router.replace('/game');
    });

    socket.on('matchmaking:timeout', () => {
      dispatch(setGameTimeout());
      stopAnimations();
    });

    socket.on('connect_error', () => {
      dispatch(setGameError('Connection failed. Check your internet.'));
    });

    timerRef.current = setInterval(() => setElapsedSeconds(s => s + 1), 1000);
    dotsRef.current = setInterval(() => setDots(d => d.length >= 3 ? '' : d + '.'), 500);

    return () => {
      stopAnimations();
      try {
        const s = getSocket();
        s.emit('matchmaking:leave');
      } catch {}
    };
  }, []);

  function startAnimations() {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.2, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }

  function stopAnimations() {
    pulseAnim.stopAnimation();
    if (timerRef.current) clearInterval(timerRef.current);
    if (dotsRef.current) clearInterval(dotsRef.current);
  }

  const handleCancel = () => {
    stopAnimations();
    try {
      const socket = getSocket();
      socket.emit('matchmaking:leave');
    } catch {}
    disconnectSocket();
    dispatch(resetGame());
    router.back();
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  if (status === 'timeout') {
    return (
      <LinearGradient colors={['#0A0A1A', '#12122A']} style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.timeoutIcon}>⏱️</Text>
          <Text style={styles.timeoutTitle}>No Opponent Found</Text>
          <Text style={styles.timeoutText}>
            No {user?.major} students from other campuses are online right now.
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => router.back()}>
            <Text style={styles.retryText}>Try Again Later</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#0A0A1A', '#12122A', '#1A0A2E']} style={styles.container}>
      <View style={styles.center}>
        <Text style={styles.title}>Finding Your Rival</Text>
        <Text style={styles.major}>{user?.major}</Text>
        <Text style={styles.campus}>from a rival UC campus</Text>

        <View style={styles.arenaWrapper}>
          <View style={styles.playerCard}>
            <View style={[styles.avatarBox, { borderColor: COLORS.primary }]}>
              <Text style={styles.avatarText}>{user?.displayName[0]?.toUpperCase()}</Text>
            </View>
            <Text style={styles.playerName}>{user?.displayName}</Text>
            <Text style={styles.playerCampus}>{user?.campus}</Text>
          </View>

          <Animated.View style={[styles.vsWrapper, { transform: [{ scale: pulseAnim }] }]}>
            <LinearGradient colors={[COLORS.primary, COLORS.accent]} style={styles.vsCircle}>
              <Text style={styles.vsText}>VS</Text>
            </LinearGradient>
          </Animated.View>

          <View style={styles.playerCard}>
            <View style={[styles.avatarBox, { borderColor: COLORS.accent }]}>
              <Text style={styles.avatarText}>?</Text>
            </View>
            <Text style={styles.playerName}>Searching{dots}</Text>
            <Text style={styles.playerCampus}>??? Campus</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          {[
            { icon: '📚', text: user?.major || '' },
            { icon: '⏱', text: formatTime(elapsedSeconds) },
            { icon: '🏛', text: 'Cross-campus' },
          ].map((item, i) => (
            <View key={i} style={styles.infoPill}>
              <Text style={styles.infoPillText}>{item.icon} {item.text}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.hint}>
          You'll face a student with the same major from a different UC campus.{'\n'}
          10 questions. First to answer wins the round.
        </Text>

        <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
          <Text style={styles.cancelText}>Cancel Search</Text>
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  major: {
    fontSize: FONTS.sizes.lg,
    color: COLORS.primaryLight,
    fontWeight: '700',
  },
  campus: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xl,
  },
  arenaWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginBottom: SPACING.xl,
  },
  playerCard: { alignItems: 'center', width: 100 },
  avatarBox: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  avatarText: { fontSize: FONTS.sizes.xxl, fontWeight: '900', color: COLORS.text },
  playerName: { color: COLORS.text, fontWeight: '700', fontSize: FONTS.sizes.sm, textAlign: 'center' },
  playerCampus: { color: COLORS.textSecondary, fontSize: FONTS.sizes.xs, marginTop: 2 },
  vsWrapper: { alignItems: 'center', justifyContent: 'center' },
  vsCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsText: { color: COLORS.text, fontWeight: '900', fontSize: FONTS.sizes.lg },
  infoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, justifyContent: 'center', marginBottom: SPACING.xl },
  infoPill: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.full,
    paddingVertical: 6,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoPillText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm },
  hint: {
    textAlign: 'center',
    color: COLORS.textMuted,
    fontSize: FONTS.sizes.sm,
    lineHeight: 20,
    marginBottom: SPACING.xl,
  },
  cancelBtn: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.error,
    borderRadius: RADIUS.full,
  },
  cancelText: { color: COLORS.error, fontWeight: '700' },
  timeoutIcon: { fontSize: 64, marginBottom: SPACING.lg },
  timeoutTitle: { fontSize: FONTS.sizes.xxl, fontWeight: '900', color: COLORS.text, marginBottom: SPACING.md },
  timeoutText: {
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.xl,
  },
  retryBtn: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full,
  },
  retryText: { color: COLORS.text, fontWeight: '700' },
});
