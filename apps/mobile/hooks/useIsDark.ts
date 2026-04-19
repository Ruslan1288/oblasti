import { useAppStore } from '@/lib/store';

export function useIsDark(): boolean {
  return useAppStore((s) => s.prefs.theme === 'dark');
}
