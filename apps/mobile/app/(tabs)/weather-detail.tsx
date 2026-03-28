import {
  View, Text, StyleSheet, ScrollView, FlatList,
  TouchableOpacity, RefreshControl, Platform, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { fetchWeather, formatUpdatedAt, WeatherError, type HourlyEntry } from '@/lib/weather';
import { weatherMeta } from '@/lib/weatherCode';
import { WEATHER_QUERY_KEY, WEATHER_STALE_MS } from '@/components/WeatherWidget';

function formatHour(time: string): string {
  return time.split('T')[1].slice(0, 5); // "HH:00"
}

function HourlyItem({ entry }: { entry: HourlyEntry }) {
  const meta = weatherMeta(entry.weatherCode);
  const C = useTheme();
  return (
    <View style={[h.item, { backgroundColor: C.surfaceElevated, borderColor: C.surfaceBorder }]}>
      <Text style={[h.time, { color: C.textSecondary }]}>{formatHour(entry.time)}</Text>
      <Text style={h.icon}>{meta.icon}</Text>
      <Text style={[h.temp, { color: C.textPrimary }]}>
        {entry.temperature > 0 ? '+' : ''}{entry.temperature}°
      </Text>
    </View>
  );
}

export default function WeatherDetailScreen() {
  const C = useTheme();
  const router = useRouter();

  const { data, isLoading, isRefetching, error, isStale, refetch } = useQuery({
    queryKey: WEATHER_QUERY_KEY,
    queryFn: fetchWeather,
    staleTime: WEATHER_STALE_MS,
    retry: (count, err) => {
      if (err instanceof WeatherError && err.type === 'no-network') return false;
      return count < 2;
    },
  });

  const meta = data ? weatherMeta(data.weatherCode) : null;
  const showStale = isStale || !!error;

  if (isLoading && !data) {
    return (
      <View style={[s.container, { backgroundColor: C.bg }]}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
            <Ionicons name="chevron-back" size={24} color={C.textPrimary} />
          </TouchableOpacity>
          <Text style={[s.title, { color: C.textPrimary }]}>Погода</Text>
          <View style={s.backBtn} />
        </View>
        <View style={s.loadingState}>
          <ActivityIndicator size="large" color={C.blue} />
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={[s.container, { backgroundColor: C.bg }]}
      contentContainerStyle={s.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={() => refetch()}
          tintColor={C.blue}
        />
      }
    >
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Ionicons name="chevron-back" size={24} color={C.textPrimary} />
        </TouchableOpacity>
        <Text style={[s.title, { color: C.textPrimary }]}>Погода</Text>
        <View style={s.backBtn} />
      </View>

      {data && meta ? (
        <>
          {/* Current conditions */}
          <View style={s.current}>
            <Text style={s.bigIcon}>{meta.icon}</Text>
            <Text style={[s.bigTemp, { color: C.textPrimary }]}>
              {data.temperature > 0 ? '+' : ''}{data.temperature}°C
            </Text>
            <Text style={[s.condLabel, { color: C.textSecondary }]}>{meta.label}</Text>
            <Text style={[s.feels, { color: C.textMuted }]}>
              Відчувається як {data.apparentTemperature > 0 ? '+' : ''}{data.apparentTemperature}°
            </Text>
          </View>

          {/* Hourly forecast */}
          <Text style={[s.sectionTitle, { color: C.textSecondary }]}>Сьогодні погодинно</Text>
          {data.hourly.length === 0 ? (
            <Text style={[s.emptyHourly, { color: C.textMuted }]}>Дані на сьогодні вичерпано</Text>
          ) : (
            <FlatList
              data={data.hourly}
              keyExtractor={(item) => item.time}
              renderItem={({ item }) => <HourlyItem entry={item} />}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={h.list}
              scrollEnabled
            />
          )}

          {/* Footer */}
          <Text style={[s.footer, { color: C.textMuted }]}>
            {showStale ? `Дані від ${formatUpdatedAt(data.updatedAt)}` : `Оновлено: ${formatUpdatedAt(data.updatedAt)}`}
            {' · Open-Meteo'}
          </Text>
        </>
      ) : (
        <View style={s.errorState}>
          <Text style={[s.errorText, { color: C.textSecondary }]}>
            🌡️ Погода недоступна
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 40 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '600' },
  current: { alignItems: 'center', paddingVertical: 24, paddingHorizontal: 20 },
  bigIcon: { fontSize: 72 },
  bigTemp: { fontSize: 52, fontWeight: '700', letterSpacing: -2, marginTop: 8 },
  condLabel: { fontSize: 18, marginTop: 4 },
  feels: { fontSize: 14, marginTop: 4 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  emptyHourly: { paddingHorizontal: 20, fontSize: 14 },
  footer: { fontSize: 12, textAlign: 'center', marginTop: 24, paddingHorizontal: 20 },
  errorState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  errorText: { fontSize: 16 },
  loadingState: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

const h = StyleSheet.create({
  list: { paddingHorizontal: 16, gap: 8 },
  item: {
    width: 72,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  time: { fontSize: 12 },
  icon: { fontSize: 22 },
  temp: { fontSize: 15, fontWeight: '600' },
});
