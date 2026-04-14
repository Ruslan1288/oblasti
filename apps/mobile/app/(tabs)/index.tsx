import { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Animated,
  RefreshControl,
  Platform,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import type { ThemeColors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { Space, Radius, Shadow } from '@/constants/spacing';
import {
  fetchAlarms,
  fetchAlarmEvents,
  type RegionStatus,
  type AlarmEvent,
} from '@/lib/api';
import { useAppStore } from '@/lib/store';
import { KYIV_OBLAST_UID } from '@/constants/api';
import { UKRAINE_OBLASTS } from '@/constants/ukraine-map';
import { WeatherWidget } from '@/components/WeatherWidget';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatEventTime(isoStr: string): string {
  const d = new Date(isoStr);
  return d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
}

function eventDateKey(isoStr: string): string {
  return new Date(isoStr).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
}

function isToday(isoStr: string): boolean {
  const d = new Date(isoStr);
  const now = new Date();
  return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}

function isYesterday(isoStr: string): boolean {
  const d = new Date(isoStr);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return d.getDate() === yesterday.getDate() && d.getMonth() === yesterday.getMonth() && d.getFullYear() === yesterday.getFullYear();
}

function getDayLabel(isoStr: string): string {
  if (isToday(isoStr)) return 'Сьогодні';
  if (isYesterday(isoStr)) return 'Вчора';
  return eventDateKey(isoStr);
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

function usePulse(active: boolean) {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!active) { opacity.setValue(1); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.4, duration: 900, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1,   duration: 900, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active]);
  return opacity;
}

function useAlarmDuration(startedAt: string | null | undefined, isActive: boolean): string {
  const format = useCallback((startedAt: string) => {
    const diff = Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);
    if (diff < 60) return 'менше хвилини';
    const h = Math.floor(diff / 3600);
    const m = Math.floor((diff % 3600) / 60);
    if (h > 0) return `${h} год ${m} хв`;
    return `${m} хв`;
  }, []);

  const [display, setDisplay] = useState('');
  useEffect(() => {
    if (!isActive || !startedAt) { setDisplay(''); return; }
    setDisplay(format(startedAt));
    const id = setInterval(() => setDisplay(format(startedAt)), 30_000);
    return () => clearInterval(id);
  }, [startedAt, isActive, format]);
  return display;
}

// ─── AlarmCard ────────────────────────────────────────────────────────────────

function AlarmCard({ status, loading, oblastLabel, C }: { status: RegionStatus | null; loading: boolean; oblastLabel: string; C: ThemeColors }) {
  const isActive = status?.is_active ?? false;
  const pulseOpacity = usePulse(isActive);
  const duration = useAlarmDuration(status?.started_at, isActive);

  const accentColor = isActive ? C.danger : C.safe;
  const innerBg     = isActive ? C.dangerDim : C.safeDim;
  const iconName    = isActive ? 'warning' : 'shield-checkmark';

  const startedTime = status?.started_at
    ? new Date(status.started_at).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    /* Outer shell — Double-Bezel */
    <View style={[s.alarmShell, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
      {/* Inner core */}
      <View style={[s.alarmCore, { backgroundColor: loading ? C.bg : innerBg }]}>
        {loading ? (
          <View style={{ gap: 10 }}>
            <View style={[s.skeletonLine, { width: 90, backgroundColor: C.surfaceBorder }]} />
            <View style={[s.skeletonLine, { width: 160, height: 18, backgroundColor: C.surfaceBorder }]} />
            <View style={[s.skeletonLine, { width: 120, backgroundColor: C.surfaceBorder }]} />
          </View>
        ) : (
          <>
            {/* Eyebrow badge */}
            <View style={[s.eyebrow, { backgroundColor: accentColor + '18' }]}>
              <Animated.View style={[s.eyebrowDot, { backgroundColor: accentColor, opacity: pulseOpacity }]} />
              <Text style={[s.eyebrowText, { color: accentColor }]}>
                {isActive ? 'ТРИВОГА' : 'СТАТУС ТРИВОГ'}
              </Text>
            </View>

            {/* Main status row */}
            <View style={s.alarmRow}>
              <Ionicons name={iconName} size={28} color={accentColor} />
              <Text style={[s.alarmTitle, { color: isActive ? C.danger : C.textPrimary }]}>
                {isActive ? 'Повітряна тривога' : 'Загроз не виявлено'}
              </Text>
            </View>

            {/* Sub info */}
            <Text style={[s.alarmSub, { color: C.textSecondary }]}>
              {isActive && startedTime
                ? `Оголошено о ${startedTime}${duration ? ` · ${duration}` : ''}`
                : `${oblastLabel} · щойно оновлено`}
            </Text>
          </>
        )}
      </View>
    </View>
  );
}

// ─── HomeScreen ───────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const C = useTheme();
  const { prefs } = useAppStore();

  const { data: alarms, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['alarms'],
    queryFn: fetchAlarms,
    refetchInterval: 15_000,
  });

  const { data: alarmEvents } = useQuery({
    queryKey: ['alarmEvents'],
    queryFn: fetchAlarmEvents,
    refetchInterval: 30_000,
  });

  const oblastLabel = getOblastLabel(prefs.watchedOblasts);

  // Find status for the selected oblast, fallback to Kyiv
  const NONE = '__none__';
  const isNone = prefs.watchedOblasts.length === 1 && prefs.watchedOblasts[0] === NONE;
  const primaryUid = (!isNone && prefs.watchedOblasts.length === 1)
    ? prefs.watchedOblasts[0]
    : KYIV_OBLAST_UID;
  const primaryStatus = alarms?.find((a) => a.oblast_uid === primaryUid) ?? null;

  const now  = new Date();
  const time = now.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
  const date = now.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <ScrollView
      style={[s.container, { backgroundColor: C.bg }]}
      contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={C.blue} />}
    >
      {/* Header */}
      <View style={s.header}>
        <Text style={[s.headerDate, { color: C.textMuted }]}>{date.toUpperCase()}</Text>
        <Text style={[s.headerTime, { color: C.textPrimary }]}>{time}</Text>
      </View>

      <AlarmCard status={primaryStatus} loading={isLoading} oblastLabel={oblastLabel} C={C} />
      <WeatherWidget />

      {/* Events feed */}
      {alarmEvents && alarmEvents.length > 0 && (() => {
        const groups: { label: string; events: AlarmEvent[] }[] = [];
        let currentLabel = '';
        for (const ev of alarmEvents) {
          const label = getDayLabel(ev.occurred_at);
          if (label !== currentLabel) {
            currentLabel = label;
            groups.push({ label, events: [] });
          }
          groups[groups.length - 1].events.push(ev);
        }
        return (
          /* Outer shell — Double-Bezel for feed */
          <View style={[s.feedShell, { backgroundColor: C.surface, borderColor: C.surfaceBorder, ...Shadow.sm }]}>
            <View style={[s.feedCore, { backgroundColor: C.surface }]}>
              {groups.map((group, gi) => (
                <View key={group.label}>
                  {/* Day label with flanking lines */}
                  <View style={[s.dayRow, gi > 0 && { marginTop: Space.md }]}>
                    <View style={[s.dayLine, { backgroundColor: C.separator }]} />
                    <Text style={[s.dayText, { color: C.textMuted }]}>{group.label}</Text>
                    <View style={[s.dayLine, { backgroundColor: C.separator }]} />
                  </View>

                  {group.events.map((ev, i) => {
                    const isAlarm = ev.event_type === 'alarm';
                    return (
                      <View key={ev.id}>
                        {i > 0 && <View style={[s.sep, { backgroundColor: C.separator, marginLeft: 60 }]} />}
                        <View style={s.eventRow}>
                          {/* Circular icon */}
                          <View style={[s.eventIcon, { backgroundColor: isAlarm ? C.dangerDim : C.safeDim }]}>
                            <Ionicons
                              name={isAlarm ? 'warning' : 'checkmark-circle'}
                              size={17}
                              color={isAlarm ? C.danger : C.safe}
                            />
                          </View>
                          {/* Time column */}
                          <Text style={[s.eventTime, { color: C.textPrimary }]}>
                            {formatEventTime(ev.occurred_at)}
                          </Text>
                          {/* Event name + oblast */}
                          <View style={s.eventContent}>
                            <Text style={[s.eventName, { color: isAlarm ? C.danger : C.textPrimary }]}>
                              {isAlarm ? 'Тривога' : 'Відбій'}
                            </Text>
                            <Text style={[s.eventOblast, { color: C.textMuted }]}>{ev.oblast_name}</Text>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          </View>
        );
      })()}
    </ScrollView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container: { flex: 1 },
  content:   { paddingBottom: 56 },

  // ── Header ──────────────────────────────────────────────────────────────────
  header: {
    paddingTop: Platform.OS === 'ios' ? 64 : 44,
    paddingHorizontal: Space.xl,
    paddingBottom: Space.xxl,
  },
  headerDate: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  headerTime: {
    fontSize: 64,
    fontWeight: '700',
    letterSpacing: -2,
    lineHeight: 68,
  },

  // ── AlarmCard Double-Bezel ───────────────────────────────────────────────────
  alarmShell: {
    marginHorizontal: Space.lg,
    marginBottom: Space.xxl,
    borderRadius: 24,
    padding: 5,
    borderWidth: StyleSheet.hairlineWidth,
  },
  alarmCore: {
    borderRadius: 20,
    padding: Space.lg,
    gap: Space.sm,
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
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  eyebrowText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.0,
  },
  alarmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  alarmTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  alarmSub: {
    ...Typography.bodySm,
    marginLeft: 36,
  },

  // ── Events Feed Double-Bezel ─────────────────────────────────────────────────
  feedShell: {
    marginHorizontal: Space.lg,
    marginBottom: Space.section,
    borderRadius: 24,
    padding: 5,
    borderWidth: StyleSheet.hairlineWidth,
  },
  feedCore: {
    borderRadius: 20,
    paddingVertical: Space.md,
    overflow: 'hidden',
  },

  // Day divider with flanking lines
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Space.lg,
    marginBottom: Space.sm,
    gap: Space.sm,
  },
  dayLine: { flex: 1, height: StyleSheet.hairlineWidth },
  dayText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
  },

  // Event row
  sep: { height: StyleSheet.hairlineWidth },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.lg,
    paddingVertical: 10,
    gap: Space.md,
  },
  eventIcon: {
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventTime: {
    fontSize: 13,
    fontWeight: '600',
    width: 44,
    letterSpacing: -0.2,
  },
  eventContent: { flex: 1 },
  eventName: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  eventOblast: {
    fontSize: 12,
    marginTop: 1,
  },

  // Skeletons
  skeletonLine: { height: 13, borderRadius: Radius.sm, opacity: 0.3 },
});
