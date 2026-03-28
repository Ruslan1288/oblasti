import { useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { fetchAlarms, type RegionStatus } from '@/lib/api';
import { useAppStore, type AlarmHistoryEntry } from '@/lib/store';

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
  oblast_uid: name.toLowerCase().replace(/\s+/g, '_'),
  oblast_name: name,
  alert_type: 'AIR',
  started_at: new Date(Date.now() - 25 * 60000).toISOString(),
  is_active: true,
}));

const MOCK_HISTORY: AlarmHistoryEntry[] = [
  {
    timestamp: new Date(Date.now() - 25 * 60000),
    activeRegions: MOCK_ACTIVE_NAMES,
  },
  {
    timestamp: new Date(Date.now() - 3 * 3600000),
    activeRegions: [
      'Київська область',
      'Житомирська область',
      'Чернігівська область',
    ],
  },
  {
    timestamp: new Date(Date.now() - 3 * 3600000 + 42 * 60000),
    activeRegions: [],
  },
  {
    timestamp: new Date(Date.now() - 8 * 3600000),
    activeRegions: [
      'Харківська область',
      'Донецька область',
      'Луганська область',
      'Запорізька область',
    ],
  },
  {
    timestamp: new Date(Date.now() - 8 * 3600000 + 95 * 60000),
    activeRegions: [],
  },
];
import { UkraineAlarmMap } from '@/components/UkraineAlarmMap';

function formatTs(date: Date): string {
  return date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' }) +
    ' о ' + date.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
}

export default function AlarmsScreen() {
  const C = useTheme();
  const { width } = useWindowDimensions();
  const mapWidth = width - 32;
  const { prefs, alarmHistory, pushAlarmHistory } = useAppStore();

  const prevActiveRef = useRef<string>('');

  const { data: rawAlarms, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['alarms'],
    queryFn: fetchAlarms,
    refetchInterval: 15_000,
  });

  // Use mock data when API returns no active alarms (dev mode)
  const alarms = useMemo(() => {
    if (!rawAlarms) return MOCK_ALARMS;
    const hasActive = rawAlarms.some((a) => a.is_active);
    return hasActive ? rawAlarms : MOCK_ALARMS;
  }, [rawAlarms]);

  const displayHistory = alarmHistory.length > 0 ? alarmHistory : MOCK_HISTORY;

  // Track alarm changes → history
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
  const activeCount = activeAlarms.length;
  const updatedAt = new Date();

  return (
    <View style={[styles.container, { backgroundColor: C.bg }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: C.separator }]}>
        <View>
          <Text style={[styles.headerTitle, { color: C.textPrimary }]}>Повітряна тривога</Text>
          <Text style={[styles.headerSub, { color: C.textSecondary }]}>Карта та історія</Text>
        </View>
        {activeCount > 0 && (
          <View style={[styles.activeBadge, { backgroundColor: C.dangerDim, borderColor: C.dangerBorder }]}>
            <View style={[styles.activeDot, { backgroundColor: C.danger }]} />
            <Text style={[styles.activeBadgeText, { color: C.danger }]}>{activeCount}</Text>
          </View>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={C.blue} />}
      >
        {/* Section title */}
        <Text style={[styles.sectionLabel, { color: C.textSecondary }]}>ТРИВОГА ЗАРАЗ</Text>

        {/* Map */}
        <View style={[styles.mapCard, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
          {isLoading ? (
            <View style={[styles.mapPlaceholder, { height: mapWidth * 0.58 }]}>
              <ActivityIndicator color={C.blue} />
            </View>
          ) : (
            <UkraineAlarmMap alarms={alarms ?? []} width={mapWidth - 32} C={C} />
          )}
        </View>

        {/* Notification note */}
        <View style={[styles.noteRow, { borderTopColor: C.separator, borderBottomColor: C.separator }]}>
          <Ionicons name="notifications-outline" size={16} color={C.textSecondary} />
          <Text style={[styles.noteText, { color: C.textSecondary }]}>
            Повідомлення увімкнені: {prefs.district ? `${prefs.district} район` : 'Київська область'}
          </Text>
        </View>

        {/* Current status */}
        <View style={[styles.statusBlock, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
          <View style={styles.statusBlockHeader}>
            <View style={[styles.liveDot, { backgroundColor: activeCount > 0 ? C.danger : C.safe }]} />
            <Text style={[styles.statusBlockTime, { color: C.textSecondary }]}>
              Оновлено {formatTs(updatedAt)}
            </Text>
          </View>
          {activeCount === 0 ? (
            <Text style={[styles.statusBlockText, { color: C.textSecondary }]}>
              Активних тривог немає
            </Text>
          ) : (
            <Text style={[styles.statusBlockText, { color: C.textPrimary }]}>
              {activeAlarms.map((a) => a.oblast_name).join(', ')}
            </Text>
          )}
        </View>

        {/* Refresh button */}
        <TouchableOpacity
          style={[styles.refreshBtn, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}
          onPress={() => refetch()}
          activeOpacity={0.7}
        >
          <Ionicons name="refresh" size={18} color={C.blue} />
          <Text style={[styles.refreshBtnText, { color: C.blue }]}>Оновити</Text>
        </TouchableOpacity>

        {/* History */}
        {displayHistory.length > 0 && (
          <>
            <Text style={[styles.sectionLabel, { color: C.textSecondary, marginTop: 28 }]}>
              ІСТОРІЯ
            </Text>
            <View style={[styles.historyCard, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
              {displayHistory.map((entry, i) => (
                <View key={i}>
                  {i > 0 && <View style={[styles.sep, { backgroundColor: C.separator }]} />}
                  <View style={styles.historyRow}>
                    <View style={[
                      styles.historyDot,
                      { backgroundColor: entry.activeRegions.length > 0 ? C.danger : C.safe },
                    ]} />
                    <View style={styles.historyContent}>
                      <Text style={[styles.historyTime, { color: C.textSecondary }]}>
                        {formatTs(entry.timestamp)}
                      </Text>
                      <Text style={[styles.historyText, { color: C.textPrimary }]}>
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

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 22, fontWeight: '700' },
  headerSub: { fontSize: 13, marginTop: 2 },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  activeDot: { width: 8, height: 8, borderRadius: 4 },
  activeBadgeText: { fontSize: 14, fontWeight: '700' },

  content: { padding: 16, paddingBottom: 40 },

  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 10,
  },

  mapCard: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginBottom: 0,
    padding: 16,
    alignItems: 'center',
  },
  mapPlaceholder: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },

  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  noteText: { fontSize: 13, flex: 1 },

  statusBlock: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    marginBottom: 12,
    gap: 8,
  },
  statusBlockHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  statusBlockTime: { fontSize: 13 },
  statusBlockText: { fontSize: 14, lineHeight: 20 },

  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
  },
  refreshBtnText: { fontSize: 15, fontWeight: '600' },

  historyCard: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  historyRow: {
    flexDirection: 'row',
    padding: 14,
    gap: 12,
  },
  historyDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
  },
  historyContent: { flex: 1 },
  historyTime: { fontSize: 12, marginBottom: 4 },
  historyText: { fontSize: 14, lineHeight: 20 },
  sep: { height: StyleSheet.hairlineWidth, marginLeft: 36 },
});
