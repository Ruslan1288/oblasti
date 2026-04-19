import { useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Switch, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/hooks/useTheme';
import { useIsDark } from '@/hooks/useIsDark';
import { useAppStore } from '@/lib/store';
import { useLargeTitle } from '@/hooks/useLargeTitle';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSpringPress } from '@/hooks/useSpringPress';
import type { ThemeColors } from '@/constants/colors';
import { Space } from '@/constants/spacing';
import { UKRAINE_OBLASTS } from '@/constants/ukraine-map';
import { WelcomeSheet } from '@/components/WelcomeSheet';

// ─── Section ──────────────────────────────────────────────────────────────────

function Section({
  title,
  footer,
  children,
  C,
}: {
  title?: string;
  footer?: string;
  children?: React.ReactNode;
  C: ThemeColors;
}) {
  return (
    <View style={s.section}>
      {title ? <Text style={[s.sectionHeader, { color: C.textMuted }]}>{title}</Text> : null}
      {children ? <View style={[s.card, { backgroundColor: C.surface }]}>{children}</View> : null}
      {footer ? <Text style={[s.sectionFooter, { color: C.textMuted }]}>{footer}</Text> : null}
    </View>
  );
}

// ─── Row ──────────────────────────────────────────────────────────────────────

function Row({
  icon,
  iconBg,
  label,
  sublabel,
  value,
  right,
  onPress,
  C,
  danger = false,
  last = false,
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
  last?: boolean;
}) {
  const { scale, onPressIn, onPressOut } = useSpringPress(0.98);

  const content = (
    <>
      <Animated.View style={[s.row, { transform: [{ scale }] }]}>
        <View style={[s.iconWrap, { backgroundColor: iconBg ?? C.surfaceBorder + '70' }]}>
          <Ionicons name={icon} size={15} color={danger ? C.danger : C.textSecondary} />
        </View>
        <View style={s.rowContent}>
          <Text style={[s.rowLabel, { color: danger ? C.danger : C.textPrimary }]}>{label}</Text>
          {sublabel ? <Text style={[s.rowSub, { color: C.textMuted }]}>{sublabel}</Text> : null}
        </View>
        {value !== undefined && (
          <Text style={[s.rowValue, { color: C.textSecondary }]}>{value}</Text>
        )}
        {right}
        {onPress && !right && (
          <Ionicons name="chevron-forward" size={14} color={C.textMuted + '80'} />
        )}
      </Animated.View>
      {!last && <View style={[s.sep, { backgroundColor: C.separator, marginLeft: 52 }]} />}
    </>
  );

  return onPress ? (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      activeOpacity={1}
    >
      {content}
    </TouchableOpacity>
  ) : (
    content
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const C = useTheme();
  const isDark = useIsDark();
  const { prefs, setNotifyAlarm, setNotifyCurfew, setNotifyOutage, setTheme, setOnboarded } =
    useAppStore();
  const { top: safeTop } = useSafeAreaInsets();
  const { onScroll, largeTitleOpacity, largeTitleTranslateY } = useLargeTitle();
  const [showWelcome, setShowWelcome] = useState(false);

  const oblastName =
    UKRAINE_OBLASTS.find((o) => o.id === prefs.outageOblastId)?.nameUk ?? prefs.outageOblastId;

  const isDarkTheme = prefs.theme === 'dark';
  const toggleScale = useRef(new Animated.Value(1)).current;

  const handleThemeToggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.sequence([
      Animated.spring(toggleScale, {
        toValue: 0.88,
        useNativeDriver: true,
        speed: 60,
        bounciness: 0,
      }),
      Animated.spring(toggleScale, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 8 }),
    ]).start();
    setTheme(isDarkTheme ? 'light' : 'dark');
  };

  return (
    <View style={[s.container, { backgroundColor: C.bg }]}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[s.content, { paddingBottom: 100 }]}
        showsVerticalScrollIndicator={false}
        automaticallyAdjustContentInsets={false}
        contentInsetAdjustmentBehavior="never"
        contentInset={{ top: 0, bottom: 0 }}
      >
        {/* ── Large title ── */}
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
          <Text style={[s.eyebrow, { color: C.textMuted }]}>ПРОФІЛЬ</Text>
          <Text style={[s.title, { color: C.textPrimary }]}>Налаштування</Text>
        </Animated.View>

        {/* ── Appearance ── */}
        <Section title="Зовнішній вигляд" C={C}>
          <View style={s.row}>
            <View style={[s.iconWrap, { backgroundColor: C.blue + '18' }]}>
              <Ionicons name={isDarkTheme ? 'moon' : 'sunny-outline'} size={15} color={C.blue} />
            </View>
            <Text style={[s.rowLabel, s.rowContent, { color: C.textPrimary }]}>
              {isDarkTheme ? 'Темна тема' : 'Світла тема'}
            </Text>
            <TouchableOpacity onPress={handleThemeToggle} activeOpacity={1}>
              <Animated.View
                style={[
                  s.themeToggle,
                  {
                    backgroundColor: C.bg,
                    borderColor: C.surfaceBorder,
                    transform: [{ scale: toggleScale }],
                  },
                ]}
              >
                <View style={[s.themeOpt, !isDarkTheme && { backgroundColor: C.blue }]}>
                  <Ionicons name="sunny" size={13} color={!isDarkTheme ? '#fff' : C.textMuted} />
                </View>
                <View style={[s.themeOpt, isDarkTheme && { backgroundColor: C.blue }]}>
                  <Ionicons name="moon" size={13} color={isDarkTheme ? '#fff' : C.textMuted} />
                </View>
              </Animated.View>
            </TouchableOpacity>
          </View>
        </Section>

        {/* ── Region ── */}
        <Section title="Мій регіон" C={C}>
          <Row
            icon="location-outline"
            iconBg={C.blue + '18'}
            label="Регіон"
            value={oblastName}
            C={C}
          />
          {prefs.outageGroup ? (
            <Row
              icon="flash-outline"
              iconBg={(C.warning ?? C.blue) + '18'}
              label="Група відключень"
              value={`Група ${prefs.outageGroup}`}
              C={C}
              last
            />
          ) : (
            <Row
              icon="flash-outline"
              iconBg={C.surfaceBorder + '70'}
              label="Група відключень"
              sublabel="Не обрано — налаштуйте на вкладці Графік"
              C={C}
              last
            />
          )}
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
              <Switch
                value={prefs.notifyAlarm}
                onValueChange={setNotifyAlarm}
                trackColor={{ false: C.surfaceBorder, true: C.blue }}
                thumbColor="#fff"
                ios_backgroundColor={C.surfaceBorder}
              />
            }
          />
          <Row
            icon="moon-outline"
            iconBg={C.blue + '15'}
            label="Комендантська година"
            sublabel="Нагадування за 30 хвилин"
            C={C}
            right={
              <Switch
                value={prefs.notifyCurfew}
                onValueChange={setNotifyCurfew}
                trackColor={{ false: C.surfaceBorder, true: C.blue }}
                thumbColor="#fff"
                ios_backgroundColor={C.surfaceBorder}
              />
            }
          />
          <Row
            icon="flash-outline"
            iconBg={(C.warning ?? C.blue) + '18'}
            label="Графік відключень"
            sublabel="Нагадування перед відключенням"
            C={C}
            last
            right={
              <Switch
                value={prefs.notifyOutage}
                onValueChange={setNotifyOutage}
                trackColor={{ false: C.surfaceBorder, true: C.blue }}
                thumbColor="#fff"
                ios_backgroundColor={C.surfaceBorder}
              />
            }
          />
        </Section>

        {/* ── About ── */}
        <Section title="Про застосунок" C={C}>
          <Row icon="information-circle-outline" label="Версія" value="1.0.0" C={C} />
          <Row
            icon="refresh-outline"
            iconBg={C.blue + '15'}
            label="Змінити регіон"
            sublabel="Повторити налаштування"
            C={C}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setOnboarded(false);
              setShowWelcome(true);
            }}
          />
          <Row
            icon="shield-checkmark-outline"
            iconBg={C.safe + '20'}
            label="Області"
            sublabel="Слава Україні"
            C={C}
            last
          />
        </Section>

        {/* ── Data sources ── */}
        <Section
          title="Джерела даних"
          footer="Дані про тривоги надаються alerts.in.ua. Погода — Open-Meteo."
          C={C}
        />
      </Animated.ScrollView>

      <WelcomeSheet
        visible={showWelcome}
        onDone={() => {
          setOnboarded(true);
          setShowWelcome(false);
        }}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container: { flex: 1 },

  // ── Large title ──
  header: {
    paddingTop: Platform.OS === 'ios' ? 64 : 44,
    paddingHorizontal: Space.xl,
    paddingBottom: Space.xl,
  },
  eyebrow: { fontSize: 11, fontWeight: '600', letterSpacing: 1.2, marginBottom: 4 },
  title: { fontSize: 34, fontWeight: '700', letterSpacing: -0.5 },

  content: { paddingTop: Space.xs },

  // ── iOS inset grouped section ──
  section: { marginBottom: Space.sm },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '400',
    letterSpacing: 0,
    paddingHorizontal: Space.xl + 4,
    paddingBottom: 6,
    paddingTop: Space.xl,
    textTransform: 'uppercase',
  },
  sectionFooter: {
    fontSize: 12,
    paddingHorizontal: Space.xl + 4,
    paddingTop: 6,
    lineHeight: 17,
  },
  card: { marginHorizontal: Space.lg, borderRadius: 12, overflow: 'hidden' },

  // ── Row ──
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.lg,
    paddingVertical: 12,
    minHeight: 50,
    gap: Space.md,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowContent: { flex: 1 },
  rowLabel: { fontSize: 15, fontWeight: '400', letterSpacing: -0.1 },
  rowSub: { fontSize: 12, marginTop: 1 },
  rowValue: { fontSize: 14 },
  sep: { height: StyleSheet.hairlineWidth },

  // ── Theme toggle ──
  themeToggle: {
    flexDirection: 'row',
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
    gap: 2,
  },
  themeOpt: {
    width: 32,
    height: 26,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
