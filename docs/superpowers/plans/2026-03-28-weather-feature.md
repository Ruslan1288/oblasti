# Weather Feature Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a weather widget to the home screen (position 2, after alarm status) with a tap-through detail screen showing current conditions and hourly forecast.

**Architecture:** Client-side fetch to Open-Meteo public API (no key required). Data fetching via TanStack Query (already in project) — `queryKey: ['weather']`, `staleTime: 30min`. Cache is global via existing `QueryClientProvider`, no additional Context needed. Detail screen reads from the same TanStack Query cache. Network errors distinguished by catching `TypeError` (no-network) vs non-200 HTTP status (api-error).

**Tech Stack:** Expo Router 6, React Native 0.81, TanStack Query v5, `@/hooks/useTheme` + `@/constants/colors` for theming

---

## File Map

| File | Action | Responsibility |
|------|--------|----------------|
| `apps/mobile/lib/weather.ts` | Create | Open-Meteo fetch, types, hourly filtering logic |
| `apps/mobile/lib/weatherCode.ts` | Create | WMO code → `{ icon, label }` mapping with fallback |
| `apps/mobile/components/WeatherWidget.tsx` | Create | Home screen card — all UI states (loading, data, stale, error) |
| `apps/mobile/app/(tabs)/weather-detail.tsx` | Create | Detail screen — big icon, hourly scroll, pull-to-refresh |
| `apps/mobile/app/(tabs)/_layout.tsx` | Modify | Add `weather-detail` as hidden screen (`href: null`) |
| `apps/mobile/app/(tabs)/index.tsx` | Modify | Insert `<WeatherWidget />` after `<AlarmCard />` |

---

## Task 1: Weather data layer

**Files:**
- Create: `apps/mobile/lib/weather.ts`
- Create: `apps/mobile/lib/weatherCode.ts`

### Weather types and fetch function

- [ ] **Step 1: Create `apps/mobile/lib/weather.ts`**

```ts
const BASE_URL = 'https://api.open-meteo.com/v1/forecast';
const LAT = 50.45;
const LON = 30.52;

export interface HourlyEntry {
  // Raw API format: "YYYY-MM-DDTHH:00" in Kyiv timezone
  // Extract hour in components via: parseInt(time.split('T')[1].slice(0, 2), 10)
  time: string;
  temperature: number;
  weatherCode: number;
}

export interface WeatherData {
  temperature: number;        // °C, rounded to integer
  apparentTemperature: number;
  weatherCode: number;
  windSpeed: number;          // km/h
  humidity: number;           // %
  updatedAt: string;          // UTC ISO 8601 — new Date().toISOString() at fetch time
  hourly: HourlyEntry[];      // pre-filtered: >= current Kyiv hour, every 3rd entry
}

export type WeatherErrorType = 'no-network' | 'api-error';

export class WeatherError extends Error {
  constructor(public readonly type: WeatherErrorType) {
    super(type);
  }
}

/** Current hour in Kyiv (0-23), deterministic across all locales */
function currentHourKyiv(): number {
  return new Date(
    new Date().toLocaleString('en-US', { timeZone: 'Europe/Kyiv' })
  ).getHours();
}

/** Filter and step hourly entries: only future hours, every 3rd */
function processHourly(
  times: string[],
  temps: number[],
  codes: number[],
): HourlyEntry[] {
  const hour = currentHourKyiv();
  const entries: HourlyEntry[] = [];

  for (let i = 0; i < times.length; i++) {
    const entryHour = parseInt(times[i].split('T')[1].slice(0, 2), 10);
    if (entryHour >= hour) {
      entries.push({ time: times[i], temperature: Math.round(temps[i]), weatherCode: codes[i] });
    }
  }

  // every 3rd entry (indices 0, 3, 6, ...)
  return entries.filter((_, i) => i % 3 === 0);
}

export async function fetchWeather(): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: String(LAT),
    longitude: String(LON),
    timezone: 'Europe/Kyiv',
    forecast_days: '1',
    current: [
      'temperature_2m',
      'apparent_temperature',
      'weathercode',
      'windspeed_10m',
      'relativehumidity_2m',
    ].join(','),
    hourly: ['temperature_2m', 'weathercode'].join(','),
  });

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}?${params}`);
  } catch {
    // fetch() throws TypeError on network failure
    throw new WeatherError('no-network');
  }

  if (!response.ok) {
    throw new WeatherError('api-error');
  }

  const json = await response.json();
  const c = json.current;

  return {
    temperature: Math.round(c.temperature_2m),
    apparentTemperature: Math.round(c.apparent_temperature),
    weatherCode: c.weathercode,
    windSpeed: Math.round(c.windspeed_10m),
    humidity: Math.round(c.relativehumidity_2m),
    updatedAt: new Date().toISOString(),
    hourly: processHourly(
      json.hourly.time,
      json.hourly.temperature_2m,
      json.hourly.weathercode,
    ),
  };
}
```

- [ ] **Step 2: Create `apps/mobile/lib/weatherCode.ts`**

```ts
interface WeatherMeta {
  icon: string;
  label: string;
}

const FALLBACK: WeatherMeta = { icon: '🌡️', label: 'Невідомо' };

// WMO codes that Open-Meteo returns for Kyiv Oblast forecasts.
// Gaps (49, 50, 68-70, 78-79, 83-84, 87-94) are intentional — not returned by Open-Meteo.
// Any unmapped code silently returns FALLBACK.
const MAP: Record<number, WeatherMeta> = {
  0:  { icon: '☀️',  label: 'Ясно' },
  1:  { icon: '🌤️', label: 'Переважно ясно' },
  2:  { icon: '🌥️', label: 'Хмарно' },
  3:  { icon: '☁️',  label: 'Похмуро' },
  45: { icon: '🌫️', label: 'Туман' },
  48: { icon: '🌫️', label: 'Туман із іздобою' },
  51: { icon: '🌦️', label: 'Мряка' },
  53: { icon: '🌦️', label: 'Мряка' },
  55: { icon: '🌦️', label: 'Сильна мряка' },
  56: { icon: '🌨️', label: 'Мряка з льодом' },
  57: { icon: '🌨️', label: 'Сильна мряка з льодом' },
  61: { icon: '🌧️', label: 'Слабкий дощ' },
  63: { icon: '🌧️', label: 'Дощ' },
  65: { icon: '🌧️', label: 'Сильний дощ' },
  66: { icon: '🌨️', label: 'Крижаний дощ' },
  67: { icon: '🌨️', label: 'Сильний крижаний дощ' },
  71: { icon: '🌨️', label: 'Слабкий снігопад' },
  73: { icon: '🌨️', label: 'Снігопад' },
  75: { icon: '❄️',  label: 'Сильний снігопад' },
  77: { icon: '❄️',  label: 'Снігові зерна' },
  80: { icon: '🌧️', label: 'Злива' },
  81: { icon: '🌧️', label: 'Злива' },
  82: { icon: '🌧️', label: 'Сильна злива' },
  85: { icon: '🌨️', label: 'Снігова злива' },
  86: { icon: '🌨️', label: 'Сильна снігова злива' },
  95: { icon: '⛈️',  label: 'Гроза' },
  96: { icon: '⛈️',  label: 'Гроза з градом' },
  99: { icon: '⛈️',  label: 'Гроза з сильним градом' },
};

export function weatherMeta(code: number): WeatherMeta {
  return MAP[code] ?? FALLBACK;
}
```

- [ ] **Step 3: Manually verify fetch function in Expo dev console**

Open the app in Expo Go / dev build, open the JS console, and run:
```js
import('../../lib/weather').then(m => m.fetchWeather()).then(console.log)
```
Expected: object with `temperature`, `hourly` array (≤8 entries), `updatedAt`.

- [ ] **Step 4: Commit**

```bash
cd /Users/ruslan/Desktop/Oblasti/apps/mobile
git add lib/weather.ts lib/weatherCode.ts
git commit -m "feat: add Open-Meteo fetch and WMO weather code mapping"
```

---

## Task 2: WeatherWidget component

**Files:**
- Create: `apps/mobile/components/WeatherWidget.tsx`

The widget uses TanStack Query. Error type is extracted from `error` — if it's an instance of `WeatherError`, use `error.type`; otherwise treat as `'api-error'`.

- [ ] **Step 1: Create `apps/mobile/components/WeatherWidget.tsx`**

```tsx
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

function WeatherData({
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

function WeatherError_({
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
      <WeatherError_
        canRetry={!isNoNetwork}
        onRetry={() => refetch()}
        C={C}
      />
    );
  }

  if (data) {
    // isStale from TanStack Query is true when data age > staleTime OR when there was an error
    const showStale = isStale || !!error;
    return (
      <WeatherData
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
```

- [ ] **Step 2: Verify the component renders without errors**

Add `<WeatherWidget />` temporarily to `app/(tabs)/index.tsx` after line with `<AlarmCard ...`, run `expo start`, and check:
- Loading skeleton shows on first open
- Weather card renders with temperature and icon
- Tapping the card navigates (will 404 until task 3 — that's expected)

- [ ] **Step 3: Commit**

```bash
git add components/WeatherWidget.tsx
git commit -m "feat: add WeatherWidget component with loading/data/error states"
```

---

## Task 3: WeatherDetailScreen

**Files:**
- Create: `apps/mobile/app/(tabs)/weather-detail.tsx`

The screen reads from TanStack Query cache via the same `WEATHER_QUERY_KEY` — no separate fetch.

- [ ] **Step 1: Create `apps/mobile/app/(tabs)/weather-detail.tsx`**

```tsx
import {
  View, Text, StyleSheet, ScrollView, FlatList,
  TouchableOpacity, RefreshControl, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { fetchWeather, WeatherError, type HourlyEntry } from '@/lib/weather';
import { weatherMeta } from '@/lib/weatherCode';
import { WEATHER_QUERY_KEY, WEATHER_STALE_MS } from '@/components/WeatherWidget';

function formatUpdatedAt(iso: string): string {
  return new Date(iso).toLocaleTimeString('uk-UA', {
    timeZone: 'Europe/Kyiv',
    hour: '2-digit',
    minute: '2-digit',
  });
}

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

  const { data, isRefetching, error, isStale, refetch } = useQuery({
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
```

- [ ] **Step 2: Verify navigation to detail screen**

Run `expo start`, open the app, tap the weather widget on the home screen. Expected:
- Detail screen opens with full current conditions
- Hourly forecast scrolls horizontally
- Pull-to-refresh works
- Back button returns to home screen

- [ ] **Step 3: Commit**

```bash
git add app/\(tabs\)/weather-detail.tsx
git commit -m "feat: add WeatherDetailScreen with hourly forecast and pull-to-refresh"
```

---

## Task 4: Wire up to home screen and tabs layout

**Files:**
- Modify: `apps/mobile/app/(tabs)/_layout.tsx`
- Modify: `apps/mobile/app/(tabs)/index.tsx`

- [ ] **Step 1: Hide `weather-detail` from tab bar in `app/(tabs)/_layout.tsx`**

Add a hidden `<Tabs.Screen>` entry for `weather-detail` after the `{TABS.map(...)}` block:

```tsx
// After {TABS.map((tab) => ( ... ))}
<Tabs.Screen
  name="weather-detail"
  options={{ href: null }}
/>
```

This tells Expo Router the screen exists but excludes it from the tab bar.

- [ ] **Step 2: Add `WeatherWidget` to home screen in `app/(tabs)/index.tsx`**

Import `WeatherWidget` at the top of the file:
```tsx
import { WeatherWidget } from '@/components/WeatherWidget';
```

Find the line with `<AlarmCard status={kyivStatus} loading={isLoading} C={C} />` and add `<WeatherWidget />` immediately after it:
```tsx
<AlarmCard status={kyivStatus} loading={isLoading} C={C} />
<WeatherWidget />

{/* Quick actions */}
```

- [ ] **Step 3: Verify full flow end-to-end**

Run `expo start`. On the home screen:
1. Weather widget appears as the 2nd card (after alarm status, before quick actions)
2. Loading skeleton → weather card transition works
3. Tapping the widget navigates to detail screen
4. `weather-detail` does NOT appear in the bottom tab bar

- [ ] **Step 4: Final commit**

```bash
git add app/\(tabs\)/_layout.tsx app/\(tabs\)/index.tsx
git commit -m "feat: wire WeatherWidget to home screen and hide detail from tab bar"
```
