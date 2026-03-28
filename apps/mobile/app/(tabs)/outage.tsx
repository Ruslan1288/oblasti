import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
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
import { Typography } from '@/constants/typography';
import { Space, Radius, Shadow } from '@/constants/spacing';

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

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function OutageSkeleton() {
  const C = useTheme();
  return (
    <View style={s.timelineScroll}>
      <View style={[s.skeletonCard, { backgroundColor: C.surface, ...Shadow.sm }]}>
        <View style={[s.skeletonLine, { width: 180, backgroundColor: C.surfaceBorder }]} />
        <View style={[s.skeletonLine, { width: 120, backgroundColor: C.surfaceBorder, marginTop: Space.sm }]} />
      </View>
      <View style={[s.skeletonTimeline, { backgroundColor: C.surface }]}>
        {[120, 80, 140, 60, 100].map((w, i) => (
          <View key={i} style={[s.skeletonRow, { backgroundColor: C.surfaceBorder, width: w }]} />
        ))}
      </View>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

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
    const start = parseTimeToday(w.start_time);
    const end   = parseTimeToday(w.end_time);
    return now >= start && now <= end;
  });
  const isOutageNow = !!currentWindow;

  const nextEvent = currentWindow
    ? parseTimeToday(currentWindow.end_time)
    : windows
        .map((w) => parseTimeToday(w.start_time))
        .filter((d) => d > now)
        .sort((a, b) => a.getTime() - b.getTime())[0] ?? null;

  const countdown = useCountdownTick(nextEvent);

  return (
    <View style={[s.container, { backgroundColor: C.bg }]}>
      {/* Header */}
      <View style={[s.header, { borderBottomColor: C.separator }]}>
        <Text style={[Typography.h2, { color: C.textPrimary }]}>Графік світла</Text>
        <Text style={[Typography.bodySm, { color: C.textSecondary, marginTop: Space.xs }]}>
          {prefs.outageGroup
            ? `Група ${prefs.outageGroup} · ${prefs.outageSource === 'city' ? 'Київ' : 'Київська обл.'} · ДТЕК`
            : 'Налаштуйте групу у вкладці «Профіль»'}
        </Text>
      </View>

      {/* Status card */}
      {prefs.outageGroup && !isLoading && !error && (
        <View style={[
          s.statusCard,
          Shadow.sm,
          { backgroundColor: isOutageNow ? C.dangerDim : C.safeDim },
        ]}>
          <View style={[s.statusAccent, { backgroundColor: isOutageNow ? C.danger : C.safe }]} />
          <View style={s.statusLeft}>
            <Ionicons
              name={isOutageNow ? 'flash-off' : 'flash'}
              size={20}
              color={isOutageNow ? C.danger : C.safe}
            />
            <View>
              <Text style={[Typography.h3, { color: isOutageNow ? C.danger : C.safe }]}>
                {isOutageNow ? 'Зараз немає світла' : 'Світло є'}
              </Text>
              {nextEvent && (
                <Text style={[Typography.labelSm, { color: C.textSecondary, marginTop: 2 }]}>
                  {isOutageNow ? 'Відновлення через ' : 'Наступне відключення через '}
                  <Text style={{ color: C.textPrimary, fontWeight: '700' }}>{countdown}</Text>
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
              <Text style={[Typography.labelSm, { color: currentWindow.type === 'definite' ? '#fff' : C.textPrimary }]}>
                {currentWindow.type === 'definite' ? 'Точно' : 'Можливо'}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Content states */}
      {!prefs.outageGroup ? (
        <View style={s.emptyState}>
          <Ionicons name="flash-outline" size={48} color={C.textMuted} />
          <Text style={[Typography.h3, { color: C.textPrimary }]}>Група не обрана</Text>
          <Text style={[Typography.body, { color: C.textSecondary, textAlign: 'center' }]}>
            Перейдіть до вкладки «Профіль» та вкажіть вашу групу відключень
          </Text>
        </View>
      ) : isLoading ? (
        <OutageSkeleton />
      ) : error ? (
        <View style={s.emptyState}>
          <Ionicons name="cloud-offline-outline" size={48} color={C.textMuted} />
          <Text style={[Typography.h3, { color: C.textPrimary }]}>Не вдалось завантажити</Text>
          <Text style={[Typography.bodySm, { color: C.textSecondary, textAlign: 'center' }]}>
            {'Перевірте групу та джерело даних у вкладці «Профіль»\n\n' + String((error as Error).message)}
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
              <Text style={[Typography.labelSm, { color: C.textSecondary }]}>Точне відключення</Text>
            </View>
            <View style={s.legendItem}>
              <View style={[s.legendDot, { backgroundColor: C.warning }]} />
              <Text style={[Typography.labelSm, { color: C.textSecondary }]}>Можливе відключення</Text>
            </View>
          </View>

          {/* Timeline */}
          <View style={s.timeline}>
            {HOURS.map((h) => {
              const isNowHour = h === now.getHours();
              return (
                <View key={h} style={[s.hourRow, { height: HOUR_H }]}>
                  <Text style={[
                    s.hourLabel,
                    { color: isNowHour ? C.blue : C.textMuted },
                    isNowHour && s.hourLabelNow,
                  ]}>
                    {String(h).padStart(2, '0')}:00
                  </Text>
                  <View style={[
                    s.hourLine,
                    { backgroundColor: isNowHour ? C.blue : C.separator },
                    isNowHour && { height: 1 },
                  ]} />
                </View>
              );
            })}

            {/* Outage blocks */}
            <View style={s.blocksLayer}>
              {windows.map((w, i) => {
                const top    = timeToH(w.start_time) * HOUR_H;
                const height = Math.max((timeToH(w.end_time) - timeToH(w.start_time)) * HOUR_H, 6);
                const isDefinite = w.type === 'definite';
                return (
                  <View
                    key={i}
                    style={[
                      s.block,
                      { top, height, backgroundColor: isDefinite ? C.dangerDim : C.warningDim, borderLeftColor: isDefinite ? C.danger : C.warning },
                    ]}
                  >
                    {height > 22 && (
                      <Text style={[s.blockText, { color: isDefinite ? C.danger : C.warning }]}>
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

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container: { flex: 1 },

  header: {
    paddingTop:        Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: Space.xl,
    paddingBottom:     Space.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },

  // Status card
  statusCard: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    margin:         Space.lg,
    borderRadius:   Radius.lg,
    paddingRight:   Space.lg,
    paddingVertical: Space.lg,
    gap:            Space.md,
    overflow:       'hidden',
  },
  statusAccent: {
    width:                     4,
    alignSelf:                 'stretch',
    borderTopLeftRadius:       Radius.lg,
    borderBottomLeftRadius:    Radius.lg,
    marginRight:               Space.md,
  },
  statusLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Space.md },
  typePill: {
    borderRadius:   Radius.md,
    paddingHorizontal: Space.md,
    paddingVertical:   Space.xs,
  },

  // Empty / error
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: Space.md },

  // Timeline
  timelineScroll: { flex: 1 },
  legend: {
    flexDirection:   'row',
    gap:             Space.xl,
    paddingHorizontal: Space.xl,
    paddingVertical:   Space.md,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Space.xs + 2 },
  legendDot:  { width: 10, height: 10, borderRadius: Radius.sm },

  timeline:      { marginLeft: Space.xl, position: 'relative', paddingBottom: 40 },
  hourRow:       { flexDirection: 'row', alignItems: 'flex-start', paddingTop: 6 },
  hourLabel:     { width: 44, ...Typography.caption, fontWeight: '500' },
  hourLabelNow:  { fontWeight: '700' },
  hourLine:      { flex: 1, height: StyleSheet.hairlineWidth, marginRight: Space.lg, marginTop: 7 },

  blocksLayer: { position: 'absolute', left: 52, right: Space.lg, top: 0, bottom: 0 },
  block: {
    position:        'absolute',
    left:            0,
    right:           0,
    borderRadius:    Radius.sm,
    borderLeftWidth: 3,
    paddingHorizontal: Space.sm,
    paddingVertical:   Space.xs,
    justifyContent:   'center',
  },
  blockText: { ...Typography.caption, fontWeight: '700' },

  nowIndicator: {
    position:      'absolute',
    left:          44,
    right:         0,
    flexDirection: 'row',
    alignItems:    'center',
    zIndex:        10,
  },
  nowDot:  { width: 8, height: 8, borderRadius: Radius.full, marginLeft: -4 },
  nowLine: { flex: 1, height: 2, marginRight: Space.lg },

  // Skeleton
  skeletonCard: {
    margin:         Space.lg,
    borderRadius:   Radius.lg,
    padding:        Space.lg,
    gap:            Space.sm,
  },
  skeletonLine: {
    height:       14,
    borderRadius: Radius.sm,
    opacity:      0.4,
  },
  skeletonTimeline: {
    marginHorizontal: Space.lg,
    borderRadius:     Radius.lg,
    padding:          Space.lg,
    gap:              Space.lg,
  },
  skeletonRow: {
    height:       10,
    borderRadius: Radius.sm,
    opacity:      0.3,
  },
});
