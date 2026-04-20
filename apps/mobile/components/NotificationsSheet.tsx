import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Modal,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/lib/store';
import { UKRAINE_OBLASTS } from '@/constants/ukraine-map';
import { requestPermissionsAndRegister } from '@/lib/notifications';
import { Typography } from '@/constants/typography';
import { Space, Radius } from '@/constants/spacing';

interface NotificationsSheetProps {
  visible: boolean;
  onClose: () => void;
}

export function NotificationsSheet({ visible, onClose }: NotificationsSheetProps) {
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
    // Конвертуємо friendly ID → nameUk.toLowerCase() для збігу з бекендом
    const oblastKeys = (noRegions ? [] : next).map((id) => {
      const oblast = UKRAINE_OBLASTS.find((o) => o.id === id);
      return oblast ? oblast.nameUk.toLowerCase() : id;
    });
    requestPermissionsAndRegister(oblastKeys).then(({ error }) => {
      if (error) console.error('[Push] Registration failed in NotificationsSheet:', error);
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
      <SafeAreaView style={[s.sheet, { backgroundColor: C.bg }]}>
        <View style={s.handleWrap}>
          <View style={[s.handle, { backgroundColor: C.surfaceBorder }]} />
        </View>

        <View style={[s.header, { borderBottomColor: C.separator }]}>
          <Text style={[Typography.h3, { color: C.textPrimary }]}>Сповіщення</Text>
          <TouchableOpacity
            onPress={onClose}
            style={[s.closeBtn, { backgroundColor: C.surfaceBorder + '80' }]}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={16} color={C.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={s.content}>
          <View style={[s.shell, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
            <View style={[s.core, { backgroundColor: C.surface }]}>
              {rows.map((r, i) => (
                <View key={r.label}>
                  {i > 0 && <View style={[s.sep, { backgroundColor: C.separator }]} />}
                  <View style={s.row}>
                    <View style={[s.iconWrap, { backgroundColor: r.bg }]}>
                      <Ionicons name={r.icon} size={15} color={r.color} />
                    </View>
                    <View style={s.rowContent}>
                      <Text style={[Typography.body, { color: C.textPrimary }]}>{r.label}</Text>
                      <Text style={[Typography.labelSm, { color: C.textMuted }]}>{r.sub}</Text>
                    </View>
                    <Switch
                      value={r.val}
                      onValueChange={r.fn}
                      trackColor={{ false: C.switchTrack, true: C.blue }}
                      thumbColor="#fff"
                      ios_backgroundColor={C.switchTrack}
                    />
                  </View>
                </View>
              ))}
            </View>
          </View>

          <Text style={[s.sectionTitle, { color: C.textMuted }]}>РЕГІОНИ ТРИВОГ</Text>
          <View style={[s.shell, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
            <View style={[s.core, { backgroundColor: C.surface }]}>
              <TouchableOpacity style={s.row} onPress={toggleAll} activeOpacity={0.7}>
                <View style={s.rowContent}>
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
                    <View style={[s.sep, { backgroundColor: C.separator }]} />
                    <TouchableOpacity
                      style={s.row}
                      onPress={() => toggleOblast(oblast.id)}
                      activeOpacity={0.7}
                    >
                      <View style={s.rowContent}>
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

const s = StyleSheet.create({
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
