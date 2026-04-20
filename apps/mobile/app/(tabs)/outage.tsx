import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  RefreshControl,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { useLargeTitle } from '@/hooks/useLargeTitle';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  fetchOutageSmart,
  todayDateStr,
  parseTimeToday,
  formatCountdown,
  type OutageWindow,
} from '@/lib/api';
import { useAppStore } from '@/lib/store';
import { Space, Radius, Shadow } from '@/constants/spacing';
import { usePulse } from '@/hooks/usePulse';
import { HourGrid, HourGridSkeleton } from '@/components/HourGrid';
import { GroupWizard, OBLAST_OPTIONS } from '@/components/GroupWizard';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function tomorrowDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function useCountdownTick(target: Date | null) {
  const [str, setStr] = useState('—');
  useEffect(() => {
    if (!target) {
      setStr('—');
      return;
    }
    const tick = () => setStr(formatCountdown(target));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [target]);
  return str;
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function OutageScreen() {
  const C = useTheme();
  const { prefs, setOutageGroup, setOutageSource, setOutageOblastId } = useAppStore();
  const [wizardOpen, setWizardOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<'today' | 'tomorrow'>('today');

  const today = todayDateStr();
  const tomorrow = tomorrowDateStr();
  const showWizard = !prefs.outageGroup || wizardOpen;

  const {
    data: scheduleToday,
    isLoading: loadingToday,
    refetch: refetchToday,
    isRefetching: refetchingToday,
    error: errorToday,
  } = useQuery({
    queryKey: ['outage', prefs.outageGroup, today, prefs.outageSource],
    queryFn: () =>
      prefs.outageGroup
        ? fetchOutageSmart(prefs.outageGroup, today, prefs.outageSource)
        : Promise.resolve(null),
    enabled: !!prefs.outageGroup && !showWizard,
    refetchInterval: 300_000,
    retry: 1,
  });
  const {
    data: scheduleTomorrow,
    isLoading: loadingTomorrow,
    refetch: refetchTomorrow,
    isRefetching: refetchingTomorrow,
    error: errorTomorrow,
  } = useQuery({
    queryKey: ['outage', prefs.outageGroup, tomorrow, prefs.outageSource],
    queryFn: () =>
      prefs.outageGroup
        ? fetchOutageSmart(prefs.outageGroup, tomorrow, prefs.outageSource)
        : Promise.resolve(null),
    enabled: !!prefs.outageGroup && !showWizard,
    refetchInterval: 300_000,
    retry: 1,
  });

  const isToday = selectedDate === 'today';
  const schedule = isToday ? scheduleToday : scheduleTomorrow;
  const isLoading = isToday ? loadingToday : loadingTomorrow;
  const isRefetching = isToday ? refetchingToday : refetchingTomorrow;
  const error = isToday ? errorToday : errorTomorrow;
  const refetch = isToday ? refetchToday : refetchTomorrow;

  const windows: OutageWindow[] = schedule?.windows ?? [];
  const now = new Date();

  const currentWindow = windows.find((w) => {
    const start = parseTimeToday(w.start_time);
    const end = parseTimeToday(w.end_time);
    return now >= start && now <= end;
  });
  const isOutageNow = !!currentWindow;
  const pulseOpacity = usePulse(isOutageNow);

  const nextEvent = currentWindow
    ? parseTimeToday(currentWindow.end_time)
    : (windows
        .map((w) => parseTimeToday(w.start_time))
        .filter((d) => d > now)
        .sort((a, b) => a.getTime() - b.getTime())[0] ?? null);

  const countdown = useCountdownTick(isToday ? nextEvent : null);

  const handleSave = (group: string, oblastId: string) => {
    setOutageGroup(group);
    setOutageOblastId(oblastId);
    setOutageSource(oblastId === 'kyiv_city' ? 'city' : 'oblast');
    setWizardOpen(false);
  };

  const oblastLabel = OBLAST_OPTIONS.find((o) => o.id === prefs.outageOblastId)?.label ?? '';
  const { top: safeTop } = useSafeAreaInsets();
  const { onScroll: onLargeTitleScroll, largeTitleOpacity, largeTitleTranslateY } = useLargeTitle();

  return (
    <View style={[s.container, { backgroundColor: C.bg }]}>
      {/* ── Large title header ── */}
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
        <View style={{ flex: 1 }}>
          <Text style={[s.eyebrowLabel, { color: C.textMuted }]}>ГРАФІК СВІТЛА</Text>
          <Text style={[s.headerTitle, { color: C.textPrimary }]}>
            {prefs.outageGroup ? `Група ${prefs.outageGroup}` : 'Налаштування'}
          </Text>
          {prefs.outageGroup && oblastLabel ? (
            <Text style={[s.headerSub, { color: C.textSecondary }]}>{oblastLabel}</Text>
          ) : null}
        </View>

        {prefs.outageGroup && (
          <TouchableOpacity
            style={[
              s.headerBtn,
              {
                backgroundColor: wizardOpen ? C.surfaceBorder + '80' : C.surface,
                borderColor: C.surfaceBorder,
              },
            ]}
            onPress={() => setWizardOpen((v) => !v)}
            activeOpacity={0.75}
          >
            <Text style={[s.headerBtnText, { color: wizardOpen ? C.textSecondary : C.blue }]}>
              {wizardOpen ? 'Скасувати' : 'Змінити'}
            </Text>
            <View
              style={[
                s.headerBtnIcon,
                { backgroundColor: wizardOpen ? C.surfaceBorder : C.blue + '15' },
              ]}
            >
              <Ionicons
                name={wizardOpen ? 'close' : 'pencil'}
                size={11}
                color={wizardOpen ? C.textSecondary : C.blue}
              />
            </View>
          </TouchableOpacity>
        )}
      </Animated.View>

      {showWizard ? (
        <GroupWizard onSave={handleSave} />
      ) : (
        <>
          {/* ── Segmented day tabs ── */}
          <View style={[s.segmentWrap, { backgroundColor: C.surface }]}>
            <View style={[s.segmentOuter, { backgroundColor: C.bg, borderColor: C.surfaceBorder }]}>
              {(['today', 'tomorrow'] as const).map((d) => {
                const active = selectedDate === d;
                return (
                  <TouchableOpacity
                    key={d}
                    style={[s.segmentTab, active && { backgroundColor: C.surface, ...Shadow.sm }]}
                    onPress={() => setSelectedDate(d)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        s.segmentText,
                        {
                          color: active ? C.textPrimary : C.textMuted,
                          fontWeight: active ? '600' : '400',
                        },
                      ]}
                    >
                      {d === 'today' ? 'Сьогодні' : 'Завтра'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <Animated.ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={s.scrollContent}
            onScroll={onLargeTitleScroll}
            scrollEventThrottle={16}
            automaticallyAdjustContentInsets={false}
            contentInsetAdjustmentBehavior="never"
            contentInset={{ top: 0, bottom: 0 }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={C.blue} />
            }
          >
            {/* ── Status card — Double-Bezel (only today) ── */}
            {isToday && !isLoading && !error && (
              <View
                style={[
                  s.statusShell,
                  {
                    borderColor: isOutageNow ? C.dangerBorder : C.surfaceBorder,
                    backgroundColor: C.surface,
                  },
                ]}
              >
                <View
                  style={[s.statusCore, { backgroundColor: isOutageNow ? C.dangerDim : C.safeDim }]}
                >
                  <View
                    style={[
                      s.eyebrow,
                      { backgroundColor: (isOutageNow ? C.danger : C.safe) + '18' },
                    ]}
                  >
                    <Animated.View
                      style={[
                        s.eyebrowDot,
                        { backgroundColor: isOutageNow ? C.danger : C.safe, opacity: pulseOpacity },
                      ]}
                    />
                    <Text style={[s.eyebrowText, { color: isOutageNow ? C.danger : C.safe }]}>
                      {isOutageNow ? 'ВІДКЛЮЧЕННЯ' : 'СТАН МЕРЕЖІ'}
                    </Text>
                    {currentWindow && (
                      <View
                        style={[
                          s.typePill,
                          {
                            backgroundColor:
                              currentWindow.type === 'definite' ? C.danger : C.warning,
                          },
                        ]}
                      >
                        <Text style={s.typePillText}>
                          {currentWindow.type === 'definite' ? 'Точно' : 'Можливо'}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={s.statusRow}>
                    <Ionicons
                      name={isOutageNow ? 'flash-off' : 'flash'}
                      size={26}
                      color={isOutageNow ? C.danger : C.safe}
                    />
                    <Text
                      style={[s.statusTitle, { color: isOutageNow ? C.danger : C.textPrimary }]}
                    >
                      {isOutageNow ? 'Зараз немає світла' : 'Світло є'}
                    </Text>
                  </View>

                  {nextEvent && (
                    <Text style={[s.statusSub, { color: C.textSecondary }]}>
                      {isOutageNow ? 'Відновлення через ' : 'Наступне відключення через '}
                      <Text
                        style={{ color: isOutageNow ? C.danger : C.textPrimary, fontWeight: '700' }}
                      >
                        {countdown}
                      </Text>
                    </Text>
                  )}
                </View>
              </View>
            )}

            {/* ── Hour grid ── */}
            {isLoading ? (
              <HourGridSkeleton />
            ) : error ? (
              <View
                style={[s.errorShell, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}
              >
                <View style={[s.errorCore, { backgroundColor: C.dangerDim }]}>
                  <Ionicons name="cloud-offline-outline" size={40} color={C.danger} />
                  <Text style={[s.errorTitle, { color: C.textPrimary }]}>
                    Не вдалось завантажити
                  </Text>
                  <Text style={[s.errorSub, { color: C.textSecondary }]}>
                    Перевір з'єднання і спробуй ще раз
                  </Text>
                  <TouchableOpacity
                    onPress={() => refetch()}
                    style={[s.errorRetryBtn, { backgroundColor: C.blue + '18', borderColor: C.blue + '30' }]}
                    activeOpacity={0.75}
                  >
                    <Ionicons name="refresh" size={13} color={C.blue} />
                    <Text style={[s.errorRetryText, { color: C.blue }]}>Спробувати ще раз</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <HourGrid windows={windows} isToday={isToday} />
            )}
          </Animated.ScrollView>
        </>
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingTop: Platform.OS === 'ios' ? 64 : 44,
    paddingHorizontal: Space.xl,
    paddingBottom: Space.xl,
  },
  eyebrowLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 1.2, marginBottom: 4 },
  headerTitle: { fontSize: 34, fontWeight: '700', letterSpacing: -0.5 },
  headerSub: { fontSize: 13, marginTop: 3 },
  headerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingLeft: Space.md,
    paddingRight: 4,
    paddingVertical: 4,
    gap: Space.xs,
    marginBottom: 4,
  },
  headerBtnText: { fontSize: 13, fontWeight: '500' },
  headerBtnIcon: {
    width: 22,
    height: 22,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentWrap: {
    paddingHorizontal: Space.xl,
    paddingTop: Space.sm,
    paddingBottom: Space.lg,
  },
  segmentOuter: {
    flexDirection: 'row',
    borderRadius: 999,
    padding: 3,
    borderWidth: StyleSheet.hairlineWidth,
  },
  segmentTab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 999 },
  segmentText: { fontSize: 14 },
  scrollContent: { paddingHorizontal: Space.lg, paddingBottom: 56 },
  statusShell: {
    borderRadius: 24,
    padding: 5,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Space.lg,
  },
  statusCore: {
    borderRadius: Radius.xl,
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
    gap: 6,
    marginBottom: 4,
  },
  eyebrowDot: { width: 6, height: 6, borderRadius: 3 },
  eyebrowText: { fontSize: 10, fontWeight: '700', letterSpacing: 1.0 },
  typePill: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, marginLeft: 4 },
  typePillText: { fontSize: 10, fontWeight: '700', color: '#fff' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  statusTitle: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },
  statusSub: { fontSize: 13, marginLeft: 34 },
  errorShell: {
    borderRadius: Radius.xxl,
    padding: 5,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Space.section,
  },
  errorCore: {
    borderRadius: Radius.xl,
    padding: 40,
    alignItems: 'center',
    gap: Space.md,
  },
  errorTitle: { fontSize: 17, fontWeight: '700' },
  errorSub: { fontSize: 13, textAlign: 'center' },
  errorRetryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: Radius.full, borderWidth: 1, marginTop: 4,
  },
  errorRetryText: { fontSize: 14, fontWeight: '600' },
});
