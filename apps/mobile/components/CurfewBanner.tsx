import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { fetchCurfews } from '@/lib/api';
import { useTheme } from '@/hooks/useTheme';
import { Space } from '@/constants/spacing';

function formatCurfewTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
}

export function CurfewBanner() {
  const C = useTheme();
  const { data: curfews } = useQuery({
    queryKey: ['curfews'],
    queryFn: fetchCurfews,
    refetchInterval: 300_000,
    // Тихий fallback — не показуємо банер при помилці
  });

  const active = curfews?.find((c) => c.is_active) ?? null;
  if (!active) return null;

  const start = formatCurfewTime(active.starts_at);
  const end   = active.ends_at ? formatCurfewTime(active.ends_at) : null;
  const timeLabel = end ? `${start} – ${end}` : `з ${start}`;

  return (
    <View style={[styles.pill, { backgroundColor: C.warningDim, borderColor: C.warningBorder ?? C.warning + '40' }]}>
      <Ionicons name="moon" size={13} color={C.warning} />
      <Text style={[styles.label, { color: C.warning }]}>
        Комендантська година: {timeLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection:     'row',
    alignItems:        'center',
    alignSelf:         'flex-start',
    gap:               6,
    borderRadius:      999,
    borderWidth:       StyleSheet.hairlineWidth,
    paddingHorizontal: Space.md,
    paddingVertical:   7,
    marginHorizontal:  Space.lg,
    marginBottom:      Space.md,
  },
  label: {
    fontSize:   13,
    fontWeight: '500',
  },
});
