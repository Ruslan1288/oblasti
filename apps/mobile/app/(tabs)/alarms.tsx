import { useRef, useMemo, useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  ScrollView,
  Switch,
  TouchableOpacity,
  RefreshControl,
  useWindowDimensions,
  Platform,
  Modal,
  SafeAreaView,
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
import { requestPermissionsAndRegister } from '@/lib/notifications';
import type { ThemeColors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { Space, Radius, Shadow } from '@/constants/spacing';
import { BlurView } from 'expo-blur';
import { useShimmer } from '@/hooks/useShimmer';
import { usePulse } from '@/hooks/usePulse';
import { useIsDark } from '@/hooks/useIsDark';
import { QueryError } from '@/components/QueryError';

// ── Notifications Sheet ───────────────────────────────────────────────────────

function NotificationsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const C = useTheme();
  const { prefs, setNotifyAlarm, setNotifyCurfew, setNotifyOutage, setWatchedOblasts } =
    useAppStore();

  const ALL_IDS = UKRAINE_OBLASTS.map((o) => o.id);
  const NONE = '__none__';
  const isNone = prefs.watchedOblasts.length === 1 && prefs.watchedOblasts[0] === NONE;
  const allSelected = prefs.watchedOblasts.length === 0;
  const watched = isNone ? [] : allSelected ? ALL_IDS : prefs.watchedOblasts;

  const save = (next: string[]) => {
    const noRegions = next.length === 1 && next[0] === NONE;
    setWatchedOblasts(next);
    if (noRegions) setNotifyAlarm(false);
    else if (!prefs.notifyAlarm) setNotifyAlarm(true);
    // Конвертуємо friendly ID → nameUk.toLowerCase(), щоб співпадати з тим,
    // що бекенд отримує від alerts.in.ua (OblastTitle у нижньому регістрі).
    const oblastKeys = (noRegions ? [] : next).map((id) => {
      const oblast = UKRAINE_OBLASTS.find((o) => o.id === id);
      return oblast ? oblast.nameUk.toLowerCase() : id;
    });
    requestPermissionsAndRegister(oblastKeys).catch((e) => {
      console.warn('[push] register flow failed:', e);
    });
  };

  const toggleOblast = (id: string) => {
    const current = isNone ? [] : allSelected ? ALL_IDS : [...prefs.watchedOblasts];
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    save(next.length === ALL_IDS.length ? [] : next);
  };

  const toggleAll = () => save(allSelected ? [NONE] : []);

  const rows = [
    {
      icon: 'warning-outline' as const,
      label: 'Повітряна тривога',
      sub: 'Критичний звуковий сигнал',
      color: C.danger,
      bg: C.dangerDim,
      val: prefs.notifyAlarm,
      fn: setNotifyAlarm,
    },
    {
      icon: 'moon-outline' as const,
      label: 'Комендантська година',
      sub: 'Нагадування за 30 хвилин',
      color: C.textSecondary,
      bg: C.separator + '80',
      val: prefs.notifyCurfew,
      fn: setNotifyCurfew,
    },
    {
      icon: 'flash-outline' as const,
      label: 'Графік відключень',
      sub: 'Нагадування перед відключенням',
      color: C.warning,
      bg: C.warningDim ?? C.separator + '80',
      val: prefs.notifyOutage,
      fn: setNotifyOutage,
    },
  ];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[ns.sheet, { backgroundColor: C.bg }]}>
        {/* Sheet handle */}
        <View style={ns.handleWrap}>
          <View style={[ns.handle, { backgroundColor: C.surfaceBorder }]} />
        </View>

        <View style={[ns.header, { borderBottomColor: C.separator }]}>
          <Text style={[Typography.h3, { color: C.textPrimary }]}>Сповіщення</Text>
          <TouchableOpacity
            onPress={onClose}
            style={[ns.closeBtn, { backgroundColor: C.surfaceBorder + '80' }]}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={16} color={C.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={ns.content}>
          {/* Toggles — Double-Bezel */}
          <View style={[ns.shell, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
            <View style={[ns.core, { backgroundColor: C.surface }]}>
              {rows.map((r, i) => (
                <View key={r.label}>
                  {i > 0 && <View style={[ns.sep, { backgroundColor: C.separator }]} />}
                  <View style={ns.row}>
                    <View style={[ns.iconWrap, { backgroundColor: r.bg }]}>
                      <Ionicons name={r.icon} size={15} color={r.color} />
                    </View>
                    <View style={ns.rowContent}>
                      <Text style={[Typography.body, { color: C.textPrimary }]}>{r.label}</Text>
                      <Text style={[Typography.labelSm, { color: C.textMuted }]}>{r.sub}</Text>
                    </View>
                    <Switch
                      value={r.val}
                      onValueChange={r.fn}
                      trackColor={{ false: C.surfaceBorder, true: C.blue }}
                      thumbColor="#fff"
                      ios_backgroundColor={C.surfaceBorder}
                    />
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Regions */}
          <Text style={[ns.sectionTitle, { color: C.textMuted }]}>РЕГІОНИ ТРИВОГ</Text>
          <View style={[ns.shell, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
            <View style={[ns.core, { backgroundColor: C.surface }]}>
              <TouchableOpacity style={ns.row} onPress={toggleAll} activeOpacity={0.7}>
                <View style={ns.rowContent}>
                  <Text
                    style={[
                      Typography.body,
                      {
                        color: allSelected ? C.blue : C.textPrimary,
                        fontWeight: allSelected ? '600' : '400',
                      },
                    ]}
                  >
                    Всі регіони
                  </Text>
                </View>
                {allSelected && <Ionicons name="checkmark" size={18} color={C.blue} />}
              </TouchableOpacity>
              {UKRAINE_OBLASTS.map((oblast) => {
                const checked = watched.includes(oblast.id);
                return (
                  <View key={oblast.id}>
                    <View style={[ns.sep, { backgroundColor: C.separator }]} />
                    <TouchableOpacity
                      style={ns.row}
                      onPress={() => toggleOblast(oblast.id)}
                      activeOpacity={0.7}
                    >
                      <View style={ns.rowContent}>
                        <Text
                          style={[
                            Typography.body,
                            {
                              color: checked ? C.blue : C.textPrimary,
                              fontWeight: checked ? '600' : '400',
                            },
                          ]}
                        >
                          {oblast.nameUk}
                        </Text>
                      </View>
                      {checked && <Ionicons name="checkmark" size={18} color={C.blue} />}
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </View>
          <View style={{ height: 40 }} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const ns = StyleSheet.create({
  sheet: { flex: 1 },
  handleWrap: { alignItems: 'center', paddingTop: Space.sm },
  handle: { width: 36, height: 4, borderRadius: 2 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.xl,
    paddingVertical: Space.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { padding: Space.lg },
  sectionTitle: {
    ...Typography.labelSm,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: Space.xl,
    marginBottom: Space.sm,
    marginLeft: Space.xs,
  },
  shell: {
    borderRadius: Radius.xl,
    padding: 4,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 0,
  },
  core: { borderRadius: 17, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md + 2,
    gap: Space.md,
    minHeight: 56,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowContent: { flex: 1 },
  sep: { height: StyleSheet.hairlineWidth, marginLeft: Space.lg },
});

// ── Mock data ─────────────────────────────────────────────────────────────────

// Fallback — показується ТІЛЬКИ коли API недоступний (мережева помилка)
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

// ── Oblast popup ──────────────────────────────────────────────────────────────

function OblastPopup({
  oblastName,
  districts,
  onClose,
}: {
  oblastName: string;
  districts: DistrictStatus[];
  onClose: () => void;
}) {
  const C = useTheme();
  const isDark = useIsDark();
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={p.overlay} activeOpacity={1} onPress={onClose}>
        <BlurView tint={isDark ? 'dark' : 'light'} intensity={40} style={StyleSheet.absoluteFill} />
        <TouchableOpacity
          activeOpacity={1}
          style={[p.shell, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}
        >
          <View style={[p.core, { backgroundColor: C.surface }]}>
            <View style={p.cardHeader}>
              <Text style={[Typography.h3, { color: C.textPrimary, flex: 1 }]}>{oblastName}</Text>
              <TouchableOpacity
                onPress={onClose}
                style={[p.closeBtn, { backgroundColor: C.surfaceBorder + '80' }]}
              >
                <Ionicons name="close" size={16} color={C.textSecondary} />
              </TouchableOpacity>
            </View>
            {districts.length === 0 ? (
              <View
                style={[p.badge, { backgroundColor: C.dangerDim, borderColor: C.dangerBorder }]}
              >
                <View style={[p.dot, { backgroundColor: C.danger }]} />
                <Text style={[Typography.label, { color: C.danger }]}>Тривога по всій області</Text>
              </View>
            ) : (
              <>
                <Text
                  style={[Typography.labelSm, { color: C.textSecondary, marginBottom: Space.sm }]}
                >
                  Тривога в районах:
                </Text>
                {districts.map((d) => (
                  <View key={d.district_uid} style={p.districtItem}>
                    <View style={[p.dot, { backgroundColor: C.danger }]} />
                    <View>
                      <Text style={[Typography.label, { color: C.textPrimary }]}>
                        {d.district_name}
                      </Text>
                      {d.raion_name ? (
                        <Text style={[Typography.labelSm, { color: C.textSecondary }]}>
                          {d.raion_name}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ))}
              </>
            )}
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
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
    isRefetching,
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

  const alarms = useMemo(() => {
    // Показуємо реальні дані завжди коли API відповів (навіть якщо тривог немає)
    // Fallback тільки при мережевій помилці (rawAlarms === undefined)
    return rawAlarms ?? FALLBACK_ALARMS;
  }, [rawAlarms]);

  const activeAlarms = alarms.filter((a) => a.is_active);
  const activeCount = activeAlarms.length;
  const pulseOpacity = usePulse(activeCount > 0);
  const isDark = useIsDark();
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
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={C.blue} />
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

          {/* Active count badge */}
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
          {/* Button-in-button trailing chevron */}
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
              borderColor: activeCount > 0 ? C.dangerBorder : C.surfaceBorder,
            },
          ]}
        >
          <View
            style={[s.statusCore, { backgroundColor: activeCount > 0 ? C.dangerDim : C.safeDim }]}
          >
            {/* Eyebrow */}
            <View
              style={[
                s.statusEyebrow,
                { backgroundColor: (activeCount > 0 ? C.danger : C.safe) + '18' },
              ]}
            >
              <Animated.View
                style={[
                  s.eyebrowDot,
                  { backgroundColor: activeCount > 0 ? C.danger : C.safe, opacity: pulseOpacity },
                ]}
              />
              <Text style={[s.eyebrowText, { color: activeCount > 0 ? C.danger : C.safe }]}>
                {activeCount > 0 ? 'АКТИВНА ТРИВОГА' : 'ЗАРАЗ СПОКІЙНО'}
              </Text>
            </View>

            {activeCount === 0 ? (
              <Text style={[s.statusMain, { color: C.textPrimary }]}>Загроз не виявлено</Text>
            ) : (
              <>
                <Text style={[s.statusMain, { color: C.danger }]}>
                  {activeCount}{' '}
                  {activeCount === 1 ? 'область' : activeCount < 5 ? 'області' : 'областей'}
                </Text>
                <Text style={[s.statusSub, { color: C.textSecondary }]} numberOfLines={3}>
                  {activeAlarms.map((a) => a.oblast_name).join(' · ')}
                </Text>
              </>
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
                      {/* Timeline spine */}
                      <View style={s.histSpine}>
                        <View
                          style={[s.histDot, { backgroundColor: hasActive ? C.danger : C.safe }]}
                        />
                        {i < apiHistory.length - 1 && (
                          <View style={[s.histLine, { backgroundColor: C.separator }]} />
                        )}
                      </View>
                      {/* Content */}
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

  // Large title header
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingTop: Platform.OS === 'ios' ? 64 : 44,
    paddingBottom: Space.xl,
  },
  eyebrowLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.5,
  },

  // Active badge pill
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

  // Map Double-Bezel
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

  // Notifications pill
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
  notifyText: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  notifyChevron: {
    width: 22,
    height: 22,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Status Double-Bezel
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
  statusMain: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  statusSub: { fontSize: 13, lineHeight: 20 },
  statusUpdated: { fontSize: 11, marginTop: 4 },

  // Section divider with lines
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    marginBottom: Space.md,
  },
  sectionLine: { flex: 1, height: StyleSheet.hairlineWidth },
  sectionText: { fontSize: 11, fontWeight: '600', letterSpacing: 0.5 },

  // History Double-Bezel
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

const p = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  shell: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 5,
    borderWidth: StyleSheet.hairlineWidth,
  },
  core: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Space.xl,
    gap: Space.md,
    paddingBottom: 40,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Space.sm },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    padding: Space.md,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  districtItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.md,
    paddingVertical: Space.xs,
  },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
});
