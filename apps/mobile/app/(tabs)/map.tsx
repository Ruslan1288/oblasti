import { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  useWindowDimensions,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { fetchAlarms, fetchDistricts } from '@/lib/api';
import { UkraineAlarmMap } from '@/components/UkraineAlarmMap';
import { QueryError } from '@/components/QueryError';
import { Typography } from '@/constants/typography';
import { Space, Radius, Shadow } from '@/constants/spacing';

export default function MapScreen() {
  const C = useTheme();
  const { width } = useWindowDimensions();
  const mapWidth = Math.min(width - Space.lg * 2 - Space.lg * 2, 640);

  const {
    data: alarms,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['alarms-map'],
    queryFn: fetchAlarms,
    refetchInterval: 15_000,
  });

  const { data: districts = [] } = useQuery({
    queryKey: ['alarms-map-districts'],
    queryFn: fetchDistricts,
    refetchInterval: 15_000,
  });

  const activeCount = useMemo(
    () => (alarms ?? []).filter((alarm) => alarm.is_active).length,
    [alarms],
  );

  return (
    <View style={[s.container, { backgroundColor: C.bg }]}>
      <ScrollView
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={C.blue} />
        }
      >
        <View style={s.header}>
          <Text style={[Typography.labelSm, { color: C.textMuted }]}>КАРТА ОБЛАСТЕЙ</Text>
          <Text style={[Typography.h1, { color: C.textPrimary }]}>Стан тривог</Text>
          <Text style={[Typography.body, { color: C.textSecondary }]}>
            Оновлюється автоматично кожні 15 секунд.
          </Text>
        </View>

        <View
          style={[
            s.statusShell,
            { backgroundColor: C.surface, borderColor: C.surfaceBorder },
            Shadow.sm,
          ]}
        >
          <View
            style={[s.statusIcon, { backgroundColor: activeCount > 0 ? C.dangerDim : C.safeDim }]}
          >
            <Ionicons
              name={activeCount > 0 ? 'warning' : 'shield-checkmark'}
              size={22}
              color={activeCount > 0 ? C.danger : C.safe}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[Typography.h3, { color: C.textPrimary }]}>
              {activeCount > 0 ? `${activeCount} активних тривог` : 'В областях спокійно'}
            </Text>
            <Text style={[Typography.bodySm, { color: C.textSecondary }]}>
              Дані по областях і районах беруться з сервісу тривог.
            </Text>
          </View>
        </View>

        {isError && !alarms ? (
          <QueryError onRetry={refetch} message="Не вдалось завантажити карту тривог" />
        ) : (
          <View
            style={[
              s.mapShell,
              { backgroundColor: C.surface, borderColor: C.surfaceBorder },
              Shadow.sm,
            ]}
          >
            <View style={[s.mapCore, { backgroundColor: C.surfaceElevated }]}>
              {isLoading ? (
                <View style={[s.mapSkeleton, { backgroundColor: C.surfaceBorder }]} />
              ) : (
                <UkraineAlarmMap
                  alarms={alarms ?? []}
                  districts={districts}
                  width={mapWidth}
                  C={C}
                />
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingTop: 72,
    paddingHorizontal: Space.lg,
    paddingBottom: 120,
    gap: Space.lg,
  },
  header: {
    gap: Space.xs,
  },
  statusShell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Space.md,
  },
  statusIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapShell: {
    borderRadius: Radius.xxl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 5,
  },
  mapCore: {
    borderRadius: Radius.xl,
    padding: Space.md,
    alignItems: 'center',
    overflow: 'hidden',
  },
  mapSkeleton: {
    width: '100%',
    aspectRatio: 680 / 430,
    borderRadius: Radius.lg,
  },
});
