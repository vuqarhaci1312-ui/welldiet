export const Colors = {
  // Primary palette
  primary: '#C5E84D',
  primaryDark: '#A8CC2A',
  primaryLight: '#E8F5E9',
  
  // UI colors
  button: '#1A2B3B',
  buttonSecondary: '#374151',
  background: '#FAFBFC',
  card: '#FFFFFF',
  cardAlt: '#F8FAFC',
  cardGlass: 'rgba(255,255,255,0.85)',
  
  // Text
  text: '#111827',
  textSecondary: '#6B7280',
  textLight: '#9CA3AF',
  textMuted: '#D1D5DB',
  
  // Borders & dividers
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  divider: '#F0F0F0',
  
  // Status colors
  success: '#10B981',
  successLight: '#D1FAE5',
  error: '#EF4444',
  errorLight: '#FEE2E2',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  info: '#3B82F6',
  infoLight: '#DBEAFE',
  
  // Feature colors
  water: '#3B82F6',
  waterLight: '#EFF6FF',
  coral: '#FF6B6B',
  gold: '#F59E0B',
  purple: '#8B5CF6',
  purpleLight: '#EDE9FE',
  pink: '#EC4899',
  teal: '#14B8A6',
  
  // Gradients (tuples for expo-linear-gradient `colors`)
  gradientPrimary: ['#C5E84D', '#A8CC2A'] as const,
  gradientSuccess: ['#10B981', '#059669'] as const,
  gradientBlue: ['#3B82F6', '#2563EB'] as const,
  gradientPurple: ['#8B5CF6', '#7C3AED'] as const,
  gradientOrange: ['#F59E0B', '#D97706'] as const,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const Radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  pill: 9999,
};

export const Typography = {
  h1: {
    fontSize: 32,
    fontWeight: '800' as const,
    letterSpacing: -0.5,
  },
  h2: {
    fontSize: 24,
    fontWeight: '700' as const,
    letterSpacing: -0.3,
  },
  h3: {
    fontSize: 20,
    fontWeight: '600' as const,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 24,
  },
  bodySmall: {
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500' as const,
  },
  label: {
    fontSize: 13,
    fontWeight: '600' as const,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
};

export const Shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  xs: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  }),
};

// Animation configs
export const AnimationConfig = {
  spring: {
    damping: 15,
    stiffness: 150,
    mass: 0.8,
  },
  springFast: {
    damping: 20,
    stiffness: 300,
    mass: 0.5,
  },
  timing: {
    duration: 300,
  },
  timingFast: {
    duration: 150,
  },
};
