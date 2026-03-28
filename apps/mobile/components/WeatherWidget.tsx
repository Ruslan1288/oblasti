import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/hooks/useTheme';
import { fetchWeather, WeatherError, type WeatherData } from '@/lib/weather';
import { weatherMeta } from '@/lib/weatherCode';
import type { ThemeColors } from '@/constants/colors';

export const WEATHER_QUERY_KEY = ['weather'] as const;
export const WEATHER_STALE_MS = 30 * 60 * 1000; // 30 minutes

/** Format updatedAt (UTC ISO) to Kyiv HH:MM */
function formatUpdatedAt(iso: string): string {
  return new Date(iso).toLocaleTimeString('uk-UA', {
    timeZone: 'Europe/Kyiv',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function WeatherSkeleton({ C }: { C: ThemeColors }) {
  return (
    <View style={[s.card, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
      <ActivityIndicator size="small" color={C.textSecondary} />
      <Text style={[s.loadingText, { color: C.textSecondary }]}>Завантаження погоди...</Text>
    </View>
  );
}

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
  return (
    <TouchableOpacity
      style={[s.card, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={s.icon}>{meta.icon}</Text>
      <View style={s.info}>
        <Text style={[s.temp, { color: C.textPrimary }]}>
          {data.temperature > 0 ? '+' : ''}{data.temperature}°C
        </Text>
        <Text style={[s.feels, { color: C.textSecondary }]}>
          Відчувається як {data.apparentTemperature > 0 ? '+' : ''}{data.apparentTemperature}°
        </Text>
        {isStale && (
          <Text style={[s.stale, { color: C.textMuted }]}>
            Дані від {formatUpdatedAt(data.updatedAt)}
          </Text>
        )}
      </View>
      <Text style={[s.label, { color: C.textSecondary }]}>{meta.label}</Text>
    </TouchableOpacity>
  );
}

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
    <View style={[s.card, { backgroundColor: C.surface, borderColor: C.surfaceBorder }]}>
      <Text style={[s.errorText, { color: C.textSecondary }]}>🌡️ Погода недоступна</Text>
      {canRetry && (
        <TouchableOpacity onPress={onRetry} style={s.retryBtn}>
          <Text style={[s.retryText, { color: C.blue }]}>Повторити</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export function WeatherWidget() {
  const C = useTheme();
  const router = useRouter();

  const { data, isLoading, error, isStale, refetch } = useQuery({
    queryKey: WEATHER_QUERY_KEY,
    queryFn: fetchWeather,
    staleTime: WEATHER_STALE_MS,
    retry: (count, err) => {
      // Don't retry on no-network
      if (err instanceof WeatherError && err.type === 'no-network') return false;
      return count < 2;
    },
  });

  if (isLoading && !data) return <WeatherSkeleton C={C} />;

  if (error && !data) {
    const isNoNetwork = error instanceof WeatherError && error.type === 'no-network';
    return (
      <WeatherErrorCard
        canRetry={!isNoNetwork}
        onRetry={refetch}
        C={C}
      />
    );
  }

  if (data) {
    // isStale from TanStack Query is true when data age > staleTime OR when there was an error
    const showStale = isStale || !!error;
    return (
      <WeatherDataCard
        data={data}
        isStale={showStale}
        C={C}
        onPress={() => router.push('/(tabs)/weather-detail')}
      />
    );
  }

  return null;
}

const s = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 14,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  icon: { fontSize: 32 },
  info: { flex: 1 },
  temp: { fontSize: 20, fontWeight: '700' },
  feels: { fontSize: 12, marginTop: 2 },
  stale: { fontSize: 11, marginTop: 2 },
  label: { fontSize: 13, fontWeight: '500' },
  loadingText: { fontSize: 14 },
  errorText: { flex: 1, fontSize: 14 },
  retryBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  retryText: { fontSize: 14, fontWeight: '600' },
});
