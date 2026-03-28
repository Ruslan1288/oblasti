import { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  RefreshControl,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import type { ThemeColors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { Space, Radius, Shadow } from '@/constants/spacing';
import {
  fetchAlarms,
  fetchCurfews,
  fetchOutageSchedule,
  todayDateStr,
  parseTimeToday,
  formatCountdown,
  type RegionStatus,
  type OutageWindow,
} from '@/lib/api';
import { useAppStore } from '@/lib/store';
import { KYIV_OBLAST_UID } from '@/constants/api';
import { WeatherWidget } from '@/components/WeatherWidget';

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

function useCountdown(targetDate: Date | null): string {
  const [display, setDisplay] = useState('—');
  useEffect(() => {
    if (!targetDate) { setDisplay('—'); return; }
    const tick = () => setDisplay(formatCountdown(targetDate));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [targetDate]);
  return display;
}

// ─── AlarmCard ────────────────────────────────────────────────────────────────

function AlarmCard({ status, loading, C }: { status: RegionStatus | null; loading: boolean; C: ThemeColors }) {
  const isActive = status?.is_active ?? false;
  const borderOpacity = usePulse(isActive);
  const router = useRouter();

  const bgColor    = loading ? C.surface : isActive ? C.dangerDim : C.safeDim;
  const borderColor = isActive ? C.danger  : C.safe;
  const iconName   = isActive ? 'warning'          : 'shield-checkmark';
  const iconColor  = isActive ? C.danger           : C.safe;
  const titleColor = isActive ? C.danger           : C.textPrimary;

  const startedTime = status?.started_at
    ? new Date(status.started_at).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <View style={[s.alarmCard, { backgroundColor: bgColor, overflow: 'hidden' }]}>
      {/* Left accent border — pulses when active */}
      <Animated.View style={[s.alarmAccent, { backgroundColor: borderColor, opacity: borderOpacity }]} />

      <View style={s.alarmInner}>
        {loading ? (
          <View style={s.alarmLoadingRow}>
            <View style={[s.skeletonLine, { width: 140, backgroundColor: C.surfaceBorder }]} />
            <View style={[s.skeletonLine, { width: 100, marginTop: 8, backgroundColor: C.surfaceBorder }]} />
          </View>
        ) : (
          <>
            <View style={s.alarmRow}>
              <Ionicons name={iconName} size={20} color={iconColor} />
              <Text style={[s.alarmTitle, { color: titleColor }]}>
                {isActive ? 'Повітряна тривога' : 'Загроз не виявлено'}
              </Text>
            </View>
            <Text style={[s.alarmSub, { color: C.textSecondary }]}>
              {isActive && startedTime
                ? `Оголошено о ${startedTime}`
                : isActive ? 'Сигнал активний'
                : 'Київська область · Оновлено щойно'}
            </Text>
            {isActive && (
              <TouchableOpacity
                style={[s.alarmAction, { borderColor: C.dangerBorder }]}
                onPress={() => router.push('/(tabs)/map')}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Знайти найближче укриття"
              >
                <Ionicons name="location-outline" size={14} color={C.danger} />
                <Text style={[s.alarmActionText, { color: C.danger }]}>Найближче укриття</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>

      {!loading && (
        <Ionicons
          name={iconName}
          size={32}
          color={borderColor}
          style={s.alarmBgIcon}
        />
      )}
    </View>
  );
}

// ─── QuickAction ──────────────────────────────────────────────────────────────

function QuickAction({
  icon, label, onPress, color, C,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  color: string;
  C: ThemeColors;
}) {
  return (
    <TouchableOpacity
      style={[s.quickAction, { backgroundColor: C.surface, ...Shadow.sm }]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={[s.quickActionIcon, { backgroundColor: color + '18' }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <Text style={[s.quickActionLabel, { color: C.textPrimary }]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ─── InfoRow ─────────────────────────────────────────────────────────────────

function InfoRow({
  icon, label, value, valueColor, C,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
  valueColor?: string;
  C: ThemeColors;
}) {
  return (
    <View style={s.infoRow}>
      <Ionicons name={icon} size={18} color={C.textSecondary} style={s.infoRowIcon} />
      <View style={s.infoRowContent}>
        <Text style={[s.infoRowLabel, { color: C.textMuted }]}>{label}</Text>
        <Text style={[s.infoRowValue, { color: valueColor ?? C.textPrimary }]}>{value}</Text>
      </View>
    </View>
  );
}

// ─── HomeScreen ───────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const router = useRouter();
  const C = useTheme();
  const { prefs } = useAppStore();

  const { data: alarms, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['alarms'],
    queryFn: fetchAlarms,
    refetchInterval: 15_000,
  });

  const { data: curfews } = useQuery({
    queryKey: ['curfews'],
    queryFn: fetchCurfews,
    refetchInterval: 60_000,
  });

  const { data: outageSchedule } = useQuery({
    queryKey: ['outage', prefs.outageGroup],
    queryFn: () =>
      prefs.outageGroup ? fetchOutageSchedule(prefs.outageGroup, todayDateStr()) : Promise.resolve(null),
    enabled: !!prefs.outageGroup,
    refetchInterval: 300_000,
  });

  const kyivStatus   = alarms?.find((a) => a.oblast_uid === KYIV_OBLAST_UID) ?? null;
  const activeCurfew = curfews?.find((c) => c.is_active) ?? null;
  const curfewEnd    = activeCurfew?.ends_at ? new Date(activeCurfew.ends_at) : null;
  const curfewCountdown = useCountdown(curfewEnd);

  const now     = new Date();
  const windows: OutageWindow[] = outageSchedule?.windows ?? [];
  const isInOutage = windows.some((w) => {
    const start = parseTimeToday(w.start_time);
    const end   = parseTimeToday(w.end_time);
    return now >= start && now <= end;
  });
  const nextOutage = windows.find((w) => parseTimeToday(w.start_time) > now);
  const outageValue = isInOutage
    ? 'Зараз немає світла'
    : nextOutage ? `Відключення о ${nextOutage.start_time}`
    : prefs.outageGroup ? 'Відключень не заплановано'
    : 'Не налаштовано';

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
        <View>
          <Text style={[Typography.numLg, { color: C.textPrimary }]}>{time}</Text>
          <Text style={[Typography.labelSm, { color: C.textSecondary, textTransform: 'capitalize', marginTop: 2 }]}>
            {date}
          </Text>
        </View>
        <View style={[s.headerBadge, { backgroundColor: C.surface, ...Shadow.sm }]}>
          <Ionicons name="location-outline" size={13} color={C.textMuted} />
          <Text style={[Typography.labelSm, { color: C.textSecondary }]}>Київщина</Text>
        </View>
      </View>

      <AlarmCard status={kyivStatus} loading={isLoading} C={C} />
      <WeatherWidget />

      {/* Quick actions — 2×2 grid */}
      <Text style={[s.sectionTitle, { color: C.textMuted }]}>Швидкий доступ</Text>
      <View style={s.quickGrid}>
        <QuickAction icon="location"      label="Укриття"      onPress={() => router.push('/(tabs)/map')}      color={C.blue}          C={C} />
        <QuickAction icon="flash"         label="Графік"       onPress={() => router.push('/(tabs)/outage')}   color={C.warning}       C={C} />
        <QuickAction icon="moon"          label="Комендант."   onPress={() => {}}                              color={C.textSecondary} C={C} />
        <QuickAction icon="notifications" label="Сповіщення"   onPress={() => router.push('/(tabs)/settings')} color={C.safe}          C={C} />
      </View>

      {/* Current status */}
      <Text style={[s.sectionTitle, { color: C.textMuted }]}>Поточний стан</Text>
      <View style={[s.infoCard, { backgroundColor: C.surface, ...Shadow.sm }]}>
        <InfoRow
          icon="time-outline"
          label="Комендантська година"
          value={activeCurfew ? `Діє · відновлення через ${curfewCountdown}` : 'Не діє'}
          valueColor={activeCurfew ? C.danger : C.safe}
          C={C}
        />
        <View style={[s.sep, { backgroundColor: C.separator }]} />
        <InfoRow
          icon="flash-outline"
          label="Електропостачання"
          value={outageValue}
          valueColor={isInOutage ? C.danger : undefined}
          C={C}
        />
        <View style={[s.sep, { backgroundColor: C.separator }]} />
        <InfoRow
          icon="shield-outline"
          label="Рівень загрози"
          value={kyivStatus?.is_active ? 'Підвищений' : 'Стандартний'}
          valueColor={kyivStatus?.is_active ? C.danger : C.textSecondary}
          C={C}
        />
      </View>

      {/* Neighbouring regions */}
      {alarms && alarms.length > 1 && (
        <>
          <Text style={[s.sectionTitle, { color: C.textMuted }]}>Сусідні регіони</Text>
          <View style={[s.infoCard, { backgroundColor: C.surface, ...Shadow.sm }]}>
            {alarms.slice(0, 5).map((a, i) => (
              <View key={a.oblast_uid}>
                {i > 0 && <View style={[s.sep, { backgroundColor: C.separator, marginLeft: Space.lg + 20 }]} />}
                <View style={s.regionRow}>
                  <View style={[s.regionDot, { backgroundColor: a.is_active ? C.danger : C.safe }]} />
                  <Text style={[Typography.body, { color: C.textPrimary, flex: 1 }]}>{a.oblast_name}</Text>
                  <Text style={[Typography.label, { color: a.is_active ? C.danger : C.textMuted }]}>
                    {a.is_active ? 'Тривога' : 'Спокійно'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container: { flex: 1 },
  content:   { paddingBottom: 48 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: Space.xl,
    paddingBottom: Space.xl,
  },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    borderRadius: Radius.full,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
  },

  // AlarmCard
  alarmCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginHorizontal: Space.lg,
    marginBottom: Space.xxl,
    borderRadius: Radius.lg,
  },
  alarmAccent: {
    width: 4,
    borderTopLeftRadius: Radius.lg,
    borderBottomLeftRadius: Radius.lg,
  },
  alarmInner: {
    flex: 1,
    paddingVertical: Space.lg,
    paddingHorizontal: Space.md,
    gap: Space.xs,
  },
  alarmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  alarmTitle: {
    ...Typography.h3,
  },
  alarmSub: {
    ...Typography.bodySm,
    marginLeft: 28,
  },
  alarmAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    marginLeft: 28,
    marginTop: Space.xs,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: Space.md,
    paddingVertical: Space.xs,
  },
  alarmActionText: {
    ...Typography.labelSm,
  },
  alarmBgIcon: {
    opacity: 0.07,
    position: 'absolute',
    right: Space.lg,
    top: '50%',
    marginTop: -16,
  },
  alarmLoadingRow: {
    gap: Space.sm,
  },

  // Quick actions
  sectionTitle: {
    ...Typography.label,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    paddingHorizontal: Space.xl,
    marginBottom: Space.md,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Space.lg,
    gap: Space.sm,
    marginBottom: Space.section,
  },
  quickAction: {
    width: '48.5%',
    borderRadius: Radius.lg,
    padding: Space.lg,
    alignItems: 'flex-start',
    gap: Space.sm,
    minHeight: 90,
    justifyContent: 'space-between',
  },
  quickActionIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionLabel: {
    ...Typography.label,
  },

  // Info card
  infoCard: {
    marginHorizontal: Space.lg,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    marginBottom: Space.section,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md + 2,
    gap: Space.md,
  },
  infoRowIcon:    { width: 20 },
  infoRowContent: { flex: 1 },
  infoRowLabel:   { ...Typography.labelSm, marginBottom: 3 },
  infoRowValue:   { ...Typography.body, fontWeight: '500' },

  sep: { height: StyleSheet.hairlineWidth, marginLeft: Space.lg },

  // Regions
  regionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    gap: Space.md,
  },
  regionDot: { width: 8, height: 8, borderRadius: Radius.full },

  // Skeletons
  skeletonLine: { height: 14, borderRadius: Radius.sm, opacity: 0.35 },
});
