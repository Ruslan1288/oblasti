export const DarkColors = {
  bg: '#0D1117',
  surface: '#161B22',
  surfaceElevated: '#1C2128',
  surfaceBorder: '#21262D',

  blue: '#1F6FEB',
  blueDim: '#0D2B5E',
  blueMuted: '#388BFD',

  yellow: '#F4C430',
  yellowDim: '#2C2000',

  danger: '#DA3633',
  dangerDim: '#3D0F0F',
  dangerBorder: '#6B1D1D',
  safe: '#238636',
  safeDim: '#0C2D16',
  safeBorder: '#1A7F37',
  warning: '#D29922',
  warningDim: '#2C1F00',

  textPrimary: '#E6EDF3',
  textSecondary: '#8B949E',
  textMuted: '#484F58',
  textOnBlue: '#FFFFFF',
  textOnYellow: '#0D1117',

  tabBg: '#0D1117',
  tabBorder: '#21262D',
  tabActive: '#388BFD',
  tabInactive: '#484F58',

  separator: '#21262D',
  inputBg: '#0D1117',
  inputBorder: '#30363D',
  overlay: 'rgba(13, 17, 23, 0.88)',
} as const;

export const LightColors = {
  bg: '#F6F8FA',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceBorder: '#D0D7DE',

  blue: '#0969DA',
  blueDim: '#DDF4FF',
  blueMuted: '#218BFF',

  yellow: '#BF8700',
  yellowDim: '#FFF8C5',

  danger: '#CF222E',
  dangerDim: '#FFEBE9',
  dangerBorder: '#FF8182',
  safe: '#1A7F37',
  safeDim: '#DAFBE1',
  safeBorder: '#4AC26B',
  warning: '#9A6700',
  warningDim: '#FFF8C5',

  textPrimary: '#1F2328',
  textSecondary: '#656D76',
  textMuted: '#A0AAB4',
  textOnBlue: '#FFFFFF',
  textOnYellow: '#1F2328',

  tabBg: '#FFFFFF',
  tabBorder: '#D0D7DE',
  tabActive: '#0969DA',
  tabInactive: '#A0AAB4',

  separator: '#D0D7DE',
  inputBg: '#F6F8FA',
  inputBorder: '#D0D7DE',
  overlay: 'rgba(246, 248, 250, 0.92)',
} as const;

export type ThemeColors = {
  bg: string; surface: string; surfaceElevated: string; surfaceBorder: string;
  blue: string; blueDim: string; blueMuted: string;
  yellow: string; yellowDim: string;
  danger: string; dangerDim: string; dangerBorder: string;
  safe: string; safeDim: string; safeBorder: string;
  warning: string; warningDim: string;
  textPrimary: string; textSecondary: string; textMuted: string; textOnBlue: string; textOnYellow: string;
  tabBg: string; tabBorder: string; tabActive: string; tabInactive: string;
  separator: string; inputBg: string; inputBorder: string; overlay: string;
};
export type Theme = 'dark' | 'light';

// Default export for backwards compatibility — replaced by useTheme()
export const Colors = DarkColors;
