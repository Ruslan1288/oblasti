import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useTheme } from '@/hooks/useTheme';
import { useIsDark } from '@/hooks/useIsDark';
import { type DistrictStatus } from '@/lib/api';
import { Typography } from '@/constants/typography';
import { Space, Radius } from '@/constants/spacing';

interface OblastPopupProps {
  oblastName: string;
  districts: DistrictStatus[];
  onClose: () => void;
}

export function OblastPopup({ oblastName, districts, onClose }: OblastPopupProps) {
  const C = useTheme();
  const isDark = useIsDark();
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={[s.overlay, { backgroundColor: C.overlayLight }]} activeOpacity={1} onPress={onClose}>
        <BlurView tint={isDark ? 'dark' : 'light'} intensity={40} style={StyleSheet.absoluteFill} />
        <TouchableOpacity
          activeOpacity={1}
          style={[s.shell, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}
        >
          <View style={[s.core, { backgroundColor: C.surface }]}>
            <View style={s.cardHeader}>
              <Text style={[Typography.h3, { color: C.textPrimary, flex: 1 }]}>{oblastName}</Text>
              <TouchableOpacity
                onPress={onClose}
                style={[s.closeBtn, { backgroundColor: C.surfaceBorder + '80' }]}
              >
                <Ionicons name="close" size={16} color={C.textSecondary} />
              </TouchableOpacity>
            </View>
            {districts.length === 0 ? (
              <View
                style={[s.badge, { backgroundColor: C.dangerDim, borderColor: C.dangerBorder }]}
              >
                <View style={[s.dot, { backgroundColor: C.danger }]} />
                <Text style={[Typography.label, { color: C.danger }]}>Тривога по всій області</Text>
              </View>
            ) : (
              <>
                <Text
                  style={[Typography.labelSm, { color: C.textSecondary, marginBottom: Space.sm }]}
                >
                  Тривога в районах:
                </Text>
                {districts.map((d) => (
                  <View key={d.district_uid} style={s.districtItem}>
                    <View style={[s.dot, { backgroundColor: C.danger }]} />
                    <View>
                      <Text style={[Typography.label, { color: C.textPrimary }]}>
                        {d.district_name}
                      </Text>
                      {d.raion_name ? (
                        <Text style={[Typography.labelSm, { color: C.textSecondary }]}>
                          {d.raion_name}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ))}
              </>
            )}
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  shell: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 5,
    borderWidth: StyleSheet.hairlineWidth,
  },
  core: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Space.xl,
    gap: Space.md,
    paddingBottom: 40,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Space.sm },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    padding: Space.md,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  districtItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.md,
    paddingVertical: Space.xs,
  },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
});
