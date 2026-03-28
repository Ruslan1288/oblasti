import { DarkColors, LightColors, type ThemeColors } from '@/constants/colors';
import { useAppStore } from '@/lib/store';

export function useTheme(): ThemeColors {
  const theme = useAppStore((s) => s.prefs.theme);
  return theme === 'light' ? LightColors : DarkColors;
}
