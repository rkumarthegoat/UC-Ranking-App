import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated,
  Dimensions, ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useAppDispatch, useAppSelector } from '../hooks/useAppDispatch';
import {
  setCountdown, setQuestion, setMyAnswer, setOpponentAnswered,
  setQuestionResult, setGameFinished, setGameError, resetGame,
} from '../store/slices/gameSlice';
import { getSocket } from '../utils/socket';
import { COLORS, FONTS, SPACING, RADIUS, TIER_COLORS } from '../constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const OPTION_COLORS = ['#E74C3C', '#3498DB', '#F39C12', '#27AE60'];
const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export default function GameScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector(s => s.auth);
  const game = useAppSelector(s => s.game);

  const [timeLeft, setTimeLeft] = useState(20);
  const [countdownNum, setCountdownNum] = useState(3);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressAnim = useRef(new Animated.Value(1)).current;
  const cardScaleAnim = useRef(new Animated.Value(0.95)).current;
  const answerAnims = useRef(OPTION_LABELS.map(() => new Animated.Value(1))).current;

  useEffect(() => {
    let socket: ReturnType<typeof getSocket>;
    try {
      socket = getSocket();
    } catch {
      router.replace('/home');
      return;
    }

    socket.on('game:countdown', (data: { seconds: number }) => {
      dispatch(setCountdown(data.seconds));
      startCountdownAnimation(data.seconds);
    });

    socket.on('game:question', (data: any) => {
      dispatch(setQuestion(data));
      startQuestionTimer(data.question.timeMs);
      animateQuestionIn();
    });

    socket.on('game:answer:ack', (data: { isCorrect: boolean; points: number; correctOption: number }) => {
      Haptics.notificationAsync(
        data.isCorrect ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error
      );
    });

    socket.on('game:opponent_answered', () => {
      dispatch(setOpponentAnswered());
    });

    socket.on('game:question_result', (data: any) => {
      clearTimer();
      dispatch(setQuestionResult(data));
    });

    socket.on('game:finished', (data: any) => {
      clearTimer();
      dispatch(setGameFinished(data));
    });

    socket.on('game:abandoned', () => {
      clearTimer();
      dispatch(setGameError('Opponent disconnected.'));
    });

    return () => {
      clearTimer();
      socket.off('game:countdown');
      socket.off('game:question');
      socket.off('game:answer:ack');
      socket.off('game:opponent_answered');
      socket.off('game:question_result');
      socket.off('game:finished');
      socket.off('game:abandoned');
    };
  }, []);

  function startCountdownAnimation(seconds: number) {
    setCountdownNum(seconds);
    let remaining = seconds;
    countdownRef.current = setInterval(() => {
      remaining--;
      if (remaining <= 0) {
        if (countdownRef.current) clearInterval(countdownRef.current);
      } else {
        setCountdownNum(remaining);
      }
    }, 1000);
  }

  function startQuestionTimer(totalMs: number) {
    const totalSeconds = totalMs / 1000;
    setTimeLeft(totalSeconds);
    progressAnim.setValue(1);

    Animated.timing(progressAnim, {
      toValue: 0,
      duration: totalMs,
      useNativeDriver: false,
    }).start();

    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearTimer();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }

  function animateQuestionIn() {
    cardScaleAnim.setValue(0.9);
    Animated.spring(cardScaleAnim, {
      toValue: 1,
      tension: 80,
      friction: 8,
      useNativeDriver: true,
    }).start();

    answerAnims.forEach((anim, i) => {
      anim.setValue(0);
      Animated.spring(anim, {
        toValue: 1,
        tension: 80,
        friction: 8,
        delay: i * 80,
        useNativeDriver: true,
      }).start();
    });
  }

  function clearTimer() {
    if (timerRef.current) clearInterval(timerRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);
  }

  const handleAnswer = useCallback((optionIndex: number) => {
    if (game.myAnswer !== null || game.status !== 'question') return;
    if (!game.gameId || game.currentQuestion === null) return;

    const timeMs = Math.round((20 - timeLeft) * 1000);
    dispatch(setMyAnswer(optionIndex));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const socket = getSocket();
      socket.emit('game:answer', {
        gameId: game.gameId,
        questionIndex: game.currentQuestion.index,
        selectedOption: optionIndex,
        timeMs,
      });
    } catch {}
  }, [game.myAnswer, game.status, game.gameId, game.currentQuestion, timeLeft]);

  if (game.status === 'countdown') {
    return (
      <LinearGradient colors={['#0A0A1A', '#1A0A2E']} style={styles.container}>
        <View style={styles.countdownContainer}>
          <Text style={styles.countdownLabel}>Battle begins in</Text>
          <Text style={styles.countdownNumber}>{countdownNum}</Text>
          <Text style={styles.countdownMajor}>{game.myPlayer?.major}</Text>
          <View style={styles.vsRow}>
            <PlayerChip player={game.myPlayer} isMe />
            <Text style={styles.countdownVs}>VS</Text>
            <PlayerChip player={game.opponent} />
          </View>
        </View>
      </LinearGradient>
    );
  }

  if (game.status === 'finished' && game.gameResult) {
    return <GameResultScreen result={game.gameResult} userId={user?.id || ''} onDone={() => {
      dispatch(resetGame());
      router.replace('/(tabs)/home');
    }} />;
  }

  if (game.status === 'error') {
    return (
      <LinearGradient colors={['#0A0A1A', '#12122A']} style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.errorIcon}>❌</Text>
          <Text style={styles.errorTitle}>Game Over</Text>
          <Text style={styles.errorText}>{game.errorMessage}</Text>
          <TouchableOpacity style={styles.doneBtn} onPress={() => {
            dispatch(resetGame());
            router.replace('/(tabs)/home');
          }}>
            <Text style={styles.doneBtnText}>Return Home</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    );
  }

  const question = game.currentQuestion;
  const result = game.questionResult;

  return (
    <LinearGradient colors={['#0A0A1A', '#12122A']} style={styles.container}>
      <View style={styles.gameHeader}>
        <View style={styles.scoreBox}>
          <Text style={styles.scoreName}>{game.myPlayer?.displayName}</Text>
          <Text style={styles.scoreValue}>{game.myPlayer?.score || 0}</Text>
        </View>

        <View style={styles.questionCounter}>
          <Text style={styles.questionCountText}>
            {question ? `${question.index + 1}/${question.total}` : '?'}
          </Text>
          <Text style={[
            styles.timerText,
            timeLeft <= 5 && { color: COLORS.error },
          ]}>
            {timeLeft}s
          </Text>
        </View>

        <View style={[styles.scoreBox, styles.scoreBoxRight]}>
          <Text style={styles.scoreName}>{game.opponent?.displayName}</Text>
          <Text style={styles.scoreValue}>{game.opponent?.score || 0}</Text>
        </View>
      </View>

      <Animated.View style={styles.timerBar}>
        <Animated.View
          style={[
            styles.timerFill,
            {
              width: progressAnim.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%'],
              }),
              backgroundColor: progressAnim.interpolate({
                inputRange: [0, 0.25, 0.5, 1],
                outputRange: [COLORS.error, COLORS.warning, COLORS.warning, COLORS.success],
              }),
            },
          ]}
        />
      </Animated.View>

      <View style={styles.statusRow}>
        {game.myAnswer !== null && (
          <View style={styles.statusPill}>
            <Text style={styles.statusPillText}>✓ Answered</Text>
          </View>
        )}
        {game.opponentAnswered && (
          <View style={[styles.statusPill, styles.statusPillOpp]}>
            <Text style={styles.statusPillText}>Opponent answered ⚡</Text>
          </View>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.gameContent} scrollEnabled={false}>
        {question && (
          <Animated.View style={[styles.questionCard, { transform: [{ scale: cardScaleAnim }] }]}>
            <Text style={styles.topicLabel}>{question.topic}</Text>
            <Text style={styles.questionText}>{question.questionText}</Text>
          </Animated.View>
        )}

        {question && (
          <View style={styles.optionsGrid}>
            {question.options.map((opt, i) => {
              const isSelected = game.myAnswer === i;
              const showResult = game.status === 'review' && result;
              const isCorrect = showResult && i === result!.correctOption;
              const isWrong = showResult && isSelected && i !== result!.correctOption;

              let bgColor = OPTION_COLORS[i];
              if (showResult) {
                if (isCorrect) bgColor = COLORS.success;
                else if (isWrong) bgColor = COLORS.error;
                else bgColor = COLORS.surfaceLight;
              }

              return (
                <Animated.View
                  key={i}
                  style={{ opacity: answerAnims[i], transform: [{ scale: answerAnims[i] }] }}
                >
                  <TouchableOpacity
                    style={[
                      styles.optionBtn,
                      { backgroundColor: bgColor },
                      isSelected && !showResult && styles.optionSelected,
                      game.myAnswer !== null && !showResult && !isSelected && styles.optionDimmed,
                    ]}
                    onPress={() => handleAnswer(i)}
                    disabled={game.myAnswer !== null || game.status === 'review'}
                    activeOpacity={0.8}
                  >
                    <View style={styles.optionLabel}>
                      <Text style={styles.optionLabelText}>{OPTION_LABELS[i]}</Text>
                    </View>
                    <Text style={styles.optionText} numberOfLines={3}>{opt}</Text>
                    {isCorrect && <Text style={styles.correctIcon}>✓</Text>}
                    {isWrong && <Text style={styles.wrongIcon}>✗</Text>}
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>
        )}

        {game.status === 'review' && result && (
          <View style={styles.explanationBox}>
            <Text style={styles.explanationTitle}>💡 Explanation</Text>
            <Text style={styles.explanationText}>{
              game.currentQuestion
                ? `Next question coming up...`
                : ''
            }</Text>
          </View>
        )}
      </ScrollView>
    </LinearGradient>
  );
}

function PlayerChip({ player, isMe }: { player: any; isMe?: boolean }) {
  if (!player) return null;
  return (
    <View style={chipStyles.container}>
      <View style={[chipStyles.avatar, { borderColor: isMe ? COLORS.primary : COLORS.accent }]}>
        <Text style={chipStyles.avatarText}>{player.displayName?.[0]?.toUpperCase()}</Text>
      </View>
      <Text style={chipStyles.name}>{player.displayName}</Text>
      <Text style={chipStyles.campus}>{player.campus}</Text>
    </View>
  );
}

const chipStyles = StyleSheet.create({
  container: { alignItems: 'center', width: 100 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xs,
  },
  avatarText: { fontSize: FONTS.sizes.xl, fontWeight: '900', color: COLORS.text },
  name: { color: COLORS.text, fontWeight: '700', fontSize: FONTS.sizes.sm, textAlign: 'center' },
  campus: { color: COLORS.textSecondary, fontSize: FONTS.sizes.xs },
});

function GameResultScreen({
  result, userId, onDone,
}: {
  result: any; userId: string; onDone: () => void;
}) {
  const myPlayer = result.player1.userId === userId ? result.player1 : result.player2;
  const oppPlayer = result.player1.userId === userId ? result.player2 : result.player1;
  const iWon = result.winnerId === userId;
  const isDraw = result.winnerId === null;

  return (
    <LinearGradient
      colors={iWon ? ['#0A1A0A', '#0A2A0A'] : isDraw ? ['#0A0A1A', '#12122A'] : ['#1A0A0A', '#2A0A0A']}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.resultContent}>
        <Text style={styles.resultEmoji}>
          {iWon ? '🏆' : isDraw ? '🤝' : '💀'}
        </Text>
        <Text style={[styles.resultTitle, { color: iWon ? COLORS.gold : isDraw ? COLORS.textSecondary : COLORS.error }]}>
          {iWon ? 'VICTORY!' : isDraw ? 'DRAW' : 'DEFEATED'}
        </Text>

        <View style={styles.resultScoreRow}>
          <View style={styles.resultPlayerBox}>
            <Text style={styles.resultPlayerName}>{myPlayer.displayName}</Text>
            <Text style={[styles.resultScore, { color: iWon ? COLORS.success : COLORS.text }]}>
              {myPlayer.score}
            </Text>
            <Text style={[
              styles.resultPoints,
              { color: myPlayer.pointsChange >= 0 ? COLORS.success : COLORS.error },
            ]}>
              {myPlayer.pointsChange >= 0 ? '+' : ''}{myPlayer.pointsChange} pts
            </Text>
          </View>

          <Text style={styles.resultVs}>VS</Text>

          <View style={styles.resultPlayerBox}>
            <Text style={styles.resultPlayerName}>{oppPlayer.displayName}</Text>
            <Text style={[styles.resultScore, { color: !iWon && !isDraw ? COLORS.success : COLORS.text }]}>
              {oppPlayer.score}
            </Text>
          </View>
        </View>

        <View style={styles.resultStatsCard}>
          <ResultStat label="New Rank Points" value={myPlayer.newPoints.toLocaleString()} />
          <ResultStat label="New Tier" value={myPlayer.newTier} />
        </View>

        <TouchableOpacity style={styles.doneBtn} onPress={onDone}>
          <Text style={styles.doneBtnText}>Return to Home</Text>
        </TouchableOpacity>
      </ScrollView>
    </LinearGradient>
  );
}

function ResultStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={rStyles.row}>
      <Text style={rStyles.label}>{label}</Text>
      <Text style={rStyles.value}>{value}</Text>
    </View>
  );
}
const rStyles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: SPACING.sm },
  label: { color: COLORS.textSecondary, fontSize: FONTS.sizes.md },
  value: { color: COLORS.text, fontWeight: '700', fontSize: FONTS.sizes.md },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  gameHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingTop: 56,
    paddingBottom: SPACING.sm,
  },
  scoreBox: { flex: 1 },
  scoreBoxRight: { alignItems: 'flex-end' },
  scoreName: { color: COLORS.textSecondary, fontSize: FONTS.sizes.xs },
  scoreValue: { color: COLORS.text, fontWeight: '900', fontSize: FONTS.sizes.xl },
  questionCounter: { alignItems: 'center' },
  questionCountText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm },
  timerText: { color: COLORS.warning, fontWeight: '900', fontSize: FONTS.sizes.xl },
  timerBar: { height: 4, backgroundColor: COLORS.border, marginHorizontal: 0 },
  timerFill: { height: '100%' },
  statusRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    minHeight: 36,
  },
  statusPill: {
    backgroundColor: COLORS.success + '33',
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.success,
  },
  statusPillOpp: {
    backgroundColor: COLORS.warning + '33',
    borderColor: COLORS.warning,
  },
  statusPillText: { color: COLORS.text, fontSize: FONTS.sizes.xs, fontWeight: '700' },
  gameContent: { padding: SPACING.md },
  questionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  topicLabel: {
    color: COLORS.primaryLight,
    fontSize: FONTS.sizes.xs,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: SPACING.sm,
  },
  questionText: {
    color: COLORS.text,
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    lineHeight: 26,
  },
  optionsGrid: { gap: SPACING.sm },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.md,
  },
  optionSelected: { transform: [{ scale: 0.97 }] },
  optionDimmed: { opacity: 0.5 },
  optionLabel: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLabelText: { color: COLORS.text, fontWeight: '900', fontSize: FONTS.sizes.md },
  optionText: { flex: 1, color: COLORS.text, fontWeight: '600', fontSize: FONTS.sizes.md, lineHeight: 22 },
  correctIcon: { fontSize: 20, color: COLORS.text },
  wrongIcon: { fontSize: 20, color: COLORS.text },
  explanationBox: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary + '44',
  },
  explanationTitle: { color: COLORS.primaryLight, fontWeight: '700', marginBottom: SPACING.xs },
  explanationText: { color: COLORS.textSecondary, lineHeight: 20 },
  countdownContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  countdownLabel: { color: COLORS.textSecondary, fontSize: FONTS.sizes.lg, marginBottom: SPACING.md },
  countdownNumber: {
    fontSize: 120,
    fontWeight: '900',
    color: COLORS.primary,
    lineHeight: 130,
  },
  countdownMajor: { color: COLORS.primaryLight, fontSize: FONTS.sizes.lg, fontWeight: '700', marginBottom: SPACING.xl },
  vsRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xl },
  countdownVs: { fontSize: FONTS.sizes.xl, fontWeight: '900', color: COLORS.accent },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  errorIcon: { fontSize: 64, marginBottom: SPACING.lg },
  errorTitle: { fontSize: FONTS.sizes.xxl, fontWeight: '900', color: COLORS.error, marginBottom: SPACING.md },
  errorText: { color: COLORS.textSecondary, textAlign: 'center', marginBottom: SPACING.xl },
  doneBtn: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full,
    marginTop: SPACING.lg,
  },
  doneBtnText: { color: COLORS.text, fontWeight: '900', fontSize: FONTS.sizes.md },
  resultContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  resultEmoji: { fontSize: 80, marginBottom: SPACING.md },
  resultTitle: { fontSize: FONTS.sizes.xxxl, fontWeight: '900', marginBottom: SPACING.xl, letterSpacing: 2 },
  resultScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xl,
    marginBottom: SPACING.xl,
  },
  resultPlayerBox: { alignItems: 'center' },
  resultPlayerName: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, marginBottom: SPACING.xs },
  resultScore: { fontSize: FONTS.sizes.xxxl, fontWeight: '900' },
  resultPoints: { fontSize: FONTS.sizes.md, fontWeight: '700', marginTop: SPACING.xs },
  resultVs: { color: COLORS.textMuted, fontWeight: '900', fontSize: FONTS.sizes.xl },
  resultStatsCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.xl,
  },
});
