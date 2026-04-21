// ── Types (shared with apps/mobile/lib/api.ts) ──────────────────────────

export type AlertType = 'AIR' | 'ARTILLERY' | 'URBAN_FIGHTS' | 'CHEMICAL' | 'NUCLEAR' | 'INFO';

export interface RegionStatus {
  oblast_uid: string;
  oblast_name: string;
  alert_type: AlertType | null;
  started_at: string | null;
  is_active: boolean;
}

export interface DistrictStatus {
  district_uid: string;
  district_name: string;
  oblast_name: string;
  raion_name?: string;
  alert_type: string;
  started_at: string;
}

export interface OutageWindow {
  start_time: string; // "HH:MM"
  end_time: string;
  type: 'definite' | 'possible';
}

export interface DaySchedule {
  group: string;
  date: string;
  windows: OutageWindow[];
}

export interface Curfew {
  id: string;
  scope: string;
  scope_name: string;
  starts_at: string;
  ends_at: string | null;
  description: string;
  is_active: boolean;
}

// ── Config ───────────────────────────────────────────────────────────────

export const API = {
  alarm: (process.env.NEXT_PUBLIC_ALARM_URL ?? `http://${process.env.NEXT_PUBLIC_API_HOST ?? 'localhost'}:8081`).trim(),
  outage: (process.env.NEXT_PUBLIC_OUTAGE_URL ?? `http://${process.env.NEXT_PUBLIC_API_HOST ?? 'localhost'}:8083`).trim(),
  curfew: (process.env.NEXT_PUBLIC_CURFEW_URL ?? `http://${process.env.NEXT_PUBLIC_API_HOST ?? 'localhost'}:8084`).trim(),
} as const;

const ENDPOINTS = {
  alarms: `${API.alarm}/v1/alarms`,
  curfews: `${API.curfew}/v1/curfews`,
  outageSchedule: (group: string, date: string) =>
    `${API.outage}/v1/schedules/group/${encodeURIComponent(group)}?date=${date}`,
} as const;

// ── Fetch helper ─────────────────────────────────────────────────────────

async function get<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      next: { revalidate: 30 },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
    return res.json() as Promise<T>;
  } catch (e) {
    if ((e as { name?: string })?.name === 'AbortError') throw new Error(`Timeout: ${url}`);
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// ── API calls ─────────────────────────────────────────────────────────────

export interface AlarmEvent {
  id: number;
  oblast_uid: string;
  oblast_name: string;
  event_type: 'alarm' | 'allclear';
  occurred_at: string;
}

export const fetchAlarms = (): Promise<RegionStatus[]> => get<RegionStatus[]>(ENDPOINTS.alarms);
export const fetchAlarmEvents = (): Promise<AlarmEvent[]> => get<AlarmEvent[]>(`${API.alarm}/v1/alarms/events`);
export const fetchDistricts = (): Promise<DistrictStatus[]> => get<DistrictStatus[]>(`${API.alarm}/v1/alarms/districts`);
export const fetchCurfews = (): Promise<Curfew[]> => get<Curfew[]>(ENDPOINTS.curfews);
export const fetchOutage = (group: string, date: string): Promise<DaySchedule> =>
  get<DaySchedule>(ENDPOINTS.outageSchedule(group, date));

// ── Yasno API (Kyiv city outage) ─────────────────────────────────────────

const YASNO_BASE = 'https://app.yasno.ua/api/blackout-service/public/shutdowns';

interface YasnoSlot { start: number; end: number; type: 'Definite' | 'NotPlanned' | 'Possible'; }
interface YasnoDay { slots: YasnoSlot[]; date: string; }
interface YasnoGroup { today: YasnoDay; tomorrow: YasnoDay; }

function minsToTime(m: number): string {
  const h = Math.floor(m / 60) % 24;
  const min = m % 60;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export async function fetchOutageCity(group: string, date: string): Promise<DaySchedule> {
  const data = await get<Record<string, YasnoGroup>>(
    `${YASNO_BASE}/regions/25/dsos/902/planned-outages`,
  );
  const grp = data[group];
  if (!grp?.today?.slots) throw new Error(`Yasno: group ${group} not found`);
  const todayDate = grp.today.date.slice(0, 10);
  const day = todayDate === date ? grp.today : grp.tomorrow;
  return {
    group,
    date,
    windows: day.slots
      .filter((s) => s.type === 'Definite' || s.type === 'Possible')
      .map((s) => ({
        start_time: minsToTime(s.start),
        end_time: minsToTime(s.end),
        type: s.type === 'Definite' ? 'definite' : 'possible',
      })),
  };
}

// ── Svitlo-proxy (Kyiv oblast groups 1.1–6.2) ────────────────────────────

const SVITLO_PROXY_URL = 'https://svitlo-proxy.svitlo-proxy.workers.dev';

interface SvitloProxyData {
  regions: Array<{
    cpu: string;
    schedule: Record<string, Record<string, Record<string, number>>>;
  }>;
}

function slotsToWindows(slots: Record<string, number>): OutageWindow[] {
  const times = Object.keys(slots).sort();
  const windows: OutageWindow[] = [];
  let start: string | null = null;
  for (const t of times) {
    if (slots[t] === 1 && start === null) start = t;
    else if (slots[t] === 0 && start !== null) {
      windows.push({ start_time: start, end_time: t, type: 'definite' });
      start = null;
    }
  }
  if (start !== null) windows.push({ start_time: start, end_time: '24:00', type: 'definite' });
  return windows;
}

export async function fetchOutageOblast(group: string, date: string): Promise<DaySchedule> {
  const res = await fetch(SVITLO_PROXY_URL, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Svitlo-proxy HTTP ${res.status}`);
  const data = (await res.json()) as Partial<SvitloProxyData>;
  if (!Array.isArray(data?.regions)) throw new Error('Svitlo-proxy: unexpected structure');
  const oblast = data.regions.find((r) => r.cpu === 'kiivska-oblast');
  if (!oblast) throw new Error('kiivska-oblast not found');
  const grp = oblast.schedule?.[group];
  if (!grp) throw new Error(`Group ${group} not found`);
  const daySlots = grp[date];
  if (!daySlots) throw new Error(`No data for ${date}`);
  return { group, date, windows: slotsToWindows(daySlots) };
}

// ── Weather ───────────────────────────────────────────────────────────────

export interface WeatherData {
  temperature: number;
  apparentTemperature: number;
  weatherCode: number;
  windSpeed: number;
  humidity: number;
}

export async function fetchWeather(lat = 50.45, lon = 30.52): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    timezone: 'Europe/Kyiv',
    forecast_days: '1',
    current: 'temperature_2m,apparent_temperature,weathercode,windspeed_10m,relativehumidity_2m',
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
    next: { revalidate: 1800 },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error('Weather fetch failed');
  const json = await res.json();
  const c = json.current;
  return {
    temperature: Math.round(c.temperature_2m),
    apparentTemperature: Math.round(c.apparent_temperature),
    weatherCode: Number(c.weathercode),
    windSpeed: Math.round(c.windspeed_10m),
    humidity: Math.round(c.relativehumidity_2m),
  };
}

// ── Date helpers ──────────────────────────────────────────────────────────

export function todayDateStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
