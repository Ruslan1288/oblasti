import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/hooks/useTheme';
import { UKRAINE_OBLASTS } from '@/constants/ukraine-map';
import { OBLAST_GROUPS, CITY_GROUPS } from '@/constants/outage-groups';
import { Space } from '@/constants/spacing';

const OPERATOR_LINKS: Record<string, { label: string; url: string }> = {
  kyiv_city: { label: 'Yasno (ДТЕК КЕМ)', url: 'https://yasno.com.ua/check-address' },
  kyiv_oblast: { label: 'ДТЕК КРЕМ', url: 'https://www.dtek-krem.com.ua/ua/shutdowns' },
};

interface Props {
  selectedOblastId: string;
  selectedGroup: string | null;
  setSelectedGroup: (g: string | null) => void;
  onSkip: () => void;
}

export function StepOutage({ selectedOblastId, selectedGroup, setSelectedGroup, onSkip }: Props) {
  const C = useTheme();
  const isKyivCity = selectedOblastId === 'kyiv_city';
  const groups = isKyivCity ? CITY_GROUPS : OBLAST_GROUPS;
  const oblastLabel = UKRAINE_OBLASTS.find((o) => o.id === selectedOblastId)?.nameUk ?? 'Київська';
  const operatorLink = OPERATOR_LINKS[selectedOblastId] ?? null;

  return (
    <View style={s.content}>
      <View style={[s.iconShell, { backgroundColor: C.warning + '15', borderColor: C.warning + '25' }]}>
        <Ionicons name="flash" size={36} color={C.warning} />
      </View>
      <Text style={[s.eyebrow, { color: C.textMuted }]}>КРОК 2 З 3</Text>
      <Text style={[s.title, { color: C.textPrimary }]}>Група відключень</Text>
      <Text style={[s.sub, { color: C.textSecondary }]}>
        {oblastLabel} · {isKyivCity ? 'Київ (місто)' : 'область'}
      </Text>

      {operatorLink && (
        <TouchableOpacity
          style={[s.linkPill, { backgroundColor: C.blueDim, borderColor: C.blue + '25' }]}
          onPress={() => Linking.openURL(operatorLink.url)}
          activeOpacity={0.7}
        >
          <View style={[s.linkIcon, { backgroundColor: C.blue + '18' }]}>
            <Ionicons name="open-outline" size={13} color={C.blue} />
          </View>
          <Text style={[s.linkText, { color: C.blue }]}>Дізнатись групу → {operatorLink.label}</Text>
        </TouchableOpacity>
      )}

      <View style={s.groupGrid}>
        {(groups as readonly string[]).map((g) => {
          const isSelected = selectedGroup === g;
          return (
            <TouchableOpacity
              key={g}
              style={[
                s.groupChip,
                isSelected
                  ? { backgroundColor: C.blue, borderColor: C.blue }
                  : { backgroundColor: C.surface, borderColor: C.surfaceBorder },
              ]}
              onPress={() => { Haptics.selectionAsync(); setSelectedGroup(isSelected ? null : g); }}
              activeOpacity={0.7}
            >
              <Text style={[s.groupChipText, { color: isSelected ? '#fff' : C.textPrimary }]}>{g}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity style={s.skipBtn} onPress={onSkip} activeOpacity={0.6}>
        <Text style={[s.skipText, { color: C.textMuted }]}>Пропустити, налаштую пізніше</Text>
      </TouchableOpacity>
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
  linkPill: {
    flexDirection: 'row', alignItems: 'center', gap: Space.sm,
    borderRadius: 999, borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8, paddingLeft: 8, paddingRight: Space.lg,
    marginBottom: Space.lg, alignSelf: 'flex-start',
  },
  linkIcon: { width: 26, height: 26, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  linkText: { fontSize: 13, fontWeight: '500' },
  groupGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm, marginBottom: Space.lg },
  groupChip: { paddingHorizontal: Space.lg, paddingVertical: Space.md, borderRadius: 999, borderWidth: 1, minWidth: 58, alignItems: 'center' },
  groupChipText: { fontSize: 14, fontWeight: '600' },
  skipBtn: { alignItems: 'center', paddingVertical: Space.md },
  skipText: { fontSize: 13 },
});
