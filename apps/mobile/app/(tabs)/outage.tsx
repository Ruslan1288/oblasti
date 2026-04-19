import { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  ScrollView,
  RefreshControl,
  Platform,
  TouchableOpacity,
  Linking,
  Modal,
  FlatList,
  SafeAreaView,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { useLargeTitle } from '@/hooks/useLargeTitle';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { UKRAINE_OBLASTS } from '@/constants/ukraine-map';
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
import { OBLAST_GROUPS, CITY_GROUPS } from '@/constants/outage-groups';
import { usePulse } from '@/hooks/usePulse';
import { useIsDark } from '@/hooks/useIsDark';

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

// ─── Hour Grid ────────────────────────────────────────────────────────────────

type HourStatus = 'on' | 'definite' | 'possible';

function getHourStatus(h: number, windows: OutageWindow[]): HourStatus {
  for (const w of windows) {
    const start = parseInt(w.start_time);
    const end = w.end_time === '24:00' ? 24 : parseInt(w.end_time);
    if (h >= start && h < end) return w.type === 'definite' ? 'definite' : 'possible';
  }
  return 'on';
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);

function HourGrid({ windows, isToday }: { windows: OutageWindow[]; isToday: boolean }) {
  const C = useTheme();
  const nowH = new Date().getHours();
  const blueAlpha = useMemo(() => C.blue + '18', [C.blue]);

  const bgColor: Record<HourStatus, string> = {
    on: C.safeDim,
    definite: C.danger,
    possible: C.warning,
  };
  const fgColor: Record<HourStatus, string> = {
    on: C.safe,
    definite: '#fff',
    possible: '#fff',
  };
  const legendDotColor: Record<HourStatus, string> = {
    on: C.safe,
    definite: C.danger,
    possible: C.warning,
  };

  return (
    /* Double-Bezel shell */
    <View
      style={[
        s.gridShell,
        { backgroundColor: C.surface, borderColor: C.surfaceBorder, ...Shadow.sm },
      ]}
    >
      <View style={[s.gridCore, { backgroundColor: C.surface }]}>
        <View style={s.gridRows}>
          {[0, 1, 2, 3].map((row) => (
            <View key={row} style={s.gridRow}>
              {[0, 1, 2, 3, 4, 5].map((col) => {
                const h = row * 6 + col;
                const status = getHourStatus(h, windows);
                const isCurrent = isToday && h === nowH;
                const isPast = isToday && h < nowH;
                return (
                  <View
                    key={h}
                    style={[
                      s.hourCell,
                      { backgroundColor: bgColor[status], opacity: isPast ? 0.38 : 1 },
                      isCurrent && {
                        backgroundColor: blueAlpha,
                        shadowColor: C.blue,
                        shadowOpacity: 0.45,
                        shadowRadius: 8,
                        shadowOffset: { width: 0, height: 2 },
                      },
                    ]}
                  >
                    <Text
                      style={[
                        s.hourLabel,
                        { color: isCurrent ? C.blue : fgColor[status] },
                        isCurrent && { fontWeight: '800' },
                      ]}
                    >
                      {String(h).padStart(2, '0')}
                    </Text>
                  </View>
                );
              })}
            </View>
          ))}
        </View>

        {/* Legend */}
        <View style={[s.legendRow, { borderTopColor: C.separator }]}>
          {[
            { status: 'on' as HourStatus, label: 'Є світло' },
            { status: 'definite' as HourStatus, label: 'Відключення' },
            { status: 'possible' as HourStatus, label: 'Можливе' },
          ].map(({ status, label }) => (
            <View key={status} style={s.legendItem}>
              <View style={[s.legendDot, { backgroundColor: legendDotColor[status] }]} />
              <Text style={[s.legendText, { color: C.textMuted }]}>{label}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function OutageSkeleton() {
  const C = useTheme();
  return (
    <View style={[s.gridShell, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
      <View style={[s.gridCore, { backgroundColor: C.surface, opacity: 0.35 }]}>
        <View style={s.gridRows}>
          {[0, 1, 2, 3].map((row) => (
            <View key={row} style={s.gridRow}>
              {[0, 1, 2, 3, 4, 5].map((col) => (
                <View key={col} style={[s.hourCell, { backgroundColor: C.surfaceBorder }]} />
              ))}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

// ─── Group Wizard ──────────────────────────────────────────────────────────────

const OBLAST_OPTIONS = [
  ...UKRAINE_OBLASTS.filter((o) => o.id !== 'crimea' && o.id !== 'sevastopol').map((o) => ({
    id: o.id,
    label: o.id === 'kyiv_city' ? 'Київ (місто)' : `${o.nameUk} область`,
  })),
];

const OPERATOR_URLS: Record<string, { label: string; url: string }> = {
  kyiv_city: { label: 'Yasno (ДТЕК КЕМ)', url: 'https://yasno.com.ua/check-address' },
  kyiv_oblast: { label: 'ДТЕК КРЕМ', url: 'https://www.dtek-krem.com.ua/ua/shutdowns' },
};
function googleSearchUrl(oblastLabel: string) {
  return `https://www.google.com/search?q=${encodeURIComponent(`графік відключень світла ${oblastLabel}`)}`;
}

function GroupWizard({ onSave }: { onSave: (group: string, oblastId: string) => void }) {
  const C = useTheme();
  const { prefs } = useAppStore();

  const [oblastId, setOblastId] = useState(prefs.outageOblastId ?? 'kyiv_oblast');
  const [oblastModal, setOblastModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);

  const isKyivCity = oblastId === 'kyiv_city';
  const groups = isKyivCity ? CITY_GROUPS : OBLAST_GROUPS;
  const oblastLabel = OBLAST_OPTIONS.find((o) => o.id === oblastId)?.label ?? 'Оберіть область';

  return (
    <ScrollView contentContainerStyle={s.wizardScroll} showsVerticalScrollIndicator={false}>
      {/* Icon + title */}
      <View style={[s.wizardIconShell, { backgroundColor: C.blueDim, borderColor: C.blue + '25' }]}>
        <Ionicons name="flash" size={28} color={C.blue} />
      </View>
      <Text style={[s.wizardEyebrow, { color: C.textMuted }]}>НАЛАШТУВАННЯ</Text>
      <Text style={[s.wizardTitle, { color: C.textPrimary }]}>Графік відключень</Text>
      <Text style={[s.wizardSub, { color: C.textSecondary }]}>Оберіть область і групу</Text>

      {/* Oblast picker — Double-Bezel */}
      <Text style={[s.fieldLabel, { color: C.textMuted }]}>ОБЛАСТЬ</Text>
      <TouchableOpacity
        style={[s.pickerShell, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}
        onPress={() => setOblastModal(true)}
        activeOpacity={0.8}
      >
        <View style={[s.pickerCore, { backgroundColor: C.surface }]}>
          <Text style={[Typography.body, { color: C.textPrimary, flex: 1 }]}>{oblastLabel}</Text>
          <View style={[s.pickerChevron, { backgroundColor: C.surfaceBorder + '80' }]}>
            <Ionicons name="chevron-down" size={13} color={C.textMuted} />
          </View>
        </View>
      </TouchableOpacity>

      {/* Links */}
      {(() => {
        const operator = OPERATOR_URLS[oblastId];
        const googleLink = { label: 'Пошук Google', url: googleSearchUrl(oblastLabel) };
        return [operator, googleLink].filter(Boolean).map((link) => (
          <TouchableOpacity
            key={link!.url}
            style={[s.linkRow, { backgroundColor: C.blueDim, borderColor: C.blue + '25' }]}
            onPress={() => Linking.openURL(link!.url)}
            activeOpacity={0.7}
          >
            <View style={[s.linkIcon, { backgroundColor: C.blue + '18' }]}>
              <Ionicons name="open-outline" size={13} color={C.blue} />
            </View>
            <Text style={[s.linkText, { color: C.blue }]}>Дізнатись групу → {link!.label}</Text>
          </TouchableOpacity>
        ));
      })()}

      {/* Group chips */}
      <Text style={[s.fieldLabel, { color: C.textMuted, marginTop: Space.xl }]}>
        ГРУПА ВІДКЛЮЧЕНЬ
      </Text>
      <View style={s.groupGrid}>
        {groups.map((g) => {
          const isSelected = selectedGroup === g;
          return (
            <TouchableOpacity
              key={g}
              style={[
                s.groupChip,
                isSelected
                  ? { backgroundColor: C.blue, borderColor: C.blue }
                  : { backgroundColor: C.surface, borderColor: C.surfaceBorder, ...Shadow.sm },
              ]}
              onPress={() => setSelectedGroup(isSelected ? null : g)}
              activeOpacity={0.7}
            >
              <Text style={[s.groupChipText, { color: isSelected ? '#fff' : C.textPrimary }]}>
                {g}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Save — Button-in-Button pill */}
      {selectedGroup && (
        <TouchableOpacity
          style={[s.savePill, { backgroundColor: C.blue }]}
          onPress={() => onSave(selectedGroup, oblastId)}
          activeOpacity={0.82}
        >
          <Text style={s.savePillText}>Зберегти групу {selectedGroup}</Text>
          <View style={s.savePillIcon}>
            <Ionicons name="checkmark" size={14} color={C.blue} />
          </View>
        </TouchableOpacity>
      )}

      <View style={{ height: 48 }} />

      {/* Oblast modal */}
      <Modal
        visible={oblastModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setOblastModal(false)}
      >
        <SafeAreaView style={[s.modal, { backgroundColor: C.bg }]}>
          <View style={s.modalHandleWrap}>
            <View style={[s.modalHandle, { backgroundColor: C.surfaceBorder }]} />
          </View>
          <View style={[s.modalHeader, { borderBottomColor: C.separator }]}>
            <Text style={[Typography.h3, { color: C.textPrimary }]}>Оберіть область</Text>
            <TouchableOpacity
              onPress={() => setOblastModal(false)}
              style={[s.modalCloseBtn, { backgroundColor: C.surfaceBorder + '80' }]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={16} color={C.textSecondary} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={OBLAST_OPTIONS}
            keyExtractor={(o) => o.id}
            ItemSeparatorComponent={() => (
              <View
                style={{
                  height: StyleSheet.hairlineWidth,
                  marginLeft: Space.xl,
                  backgroundColor: C.separator,
                }}
              />
            )}
            renderItem={({ item }) => {
              const isChosen = oblastId === item.id;
              return (
                <TouchableOpacity
                  style={[s.modalRow, isChosen && { backgroundColor: C.blueDim }]}
                  onPress={() => {
                    setOblastId(item.id);
                    setSelectedGroup(null);
                    setOblastModal(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      Typography.body,
                      {
                        color: isChosen ? C.blue : C.textPrimary,
                        flex: 1,
                        fontWeight: isChosen ? '600' : '400',
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                  {isChosen && <Ionicons name="checkmark" size={18} color={C.blue} />}
                </TouchableOpacity>
              );
            }}
          />
        </SafeAreaView>
      </Modal>
    </ScrollView>
  );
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
  const isDark = useIsDark();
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

        {/* Button-in-button change/close */}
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
                  {/* Eyebrow */}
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

                  {/* Main status */}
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

                  {/* Countdown */}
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
              <OutageSkeleton />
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

  // ── Header ──────────────────────────────────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingTop: Platform.OS === 'ios' ? 64 : 44,
    paddingHorizontal: Space.xl,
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
  headerSub: {
    fontSize: 13,
    marginTop: 3,
  },

  // Button-in-button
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

  // ── Segmented tabs ───────────────────────────────────────────────────────────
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
  segmentTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 999,
  },
  segmentText: { fontSize: 14 },

  scrollContent: { paddingHorizontal: Space.lg, paddingBottom: 56 },

  // ── Status Double-Bezel ──────────────────────────────────────────────────────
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
  typePill: {
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginLeft: 4,
  },
  typePillText: { fontSize: 10, fontWeight: '700', color: '#fff' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  statusTitle: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },
  statusSub: { fontSize: 13, marginLeft: 34 },

  // ── Hour Grid Double-Bezel ───────────────────────────────────────────────────
  gridShell: {
    borderRadius: 24,
    padding: 5,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Space.section,
  },
  gridCore: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
  },
  gridRows: {
    padding: Space.md,
    gap: Space.sm,
  },
  gridRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  hourCell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hourLabel: {
    fontSize: 13,
    fontWeight: '500',
  },

  // Legend
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Space.xl,
    paddingVertical: Space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Space.lg,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: 999 },
  legendText: { fontSize: 11, fontWeight: '500' },

  // ── Error Double-Bezel ───────────────────────────────────────────────────────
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

  // ── Wizard ───────────────────────────────────────────────────────────────────
  wizardScroll: { padding: Space.xl, paddingTop: Space.lg, alignItems: 'center' },
  wizardIconShell: {
    width: 64,
    height: 64,
    borderRadius: Radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Space.lg,
  },
  wizardEyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2, marginBottom: 6 },
  wizardTitle: { fontSize: 24, fontWeight: '700', letterSpacing: -0.5, marginBottom: 4 },
  wizardSub: { fontSize: 14, marginBottom: Space.xl },

  fieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    alignSelf: 'flex-start',
    marginBottom: Space.sm,
  },

  // Oblast picker Double-Bezel
  pickerShell: {
    borderRadius: Radius.xl,
    padding: 4,
    borderWidth: StyleSheet.hairlineWidth,
    width: '100%',
    marginBottom: Space.md,
  },
  pickerCore: {
    borderRadius: 17,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md + 2,
  },
  pickerChevron: {
    width: 24,
    height: 24,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Links
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    width: '100%',
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: Space.lg,
    marginBottom: Space.sm,
  },
  linkIcon: {
    width: 26,
    height: 26,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkText: { fontSize: 13, fontWeight: '500', flex: 1 },

  // Group chips
  groupGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.sm,
    width: '100%',
    marginBottom: Space.lg,
  },
  groupChip: {
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    borderRadius: 999,
    borderWidth: 1,
    minWidth: 64,
    alignItems: 'center',
  },
  groupChipText: { fontSize: 14, fontWeight: '500' },

  // Save pill — Button-in-Button
  savePill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingLeft: Space.xl,
    paddingRight: 4,
    paddingVertical: 4,
    width: '100%',
    justifyContent: 'center',
    gap: Space.sm,
  },
  savePillText: { fontSize: 15, fontWeight: '600', color: '#fff', flex: 1, textAlign: 'center' },
  savePillIcon: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Oblast modal
  modal: { flex: 1 },
  modalHandleWrap: { alignItems: 'center', paddingTop: Space.sm },
  modalHandle: { width: 36, height: 4, borderRadius: 2 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.xl,
    paddingVertical: Space.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.xl,
    paddingVertical: Space.md + 2,
    minHeight: 50,
  },
});
