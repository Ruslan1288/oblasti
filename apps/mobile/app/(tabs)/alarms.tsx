import { useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { useLargeTitle } from '@/hooks/useLargeTitle';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  fetchAlarms,
  fetchDistricts,
  fetchAlarmHistory,
  type RegionStatus,
  type DistrictStatus,
} from '@/lib/api';
import { useAppStore } from '@/lib/store';
import { UkraineAlarmMap } from '@/components/UkraineAlarmMap';
import { UKRAINE_OBLASTS } from '@/constants/ukraine-map';
import { KYIV_OBLAST_UID } from '@/constants/api';
import { Typography } from '@/constants/typography';
import { Space, Radius, Shadow } from '@/constants/spacing';
import { useShimmer } from '@/hooks/useShimmer';
import { usePulse } from '@/hooks/usePulse';
import { useIsDark } from '@/hooks/useIsDark';
import { QueryError } from '@/components/QueryError';
import { NotificationsSheet } from '@/components/NotificationsSheet';
import { OblastPopup } from '@/components/OblastPopup';

// ── Fallback data (shown only when API is unavailable) ────────────────────────

const FALLBACK_ALARM_NAMES = [
  'Дніпропетровська область',
  'Донецька область',
  'Запорізька область',
  'Луганська область',
  'Сумська область',
  'Харківська область',
  'Чернігівська область',
];
const FALLBACK_ALARMS: RegionStatus[] = FALLBACK_ALARM_NAMES.map((name) => ({
  oblast_uid: name.toLowerCase().replace(/\s+/g, '_'),
  oblast_name: name,
  alert_type: 'AIR' as const,
  started_at: new Date(Date.now() - 25 * 60000).toISOString(),
  is_active: true,
}));

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
}
function fmtDateTime(d: Date) {
  return (
    d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' }) +
    ' о ' +
    d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function AlarmsScreen() {
  const C = useTheme();
  const { width } = useWindowDimensions();
  const [notifySheet, setNotifySheet] = useState(false);
  const mapWidth = width - Space.lg * 2 - Space.lg * 2;
  const { prefs } = useAppStore();
  const [popup, setPopup] = useState<{ name: string; districts: DistrictStatus[] } | null>(null);

  const {
    data: rawAlarms,
    isLoading,
    isError: alarmsError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['alarms'],
    queryFn: fetchAlarms,
    refetchInterval: 15_000,
  });
  const { data: districts = [] } = useQuery<DistrictStatus[]>({
    queryKey: ['alarms-districts'],
    queryFn: fetchDistricts,
    refetchInterval: 15_000,
  });
  const { data: apiHistory = [] } = useQuery({
    queryKey: ['alarms-history'],
    queryFn: fetchAlarmHistory,
    refetchInterval: 30_000,
  });

  const alarms = useMemo(() => rawAlarms ?? FALLBACK_ALARMS, [rawAlarms]);

  const NONE = '__none__';
  const isNone = prefs.watchedOblasts.length === 1 && prefs.watchedOblasts[0] === NONE;
  const primaryId =
    !isNone && prefs.watchedOblasts.length === 1 ? prefs.watchedOblasts[0] : KYIV_OBLAST_UID;
  const primaryOblast = UKRAINE_OBLASTS.find((o) => o.id === primaryId) ?? null;
  const primaryStatus = useMemo(
    () =>
      primaryOblast
        ? alarms.find(
            (a) =>
              a.oblast_name === primaryOblast.nameUk ||
              a.oblast_name.includes(primaryOblast.nameMatch),
          ) ?? null
        : null,
    [alarms, primaryOblast],
  );

  const activeAlarms = alarms.filter((a) => a.is_active);
  const activeCount = activeAlarms.length;
  const statusActive = primaryStatus?.is_active ?? false;
  const pulseOpacity = usePulse(activeCount > 0);
  const _isDark = useIsDark();
  const { top: safeTop } = useSafeAreaInsets();
  const { onScroll, largeTitleOpacity, largeTitleTranslateY } = useLargeTitle();
  const shimmerOpacity = useShimmer();

  const handleOblastPress = useCallback(
    (name: string, d: DistrictStatus[]) => setPopup({ name, districts: d }),
    [],
  );

  return (
    <View style={[s.container, { backgroundColor: C.bg }]}>
      <Animated.ScrollView
        style={{ flex: 1 }}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={s.content}
        automaticallyAdjustContentInsets={false}
        contentInsetAdjustmentBehavior="never"
        contentInset={{ top: 0, bottom: 0 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={C.blue} />
        }
      >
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
            <Text style={[s.eyebrowLabel, { color: C.textMuted }]}>ТРИВОГИ</Text>
            <Text style={[s.headerTitle, { color: C.textPrimary }]}>Повітряна тривога</Text>
          </View>

          <View
            style={[
              s.badgeShell,
              {
                backgroundColor: activeCount > 0 ? C.dangerDim : C.safeDim,
                borderColor: activeCount > 0 ? C.dangerBorder : C.safe + '30',
              },
            ]}
          >
            <Animated.View
              style={[
                s.badgeDot,
                { backgroundColor: activeCount > 0 ? C.danger : C.safe, opacity: pulseOpacity },
              ]}
            />
            <Text style={[s.badgeText, { color: activeCount > 0 ? C.danger : C.safe }]}>
              {activeCount > 0 ? `${activeCount} тривог` : 'Спокійно'}
            </Text>
          </View>
        </Animated.View>

        {/* ── Error state ── */}
        {alarmsError && !rawAlarms && (
          <QueryError onRetry={refetch} message="Не вдалось завантажити тривоги" />
        )}

        {/* ── Map — Double-Bezel ── */}
        <View
          style={[
            s.mapShell,
            { backgroundColor: C.surface, borderColor: C.surfaceBorder, ...Shadow.sm },
          ]}
        >
          <View style={[s.mapCore, { backgroundColor: C.surface }]}>
            {isLoading ? (
              <Animated.View
                style={[
                  s.mapSkeleton,
                  {
                    height: mapWidth * 0.58,
                    backgroundColor: C.surfaceBorder,
                    opacity: shimmerOpacity,
                  },
                ]}
              />
            ) : (
              <UkraineAlarmMap
                alarms={alarms}
                districts={districts}
                width={mapWidth}
                C={C}
                onOblastPress={handleOblastPress}
              />
            )}
          </View>
        </View>

        {/* ── Notifications pill button ── */}
        <TouchableOpacity
          style={[s.notifyPill, { backgroundColor: C.blueDim, borderColor: C.blue + '25' }]}
          onPress={() => setNotifySheet(true)}
          activeOpacity={0.75}
        >
          <View style={[s.notifyIconWrap, { backgroundColor: C.blue + '18' }]}>
            <Ionicons name="notifications-outline" size={14} color={C.blue} />
          </View>
          <Text style={[s.notifyText, { color: C.blue }]}>
            {prefs.watchedOblasts.length === 0
              ? 'Сповіщення: всі регіони'
              : prefs.watchedOblasts.length === 1 && prefs.watchedOblasts[0] === '__none__'
                ? 'Сповіщення вимкнено'
                : `Сповіщення: ${prefs.watchedOblasts.length} регіони`}
          </Text>
          <View style={[s.notifyChevron, { backgroundColor: C.blue + '18' }]}>
            <Ionicons name="chevron-forward" size={12} color={C.blue} />
          </View>
        </TouchableOpacity>
        <NotificationsSheet visible={notifySheet} onClose={() => setNotifySheet(false)} />

        {/* ── Status block — Double-Bezel ── */}
        <View
          style={[
            s.statusShell,
            {
              backgroundColor: C.surface,
              borderColor: statusActive ? C.dangerBorder : C.surfaceBorder,
            },
          ]}
        >
          <View
            style={[s.statusCore, { backgroundColor: statusActive ? C.dangerDim : C.safeDim }]}
          >
            <View
              style={[
                s.statusEyebrow,
                { backgroundColor: (statusActive ? C.danger : C.safe) + '18' },
              ]}
            >
              <Animated.View
                style={[
                  s.eyebrowDot,
                  { backgroundColor: statusActive ? C.danger : C.safe, opacity: pulseOpacity },
                ]}
              />
              <Text style={[s.eyebrowText, { color: statusActive ? C.danger : C.safe }]}>
                {statusActive ? 'АКТИВНА ТРИВОГА' : 'ЗАРАЗ СПОКІЙНО'}
              </Text>
            </View>

            {primaryOblast && (
              <Text style={[s.statusOblastLabel, { color: statusActive ? C.danger : C.textMuted }]}>
                {primaryOblast.nameUk.toUpperCase()}
              </Text>
            )}

            {!statusActive ? (
              <Text style={[s.statusMain, { color: C.textPrimary }]}>Загроз не виявлено</Text>
            ) : (
              <Text style={[s.statusMain, { color: C.danger }]}>Тривога оголошена</Text>
            )}

            {primaryStatus?.started_at && statusActive && (
              <Text style={[s.statusSub, { color: C.textSecondary }]}>
                З {fmtTime(primaryStatus.started_at)}
              </Text>
            )}

            <Text style={[s.statusUpdated, { color: C.textMuted }]}>
              Оновлено {fmtDateTime(new Date())}
            </Text>
          </View>
        </View>

        {/* ── History timeline — Double-Bezel ── */}
        {apiHistory.length > 0 && (
          <>
            <View style={s.sectionHeader}>
              <View style={[s.sectionLine, { backgroundColor: C.separator }]} />
              <Text style={[s.sectionText, { color: C.textMuted }]}>Історія</Text>
              <View style={[s.sectionLine, { backgroundColor: C.separator }]} />
            </View>

            <View
              style={[
                s.histShell,
                { backgroundColor: C.surface, borderColor: C.surfaceBorder, ...Shadow.sm },
              ]}
            >
              <View style={[s.histCore, { backgroundColor: C.surface }]}>
                {apiHistory.map((entry, i) => {
                  const hasActive = entry.active_oblasts.length > 0;
                  return (
                    <View key={i} style={s.histRow}>
                      <View style={s.histSpine}>
                        <View
                          style={[s.histDot, { backgroundColor: hasActive ? C.danger : C.safe }]}
                        />
                        {i < apiHistory.length - 1 && (
                          <View style={[s.histLine, { backgroundColor: C.separator }]} />
                        )}
                      </View>
                      <View style={s.histContent}>
                        <Text style={[s.histTime, { color: C.textMuted }]}>
                          {fmtTime(entry.timestamp)}
                        </Text>
                        <Text
                          style={[
                            s.histBody,
                            { color: hasActive ? C.textPrimary : C.textSecondary },
                          ]}
                        >
                          {hasActive ? entry.active_oblasts.join(', ') : 'Тривогу скасовано'}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          </>
        )}
      </Animated.ScrollView>

      {popup && (
        <OblastPopup
          oblastName={popup.name}
          districts={popup.districts}
          onClose={() => setPopup(null)}
        />
      )}
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingTop: Platform.OS === 'ios' ? 64 : 44,
    paddingBottom: Space.xl,
  },
  eyebrowLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 1.2, marginBottom: 4 },
  headerTitle: { fontSize: 34, fontWeight: '700', letterSpacing: -0.5 },
  badgeShell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 4,
  },
  badgeDot: { width: 7, height: 7, borderRadius: 999 },
  badgeText: { fontSize: 12, fontWeight: '600', letterSpacing: 0.1 },
  content: { paddingHorizontal: Space.lg, paddingBottom: 56 },
  mapShell: {
    borderRadius: Radius.xxl,
    padding: 5,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Space.md,
    marginTop: Space.sm,
  },
  mapCore: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
    alignItems: 'center',
    padding: Space.lg,
  },
  mapSkeleton: { width: '100%', borderRadius: 12 },
  notifyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    borderRadius: 999,
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: 8,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Space.lg,
    alignSelf: 'flex-start',
  },
  notifyIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifyText: { fontSize: 13, fontWeight: '500', flex: 1 },
  notifyChevron: {
    width: 22,
    height: 22,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusShell: {
    borderRadius: Radius.xxl,
    padding: 5,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Space.xl,
  },
  statusCore: {
    borderRadius: Radius.xl,
    padding: Space.lg,
    gap: Space.sm,
    overflow: 'hidden',
  },
  statusEyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 5,
    marginBottom: 4,
  },
  eyebrowDot: { width: 6, height: 6, borderRadius: 3 },
  eyebrowText: { fontSize: 10, fontWeight: '700', letterSpacing: 1.0 },
  statusOblastLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.0, marginBottom: 2 },
  statusMain: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  statusSub: { fontSize: 13, lineHeight: 20 },
  statusUpdated: { fontSize: 11, marginTop: 4 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    marginBottom: Space.md,
  },
  sectionLine: { flex: 1, height: StyleSheet.hairlineWidth },
  sectionText: { fontSize: 11, fontWeight: '600', letterSpacing: 0.5 },
  histShell: {
    borderRadius: Radius.xxl,
    padding: 5,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Space.section,
  },
  histCore: { borderRadius: Radius.xl, overflow: 'hidden', paddingVertical: Space.sm },
  histRow: {
    flexDirection: 'row',
    paddingHorizontal: Space.lg,
    paddingVertical: Space.sm,
    gap: Space.md,
    minHeight: 52,
  },
  histSpine: { alignItems: 'center', width: 12, paddingTop: 6 },
  histDot: { width: 10, height: 10, borderRadius: 999 },
  histLine: { width: 2, flex: 1, marginTop: Space.xs, borderRadius: 1 },
  histContent: { flex: 1 },
  histTime: { fontSize: 11, fontWeight: '600', letterSpacing: 0.3, marginBottom: 3 },
  histBody: { fontSize: 14, lineHeight: 20 },
});
