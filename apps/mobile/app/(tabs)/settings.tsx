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

function SectionTitle({ title, C }: { title: string; C: ThemeColors }) {
  return <Text style={[s.sectionTitle, { color: C.textSecondary }]}>{title}</Text>;
}

function ListRow({
  icon, label, sublabel, value, onPress, right, C,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  sublabel?: string;
  value?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  C: ThemeColors;
}) {
  const Inner = (
    <View style={s.listRow}>
      <View style={s.listRowIcon}>
        <Ionicons name={icon} size={18} color={C.textSecondary} />
      </View>
      <View style={s.listRowContent}>
        <Text style={[s.listRowLabel, { color: C.textPrimary }]}>{label}</Text>
        {sublabel && <Text style={[s.listRowSub, { color: C.textSecondary }]}>{sublabel}</Text>}
      </View>
      {value !== undefined && <Text style={[s.listRowValue, { color: C.textSecondary }]}>{value}</Text>}
      {right}
      {onPress && !right && <Ionicons name="chevron-forward" size={16} color={C.textMuted} />}
    </View>
  );
  return onPress ? <TouchableOpacity onPress={onPress} activeOpacity={0.7}>{Inner}</TouchableOpacity> : Inner;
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

export default function SettingsScreen() {
  const C = useTheme();
  const { prefs, setDistrict, setOutageGroup, setAddress, setNotifyAlarm, setNotifyCurfew, setNotifyOutage, setTheme, setOutageSource, setWatchedOblasts } = useAppStore();
  const [districtModal, setDistrictModal] = useState(false);
  const [oblastModal, setOblastModal] = useState(false);
  const [draftWatched, setDraftWatched] = useState<string[]>([]);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);

  const ALL_IDS = UKRAINE_OBLASTS.map((o) => o.id);

  const openOblastModal = useCallback(() => {
    // empty stored = "all" → initialize draft with all IDs checked
    setDraftWatched(prefs.watchedOblasts.length === 0 ? ALL_IDS : [...prefs.watchedOblasts]);
    setOblastModal(true);
  }, [prefs.watchedOblasts]);

  const saveOblasts = useCallback(() => {
    // If all selected → store empty (= all); otherwise store the specific IDs
    const allSelected = draftWatched.length === ALL_IDS.length;
    setWatchedOblasts(allSelected ? [] : draftWatched);
    setOblastModal(false);
  }, [draftWatched, setWatchedOblasts]);

  const toggleOblast = useCallback((id: string) => {
    setDraftWatched((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const draftAllSelected = draftWatched.length === ALL_IDS.length;

  const toggleAll = useCallback(() => {
    setDraftWatched(draftAllSelected ? [] : ALL_IDS);
  }, [draftAllSelected]);

  const watchedLabel = prefs.watchedOblasts.length === 0 || prefs.watchedOblasts.length === UKRAINE_OBLASTS.length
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
      <View style={[s.header, { borderBottomColor: C.separator }]}>
        <Text style={[s.headerTitle, { color: C.textPrimary }]}>Налаштування</Text>
      </View>

      <ScrollView contentContainerStyle={s.content}>
        {/* Location */}
        <SectionTitle title="Локація" C={C} />
        <View style={[s.card, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
          <ListRow icon="location-outline" label="Район" value={prefs.district || 'Не обрано'} onPress={() => setDistrictModal(true)} C={C} />
          <View style={[s.sep, { backgroundColor: C.separator }]} />
          <View style={[s.sep, { backgroundColor: C.separator }]} />
          {/* Outage source toggle */}
          <View style={s.themeRow}>
            <View style={s.listRowIcon}>
              <Ionicons name="flash-outline" size={18} color={C.textSecondary} />
            </View>
            <View style={s.listRowContent}>
              <Text style={[s.listRowLabel, { color: C.textPrimary }]}>Джерело графіку ДТЕК</Text>
            </View>
            <TouchableOpacity
              style={[s.themeToggle, { borderColor: C.surfaceBorder }]}
              onPress={() => setOutageSource(prefs.outageSource === 'oblast' ? 'city' : 'oblast')}
              activeOpacity={0.8}
            >
              <View style={[s.themeOption, prefs.outageSource === 'oblast' && { backgroundColor: C.blue }]}>
                <Text style={{ fontSize: 10, color: prefs.outageSource === 'oblast' ? '#fff' : C.textMuted, fontWeight: '600' }}>ОБЛ</Text>
              </View>
              <View style={[s.themeOption, prefs.outageSource === 'city' && { backgroundColor: C.blue }]}>
                <Text style={{ fontSize: 10, color: prefs.outageSource === 'city' ? '#fff' : C.textMuted, fontWeight: '600' }}>КИЇ</Text>
              </View>
            </TouchableOpacity>
          </View>
          <View style={[s.sep, { backgroundColor: C.separator }]} />
          <View style={[s.inputRow]}>
            <View style={s.listRowIcon}>
              <Ionicons name="home-outline" size={18} color={C.textSecondary} />
            </View>
            <View style={s.listRowContent}>
              <Text style={[s.listRowLabel, { color: C.textPrimary }]}>Адреса</Text>
              <TextInput
                style={[s.input, { color: C.textPrimary, borderBottomColor: C.inputBorder }]}
                value={prefs.address}
                onChangeText={setAddress}
                placeholder="вул. Хрещатик, 1"
                placeholderTextColor={C.textMuted}
                returnKeyType="done"
              />
            </View>
          </View>
          <View style={[s.sep, { backgroundColor: C.separator }]} />
          <View style={s.inputRow}>
            <View style={s.listRowIcon}>
              <Ionicons name="flash-outline" size={18} color={C.textSecondary} />
            </View>
            <View style={s.listRowContent}>
              <Text style={[s.listRowLabel, { color: C.textPrimary }]}>Група відключень</Text>
              <TextInput
                style={[s.input, { color: C.textPrimary, borderBottomColor: C.inputBorder }]}
                value={prefs.outageGroup}
                onChangeText={setOutageGroup}
                placeholder="напр. 3.1"
                placeholderTextColor={C.textMuted}
                keyboardType="numbers-and-punctuation"
                returnKeyType="done"
              />
            </View>
          </View>
        </View>

        {/* Appearance */}
        <SectionTitle title="Зовнішній вигляд" C={C} />
        <View style={[s.card, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
          <View style={s.themeRow}>
            <View style={s.listRowIcon}>
              <Ionicons name={isDark ? 'moon' : 'sunny'} size={18} color={C.textSecondary} />
            </View>
            <Text style={[s.listRowLabel, s.themeLabel, { color: C.textPrimary }]}>
              {isDark ? 'Темна тема' : 'Світла тема'}
            </Text>
            <TouchableOpacity
              style={[s.themeToggle, { borderColor: C.surfaceBorder }]}
              onPress={() => setTheme(isDark ? 'light' : 'dark')}
              activeOpacity={0.8}
            >
              <View style={[s.themeOption, !isDark && { backgroundColor: C.blue }]}>
                <Ionicons name="sunny" size={14} color={!isDark ? '#fff' : C.textMuted} />
              </View>
              <View style={[s.themeOption, isDark && { backgroundColor: C.blue }]}>
                <Ionicons name="moon" size={14} color={isDark ? '#fff' : C.textMuted} />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Notifications */}
        <SectionTitle title="Сповіщення" C={C} />
        <View style={[s.card, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
          <ToggleRow icon="warning-outline" label="Повітряна тривога" sublabel="Критичний звуковий сигнал" value={prefs.notifyAlarm} onToggle={setNotifyAlarm} C={C} />
          <View style={[s.sep, { backgroundColor: C.separator }]} />
          <ListRow icon="map-outline" label="Регіони тривог" sublabel="Отримувати сповіщення" value={watchedLabel} onPress={openOblastModal} C={C} />
          <View style={[s.sep, { backgroundColor: C.separator }]} />
          <ToggleRow icon="moon-outline" label="Комендантська година" sublabel="Нагадування за 30 хвилин" value={prefs.notifyCurfew} onToggle={setNotifyCurfew} C={C} />
          <View style={[s.sep, { backgroundColor: C.separator }]} />
          <ToggleRow icon="flash-outline" label="Графік відключень" sublabel="Нагадування перед відключенням" value={prefs.notifyOutage} onToggle={setNotifyOutage} C={C} />
        </View>

        {/* Offline */}
        <SectionTitle title="Офлайн" C={C} />
        <View style={[s.card, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
          <TouchableOpacity style={s.listRow} onPress={handleDownload} disabled={downloadProgress !== null} activeOpacity={0.7}>
            <View style={s.listRowIcon}>
              <Ionicons name="cloud-download-outline" size={18} color={C.textSecondary} />
            </View>
            <View style={s.listRowContent}>
              <Text style={[s.listRowLabel, { color: C.textPrimary }]}>
                {downloadProgress !== null ? `Завантаження... ${downloadProgress}%` : 'Офлайн-карта укриттів'}
              </Text>
              <Text style={[s.listRowSub, { color: C.textSecondary }]}>Доступ без інтернету</Text>
            </View>
            {downloadProgress === null
              ? <Ionicons name="chevron-forward" size={16} color={C.textMuted} />
              : <Text style={[s.progressPct, { color: C.blue }]}>{downloadProgress}%</Text>
            }
          </TouchableOpacity>
          {downloadProgress !== null && (
            <View style={[s.progressBar, { backgroundColor: C.surfaceBorder }]}>
              <View style={[s.progressFill, { width: `${downloadProgress}%`, backgroundColor: C.blue }]} />
            </View>
          )}
        </View>

        {/* About */}
        <SectionTitle title="Про застосунок" C={C} />
        <View style={[s.card, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
          <ListRow icon="information-circle-outline" label="Версія" value="1.0.0" C={C} />
          <View style={[s.sep, { backgroundColor: C.separator }]} />
          <ListRow icon="shield-checkmark-outline" label="Київщина Безпека" sublabel="Слава Україні 🇺🇦" C={C} />
        </View>

        <View style={s.footer} />
      </ScrollView>

      {/* District modal */}
      <Modal visible={districtModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setDistrictModal(false)}>
        <SafeAreaView style={[s.modal, { backgroundColor: C.bg }]}>
          <View style={[s.modalHeader, { borderBottomColor: C.separator }]}>
            <Text style={[s.modalTitle, { color: C.textPrimary }]}>Оберіть район</Text>
            <TouchableOpacity onPress={() => setDistrictModal(false)} style={s.modalClose}>
              <Ionicons name="close" size={22} color={C.textSecondary} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={KYIV_OBLAST_DISTRICTS as unknown as string[]}
            keyExtractor={(item) => item}
            ItemSeparatorComponent={() => <View style={[s.sep, { marginLeft: 20, backgroundColor: C.separator }]} />}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[s.districtRow, prefs.district === item && { backgroundColor: C.blueDim }]}
                onPress={() => { setDistrict(item); setDistrictModal(false); }}
              >
                <Text style={[s.districtName, { color: prefs.district === item ? C.blue : C.textPrimary }, prefs.district === item && { fontWeight: '500' }]}>
                  {item}
                </Text>
                {prefs.district === item && <Ionicons name="checkmark" size={18} color={C.blue} />}
              </TouchableOpacity>
            )}
          />
        </SafeAreaView>
      </Modal>

      {/* Oblast alarm regions modal */}
      <Modal visible={oblastModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOblastModal(false)}>
        <SafeAreaView style={[s.modal, { backgroundColor: C.bg }]}>
          <View style={[s.modalHeader, { borderBottomColor: C.separator }]}>
            <TouchableOpacity onPress={() => setOblastModal(false)} style={s.modalClose}>
              <Ionicons name="close" size={22} color={C.textSecondary} />
            </TouchableOpacity>
            <Text style={[s.modalTitle, { color: C.textPrimary }]}>Регіони тривог</Text>
            <TouchableOpacity onPress={saveOblasts} style={s.modalClose}>
              <Text style={[s.modalSave, { color: C.blue }]}>Зберегти</Text>
            </TouchableOpacity>
          </View>

          {/* Select all row */}
          <TouchableOpacity
            style={[s.oblastRow, { borderBottomColor: C.separator }]}
            onPress={toggleAll}
            activeOpacity={0.7}
          >
            <View style={[s.checkbox, { borderColor: draftAllSelected ? C.blue : C.surfaceBorder, backgroundColor: draftAllSelected ? C.blue : 'transparent' }]}>
              {draftAllSelected && <Ionicons name="checkmark" size={14} color="#fff" />}
            </View>
            <Text style={[s.oblastName, { color: C.textPrimary, fontWeight: '600' }]}>Всі регіони</Text>
            <Text style={[s.oblastCount, { color: C.textSecondary }]}>
              {draftWatched.length} / {UKRAINE_OBLASTS.length}
            </Text>
          </TouchableOpacity>

          <FlatList
            data={UKRAINE_OBLASTS}
            keyExtractor={(item) => item.id}
            ItemSeparatorComponent={() => <View style={[s.sep, { marginLeft: 56, backgroundColor: C.separator }]} />}
            renderItem={({ item }) => {
              const checked = draftWatched.includes(item.id);
              return (
                <TouchableOpacity
                  style={s.oblastRow}
                  onPress={() => toggleOblast(item.id)}
                  activeOpacity={0.7}
                >
                  <View style={[s.checkbox, { borderColor: checked ? C.blue : C.surfaceBorder, backgroundColor: checked ? C.blue : 'transparent' }]}>
                    {checked && <Ionicons name="checkmark" size={14} color="#fff" />}
                  </View>
                  <Text style={[s.oblastName, { color: C.textPrimary }]}>{item.nameUk} область</Text>
                </TouchableOpacity>
              );
            }}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: 20, paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 22, fontWeight: '700' },
  content: { paddingTop: 8 },
  footer: { height: 40 },
  sectionTitle: {
    fontSize: 13, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase',
    paddingHorizontal: 20, paddingTop: 24, paddingBottom: 8,
  },
  card: { marginHorizontal: 16, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  sep: { height: StyleSheet.hairlineWidth, marginLeft: 52 },
  listRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 13, minHeight: 52, gap: 12,
  },
  listRowIcon: { width: 24, alignItems: 'center' },
  listRowContent: { flex: 1 },
  listRowLabel: { fontSize: 15 },
  listRowSub: { fontSize: 12, marginTop: 1 },
  listRowValue: { fontSize: 14 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 16, paddingVertical: 12, gap: 12, minHeight: 52 },
  input: { fontSize: 15, paddingVertical: 4, borderBottomWidth: StyleSheet.hairlineWidth, marginTop: 4 },
  // Theme toggle
  themeRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 13, minHeight: 52, gap: 12 },
  themeLabel: { flex: 1, fontSize: 15 },
  themeToggle: {
    flexDirection: 'row',
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  themeOption: {
    width: 36, height: 32,
    alignItems: 'center', justifyContent: 'center',
  },
  progressPct: { fontSize: 13, fontWeight: '600' },
  progressBar: { height: 3, marginHorizontal: 16, marginBottom: 10, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2 },
  // Modal
  modal: { flex: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  modalTitle: { fontSize: 17, fontWeight: '700' },
  modalClose: { padding: 4 },
  modalSave: { fontSize: 15, fontWeight: '600' },
  districtRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, minHeight: 50 },
  districtName: { flex: 1, fontSize: 15 },
  // Oblast picker
  oblastRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 13, minHeight: 50,
    gap: 16,
    borderBottomWidth: 0,
  },
  checkbox: {
    width: 22, height: 22, borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center',
  },
  oblastName: { flex: 1, fontSize: 15 },
  oblastCount: { fontSize: 13 },
});
