# Oblasti

**Air-raid alerts, power-outage schedules and curfew info for people in Ukraine, in one app.**

Oblasti ("regions" in Ukrainian) is an open-source civic app for residents of Ukraine, starting with Kyiv city and Kyiv oblast. During the war, people check three or four different sources every day: an alert channel, their power company's outage schedule, curfew rules, and the nearest shelter. Oblasti pulls these into one calm, fast interface with push notifications for the regions you care about.

> Status: active development, not yet deployed to production. The mobile app and backend run locally; the web app (PWA) targets Vercel.

<p>
  <img src="docs/screenshots/overview.png" width="240" alt="Overview (dark)">
  <img src="docs/screenshots/overview-light.png" width="240" alt="Overview (light)">
</p>

---

## Features

- **Live air-raid alerts** by oblast and by district, with an SVG map of all 25 regions and a chronological event feed.
- **Power-outage schedules** by outage group: Kyiv city (Yasno) and Kyiv oblast (DTEK), shown as an hour-by-hour grid.
- **Curfew** status and a reminder 30 minutes before curfew starts.
- **Shelters** service (in progress): shelter data, GeoJSON, and user reports about closed or unusable shelters.
- **Push notifications** per region and per type (alerts, outages, curfew): Expo push on mobile, Web Push in the PWA.
- **Weather** widget with hourly forecast (Open-Meteo).
- Light and dark themes, Ukrainian interface.

| Alerts | Power outages | Settings |
|---|---|---|
| <img src="docs/screenshots/alerts.png" width="220" alt="Air alerts map"> | <img src="docs/screenshots/outage.png" width="220" alt="Outage schedule"> | <img src="docs/screenshots/settings.png" width="220" alt="Settings and notifications"> |

---

## Architecture

Monorepo with two clients and small single-purpose backend services.

```
oblasti/
├── apps/
│   ├── mobile/          React Native / Expo (main client)
│   └── web/             Next.js PWA with Web Push
├── alarm-service/       Go: air-raid alerts (port 8081)
├── outage-service/      TypeScript/Node: outage schedules (port 8083)
├── curfew-service/      Go: curfew rules and reminders (port 8084)
├── shelters-service/    Go: shelters, GeoJSON, complaints (WIP)
├── infra/               PostgreSQL init SQL, Redis config
└── docs/                PRD, user flow, CJM, web docs
```

| Component | Stack | What it does |
|---|---|---|
| `apps/mobile` | Expo SDK 54, React Native 0.81, React 19, expo-router, Zustand, TanStack Query, Reanimated | Main app: overview, alerts, outage schedule, map, weather, settings |
| `apps/web` | Next.js 16, React 19, Tailwind, PWA, service worker | Web version with ISR (15 s) and Web Push |
| `alarm-service` | Go, Redis | Polls the alerts.in.ua API every 15 s, caches status, sends push notifications. Endpoints: `GET /v1/alarms`, `/v1/alarms/events`, `/v1/alarms/districts` |
| `outage-service` | Node/TypeScript, PostgreSQL | Fetches DTEK Kyiv-region schedules twice a day (06:00, 14:00 Kyiv time) |
| `curfew-service` | Go, PostgreSQL | Curfew rules, admin API, reminders before curfew |
| `shelters-service` | Go | Shelter data and complaints (not yet in docker-compose) |
| Data stores | PostgreSQL 17 + PostGIS, Redis 7.2 | Schemas in `infra/postgres/init` |

**Data sources:** [alerts.in.ua](https://alerts.in.ua) (alerts), DTEK and Yasno (outage schedules), [Open-Meteo](https://open-meteo.com) (weather), Firebase / Expo (push).

The alerts.in.ua token lives only on the server. Clients never call it directly, which also keeps traffic within its rate limits (about 8–10 requests per minute).

---

## Quick start

Requirements: Docker, Node.js, Go, and an alerts.in.ua API token ([devs.alerts.in.ua](https://devs.alerts.in.ua/)).

```bash
git clone https://github.com/Ruslan1288/oblasti.git
cd oblasti
cp .env.example .env        # add ALERTS_API_TOKEN, ADMIN_API_KEY, Firebase credentials

make up                     # PostgreSQL, Redis and all services
make health                 # check alarm, outage, curfew
```

Mobile app:

```bash
cd apps/mobile
npm install
npx expo start --port 8087
```

Set `EXPO_PUBLIC_API_HOST` in `.env` to your machine's LAN IP so a phone on the same network can reach the services.

Web app: see [`docs/web-documentation.md`](docs/web-documentation.md).

Other commands: `make infra` (databases only), `make logs s=alarm-service`, `make down`.

---

## Roadmap

- [x] Alerts by oblast and district, event feed, region map
- [x] Outage schedules by group with hour grid
- [x] Redesigned mobile UI, light and dark themes
- [x] Web PWA with Web Push
- [ ] Production deploy (services currently run locally)
- [ ] Curfew screen in the mobile app
- [ ] Notification settings per oblast
- [ ] Runtime validation of external API responses
- [ ] ESLint, Prettier and tests
- [ ] Shelters on the map
- [ ] More regions beyond Kyiv and Kyiv oblast

Product details: [`prd_2.md`](prd_2.md), [`docs/web-user-flow.md`](docs/web-user-flow.md), [`docs/web-cjm.md`](docs/web-cjm.md).

---

## Contributing

Issues and pull requests are welcome, especially:

- outage schedule parsers for other regions and power companies,
- shelter data sources,
- accessibility and performance fixes.

Please open an issue before a large change. Never commit API tokens or Firebase service-account files; `.env` and credentials are in `.gitignore`.

---

## License

No license has been chosen yet.

---

Built by [Ruslan Strelchenko](https://strelchenko.xyz), a product designer in Kyiv oblast.
