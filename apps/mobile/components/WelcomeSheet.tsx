import { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  SafeAreaView,
  TouchableOpacity,
  FlatList,
  Switch,
  Animated,
  TextInput,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/lib/store';
import { UKRAINE_OBLASTS } from '@/constants/ukraine-map';
import { OBLAST_GROUPS, CITY_GROUPS } from '@/constants/outage-groups';
import { Space } from '@/constants/spacing';
import { Typography } from '@/constants/typography';

type Step = 'welcome' | 'region' | 'outage' | 'notifications';

const STEPS: Step[] = ['welcome', 'region', 'outage', 'notifications'];

const OPERATOR_LINKS: Record<string, { label: string; url: string }> = {
  kyiv_city: { label: 'Yasno (ДТЕК КЕМ)', url: 'https://yasno.com.ua/check-address' },
  kyiv_oblast: { label: 'ДТЕК КРЕМ', url: 'https://www.dtek-krem.com.ua/ua/shutdowns' },
};

interface Props {
  visible: boolean;
  onDone: () => void;
}

export function WelcomeSheet({ visible, onDone }: Props) {
  const C = useTheme();
  const { prefs, setOutageOblastId, setOutageGroup, setOutageSource, setNotifyAlarm } =
    useAppStore();

  const [step, setStep] = useState<Step>('welcome');
  const [selectedOblastId, setSelectedOblastId] = useState(prefs.outageOblastId ?? 'kyiv_oblast');
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [notifyEnabled, setNotifyEnabled] = useState(true);
  const [search, setSearch] = useState('');

  const isKyivCity = selectedOblastId === 'kyiv_city';
  const groups = isKyivCity ? CITY_GROUPS : OBLAST_GROUPS;
  const oblastLabel = UKRAINE_OBLASTS.find((o) => o.id === selectedOblastId)?.nameUk ?? 'Київська';
  const operatorLink = OPERATOR_LINKS[selectedOblastId] ?? null;

  const filteredOblasts = UKRAINE_OBLASTS.filter(
    (o) => search.trim() === '' || o.nameUk.toLowerCase().includes(search.toLowerCase()),
  );

  // Spring-анімація кнопки
  const btnScale = useRef(new Animated.Value(1)).current;
  const onBtnPress = (fn: () => void) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.spring(btnScale, { toValue: 0.94, useNativeDriver: true, speed: 60, bounciness: 0 }),
      Animated.spring(btnScale, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 8 }),
    ]).start();
    fn();
  };

  const goNext = () => {
    if (step === 'welcome') onBtnPress(() => setStep('region'));
    else if (step === 'region')
      onBtnPress(() => {
        setSearch('');
        setStep('outage');
      });
    else if (step === 'outage') onBtnPress(() => setStep('notifications'));
    else onBtnPress(handleDone);
  };

  const handleDone = () => {
    setOutageOblastId(selectedOblastId);
    setNotifyAlarm(notifyEnabled);
    if (selectedGroup) {
      setOutageGroup(selectedGroup);
      setOutageSource(isKyivCity ? 'city' : 'oblast');
    }
    onDone();
  };

  const handleSkipOutage = () => {
    // Пропустити вибір групи — GroupWizard на вкладці "Графік" з'явиться пізніше
    onBtnPress(() => setStep('notifications'));
  };

  const isLastStep = step === 'notifications';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => {}}
    >
      <SafeAreaView style={[styles.sheet, { backgroundColor: C.bg }]}>
        {/* ── Прогрес ── */}
        <View style={styles.progressRow}>
          {STEPS.map((s) => (
            <View
              key={s}
              style={[
                styles.progressDot,
                { backgroundColor: s === step ? C.blue : C.surfaceBorder },
              ]}
            />
          ))}
        </View>

        {/* ── Крок 1: Welcome ── */}
        {step === 'welcome' && (
          <View style={styles.content}>
            <View
              style={[styles.iconShell, { backgroundColor: C.blueDim, borderColor: C.blue + '25' }]}
            >
              <Ionicons name="shield-checkmark" size={36} color={C.blue} />
            </View>
            <Text style={[styles.eyebrow, { color: C.textMuted }]}>ЦИВІЛЬНА БЕЗПЕКА</Text>
            <Text style={[styles.title, { color: C.textPrimary }]}>Вітаємо в Областях</Text>
            <Text style={[styles.sub, { color: C.textSecondary }]}>
              Тривоги, графік відключень і комендантська година для вашого регіону — в одному місці.
            </Text>
            <View style={[styles.featureList, { backgroundColor: C.surface }]}>
              {[
                {
                  icon: 'warning-outline' as const,
                  color: C.danger,
                  text: 'Повітряні тривоги в реальному часі',
                },
                {
                  icon: 'flash-outline' as const,
                  color: C.warning,
                  text: 'Графік відключень електроенергії',
                },
                { icon: 'moon-outline' as const, color: C.blue, text: 'Комендантська година' },
              ].map((f, i) => (
                <View
                  key={i}
                  style={[
                    styles.featureRow,
                    i > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: C.separator,
                    },
                  ]}
                >
                  <View style={[styles.featureIcon, { backgroundColor: f.color + '15' }]}>
                    <Ionicons name={f.icon} size={16} color={f.color} />
                  </View>
                  <Text style={[styles.featureText, { color: C.textPrimary }]}>{f.text}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ── Крок 2: Регіон ── */}
        {step === 'region' && (
          <View style={styles.content}>
            <Text style={[styles.eyebrow, { color: C.textMuted }]}>КРОК 1 З 3</Text>
            <Text style={[styles.title, { color: C.textPrimary }]}>Ваш регіон</Text>

            {/* Пошук */}
            <View
              style={[
                styles.searchRow,
                { backgroundColor: C.surface, borderColor: C.surfaceBorder },
              ]}
            >
              <Ionicons name="search-outline" size={16} color={C.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: C.textPrimary }]}
                placeholder="Пошук регіону..."
                placeholderTextColor={C.textMuted}
                value={search}
                onChangeText={setSearch}
                autoCorrect={false}
              />
              {search.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearch('')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close-circle" size={16} color={C.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            <FlatList
              data={filteredOblasts}
              keyExtractor={(o) => o.id}
              style={[styles.list, { borderColor: C.surfaceBorder }]}
              keyboardShouldPersistTaps="handled"
              ItemSeparatorComponent={() => (
                <View
                  style={{
                    height: StyleSheet.hairlineWidth,
                    backgroundColor: C.separator,
                    marginLeft: 52,
                  }}
                />
              )}
              renderItem={({ item }) => {
                const isSelected = selectedOblastId === item.id;
                return (
                  <TouchableOpacity
                    style={[
                      styles.regionRow,
                      { backgroundColor: isSelected ? C.blueDim : C.surface },
                    ]}
                    onPress={() => setSelectedOblastId(item.id)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        Typography.body,
                        {
                          color: isSelected ? C.blue : C.textPrimary,
                          flex: 1,
                          fontWeight: isSelected ? '600' : '400',
                        },
                      ]}
                    >
                      {item.nameUk}
                    </Text>
                    {isSelected && <Ionicons name="checkmark-circle" size={20} color={C.blue} />}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        )}

        {/* ── Крок 3: Графік відключень ── */}
        {step === 'outage' && (
          <View style={styles.content}>
            <View
              style={[
                styles.iconShell,
                { backgroundColor: C.warning + '15', borderColor: C.warning + '25' },
              ]}
            >
              <Ionicons name="flash" size={36} color={C.warning} />
            </View>
            <Text style={[styles.eyebrow, { color: C.textMuted }]}>КРОК 2 З 3</Text>
            <Text style={[styles.title, { color: C.textPrimary }]}>Група відключень</Text>
            <Text style={[styles.sub, { color: C.textSecondary }]}>
              {oblastLabel} · {isKyivCity ? 'Київ (місто)' : 'область'}
            </Text>

            {/* Посилання на оператора */}
            {operatorLink && (
              <TouchableOpacity
                style={[
                  styles.linkPill,
                  { backgroundColor: C.blueDim, borderColor: C.blue + '25' },
                ]}
                onPress={() => Linking.openURL(operatorLink.url)}
                activeOpacity={0.7}
              >
                <View style={[styles.linkIcon, { backgroundColor: C.blue + '18' }]}>
                  <Ionicons name="open-outline" size={13} color={C.blue} />
                </View>
                <Text style={[styles.linkText, { color: C.blue }]}>
                  Дізнатись групу → {operatorLink.label}
                </Text>
              </TouchableOpacity>
            )}

            {/* Чіпи груп */}
            <View style={styles.groupGrid}>
              {(groups as readonly string[]).map((g) => {
                const isSelected = selectedGroup === g;
                return (
                  <TouchableOpacity
                    key={g}
                    style={[
                      styles.groupChip,
                      isSelected
                        ? { backgroundColor: C.blue, borderColor: C.blue }
                        : { backgroundColor: C.surface, borderColor: C.surfaceBorder },
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setSelectedGroup(isSelected ? null : g);
                    }}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[styles.groupChipText, { color: isSelected ? '#fff' : C.textPrimary }]}
                    >
                      {g}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Пропустити */}
            <TouchableOpacity style={styles.skipBtn} onPress={handleSkipOutage} activeOpacity={0.6}>
              <Text style={[styles.skipText, { color: C.textMuted }]}>
                Пропустити, налаштую пізніше
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Крок 4: Сповіщення ── */}
        {step === 'notifications' && (
          <View style={styles.content}>
            <View
              style={[
                styles.iconShell,
                { backgroundColor: C.danger + '15', borderColor: C.danger + '25' },
              ]}
            >
              <Ionicons name="notifications" size={36} color={C.danger} />
            </View>
            <Text style={[styles.eyebrow, { color: C.textMuted }]}>КРОК 3 З 3</Text>
            <Text style={[styles.title, { color: C.textPrimary }]}>Сповіщення</Text>
            <Text style={[styles.sub, { color: C.textSecondary }]}>
              Отримуйте сповіщення про повітряну тривогу у вашому регіоні.
            </Text>
            <View
              style={[
                styles.toggleCard,
                { backgroundColor: C.surface, borderColor: C.surfaceBorder },
              ]}
            >
              <View style={[styles.toggleIcon, { backgroundColor: C.danger + '15' }]}>
                <Ionicons name="warning-outline" size={16} color={C.danger} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.body, { color: C.textPrimary }]}>Повітряна тривога</Text>
                <Text style={[Typography.labelSm, { color: C.textMuted }]}>
                  Критичний звуковий сигнал
                </Text>
              </View>
              <Switch
                value={notifyEnabled}
                onValueChange={setNotifyEnabled}
                trackColor={{ false: C.surfaceBorder, true: C.blue }}
                thumbColor="#fff"
                ios_backgroundColor={C.surfaceBorder}
              />
            </View>
            <Text style={[styles.hint, { color: C.textMuted }]}>
              Можна змінити в будь-який час у налаштуваннях.
            </Text>
          </View>
        )}

        {/* ── Кнопка дії ── */}
        <View style={styles.footer}>
          <Animated.View style={{ transform: [{ scale: btnScale }] }}>
            <TouchableOpacity
              style={[
                styles.btn,
                { backgroundColor: step === 'outage' && !selectedGroup ? C.surfaceBorder : C.blue },
              ]}
              activeOpacity={1}
              onPress={goNext}
            >
              <Text
                style={[
                  styles.btnText,
                  { color: step === 'outage' && !selectedGroup ? C.textMuted : '#fff' },
                ]}
              >
                {isLastStep
                  ? 'Почати'
                  : step === 'outage' && selectedGroup
                    ? `Група ${selectedGroup}`
                    : 'Далі'}
              </Text>
              <View
                style={[
                  styles.btnIcon,
                  {
                    backgroundColor:
                      step === 'outage' && !selectedGroup
                        ? C.surfaceBorder
                        : 'rgba(255,255,255,0.22)',
                  },
                ]}
              >
                <Ionicons
                  name={isLastStep ? 'checkmark' : 'arrow-forward'}
                  size={14}
                  color={step === 'outage' && !selectedGroup ? C.textMuted : '#fff'}
                />
              </View>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1 },

  progressRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    paddingTop: Space.lg,
    paddingBottom: Space.sm,
  },
  progressDot: { width: 20, height: 3, borderRadius: 2 },

  content: { flex: 1, paddingHorizontal: Space.xl, paddingTop: Space.lg },

  iconShell: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Space.lg,
  },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 6 },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5, marginBottom: Space.sm },
  sub: { fontSize: 15, lineHeight: 22, marginBottom: Space.lg },

  featureList: { borderRadius: 12, overflow: 'hidden' },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.lg,
    paddingVertical: 13,
    gap: Space.md,
  },
  featureIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { fontSize: 14 },

  // Пошук
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Space.md,
    paddingVertical: 9,
    marginBottom: Space.sm,
  },
  searchInput: { flex: 1, fontSize: 15, padding: 0 },

  list: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    flexGrow: 0,
    maxHeight: 360,
  },
  regionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.lg,
    paddingVertical: 13,
  },

  // Графік відключень
  linkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: Space.lg,
    marginBottom: Space.lg,
    alignSelf: 'flex-start',
  },
  linkIcon: {
    width: 26,
    height: 26,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkText: { fontSize: 13, fontWeight: '500' },

  groupGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.sm,
    marginBottom: Space.lg,
  },
  groupChip: {
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    borderRadius: 999,
    borderWidth: 1,
    minWidth: 58,
    alignItems: 'center',
  },
  groupChipText: { fontSize: 14, fontWeight: '600' },

  skipBtn: { alignItems: 'center', paddingVertical: Space.md },
  skipText: { fontSize: 13 },

  // Сповіщення
  toggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Space.lg,
    paddingVertical: 13,
    gap: Space.md,
    marginBottom: Space.sm,
  },
  toggleIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: { fontSize: 12, lineHeight: 17 },

  footer: { paddingHorizontal: Space.xl, paddingBottom: Space.lg },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    paddingLeft: Space.xl,
    paddingRight: 6,
    paddingVertical: 6,
    gap: Space.sm,
  },
  btnText: { fontSize: 16, fontWeight: '600', flex: 1, textAlign: 'center' },
  btnIcon: {
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
