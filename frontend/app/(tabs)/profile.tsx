import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAppDispatch, useAppSelector } from '../../src/hooks/useAppDispatch';
import { logout } from '../../src/store/slices/authSlice';
import { logOut } from '../../src/utils/firebase';
import { disconnectSocket } from '../../src/utils/socket';
import { RankBadge } from '../../src/components/common/RankBadge';
import { GradientButton } from '../../src/components/common/GradientButton';
import { COLORS, FONTS, SPACING, RADIUS, TIER_COLORS } from '../../src/constants/theme';
import { UC_CAMPUSES } from '../../src/constants/api';

export default function ProfileScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector(s => s.auth);

  if (!user) return null;

  const winRate = user.totalGamesPlayed > 0
    ? Math.round((user.wins / user.totalGamesPlayed) * 100)
    : 0;

  const tierColor = TIER_COLORS[user.rankTier] || COLORS.primary;
  const campusColor = UC_CAMPUSES.find(c => c.key === user.campus)?.color || COLORS.primary;

  const handleLogout = async () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await logOut();
              disconnectSocket();
              dispatch(logout());
              router.replace('/login');
            } catch {
              Alert.alert('Error', 'Failed to log out. Please try again.');
            }
          },
        },
      ]
    );
  };

  return (
    <LinearGradient colors={['#0A0A1A', '#12122A']} style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={[tierColor + '44', tierColor + '11']}
          style={styles.profileHeader}
        >
          <View style={[styles.avatar, { borderColor: tierColor }]}>
            {user.photoUrl ? (
              <Image source={{ uri: user.photoUrl }} style={styles.avatarImg} />
            ) : (
              <Text style={styles.avatarText}>{user.displayName[0]?.toUpperCase()}</Text>
            )}
          </View>

          <Text style={styles.displayName}>{user.displayName}</Text>
          <Text style={styles.email}>{user.email}</Text>

          <View style={styles.badgesRow}>
            <RankBadge tier={user.rankTier} points={user.rankPoints} showPoints size="md" />
            <View style={[styles.campusBadge, { borderColor: campusColor, backgroundColor: campusColor + '22' }]}>
              <Text style={[styles.campusBadgeText, { color: campusColor }]}>🏛 {user.campus}</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.statsGrid}>
          <StatCard icon="🏆" label="Wins" value={user.wins.toString()} color={COLORS.success} />
          <StatCard icon="💀" label="Losses" value={user.losses.toString()} color={COLORS.error} />
          <StatCard icon="📊" label="Win Rate" value={`${winRate}%`} color={COLORS.primary} />
          <StatCard icon="🎮" label="Games" value={user.totalGamesPlayed.toString()} color={COLORS.warning} />
          <StatCard icon="🔥" label="Streak" value={user.currentStreak.toString()} color={COLORS.accent} />
          <StatCard icon="⭐" label="Best Streak" value={user.bestStreak.toString()} color={COLORS.gold} />
        </View>

        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>Academic Info</Text>
          <InfoRow icon="📚" label="Major" value={user.major} />
          <InfoRow icon="🗂" label="Category" value={user.majorCategory} />
          <InfoRow icon="🎓" label="Class of" value={user.graduationYear.toString()} />
          <InfoRow icon="✅" label="Verified" value={user.isVerified ? 'Verified Student' : 'Unverified'} />
        </View>

        <View style={styles.streakSection}>
          <Text style={styles.sectionTitle}>🔥 Daily Streak</Text>
          <View style={styles.streakBar}>
            {Array.from({ length: 7 }).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.streakDay,
                  i < user.currentStreak && { backgroundColor: COLORS.warning, borderColor: COLORS.warning },
                ]}
              >
                <Text style={styles.streakDayText}>{i < user.currentStreak ? '🔥' : '·'}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.streakCaption}>
            {user.currentStreak} day streak · Best: {user.bestStreak} days
          </Text>
        </View>

        <View style={styles.actions}>
          <GradientButton
            title="⚔️ Find Battle"
            onPress={() => router.push('/matchmaking')}
            style={styles.actionBtn}
            size="lg"
          />
          <GradientButton
            title="📜 Match History"
            onPress={() => {}}
            variant="outline"
            style={styles.actionBtn}
            size="md"
          />
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </LinearGradient>
  );
}

function StatCard({ icon, label, value, color }: {
  icon: string; label: string; value: string; color: string;
}) {
  return (
    <View style={[statStyles.card, { borderColor: color + '44' }]}>
      <Text style={statStyles.icon}>{icon}</Text>
      <Text style={[statStyles.value, { color }]}>{value}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

const statStyles = StyleSheet.create({
  card: {
    width: '30%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    margin: '1.5%',
  },
  icon: { fontSize: 22, marginBottom: SPACING.xs },
  value: { fontSize: FONTS.sizes.xl, fontWeight: '900' },
  label: { color: COLORS.textSecondary, fontSize: FONTS.sizes.xs, marginTop: 2 },
});

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={infoStyles.row}>
      <Text style={infoStyles.icon}>{icon}</Text>
      <Text style={infoStyles.label}>{label}</Text>
      <Text style={infoStyles.value}>{value}</Text>
    </View>
  );
}

const infoStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  icon: { fontSize: 18, marginRight: SPACING.sm, width: 28 },
  label: { flex: 1, color: COLORS.textSecondary, fontSize: FONTS.sizes.md },
  value: { color: COLORS.text, fontWeight: '700', fontSize: FONTS.sizes.md },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  profileHeader: {
    alignItems: 'center',
    padding: SPACING.xl,
    paddingTop: 70,
    paddingBottom: SPACING.xl,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { fontSize: 40, fontWeight: '900', color: COLORS.text },
  displayName: { fontSize: FONTS.sizes.xxl, fontWeight: '900', color: COLORS.text },
  email: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, marginTop: 4 },
  badgesRow: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md, flexWrap: 'wrap', justifyContent: 'center' },
  campusBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
  },
  campusBadgeText: { fontWeight: '700', fontSize: FONTS.sizes.sm },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: SPACING.md,
    justifyContent: 'center',
  },
  infoSection: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  streakSection: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.warning + '44',
  },
  streakBar: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  streakDay: {
    flex: 1,
    height: 48,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakDayText: { fontSize: 20 },
  streakCaption: { color: COLORS.textSecondary, fontSize: FONTS.sizes.sm, textAlign: 'center' },
  actions: { paddingHorizontal: SPACING.lg, gap: SPACING.md },
  actionBtn: {},
  logoutBtn: {
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.error,
    borderRadius: RADIUS.md,
  },
  logoutText: { color: COLORS.error, fontWeight: '700', fontSize: FONTS.sizes.md },
});
