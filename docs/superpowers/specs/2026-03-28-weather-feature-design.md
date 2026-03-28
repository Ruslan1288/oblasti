# Weather Feature Design

**Date:** 2026-03-28
**Project:** Oblasti — Мобільний додаток безпеки для Київської області
**Scope:** Додавання віджету погоди в мобільний додаток (apps/mobile)

---

## 1. Контекст

Додаток вже містить 4 безпекових функції: тривога, карта укриттів, відключення світла, комендантська година. Погода додається як зручна утилітарна функція — без безпекового контексту, без персоналізації за районом.

---

## 2. Рішення

### 2.1 Джерело даних

**Open-Meteo API** — публічний API без ключа автентифікації.

- Координати: Київ (`lat=50.45, lon=30.52`) — фіксовані, не персоналізовані
- Endpoint: `https://api.open-meteo.com/v1/forecast`
- Обов'язкові параметри запиту: `timezone=Europe%2FKyiv`, `forecast_days=1`
- Запитувані поля:
  - **Current:** `temperature_2m`, `apparent_temperature`, `weathercode`, `windspeed_10m`, `relativehumidity_2m`
  - **Hourly:** `temperature_2m`, `weathercode`

Завдяки `timezone=Europe/Kyiv` API повертає дати/години в київському часі, а `forecast_days=1` обмежує відповідь одним поточним днем (24 записи, 00:00–23:00).

### 2.2 Архітектура

**Client-side fetch** — мобільний додаток звертається до Open-Meteo напряму. Новий бекенд-сервіс не потрібен.

Обґрунтування: Open-Meteo не потребує API ключа, погода не є чутливими даними, простота важливіша за архітектурну однорідність.

---

## 3. Компоненти

### 3.1 `useWeather` hook (`hooks/useWeather.ts`)

Відповідає за:
- Fetch з Open-Meteo при монтуванні та при поверненні додатку з бекграунду
- Кешування результату в пам'яті та AsyncStorage
- TTL кешу: **30 хвилин**, відраховується від `updatedAt` (UTC)
- Інвалідація кешу при зміні календарної дати за Kyiv time
- Офлайн fallback: повертає збережені дані з AsyncStorage + `isStale: true`
- Захист від паралельних запитів: якщо `loading: true`, повторний виклик `refetch()` або `AppState` resume ігнорується (in-flight guard)

**Обробка пошкодженого кешу:** якщо `AsyncStorage.getItem()` повертає значення яке не парситься через `JSON.parse()` — очистити ключ і продовжити як при відсутності кешу (fetch або error state).

**Попередня обробка hourly даних у хуку:**
Хук отримує від API сирі 24 записи і перед збереженням у `WeatherData.hourly` застосовує:
1. Фільтр: залишити тільки записи з `hour >= currentHourKyiv`
2. Крок: взяти кожен 3-й запит (indices 0, 3, 6... від початку відфільтрованого масиву)

Визначення `currentHourKyiv` (детерміновано, без залежності від локалі):
```ts
const kyivDate = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Kyiv' }));
const currentHourKyiv = kyivDate.getHours(); // integer 0–23
```

Витяг години з `HourlyEntry.time` (string slicing, без Date parsing):
```ts
const entryHour = parseInt(entry.time.split('T')[1].slice(0, 2), 10);
```

Якщо після фільтрації залишилось 0 записів — `hourly: []` (порожній масив, не помилка).

**Визначення типу помилки:**
- Перед fetch перевіряти мережу через `NetInfo.fetch()` (`@react-native-community/netinfo`)
- `isConnected === false` → `'no-network'`
- `isConnected === true`, але fetch кидає або повертає не-200 → `'api-error'`

**App resume:** при `AppState` change до `'active'`:
- Якщо `loading: true` → ігнорувати (in-flight guard)
- Якщо `Date.now() - new Date(updatedAt).getTime() > 30 * 60 * 1000` або змінилась Kyiv-дата → автоматичний refetch

```ts
interface WeatherData {
  temperature: number;           // °C
  apparentTemperature: number;
  weatherCode: number;           // WMO weather code
  windSpeed: number;             // km/h
  humidity: number;              // %
  updatedAt: string;             // UTC ISO 8601, напр. "2026-03-28T11:30:00.000Z"
  hourly: HourlyEntry[];         // вже відфільтровано (>= поточна година) і з кроком 3год; може бути []
}

interface HourlyEntry {
  // Raw API time string: "YYYY-MM-DDTHH:00" в Kyiv timezone.
  // Компонент витягує годину через: parseInt(time.split('T')[1].slice(0, 2), 10)
  time: string;
  temperature: number;
  weatherCode: number;
}

type WeatherErrorType = 'no-network' | 'api-error';

interface UseWeatherResult {
  data: WeatherData | null;
  loading: boolean;              // true тільки під час активного fetch
  error: WeatherErrorType | null; // null = немає помилки
  // false = дані свіжі (успішний fetch, TTL не вичерпано, та сама дата)
  // true = дані з кешу: будь-яка з причин — TTL вичерпано, нова дата, АБО будь-яка помилка (error !== null) і є кеш
  isStale: boolean;
  refetch: () => void;
}
```

### 3.2 `WeatherWidget` (`components/WeatherWidget.tsx`)

Місце: головний екран (`app/(tabs)/index.tsx`), 2-га позиція — після статусу тривоги, перед найближчим укриттям.

Показує:
- Іконка умов (визначається з `weatherCode`)
- Температура (`+14°C`)
- "Відчувається як +11°"

Стани:

| Стан хука | `isStale` | Відображення |
|-----------|-----------|--------------|
| `loading: true` | — | Skeleton placeholder |
| `data !== null`, `isStale: false` | false | Нормальний вигляд, без мітки |
| `data !== null`, `isStale: true` | true | Нормальний вигляд + "Дані від HH:MM" |
| `error !== null`, є кеш (`data !== null`) | true | Кеш + "Дані від HH:MM" (isStale завжди true при error+cache) |
| `error: 'no-network'`, немає кешу | — | "Погода недоступна" (без retry) |
| `error: 'api-error'`, немає кешу | — | "Погода недоступна" + кнопка "Повторити" |

По тапу (якщо `data !== null`): навігація на `WeatherDetailScreen`.

### 3.3 `WeatherDetailScreen` (`app/(tabs)/weather-detail.tsx`)

Розміщується в `app/(tabs)/` відповідно до Expo Router файлової навігації. Відкривається як stack screen всередині tabs layout через `router.push('/weather-detail')` з `WeatherWidget`.

Отримує дані через `WeatherContext` (той самий контекст що і `WeatherWidget`) — окремого fetch не робить.

**Pull-to-refresh:** викликає `refetch()` з контексту. Якщо `error === 'no-network'` — pull-to-refresh візуально відображається (spinner), але одразу повертається без fetch (викликає `refetch()`, хук сам перевірить мережу і встановить `'no-network'` знову).

Показує:
- Велика іконка умов
- Температура (великий шрифт) + текстовий опис умов (`weatherCodeToLabel`)
- "Відчувається як X°"
- Горизонтальний scroll з `hourly` масиву хука (вже відфільтровано і з кроком 3год)
- **Empty state hourly:** якщо `hourly.length === 0` — замість scroll відображається текст "Дані на сьогодні вичерпано"
- Мітка "Оновлено: HH:MM · Open-Meteo" внизу, де HH:MM: `new Date(updatedAt).toLocaleTimeString('uk-UA', { timeZone: 'Europe/Kyiv', hour: '2-digit', minute: '2-digit' })`

---

## 4. WMO Weather Code → іконка/текст

Маппінг `weatherCode` до emoji та тексту реалізується у `lib/weatherCode.ts`.

Пропущені коди в таблиці нижче (49, 50, 68–70, 78–79, 83–84, 87–94) є навмисними — Open-Meteo не повертає їх для Kyiv forecast. Якщо код потрапить у `weatherCodeToIcon`/`weatherCodeToLabel` і не знайдеться — використовується **default fallback:** `{ icon: '🌡️', label: 'Невідомо' }`.

| Код | Умови | Іконка |
|-----|-------|--------|
| 0 | Ясно | ☀️ |
| 1–3 | Переважно ясно / хмарно | 🌤️ / 🌥️ / ☁️ |
| 45, 48 | Туман | 🌫️ |
| 51–67 | Морось / дощ | 🌦️ / 🌧️ |
| 71–77 | Сніг | 🌨️ / ❄️ |
| 80–82 | Зливи | 🌧️ |
| 85–86 | Снігові зливи | 🌨️ |
| 95–99 | Гроза | ⛈️ |

---

## 5. Офлайн поведінка та кешування

| Ситуація | `isStale` | Мітка на віджеті | Кнопка retry |
|----------|-----------|------------------|--------------|
| Кеш свіжий (< 30хв, та сама дата, немає помилки) | false | Немає | Немає |
| Кеш є + TTL вичерпано або нова дата + немає мережі | true | "Дані від HH:MM" | Немає |
| Кеш є + будь-яка помилка (навіть якщо TTL ще не вичерпано) | true | "Дані від HH:MM" | Немає |
| Немає кешу + `'no-network'` | — | — | Немає |
| Немає кешу + `'api-error'` | — | — | Так |

**`updatedAt` зберігається як UTC ISO 8601** (`new Date().toISOString()`).

**Інвалідація кешу по даті:**
```ts
const cacheDate = new Date(updatedAt).toLocaleDateString('uk-UA', { timeZone: 'Europe/Kyiv' });
const todayDate = new Date().toLocaleDateString('uk-UA', { timeZone: 'Europe/Kyiv' });
if (cacheDate !== todayDate) { /* інвалідувати */ }
```

---

## 6. Out of Scope

- Прогноз на кілька днів
- Персоналізація за районом користувача
- Попередження про небезпечну погоду (push-нотифікації)
- Бекенд-сервіс для проксування запитів
- Налаштування одиниць (°F, mph)

---

## 7. Файли для створення/зміни

| Файл | Дія |
|------|-----|
| `apps/mobile/hooks/useWeather.ts` | Створити — хук + логіка fetch/кеш/guard |
| `apps/mobile/contexts/WeatherContext.tsx` | Створити — React Context provider (singleton) |
| `apps/mobile/lib/weatherCode.ts` | Створити — WMO маппінг з fallback |
| `apps/mobile/components/WeatherWidget.tsx` | Створити |
| `apps/mobile/app/(tabs)/weather-detail.tsx` | Створити — детальний екран |
| `apps/mobile/app/_layout.tsx` | Змінити — обгорнути в `WeatherContext.Provider` |
| `apps/mobile/app/(tabs)/index.tsx` | Змінити — додати `WeatherWidget` на 2-гу позицію |
