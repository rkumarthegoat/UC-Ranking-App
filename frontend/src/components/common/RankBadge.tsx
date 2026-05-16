import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TIER_COLORS, TIER_LABELS, FONTS, SPACING, RADIUS } from '../../constants/theme';

interface Props {
  tier: string;
  points?: number;
  size?: 'sm' | 'md' | 'lg';
  showPoints?: boolean;
}

const TIER_ICONS: Record<string, string> = {
  BRONZE: '🥉',
  SILVER: '🥈',
  GOLD: '🥇',
  DIAMOND: '💎',
  ELITE: '👑',
};

export function RankBadge({ tier, points, size = 'md', showPoints }: Props) {
  const color = TIER_COLORS[tier] || '#888';
  const sizes = { sm: 11, md: 13, lg: 16 };
  const paddings = { sm: SPACING.xs, md: SPACING.sm, lg: SPACING.md };

  return (
    <View style={[styles.container, { borderColor: color, paddingHorizontal: paddings[size] }]}>
      <Text style={[styles.icon, { fontSize: sizes[size] + 2 }]}>{TIER_ICONS[tier]}</Text>
      <Text style={[styles.label, { color, fontSize: sizes[size] }]}>
        {TIER_LABELS[tier] || tier}
      </Text>
      {showPoints && points !== undefined && (
        <Text style={[styles.points, { fontSize: sizes[size] - 1 }]}>
          {' '}· {points.toLocaleString()} pts
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: RADIUS.full,
    paddingVertical: 3,
    gap: 4,
    alignSelf: 'flex-start',
  },
  icon: {},
  label: { fontWeight: '700', letterSpacing: 0.3 },
  points: { color: '#9999BB' },
});
