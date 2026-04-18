# Oblasti — Україна Цифрова

Платформа для громадян України: повітряні тривоги, графіки відключення світла, civic-інформація. Аналог Київ Цифровий, але для всієї країни.

**Гілки:**
- `main` — стабільна версія
- `design/experiments` — активна гілка для дизайн-ітерацій

---

## Структура

```
oblasti/
├── apps/mobile/          ← React Native / Expo (основний фокус)
├── alarm-service/        ← Go, повітряні тривоги (порт 8081)
├── shelters-service/     ← Go, укриття (порт 8082)
├── outage-service/       ← Go, графіки світла (порт 8083, legacy)
├── curfew-service/       ← Go, комендантська година (порт 8084)
└── infra/postgres/init/  ← SQL схеми
```

---

## Мобільний додаток (`apps/mobile/`)

**Stack:** Expo SDK 54, React Native 0.81, React 19, Zustand, React Query, Reanimated, expo-router, @gorhom/bottom-sheet.

### Запуск
```bash
cd apps/mobile
npx expo start --port 8087          # з авторелоадом
npx expo start --port 8087 --clear  # з очищенням кешу Metro
```

### Екрани (`app/(tabs)/`)
| Файл | Статус |
|------|--------|
| `index.tsx` — Огляд | ✅ redesigned (396) |
| `alarms.tsx` — Тривоги | ✅ redesigned (592, candidate for refactor) |
| `outage.tsx` — Графік світла | ✅ redesigned (768, candidate for refactor) |
| `settings.tsx` — Профіль | ✅ redesigned |
| `weather-detail.tsx` — Погода (hourly) | ✅ нове |
| `map.tsx` — Карта областей | ✅ redesigned |

### Компоненти (`components/`)
- `WeatherWidget.tsx` — погодний віджет
- `UkraineAlarmMap.tsx` — SVG карта областей
- `WelcomeSheet.tsx` — онбординг-модалка (418 рядків)
- `CurfewBanner.tsx` — банер комендантської години
- `ProgressiveBlurHeader.tsx` — хедер з progressive blur

### Хуки (`hooks/`)
- `useTheme.ts` — світла/темна тема
- `useShimmer.ts` — skeleton shimmer
- `useSpringPress.ts` — pressable scale (transform, useNativeDriver)
- `useLargeTitle.ts` — iOS-style large title на скролі

### Стейт і API
- `lib/store.ts` — Zustand + persist (AsyncStorage). Prefs: `watchedOblasts`, `notifyAlarm`, `notifyCurfew`, `notifyOutage`, `outageGroup`, `theme` тощо.
- `lib/api.ts` — fetch wrappers для всіх бекенд-ендпоінтів.
- `lib/weather.ts` + `lib/weatherCode.ts` — Open-Meteo + WMO коди.
- `lib/notifications.ts` — Expo push tokens.

### Константи
- `constants/colors.ts` — `LightColors` / `DarkColors` (iOS-like neutrals у темній: `#0A0A0A`, `#1C1C1E`, `#2C2C2E`)
- `constants/spacing.ts` — `Space`, `Radius`, `Shadow`
- `constants/typography.ts` — шкала
- `constants/api.ts` — `ENDPOINTS`, `BASE_HOST` через `process.env.EXPO_PUBLIC_API_HOST`
- `constants/ukraine-map.ts` — `UKRAINE_OBLASTS`
- `constants/outage-groups.ts` — `OBLAST_GROUPS`, `CITY_GROUPS`

### Дизайн-система
Деталі у `.agents/skills/high-end-visual-design/SKILL.md`. Ключові принципи:
- **Soft Structuralism** — нейтральний фон, аеровані картки
- **Double-Bezel** — outer shell (radius 24, padding 5, hairline border) + inner core (radius 20)
- **Eyebrow badge** — pill з пульсуючою крапкою (uppercase, letterSpacing 1.0)
- **Button-in-Button** — pill кнопка з іконкою в окремому кружечку всередині
- **Анімації** — тільки `transform` + `opacity`, `useNativeDriver: true`

---

## Бекенд

### alarm-service (порт 8081)
- Поллінг alerts.in.ua API (токен у `.env`, ніколи не у мобільному додатку)
- PostgreSQL + Redis кеш
- Expo push notifications через `internal/notify/expo.go`

**Endpoints:**
- `GET /v1/alarms` — статус тривог по областях
- `GET /v1/alarms/events` — стрічка подій
- `GET /v1/alarms/districts` — статус районів

**Ліміти alerts.in.ua (ВАЖЛИВО):** 8-10 req/хв soft, 12/хв hard. Токен ТІЛЬКИ серверний.

### Запуск стеку
```bash
docker compose up -d
```

---

## .env (не у git)

```
API_HOST=192.168.1.130
EXPO_PUBLIC_API_HOST=192.168.1.130
ALERTS_API_TOKEN=...
FIREBASE_CREDENTIALS_FILE=./kyiv-oblast-safety-firebase-adminsdk-fbsvc-1d1b537ccf.json
```

Firebase JSON: `kyiv-oblast-safety-firebase-adminsdk-fbsvc-1d1b537ccf.json` — **ніколи не комітити** (є у `.gitignore`, перевірено 2026-04-18).

---

## Зовнішні API

| Сервіс | Використання | Ліміти |
|--------|-------------|--------|
| alerts.in.ua | Тривоги | 8-10 req/хв/IP, проксі обов'язковий |
| Open-Meteo | Погода | Безкоштовно, без токена |
| Yasno API | Графік світла (Київ місто) | — |
| svitlo-proxy | Графік світла (Київська обл) | — |

---

## Code review 2026-04-18

Детальний план фіксів і знайдені проблеми: [`apps/mobile/REVIEW_2026-04-18.md`](apps/mobile/REVIEW_2026-04-18.md)

**Blockers перед merge у `main`:**
1. Push-токен реєструється мовчки (`lib/api.ts:205-215`)
2. Немає таймаутів на fetch (`lib/api.ts`)
3. `lookupGroupByAddress()` ковтає всі помилки

**Інфраструктурні gaps:** немає ESLint/Prettier/Jest.

---

## Що НЕ зроблено

- Офлайн-карта укриттів
- Реальний deploy (зараз localhost)
- UI для комендантської години
- Налаштування сповіщень для конкретних областей
- Валідація runtime JSON від зовнішніх API
- Zustand persist migrations
