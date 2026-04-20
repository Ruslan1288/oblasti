export const DarkColors = {
  bg: '#0A0A0A', // near-black, no blue tint
  surface: '#1C1C1E', // iOS dark surface
  surfaceElevated: '#2C2C2E', // elevated card
  surfaceBorder: '#3A3A3C', // neutral grey border

  blue: '#3B82F6',
  blueDim: '#1A2840',
  blueMuted: '#60A5FA',

  yellow: '#EAB308',
  yellowDim: '#2D2000',

  danger: '#FF453A', // iOS red
  dangerDim: '#2D0F0D',
  dangerBorder: '#5C1A17',

  safe: '#32D74B', // iOS green
  safeDim: '#0D2B14',
  safeBorder: '#1A5C2A',

  warning: '#FF9F0A', // iOS orange/amber
  warningDim: '#2D1A00',
  warningBorder: '#5C3500',

  textPrimary: '#F2F2F7', // iOS label
  textSecondary: '#AEAEB2', // iOS secondaryLabel
  textMuted: '#636366', // iOS tertiaryLabel
  textOnBlue: '#FFFFFF',
  textOnYellow: '#1C1917',

  tabBg: '#1C1C1E',
  tabBorder: '#3A3A3C',
  tabActive: '#3B82F6',
  tabInactive: '#636366',

  switchTrack: '#636366', // visible grey for off-state switch

  separator: '#2C2C2E',
  inputBg: '#1C1C1E',
  inputBorder: '#3A3A3C',
  overlay: 'rgba(0,0,0,0.75)',
  overlayLight: 'rgba(0,0,0,0.25)',

  ultraThin: 'rgba(28,28,30,0.55)',
  thinMat: 'rgba(28,28,30,0.72)',
  regularMat: 'rgba(28,28,30,0.85)',
  feather: 'rgba(10,10,10,0.18)',
  tabBarBorder: 'rgba(255,255,255,0.1)',
  glassWhite: 'rgba(255,255,255,0.25)',

  alarmOverlay: 'rgba(255,69,58,0.10)',
  safeOverlay: 'rgba(50,215,75,0.07)',
} as const;

export const LightColors = {
  bg: '#F5F7FA',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceBorder: '#E4E7EC',

  blue: '#2563EB',
  blueDim: '#EFF6FF',
  blueMuted: '#93C5FD',

  yellow: '#CA8A04',
  yellowDim: '#FEFCE8',

  danger: '#DC2626',
  dangerDim: '#FEF2F2',
  dangerBorder: '#FECACA',

  safe: '#16A34A',
  safeDim: '#F0FDF4',
  safeBorder: '#BBF7D0',

  warning: '#D97706',
  warningDim: '#FFFBEB',
  warningBorder: '#FDE68A',

  textPrimary: '#111827',
  textSecondary: '#374151',
  textMuted: '#6B7280',
  textOnBlue: '#FFFFFF',
  textOnYellow: '#1C1917',

  tabBg: '#FFFFFF',
  tabBorder: '#E4E7EC',
  tabActive: '#2563EB',
  tabInactive: '#9CA3AF',

  switchTrack: '#C7C7CC', // visible grey for off-state switch (iOS standard)

  separator: '#F3F4F6',
  inputBg: '#F9FAFB',
  inputBorder: '#D1D5DB',
  overlay: 'rgba(0,0,0,0.4)',
  overlayLight: 'rgba(0,0,0,0.25)',

  ultraThin: 'rgba(242,242,247,0.55)',
  thinMat: 'rgba(255,255,255,0.72)',
  regularMat: 'rgba(255,255,255,0.85)',
  feather: 'rgba(242,242,247,0.18)',
  tabBarBorder: 'rgba(0,0,0,0.1)',
  glassWhite: 'rgba(255,255,255,0.25)',

  alarmOverlay: 'rgba(255,69,58,0.10)',
  safeOverlay: 'rgba(50,215,75,0.07)',
} as const;

export type ThemeColors = {
  bg: string;
  surface: string;
  surfaceElevated: string;
  surfaceBorder: string;
  blue: string;
  blueDim: string;
  blueMuted: string;
  yellow: string;
  yellowDim: string;
  danger: string;
  dangerDim: string;
  dangerBorder: string;
  safe: string;
  safeDim: string;
  safeBorder: string;
  warning: string;
  warningDim: string;
  warningBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textOnBlue: string;
  textOnYellow: string;
  tabBg: string;
  tabBorder: string;
  tabActive: string;
  tabInactive: string;
  switchTrack: string;
  separator: string;
  inputBg: string;
  inputBorder: string;
  overlay: string;
  overlayLight: string;
  ultraThin: string;
  thinMat: string;
  regularMat: string;
  feather: string;
  tabBarBorder: string;
  glassWhite: string;
  alarmOverlay: string;
  safeOverlay: string;
};
export type Theme = 'dark' | 'light';

// Default export for backwards compatibility — replaced by useTheme()
export const Colors = DarkColors;
