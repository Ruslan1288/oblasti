export const DarkColors = {
  bg:               '#0F172A',
  surface:          '#1E293B',
  surfaceElevated:  '#334155',
  surfaceBorder:    '#334155',

  blue:             '#3B82F6',
  blueDim:          '#1E3A5F',
  blueMuted:        '#60A5FA',

  yellow:           '#EAB308',
  yellowDim:        '#422006',

  danger:           '#EF4444',
  dangerDim:        '#450A0A',
  dangerBorder:     '#7F1D1D',

  safe:             '#22C55E',
  safeDim:          '#052E16',
  safeBorder:       '#14532D',

  warning:          '#F59E0B',
  warningDim:       '#431407',
  warningBorder:    '#78350F',

  textPrimary:      '#F8FAFC',
  textSecondary:    '#CBD5E1',
  textMuted:        '#94A3B8',
  textOnBlue:       '#FFFFFF',
  textOnYellow:     '#1C1917',

  tabBg:            '#1E293B',
  tabBorder:        '#334155',
  tabActive:        '#3B82F6',
  tabInactive:      '#64748B',

  separator:        '#1E293B',
  inputBg:          '#1E293B',
  inputBorder:      '#475569',
  overlay:          'rgba(0,0,0,0.6)',
} as const;

export const LightColors = {
  bg:               '#F5F7FA',
  surface:          '#FFFFFF',
  surfaceElevated:  '#FFFFFF',
  surfaceBorder:    '#E4E7EC',

  blue:             '#2563EB',
  blueDim:          '#EFF6FF',
  blueMuted:        '#93C5FD',

  yellow:           '#CA8A04',
  yellowDim:        '#FEFCE8',

  danger:           '#DC2626',
  dangerDim:        '#FEF2F2',
  dangerBorder:     '#FECACA',

  safe:             '#16A34A',
  safeDim:          '#F0FDF4',
  safeBorder:       '#BBF7D0',

  warning:          '#D97706',
  warningDim:       '#FFFBEB',
  warningBorder:    '#FDE68A',

  textPrimary:      '#111827',
  textSecondary:    '#374151',
  textMuted:        '#6B7280',
  textOnBlue:       '#FFFFFF',
  textOnYellow:     '#1C1917',

  tabBg:            '#FFFFFF',
  tabBorder:        '#E4E7EC',
  tabActive:        '#2563EB',
  tabInactive:      '#9CA3AF',

  separator:        '#F3F4F6',
  inputBg:          '#F9FAFB',
  inputBorder:      '#D1D5DB',
  overlay:          'rgba(0,0,0,0.4)',
} as const;

export type ThemeColors = {
  bg: string; surface: string; surfaceElevated: string; surfaceBorder: string;
  blue: string; blueDim: string; blueMuted: string;
  yellow: string; yellowDim: string;
  danger: string; dangerDim: string; dangerBorder: string;
  safe: string; safeDim: string; safeBorder: string;
  warning: string; warningDim: string; warningBorder: string;
  textPrimary: string; textSecondary: string; textMuted: string; textOnBlue: string; textOnYellow: string;
  tabBg: string; tabBorder: string; tabActive: string; tabInactive: string;
  separator: string; inputBg: string; inputBorder: string; overlay: string;
};
export type Theme = 'dark' | 'light';

// Default export for backwards compatibility — replaced by useTheme()
export const Colors = DarkColors;
