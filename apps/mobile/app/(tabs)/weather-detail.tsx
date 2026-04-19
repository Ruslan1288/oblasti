import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { formatUpdatedAt, weatherQueryOptions, type HourlyEntry } from '@/lib/weather';
import { weatherMeta } from '@/lib/weatherCode';
import { Typography } from '@/constants/typography';
import { Space, Radius, Shadow } from '@/constants/spacing';
import type { ThemeColors } from '@/constants/colors';

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatHour(time: string): string {
  return time.split('T')[1].slice(0, 5); // "HH:00"
}

function currentHourKyiv(): number {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Kyiv' })).getHours();
}

function tempStr(t: number) {
  return `${t > 0 ? '+' : ''}${t}°`;
}

// ── HourlyItem ────────────────────────────────────────────────────────────────

function HourlyItem({
  entry,
  isCurrent,
  C,
}: {
  entry: HourlyEntry;
  isCurrent: boolean;
  C: ThemeColors;
}) {
  const meta = weatherMeta(entry.weatherCode);
  return (
    <View
      style={[
        h.item,
        Shadow.sm,
        { backgroundColor: isCurrent ? C.blueDim : C.surface },
        isCurrent && { borderTopColor: C.blue, borderTopWidth: 2 },
      ]}
    >
      <Text
        style={[
          Typography.caption,
          { color: isCurrent ? C.blue : C.textMuted, fontWeight: isCurrent ? '700' : '400' },
        ]}
      >
        {isCurrent ? 'Зараз' : formatHour(entry.time)}
      </Text>
      <Text style={h.icon}>{meta.icon}</Text>
      <Text style={[Typography.label, { color: isCurrent ? C.blue : C.textPrimary }]}>
        {tempStr(entry.temperature)}
      </Text>
    </View>
  );
}

// ── StatCard ──────────────────────────────────────────────────────────────────

function StatCard({
  icon,
  label,
  value,
  unit,
  C,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string | number;
  unit: string;
  C: ThemeColors;
}) {
  return (
    <View style={[h.statCard, { backgroundColor: C.surface, ...Shadow.sm }]}>
      <Ionicons name={icon} size={18} color={C.textSecondary} />
      <Text style={[Typography.caption, { color: C.textMuted, marginTop: Space.xs }]}>{label}</Text>
      <View style={h.statValueRow}>
        <Text style={[Typography.numMd, { color: C.textPrimary }]}>{value}</Text>
        <Text style={[Typography.bodySm, { color: C.textSecondary }]}>{unit}</Text>
      </View>
    </View>
  );
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function WeatherDetailSkeleton({ C }: { C: ThemeColors }) {
  const base = { backgroundColor: C.surfaceBorder, opacity: 0.4 as any, borderRadius: Radius.md };
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={s.content} scrollEnabled={false}>
      {/* Hero skeleton */}
      <View style={s.heroSkeleton}>
        <View style={[{ width: 72, height: 72, borderRadius: Radius.full }, base]} />
        <View style={[{ width: 120, height: 56, marginTop: Space.lg }, base]} />
        <View style={[{ width: 80, height: 20, marginTop: Space.sm }, base]} />
        <View style={[{ width: 140, height: 16, marginTop: Space.sm }, base]} />
      </View>
      {/* Stat cards skeleton */}
      <View style={s.statRow}>
        {[0, 1].map((i) => (
          <View key={i} style={[h.statCard, { backgroundColor: C.surface, ...Shadow.sm }]}>
            <View style={[{ width: 18, height: 18, borderRadius: Radius.sm }, base]} />
            <View style={[{ width: 50, height: 12, marginTop: Space.sm }, base]} />
            <View style={[{ width: 60, height: 24, marginTop: Space.sm }, base]} />
          </View>
        ))}
      </View>
      {/* Hourly skeleton */}
      <View style={h.list}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[h.item, { backgroundColor: C.surface, ...Shadow.sm }]}>
            <View style={[{ width: 32, height: 10 }, base]} />
            <View
              style={[
                { width: 24, height: 24, borderRadius: Radius.sm, marginVertical: Space.xs },
                base,
              ]}
            />
            <View style={[{ width: 28, height: 14 }, base]} />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function WeatherDetailScreen() {
  const C = useTheme();
  const router = useRouter();

  const { data, isLoading, isRefetching, error, isStale, refetch } = useQuery(weatherQueryOptions);

  const meta = data ? weatherMeta(data.weatherCode) : null;
  const showStale = isStale || !!error;
  const nowHour = currentHourKyiv();

  const Header = (
    <View style={[s.headerRow, { paddingTop: Platform.OS === 'ios' ? 60 : 40 }]}>
      <TouchableOpacity
        onPress={() => router.back()}
        style={s.backBtn}
        activeOpacity={0.7}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        accessibilityRole="button"
        accessibilityLabel="Назад"
      >
        <Ionicons name="chevron-back" size={24} color={C.textPrimary} />
      </TouchableOpacity>
      <Text style={[Typography.h3, { color: C.textPrimary }]}>Погода · Київ</Text>
      <View style={s.backBtn} />
    </View>
  );

  // Loading state
  if (isLoading && !data) {
    return (
      <View style={[s.container, { backgroundColor: C.bg }]}>
        <View style={[s.accentStrip, { backgroundColor: C.surfaceBorder }]} />
        {Header}
        <WeatherDetailSkeleton C={C} />
      </View>
    );
  }

  // Error state (no cached data)
  if (!data) {
    return (
      <View style={[s.container, { backgroundColor: C.bg }]}>
        <View style={[s.accentStrip, { backgroundColor: C.warning }]} />
        {Header}
        <View style={s.errorState}>
          <Ionicons name="cloud-offline-outline" size={56} color={C.textMuted} />
          <Text style={[Typography.h3, { color: C.textPrimary, marginTop: Space.lg }]}>
            Погода недоступна
          </Text>
          <TouchableOpacity
            onPress={() => refetch()}
            style={[s.retryBtn, { backgroundColor: C.blue }]}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <Text style={[Typography.label, { color: '#fff' }]}>Спробувати ще раз</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[s.container, { backgroundColor: C.bg }]}>
      {/* Condition-reactive accent strip — mirrors WeatherWidget */}
      <View style={[s.accentStrip, { backgroundColor: meta!.accentColor }]} />

      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => refetch()}
            tintColor={C.blue}
          />
        }
      >
        {Header}

        {/* Hero — big icon + temperature */}
        <View style={s.hero}>
          <Text style={s.bigIcon}>{meta!.icon}</Text>
          <Text style={[s.bigTemp, { color: C.textPrimary }]}>{tempStr(data.temperature)}C</Text>
          <Text style={[Typography.h3, { color: C.textSecondary, marginTop: Space.xs }]}>
            {meta!.label}
          </Text>
          <Text style={[Typography.body, { color: C.textMuted, marginTop: Space.xs }]}>
            Відчувається як {tempStr(data.apparentTemperature)}
          </Text>
        </View>

        {/* Stat cards — wind + humidity */}
        <View style={s.statRow}>
          <StatCard
            icon="speedometer-outline"
            label="Вітер"
            value={data.windSpeed}
            unit="км/год"
            C={C}
          />
          <StatCard icon="water-outline" label="Вологість" value={data.humidity} unit="%" C={C} />
        </View>

        {/* Hourly forecast */}
        {data.hourly.length > 0 && (
          <>
            <Text style={[s.sectionLabel, { color: C.textMuted }]}>СЬОГОДНІ</Text>
            <FlatList
              data={data.hourly}
              keyExtractor={(item) => item.time}
              renderItem={({ item }) => {
                const hour = parseInt(item.time.split('T')[1].slice(0, 2), 10);
                return <HourlyItem entry={item} isCurrent={hour === nowHour} C={C} />;
              }}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={h.list}
            />
          </>
        )}
        {data.hourly.length === 0 && (
          <Text
            style={[
              Typography.body,
              { color: C.textMuted, paddingHorizontal: Space.xl, marginBottom: Space.xxl },
            ]}
          >
            Дані на сьогодні вичерпано
          </Text>
        )}

        {/* Footer */}
        <Text style={[s.footer, { color: C.textMuted }]}>
          {showStale
            ? `Застарілі дані від ${formatUpdatedAt(data.updatedAt)}`
            : `Оновлено ${formatUpdatedAt(data.updatedAt)}`}
          {'  ·  Open-Meteo'}
        </Text>
      </ScrollView>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container: { flex: 1 },

  accentStrip: { height: 4, width: '100%' },

  content: { paddingBottom: 48 },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.lg,
    paddingBottom: Space.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },

  // Hero
  hero: {
    alignItems: 'center',
    paddingVertical: Space.xxl,
    paddingHorizontal: Space.xl,
  },
  bigIcon: { fontSize: 80, lineHeight: 96 },
  bigTemp: {
    fontSize: 56,
    fontWeight: '700',
    letterSpacing: -2,
    marginTop: Space.md,
    fontVariant: ['tabular-nums'] as any,
  },

  // Stats
  statRow: {
    flexDirection: 'row',
    paddingHorizontal: Space.lg,
    gap: Space.md,
    marginBottom: Space.xxl,
  },

  // Section label
  sectionLabel: {
    ...Typography.label,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: Space.xl,
    marginBottom: Space.md,
  },

  // Error / retry
  errorState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    gap: Space.md,
  },
  retryBtn: {
    marginTop: Space.sm,
    paddingHorizontal: Space.xxl,
    paddingVertical: Space.md,
    borderRadius: Radius.full,
  },

  // Skeleton hero
  heroSkeleton: {
    alignItems: 'center',
    paddingVertical: Space.xxl,
    paddingHorizontal: Space.xl,
  },

  // Footer
  footer: {
    ...Typography.caption,
    textAlign: 'center',
    marginTop: Space.xxl,
    paddingHorizontal: Space.xl,
  },
});

const h = StyleSheet.create({
  list: {
    paddingHorizontal: Space.lg,
    gap: Space.sm,
    paddingBottom: Space.sm,
  },
  item: {
    width: 76,
    borderRadius: Radius.lg,
    padding: Space.md,
    alignItems: 'center',
    gap: Space.xs + 2,
    overflow: 'hidden',
  },
  icon: { fontSize: 24, lineHeight: 30 },

  // Stat card
  statCard: {
    flex: 1,
    borderRadius: Radius.lg,
    padding: Space.lg,
    alignItems: 'flex-start',
    gap: Space.xs,
  },
  statValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Space.xs,
    marginTop: Space.xs,
  },
});
