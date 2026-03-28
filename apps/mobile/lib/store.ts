import { create } from 'zustand';
import type { Theme } from '@/constants/colors';

export interface AlarmHistoryEntry {
  timestamp: Date;
  activeRegions: string[]; // oblast_name list
}

export interface UserPreferences {
  district: string;
  outageGroup: string;
  address: string;
  notifyAlarm: boolean;
  notifyCurfew: boolean;
  notifyOutage: boolean;
  fcmToken: string | null;
  theme: Theme;
  outageSource: 'oblast' | 'city';
  // Empty array = watch ALL oblasts; non-empty = only these oblast IDs
  watchedOblasts: string[];
}

interface AppState {
  prefs: UserPreferences;
  setDistrict: (district: string) => void;
  setOutageGroup: (group: string) => void;
  setAddress: (address: string) => void;
  setNotifyAlarm: (v: boolean) => void;
  setNotifyCurfew: (v: boolean) => void;
  setNotifyOutage: (v: boolean) => void;
  setFcmToken: (token: string | null) => void;
  setTheme: (theme: Theme) => void;
  setOutageSource: (source: 'oblast' | 'city') => void;
  setWatchedOblasts: (oblasts: string[]) => void;
  alarmHistory: AlarmHistoryEntry[];
  pushAlarmHistory: (entry: AlarmHistoryEntry) => void;
}

export const useAppStore = create<AppState>((set) => ({
  prefs: {
    district: '',
    outageGroup: '',
    address: '',
    notifyAlarm: true,
    notifyCurfew: true,
    notifyOutage: true,
    fcmToken: null,
    theme: 'light',
    outageSource: 'oblast',
    watchedOblasts: [], // empty = all
  },
  setDistrict: (district) =>
    set((s) => ({ prefs: { ...s.prefs, district } })),
  setOutageGroup: (outageGroup) =>
    set((s) => ({ prefs: { ...s.prefs, outageGroup } })),
  setAddress: (address) =>
    set((s) => ({ prefs: { ...s.prefs, address } })),
  setNotifyAlarm: (notifyAlarm) =>
    set((s) => ({ prefs: { ...s.prefs, notifyAlarm } })),
  setNotifyCurfew: (notifyCurfew) =>
    set((s) => ({ prefs: { ...s.prefs, notifyCurfew } })),
  setNotifyOutage: (notifyOutage) =>
    set((s) => ({ prefs: { ...s.prefs, notifyOutage } })),
  setFcmToken: (fcmToken) =>
    set((s) => ({ prefs: { ...s.prefs, fcmToken } })),
  setTheme: (theme) =>
    set((s) => ({ prefs: { ...s.prefs, theme } })),
  setOutageSource: (outageSource) =>
    set((s) => ({ prefs: { ...s.prefs, outageSource } })),
  setWatchedOblasts: (watchedOblasts) =>
    set((s) => ({ prefs: { ...s.prefs, watchedOblasts } })),
  alarmHistory: [],
  pushAlarmHistory: (entry) =>
    set((s) => ({ alarmHistory: [entry, ...s.alarmHistory].slice(0, 50) })),
}));

export const KYIV_OBLAST_DISTRICTS = [
  'Бориспільський',
  'Броварський',
  'Бучанський',
  'Вишгородський',
  'Білоцерківський',
  'Обухівський',
  'Фастівський',
  'Переяславський',
  'Богуславський',
  'Кагарлицький',
  'Миронівський',
  'Рокитнянський',
  'Тетіївський',
  'Ставищенський',
  'Сквирський',
  'Попільнянський',
  'Маньківський',
  'Звенигородський',
  'Уманський',
  'Христинівський',
  'Монастирищенський',
  'Жашківський',
  'Золотоніський',
  'Черкаський',
  'Чигиринський',
  'Корсунь-Шевченківський',
  'Смілянський',
  'Шполянський',
] as const;
