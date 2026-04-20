import { useRef, useState } from 'react';
import { View, Text, StyleSheet, Modal, SafeAreaView, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/lib/store';
import { Space } from '@/constants/spacing';
import { StepWelcome } from './welcome/StepWelcome';
import { StepRegion } from './welcome/StepRegion';
import { StepOutage } from './welcome/StepOutage';
import { StepNotifications } from './welcome/StepNotifications';

type Step = 'welcome' | 'region' | 'outage' | 'notifications';

const STEPS: Step[] = ['welcome', 'region', 'outage', 'notifications'];

interface Props {
  visible: boolean;
  onDone: () => void;
}

export function WelcomeSheet({ visible, onDone }: Props) {
  const C = useTheme();
  const { prefs, setOutageOblastId, setOutageGroup, setOutageSource, setNotifyAlarm } = useAppStore();

  const [step, setStep] = useState<Step>('welcome');
  const [selectedOblastId, setSelectedOblastId] = useState(prefs.outageOblastId ?? 'kyiv_oblast');
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [notifyEnabled, setNotifyEnabled] = useState(true);
  const [search, setSearch] = useState('');

  const btnScale = useRef(new Animated.Value(1)).current;

  const animateBtn = (fn: () => void) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.sequence([
      Animated.spring(btnScale, { toValue: 0.94, useNativeDriver: true, speed: 60, bounciness: 0 }),
      Animated.spring(btnScale, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 8 }),
    ]).start();
    fn();
  };

  const handleDone = () => {
    setOutageOblastId(selectedOblastId);
    setNotifyAlarm(notifyEnabled);
    if (selectedGroup) {
      setOutageGroup(selectedGroup);
      setOutageSource(selectedOblastId === 'kyiv_city' ? 'city' : 'oblast');
    }
    onDone();
  };

  const goNext = () => {
    if (step === 'welcome') animateBtn(() => setStep('region'));
    else if (step === 'region') animateBtn(() => { setSearch(''); setStep('outage'); });
    else if (step === 'outage') animateBtn(() => setStep('notifications'));
    else animateBtn(handleDone);
  };

  const isLastStep = step === 'notifications';
  const btnDisabled = step === 'outage' && !selectedGroup;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => {}}>
      <SafeAreaView style={[s.sheet, { backgroundColor: C.bg }]}>
        {/* Progress */}
        <View style={s.progressRow}>
          {STEPS.map((st) => (
            <View key={st} style={[s.progressDot, { backgroundColor: st === step ? C.blue : C.surfaceBorder }]} />
          ))}
        </View>

        {/* Step content */}
        {step === 'welcome' && <StepWelcome />}
        {step === 'region' && (
          <StepRegion
            selectedOblastId={selectedOblastId}
            setSelectedOblastId={setSelectedOblastId}
            search={search}
            setSearch={setSearch}
          />
        )}
        {step === 'outage' && (
          <StepOutage
            selectedOblastId={selectedOblastId}
            selectedGroup={selectedGroup}
            setSelectedGroup={setSelectedGroup}
            onSkip={() => animateBtn(() => setStep('notifications'))}
          />
        )}
        {step === 'notifications' && (
          <StepNotifications notifyEnabled={notifyEnabled} setNotifyEnabled={setNotifyEnabled} />
        )}

        {/* Footer button */}
        <View style={s.footer}>
          <Animated.View style={{ transform: [{ scale: btnScale }] }}>
            <TouchableOpacity
              style={[s.btn, { backgroundColor: btnDisabled ? C.surfaceBorder : C.blue }]}
              activeOpacity={1}
              onPress={goNext}
            >
              <Text style={[s.btnText, { color: btnDisabled ? C.textMuted : '#fff' }]}>
                {isLastStep ? 'Почати' : step === 'outage' && selectedGroup ? `Група ${selectedGroup}` : 'Далі'}
              </Text>
              <View style={[s.btnIcon, { backgroundColor: btnDisabled ? C.surfaceBorder : C.glassWhite }]}>
                <Ionicons
                  name={isLastStep ? 'checkmark' : 'arrow-forward'}
                  size={14}
                  color={btnDisabled ? C.textMuted : '#fff'}
                />
              </View>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const s = StyleSheet.create({
  sheet: { flex: 1 },
  progressRow: {
    flexDirection: 'row', justifyContent: 'center',
    gap: 6, paddingTop: Space.lg, paddingBottom: Space.sm,
  },
  progressDot: { width: 20, height: 3, borderRadius: 2 },
  footer: { paddingHorizontal: Space.xl, paddingBottom: Space.lg },
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderRadius: 999, paddingLeft: Space.xl, paddingRight: 6, paddingVertical: 6, gap: Space.sm,
  },
  btnText: { fontSize: 16, fontWeight: '600', flex: 1, textAlign: 'center' },
  btnIcon: { width: 36, height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
});
