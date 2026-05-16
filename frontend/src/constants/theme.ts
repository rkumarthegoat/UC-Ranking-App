export const COLORS = {
  background: '#0A0A1A',
  surface: '#12122A',
  surfaceLight: '#1E1E3A',
  border: '#2A2A4A',

  primary: '#6C63FF',
  primaryLight: '#8B85FF',
  primaryDark: '#4A44CC',

  accent: '#FF6B9D',
  accentLight: '#FF8FB3',

  success: '#00D4A3',
  successDark: '#00A37E',
  warning: '#FFB347',
  error: '#FF4757',
  errorDark: '#CC2F3E',

  gold: '#FFD700',
  silver: '#C0C0C0',
  bronze: '#CD7F32',
  diamond: '#00BFFF',
  elite: '#FF6B9D',

  text: '#FFFFFF',
  textSecondary: '#9999BB',
  textMuted: '#555580',

  optionA: '#E74C3C',
  optionB: '#3498DB',
  optionC: '#F39C12',
  optionD: '#27AE60',

  campusColors: {
    UCLA: '#2774AE',
    UCSD: '#00629B',
    UCB: '#003262',
    UCSB: '#003660',
    UCI: '#255799',
    UCD: '#002855',
    UCSC: '#003C6C',
    UCR: '#002147',
    UCM: '#004990',
  },
};

export const FONTS = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
  sizes: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 18,
    xl: 22,
    xxl: 28,
    xxxl: 36,
  },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 20,
  xl: 28,
  full: 999,
};

export const TIER_COLORS: Record<string, string> = {
  BRONZE: COLORS.bronze,
  SILVER: COLORS.silver,
  GOLD: COLORS.gold,
  DIAMOND: COLORS.diamond,
  ELITE: COLORS.elite,
};

export const TIER_LABELS: Record<string, string> = {
  BRONZE: 'Bronze',
  SILVER: 'Silver',
  GOLD: 'Gold',
  DIAMOND: 'Diamond',
  ELITE: 'Elite',
};
