import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { Space } from '@/constants/spacing';

export function StepWelcome() {
  const C = useTheme();
  return (
    <View style={s.content}>
      <View style={[s.iconShell, { backgroundColor: C.blueDim, borderColor: C.blue + '25' }]}>
        <Ionicons name="shield-checkmark" size={36} color={C.blue} />
      </View>
      <Text style={[s.eyebrow, { color: C.textMuted }]}>ЦИВІЛЬНА БЕЗПЕКА</Text>
      <Text style={[s.title, { color: C.textPrimary }]}>Вітаємо в Областях</Text>
      <Text style={[s.sub, { color: C.textSecondary }]}>
        Тривоги, графік відключень і комендантська година для вашого регіону — в одному місці.
      </Text>
      <View style={[s.featureList, { backgroundColor: C.surface }]}>
        {[
          { icon: 'warning-outline' as const, color: C.danger, text: 'Повітряні тривоги в реальному часі' },
          { icon: 'flash-outline' as const, color: C.warning, text: 'Графік відключень електроенергії' },
          { icon: 'moon-outline' as const, color: C.blue, text: 'Комендантська година' },
        ].map((f, i) => (
          <View
            key={i}
            style={[s.featureRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.separator }]}
          >
            <View style={[s.featureIcon, { backgroundColor: f.color + '15' }]}>
              <Ionicons name={f.icon} size={16} color={f.color} />
            </View>
            <Text style={[s.featureText, { color: C.textPrimary }]}>{f.text}</Text>
          </View>
        ))}
      </View>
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
  featureList: { borderRadius: 12, overflow: 'hidden' },
  featureRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Space.lg, paddingVertical: 13, gap: Space.md,
  },
  featureIcon: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  featureText: { fontSize: 14 },
});
