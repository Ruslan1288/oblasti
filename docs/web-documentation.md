# Документація — Області Web App

> **Стек:** Next.js 16, React 19, Tailwind CSS, PWA  
> **Деплой:** Vercel (автодеплой з гілки `main`)  
> **Репо:** https://github.com/Ruslan1288/oblasti — папка `apps/web`

---

## Зміст

1. [Архітектура](#архітектура)
2. [Сторінки](#сторінки)
3. [Компоненти](#компоненти)
4. [API та дані](#api-та-дані)
5. [Стан (localStorage)](#стан-localstorage)
6. [Web Push сповіщення](#web-push-сповіщення)
7. [Теми (dark/light)](#теми-darklight)
8. [Змінні середовища](#змінні-середовища)
9. [Запуск локально](#запуск-локально)
10. [Деплой](#деплой)

---

## Архітектура

```
apps/web/
├── src/
│   ├── app/                    ← Next.js App Router
│   │   ├── layout.tsx          ← Root layout (BottomNav, ThemeSync, PWA meta)
│   │   ├── page.tsx            ← / Головна (Server Component, ISR 15s)
│   │   ├── alarms/
│   │   │   └── page.tsx        ← /alarms (Server Component, ISR 15s)
│   │   ├── outage/
│   │   │   └── page.tsx        ← /outage (Client-only через OutageClient)
│   │   └── profile/
│   │       └── page.tsx        ← /profile (Client-only через ProfileClient)
│   ├── components/
│   │   ├── RegionAlarmCard.tsx ← Статус тривог для обраного регіону
│   │   ├── AlarmCard.tsx       ← Картка одного регіону
│   │   ├── AlarmsClient.tsx    ← Карта + попап районів
│   │   ├── OutageClient.tsx    ← Wizard + HourGrid
│   │   ├── ProfileClient.tsx   ← Налаштування
│   │   ├── UkraineAlarmMap.tsx ← SVG карта 25 областей
│   │   ├── BottomNav.tsx       ← Нижня навігація
│   │   ├── AutoRefresh.tsx     ← router.refresh() кожні N секунд
│   │   ├── ThemeSync.tsx       ← Синхронізація dark/light теми
│   │   └── WebPushSubscriber.tsx ← Toggle Web Push
│   └── lib/
│       ├── api.ts              ← Всі fetch-функції + типи
│       └── ukraine-map.ts      ← Список областей + SVG координати
├── public/
│   ├── sw.js                   ← Service Worker (Push + notificationclick)
│   └── manifest.json           ← PWA маніфест
└── next.config.ts
```

### Підхід до рендерингу

| Сторінка | Тип | Пояснення |
|----------|-----|-----------|
| `/` | Server Component + ISR 15s | Дані з бекенду на сервері, клієнт отримує готовий HTML |
| `/alarms` | Server Component + ISR 15s | Те саме |
| `/outage` | Client Component | Стан у localStorage, звернення до API з браузера |
| `/profile` | Client Component | Тільки localStorage, без API |

**AutoRefresh** на головній і `/alarms` викликає `router.refresh()` кожні 15 секунд — Next.js перепитує сервер і оновлює дані без перезавантаження сторінки.

---

## Сторінки

### `/` — Головна (Overview)

**Файл:** `src/app/page.tsx`

Показує поточний стан одним поглядом:

- **Заголовок:** поточний час і дата у київському часовому поясі
- **Статус тривог** (`RegionAlarmCard`) — для обраного регіону або загальний
- **Комендантська година** — з'являється тільки якщо є активна
- **Погода** — температура, відчуття, вітер, вологість (Київ)
- **Стрічка подій** — останні 50 подій тривога/відбій, згруповані по датах

Помилка API відображається окремим банером (не приховується у порожній масив).

---

### `/alarms` — Тривоги

**Файл:** `src/app/alarms/page.tsx`

- **Бейдж** з кількістю регіонів у тривозі
- **Інтерактивна SVG карта** всіх 25 областей + місто Київ
  - Натискання на регіон → попап з районами
- **Стрічка подій** (кластеризована — події в межах 5 секунд групуються)

Кольори на карті:
| Колір | Значення |
|-------|----------|
| `#C0392B` | Активна тривога |
| `#8B4040` | Тривога на рівні районів |
| `#E8A09A` | Тривога була < 24 год тому |
| `#D0D0D8` | Спокійно |

---

### `/outage` — Графік відключень

**Файл:** `src/app/outage/page.tsx` → `OutageClient.tsx`

Повністю клієнтський компонент. Два режими:

**Wizard** (група не обрана):
1. Вибір регіону (Київська область / місто Київ)
2. Вибір групи з чіпів (1.1, 1.2, 2.1, … 6.2 або до 60.1 для міста)
3. Посилання на сайт оператора для пошуку своєї групи
4. Зберігає в localStorage

**Графік** (група збережена):
- HourGrid: 24 комірки (0–23 год), кольорове кодування:
  - 🔴 `#DC2626` — точне відключення
  - 🟡 `#D97706` — можливе відключення
  - ⚪ `#E5E7EB` — є світло
  - 🔵 синій border — поточна година
- Перемикач Сьогодні / Завтра
- Кнопка "Змінити групу" → повертає до Wizard

Джерела даних:
| Регіон | Джерело |
|--------|---------|
| Місто Київ | Yasno API (ДТЕК КЕМ) |
| Київська область | Svitlo-proxy (Cloudflare Worker) |
| Інші | Internal outage-service |

---

### `/profile` — Профіль

**Файл:** `src/app/profile/page.tsx` → `ProfileClient.tsx`

Налаштування зберігаються в localStorage, без акаунту:

- **Регіон** — дропдаун всіх 25 областей + Київ (місто). Змінює відображення на головній.
- **Сповіщення** — toggles: Тривога / Комендантська / Відключення
- **Web Push** — підписка на push-сповіщення у браузері (окремий компонент)
- **Тема** — Світла / Темна, миттєво без перезавантаження

---

## Компоненти

### `RegionAlarmCard`

Клієнтський компонент на головній сторінці. Читає `app_settings.region` з localStorage.

Props:
```ts
regions: RegionStatus[]   // масив статусів всіх областей
updatedAt: string         // ISO timestamp останнього оновлення
```

Логіка:
- Якщо регіон обраний → фільтрує `regions` по імені → показує статус одного регіону
- Якщо не обраний → показує загальний стан (скільки в тривозі)
- Пульсуючий індикатор: 🔴 при тривозі, 🟢 при спокої

---

### `UkraineAlarmMap`

SVG карта розміром `680×430`. Дані областей з `lib/ukraine-map.ts`.

Props:
```ts
regions: RegionStatus[]
districts: DistrictStatus[]
history: AlarmEvent[]       // для відображення "нещодавньої" тривоги
onOblastClick: (name) => void
```

Для кожної області: вираховує колір, рендерить `<path>` і пульсуючий кружечок якщо активна тривога.

---

### `OutageClient`

Повністю клієнтський. Зберігає стан:
```ts
saved: string | null      // localStorage 'outage_saved' — id регіону
group: string | null      // localStorage 'outage_group' — напр. '3.2'
```

При зміні групи або дати — робить fetch до відповідного API (Yasno / svitlo-proxy / internal).

---

### `WebPushSubscriber`

Props:
```ts
region: string    // назва регіону для підписки
```

Стани: `unsupported | loading | denied | subscribed | unsubscribed | error`

Ініціалізація: `navigator.serviceWorker.getRegistration('/sw.js')` (не `.ready` — щоб не зависати якщо SW не зареєстрований).

---

### `AutoRefresh`

```tsx
<AutoRefresh intervalMs={15_000} />
```

Викликає `router.refresh()` кожні `intervalMs` мс. Розміщений у Server Components щоб оновлювати ISR-дані без повного перезавантаження.

---

### `ThemeSync`

Читає `app_settings` з localStorage при монтуванні та при `storage` events. Додає/знімає клас `dark` на `<html>`. Запускається раніше за рендер (inline script у `layout.tsx`) щоб уникнути flash of unstyled content.

---

## API та дані

**Файл:** `src/lib/api.ts`

### Базові URL

```ts
const API = {
  alarm:  process.env.NEXT_PUBLIC_ALARM_URL  || 'http://localhost:8081',
  outage: process.env.NEXT_PUBLIC_OUTAGE_URL || 'http://localhost:8083',
  curfew: process.env.NEXT_PUBLIC_CURFEW_URL || 'http://localhost:8084',
}
```

### Ендпоінти

| Функція | Метод | Ендпоінт | Опис |
|---------|-------|----------|------|
| `fetchAlarms()` | GET | `/v1/alarms` | Статус тривог по областях |
| `fetchAlarmEvents()` | GET | `/v1/alarms/events` | Стрічка подій (макс 100) |
| `fetchDistricts()` | GET | `/v1/alarms/districts` | Тривоги по районах |
| `fetchCurfews()` | GET | `/v1/curfews` | Комендантська година |
| `fetchOutage(group, date)` | GET | `/v1/schedules/group/:group?date=:date` | Internal |
| `fetchOutageCity(group, date)` | GET | Yasno API | Для міста Київ |
| `fetchOutageOblast(group, date)` | GET | Svitlo-proxy | Для Київської обл |
| `fetchWeather()` | GET | Open-Meteo API | Погода Київ |

### Зовнішні API

**Yasno (місто Київ):**
```
https://app.yasno.ua/api/blackout-service/public/shutdowns/regions/25/dsos/902/planned-outages
```
Повертає групи + слоти (у хвилинах від початку доби). Типи: `Definite`, `Possible`.

**Svitlo-proxy (Київська область):**
```
https://svitlo-proxy.svitlo-proxy.workers.dev
```
Cloudflare Worker. Повертає слоти по 30-хвилинних кроках (0/1).

**Open-Meteo (погода):**
```
https://api.open-meteo.com/v1/forecast?latitude=50.45&longitude=30.52&...
```
Безкоштовно, без токена. Кешується 30 хвилин (ISR).

### Типи

```ts
type AlertType = 'AIR' | 'ARTILLERY' | 'URBAN_FIGHTS' | 'CHEMICAL' | 'NUCLEAR' | 'INFO'

interface RegionStatus {
  oblast_uid: string
  oblast_name: string
  alert_type: AlertType | null
  started_at: string | null
  is_active: boolean
}

interface OutageWindow {
  start_time: string    // "HH:MM"
  end_time: string
  type: 'definite' | 'possible'
}

interface AlarmEvent {
  id: number
  oblast_name: string
  event_type: 'alarm' | 'allclear'
  occurred_at: string   // ISO 8601
}
```

---

## Стан (localStorage)

Весь стан користувача — у `localStorage`. Акаунти не потрібні.

```ts
// Структура app_settings
{
  region: string        // "Київська" | "місто Київ" | "" — порожньо = всі
  theme: "light" | "dark"
  notifyAlarm: boolean
  notifyCurfew: boolean
  notifyOutage: boolean
}

// Окремі ключі для графіку відключень
outage_saved: string    // id регіону: "kyiv_oblast" | "kyiv_city"
outage_group: string    // "3.2"
```

Синхронізація між компонентами через `window.addEventListener('storage', ...)` — будь-яка вкладка бачить зміни з іншої.

---

## Web Push сповіщення

**Service Worker:** `public/sw.js`

```js
// Обробляє push-подію
self.addEventListener('push', (event) => {
  const data = event.data?.json()
  self.registration.showNotification(data.title, {
    body: data.body,
    icon: '/icon-192.png',
  })
})

// Кліক → відкриває сайт
self.addEventListener('notificationclick', (event) => {
  clients.openWindow('/')
})
```

**Флоу підписки:**
1. `Notification.requestPermission()` → дозвіл браузера
2. `navigator.serviceWorker.register('/sw.js')` → реєстрація SW
3. `reg.pushManager.subscribe({ applicationServerKey: vapidKey })` → підписка
4. `POST /v1/webpush/subscribe` → відправка на сервер з `oblast_name`
5. Сервер зберігає endpoint і при тривозі надсилає push

**VAPID ключ:** зберігається в `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (публічний ключ).

---

## Теми (dark/light)

**Tailwind конфіг:** `darkMode: 'class'` — тема через клас `dark` на `<html>`.

**Запобігання flash:** у `layout.tsx` є inline `<script>` який до рендеру читає localStorage і виставляє клас.

**CSS змінні** для кольорів (визначені в `globals.css`):
```css
:root          { --bg: #F5F7FA; --text-1: #111827; ... }
.dark          { --bg: #0A0A0A; --text-1: #F2F2F7; ... }
```

---

## Змінні середовища

**Файл:** `apps/web/.env.local` (локально) або Vercel dashboard (production)

```bash
NEXT_PUBLIC_ALARM_URL=https://alarm-service-production.up.railway.app
NEXT_PUBLIC_OUTAGE_URL=https://outage-service-production.up.railway.app
NEXT_PUBLIC_CURFEW_URL=https://curfew-service-production.up.railway.app
NEXT_PUBLIC_VAPID_PUBLIC_KEY=<vapid-public-key>
```

> Всі `NEXT_PUBLIC_*` — вбудовуються в клієнтський JS при збірці.

---

## Запуск локально

```bash
# 1. Підняти бекенд
cd /path/to/oblasti
docker compose up -d

# 2. Запустити веб
cd apps/web
cp .env.example .env.local   # або створити вручну
npm install
npm run dev
# → http://localhost:3000
```

Якщо бекенд не запущений — деякі дані не завантажаться, але графік відключень (Yasno/Svitlo-proxy) і погода (Open-Meteo) працюють без нього.

---

## Деплой

Деплой відбувається **автоматично** при пуші в `main`:

```
git push origin main
        │
        ├──▶ Railway: rebuild alarm-service, curfew-service, outage-service
        │
        └──▶ Vercel: rebuild web app (rootDirectory: apps/web)
```

**Ручний деплой Vercel:**
```bash
cd /path/to/oblasti
vercel --prod
```

**Час збірки:** ~30–60 секунд.

**Rollback:** у Vercel Dashboard → Deployments → Promote попереднє.

---

## Відомі обмеження

| Обмеження | Деталі |
|-----------|--------|
| Графік відключень | Тільки Київ і Київська область (Yasno/svitlo-proxy). Інші регіони через internal outage-service (потрібні дані) |
| Web Push | Не працює в Safari < 16.4, Firefox на iOS |
| Стан юзера | localStorage — очищається при очищенні даних браузера |
| Карта районів | Попап з районами тільки при активній тривозі |
