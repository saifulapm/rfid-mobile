/**
 * Design System - Central source of truth for all design tokens
 * Use this instead of hardcoded values throughout the app
 */

export const COLORS = {
  // Primary Brand Colors
  primary: {
    50: '#ECFEFF',
    100: '#CFFAFE',
    200: '#A5F3FC',
    300: '#67E8F9',
    400: '#22D3EE',
    500: '#06B6D4', // Main brand color - Gorgeous Cyan/Teal
    600: '#0891B2',
    700: '#0E7490',
    800: '#155E75',
    900: '#164E63',
  },

  // Semantic Colors
  success: {
    light: '#E8F5E9',
    main: '#10B981',
    dark: '#059669',
    text: '#065F46',
  },
  warning: {
    light: '#FFF3CD',
    main: '#F59E0B',
    dark: '#D97706',
    text: '#92400E',
  },
  error: {
    light: '#FEE2E2',
    main: '#EF4444',
    dark: '#DC2626',
    text: '#991B1B',
  },
  info: {
    light: '#E0F2FE',
    main: '#0EA5E9',
    dark: '#0284C7',
    text: '#075985',
  },

  // Severity Colors (for alerts/notifications)
  severity: {
    critical: '#FF3B30',
    high: '#FF9500',
    medium: '#FFCC00',
    low: '#007AFF',
  },

  // Grayscale
  gray: {
    50: '#F9FAFB',
    100: '#F3F4F6',
    200: '#E5E7EB',
    300: '#D1D5DB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    700: '#374151',
    800: '#1F2937',
    900: '#111827',
  },

  // App Specific
  background: '#F8F9FA',
  surface: '#FFFFFF',
  border: '#E5E7EB',
  text: {
    primary: '#1A1A1A',
    secondary: '#666666',
    tertiary: '#999999',
    disabled: '#CCCCCC',
  },

  // Status Colors
  status: {
    active: '#10B981',
    inactive: '#6B7280',
    warning: '#F59E0B',
    error: '#EF4444',
    locked: '#EF4444',
    maintenance: '#F59E0B',
    retired: '#6B7280',
  },

  // Priority Colors
  priority: {
    low: '#0EA5E9',
    medium: '#F59E0B',
    high: '#FF9500',
    urgent: '#EF4444',
  },
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const;

export const TYPOGRAPHY = {
  fontSize: {
    xs: 10,
    sm: 12,
    base: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 28,
    huge: 32,
    display: 40,
  },
  fontWeight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
} as const;

export const BORDER_RADIUS = {
  none: 0,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
} as const;

export const SHADOWS = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
} as const;

export const LAYOUT = {
  screenPadding: SPACING.xl,
  cardPadding: SPACING.lg,
  headerHeight: 56,
  tabBarHeight: 60,
  buttonHeight: {
    sm: 36,
    md: 44,
    lg: 52,
  },
  iconSize: {
    xs: 16,
    sm: 20,
    md: 24,
    lg: 32,
    xl: 40,
  },
} as const;

export const ANIMATION = {
  duration: {
    fast: 150,
    normal: 250,
    slow: 350,
  },
  easing: {
    easeIn: 'ease-in',
    easeOut: 'ease-out',
    easeInOut: 'ease-in-out',
  },
} as const;

// Helper function to get color with opacity
export const withOpacity = (color: string, opacity: number): string => {
  return `${color}${Math.round(opacity * 255).toString(16).padStart(2, '0')}`;
};

// Common component styles
export const COMMON_STYLES = {
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.md,
  },
  badge: {
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  button: {
    primary: {
      backgroundColor: COLORS.primary[500],
      borderRadius: BORDER_RADIUS.md,
      paddingHorizontal: SPACING.xl,
      paddingVertical: SPACING.md,
    },
    secondary: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: COLORS.primary[500],
      borderRadius: BORDER_RADIUS.md,
      paddingHorizontal: SPACING.xl,
      paddingVertical: SPACING.md,
    },
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    fontSize: TYPOGRAPHY.fontSize.base,
    color: COLORS.text.primary,
  },
} as const;
