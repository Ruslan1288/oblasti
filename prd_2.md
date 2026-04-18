# Області — Product Requirements Document (v2)

> Актуальний стан проекту станом на квітень 2026 р.  
> Призначений для розробників, AI-агентів і нових сесій, що підключаються до проекту.

---

## 1. Суть продукту

**Області** — мобільний застосунок для громадян України.  
Аналог "Київ Цифровий", але для всієї країни.

Основні функції:
- Моніторинг повітряних тривог по областях у реальному часі
- Графік відключень електроенергії (за групою)
- Стрічка подій тривог (хронологія)
- Налаштування push-сповіщень по регіонах
- Темна/світла тема

**Цільова аудиторія:** мешканці України, особливо прифронтових і міських регіонів.

---

## 2. Репозиторій та гілки

```
GitHub: https://github.com/Ruslan1288/oblasti.git
Основна гілка:   main         (стабільна, коміт від 2026-04-14)
Активна гілка:   design/experiments  (дизайн-ітерації, поточна робота)
```

**Монорепо-структура:**

```
oblasti/
├── apps/mobile/          ← React Native / Expo (основний продукт)
├── alarm-service/        ← Go, мікросервіс тривог
├── shelters-service/     ← Go, мікросервіс укриттів
├── outage-service/       ← Go, графіки відключень (legacy)
├── curfew-service/       ← Go, комендантська година
├── infra/postgres/init/  ← SQL ініціалізація схем БД
├── docker-compose.yml    ← запуск всього стеку локально
└── prd_2.md              ← цей файл
```

---

## 3. Мобільний застосунок (`apps/mobile/`)

### 3.1 Технічний стек

| Технологія | Версія | Призначення |
|-----------|--------|-------------|
| React Native | Expo SDK | Кросплатформенний фреймворк |
| Expo Router | file-based | Навігація, tab bar |
| TypeScript | — | Типізація |
| Zustand | — | Глобальний стан (без персистентності) |
| TanStack Query | — | Серверний кеш, refetch, loading-стани |
| expo-blur | — | BlurView (картки, модалки) |
| expo-haptics | — | Тактильний фідбек |
| expo-linear-gradient | — | Градієнти |
| react-native-safe-area-context | — | Dynamic Island, notch |
| @expo/vector-icons (Ionicons) | — | Іконки |

### 3.2 Запуск локально

```bash
cd oblasti/apps/mobile
npx expo start --port 8087        # з авторелоадом (рекомендовано)
npx expo start --port 8087 --clear  # якщо зміни не підхоплюються
```

**Expo dev server:** `http://localhost:8087`  
Після змін файлів — перезавантажити застосунок (shake → Reload, або R у Metro).

### 3.3 Екрани (4 tabs)

#### `app/(tabs)/index.tsx` — Огляд (головна)
- **Великий заголовок:** поточний час (64px) + дата — зникає при скролі
- **AlarmCard:** blur-картка зі статусом тривоги для обраної/першої області
  - `BlurView` (intensity 70, tint light/dark) + кольоровий overlay
  - Стан: безпечно (зелений) / тривога (червоний)
  - Пульсуюча крапка при активній тривозі (`Animated.loop`)
  - Spring-анімація при зміні стану (`cardScale`)
  - Haptic feedback при зміні (`notificationAsync`)
- **WeatherWidget:** погода для Києва (Open-Meteo API)
- **Events feed:** iOS-grouped список тривог по секціях "Сьогодні" / "Вчора" / дата

**Ключова логіка вибору регіону:**
```ts
const primaryId = (!isNone && prefs.watchedOblasts.length === 1)
  ? prefs.watchedOblasts[0]
  : KYIV_OBLAST_UID;
// Матчинг за именем, бо API повертає рядки, а store зберігає friendly IDs:
const primaryStatus = alarms.find(
  (a) => a.oblast_name === oblast.nameUk || a.oblast_name.includes(oblast.nameMatch)
);
```

---

#### `app/(tabs)/alarms.tsx` — Повітряна тривога
- **Великий заголовок:** "Повітряна тривога" + badge з кількістю активних тривог
- **SVG-карта України** (`UkraineAlarmMap`): клікабельна, показує регіони з тривогами
  - Shimmer-анімація під час завантаження
  - Tap по регіону → popup з деталями районів (`OblastPopup`)
- **Popup `OblastPopup`:** `BlurView` (intensity 40) + overlay `rgba(0,0,0,0.25)`
- **Кнопка сповіщень** (pill): відкриває `NotificationsSheet`
- **NotificationsSheet:** sheet-modal з вибором типів сповіщень і переліком регіонів
- **Статус-картка:** Double-Bezel, список активних областей
- **Історія тривог:** timeline з кольоровими крапками

**Mock data:** якщо API недоступний або немає активних тривог — показує 7 активних областей для демонстрації UI.

---

#### `app/(tabs)/outage.tsx` — Графік світла
- **Wizard (перший запуск):** вибір області → вибір групи відключень → збереження
  - Для Київ-міста: Yasno API (groups 1.1–60.1)
  - Для Київської обл.: Svitlo-proxy → DTEK КРЕМ
- **Сегментований контрол:** Сьогодні / Завтра
- **Сітка 24 годин (HourGrid):** 4 рядки × 6 годин
  - Зелений = є світло (`safeDim`)
  - Червоний = відключення (`danger`)
  - Помаранчевий = можливе відключення (`warning`)
  - Поточна година: синя підсвітка + glow-ефект (`shadowColor: C.blue, shadowOpacity: 0.45`)
  - Минулі години: `opacity: 0.38`
- **Статус-картка** (тільки сьогодні): "Зараз немає світла" / "Світло є" + countdown
- **Кнопка "Змінити"** у заголовку: повертає в wizard

**Джерела даних:**
- `source: 'city'` → `fetchOutageCity(group, date)` → Yasno API
- `source: 'oblast'` → `fetchOutageOblast(group, date)` → svitlo-proxy

---

#### `app/(tabs)/settings.tsx` — Налаштування
- **iOS inset grouped** стиль (borderRadius 12, hairline separators)
- **Перемикач теми:** два-кнопковий toggle (сонце/місяць)
  - Spring-анімація (`scale: 1 → 0.88 → 1`) при натисканні
  - Haptic feedback (`ImpactFeedbackStyle.Medium`)
- **Сповіщення:** 3 switch-рядки (тривога, комендантська година, відключення)
- **Про застосунок:** версія, attribution
- **Джерела даних:** підпис знизу (footer), без картки

---

### 3.4 Компоненти

#### `components/ProgressiveBlurHeader.tsx`
Blur-шапка, що з'являється при скролі (поверх контенту).
**Поточний стан:** компонент існує, але не використовується в жодному екрані.
Може бути видалений або повернений у майбутньому.

#### `components/WeatherWidget.tsx`
- Поточна погода для Київської обл. (Open-Meteo API)
- Показує: температуру, умову, вологість, вітер
- Shimmer-анімація skeleton під час завантаження
- WMO коди → читаємі умови через `lib/weatherCode.ts`

#### `components/UkraineAlarmMap.tsx`
- SVG-карта 27 регіонів України (з урахуванням окупованих)
- Props: `alarms`, `districts`, `width`, `C` (тема), `onOblastPress`
- Підсвічує активні тривоги червоним, районні тривоги — темнішим відтінком

---

### 3.5 Хуки

| Хук | Файл | Призначення |
|-----|------|-------------|
| `useLargeTitle` | `hooks/useLargeTitle.ts` | Scroll-driven анімація заголовку (велика → мала) |
| `useTheme` | `hooks/useTheme.ts` | Повертає поточну тему (dark/light) як `ThemeColors` |
| `useSpringPress` | `hooks/useSpringPress.ts` | Scale 0.98 при натисканні, bounce при відпусканні |
| `useShimmer` | `hooks/useShimmer.ts` | Animated.loop opacity 0.4→0.9→0.4 за 600ms (skeleton loading) |

**`useLargeTitle` детально:**
```ts
// inputRange скролу:
// largeTitleOpacity:    50px → 90px  (1 → 0)
// largeTitleTranslateY: 50px → 90px  (0 → -16)
// smallTitleOpacity:    80px → 110px (0 → 1)  // зараз не використовується
// weakBlurOpacity:      0px  → 40px  (0 → 1)  // зараз не використовується
```

---

### 3.6 Стан (Zustand store)

**Файл:** `lib/store.ts`

```ts
interface UserPreferences {
  district:       string;            // не активно в UI
  outageGroup:    string;            // "1.1", "2", "3A" — вибрана група відключень
  address:        string;            // не активно в UI
  notifyAlarm:    boolean;
  notifyCurfew:   boolean;
  notifyOutage:   boolean;
  fcmToken:       string | null;     // Expo push token
  theme:          'dark' | 'light';
  outageSource:   'oblast' | 'city'; // джерело API графіку
  outageOblastId: string;            // 'kyiv_oblast' | 'kyiv_city' | etc
  watchedOblasts: string[];          // [] = всі; ['__none__'] = жоден; [ids] = конкретні
}
```

**Важливо:** стан **не персистується** між сесіями (немає AsyncStorage/MMKV).
При перезапуску застосунку всі налаштування скидаються до дефолтних.

---

### 3.7 API (`lib/api.ts`)

Всі endpoint-и визначені в `constants/api.ts` через змінну `API_HOST`.

| Функція | Endpoint | Опис |
|---------|----------|------|
| `fetchAlarms()` | `GET /v1/alarms` | Статус тривог по 27 областях |
| `fetchDistricts()` | `GET /v1/alarms/districts` | Тривоги на рівні районів |
| `fetchAlarmEvents()` | `GET /v1/alarms/events` | Стрічка подій (alarm/allclear), ліміт 100 |
| `fetchAlarmHistory()` | `GET /v1/alarms/history` | Snapshots (для timeline) |
| `fetchOutageSmart(group, date, source)` | — | Smart-роутер до Yasno або svitlo-proxy |
| `fetchOutageOblast(group, date)` | svitlo-proxy | Київська область, groups вигляду "1.1" |
| `fetchOutageCity(group, date)` | Yasno API | Київ-місто, groups 1.1–60.1 |
| `registerPushToken(token, platform, oblasts)` | `POST /v1/devices/register` | Реєстрація Expo push token |

**TanStack Query налаштування:**
- `fetchAlarms`: `refetchInterval: 15_000` (15 сек)
- `fetchAlarmEvents`: `refetchInterval: 30_000`
- `fetchOutageSmart`: `refetchInterval: 300_000` (5 хв)

---

### 3.8 Дизайн-система

**Стиль: Soft Structuralism** — нейтральний фон, аеровані картки, iOS-native feel.

**Токени кольорів** (`constants/colors.ts`):

| Токен | Темна | Світла |
|-------|-------|--------|
| `bg` | `#0A0A0A` | `#F5F7FA` |
| `surface` | `#1C1C1E` | `#FFFFFF` |
| `blue` | `#3B82F6` | `#2563EB` |
| `danger` | `#FF453A` | `#DC2626` |
| `safe` | `#32D74B` | `#16A34A` |
| `warning` | `#FF9F0A` | `#D97706` |

**Ключові UI-патерни:**

**Double-Bezel:**
```tsx
// Outer shell: borderRadius 24, padding 5, hairline border
// Inner core:  borderRadius 20, overflow hidden
<View style={{ borderRadius: 24, padding: 5, borderWidth: StyleSheet.hairlineWidth }}>
  <View style={{ borderRadius: 20, overflow: 'hidden' }}>
    {/* content */}
  </View>
</View>
```

**Eyebrow badge:**
```tsx
// Pill з пульсуючою крапкою
<View style={{ flexDirection: 'row', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
  <Animated.View style={{ width: 6, height: 6, borderRadius: 3, opacity: pulseOpacity }} />
  <Text style={{ fontSize: 10, fontWeight: '700', letterSpacing: 1.0 }}>ТРИВОГА</Text>
</View>
```

**Button-in-Button:**
```tsx
// Pill кнопка з іконкою в кружечку всередині
<TouchableOpacity style={{ borderRadius: 999, paddingLeft: Space.xl, paddingRight: 4 }}>
  <Text>Label</Text>
  <View style={{ width: 26, height: 26, borderRadius: 999 }}>
    <Ionicons ... />
  </View>
</TouchableOpacity>
```

**Анімації:**
- Тільки `transform` + `opacity` з `useNativeDriver: true`
- Spring: `Animated.spring(val, { toValue, useNativeDriver: true, speed, bounciness })`
- Пульсація: `Animated.loop` → `Animated.sequence` → opacity `1→0.3→1`, 900ms

**Типографія** (`constants/typography.ts`):
- Large title: `fontSize: 34, fontWeight: '700', letterSpacing: -0.5`
- Section title: `fontSize: 17, fontWeight: '600', letterSpacing: -0.3`
- Body: `fontSize: 15, fontWeight: '400', letterSpacing: -0.1`
- Label: `fontSize: 13`
- Eyebrow: `fontSize: 10-11, fontWeight: '700', letterSpacing: 1.0-1.2`

**Відступи** (`constants/spacing.ts`):
- `Space.xs = 4`, `Space.sm = 8`, `Space.md = 12`, `Space.lg = 16`, `Space.xl = 20`, `Space.xxl = 28`

---

### 3.9 Навігація

**Файл:** `app/(tabs)/_layout.tsx`

Tab bar: BlurView (`intensity: 80`, `tint: systemChromeMaterial`) як фон.
4 таби: Огляд (`index`), Тривоги (`alarms`), Відключення (`outage`), Профіль (`settings`).

---

## 4. Бекенд: alarm-service (`alarm-service/`)

### Що робить
- Поллінг alerts.in.ua API (кожні N секунд, токен через `.env`)
- Зберігає поточний стан тривог у PostgreSQL
- Redis кеш для швидких відповідей
- Push-notifications через Expo Push API (FCM/APNs)

### Архітектура

```
Go service
├── internal/alerts/poller.go     — поллер alerts.in.ua (обробляє t="o" = oblast)
├── internal/events/store.go      — таблиця alarm_events (individual transitions)
├── internal/history/store.go     — таблиця alarm_history (snapshots)
├── internal/handler/alarm.go     — HTTP handlers (Gin або net/http)
├── internal/notify/expo.go       — Expo push notifications
└── internal/devices/store.go     — реєстрація push-токенів
```

### API endpoints

```
GET  /v1/alarms                  — поточний статус всіх областей
GET  /v1/alarms/events           — стрічка подій (ліміт 100)
GET  /v1/alarms/districts        — тривоги на рівні районів
GET  /v1/alarms/history          — snapshots для timeline
POST /v1/devices/register        — реєстрація push-токена
```

### Ліміти alerts.in.ua (ВАЖЛИВО)

- Soft limit: 8-10 req/хв з одного IP
- Hard limit: 12 req/хв
- **Токен не можна хардкодити в мобільному застосунку** — тільки серверний проксі
- Токен у `.env` файлі на сервері (не в git)

---

## 5. Бекенд: shelters-service (`shelters-service/`)

- `GET /v1/shelters/nearby?lat=&lon=&radius=` — укриття в радіусі
- PostgreSQL з PostGIS для геозапитів
- **UI поки не показує укриття** (дані є, але розділ прихований до отримання якісних даних)

---

## 6. Бекенд: curfew-service (`curfew-service/`)

- Дані про комендантські години по регіонах
- **UI поки не відображає** (є в API, не реалізовано в mobile)

---

## 7. Зовнішні API

| Сервіс | URL | Призначення | Ліміти |
|--------|-----|-------------|--------|
| alerts.in.ua | `api.alerts.in.ua` | Тривоги | 8-10 req/хв, токен обов'язковий |
| Open-Meteo | `api.open-meteo.com` | Погода | Безкоштовно, без токена |
| Yasno API | `app.yasno.ua/api/...` | Графік Київ-місто | — |
| svitlo-proxy | `svitlo-proxy.svitlo-proxy.workers.dev` | Графік Київська обл | — |
| Expo Push | `exp.host/--/api/v2/push/send` | Push-сповіщення | Expo безкоштовний tier |

---

## 8. Інфраструктура

### Docker сервіси

```yaml
alarm-service    → порт 8081
shelters-service → порт 8082
outage-service   → порт 8083 (legacy, не активний)
curfew-service   → порт 8084
postgres         → порт 5432
redis            → порт 6379
```

### Запуск

```bash
cd oblasti
docker compose up -d        # запустити всі сервіси
docker compose logs -f      # дивитись логи
docker compose down         # зупинити
```

### PostgreSQL схеми

```
infra/postgres/init/
├── 01_alarm_status_schema.sql    — alarm_status (поточний стан)
├── 02_shelters_schema.sql        — shelters (укриття)
├── 03_curfews_schema.sql         — curfews (комендантська)
├── 04_alarm_history_schema.sql   — alarm_history (snapshots)
└── 05_alarm_events_schema.sql    — alarm_events (individual events)
```

### `.env` файл (не в git, на машині розробника / сервері)

```env
API_HOST=192.168.1.130
ALERTS_TOKEN=<токен alerts.in.ua>
FIREBASE_CREDENTIALS=kyiv-oblast-safety-firebase-adminsdk-fbsvc-1d1b537ccf.json
```

Firebase JSON: `kyiv-oblast-safety-firebase-adminsdk-fbsvc-1d1b537ccf.json` — **ніколи не комітити**.

---

## 9. Константи

### `constants/api.ts`
- `API_HOST` — базовий хост (локальний IP в dev, production URL в prod)
- `KYIV_OBLAST_UID` — UID Київської обл. за умовчанням
- `ENDPOINTS` — об'єкт з усіма URL (alarms, districts, events, shelters, outage, curfews, devices)

### `constants/ukraine-map.ts`
- `UKRAINE_OBLASTS` — масив 27 регіонів
- Кожен запис: `{ id, nameUk, nameMatch, svgPath }`
- `id` — friendly string ('kyiv_oblast', 'dnipro', 'luhansk'...)
- `nameUk` — офіційна назва українською
- `nameMatch` — підрядок для пошуку в API-відповіді (наприклад, 'Крим' для 'Автономна Республіка Крим')

### `constants/outage-groups.ts`
- `OBLAST_GROUPS` — масив груп для svitlo-proxy ('1.1', '1.2', ... '6.2')
- `CITY_GROUPS` — масив груп для Yasno (Київ-місто)

---

## 10. Відомі обмеження і технічний борг

### Стан без персистентності
Zustand store не зберігається між запусками застосунку. Це означає:
- Після перезапуску — всі налаштування (група відключень, обрані регіони, тема) скидаються
- **Потрібно:** підключити `zustand/middleware/persist` + `AsyncStorage` або `MMKV`

### Мok-дані в `alarms.tsx`
Якщо API недоступний — завжди показує 7 захардкоджених областей з тривогами.
Це потрібно для демонстрації UI в офлайн-режимі, але може вводити в оману:
```ts
const MOCK_ACTIVE_NAMES = ['Дніпропетровська область', 'Донецька область', ...]
```

### Матчинг областей по імені
API повертає `oblast_uid` як числовий рядок ("16", "4"...), але store використовує friendly IDs ('luhansk', 'kyiv_city'...).
Матчинг зараз через `oblast_name` + `nameMatch` — хитрий, але працює для всіх 27 регіонів.

### Відсутня авторизація
Немає user accounts, авторизації або персоналізованого backend. Всі дані публічні.

---

## 11. Що не зроблено / Roadmap

| Фіча | Пріоритет | Складність | Нотатки |
|------|-----------|------------|---------|
| Persist налаштувань (AsyncStorage/MMKV) | Висока | Низька | Zustand middleware |
| Карта укриттів | Середня | Середня | API готовий, UI — ні |
| Комендантська година в UI | Середня | Низька | API готовий, UI — ні |
| Реальний push для всіх регіонів | Висока | Середня | Потрібен prod-deploy |
| Онбординг (перший запуск) | Середня | Середня | Вибір регіону, групи |
| Production deploy | Висока | Висока | Зараз тільки localhost |
| iPad / tablet layout | Низька | Середня | — |
| Android-специфічні стилі | Середня | Середня | Зараз orієнтовано на iOS |

---

## 12. Дизайн-скіл

Скіл для high-end-visual-design знаходиться за адресою:
```
apps/mobile/.agents/skills/high-end-visual-design/SKILL.md
```

Містить детальні принципи "Soft Structuralism" дизайну, типографічні правила, патерни компонентів.

---

## 13. Корисні команди

```bash
# Мобільний застосунок
cd oblasti/apps/mobile
npx expo start --port 8087

# Docker бекенд
cd oblasti
docker compose up -d
docker compose logs alarm-service -f

# Перевірити API локально
curl http://192.168.1.130:8081/v1/alarms | jq .
curl http://192.168.1.130:8081/v1/alarms/events | jq .

# Git
git checkout design/experiments   # активна гілка
git log --oneline -10             # останні коміти
```
