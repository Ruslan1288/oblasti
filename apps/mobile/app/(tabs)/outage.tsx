import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import {
  fetchOutageSmart,
  todayDateStr,
  parseTimeToday,
  formatCountdown,
  type OutageWindow,
} from '@/lib/api';
import { useAppStore } from '@/lib/store';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_H = 52;

function timeToH(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h + m / 60;
}

function useCountdownTick(target: Date | null) {
  const [str, setStr] = useState('—');
  useEffect(() => {
    if (!target) { setStr('—'); return; }
    const tick = () => setStr(formatCountdown(target));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [target]);
  return str;
}

export default function OutageScreen() {
  const C = useTheme();
  const { prefs } = useAppStore();
  const today = todayDateStr();

  const { data: schedule, isLoading, refetch, isRefetching, error } = useQuery({
    queryKey: ['outage', prefs.outageGroup, today, prefs.outageSource],
    queryFn: () =>
      prefs.outageGroup
        ? fetchOutageSmart(prefs.outageGroup, today, prefs.outageSource)
        : Promise.resolve(null),
    enabled: !!prefs.outageGroup,
    refetchInterval: 300_000,
    retry: 1,
  });

  const windows: OutageWindow[] = schedule?.windows ?? [];
  const now = new Date();
  const nowH = now.getHours() + now.getMinutes() / 60;

  const currentWindow = windows.find((w) => {
    const s = parseTimeToday(w.start_time);
    const e = parseTimeToday(w.end_time);
    return now >= s && now <= e;
  });
  const isOutageNow = !!currentWindow;

  const nextEvent = currentWindow
    ? parseTimeToday(currentWindow.end_time)
    : windows.map((w) => parseTimeToday(w.start_time)).filter((d) => d > now).sort((a, b) => a.getTime() - b.getTime())[0] ?? null;

  const countdown = useCountdownTick(nextEvent);

  return (
    <View style={[s.container, { backgroundColor: C.bg }]}>
      <View style={[s.header, { borderBottomColor: C.separator }]}>
        <Text style={[s.headerTitle, { color: C.textPrimary }]}>Графік світла</Text>
        <Text style={[s.headerSub, { color: C.textSecondary }]}>
          {prefs.outageGroup
            ? `Група ${prefs.outageGroup} · ${prefs.outageSource === 'city' ? 'Київ' : 'Київська обл.'} · ДТЕК`
            : 'Налаштуйте групу у вкладці «Більше»'}
        </Text>
      </View>

      {prefs.outageGroup && (
        <View style={[
          s.statusCard,
          { borderColor: isOutageNow ? C.dangerBorder : C.safeBorder, backgroundColor: isOutageNow ? C.dangerDim : C.safeDim },
        ]}>
          <View style={s.statusLeft}>
            <Ionicons name={isOutageNow ? 'flash-off' : 'flash'} size={20} color={isOutageNow ? C.danger : C.safe} />
            <View>
              <Text style={[s.statusTitle, { color: isOutageNow ? C.danger : C.safe }]}>
                {isOutageNow ? 'Зараз немає світла' : 'Світло є'}
              </Text>
              {nextEvent && (
                <Text style={[s.statusSub, { color: C.textSecondary }]}>
                  {isOutageNow ? 'Відновлення через ' : 'Наступне відключення через '}
                  <Text style={{ color: C.textPrimary, fontWeight: '600' }}>{countdown}</Text>
                </Text>
              )}
            </View>
          </View>
          {currentWindow && (
            <View style={[
              s.typePill,
              currentWindow.type === 'definite'
                ? { backgroundColor: C.danger }
                : { backgroundColor: C.warningDim, borderWidth: StyleSheet.hairlineWidth, borderColor: C.warning },
            ]}>
              <Text style={[s.typePillText, { color: currentWindow.type === 'definite' ? '#fff' : C.textPrimary }]}>
                {currentWindow.type === 'definite' ? 'Точно' : 'Можливо'}
              </Text>
            </View>
          )}
        </View>
      )}

      {!prefs.outageGroup ? (
        <View style={s.emptyState}>
          <Ionicons name="flash-outline" size={48} color={C.textMuted} />
          <Text style={[s.emptyTitle, { color: C.textPrimary }]}>Група не обрана</Text>
          <Text style={[s.emptyText, { color: C.textSecondary }]}>
            Перейдіть до вкладки «Більше» та вкажіть вашу групу відключень
          </Text>
        </View>
      ) : isLoading ? (
        <View style={s.center}>
          <ActivityIndicator color={C.blue} size="large" />
        </View>
      ) : error ? (
        <View style={s.emptyState}>
          <Ionicons name="cloud-offline-outline" size={48} color={C.textMuted} />
          <Text style={[s.emptyTitle, { color: C.textPrimary }]}>Не вдалось завантажити</Text>
          <Text style={[s.emptyText, { color: C.textSecondary }]}>
            {'Перевірте групу та джерело даних у вкладці «Більше»\n\n' + String((error as Error).message)}
          </Text>
        </View>
      ) : (
        <ScrollView
          style={s.timelineScroll}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={C.blue} />}
        >
          {/* Legend */}
          <View style={s.legend}>
            <View style={s.legendItem}>
              <View style={[s.legendDot, { backgroundColor: C.danger }]} />
              <Text style={[s.legendLabel, { color: C.textSecondary }]}>Точне відключення</Text>
            </View>
            <View style={s.legendItem}>
              <View style={[s.legendDot, { backgroundColor: C.warning }]} />
              <Text style={[s.legendLabel, { color: C.textSecondary }]}>Можливе відключення</Text>
            </View>
          </View>

          {/* Timeline */}
          <View style={s.timeline}>
            {HOURS.map((h) => (
              <View key={h} style={[s.hourRow, { height: HOUR_H }]}>
                <Text style={[s.hourLabel, { color: h === now.getHours() ? C.blue : C.textMuted }, h === now.getHours() && s.hourLabelNow]}>
                  {String(h).padStart(2, '0')}:00
                </Text>
                <View style={[s.hourLine, { backgroundColor: h === now.getHours() ? C.blue : C.separator }]} />
              </View>
            ))}

            {/* Blocks */}
            <View style={s.blocksLayer}>
              {windows.map((w, i) => {
                const top = timeToH(w.start_time) * HOUR_H;
                const height = Math.max((timeToH(w.end_time) - timeToH(w.start_time)) * HOUR_H, 6);
                const isDefinite = w.type === 'definite';
                return (
                  <View key={i} style={[
                    s.block,
                    { top, height, backgroundColor: isDefinite ? C.danger : C.warning },
                  ]}>
                    {height > 22 && (
                      <Text style={[s.blockText, { color: isDefinite ? '#fff' : C.bg }]}>
                        {w.start_time}–{w.end_time}
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>

            {/* Now indicator */}
            <View style={[s.nowIndicator, { top: nowH * HOUR_H }]}>
              <View style={[s.nowDot, { backgroundColor: C.blue }]} />
              <View style={[s.nowLine, { backgroundColor: C.blue }]} />
            </View>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 22, fontWeight: '700' },
  headerSub: { fontSize: 13, marginTop: 4 },
  statusCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    margin: 16, borderRadius: 14, padding: 16, borderWidth: StyleSheet.hairlineWidth, gap: 12,
  },
  statusLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  statusTitle: { fontSize: 16, fontWeight: '600' },
  statusSub: { fontSize: 12, marginTop: 2 },
  typePill: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  typePillText: { fontSize: 12, fontWeight: '600' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '600' },
  emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  timelineScroll: { flex: 1 },
  legend: { flexDirection: 'row', gap: 20, paddingHorizontal: 20, paddingVertical: 14 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 3 },
  legendLabel: { fontSize: 12 },
  timeline: { marginLeft: 20, position: 'relative', paddingBottom: 40 },
  hourRow: { flexDirection: 'row', alignItems: 'flex-start', paddingTop: 6 },
  hourLabel: { width: 44, fontSize: 11, fontWeight: '500' },
  hourLabelNow: { fontWeight: '700' },
  hourLine: { flex: 1, height: StyleSheet.hairlineWidth, marginRight: 16, marginTop: 7 },
  blocksLayer: { position: 'absolute', left: 52, right: 16, top: 0, bottom: 0 },
  block: { position: 'absolute', left: 0, right: 0, borderRadius: 5, paddingHorizontal: 8, paddingVertical: 3, justifyContent: 'center' },
  blockText: { fontSize: 11, fontWeight: '700' },
  nowIndicator: { position: 'absolute', left: 44, right: 0, flexDirection: 'row', alignItems: 'center', zIndex: 10 },
  nowDot: { width: 8, height: 8, borderRadius: 4, marginLeft: -4 },
  nowLine: { flex: 1, height: 2, marginRight: 16 },
});
