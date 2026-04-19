import { ENDPOINTS } from '@/constants/api';

// ── Types ──────────────────────────────────────────────────────────────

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
  alert_type: AlertType;
  started_at: string;
}

export interface Shelter {
  id: string;
  name: string;
  address: string;
  shelter_type: 'basement' | 'metro' | 'civil_defense' | 'other';
  capacity: number | null;
  accessible: boolean;
  lat: number;
  lon: number;
  distance_m?: number;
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

// ── Fetch helpers ───────────────────────────────────────────────────────

const DEFAULT_TIMEOUT_MS = 10_000;

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (e) {
    if ((e as { name?: string })?.name === 'AbortError') {
      throw new Error(`Timeout ${timeoutMs}ms: ${url}`);
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

async function get<T>(url: string): Promise<T> {
  const res = await fetchWithTimeout(url, {
    headers: { 'Accept': 'application/json' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
  return res.json() as Promise<T>;
}

// ── API calls ───────────────────────────────────────────────────────────

export const fetchAlarms = (): Promise<RegionStatus[]> =>
  get<RegionStatus[]>(ENDPOINTS.alarms);

export const fetchDistricts = (): Promise<DistrictStatus[]> =>
  get<DistrictStatus[]>(ENDPOINTS.alarmsDistricts);

export interface AlarmHistoryEntry {
  timestamp: string;
  active_oblasts: string[];
}

export const fetchAlarmHistory = (): Promise<AlarmHistoryEntry[]> =>
  get<AlarmHistoryEntry[]>(ENDPOINTS.alarmsHistory);

export interface AlarmEvent {
  id:          number;
  oblast_uid:  string;
  oblast_name: string;
  event_type:  'alarm' | 'allclear';
  occurred_at: string;
}

export const fetchAlarmEvents = (): Promise<AlarmEvent[]> =>
  get<AlarmEvent[]>(ENDPOINTS.alarmEvents);

export const fetchSheltersNearby = (lat: number, lon: number, radius = 2000): Promise<Shelter[]> =>
  get<Shelter[]>(`${ENDPOINTS.sheltersNearby}?lat=${lat}&lon=${lon}&radius=${radius}`);

export const fetchOutageSchedule = (group: string, date: string): Promise<DaySchedule> =>
  get<DaySchedule>(ENDPOINTS.outageSchedule(group, date));

// ── DTEK / Svitlo-Proxy (Kyiv Oblast, groups 1.1–6.2) ───────────────────

const SVITLO_PROXY_URL = 'https://svitlo-proxy.svitlo-proxy.workers.dev';

interface SvitloProxyData {
  date_today: string;
  date_tomorrow: string;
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
    if (slots[t] === 1 && start === null) {
      start = t;
    } else if (slots[t] === 0 && start !== null) {
      windows.push({ start_time: start, end_time: t, type: 'definite' });
      start = null;
    }
  }
  if (start !== null) windows.push({ start_time: start, end_time: '24:00', type: 'definite' });
  return windows;
}

export async function fetchOutageOblast(group: string, date: string): Promise<DaySchedule> {
  const raw = await fetchWithTimeout(SVITLO_PROXY_URL, { headers: { Accept: 'application/json' } });
  if (!raw.ok) throw new Error(`Svitlo-proxy HTTP ${raw.status}`);
  const data = await raw.json() as Partial<SvitloProxyData>;
  if (!Array.isArray(data?.regions)) throw new Error('Svitlo-proxy: unexpected response structure');
  const oblast = data.regions.find((r) => r.cpu === 'kiivska-oblast');
  if (!oblast) throw new Error('kiivska-oblast not found');
  const grp = oblast.schedule?.[group];
  if (!grp) throw new Error(`Group ${group} not found`);
  const daySlots = grp[date];
  if (!daySlots) throw new Error(`No data for ${date}`);
  return { group, date, windows: slotsToWindows(daySlots) };
}

// ── Yasno API (Kyiv City, ДТЕК КЕМ, groups 1.1–60.1) ────────────────────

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
    `${YASNO_BASE}/regions/25/dsos/902/planned-outages`
  );
  if (typeof data !== 'object' || data === null) throw new Error('Yasno: unexpected response structure');
  const grp = data[group];
  if (!grp?.today?.slots || !grp?.tomorrow?.slots) throw new Error(`Yasno: group ${group} not found or malformed`);
  const todayDate = grp.today.date.slice(0, 10);
  const day = todayDate === date ? grp.today : grp.tomorrow;
  const windows: OutageWindow[] = day.slots
    .filter((s) => s.type === 'Definite' || s.type === 'Possible')
    .map((s) => ({
      start_time: minsToTime(s.start),
      end_time: minsToTime(s.end),
      type: s.type === 'Definite' ? 'definite' : 'possible',
    }));
  return { group, date, windows };
}

// ── Smart fetch: try external APIs, fall back to own service ─────────────

export async function fetchOutageSmart(
  group: string,
  date: string,
  source: 'oblast' | 'city',
): Promise<DaySchedule> {
  if (source === 'city') {
    return fetchOutageCity(group, date);
  }
  return fetchOutageOblast(group, date);
}

export const fetchCurfews = (): Promise<Curfew[]> =>
  get<Curfew[]>(ENDPOINTS.curfews);

export const lookupGroupByAddress = async (
  street: string,
  house: string,
): Promise<{ groupNumber: number; subgroup: string | null } | null> => {
  const res = await fetchWithTimeout(ENDPOINTS.outageAddress(street, house));
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`lookupGroupByAddress HTTP ${res.status}`);
  }
  return res.json() as Promise<{ groupNumber: number; subgroup: string | null }>;
};

export const registerPushToken = async (
  token: string,
  platform: 'ios' | 'android',
  watchedOblasts: string[] = [],
): Promise<void> => {
  const res = await fetchWithTimeout(ENDPOINTS.registerToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, platform, watched_oblasts: watchedOblasts }),
  });
  if (!res.ok) {
    throw new Error(`registerPushToken HTTP ${res.status}`);
  }
};

// ── Date helpers ────────────────────────────────────────────────────────

export function todayDateStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseTimeToday(timeStr: string): Date {
  const [h, m] = timeStr.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

export function formatCountdown(targetDate: Date): string {
  const diff = targetDate.getTime() - Date.now();
  if (diff <= 0) return '0 хв';
  const totalMin = Math.floor(diff / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h > 0) return `${h} год ${m} хв`;
  return `${m} хв`;
}
