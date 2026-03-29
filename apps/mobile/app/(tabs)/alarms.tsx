import { useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { fetchAlarms, type RegionStatus } from '@/lib/api';
import { useAppStore, type AlarmHistoryEntry } from '@/lib/store';
import { UkraineAlarmMap } from '@/components/UkraineAlarmMap';
import { Typography } from '@/constants/typography';
import { Space, Radius, Shadow } from '@/constants/spacing';

// ── Mock data for dev (shown when real API returns empty) ────────────
const MOCK_ACTIVE_NAMES = [
  'Дніпропетровська область',
  'Донецька область',
  'Запорізька область',
  'Луганська область',
  'Сумська область',
  'Харківська область',
  'Чернігівська область',
];

const MOCK_ALARMS: RegionStatus[] = MOCK_ACTIVE_NAMES.map((name) => ({
  oblast_uid:  name.toLowerCase().replace(/\s+/g, '_'),
  oblast_name: name,
  alert_type:  'AIR',
  started_at:  new Date(Date.now() - 25 * 60000).toISOString(),
  is_active:   true,
}));

const MOCK_HISTORY: AlarmHistoryEntry[] = [
  { timestamp: new Date(Date.now() - 25 * 60000), activeRegions: MOCK_ACTIVE_NAMES },
  { timestamp: new Date(Date.now() - 3 * 3600000), activeRegions: ['Київська область', 'Житомирська область', 'Чернігівська область'] },
  { timestamp: new Date(Date.now() - 3 * 3600000 + 42 * 60000), activeRegions: [] },
  { timestamp: new Date(Date.now() - 8 * 3600000), activeRegions: ['Харківська область', 'Донецька область', 'Луганська область', 'Запорізька область'] },
  { timestamp: new Date(Date.now() - 8 * 3600000 + 95 * 60000), activeRegions: [] },
];

function formatTs(date: Date): string {
  return (
    date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' }) +
    ' о ' +
    date.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })
  );
}

// ── Map skeleton ─────────────────────────────────────────────────────

function MapSkeleton({ height }: { height: number }) {
  const C = useTheme();
  return (
    <View style={[{ height, width: '100%', borderRadius: Radius.md, backgroundColor: C.surfaceBorder, opacity: 0.35 }]} />
  );
}

// ── Main screen ──────────────────────────────────────────────────────

export default function AlarmsScreen() {
  const C = useTheme();
  const { width } = useWindowDimensions();
  const mapWidth = width - Space.lg * 2 - Space.lg * 2; // card margin + card padding
  const { prefs, alarmHistory, pushAlarmHistory } = useAppStore();
  const prevActiveRef = useRef<string>('');

  const { data: rawAlarms, isLoading, refetch, isRefetching } = useQuery({
    queryKey:       ['alarms'],
    queryFn:        fetchAlarms,
    refetchInterval: 15_000,
  });

  const alarms = useMemo(() => {
    if (!rawAlarms) return MOCK_ALARMS;
    const hasActive = rawAlarms.some((a) => a.is_active);
    return hasActive ? rawAlarms : MOCK_ALARMS;
  }, [rawAlarms]);

  const displayHistory = alarmHistory.length > 0 ? alarmHistory : MOCK_HISTORY;

  useEffect(() => {
    if (!rawAlarms) return;
    const active = rawAlarms.filter((a) => a.is_active).map((a) => a.oblast_name).sort();
    const key = active.join(',');
    if (key !== prevActiveRef.current) {
      prevActiveRef.current = key;
      if (active.length > 0 || alarmHistory.length === 0) {
        pushAlarmHistory({ timestamp: new Date(), activeRegions: active });
      }
    }
  }, [rawAlarms]);

  const activeAlarms = alarms.filter((a) => a.is_active);
  const activeCount  = activeAlarms.length;
  const updatedAt    = new Date();

  return (
    <View style={[s.container, { backgroundColor: C.bg }]}>
      {/* Header */}
      <View style={[s.header, { borderBottomColor: C.separator }]}>
        <View>
          <Text style={[Typography.h2, { color: C.textPrimary }]}>Повітряна тривога</Text>
          <Text style={[Typography.bodySm, { color: C.textSecondary, marginTop: Space.xs }]}>
            Карта та історія
          </Text>
        </View>
        {activeCount > 0 && (
          <View style={[s.activeBadge, { backgroundColor: C.dangerDim, borderColor: C.dangerBorder }]}>
            <View style={[s.activeDot, { backgroundColor: C.danger }]} />
            <Text style={[Typography.label, { color: C.danger }]}>{activeCount}</Text>
          </View>
        )}
      </View>

      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={C.blue} />}
      >
        {/* Map card */}
        <Text style={[s.sectionLabel, { color: C.textMuted }]}>ТРИВОГА ЗАРАЗ</Text>
        <View style={[s.mapCard, { backgroundColor: C.surface, ...Shadow.sm }]}>
          {isLoading ? (
            <MapSkeleton height={mapWidth * 0.58} />
          ) : (
            <UkraineAlarmMap alarms={alarms} width={mapWidth} C={C} />
          )}
        </View>

        {/* Notification note */}
        <View style={[s.noteRow, { backgroundColor: C.blueDim, borderColor: C.blueMuted + '40' }]}>
          <Ionicons name="notifications-outline" size={15} color={C.blue} />
          <Text style={[Typography.labelSm, { color: C.blue, flex: 1 }]}>
            Сповіщення: {prefs.district ? `${prefs.district} район` : 'Київська область'}
          </Text>
        </View>

        {/* Live status block */}
        <View style={[s.statusBlock, { backgroundColor: C.surface, ...Shadow.sm }]}>
          <View style={s.statusBlockHeader}>
            <View style={[s.liveDot, { backgroundColor: activeCount > 0 ? C.danger : C.safe }]} />
            <Text style={[Typography.labelSm, { color: C.textMuted }]}>
              Оновлено {formatTs(updatedAt)}
            </Text>
          </View>
          {activeCount === 0 ? (
            <Text style={[Typography.body, { color: C.textSecondary }]}>
              Активних тривог немає
            </Text>
          ) : (
            <Text style={[Typography.body, { color: C.textPrimary, lineHeight: 22 }]}>
              {activeAlarms.map((a) => a.oblast_name).join(', ')}
            </Text>
          )}
        </View>

        {/* Refresh button */}
        <TouchableOpacity
          style={[s.refreshBtn, { backgroundColor: C.surface, ...Shadow.sm }]}
          onPress={() => refetch()}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Оновити дані тривог"
        >
          <Ionicons name="refresh" size={16} color={C.blue} />
          <Text style={[Typography.label, { color: C.blue }]}>Оновити</Text>
        </TouchableOpacity>

        {/* History */}
        {displayHistory.length > 0 && (
          <>
            <Text style={[s.sectionLabel, { color: C.textMuted, marginTop: Space.section }]}>
              ІСТОРІЯ
            </Text>
            <View style={[s.historyCard, { backgroundColor: C.surface, ...Shadow.sm }]}>
              {displayHistory.map((entry, i) => (
                <View key={i}>
                  {i > 0 && <View style={[s.sep, { backgroundColor: C.separator }]} />}
                  <View style={s.historyRow}>
                    {/* Timeline dot + vertical line */}
                    <View style={s.historyDotCol}>
                      <View style={[s.historyDot, { backgroundColor: entry.activeRegions.length > 0 ? C.danger : C.safe }]} />
                      {i < displayHistory.length - 1 && (
                        <View style={[s.historyLine, { backgroundColor: C.separator }]} />
                      )}
                    </View>
                    <View style={s.historyContent}>
                      <Text style={[Typography.labelSm, { color: C.textMuted, marginBottom: Space.xs }]}>
                        {formatTs(entry.timestamp)}
                      </Text>
                      <Text style={[Typography.body, { color: C.textPrimary }]}>
                        {entry.activeRegions.length === 0
                          ? 'Тривогу скасовано в усіх регіонах'
                          : entry.activeRegions.join(', ')}
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

// ── Styles ───────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    paddingTop:     Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: Space.xl,
    paddingBottom:  Space.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Space.xs + 2,
    borderRadius:  Radius.full,
    paddingHorizontal: Space.md,
    paddingVertical:   Space.sm,
    borderWidth:   StyleSheet.hairlineWidth,
  },
  activeDot: { width: 8, height: 8, borderRadius: Radius.full },

  content: { padding: Space.lg, paddingBottom: 48 },

  sectionLabel: {
    ...Typography.label,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom:  Space.md,
  },

  mapCard: {
    borderRadius: Radius.lg,
    overflow:     'hidden',
    marginBottom: Space.md,
    padding:      Space.lg,
    alignItems:   'center',
  },

  noteRow: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            Space.sm,
    paddingVertical:   Space.sm,
    paddingHorizontal: Space.md,
    borderRadius:   Radius.md,
    borderWidth:    StyleSheet.hairlineWidth,
    marginBottom:   Space.md,
  },

  statusBlock: {
    borderRadius: Radius.lg,
    padding:      Space.lg,
    marginBottom: Space.md,
    gap:          Space.sm,
  },
  statusBlockHeader: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  liveDot: { width: 8, height: 8, borderRadius: Radius.full },

  refreshBtn: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    gap:            Space.sm,
    borderRadius:   Radius.lg,
    paddingVertical: Space.md,
  },

  historyCard: {
    borderRadius: Radius.lg,
    overflow:     'hidden',
  },
  historyRow: {
    flexDirection: 'row',
    padding:       Space.lg,
    gap:           Space.md,
  },
  historyDotCol: {
    alignItems: 'center',
    paddingTop: Space.xs,
    width:      12,
  },
  historyDot: {
    width:        10,
    height:       10,
    borderRadius: Radius.full,
  },
  historyLine: {
    width:   2,
    flex:    1,
    marginTop: Space.xs,
    borderRadius: 1,
  },
  historyContent: { flex: 1 },
  sep: { height: StyleSheet.hairlineWidth, marginLeft: Space.lg + 12 + Space.md },
});
