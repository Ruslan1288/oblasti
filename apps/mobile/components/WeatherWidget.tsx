import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import { useShimmer } from '@/hooks/useShimmer';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import {
  formatUpdatedAt,
  WeatherError,
  weatherQueryOptions,
  type WeatherData,
} from '@/lib/weather';
import { weatherMeta } from '@/lib/weatherCode';
import { Shadow, Radius, Space } from '@/constants/spacing';
import { Typography } from '@/constants/typography';
import type { ThemeColors } from '@/constants/colors';

// ─── Skeleton ────────────────────────────────────────────────────────────────

function WeatherSkeleton({ C }: { C: ThemeColors }) {
  const shimmer = useShimmer();
  return (
    <Animated.View style={[s.card, { backgroundColor: C.surface, ...Shadow.sm, opacity: shimmer }]}>
      <View style={[s.accentStrip, { backgroundColor: C.surfaceBorder }]} />
      <View style={s.body}>
        <View style={[s.skeletonIcon, { backgroundColor: C.surfaceBorder }]} />
        <View style={s.info}>
          <View style={[s.skeletonLine, { width: 64, backgroundColor: C.surfaceBorder }]} />
          <View
            style={[s.skeletonLine, { width: 100, marginTop: 6, backgroundColor: C.surfaceBorder }]}
          />
        </View>
        <View style={[s.skeletonLine, { width: 48, backgroundColor: C.surfaceBorder }]} />
      </View>
    </Animated.View>
  );
}

// ─── Data card ───────────────────────────────────────────────────────────────

function WeatherDataCard({
  data,
  isStale,
  C,
  onPress,
}: {
  data: WeatherData;
  isStale: boolean;
  C: ThemeColors;
  onPress: () => void;
}) {
  const meta = weatherMeta(data.weatherCode);
  const tempSign = data.temperature > 0 ? '+' : '';
  const feelsSign = data.apparentTemperature > 0 ? '+' : '';

  return (
    <TouchableOpacity
      style={[s.card, { backgroundColor: C.surface, ...Shadow.sm }]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityLabel={`Погода: ${meta.label}, ${tempSign}${data.temperature}°C, відчувається ${feelsSign}${data.apparentTemperature}°`}
      accessibilityRole="button"
    >
      {/* Condition-reactive accent strip */}
      <View style={[s.accentStrip, { backgroundColor: meta.accentColor }]} />

      <View style={s.body}>
        {/* Left: icon + temps */}
        <Text style={s.icon}>{meta.icon}</Text>
        <View style={s.info}>
          <Text style={[s.temp, { color: C.textPrimary }]}>
            {tempSign}
            {data.temperature}°C
          </Text>
          <Text style={[s.feels, { color: C.textSecondary }]}>
            Відчувається {feelsSign}
            {data.apparentTemperature}°
          </Text>
          {isStale && (
            <Text style={[s.stale, { color: C.textMuted }]}>
              Дані від {formatUpdatedAt(data.updatedAt)}
            </Text>
          )}
        </View>

        {/* Right: condition + chevron */}
        <View style={s.right}>
          <Text style={[s.label, { color: C.textSecondary }]}>{meta.label}</Text>
          <Ionicons name="chevron-forward" size={14} color={C.textMuted} style={s.chevron} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ─── Error card ───────────────────────────────────────────────────────────────

function WeatherErrorCard({
  canRetry,
  onRetry,
  C,
}: {
  canRetry: boolean;
  onRetry: () => void;
  C: ThemeColors;
}) {
  return (
    <View style={[s.card, { backgroundColor: C.surface, ...Shadow.sm }]}>
      <View style={[s.accentStrip, { backgroundColor: C.warning }]} />
      <View style={s.body}>
        <Ionicons name="cloud-offline-outline" size={22} color={C.textMuted} />
        <Text style={[s.errorText, { color: C.textSecondary }]}>Погода недоступна</Text>
        {canRetry && (
          <TouchableOpacity
            onPress={onRetry}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Повторити завантаження погоди"
          >
            <Text style={[s.retryText, { color: C.blue }]}>Повторити</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// ─── Export ───────────────────────────────────────────────────────────────────

export function WeatherWidget() {
  const C = useTheme();
  const router = useRouter();

  const { data, isLoading, error, isStale, refetch } = useQuery(weatherQueryOptions);

  if (isLoading && !data) return <WeatherSkeleton C={C} />;

  if (error && !data) {
    const isNoNetwork = error instanceof WeatherError && error.type === 'no-network';
    return <WeatherErrorCard canRetry={!isNoNetwork} onRetry={refetch} C={C} />;
  }

  if (data) {
    return (
      <WeatherDataCard
        data={data}
        isStale={isStale || !!error}
        C={C}
        onPress={() => router.push('/(tabs)/weather-detail')}
      />
    );
  }

  return null;
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  card: {
    marginHorizontal: Space.lg,
    marginBottom: Space.lg,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  accentStrip: {
    height: 4,
    width: '100%',
  },
  body: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    gap: Space.md,
  },
  icon: {
    fontSize: 28,
    lineHeight: 34,
  },
  info: {
    flex: 1,
  },
  temp: {
    ...Typography.numMd,
  },
  feels: {
    ...Typography.labelSm,
    marginTop: 2,
  },
  stale: {
    ...Typography.caption,
    marginTop: 2,
  },
  right: {
    alignItems: 'flex-end',
    gap: 2,
  },
  label: {
    ...Typography.label,
    textAlign: 'right',
  },
  chevron: {
    marginTop: 2,
  },
  errorText: {
    ...Typography.body,
    flex: 1,
  },
  retryText: {
    ...Typography.label,
  },
  // Skeleton placeholders
  skeletonIcon: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
  },
  skeletonLine: {
    height: 14,
    borderRadius: Radius.sm,
  },
});
