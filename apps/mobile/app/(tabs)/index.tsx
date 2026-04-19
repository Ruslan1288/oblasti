import { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  RefreshControl,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { useLargeTitle } from '@/hooks/useLargeTitle';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSpringPress } from '@/hooks/useSpringPress';
import type { ThemeColors } from '@/constants/colors';
import { Space, Radius } from '@/constants/spacing';
import { fetchAlarms, fetchAlarmEvents, type RegionStatus, type AlarmEvent } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import { KYIV_OBLAST_UID } from '@/constants/api';
import { UKRAINE_OBLASTS } from '@/constants/ukraine-map';
import { WeatherWidget } from '@/components/WeatherWidget';
import { CurfewBanner } from '@/components/CurfewBanner';
import { WelcomeSheet } from '@/components/WelcomeSheet';
import { usePulse } from '@/hooks/usePulse';
import { useIsDark } from '@/hooks/useIsDark';
import { QueryError } from '@/components/QueryError';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatEventTime(isoStr: string): string {
  return new Date(isoStr).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
}

function isToday(isoStr: string): boolean {
  const d = new Date(isoStr),
    now = new Date();
  return (
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear()
  );
}

function isYesterday(isoStr: string): boolean {
  const d = new Date(isoStr),
    y = new Date();
  y.setDate(y.getDate() - 1);
  return (
    d.getDate() === y.getDate() &&
    d.getMonth() === y.getMonth() &&
    d.getFullYear() === y.getFullYear()
  );
}

function getDayLabel(isoStr: string): string {
  if (isToday(isoStr)) return 'Сьогодні';
  if (isYesterday(isoStr)) return 'Вчора';
  return new Date(isoStr).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
}

function getOblastLabel(watchedOblasts: string[]): string {
  const NONE = '__none__';
  if (watchedOblasts.length === 1 && watchedOblasts[0] === NONE) return 'Регіон не обрано';
  if (watchedOblasts.length === 0) return 'Всі регіони';
  if (watchedOblasts.length === 1) {
    const found = UKRAINE_OBLASTS.find((o) => o.id === watchedOblasts[0]);
    return found ? `${found.nameUk} область` : 'Невідомий регіон';
  }
  return `${watchedOblasts.length} регіони`;
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

function useAlarmDuration(startedAt: string | null | undefined, isActive: boolean): string {
  const format = useCallback((s: string) => {
    const diff = Math.floor((Date.now() - new Date(s).getTime()) / 1000);
    if (diff < 60) return 'менше хвилини';
    const h = Math.floor(diff / 3600),
      m = Math.floor((diff % 3600) / 60);
    return h > 0 ? `${h} год ${m} хв` : `${m} хв`;
  }, []);
  const [display, setDisplay] = useState('');
  useEffect(() => {
    if (!isActive || !startedAt) {
      setDisplay('');
      return;
    }
    setDisplay(format(startedAt));
    const id = setInterval(() => setDisplay(format(startedAt)), 30_000);
    return () => clearInterval(id);
  }, [startedAt, isActive, format]);
  return display;
}

// ─── AlarmCard ────────────────────────────────────────────────────────────────

function AlarmCard({
  status,
  loading,
  oblastLabel,
  C,
}: {
  status: RegionStatus | null;
  loading: boolean;
  oblastLabel: string;
  C: ThemeColors;
}) {
  const isActive = status?.is_active ?? false;
  const pulseOpacity = usePulse(isActive, 900);
  const duration = useAlarmDuration(status?.started_at, isActive);
  const { scale, onPressIn, onPressOut } = useSpringPress(0.98);
  const isDark = useIsDark();

  // Spring punch when alarm state changes
  const cardScale = useRef(new Animated.Value(1)).current;
  const prevActive = useRef(isActive);
  useEffect(() => {
    if (prevActive.current !== isActive) {
      prevActive.current = isActive;
      Animated.sequence([
        Animated.spring(cardScale, {
          toValue: 0.96,
          useNativeDriver: true,
          speed: 50,
          bounciness: 0,
        }),
        Animated.spring(cardScale, {
          toValue: 1.02,
          useNativeDriver: true,
          speed: 20,
          bounciness: 10,
        }),
        Animated.spring(cardScale, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 4 }),
      ]).start();
      Haptics.notificationAsync(
        isActive
          ? Haptics.NotificationFeedbackType.Warning
          : Haptics.NotificationFeedbackType.Success,
      );
    }
  }, [isActive]);

  const accentColor = isActive ? C.danger : C.safe;
  const overlayColor = isActive ? 'rgba(255,69,58,0.10)' : 'rgba(50,215,75,0.07)';
  const startedTime = status?.started_at
    ? new Date(status.started_at).toLocaleTimeString('uk-UA', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <Animated.View style={[s.alarmCard, { transform: [{ scale: cardScale }] }]}>
      <TouchableOpacity activeOpacity={1} onPressIn={onPressIn} onPressOut={onPressOut}>
        <Animated.View style={{ transform: [{ scale }] }}>
          <BlurView tint={isDark ? 'dark' : 'light'} intensity={70} style={s.alarmBlur}>
            {/* Color overlay */}
            <View
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: overlayColor, borderRadius: Radius.xl },
              ]}
            />

            {loading ? (
              <View style={{ gap: 10, padding: Space.lg }}>
                <View style={[s.skeleton, { width: 90 }]} />
                <View style={[s.skeleton, { width: 160, height: 18 }]} />
                <View style={[s.skeleton, { width: 120 }]} />
              </View>
            ) : (
              <View style={{ padding: Space.lg, gap: Space.sm }}>
                {/* Eyebrow */}
                <View style={[s.eyebrow, { backgroundColor: accentColor + '20' }]}>
                  <Animated.View
                    style={[s.dot, { backgroundColor: accentColor, opacity: pulseOpacity }]}
                  />
                  <Text style={[s.eyebrowText, { color: accentColor }]}>
                    {isActive ? 'ТРИВОГА' : 'СТАТУС ТРИВОГ'}
                  </Text>
                </View>

                {/* Status */}
                <View style={s.statusRow}>
                  <Ionicons
                    name={isActive ? 'warning' : 'shield-checkmark'}
                    size={28}
                    color={accentColor}
                  />
                  <Text style={[s.statusTitle, { color: isActive ? accentColor : C.textPrimary }]}>
                    {isActive ? 'Повітряна тривога' : 'Загроз не виявлено'}
                  </Text>
                </View>

                <Text style={[s.statusSub, { color: C.textSecondary }]}>
                  {isActive && startedTime
                    ? `Оголошено о ${startedTime}${duration ? ` · ${duration}` : ''}`
                    : `${oblastLabel} · щойно оновлено`}
                </Text>
              </View>
            )}
          </BlurView>
        </Animated.View>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── EventRow ─────────────────────────────────────────────────────────────────

function EventRow({ ev, isLast, C }: { ev: AlarmEvent; isLast: boolean; C: ThemeColors }) {
  const { scale, onPressIn, onPressOut } = useSpringPress(0.97);
  const isAlarm = ev.event_type === 'alarm';

  return (
    <>
      <TouchableOpacity activeOpacity={1} onPressIn={onPressIn} onPressOut={onPressOut}>
        <Animated.View style={[s.eventRow, { transform: [{ scale }] }]}>
          <View style={[s.eventIcon, { backgroundColor: isAlarm ? C.dangerDim : C.safeDim }]}>
            <Ionicons
              name={isAlarm ? 'warning' : 'checkmark-circle'}
              size={17}
              color={isAlarm ? C.danger : C.safe}
            />
          </View>
          <Text style={[s.eventTime, { color: C.textPrimary }]}>
            {formatEventTime(ev.occurred_at)}
          </Text>
          <View style={{ flex: 1 }}>
            <Text style={[s.eventName, { color: isAlarm ? C.danger : C.textPrimary }]}>
              {isAlarm ? 'Тривога' : 'Відбій'}
            </Text>
            <Text style={[s.eventOblast, { color: C.textMuted }]}>{ev.oblast_name}</Text>
          </View>
          <Ionicons name="chevron-forward" size={13} color={C.textMuted + '80'} />
        </Animated.View>
      </TouchableOpacity>
      {!isLast && <View style={[s.sep, { backgroundColor: C.separator, marginLeft: 56 }]} />}
    </>
  );
}

// ─── HomeScreen ───────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const C = useTheme();
  const { prefs, setOnboarded } = useAppStore();
  const isDark = useIsDark();
  const { top: safeTop } = useSafeAreaInsets();

  const {
    data: alarms,
    isLoading,
    isError: alarmsError,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['alarms'],
    queryFn: fetchAlarms,
    refetchInterval: 15_000,
  });

  const { data: alarmEvents } = useQuery({
    queryKey: ['alarmEvents'],
    queryFn: fetchAlarmEvents,
    refetchInterval: 30_000,
  });

  const { onScroll, largeTitleOpacity, largeTitleTranslateY } = useLargeTitle();

  const NONE = '__none__';
  const isNone = prefs.watchedOblasts.length === 1 && prefs.watchedOblasts[0] === NONE;
  const primaryId =
    !isNone && prefs.watchedOblasts.length === 1 ? prefs.watchedOblasts[0] : KYIV_OBLAST_UID;
  const primaryOblast = UKRAINE_OBLASTS.find((o) => o.id === primaryId) ?? null;
  const primaryStatus =
    primaryOblast && alarms
      ? (alarms.find(
          (a) =>
            a.oblast_name === primaryOblast.nameUk ||
            a.oblast_name.includes(primaryOblast.nameMatch),
        ) ?? null)
      : null;
  const oblastLabel = getOblastLabel(prefs.watchedOblasts);

  const now = new Date();
  const time = now.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
  const date = now.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' });

  // Build event groups
  const groups: { label: string; events: AlarmEvent[] }[] = [];
  if (alarmEvents) {
    let cur = '';
    for (const ev of alarmEvents) {
      const label = getDayLabel(ev.occurred_at);
      if (label !== cur) {
        cur = label;
        groups.push({ label, events: [] });
      }
      groups[groups.length - 1].events.push(ev);
    }
  }

  return (
    <View style={[s.container, { backgroundColor: C.bg }]}>
      <WelcomeSheet visible={!prefs.onboarded} onDone={() => setOnboarded(true)} />
      <Animated.ScrollView
        style={s.scroll}
        contentContainerStyle={[s.content, { paddingBottom: 100 }]}
        onScroll={onScroll}
        scrollEventThrottle={16}
        automaticallyAdjustContentInsets={false}
        contentInsetAdjustmentBehavior="never"
        contentInset={{ top: 0, bottom: 0 }}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={C.blue} />
        }
      >
        {/* ── Large title ── */}
        <Animated.View
          style={[
            s.header,
            {
              paddingTop: safeTop + 17,
              opacity: largeTitleOpacity,
              transform: [{ translateY: largeTitleTranslateY }],
            },
          ]}
        >
          <Text style={[s.headerDate, { color: C.textMuted }]}>{date.toUpperCase()}</Text>
          <Text style={[s.headerTime, { color: C.textPrimary }]}>{time}</Text>
        </Animated.View>

        {alarmsError && !alarms ? (
          <QueryError onRetry={refetch} message="Не вдалось завантажити статус тривог" />
        ) : (
          <AlarmCard status={primaryStatus} loading={isLoading} oblastLabel={oblastLabel} C={C} />
        )}
        <WeatherWidget />
        <CurfewBanner />

        {/* ── Events feed — iOS grouped style ── */}
        {groups.length > 0 && (
          <View style={s.feedSection}>
            {groups.map((group) => (
              <View key={group.label} style={s.feedGroup}>
                {/* Section header */}
                <Text style={[s.feedGroupLabel, { color: C.textMuted }]}>{group.label}</Text>
                {/* iOS inset grouped card */}
                <View style={[s.feedCard, { backgroundColor: C.surface }]}>
                  {group.events.map((ev, i) => (
                    <EventRow key={ev.id} ev={ev} isLast={i === group.events.length - 1} C={C} />
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}
      </Animated.ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flex: 1 },
  content: {},

  // ── Large title ──
  header: {
    paddingTop: Platform.OS === 'ios' ? 64 : 44,
    paddingHorizontal: Space.xl,
    paddingBottom: Space.xxl,
  },
  headerDate: { fontSize: 11, fontWeight: '600', letterSpacing: 1.2, marginBottom: 4 },
  headerTime: { fontSize: 64, fontWeight: '700', letterSpacing: -2, lineHeight: 68 },

  // ── AlarmCard blur ──
  alarmCard: {
    marginHorizontal: Space.lg,
    marginBottom: Space.xxl,
    borderRadius: 20,
    overflow: 'hidden',
  },
  alarmBlur: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 5,
    marginBottom: 4,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  eyebrowText: { fontSize: 10, fontWeight: '700', letterSpacing: 1.0 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  statusTitle: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },
  statusSub: { fontSize: 13, marginLeft: 36 },

  // ── Events feed ──
  feedSection: { paddingHorizontal: Space.lg },
  feedGroup: { marginBottom: Space.xl },
  feedGroupLabel: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginBottom: Space.sm,
    paddingHorizontal: 4,
  },
  feedCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },

  // Event row
  sep: { height: StyleSheet.hairlineWidth },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.lg,
    paddingVertical: 11,
    gap: Space.md,
  },
  eventIcon: {
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventTime: { fontSize: 13, fontWeight: '600', width: 44, letterSpacing: -0.2 },
  eventName: { fontSize: 14, fontWeight: '600', letterSpacing: -0.1 },
  eventOblast: { fontSize: 12, marginTop: 1 },

  skeleton: { height: 13, borderRadius: 6, opacity: 0.2, backgroundColor: '#888' },
});
