import { View, Text, StyleSheet, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { Typography } from '@/constants/typography';
import { Space } from '@/constants/spacing';

interface Props {
  notifyEnabled: boolean;
  setNotifyEnabled: (v: boolean) => void;
}

export function StepNotifications({ notifyEnabled, setNotifyEnabled }: Props) {
  const C = useTheme();
  return (
    <View style={s.content}>
      <View style={[s.iconShell, { backgroundColor: C.danger + '15', borderColor: C.danger + '25' }]}>
        <Ionicons name="notifications" size={36} color={C.danger} />
      </View>
      <Text style={[s.eyebrow, { color: C.textMuted }]}>КРОК 3 З 3</Text>
      <Text style={[s.title, { color: C.textPrimary }]}>Сповіщення</Text>
      <Text style={[s.sub, { color: C.textSecondary }]}>
        Отримуйте сповіщення про повітряну тривогу у вашому регіоні.
      </Text>
      <View style={[s.toggleCard, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
        <View style={[s.toggleIcon, { backgroundColor: C.danger + '15' }]}>
          <Ionicons name="warning-outline" size={16} color={C.danger} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[Typography.body, { color: C.textPrimary }]}>Повітряна тривога</Text>
          <Text style={[Typography.labelSm, { color: C.textMuted }]}>Критичний звуковий сигнал</Text>
        </View>
        <Switch
          value={notifyEnabled}
          onValueChange={setNotifyEnabled}
          trackColor={{ false: C.switchTrack, true: C.blue }}
          thumbColor="#fff"
          ios_backgroundColor={C.switchTrack}
        />
      </View>
      <Text style={[s.hint, { color: C.textMuted }]}>
        Можна змінити в будь-який час у налаштуваннях.
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  content: { flex: 1, paddingHorizontal: Space.xl, paddingTop: Space.lg },
  iconShell: {
    width: 72, height: 72, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth, marginBottom: Space.lg,
  },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 6 },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5, marginBottom: Space.sm },
  sub: { fontSize: 15, lineHeight: 22, marginBottom: Space.lg },
  toggleCard: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 12, borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Space.lg, paddingVertical: 13,
    gap: Space.md, marginBottom: Space.sm,
  },
  toggleIcon: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  hint: { fontSize: 12, lineHeight: 17 },
});
