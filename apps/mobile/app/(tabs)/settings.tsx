import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/lib/store';
import type { ThemeColors } from '@/constants/colors';
import { Space, Shadow } from '@/constants/spacing';

// ─── Section ──────────────────────────────────────────────────────────────────

function Section({ title, children, C }: { title: string; children: React.ReactNode; C: ThemeColors }) {
  return (
    <View style={s.section}>
      <Text style={[s.sectionLabel, { color: C.textMuted }]}>{title.toUpperCase()}</Text>
      {/* Double-Bezel shell */}
      <View style={[s.shell, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
        <View style={[s.core, { backgroundColor: C.surface }]}>
          {children}
        </View>
      </View>
    </View>
  );
}

// ─── Row ──────────────────────────────────────────────────────────────────────

function Row({
  icon, iconBg, label, sublabel, value, right, onPress, C, danger = false,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  iconBg?: string;
  label: string;
  sublabel?: string;
  value?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  C: ThemeColors;
  danger?: boolean;
}) {
  const content = (
    <View style={s.row}>
      <View style={[s.iconWrap, { backgroundColor: iconBg ?? C.surfaceBorder + '70' }]}>
        <Ionicons name={icon} size={15} color={danger ? C.danger : C.textSecondary} />
      </View>
      <View style={s.rowContent}>
        <Text style={[s.rowLabel, { color: danger ? C.danger : C.textPrimary }]}>{label}</Text>
        {sublabel ? <Text style={[s.rowSub, { color: C.textMuted }]}>{sublabel}</Text> : null}
      </View>
      {value !== undefined && <Text style={[s.rowValue, { color: C.textSecondary }]}>{value}</Text>}
      {right}
      {onPress && !right && <Ionicons name="chevron-forward" size={14} color={C.textMuted} />}
    </View>
  );
  return onPress
    ? <TouchableOpacity onPress={onPress} activeOpacity={0.7}>{content}</TouchableOpacity>
    : content;
}

function Sep({ C }: { C: ThemeColors }) {
  return <View style={[s.sep, { backgroundColor: C.separator }]} />;
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const C = useTheme();
  const { prefs, setNotifyAlarm, setNotifyCurfew, setNotifyOutage, setTheme } = useAppStore();

  const isDark = prefs.theme === 'dark';

  return (
    <View style={[s.container, { backgroundColor: C.bg }]}>
      {/* ── Header ── */}
      <View style={s.header}>
        <Text style={[s.eyebrow, { color: C.textMuted }]}>ПРОФІЛЬ</Text>
        <Text style={[s.title, { color: C.textPrimary }]}>Налаштування</Text>
      </View>

      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>

        {/* ── Appearance ── */}
        <Section title="Зовнішній вигляд" C={C}>
          <View style={s.row}>
            <View style={[s.iconWrap, { backgroundColor: C.blue + '18' }]}>
              <Ionicons name={isDark ? 'moon' : 'sunny-outline'} size={15} color={C.blue} />
            </View>
            <Text style={[s.rowLabel, s.rowContent, { color: C.textPrimary }]}>
              {isDark ? 'Темна тема' : 'Світла тема'}
            </Text>
            {/* Segmented theme toggle (Button-in-Button style) */}
            <TouchableOpacity
              style={[s.themeToggle, { backgroundColor: C.bg, borderColor: C.surfaceBorder }]}
              onPress={() => setTheme(isDark ? 'light' : 'dark')}
              activeOpacity={0.8}
            >
              <View style={[s.themeOption, !isDark && { backgroundColor: C.blue }]}>
                <Ionicons name="sunny" size={13} color={!isDark ? '#fff' : C.textMuted} />
              </View>
              <View style={[s.themeOption, isDark && { backgroundColor: C.blue }]}>
                <Ionicons name="moon" size={13} color={isDark ? '#fff' : C.textMuted} />
              </View>
            </TouchableOpacity>
          </View>
        </Section>

        {/* ── Notifications ── */}
        <Section title="Сповіщення" C={C}>
          <Row
            icon="warning-outline"
            iconBg={C.danger + '18'}
            label="Повітряна тривога"
            sublabel="Критичний звуковий сигнал"
            C={C}
            right={
              <Switch value={prefs.notifyAlarm} onValueChange={setNotifyAlarm}
                trackColor={{ false: C.surfaceBorder, true: C.blue }}
                thumbColor="#fff" ios_backgroundColor={C.surfaceBorder}
              />
            }
          />
          <Sep C={C} />
          <Row
            icon="moon-outline"
            iconBg={C.blue + '15'}
            label="Комендантська година"
            sublabel="Нагадування за 30 хвилин"
            C={C}
            right={
              <Switch value={prefs.notifyCurfew} onValueChange={setNotifyCurfew}
                trackColor={{ false: C.surfaceBorder, true: C.blue }}
                thumbColor="#fff" ios_backgroundColor={C.surfaceBorder}
              />
            }
          />
          <Sep C={C} />
          <Row
            icon="flash-outline"
            iconBg={C.warning ? C.warning + '18' : C.blue + '15'}
            label="Графік відключень"
            sublabel="Нагадування перед відключенням"
            C={C}
            right={
              <Switch value={prefs.notifyOutage} onValueChange={setNotifyOutage}
                trackColor={{ false: C.surfaceBorder, true: C.blue }}
                thumbColor="#fff" ios_backgroundColor={C.surfaceBorder}
              />
            }
          />
        </Section>

        {/* ── About ── */}
        <Section title="Про застосунок" C={C}>
          <Row
            icon="information-circle-outline"
            label="Версія"
            value="1.0.0"
            C={C}
          />
          <Sep C={C} />
          <Row
            icon="shield-checkmark-outline"
            iconBg={C.safe + '20'}
            label="Київщина Безпека"
            sublabel="Слава Україні"
            C={C}
          />
        </Section>

        {/* ── Data sources ── */}
        <Section title="Джерела даних" C={C}>
          <Row
            icon="radio-outline"
            iconBg={C.blue + '18'}
            label="Дані про тривоги"
            sublabel="alerts.in.ua — API сповіщень цивільного захисту"
            C={C}
          />
          <Sep C={C} />
          <Row
            icon="sunny-outline"
            iconBg={C.warning ? C.warning + '18' : C.blue + '15'}
            label="Погодні дані"
            sublabel="Open-Meteo — відкритий метеорологічний API"
            C={C}
          />
        </Section>

        <View style={{ height: 48 }} />
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container: { flex: 1 },

  // ── Header ──────────────────────────────────────────────────────────────────
  header: {
    paddingTop:        Platform.OS === 'ios' ? 64 : 44,
    paddingHorizontal: Space.xl,
    paddingBottom:     Space.xxl,
  },
  eyebrow: {
    fontSize: 11, fontWeight: '600', letterSpacing: 1.2, marginBottom: 4,
  },
  title: {
    fontSize: 34, fontWeight: '700', letterSpacing: -0.5,
  },

  // ── Section ─────────────────────────────────────────────────────────────────
  section: {
    marginBottom: Space.xl,
  },
  sectionLabel: {
    fontSize: 11, fontWeight: '600', letterSpacing: 0.8,
    paddingHorizontal: Space.xl,
    marginBottom: Space.sm,
  },

  // ── Double-Bezel ────────────────────────────────────────────────────────────
  shell: {
    marginHorizontal: Space.lg,
    borderRadius:     24,
    padding:          5,
    borderWidth:      StyleSheet.hairlineWidth,
    ...Shadow.sm,
  },
  core: {
    borderRadius: 20,
    overflow:     'hidden',
  },

  // ── Row ─────────────────────────────────────────────────────────────────────
  row: {
    flexDirection:     'row',
    alignItems:        'center',
    paddingHorizontal: Space.lg,
    paddingVertical:   13,
    gap:               Space.md,
    minHeight:         54,
  },
  iconWrap: {
    width:          32,
    height:         32,
    borderRadius:   10,
    alignItems:     'center',
    justifyContent: 'center',
  },
  rowContent: { flex: 1 },
  rowLabel: { fontSize: 15, fontWeight: '500', letterSpacing: -0.1 },
  rowSub:   { fontSize: 12, marginTop: 2 },
  rowValue: { fontSize: 14 },

  sep: { height: StyleSheet.hairlineWidth, marginLeft: Space.lg + 32 + Space.md },

  // ── Theme toggle ────────────────────────────────────────────────────────────
  themeToggle: {
    flexDirection: 'row',
    borderRadius:  999,
    borderWidth:   StyleSheet.hairlineWidth,
    padding:       3,
    gap:           2,
  },
  themeOption: {
    width:          34,
    height:         28,
    borderRadius:   999,
    alignItems:     'center',
    justifyContent: 'center',
  },

  content: { paddingTop: Space.sm },
});
