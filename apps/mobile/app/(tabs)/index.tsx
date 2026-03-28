import { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  RefreshControl,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import type { ThemeColors } from '@/constants/colors';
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

function usePulse(active: boolean) {
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) { opacity.setValue(0); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.3, duration: 900, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0, duration: 900, useNativeDriver: true }),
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

function AlarmCard({ status, loading, C }: { status: RegionStatus | null; loading: boolean; C: ThemeColors }) {
  const isActive = status?.is_active ?? false;
  const pulseOpacity = usePulse(isActive);

  if (loading) {
    return (
      <View style={[s.alarmCard, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
        <ActivityIndicator color={C.textSecondary} size="small" />
        <Text style={[s.alarmLoadingText, { color: C.textSecondary }]}>Перевірка стану...</Text>
      </View>
    );
  }

  return (
    <View style={[
      s.alarmCard,
      { backgroundColor: isActive ? C.dangerDim : C.safeDim, borderColor: isActive ? C.dangerBorder : C.safeBorder },
    ]}>
      {isActive && (
        <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 14, backgroundColor: C.danger, opacity: pulseOpacity }]} />
      )}
      <View style={[s.alarmDot, { backgroundColor: isActive ? C.danger : C.safe }]} />
      <View style={s.alarmContent}>
        <Text style={[s.alarmTitle, { color: isActive ? C.danger : C.textPrimary }]}>
          {isActive ? 'Повітряна тривога' : 'Загроз не виявлено'}
        </Text>
        <Text style={[s.alarmSub, { color: C.textSecondary }]}>
          {isActive && status?.started_at
            ? `Оголошено о ${new Date(status.started_at).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })}`
            : isActive ? 'Сигнал активний' : 'Київська область · Оновлено щойно'}
        </Text>
      </View>
      <Ionicons name={isActive ? 'warning' : 'shield-checkmark'} size={22} color={isActive ? C.danger : C.safe} />
    </View>
  );
}

function QuickAction({
  icon, label, sublabel, onPress, color, C,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  sublabel?: string;
  onPress: () => void;
  color: string;
  C: ThemeColors;
}) {
  return (
    <TouchableOpacity
      style={[s.quickAction, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[s.quickActionIcon, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={[s.quickActionLabel, { color: C.textPrimary }]}>{label}</Text>
      {sublabel && <Text style={[s.quickActionSub, { color: C.textMuted }]}>{sublabel}</Text>}
    </TouchableOpacity>
  );
}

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
        <Text style={[s.infoRowLabel, { color: C.textSecondary }]}>{label}</Text>
        <Text style={[s.infoRowValue, { color: valueColor ?? C.textPrimary }]}>{value}</Text>
      </View>
    </View>
  );
}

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

  const kyivStatus = alarms?.find((a) => a.oblast_uid === KYIV_OBLAST_UID) ?? null;
  const activeCurfew = curfews?.find((c) => c.is_active) ?? null;
  const curfewEnd = activeCurfew?.ends_at ? new Date(activeCurfew.ends_at) : null;
  const curfewCountdown = useCountdown(curfewEnd);

  const now = new Date();
  const windows: OutageWindow[] = outageSchedule?.windows ?? [];
  const isInOutage = windows.some((w) => {
    const start = parseTimeToday(w.start_time);
    const end = parseTimeToday(w.end_time);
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
          <Text style={[s.headerTime, { color: C.textPrimary }]}>{time}</Text>
          <Text style={[s.headerDate, { color: C.textSecondary }]}>{date}</Text>
        </View>
        <View style={[s.headerBadge, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
          <Text style={[s.headerBadgeText, { color: C.textSecondary }]}>🇺🇦 Київщина</Text>
        </View>
      </View>

      <AlarmCard status={kyivStatus} loading={isLoading} C={C} />
      <WeatherWidget />

      {/* Quick actions */}
      <Text style={[s.sectionTitle, { color: C.textSecondary }]}>Швидкий доступ</Text>
      <View style={s.quickActions}>
        <QuickAction icon="location" label="Укриття" sublabel="поруч" onPress={() => router.push('/(tabs)/map')} color={C.blue} C={C} />
        <QuickAction icon="flash" label="Графік" sublabel="світла" onPress={() => router.push('/(tabs)/outage')} color={C.warning} C={C} />
        <QuickAction icon="moon" label="Комендант." sublabel="година" onPress={() => {}} color={C.textSecondary} C={C} />
        <QuickAction icon="notifications" label="Сповіщення" onPress={() => router.push('/(tabs)/settings')} color={C.safe} C={C} />
      </View>

      {/* Info */}
      <Text style={[s.sectionTitle, { color: C.textSecondary }]}>Поточний стан</Text>
      <View style={[s.infoCard, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
        <InfoRow icon="time-outline" label="Комендантська година" value={activeCurfew ? `Діє · відновлення через ${curfewCountdown}` : 'Не діє'} valueColor={activeCurfew ? C.danger : C.safe} C={C} />
        <View style={[s.sep, { backgroundColor: C.separator }]} />
        <InfoRow icon="flash-outline" label="Електропостачання" value={outageValue} valueColor={isInOutage ? C.danger : undefined} C={C} />
        <View style={[s.sep, { backgroundColor: C.separator }]} />
        <InfoRow icon="shield-outline" label="Рівень загрози" value={kyivStatus?.is_active ? 'Підвищений' : 'Стандартний'} valueColor={kyivStatus?.is_active ? C.danger : C.textSecondary} C={C} />
      </View>

      {/* Regions */}
      {alarms && alarms.length > 1 && (
        <>
          <Text style={[s.sectionTitle, { color: C.textSecondary }]}>Сусідні регіони</Text>
          <View style={[s.infoCard, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
            {alarms.slice(0, 5).map((a, i) => (
              <View key={a.oblast_uid}>
                {i > 0 && <View style={[s.sep, { backgroundColor: C.separator, marginLeft: 16 }]} />}
                <View style={s.regionRow}>
                  <View style={[s.regionDot, { backgroundColor: a.is_active ? C.danger : C.safe }]} />
                  <Text style={[s.regionName, { color: C.textPrimary }]}>{a.oblast_name}</Text>
                  <Text style={[s.regionStatus, { color: a.is_active ? C.danger : C.textMuted }]}>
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

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 40 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerTime: { fontSize: 32, fontWeight: '700', letterSpacing: -0.5 },
  headerDate: { fontSize: 13, marginTop: 2, textTransform: 'capitalize' },
  headerBadge: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, borderWidth: StyleSheet.hairlineWidth },
  headerBadgeText: { fontSize: 13, fontWeight: '500' },
  alarmCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 24,
    borderRadius: 14,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    gap: 12,
  },
  alarmDot: { width: 10, height: 10, borderRadius: 5 },
  alarmContent: { flex: 1 },
  alarmTitle: { fontSize: 16, fontWeight: '600' },
  alarmSub: { fontSize: 12, marginTop: 2 },
  alarmLoadingText: { fontSize: 14 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  quickActions: { flexDirection: 'row', paddingHorizontal: 16, gap: 10, marginBottom: 28 },
  quickAction: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 80,
    justifyContent: 'center',
  },
  quickActionIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  quickActionLabel: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
  quickActionSub: { fontSize: 10, textAlign: 'center' },
  infoCard: {
    marginHorizontal: 16,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginBottom: 28,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  infoRowIcon: { width: 20 },
  infoRowContent: { flex: 1 },
  infoRowLabel: { fontSize: 12, marginBottom: 2 },
  infoRowValue: { fontSize: 15, fontWeight: '500' },
  sep: { height: StyleSheet.hairlineWidth, marginLeft: 48 },
  regionRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 10 },
  regionDot: { width: 8, height: 8, borderRadius: 4 },
  regionName: { flex: 1, fontSize: 14 },
  regionStatus: { fontSize: 13, fontWeight: '500' },
});
