import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl, Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppSelector } from '../hooks/useAppDispatch';
import { RankBadge } from '../components/common/RankBadge';
import { COLORS, FONTS, SPACING, RADIUS, TIER_COLORS } from '../constants/theme';
import { API_BASE_URL, UC_CAMPUSES } from '../constants/api';

type Tab = 'global' | 'campus' | 'major' | 'campusStandings';

interface LeaderUser {
  id: string;
  displayName: string;
  photoUrl?: string;
  campus: string;
  major: string;
  rankTier: string;
  rankPoints: number;
  wins: number;
  totalGamesPlayed: number;
}

export default function LeaderboardScreen() {
  const { user, firebaseToken } = useAppSelector(s => s.auth);
  const [tab, setTab] = useState<Tab>('global');
  const [data, setData] = useState<LeaderUser[]>([]);
  const [campusStandings, setCampusStandings] = useState<any[]>([]);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetchData(); }, [tab]);

  async function fetchData() {
    if (!firebaseToken) return;
    setLoading(true);
    const headers = { Authorization: `Bearer ${firebaseToken}` };

    try {
      if (tab === 'global') {
        const res = await fetch(`${API_BASE_URL}/leaderboard/global?limit=50`, { headers });
        const json = await res.json();
        setData(json.users || []);
        setMyRank(json.myRank);
      } else if (tab === 'campus' && user?.campus) {
        const res = await fetch(`${API_BASE_URL}/leaderboard/campus/${user.campus}`, { headers });
        const json = await res.json();
        setData(json.users || []);
      } else if (tab === 'major' && user?.majorCategory) {
        const res = await fetch(`${API_BASE_URL}/leaderboard/major/${encodeURIComponent(user.majorCategory)}`, { headers });
        const json = await res.json();
        setData(json.users || []);
      } else if (tab === 'campusStandings') {
        const res = await fetch(`${API_BASE_URL}/leaderboard/campus-standings`, { headers });
        const json = await res.json();
        setCampusStandings(json.campuses || []);
      }
    } catch {}
    setLoading(false);
  }

  const tabs: { key: Tab; label: string; icon: string }[] = [
    { key: 'global', label: 'Global', icon: '🌍' },
    { key: 'campus', label: user?.campus || 'Campus', icon: '🏛' },
    { key: 'major', label: 'Major', icon: '📚' },
    { key: 'campusStandings', label: 'UC War', icon: '⚔️' },
  ];

  const renderUser = ({ item, index }: { item: LeaderUser; index: number }) => {
    const isMe = item.id === user?.id;
    const rankEmoji = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`;
    const campusColor = UC_CAMPUSES.find(c => c.key === item.campus)?.color;

    return (
      <View style={[styles.userRow, isMe && styles.myRow]}>
        <Text style={styles.rankNum}>{rankEmoji}</Text>
        <View style={[styles.userAvatar, { borderColor: TIER_COLORS[item.rankTier] || COLORS.border }]}>
          {item.photoUrl ? (
            <Image source={{ uri: item.photoUrl }} style={styles.avatarImg} />
          ) : (
            <Text style={styles.avatarText}>{item.displayName[0]?.toUpperCase()}</Text>
          )}
        </View>
        <View style={styles.userInfo}>
          <View style={styles.userNameRow}>
            <Text style={[styles.userName, isMe && { color: COLORS.primaryLight }]}>
              {item.displayName}
              {isMe ? ' (you)' : ''}
            </Text>
            <RankBadge tier={item.rankTier} size="sm" />
          </View>
          <View style={styles.userMeta}>
            <Text style={[styles.campusTag, { color: campusColor }]}>{item.campus}</Text>
            <Text style={styles.majorTag}>· {item.major}</Text>
          </View>
        </View>
        <View style={styles.userPoints}>
          <Text style={styles.pointsVal}>{item.rankPoints.toLocaleString()}</Text>
          <Text style={styles.pointsLabel}>pts</Text>
        </View>
      </View>
    );
  };

  const renderCampusStanding = ({ item, index }: { item: any; index: number }) => {
    const campusColor = UC_CAMPUSES.find(c => c.key === item.campus)?.color || COLORS.primary;
    const rankEmoji = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`;

    return (
      <View style={[styles.campusRow, { borderColor: campusColor + '55' }]}>
        <Text style={styles.campusRankNum}>{rankEmoji}</Text>
        <View style={[styles.campusColorDot, { backgroundColor: campusColor }]} />
        <View style={styles.campusInfo}>
          <Text style={styles.campusName}>{item.campus}</Text>
          <Text style={styles.campusStudents}>{item.totalStudents} students · {item.totalWins} wins</Text>
        </View>
        <View style={styles.campusAvgBox}>
          <Text style={styles.campusAvgVal}>{item.averageRankPoints}</Text>
          <Text style={styles.campusAvgLabel}>avg pts</Text>
        </View>
      </View>
    );
  };

  return (
    <LinearGradient colors={['#0A0A1A', '#12122A']} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🏆 Leaderboard</Text>
        {myRank && tab === 'global' && (
          <Text style={styles.myRankText}>You're ranked #{myRank} globally</Text>
        )}
      </View>

      <View style={styles.tabRow}>
        {tabs.map(t => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tab, tab === t.key && styles.activeTab]}
            onPress={() => setTab(t.key)}
          >
            <Text style={styles.tabIcon}>{t.icon}</Text>
            <Text style={[styles.tabText, tab === t.key && styles.activeTabText]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 60 }} />
      ) : tab === 'campusStandings' ? (
        <FlatList
          data={campusStandings}
          keyExtractor={item => item.campus}
          renderItem={renderCampusStanding}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchData} tintColor={COLORS.primary} />}
          ListEmptyComponent={<EmptyState text="No campus data yet." />}
        />
      ) : (
        <FlatList
          data={data}
          keyExtractor={item => item.id}
          renderItem={renderUser}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchData} tintColor={COLORS.primary} />}
          ListEmptyComponent={<EmptyState text="No players ranked yet." />}
        />
      )}
    </LinearGradient>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <View style={emptyStyles.container}>
      <Text style={emptyStyles.text}>{text}</Text>
    </View>
  );
}

const emptyStyles = StyleSheet.create({
  container: { alignItems: 'center', paddingTop: 80 },
  text: { color: COLORS.textMuted, fontSize: FONTS.sizes.md },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: SPACING.lg, paddingTop: 60, paddingBottom: SPACING.md },
  title: { fontSize: FONTS.sizes.xxl, fontWeight: '900', color: COLORS.text },
  myRankText: { color: COLORS.primaryLight, fontSize: FONTS.sizes.sm, marginTop: 4, fontWeight: '700' },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    gap: SPACING.xs,
    marginBottom: SPACING.md,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  activeTab: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  tabIcon: { fontSize: 16 },
  tabText: { color: COLORS.textSecondary, fontSize: FONTS.sizes.xs, fontWeight: '700', marginTop: 2 },
  activeTabText: { color: COLORS.text },
  list: { paddingHorizontal: SPACING.md, paddingBottom: 100 },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  myRow: { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '11' },
  rankNum: { width: 32, textAlign: 'center', fontSize: FONTS.sizes.md, color: COLORS.textSecondary },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { color: COLORS.text, fontWeight: '900', fontSize: FONTS.sizes.md },
  userInfo: { flex: 1 },
  userNameRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  userName: { color: COLORS.text, fontWeight: '700', fontSize: FONTS.sizes.sm, flexShrink: 1 },
  userMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  campusTag: { fontSize: FONTS.sizes.xs, fontWeight: '700' },
  majorTag: { color: COLORS.textMuted, fontSize: FONTS.sizes.xs, marginLeft: 2 },
  userPoints: { alignItems: 'flex-end' },
  pointsVal: { color: COLORS.text, fontWeight: '900', fontSize: FONTS.sizes.md },
  pointsLabel: { color: COLORS.textSecondary, fontSize: FONTS.sizes.xs },
  campusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    gap: SPACING.sm,
  },
  campusRankNum: { fontSize: FONTS.sizes.lg, width: 32, textAlign: 'center' },
  campusColorDot: { width: 12, height: 12, borderRadius: 6 },
  campusInfo: { flex: 1 },
  campusName: { color: COLORS.text, fontWeight: '900', fontSize: FONTS.sizes.lg },
  campusStudents: { color: COLORS.textSecondary, fontSize: FONTS.sizes.xs, marginTop: 2 },
  campusAvgBox: { alignItems: 'flex-end' },
  campusAvgVal: { color: COLORS.text, fontWeight: '900', fontSize: FONTS.sizes.lg },
  campusAvgLabel: { color: COLORS.textSecondary, fontSize: FONTS.sizes.xs },
});
