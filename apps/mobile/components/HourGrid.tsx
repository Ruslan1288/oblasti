import { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { type OutageWindow } from '@/lib/api';
import { Space, Radius, Shadow } from '@/constants/spacing';

type HourStatus = 'on' | 'definite' | 'possible';

function getHourStatus(h: number, windows: OutageWindow[]): HourStatus {
  for (const w of windows) {
    const start = parseInt(w.start_time);
    const end = w.end_time === '24:00' ? 24 : parseInt(w.end_time);
    if (h >= start && h < end) return w.type === 'definite' ? 'definite' : 'possible';
  }
  return 'on';
}

interface HourGridProps {
  windows: OutageWindow[];
  isToday: boolean;
}

export function HourGrid({ windows, isToday }: HourGridProps) {
  const C = useTheme();
  const nowH = new Date().getHours();
  const blueAlpha = useMemo(() => C.blue + '18', [C.blue]);

  const bgColor: Record<HourStatus, string> = {
    on: C.safeDim,
    definite: C.danger,
    possible: C.warning,
  };
  const fgColor: Record<HourStatus, string> = {
    on: C.safe,
    definite: '#fff',
    possible: '#fff',
  };
  const legendDotColor: Record<HourStatus, string> = {
    on: C.safe,
    definite: C.danger,
    possible: C.warning,
  };

  return (
    <View
      style={[s.shell, { backgroundColor: C.surface, borderColor: C.surfaceBorder, ...Shadow.sm }]}
    >
      <View style={[s.core, { backgroundColor: C.surface }]}>
        <View style={s.rows}>
          {[0, 1, 2, 3].map((row) => (
            <View key={row} style={s.row}>
              {[0, 1, 2, 3, 4, 5].map((col) => {
                const h = row * 6 + col;
                const status = getHourStatus(h, windows);
                const isCurrent = isToday && h === nowH;
                const isPast = isToday && h < nowH;
                return (
                  <View
                    key={h}
                    style={[
                      s.cell,
                      { backgroundColor: bgColor[status], opacity: isPast ? 0.38 : 1 },
                      isCurrent && {
                        backgroundColor: blueAlpha,
                        shadowColor: C.blue,
                        shadowOpacity: 0.45,
                        shadowRadius: 8,
                        shadowOffset: { width: 0, height: 2 },
                      },
                    ]}
                  >
                    <Text
                      style={[
                        s.label,
                        { color: isCurrent ? C.blue : fgColor[status] },
                        isCurrent && { fontWeight: '800' },
                      ]}
                    >
                      {String(h).padStart(2, '0')}
                    </Text>
                  </View>
                );
              })}
            </View>
          ))}
        </View>

        <View style={[s.legendRow, { borderTopColor: C.separator }]}>
          {[
            { status: 'on' as HourStatus, label: 'Є світло' },
            { status: 'definite' as HourStatus, label: 'Відключення' },
            { status: 'possible' as HourStatus, label: 'Можливе' },
          ].map(({ status, label }) => (
            <View key={status} style={s.legendItem}>
              <View style={[s.legendDot, { backgroundColor: legendDotColor[status] }]} />
              <Text style={[s.legendText, { color: C.textMuted }]}>{label}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

export function HourGridSkeleton() {
  const C = useTheme();
  return (
    <View style={[s.shell, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
      <View style={[s.core, { backgroundColor: C.surface, opacity: 0.35 }]}>
        <View style={s.rows}>
          {[0, 1, 2, 3].map((row) => (
            <View key={row} style={s.row}>
              {[0, 1, 2, 3, 4, 5].map((col) => (
                <View key={col} style={[s.cell, { backgroundColor: C.surfaceBorder }]} />
              ))}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  shell: {
    borderRadius: 24,
    padding: 5,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Space.section,
  },
  core: { borderRadius: Radius.xl, overflow: 'hidden' },
  rows: { padding: Space.md, gap: Space.sm },
  row: { flexDirection: 'row', gap: Space.sm },
  cell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 13, fontWeight: '500' },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Space.xl,
    paddingVertical: Space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Space.lg,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: 999 },
  legendText: { fontSize: 11, fontWeight: '500' },
});
