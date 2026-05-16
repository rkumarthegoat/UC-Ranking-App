import React from 'react';
import {
  TouchableOpacity, Text, ActivityIndicator,
  StyleSheet, ViewStyle, TextStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS, RADIUS, SPACING } from '../../constants/theme';

interface Props {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'accent' | 'danger' | 'outline';
  style?: ViewStyle;
  textStyle?: TextStyle;
  size?: 'sm' | 'md' | 'lg';
}

const GRADIENTS = {
  primary: [COLORS.primary, COLORS.primaryDark] as [string, string],
  accent: [COLORS.accent, '#CC3366'] as [string, string],
  danger: [COLORS.error, COLORS.errorDark] as [string, string],
  outline: ['transparent', 'transparent'] as [string, string],
};

export function GradientButton({
  title, onPress, loading, disabled, variant = 'primary', style, textStyle, size = 'md',
}: Props) {
  const heights = { sm: 42, md: 52, lg: 60 };
  const fontSizes = { sm: FONTS.sizes.sm, md: FONTS.sizes.md, lg: FONTS.sizes.lg };
  const isOutline = variant === 'outline';

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      style={[styles.wrapper, style, (disabled || loading) && styles.disabled]}
    >
      <LinearGradient
        colors={GRADIENTS[variant]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[
          styles.gradient,
          { height: heights[size] },
          isOutline && styles.outlineBorder,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={COLORS.text} size="small" />
        ) : (
          <Text style={[styles.text, { fontSize: fontSizes[size] }, textStyle]}>
            {title}
          </Text>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: { borderRadius: RADIUS.md, overflow: 'hidden' },
  gradient: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  outlineBorder: {
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  text: {
    color: COLORS.text,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  disabled: { opacity: 0.5 },
});
