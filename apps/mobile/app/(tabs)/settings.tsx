import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Switch,
  TouchableOpacity,
  Modal,
  FlatList,
  SafeAreaView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore, KYIV_OBLAST_DISTRICTS } from '@/lib/store';
import { UKRAINE_OBLASTS } from '@/constants/ukraine-map';
import type { ThemeColors } from '@/constants/colors';
import { Typography } from '@/constants/typography';
import { Space, Radius, Shadow } from '@/constants/spacing';

// ── Shared sub-components ─────────────────────────────────────────────────────

function SectionTitle({ title, C }: { title: string; C: ThemeColors }) {
  return (
    <Text style={[s.sectionTitle, { color: C.textMuted }]}>{title}</Text>
  );
}

function ListRow({
  icon, label, sublabel, value, onPress, right, C, danger,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  sublabel?: string;
  value?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  C: ThemeColors;
  danger?: boolean;
}) {
  const labelColor = danger ? C.danger : C.textPrimary;
  const Inner = (
    <View style={s.listRow}>
      <View style={[s.listRowIconWrap, { backgroundColor: danger ? C.dangerDim : C.separator + '80' }]}>
        <Ionicons name={icon} size={16} color={danger ? C.danger : C.textSecondary} />
      </View>
      <View style={s.listRowContent}>
        <Text style={[Typography.body, { color: labelColor }]}>{label}</Text>
        {sublabel && (
          <Text style={[Typography.labelSm, { color: C.textMuted, marginTop: 1 }]}>{sublabel}</Text>
        )}
      </View>
      {value !== undefined && (
        <Text style={[Typography.bodySm, { color: C.textSecondary }]}>{value}</Text>
      )}
      {right}
      {onPress && !right && (
        <Ionicons name="chevron-forward" size={15} color={C.textMuted} />
      )}
    </View>
  );
  return onPress
    ? <TouchableOpacity onPress={onPress} activeOpacity={0.7} accessibilityRole="button">{Inner}</TouchableOpacity>
    : Inner;
}

function ToggleRow({
  icon, label, sublabel, value, onToggle, C,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  sublabel?: string;
  value: boolean;
  onToggle: (v: boolean) => void;
  C: ThemeColors;
}) {
  return (
    <ListRow
      icon={icon} label={label} sublabel={sublabel} C={C}
      right={
        <Switch
          value={value}
          onValueChange={onToggle}
          trackColor={{ false: C.surfaceBorder, true: C.blue }}
          thumbColor="#fff"
          ios_backgroundColor={C.surfaceBorder}
        />
      }
    />
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const C = useTheme();
  const {
    prefs,
    setDistrict, setOutageGroup, setAddress,
    setNotifyAlarm, setNotifyCurfew, setNotifyOutage,
    setTheme, setOutageSource, setWatchedOblasts,
  } = useAppStore();

  const [districtModal,    setDistrictModal]    = useState(false);
  const [oblastModal,      setOblastModal]      = useState(false);
  const [draftWatched,     setDraftWatched]     = useState<string[]>([]);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);

  const ALL_IDS = UKRAINE_OBLASTS.map((o) => o.id);

  const openOblastModal = useCallback(() => {
    setDraftWatched(prefs.watchedOblasts.length === 0 ? ALL_IDS : [...prefs.watchedOblasts]);
    setOblastModal(true);
  }, [prefs.watchedOblasts]);

  const saveOblasts = useCallback(() => {
    const allSelected = draftWatched.length === ALL_IDS.length;
    setWatchedOblasts(allSelected ? [] : draftWatched);
    setOblastModal(false);
  }, [draftWatched, setWatchedOblasts]);

  const toggleOblast = useCallback((id: string) => {
    setDraftWatched((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }, []);

  const draftAllSelected = draftWatched.length === ALL_IDS.length;
  const toggleAll = useCallback(() => {
    setDraftWatched(draftAllSelected ? [] : ALL_IDS);
  }, [draftAllSelected]);

  const watchedLabel =
    prefs.watchedOblasts.length === 0 || prefs.watchedOblasts.length === UKRAINE_OBLASTS.length
      ? 'Всі регіони'
      : `${prefs.watchedOblasts.length} з ${UKRAINE_OBLASTS.length}`;

  const handleDownload = async () => {
    setDownloadProgress(0);
    for (let i = 10; i <= 100; i += 10) {
      await new Promise((r) => setTimeout(r, 180));
      setDownloadProgress(i);
    }
    setTimeout(() => setDownloadProgress(null), 2000);
  };

  const isDark = prefs.theme === 'dark';

  return (
    <View style={[s.container, { backgroundColor: C.bg }]}>
      {/* Header */}
      <View style={[s.header, { borderBottomColor: C.separator }]}>
        <Text style={[Typography.h2, { color: C.textPrimary }]}>Профіль</Text>
      </View>

      <ScrollView contentContainerStyle={s.content}>

        {/* ── Location ── */}
        <SectionTitle title="Локація" C={C} />
        <View style={[s.card, { backgroundColor: C.surface, ...Shadow.sm }]}>
          <ListRow
            icon="location-outline"
            label="Район"
            value={prefs.district || 'Не обрано'}
            onPress={() => setDistrictModal(true)}
            C={C}
          />
          <View style={[s.sep, { backgroundColor: C.separator }]} />
          <View style={s.listRow}>
            <View style={[s.listRowIconWrap, { backgroundColor: C.separator + '80' }]}>
              <Ionicons name="flash-outline" size={16} color={C.textSecondary} />
            </View>
            <View style={s.listRowContent}>
              <Text style={[Typography.body, { color: C.textPrimary }]}>Джерело графіку ДТЕК</Text>
            </View>
            <TouchableOpacity
              style={[s.segmentToggle, { borderColor: C.surfaceBorder, backgroundColor: C.bg }]}
              onPress={() => setOutageSource(prefs.outageSource === 'oblast' ? 'city' : 'oblast')}
              activeOpacity={0.8}
            >
              <View style={[s.segmentOption, prefs.outageSource === 'oblast' && { backgroundColor: C.blue }]}>
                <Text style={[Typography.caption, { color: prefs.outageSource === 'oblast' ? '#fff' : C.textMuted, fontWeight: '600' }]}>ОБЛ</Text>
              </View>
              <View style={[s.segmentOption, prefs.outageSource === 'city' && { backgroundColor: C.blue }]}>
                <Text style={[Typography.caption, { color: prefs.outageSource === 'city' ? '#fff' : C.textMuted, fontWeight: '600' }]}>КИЇВ</Text>
              </View>
            </TouchableOpacity>
          </View>
          <View style={[s.sep, { backgroundColor: C.separator }]} />
          <View style={s.inputRow}>
            <View style={[s.listRowIconWrap, { backgroundColor: C.separator + '80' }]}>
              <Ionicons name="home-outline" size={16} color={C.textSecondary} />
            </View>
            <View style={s.listRowContent}>
              <Text style={[Typography.labelSm, { color: C.textMuted, marginBottom: Space.xs }]}>Адреса</Text>
              <TextInput
                style={[Typography.body, s.input, { color: C.textPrimary, borderBottomColor: C.inputBorder }]}
                value={prefs.address}
                onChangeText={setAddress}
                placeholder="вул. Хрещатик, 1"
                placeholderTextColor={C.textMuted}
                returnKeyType="done"
                accessibilityLabel="Введіть адресу"
              />
            </View>
          </View>
          <View style={[s.sep, { backgroundColor: C.separator }]} />
          <View style={s.inputRow}>
            <View style={[s.listRowIconWrap, { backgroundColor: C.separator + '80' }]}>
              <Ionicons name="flash-outline" size={16} color={C.textSecondary} />
            </View>
            <View style={s.listRowContent}>
              <Text style={[Typography.labelSm, { color: C.textMuted, marginBottom: Space.xs }]}>Група відключень</Text>
              <TextInput
                style={[Typography.body, s.input, { color: C.textPrimary, borderBottomColor: C.inputBorder }]}
                value={prefs.outageGroup}
                onChangeText={setOutageGroup}
                placeholder="напр. 3.1"
                placeholderTextColor={C.textMuted}
                keyboardType="numbers-and-punctuation"
                returnKeyType="done"
                accessibilityLabel="Введіть групу відключень"
              />
            </View>
          </View>
        </View>

        {/* ── Appearance ── */}
        <SectionTitle title="Зовнішній вигляд" C={C} />
        <View style={[s.card, { backgroundColor: C.surface, ...Shadow.sm }]}>
          <View style={s.listRow}>
            <View style={[s.listRowIconWrap, { backgroundColor: C.separator + '80' }]}>
              <Ionicons name={isDark ? 'moon' : 'sunny-outline'} size={16} color={C.textSecondary} />
            </View>
            <Text style={[Typography.body, s.flexFill, { color: C.textPrimary }]}>
              {isDark ? 'Темна тема' : 'Світла тема'}
            </Text>
            <TouchableOpacity
              style={[s.segmentToggle, { borderColor: C.surfaceBorder, backgroundColor: C.bg }]}
              onPress={() => setTheme(isDark ? 'light' : 'dark')}
              activeOpacity={0.8}
              accessibilityRole="switch"
              accessibilityLabel={isDark ? 'Перемкнути на світлу тему' : 'Перемкнути на темну тему'}
            >
              <View style={[s.segmentOption, !isDark && { backgroundColor: C.blue }]}>
                <Ionicons name="sunny" size={14} color={!isDark ? '#fff' : C.textMuted} />
              </View>
              <View style={[s.segmentOption, isDark && { backgroundColor: C.blue }]}>
                <Ionicons name="moon" size={14} color={isDark ? '#fff' : C.textMuted} />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Notifications ── */}
        <SectionTitle title="Сповіщення" C={C} />
        <View style={[s.card, { backgroundColor: C.surface, ...Shadow.sm }]}>
          <ToggleRow
            icon="warning-outline"
            label="Повітряна тривога"
            sublabel="Критичний звуковий сигнал"
            value={prefs.notifyAlarm}
            onToggle={setNotifyAlarm}
            C={C}
          />
          <View style={[s.sep, { backgroundColor: C.separator }]} />
          <ListRow
            icon="map-outline"
            label="Регіони тривог"
            sublabel="Отримувати сповіщення"
            value={watchedLabel}
            onPress={openOblastModal}
            C={C}
          />
          <View style={[s.sep, { backgroundColor: C.separator }]} />
          <ToggleRow
            icon="moon-outline"
            label="Комендантська година"
            sublabel="Нагадування за 30 хвилин"
            value={prefs.notifyCurfew}
            onToggle={setNotifyCurfew}
            C={C}
          />
          <View style={[s.sep, { backgroundColor: C.separator }]} />
          <ToggleRow
            icon="flash-outline"
            label="Графік відключень"
            sublabel="Нагадування перед відключенням"
            value={prefs.notifyOutage}
            onToggle={setNotifyOutage}
            C={C}
          />
        </View>

        {/* ── Offline ── */}
        <SectionTitle title="Офлайн" C={C} />
        <View style={[s.card, { backgroundColor: C.surface, ...Shadow.sm }]}>
          <TouchableOpacity
            style={s.listRow}
            onPress={handleDownload}
            disabled={downloadProgress !== null}
            activeOpacity={0.7}
            accessibilityRole="button"
          >
            <View style={[s.listRowIconWrap, { backgroundColor: C.separator + '80' }]}>
              <Ionicons name="cloud-download-outline" size={16} color={C.textSecondary} />
            </View>
            <View style={s.listRowContent}>
              <Text style={[Typography.body, { color: C.textPrimary }]}>
                {downloadProgress !== null ? `Завантаження... ${downloadProgress}%` : 'Офлайн-карта укриттів'}
              </Text>
              <Text style={[Typography.labelSm, { color: C.textMuted, marginTop: 1 }]}>
                Доступ без інтернету
              </Text>
            </View>
            {downloadProgress === null
              ? <Ionicons name="chevron-forward" size={15} color={C.textMuted} />
              : <Text style={[Typography.label, { color: C.blue }]}>{downloadProgress}%</Text>
            }
          </TouchableOpacity>
          {downloadProgress !== null && (
            <View style={[s.progressBar, { backgroundColor: C.surfaceBorder }]}>
              <View style={[s.progressFill, { width: `${downloadProgress}%` as any, backgroundColor: C.blue }]} />
            </View>
          )}
        </View>

        {/* ── About ── */}
        <SectionTitle title="Про застосунок" C={C} />
        <View style={[s.card, { backgroundColor: C.surface, ...Shadow.sm }]}>
          <ListRow icon="information-circle-outline" label="Версія" value="1.0.0" C={C} />
          <View style={[s.sep, { backgroundColor: C.separator }]} />
          <ListRow
            icon="shield-checkmark-outline"
            label="Київщина Безпека"
            sublabel="Слава Україні"
            C={C}
          />
        </View>

        <View style={s.footer} />
      </ScrollView>

      {/* ── District modal ── */}
      <Modal
        visible={districtModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setDistrictModal(false)}
      >
        <SafeAreaView style={[s.modal, { backgroundColor: C.bg }]}>
          <View style={[s.modalHeader, { borderBottomColor: C.separator }]}>
            <Text style={[Typography.h3, { color: C.textPrimary }]}>Оберіть район</Text>
            <TouchableOpacity
              onPress={() => setDistrictModal(false)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Закрити"
            >
              <Ionicons name="close" size={22} color={C.textSecondary} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={KYIV_OBLAST_DISTRICTS as unknown as string[]}
            keyExtractor={(item) => item}
            ItemSeparatorComponent={() => (
              <View style={[s.sep, { marginLeft: Space.xl, backgroundColor: C.separator }]} />
            )}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[s.pickerRow, prefs.district === item && { backgroundColor: C.blueDim }]}
                onPress={() => { setDistrict(item); setDistrictModal(false); }}
                accessibilityRole="radio"
                accessibilityState={{ selected: prefs.district === item }}
              >
                <Text style={[
                  Typography.body,
                  { color: prefs.district === item ? C.blue : C.textPrimary },
                  prefs.district === item && { fontWeight: '600' },
                ]}>
                  {item}
                </Text>
                {prefs.district === item && (
                  <Ionicons name="checkmark" size={18} color={C.blue} />
                )}
              </TouchableOpacity>
            )}
          />
        </SafeAreaView>
      </Modal>

      {/* ── Oblast alarm regions modal ── */}
      <Modal
        visible={oblastModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setOblastModal(false)}
      >
        <SafeAreaView style={[s.modal, { backgroundColor: C.bg }]}>
          <View style={[s.modalHeader, { borderBottomColor: C.separator }]}>
            <TouchableOpacity
              onPress={() => setOblastModal(false)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Скасувати"
            >
              <Text style={[Typography.body, { color: C.textSecondary }]}>Скасувати</Text>
            </TouchableOpacity>
            <Text style={[Typography.h3, { color: C.textPrimary }]}>Регіони тривог</Text>
            <TouchableOpacity
              onPress={saveOblasts}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Зберегти вибір"
            >
              <Text style={[Typography.body, { color: C.blue, fontWeight: '600' }]}>Зберегти</Text>
            </TouchableOpacity>
          </View>

          {/* Select all row */}
          <TouchableOpacity
            style={[s.pickerRow, { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.separator }]}
            onPress={toggleAll}
            activeOpacity={0.7}
          >
            <View style={[
              s.checkbox,
              { borderColor: draftAllSelected ? C.blue : C.surfaceBorder, backgroundColor: draftAllSelected ? C.blue : 'transparent' },
            ]}>
              {draftAllSelected && <Ionicons name="checkmark" size={14} color="#fff" />}
            </View>
            <Text style={[Typography.body, { color: C.textPrimary, flex: 1, fontWeight: '600' }]}>
              Всі регіони
            </Text>
            <Text style={[Typography.labelSm, { color: C.textMuted }]}>
              {draftWatched.length} / {UKRAINE_OBLASTS.length}
            </Text>
          </TouchableOpacity>

          <FlatList
            data={UKRAINE_OBLASTS}
            keyExtractor={(item) => item.id}
            ItemSeparatorComponent={() => (
              <View style={[s.sep, { marginLeft: Space.xl + 22 + Space.lg, backgroundColor: C.separator }]} />
            )}
            renderItem={({ item }) => {
              const checked = draftWatched.includes(item.id);
              return (
                <TouchableOpacity
                  style={s.pickerRow}
                  onPress={() => toggleOblast(item.id)}
                  activeOpacity={0.7}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                >
                  <View style={[
                    s.checkbox,
                    { borderColor: checked ? C.blue : C.surfaceBorder, backgroundColor: checked ? C.blue : 'transparent' },
                  ]}>
                    {checked && <Ionicons name="checkmark" size={14} color="#fff" />}
                  </View>
                  <Text style={[Typography.body, { color: C.textPrimary }]}>
                    {item.nameUk} область
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container: { flex: 1 },

  header: {
    paddingTop:     Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: Space.xl,
    paddingBottom:  Space.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },

  content: { paddingTop: Space.sm, paddingBottom: Space.section },
  footer:  { height: 40 },

  sectionTitle: {
    ...Typography.label,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    paddingHorizontal: Space.xl,
    paddingTop:    Space.xxl,
    paddingBottom: Space.sm,
  },

  card: {
    marginHorizontal: Space.lg,
    borderRadius:     Radius.lg,
    overflow:         'hidden',
  },

  sep: { height: StyleSheet.hairlineWidth, marginLeft: Space.lg + 32 + Space.md },

  listRow: {
    flexDirection:  'row',
    alignItems:     'center',
    paddingHorizontal: Space.lg,
    paddingVertical:   Space.md + 1,
    minHeight:      52,
    gap:            Space.md,
  },
  listRowIconWrap: {
    width:          32,
    height:         32,
    borderRadius:   Radius.sm,
    alignItems:     'center',
    justifyContent: 'center',
  },
  listRowContent: { flex: 1 },
  flexFill: { flex: 1 },

  inputRow: {
    flexDirection: 'row',
    alignItems:    'flex-start',
    paddingHorizontal: Space.lg,
    paddingVertical:   Space.md,
    gap:           Space.md,
    minHeight:     60,
  },
  input: {
    paddingVertical:  Space.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginTop:        2,
  },

  // Segmented control (theme + outage source)
  segmentToggle: {
    flexDirection: 'row',
    borderRadius:  Radius.full,
    borderWidth:   StyleSheet.hairlineWidth,
    overflow:      'hidden',
  },
  segmentOption: {
    width:          38,
    height:         32,
    alignItems:     'center',
    justifyContent: 'center',
  },

  // Progress bar
  progressPct:  {},
  progressBar:  { height: 3, marginHorizontal: Space.lg, marginBottom: Space.md, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2 },

  // Modal
  modal: { flex: 1 },
  modalHeader: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.xl,
    paddingVertical:   Space.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },

  pickerRow: {
    flexDirection:  'row',
    alignItems:     'center',
    paddingHorizontal: Space.xl,
    paddingVertical:   Space.md,
    minHeight:      50,
    gap:            Space.lg,
  },
  checkbox: {
    width:        22,
    height:       22,
    borderRadius: Radius.sm,
    borderWidth:  1.5,
    alignItems:   'center',
    justifyContent: 'center',
  },
});
