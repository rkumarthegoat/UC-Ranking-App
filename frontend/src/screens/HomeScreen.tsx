import React, { useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAppDispatch, useAppSelector } from '../hooks/useAppDispatch';
import { fetchProfile } from '../store/slices/authSlice';
import { RankBadge } from '../components/common/RankBadge';
import { GradientButton } from '../components/common/GradientButton';
import { COLORS, FONTS, SPACING, RADIUS, TIER_COLORS } from '../constants/theme';
import { UC_CAMPUSES } from '../constants/api';

export default function HomeScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, firebaseToken, isLoading } = useAppSelector(s => s.auth);

  const refresh = useCallback(() => {
    if (firebaseToken) dispatch(fetchProfile(firebaseToken));
  }, [firebaseToken, dispatch]);

  useEffect(() => { refresh(); }, []);

  if (!user) return null;

  const winRate = user.totalGamesPlayed > 0
    ? Math.round((user.wins / user.totalGamesPlayed) * 100)
    : 0;

  const campusColor = UC_CAMPUSES.find(c => c.key === user.campus)?.color || COLORS.primary;
  const tierColor = TIER_COLORS[user.rankTier] || COLORS.primary;

  const hasPlayedToday = user.lastPlayedAt
    ? new Date(user.lastPlayedAt).toDateString() === new Date().toDateString()
    : false;

  return (
    <LinearGradient colors={['#0A0A1A', '#12122A']} style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refresh} tintColor={COLORS.primary} />}
      >
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.greeting}>Welcome back,</Text>
              <Text style={styles.name}>{user.displayName}</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/profile')}>
              <View style={[styles.avatar, { borderColor: tierColor }]}>
                {user.photoUrl ? (
                  <Image source={{ uri: user.photoUrl }} style={styles.avatarImg} />
                ) : (
                  <Text style={styles.avatarText}>{user.displayName[0]?.toUpperCase()}</Text>
                )}
              </View>
            </TouchableOpacity>
          </View>

          <View style={[styles.campusBadge, { backgroundColor: campusColor + '33', borderColor: campusColor }]}>
            <Text style={[styles.campusText, { color: campusColor }]}>🏛 {user.campus}</Text>
          </View>
        </View>

        <LinearGradient
          colors={[tierColor + '33', tierColor + '11']}
          style={styles.rankCard}
        >
          <View style={styles.rankCardHeader}>
            <Text style={styles.rankCardTitle}>Your Rank</Text>
            <RankBadge tier={user.rankTier} points={user.rankPoints} showPoints size="md" />
          </View>
          <View style={styles.statsRow}>
            <StatBox label="Points" value={user.rankPoints.toLocaleString()} icon="⚡" />
            <StatBox label="Win Rate" value={`${winRate}%`} icon="📊" />
            <StatBox label="Streak" value={`${user.currentStreak}🔥`} icon="" />
          </View>
          <View style={styles.wlRow}>
            <View style={styles.wlItem}>
              <Text style={[styles.wlValue, { color: COLORS.success }]}>{user.wins}</Text>
              <Text style={styles.wlLabel}>Wins</Text>
            </View>
            <View style={styles.wlDivider} />
            <View style={styles.wlItem}>
              <Text style={[styles.wlValue, { color: COLORS.error }]}>{user.losses}</Text>
              <Text style={styles.wlLabel}>Losses</Text>
            </View>
            <View style={styles.wlDivider} />
            <View style={styles.wlItem}>
              <Text style={styles.wlValue}>{user.totalGamesPlayed}</Text>
              <Text style={styles.wlLabel}>Games</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.battleSection}>
          {hasPlayedToday ? (
            <View style={styles.playedTodayCard}>
              <Text style={styles.playedTodayIcon}>✅</Text>
              <Text style={styles.playedTodayTitle}>Battle Complete!</Text>
              <Text style={styles.playedTodayText}>
                You've played your daily battle. Come back tomorrow for more!
              </Text>
              <TouchableOpacity
                style={styles.historyLink}
                onPress={() => router.push('/history')}
              >
                <Text style={styles.historyLinkText}>View Match History →</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.battleCard}>
              <Text style={styles.battleTitle}>⚔️ Daily Battle</Text>
              <Text style={styles.battleDesc}>
                Get matched with a {user.major} student from another UC campus.
                10 questions. One winner.
              </Text>
              <GradientButton
                title="Find Opponent"
                onPress={() => router.push('/matchmaking')}
                style={styles.battleBtn}
                size="lg"
              />
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Access</Text>
          <View style={styles.quickGrid}>
            <QuickCard
              icon="🏆"
              title="Leaderboard"
              subtitle="See top UC students"
              onPress={() => router.push('/leaderboard')}
            />
            <QuickCard
              icon="👤"
              title="Profile"
              subtitle="View your stats"
              onPress={() => router.push('/profile')}
            />
            <QuickCard
              icon="📜"
              title="History"
              subtitle="Past battles"
              onPress={() => router.push('/history')}
            />
            <QuickCard
              icon="🎓"
              title={user.campus}
              subtitle="Campus ranking"
              onPress={() => router.push(`/leaderboard/campus/${user.campus}`)}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Campus Rivalry</Text>
          <Text style={styles.rivalrySubtitle}>
            {user.campus} vs the UC System
          </Text>
          <View style={styles.rivalryHint}>
            <Text style={styles.rivalryText}>
              🔥 Win battles to climb the inter-campus rankings and put {user.campus} on top!
            </Text>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </LinearGradient>
  );
}

function StatBox({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <View style={statStyles.box}>
      <Text style={statStyles.value}>{value}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

const statStyles = StyleSheet.create({
  box: { flex: 1, alignItems: 'center' },
  value: { fontSize: FONTS.sizes.xl, fontWeight: '900', color: COLORS.text },
  label: { fontSize: FONTS.sizes.xs, color: COLORS.textSecondary, marginTop: 2 },
});

function QuickCard({ icon, title, subtitle, onPress }: {
  icon: string; title: string; subtitle: string; onPress: () => void;
}) {
  return (
    <TouchableOpacity style={quickStyles.card} onPress={onPress} activeOpacity={0.7}>
      <Text style={quickStyles.icon}>{icon}</Text>
      <Text style={quickStyles.title}>{title}</Text>
      <Text style={quickStyles.subtitle}>{subtitle}</Text>
    </TouchableOpacity>
  );
}

const quickStyles = StyleSheet.create({
  card: {
    width: '47%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  icon: { fontSize: 28, marginBottom: SPACING.sm },
  title: { color: COLORS.text, fontWeight: '700', fontSize: FONTS.sizes.md },
  subtitle: { color: COLORS.textSecondary, fontSize: FONTS.sizes.xs, marginTop: 2 },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: SPACING.lg, paddingTop: 60 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { color: COLORS.textSecondary, fontSize: FONTS.sizes.md },
  name: { fontSize: FONTS.sizes.xxl, fontWeight: '900', color: COLORS.text },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { color: COLORS.text, fontWeight: '900', fontSize: FONTS.sizes.lg },
  campusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    marginTop: SPACING.sm,
  },
  campusText: { fontWeight: '700', fontSize: FONTS.sizes.sm },
  rankCard: {
    marginHorizontal: SPACING.lg,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rankCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  rankCardTitle: { color: COLORS.text, fontWeight: '900', fontSize: FONTS.sizes.lg },
  statsRow: { flexDirection: 'row', marginBottom: SPACING.md },
  wlRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  wlItem: { alignItems: 'center' },
  wlValue: { fontSize: FONTS.sizes.xl, fontWeight: '900', color: COLORS.text },
  wlLabel: { color: COLORS.textSecondary, fontSize: FONTS.sizes.xs, marginTop: 2 },
  wlDivider: { width: 1, backgroundColor: COLORS.border },
  battleSection: { margin: SPACING.lg },
  battleCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.primary + '44',
  },
  battleTitle: { fontSize: FONTS.sizes.xl, fontWeight: '900', color: COLORS.text, marginBottom: SPACING.sm },
  battleDesc: { color: COLORS.textSecondary, fontSize: FONTS.sizes.md, lineHeight: 22, marginBottom: SPACING.lg },
  battleBtn: {},
  playedTodayCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.success + '44',
  },
  playedTodayIcon: { fontSize: 40, marginBottom: SPACING.sm },
  playedTodayTitle: { fontSize: FONTS.sizes.xl, fontWeight: '900', color: COLORS.success, marginBottom: SPACING.sm },
  playedTodayText: { color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22 },
  historyLink: { marginTop: SPACING.md },
  historyLinkText: { color: COLORS.primaryLight, fontWeight: '700' },
  section: { paddingHorizontal: SPACING.lg, marginBottom: SPACING.lg },
  sectionTitle: { fontSize: FONTS.sizes.lg, fontWeight: '900', color: COLORS.text, marginBottom: SPACING.md },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  rivalrySubtitle: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, marginBottom: SPACING.md },
  rivalryHint: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.warning + '44',
  },
  rivalryText: { color: COLORS.text, fontSize: FONTS.sizes.md, lineHeight: 22 },
});
